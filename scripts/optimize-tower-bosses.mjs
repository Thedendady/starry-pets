/**
 * Starry Pets V7 별빛 도전의 탑 보스 20종 일괄 최적화 스크립트
 * - 원본: art/tower-bosses/*.png (절대 수정·삭제 금지)
 * - 출력: public/assets/bosses/*.webp (투명 배경 보존, 최대 512x512px, quality 84, alphaQuality 92, effort 6)
 * - 절차:
 *   1) 알파 채널 및 외곽 픽셀 검사
 *   2) 외곽이 불투명 흰색 배경인 경우에만 가장자리 시작 플러드 필(flood-fill) + 1px 경계 알파 정리 (내부 흰색 보존)
 *   3) 불필요한 투명 여백 정리(trim) + 캐릭터 가장자리 안전 패딩(10px) 부여
 *   4) 최대 512x512px (fit: inside, withoutEnlargement: true, 비율 유지) 리사이즈 및 WebP 인코딩
 *   5) 20종 모두 >0B, sharp().metadata() 디코딩, hasAlpha===true 자동 검증 및 전후 용량 집계
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = path.resolve('art/tower-bosses');
const OUT_DIR = path.resolve('public/assets/bosses');
const SAFE_PAD_PX = 10;
const MAX_SIZE = 512;

function isNearWhite(r, g, b, a, threshold = 230, chromaTol = 28) {
  if (a === 0) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r >= threshold && g >= threshold && b >= threshold && max - min <= chromaTol;
}

/**
 * 가장자리 시작 플러드 필로 외곽 불투명 흰 배경만 투명화 (캐릭터 내부 흰색 손상 방지)
 */
