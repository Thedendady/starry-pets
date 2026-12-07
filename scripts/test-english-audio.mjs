import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { ENGLISH_QUIZZES as questions } from '../src/data/quizzes/english.ts';
import { quizSpeech, recordingKey } from '../src/data/englishSpeech.ts';

// 후보 순서와 무관하게 문항 ID별 승인 분류와 실제 앱 재생 함수를 교차 검사한다.
assert.equal(new Set(questions.map(q => q.id)).size, 600);
const counts = [0, 0, 0];
const targets = new Set();
for (const q of questions) {
  const n = Number(q.id.slice(-3));
  const before = quizSpeech(q, false);
  const after = quizSpeech(q, true);
  assert(after && after.lang === 'en-US', q.id);
  targets.add(after.key);
  if (before) targets.add(before.key);
  assert.equal(after.key, recordingKey(q.ttsText, q.englishAudio.pronunciation));
  if (q.grade === 1 && n <= 26) {
    counts[1]++;
    assert.equal(before.text, q.ttsText.split(', ')[1]);
    assert.equal(before.text[0], q.answer);
    assert(!before.text.includes(','));
  } else if ((q.grade === 1 && n >= 71 && n <= 90) ||
      (q.grade === 2 && n >= 51) || (q.grade === 3 && n <= 50) ||
      (q.grade === 4 && n <= 40) || (q.grade === 6 && n <= 50)) {
    counts[0]++;
    assert.equal(before.text, q.ttsText);
    if (q.grade === 1) assert.equal(before.text, q.answer); // 소리로 목표 단어를 식별하는 문항
    else assert.match(q.answer, /[가-힣]/);
  } else {
    counts[2]++;
    assert.equal(before, null, q.id);
  }
}
assert.deepEqual(counts, [210, 26, 364]);
assert.equal(targets.size, 388);
const read = questions.find(q => q.id === 'eng_5_085');
assert.equal(quizSpeech(read, false), null);
assert.equal(quizSpeech(read, true).key, recordingKey('read, read', 'read-present-past'));
assert.match(quizSpeech(read, true).text, /Yesterday/);

const registry = JSON.parse(fs.readFileSync(new URL('../src/data/english-recordings.json', import.meta.url), 'utf8'));
assert.equal(Object.keys(registry).length, 388, '등록 대본 수 388 불일치');
let minSize = Infinity;
let totalBytes = 0;
for (const key of targets) {
  const entry = registry[key];
  assert(entry, '누락된 대본 키: ' + key);
  assert.equal(entry.status, 'approved', '미승인 대본: ' + key);
  assert.equal(recordingKey(entry.text, entry.pronunciation), key, '대본 키 불일치: ' + key);
  const bytes = fs.readFileSync(new URL('../public/audio/en/' + entry.file, import.meta.url));
  assert(bytes.length >= 1024, '1KB 미만 파일: ' + entry.file + ' (' + bytes.length + 'B)');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, 'SHA-256 불일치: ' + entry.file);
  // MPEG-2 Layer III 24kHz Mono 프레임 경계 무결성 검사
  let pos = 0;
  while (pos < bytes.length) {
    const h = bytes.readUInt32BE(pos);
    assert((h >>> 21) === 2047 && ((h >>> 19) & 3) === 2 && ((h >>> 17) & 3) === 1 && ((h >>> 10) & 3) === 1 && ((h >>> 6) & 3) === 3, 'MP3 프레임 오류: ' + entry.file);
    const kbps = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160][(h >>> 12) & 15];
    assert(kbps > 0, 'MP3 비트레이트 오류: ' + entry.file);
    pos += Math.floor((72000 * kbps) / 24000) + ((h >>> 9) & 1);
  }
  assert.equal(pos, bytes.length, 'MP3 마지막 프레임 잘림: ' + entry.file);
  if (bytes.length < minSize) minSize = bytes.length;
  totalBytes += bytes.length;
}
console.log(
  `600문항 제출 전·해설·재도전 정책, 고유 대본 388/388(100%) 승인·MP3 프레임 무결성 검사 통과 (최소 ${minSize}B, 총 ${(totalBytes / 1024 / 1024).toFixed(2)}MB)`,
);
