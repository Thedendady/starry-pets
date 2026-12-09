/**
 * Starry Pets public/assets/ PNG -> WebP 일괄 최적화 스크립트
 * - 대상: public/assets/{rooms, pets, furniture, monsters, items} 하위 .png 파일만 처리
 * - 제외: art/ 원본, public/audio/, public/icon-192.png, public/icon-512.png, public/manifest.json
 * - 기본 실행 시 기존 PNG를 보존하고 .webp 사본 생성 + 디코딩·알파·용량 검증만 수행
 * - 중복 PNG 정리는 별도 검증 완료 후 `--clean-png` 옵션으로만 수행
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ASSETS_ROOT = path.join(ROOT, 'public', 'assets');

/** items/ 중 모달·전투 캔버스에 크게 표시되어 512x512 기준을 적용하는 에셋 */
const LARGE_ITEM_FILES = new Set(['gift_box.png', 'loot_chest.png']);

const FOLDER_RULES = {
  rooms: {
    label: 'rooms (방 배경)',
    maxWidth: 1280,
    maxHeight: null,
    quality: 86,
    alphaQuality: null,
    effort: 6,
    expectAlpha: false,
  },
  pets: {
    label: 'pets (펫 7종×3단계)',
    maxWidth: 512,
    maxHeight: 512,
    quality: 84,
    alphaQuality: 92,
    effort: 6,
    expectAlpha: true,
  },
  furniture: {
    label: 'furniture (가구·소품)',
    maxWidth: 512,
    maxHeight: 512,
    quality: 84,
    alphaQuality: 92,
    effort: 6,
    expectAlpha: true,
  },
  monsters: {
    label: 'monsters (몬스터·보스)',
    maxWidth: 512,
    maxHeight: 512,
    quality: 84,
    alphaQuality: 92,
    effort: 6,
    expectAlpha: true,
  },
  items: {
    label: 'items (아이콘·상자·장비)',
    maxWidth: 256,
    maxHeight: 256,
    quality: 84,
    alphaQuality: 92,
    effort: 6,
    expectAlpha: true,
  },
};

function fmtMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fmtKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function fmtPct(before, after) {
  if (before <= 0) return '0.0%';
  return `-${(((before - after) / before) * 100).toFixed(1)}%`;
}

