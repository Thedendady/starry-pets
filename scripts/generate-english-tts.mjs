// Node.js 26에서 실행한다. 기본값과 --dry-run은 네트워크·파일 쓰기를 사용하지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { ENGLISH_QUIZZES } from '../src/data/quizzes/english.ts';
import { recordingKey, quizSpeech } from '../src/data/englishSpeech.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const audioDir = path.join(root, 'public/audio/en');
const registry = path.join(root, 'src/data/english-recordings.json');
const sha = data => createHash('sha256').update(data).digest('hex');
const candidates = JSON.parse(fs.readFileSync(new URL('./english-audio-candidates.json', import.meta.url)));
const clips = new Map();
const questions = {};
const counts = { original: 0, word: 0, afterOnly: 0 };
const catalog = JSON.parse(fs.readFileSync(registry, 'utf8'));
for (const q of ENGLISH_QUIZZES) {
  assert(!Object.hasOwn(questions, q.id), '중복 문제 번호 ' + q.id);
  const { before, after, pronunciation } = q.englishAudio;
  assert.equal(after, q.ttsText);
  counts[before === null ? 'afterOnly' : before === after ? 'original' : 'word']++;
  for (const [text, variant] of [[before, undefined], [after, pronunciation]]) {
    if (text) clips.set(recordingKey(text, variant), { text, pronunciation: variant });
  }
  questions[q.id] = { before: quizSpeech(q, false)?.key ?? null, after: quizSpeech(q, true).key };
}
assert.equal(Object.keys(questions).length, 600);
assert.deepEqual(counts, { original: 210, word: 26, afterOnly: 364 });

function validate(key, entry) {
  assert(clips.has(key), '대본 목록에 없는 연결 ' + key);
  assert.equal(recordingKey(entry.text, entry.pronunciation), key, '연결 대본 불일치');
  assert(['pending', 'approved'].includes(entry.status), '검수 상태 오류');
  for (const name of ['service','voice','createdAt','terms','sha256']) assert(entry[name], '누락된 정보 ' + name);
  assert(Number.isFinite(Date.parse(entry.createdAt)), '생성 날짜 오류');
  assert(/^(?:en-[1-6]-\d{2}|generated\/[0-9a-f]{64}\/voice)\.mp3$/.test(entry.file), '파일 경로 오류');
  if (entry.file.startsWith('generated/')) {
    assert.equal(entry.file, 'generated/' + sha(key) + '/voice.mp3', '생성 파일과 대본 연결 오류');
  } else {
    const candidate = candidates.find(c => c.file === entry.file);
    assert(candidate && candidate.sha256 === entry.sha256, '기존 후보 지문 오류');
    const oldKey = recordingKey(candidate.text);
    assert(oldKey === key || (candidate.match === 'punctuation' && oldKey.replace(/\.$/, '') === key),
      '기존 후보 대본 연결 오류');
  }
  const data = fs.readFileSync(path.join(audioDir, entry.file));
  assert.equal(sha(data), entry.sha256, '녹음 지문 불일치 ' + entry.file);
  validateMp3(data);
}

// 요청한 MPEG-2 Layer III 24kHz 단일 채널 형식의 프레임 경계까지 검사한다.
function validateMp3(data) {
  let pos = 0;
  assert(data.length >= 200, '음성 파일이 너무 짧음');
  while (pos < data.length) {
    const h = data.readUInt32BE(pos);
    assert((h >>> 21) === 2047 && ((h >>> 19) & 3) === 2 && ((h >>> 17) & 3) === 1 &&
      ((h >>> 10) & 3) === 1 && ((h >>> 6) & 3) === 3, 'MP3 형식 오류');
    const kbps = [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160][(h >>> 12) & 15];
    assert(kbps, 'MP3 비트레이트 오류');
    pos += Math.floor(72000 * kbps / 24000) + ((h >>> 9) & 1);
  }
  assert.equal(pos, data.length, '마지막 프레임 잘림');
}