function cleanOuterWhiteBackgroundIfNeeded(data, width, height) {
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];

  // 외곽 테두리 샘플 중 불투명 흰색 비율 확인
  let opaqueWhiteEdges = 0;
  let totalEdgeSamples = 0;
  for (let x = 0; x < width; x += 4) {
    for (const y of [0, height - 1]) {
      const idx = (y * width + x) * 4;
      totalEdgeSamples++;
      if (data[idx + 3] > 20 && isNearWhite(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], 230, 28)) {
        opaqueWhiteEdges++;
      }
    }
  }
  for (let y = 0; y < height; y += 4) {
    for (const x of [0, width - 1]) {
      const idx = (y * width + x) * 4;
      totalEdgeSamples++;
      if (data[idx + 3] > 20 && isNearWhite(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], 230, 28)) {
        opaqueWhiteEdges++;
      }
    }
  }

  const hasOpaqueWhiteCorner = corners.some((idx) => {
    return (
      data[idx + 3] > 20 &&
      isNearWhite(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], 230, 28)
    );
  });

  if (!hasOpaqueWhiteCorner && opaqueWhiteEdges / Math.max(1, totalEdgeSamples) < 0.05) {
    return { floodFilled: false, clearedPixels: 0 };
  }

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  let clearedPixels = 0;

  const tryEnqueue = (x, y) => {
    const p = y * width + x;
    if (visited[p]) return;
    const idx = p * 4;
    if (isNearWhite(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], 228, 28)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const idx = p * 4;
    if (data[idx + 3] !== 0) {
      data[idx + 3] = 0;
      clearedPixels++;
    }
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x + 1 < width) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y + 1 < height) tryEnqueue(x, y + 1);
  }

  // 1px 경계 흰 테두리 부드럽게 정리
  const haloTargets = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (visited[p]) continue;
      const touchesBg =
        visited[p - 1] || visited[p + 1] || visited[p - width] || visited[p + width];
      if (!touchesBg) continue;
      const idx = p * 4;
      if (
        data[idx + 3] > 0 &&
        isNearWhite(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], 205, 26)
      ) {
        haloTargets.push(idx);
      }
    }
  }
  for (const idx of haloTargets) {
    data[idx + 3] = Math.round(data[idx + 3] * 0.25);
  }

  return { floodFilled: true, clearedPixels };
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function main() {
  if (!fs.existsSync(SRC_DIR)) {
    throw new Error(`원본 폴더가 존재하지 않습니다: ${SRC_DIR}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pngFiles = fs
    .readdirSync(SRC_DIR)
    .filter((f) => f.toLowerCase().endsWith('.png'))
    .sort();

  if (pngFiles.length !== 20) {
    throw new Error(`예상 보스 PNG 20종과 불일치: ${pngFiles.length}종 발견`);
  }

  console.log(`=== Starry Pets 도전의 탑 보스 ${pngFiles.length}종 WebP 최적화 시작 ===\n`);

  const results = [];
  let totalSrcBytes = 0;
  let totalOutBytes = 0;

  for (const fileName of pngFiles) {
    const srcPath = path.join(SRC_DIR, fileName);
    const webpName = fileName.replace(/\.png$/i, '.webp');
    const outPath = path.join(OUT_DIR, webpName);

    const srcStat = fs.statSync(srcPath);
    const srcMeta = await sharp(srcPath).metadata();
    const { data, info } = await sharp(srcPath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { width, height } = info;
    const { floodFilled, clearedPixels } = cleanOuterWhiteBackgroundIfNeeded(
      data,
      width,
      height,
    );

    // 유효 픽셀 경계 계산 (alpha > 12 기준: 미세 배경 잡음은 여백으로 취급하되 본체 글로우는 보존)
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      throw new Error(`유효 불투명 픽셀이 없습니다: ${fileName}`);
    }

    const extractLeft = Math.max(0, minX);
    const extractTop = Math.max(0, minY);
    const extractWidth = Math.min(width - extractLeft, maxX - minX + 1);
    const extractHeight = Math.min(height - extractTop, maxY - minY + 1);

    // 1) 트림된 본체를 (MAX_SIZE - SAFE_PAD_PX * 2) 내부에 비율 유지 리사이즈 후 10px 안전 패딩 확장
    const innerMax = MAX_SIZE - SAFE_PAD_PX * 2;
    const resizedBuf = await sharp(data, {
      raw: { width, height, channels: 4 },
    })
      .extract({
        left: extractLeft,
        top: extractTop,
        width: extractWidth,
        height: extractHeight,
      })
      .resize(innerMax, innerMax, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .extend({
        top: SAFE_PAD_PX,
        bottom: SAFE_PAD_PX,
        left: SAFE_PAD_PX,
        right: SAFE_PAD_PX,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({
        quality: 84,
        alphaQuality: 92,
        effort: 6,
      })
      .toBuffer();

    fs.writeFileSync(outPath, resizedBuf);

    // 변환 결과 즉시 검증 (>0B, 디코딩 가능, hasAlpha === true, <=512x512)
    const outStat = fs.statSync(outPath);
    if (outStat.size <= 0) {
      throw new Error(`출력 파일 크기가 0B입니다: ${webpName}`);
    }
    const outMeta = await sharp(outPath).metadata();
    if (!outMeta.width || !outMeta.height) {
      throw new Error(`WebP 디코딩 실패: ${webpName}`);
    }
    if (!outMeta.hasAlpha) {
      throw new Error(`알파 채널 손실: ${webpName}`);
    }
    if (outMeta.width > MAX_SIZE || outMeta.height > MAX_SIZE) {
      throw new Error(`최대 크기(512px) 초과: ${webpName} (${outMeta.width}x${outMeta.height})`);
    }

    totalSrcBytes += srcStat.size;
    totalOutBytes += outStat.size;
    const savedPct = ((1 - outStat.size / srcStat.size) * 100).toFixed(2);

    results.push({
      fileName,
      webpName,
      srcDim: `${srcMeta.width}x${srcMeta.height}`,
      outDim: `${outMeta.width}x${outMeta.height}`,
      srcBytes: srcStat.size,
      outBytes: outStat.size,
      savedPct,
      hasAlphaSrc: Boolean(srcMeta.hasAlpha),
      hasAlphaOut: Boolean(outMeta.hasAlpha),
      bgStatus: floodFilled ? `외곽 흰배경 투명화(${clearedPixels}px)` : '원본 투명 보존',
    });

    console.log(
      `[OK] ${webpName} | ${srcMeta.width}x${srcMeta.height} -> ${outMeta.width}x${outMeta.height} | ${formatMB(srcStat.size)} -> ${formatKB(outStat.size)} (-${savedPct}%) | alpha=${outMeta.hasAlpha} | ${floodFilled ? '플러드필' : '투명보존'}`,
    );
  }

  const totalSavedPct = ((1 - totalOutBytes / totalSrcBytes) * 100).toFixed(2);
  console.log('\n=== 최적화 완료 요약 ===');
  console.log(`변환 파일 수: ${results.length} / 20`);
  console.log(`원본 PNG 합계: ${formatMB(totalSrcBytes)} (${totalSrcBytes.toLocaleString()} bytes)`);
  console.log(`최적화 WebP 합계: ${formatMB(totalOutBytes)} (${totalOutBytes.toLocaleString()} bytes)`);
  console.log(`총 용량 절감률: -${totalSavedPct}%`);
  console.log(`알파 채널 보존: ${results.filter((r) => r.hasAlphaOut).length} / ${results.length}`);

  // 보고서 생성에 정확한 수치를 쓰기 위해 JSON 요약을 scratch에 출력할 수도 있도록 stdout JSON 옵션 지원
  if (process.argv.includes('--json')) {
    console.log('__JSON_START__');
    console.log(JSON.stringify({ results, totalSrcBytes, totalOutBytes, totalSavedPct }, null, 2));
    console.log('__JSON_END__');
  }
}

main().catch((err) => {
  console.error('[ERROR]', err);
  process.exit(1);
});