async function optimizeFolder(folderName, rule) {
  const dirPath = path.join(ASSETS_ROOT, folderName);
  if (!fs.existsSync(dirPath)) {
    throw new Error(`대상 폴더가 존재하지 않습니다: ${dirPath}`);
  }

  const pngFiles = fs
    .readdirSync(dirPath)
    .filter((f) => f.toLowerCase().endsWith('.png'))
    .sort();

  const summary = {
    folder: folderName,
    count: pngFiles.length,
    beforeBytes: 0,
    afterBytes: 0,
    alphaPreservedCount: 0,
    sourceNoAlphaFiles: [],
    items512: [],
    items256: [],
    details: [],
  };

  for (const fileName of pngFiles) {
    const srcPath = path.join(dirPath, fileName);
    const outName = fileName.replace(/\.png$/i, '.webp');
    const outPath = path.join(dirPath, outName);

    const srcStat = fs.statSync(srcPath);
    const srcMeta = await sharp(srcPath).metadata();
    if (!srcMeta.width || !srcMeta.height) {
      throw new Error(`원본 PNG 메타데이터 읽기 실패: ${srcPath}`);
    }

    let maxWidth = rule.maxWidth;
    let maxHeight = rule.maxHeight;
    if (folderName === 'items') {
      if (LARGE_ITEM_FILES.has(fileName)) {
        maxWidth = 512;
        maxHeight = 512;
        summary.items512.push(outName);
      } else {
        maxWidth = 256;
        maxHeight = 256;
        summary.items256.push(outName);
      }
    }

    let pipeline = sharp(srcPath);
    if (folderName === 'rooms') {
      // 불투명 방 배경: 가로 최대 1280px, 원본 확대 금지, 4:3 비율 및 기존 1200x896 유지
      pipeline = pipeline.resize({
        width: maxWidth,
        withoutEnlargement: true,
      });
    } else {
      // 투명 배경 에셋: fit: inside + 원본 확대 금지 + 알파 채널 보존
      pipeline = pipeline.resize({
        width: maxWidth,
        height: maxHeight,
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    const webpOptions = {
      quality: rule.quality,
      effort: rule.effort,
    };
    if (rule.alphaQuality !== null) {
      webpOptions.alphaQuality = rule.alphaQuality;
    }

    await pipeline.webp(webpOptions).toFile(outPath);

    // 변환 결과 즉시 무결성 검증
    const outStat = fs.statSync(outPath);
    if (outStat.size <= 0) {
      throw new Error(`출력 WebP 파일 크기가 0바이트입니다: ${outPath}`);
    }

    const outMeta = await sharp(outPath).metadata();
    if (outMeta.format !== 'webp' || !outMeta.width || !outMeta.height) {
      throw new Error(`출력 WebP 디코딩 검증 실패: ${outPath}`);
    }
    if (outMeta.width > srcMeta.width || outMeta.height > srcMeta.height) {
      throw new Error(
        `원본보다 확대되었습니다(${srcMeta.width}x${srcMeta.height} -> ${outMeta.width}x${outMeta.height}): ${outPath}`,
      );
    }

    if (rule.expectAlpha) {
      if (srcMeta.hasAlpha) {
        if (!outMeta.hasAlpha) {
          throw new Error(`알파 채널(투명 배경) 손실 감지: ${outPath}`);
        }
        summary.alphaPreservedCount += 1;
      } else {
        summary.sourceNoAlphaFiles.push(fileName);
      }
    }

    summary.beforeBytes += srcStat.size;
    summary.afterBytes += outStat.size;
    summary.details.push({
      file: outName,
      srcDims: `${srcMeta.width}x${srcMeta.height}`,
      outDims: `${outMeta.width}x${outMeta.height}`,
      beforeBytes: srcStat.size,
      afterBytes: outStat.size,
      hasAlpha: Boolean(outMeta.hasAlpha),
    });
  }

  return summary;
}

async function cleanDuplicatePngs() {
  let deletedCount = 0;
  let freedBytes = 0;

  for (const folderName of Object.keys(FOLDER_RULES)) {
    const dirPath = path.join(ASSETS_ROOT, folderName);
    const pngFiles = fs
      .readdirSync(dirPath)
      .filter((f) => f.toLowerCase().endsWith('.png'))
      .sort();

    for (const fileName of pngFiles) {
      const pngPath = path.join(dirPath, fileName);
      const webpPath = path.join(dirPath, fileName.replace(/\.png$/i, '.webp'));
      if (!fs.existsSync(webpPath)) {
        throw new Error(`대응 WebP가 없어 PNG 삭제를 중단합니다: ${webpPath}`);
      }
      const webpMeta = await sharp(webpPath).metadata();
      if (webpMeta.format !== 'webp' || !webpMeta.width || !webpMeta.height) {
        throw new Error(`대응 WebP 검증 실패로 PNG 삭제를 중단합니다: ${webpPath}`);
      }
      const stat = fs.statSync(pngPath);
      fs.unlinkSync(pngPath);
      deletedCount += 1;
      freedBytes += stat.size;
    }
  }

  console.log(
    `\n[중복 PNG 정리 완료] 삭제 ${deletedCount}개, 절감 용량 ${fmtMb(freedBytes)} (${freedBytes.toLocaleString()} B)`,
  );
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--clean-png-only')) {
    await cleanDuplicatePngs();
    return;
  }

  console.log('=== Starry Pets public/assets/ WebP 일괄 최적화 시작 ===\n');
  const results = [];
  let totalFiles = 0;
  let totalBefore = 0;
  let totalAfter = 0;

  for (const [folderName, rule] of Object.entries(FOLDER_RULES)) {
    const res = await optimizeFolder(folderName, rule);
    results.push(res);
    totalFiles += res.count;
    totalBefore += res.beforeBytes;
    totalAfter += res.afterBytes;
    console.log(
      `[${res.folder.padEnd(9)}] ${String(res.count).padStart(2)}개 | ${fmtMb(res.beforeBytes).padStart(8)} -> ${fmtMb(res.afterBytes).padStart(7)} (${fmtPct(res.beforeBytes, res.afterBytes)}) | 알파 보존: ${
        rule.expectAlpha ? `${res.alphaPreservedCount}/${res.count}` : '불투명 대상'
      }`,
    );
    if (res.sourceNoAlphaFiles.length > 0) {
      console.log(`  참고(원본 PNG에 알파 없음): ${res.sourceNoAlphaFiles.join(', ')}`);
    }
  }

  console.log('\n---------------------------------------------------------------');
  console.log(
    `[전체 합계 ] ${totalFiles}개 | ${fmtMb(totalBefore)} (${totalBefore.toLocaleString()} B) -> ${fmtMb(totalAfter)} (${totalAfter.toLocaleString()} B) | 절감률 ${fmtPct(totalBefore, totalAfter)}`,
  );

  const itemsRes = results.find((r) => r.folder === 'items');
  if (itemsRes) {
    console.log(`\n[items 구분 적용] 512px(${itemsRes.items512.length}종): ${itemsRes.items512.join(', ')}`);
    console.log(`[items 구분 적용] 256px(${itemsRes.items256.length}종): ${itemsRes.items256.join(', ')}`);
  }

  const roomsRes = results.find((r) => r.folder === 'rooms');
  if (roomsRes) {
    console.log('\n[rooms 변환 상세]');
    for (const d of roomsRes.details) {
      console.log(
        `  - ${d.file}: ${d.srcDims} -> ${d.outDims} | ${fmtKb(d.beforeBytes)} -> ${fmtKb(d.afterBytes)} (${fmtPct(d.beforeBytes, d.afterBytes)})`,
      );
    }
  }

  if (args.has('--clean-png')) {
    await cleanDuplicatePngs();
  }
}

main().catch((err) => {
  console.error('[optimize-assets 실패]', err);
  process.exit(1);
});
