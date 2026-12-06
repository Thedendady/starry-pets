import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const PET_FILES = ['corgi.png', 'cat.png', 'tyrano.png', 'tricera.png'];
const PETS_DIR = path.resolve('public/assets/pets');

function isNearWhite(r, g, b, a, threshold = 232, chromaTol = 24) {
  if (a === 0) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r >= threshold && g >= threshold && b >= threshold && max - min <= chromaTol;
}

function processPetPng(fileName) {
  const filePath = path.join(PETS_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    console.log(`[SKIP] ${fileName}: 파일 없음`);
    return;
  }

  const buffer = fs.readFileSync(filePath);
  const png = PNG.sync.read(buffer);
  const { width, height, data } = png;

  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];

  const hasOpaqueWhiteCorner = corners.some((idx) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    return a > 10 && isNearWhite(r, g, b, a, 230, 28);
  });

  let clearedCount = 0;

  if (hasOpaqueWhiteCorner) {
    // 외곽 경계부터 연결된 흰 배경만 Flood-Fill BFS로 투명화 (내부 흰 털/눈 하이라이트 보존)
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;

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
        clearedCount++;
      }

      const x = p % width;
      const y = (p - x) / width;

      if (x > 0) tryEnqueue(x - 1, y);
      if (x + 1 < width) tryEnqueue(x + 1, y);
      if (y > 0) tryEnqueue(x, y - 1);
      if (y + 1 < height) tryEnqueue(x, y + 1);
    }

    // 1px 경계 흰색 테두리(halo) 부드럽게 정리
    const haloTargets = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (visited[p]) continue;
        const touchesBg =
          visited[p - 1] || visited[p + 1] || visited[p - width] || visited[p + width];
        if (!touchesBg) continue;

        const idx = p * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        if (a > 0 && isNearWhite(r, g, b, a, 200, 26)) {
          haloTargets.push(idx);
        }
      }
    }
    for (const idx of haloTargets) {
      data[idx + 3] = Math.round(data[idx + 3] * 0.25);
    }
  }

  // 투명 여백 자동 트림 (16px 안전 여백 유지)
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    console.log(`[WARN] ${fileName}: 불투명 픽셀 없음`);
    return;
  }

  const pad = 16;
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const outW = cropW + pad * 2;
  const outH = cropH + pad * 2;

  const outPng = new PNG({ width: outW, height: outH });
  outPng.data.fill(0);

  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      const srcIdx = ((minY + y) * width + (minX + x)) * 4;
      const dstIdx = ((y + pad) * outW + (x + pad)) * 4;
      outPng.data[dstIdx] = data[srcIdx];
      outPng.data[dstIdx + 1] = data[srcIdx + 1];
      outPng.data[dstIdx + 2] = data[srcIdx + 2];
      outPng.data[dstIdx + 3] = data[srcIdx + 3];
    }
  }

  fs.writeFileSync(filePath, PNG.sync.write(outPng));
  console.log(
    `[OK] ${fileName}: ${width}x${height} -> ${outW}x${outH} | 배경 투명화=${hasOpaqueWhiteCorner ? `예(${clearedCount}px)` : '이미 투명'}`,
  );
}

for (const file of PET_FILES) {
  processPetPng(file);
}
