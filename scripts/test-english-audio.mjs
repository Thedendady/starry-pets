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

const candidates = JSON.parse(fs.readFileSync(new URL('./english-audio-candidates.json', import.meta.url)));
assert.equal(new Set(candidates.map(c => c.file)).size, 70);
assert.equal(candidates.filter(c => c.match === 'exact').length, 69);
for (const c of candidates) {
  const bytes = fs.readFileSync(new URL('../public/audio/en/' + c.file, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), c.sha256, c.file);
  const key = recordingKey(c.text);
  if (c.match === 'exact') assert(targets.has(key), c.file);
  else assert(targets.has(key.replace(/\.$/, '')), c.file);
}
console.log('600문항 제출 전·해설·재도전 정책, 고유 대본 388개, 기존 후보 70개 파일 지문 검사 통과');
