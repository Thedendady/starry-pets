import fs from 'node:fs';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const QUIZ_FILE = path.resolve('src/data/quizzes/english.ts');
const OUT_DIR = path.resolve('public/audio/en');
fs.mkdirSync(OUT_DIR, { recursive: true });

// english.ts에서 모든 문제 ID와 ttsText 추출
const source = fs.readFileSync(QUIZ_FILE, 'utf8');
const lines = source.split(/\r?\n/);

const entries = [];
for (const line of lines) {
  const idMatch = line.match(/en(?:Multi|Input|Order)\('([^']+)'/);
  if (!idMatch) continue;
  const id = idMatch[1];

  const ttsMatch = line.match(/ttsText:\s*'([^']+)'/);
  let text = ttsMatch ? ttsMatch[1] : null;

  // enOrder는 ttsText가 생략된 경우 answer(5번째 인자)를 사용
  if (!text && line.includes('enOrder(')) {
    const orderMatch = line.match(/enOrder\('[^']+',\s*\d+,\s*'[^']+',\s*\[[^\]]+\],\s*'([^']+)'/);
    if (orderMatch) {
      text = orderMatch[1];
    }
  }

  if (text) {
    entries.push({ id, text });
  }
}

console.log(`추출된 영어 퀴즈 음성 항목: ${entries.length}개`);

async function synthesizeOne(entry, voiceName) {
  const outPath = path.join(OUT_DIR, `${entry.id}.mp3`);
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const { audioStream } = tts.toStream(entry.text);
  const chunks = [];
  await new Promise((resolve, reject) => {
    audioStream.on('data', (chunk) => chunks.push(chunk));
    audioStream.on('end', resolve);
    audioStream.on('error', reject);
  });

  const buf = Buffer.concat(chunks);
  if (buf.length < 200) {
    throw new Error(`생성된 오디오가 너무 작습니다 (${buf.length} bytes)`);
  }
  fs.writeFileSync(outPath, buf);
}

async function generateWithFallback(entry) {
  const voices = ['en-US-AnaNeural', 'en-US-JennyNeural'];
  let lastErr = null;
  for (const voice of voices) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await synthesizeOne(entry, voice);
        return voice;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }
  throw lastErr;
}

async function main() {
  const concurrency = 4;
  let index = 0;
  let successCount = 0;
  const usedVoices = new Set();

  async function worker() {
    while (index < entries.length) {
      const current = entries[index++];
      const voice = await generateWithFallback(current);
      usedVoices.add(voice);
      successCount++;
      if (successCount % 15 === 0 || successCount === entries.length) {
        console.log(`진행률: ${successCount}/${entries.length} 완료`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.mp3'));
  console.log(`완료! 생성된 MP3 파일 수: ${files.length}개 (사용 음성: ${[...usedVoices].join(', ')})`);
}

main().catch((err) => {
  console.error('TTS 생성 실패:', err);
  process.exit(1);
});