function inspect() {
  const paths = new Set();
  for (const [key, entry] of Object.entries(catalog)) {
    validate(key, entry);
    assert(!paths.has(entry.file), '서로 다른 대본에 동일 파일 연결 ' + entry.file);
    paths.add(entry.file);
  }
}
const escapeXml = s => s.replace(/[<>&'"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c]));
async function requestAudio(clip, region, voice, secret) {
  const phrase = clip.pronunciation === 'read-present-past'
    ? '<phoneme alphabet="ipa" ph="ɹiːd">read</phoneme>, <phoneme alphabet="ipa" ph="ɹɛd">read</phoneme>'
    : escapeXml(clip.text);
  const body = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="' +
    escapeXml(voice) + '">' + phrase + '</voice></speak>';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch('https://' + region + '.tts.speech.microsoft.com/cognitiveservices/v1', {
        method: 'POST', signal: AbortSignal.timeout(30000), body,
        headers: { 'Ocp-Apim-Subscription-Key': secret, 'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3' },
      });
      if (!res.ok) throw Object.assign(new Error('음성 서비스 HTTP ' + res.status), { status: res.status });
      const bytes = Buffer.from(await res.arrayBuffer());
      validateMp3(bytes);
      return bytes;
    } catch (error) {
      if (attempt === 3 || (error.status && error.status < 500 && error.status !== 429)) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
    }
  }
}

async function generate() {
  const { AZURE_SPEECH_REGION: region, AZURE_SPEECH_KEY: secret, STARRY_TTS_VOICE: voice, STARRY_TTS_TERMS: terms } = process.env;
  assert(region && /^[a-z0-9]+$/.test(region) && secret && /^en-US-[\w-]+Neural$/.test(voice ?? '') && terms?.trim(),
    'Azure 지역·키, 승인된 미국 영어 음성명 및 이용 조건 기록이 필요합니다.');
  const base = path.join(audioDir, 'generated');
  fs.mkdirSync(base, { recursive: true });
  // 완성한 파일과 생성 기록을 한 폴더로 게시한다. 같은 작업의 동시 실행도 기존 파일을 덮지 않는다.
  for (const [key, clip] of clips) {
    if (Object.hasOwn(catalog, key)) continue;
    const id = sha(key);
    const dest = path.join(base, id);
    if (!fs.existsSync(dest)) {
      const data = await requestAudio(clip, region, voice, secret);
      const stage = fs.mkdtempSync(path.join(base, '.pending-'));
      const entry = { ...clip, file: 'generated/' + id + '/voice.mp3', sha256: sha(data),
        service: 'Azure AI Speech', voice, terms, createdAt: new Date().toISOString(), status: 'pending' };
      fs.writeFileSync(path.join(stage, 'voice.mp3'), data);
      fs.writeFileSync(path.join(stage, 'record.json'), JSON.stringify(entry, null, 2));
      try { fs.renameSync(stage, dest); }
      catch (error) { if (!fs.existsSync(dest)) throw error; }
    }
    const entry = JSON.parse(fs.readFileSync(path.join(dest, 'record.json'), 'utf8'));
    validate(key, entry);
    catalog[key] = entry;
  }
  inspect();
  // 모든 항목을 확인한 뒤 목록을 한 번에 교체한다. 중단 뒤 재실행하면 완성 폴더에서 재개한다.
  const temp = registry + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(catalog, null, 2) + os.EOL, { flag: 'wx' });
  fs.renameSync(temp, registry);
}
const mode = process.argv[2] ?? '--dry-run';
assert(['--dry-run','--plan','--verify','--generate'].includes(mode) && process.argv.length <= 3, '지원하지 않는 인자');
inspect();
if (mode === '--generate') await generate();
const approved = Object.values(catalog).filter(e => e.status === 'approved').length;
if (mode === '--plan' || mode === '--dry-run') {
  console.log(JSON.stringify({ questions, clips: Object.fromEntries([...clips].map(([key, clip]) =>
    [key, { ...clip, file: catalog[key]?.file ?? ('generated/' + sha(key) + '/voice.mp3'), status: catalog[key]?.status ?? 'missing' }])) }, null, 2));
} else {
  console.log('600문항 / 제출 전 기존 210 · 단어 26 · 채점 후 전용 364');
  console.log('고유 대본', clips.size, '/ 승인', approved, '/ 검수 대기', Object.keys(catalog).length - approved,
    '/ 미등록', clips.size - Object.keys(catalog).length);
}
if (mode === '--verify') assert.equal(approved, clips.size, '전체 녹음 연결 및 청취·권리 승인 미완료');
