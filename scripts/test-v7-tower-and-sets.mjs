/**
 * Starry Pets V7 종합 자동화 검증 스크립트
 * - Phase 2: cloud_dream 제거, 8개 활성 세트 시각 테마 & 2/3세트 판정, giantBullet 문구 정합성
 * - Phase 3: 도전의 탑 1~100층 규칙, 보스 20종 폴백 이미지 존재(0 404), 체크포인트·카드 5회 고정·A안 장비 꼼수 차단
 * - 뱃지 211종(기존 132 + 신규 79, 총 9,730★) 및 중복 지급 차단
 * - persist v12 -> v13 마이그레이션, 프로필 격리(Theo/Eden), JSON 백업·복원 호환성
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, '.tmp-v7-test');
fs.mkdirSync(OUT_DIR, { recursive: true });

// 브라우저 전역 모킹 (Zustand persist localStorage + window)
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear(),
};
globalThis.window = globalThis;

async function bundleEntry(entryRel, outName) {
  const outfile = path.join(OUT_DIR, outName);
  await build({
    entryPoints: [path.resolve(ROOT, entryRel)],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    define: {
      'import.meta.env.DEV': 'false',
      'import.meta.env.PROD': 'true',
      'import.meta.env': JSON.stringify({
        DEV: false,
        PROD: true,
        VITE_SUPABASE_URL: '',
        VITE_SUPABASE_ANON_KEY: '',
        VITE_SUPABASE_PUBLISHABLE_KEY: '',
        VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY: '',
      }),
    },
    logLevel: 'silent',
  });
  return import(`${pathToFileURL(outfile).href}?t=${Date.now()}`);
}

let passed = 0;
function check(label, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${label}`);
}

try {
  console.log('=== Starry Pets V7 자동화 검증 시작 ===\n');

  const gearsMod = await bundleEntry('src/data/gears.ts', 'gears.mjs');
  const visualsMod = await bundleEntry('src/data/gearSetVisuals.ts', 'visuals.mjs');
  const engineTypesMod = await bundleEntry('src/engine/types.ts', 'engine-types.mjs');
  const towerBossMod = await bundleEntry('src/data/towerBosses.ts', 'tower-bosses.mjs');
  const towerMod = await bundleEntry('src/data/tower.ts', 'tower.mjs');
  const badgesMod = await bundleEntry('src/data/badges.ts', 'badges.mjs');
  const storeMod = await bundleEntry('src/store/useGameStore.ts', 'store.mjs');

  console.log('[1] Phase 2 — 데이터 정리 및 2/3세트 판정 검증');
  check('빈 세트 cloud_dream 제거 및 8개 활성 세트 확인', () => {
    assert.equal(gearsMod.GEAR_SETS.cloud_dream, undefined);
    const setIds = Object.keys(gearsMod.GEAR_SETS);
    assert.equal(setIds.length, 8);
    assert.deepEqual(setIds.sort(), Object.keys(visualsMod.GEAR_SET_VISUALS).sort());
    for (const sid of setIds) {
      const slots = new Set(
        gearsMod.GEAR_BASE_TEMPLATES.filter((t) => t.setId === sid).map((t) => t.slot),
      );
      assert.equal(slots.size, 3, `${sid} 세트는 3슬롯 모두 있어야 함`);
    }
  });

  check('giantBullet 시너지 문구가 실제 applySynergy 수식(+37.5% / +55%)과 일치', () => {
    const giant = engineTypesMod.SYNERGY_TEMPLATES.find((t) => t.id === 'giantBullet');
    assert.ok(giant);
    assert.match(giant.getDesc('rare'), /37\.5%/);
    assert.match(giant.getDesc('legend'), /55%/);
  });

  check('resolveEquippedSetStatus 0 / 2 / 3세트 판정 및 2세트 보너스 반환', () => {
    const mk = (slot, setId, passive = null) => ({
      id: `${slot}-${setId}`,
      templateId: 't',
      name: '테스트',
      slot,
      rarity: 'rare',
      dropStage: 1,
      attackBonus: 5,
      hpBonus: 10,
      moveSpeedBonus: 0,
      attackSpeedBonus: 0,
      setId,
      lockedSetPassiveId: passive,
      assetPath: '/assets/items/gear_hat_1.webp',
      acquiredAt: '2026-12-09',
    });

    const s0 = gearsMod.resolveEquippedSetStatus(
      mk('hat', 'star_knight'),
      mk('cape', 'flame_hero'),
      mk('charm', 'frost_ice'),
    );
    assert.equal(s0.tier, 0);

    const s2 = gearsMod.resolveEquippedSetStatus(
      mk('hat', 'star_knight'),
      mk('cape', 'star_knight'),
      mk('charm', 'flame_hero'),
    );
    assert.equal(s2.tier, 2);
    assert.equal(s2.setId, 'star_knight');
    assert.ok(s2.visual);
    assert.equal(s2.twoSetBonus?.atkPct, 0.08);

    const s3 = gearsMod.resolveEquippedSetStatus(
      mk('hat', 'flame_hero', 'boss_slayer'),
      mk('cape', 'flame_hero', 'boss_slayer'),
      mk('charm', 'flame_hero', 'boss_slayer'),
    );
    assert.equal(s3.tier, 3);
    assert.equal(s3.passiveId, 'boss_slayer');
    assert.ok(s3.visual);
  });

  console.log('\n[2] Phase 3 — 별빛 도전의 탑 100층·보스 20종·카드 5회·A안 장비 검증');
  check('보스 20종 신규 WebP 에셋 활성화(customAssetReady===true) 및 실파일 존재 확인', () => {
    assert.equal(towerBossMod.TOWER_BOSSES.length, 20);
    for (let i = 0; i < 20; i++) {
      const b = towerBossMod.TOWER_BOSSES[i];
      assert.equal(b.floor, (i + 1) * 5);
      assert.equal(b.customAssetReady, true, `${b.id} customAssetReady는 true여야 함`);
      const url = towerBossMod.getTowerBossImageUrl(b);
      assert.equal(url, b.customAssetPath);
      assert.ok(url.startsWith('/assets/bosses/boss_b') && url.endsWith('.webp'));
      const diskPath = path.join(ROOT, 'public', url.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `신규 보스 WebP 누락: ${diskPath}`);
      assert.ok(fs.statSync(diskPath).size > 0, `신규 보스 WebP 0B: ${diskPath}`);
      // 폴백 경로도 안전하게 보존되는지 확인
      const fbUrl = towerBossMod.getTowerBossImageUrl({ ...b, customAssetReady: false });
      assert.equal(fbUrl, b.fallbackAssetPath);
      const fbDiskPath = path.join(ROOT, 'public', fbUrl.replace(/^\//, ''));
      assert.ok(fs.existsSync(fbDiskPath), `폴백 이미지 누락: ${fbDiskPath}`);
    }
  });

  check('체크포인트 해금 규칙 (0F->[1], 17F->[1,6,11,16], 100F->96F까지 20개)', () => {
    assert.deepEqual(towerMod.getUnlockedTowerCheckpoints(0), [1]);
    assert.deepEqual(towerMod.getUnlockedTowerCheckpoints(17), [1, 6, 11, 16]);
    const all = towerMod.getUnlockedTowerCheckpoints(100);
    assert.equal(all.length, 20);
    assert.equal(all[0], 1);
    assert.equal(all[all.length - 1], 96);
  });

  check('강화 카드 총 5회 고정 규칙 (1층 시작 vs 체크포인트 시작)', () => {
    // 1층 시작: 1, 3, 5, 10, 15층에서만 정확히 5회
    let offered = 0;
    let bosses = 0;
    const picked1F = [];
    for (let f = 1; f <= 100; f++) {
      if (f % 5 === 0) bosses++;
      if (
        towerMod.shouldOfferTowerCardOnFloorClear({
          startFloor: 1,
          clearedFloor: f,
          cardsOfferedSoFar: offered,
          bossesDefeatedInRun: bosses,
        })
      ) {
        offered++;
        picked1F.push(f);
      }
    }
    assert.deepEqual(picked1F, [1, 3, 5, 10, 15]);
    assert.equal(offered, 5);

    // 16층 체크포인트 시작: 준비 3회 + 20F(1번째 보스) + 25F(2번째 보스) = 총 5회
    assert.equal(towerMod.getTowerInitialPrepCardPicks(16), 3);
    let offeredCp = 3;
    let bossesCp = 0;
    const pickedCp = [];
    for (let f = 16; f <= 100; f++) {
      if (f % 5 === 0) bossesCp++;
      if (
        towerMod.shouldOfferTowerCardOnFloorClear({
          startFloor: 16,
          clearedFloor: f,
          cardsOfferedSoFar: offeredCp,
          bossesDefeatedInRun: bossesCp,
        })
      ) {
        offeredCp++;
        pickedCp.push(f);
      }
    }
    assert.deepEqual(pickedCp, [20, 25]);
    assert.equal(offeredCp, 5);
  });

  check('1~100층 HP/ATK 앵커·X1~X4 리듬·동시 7마리 상한 검증', () => {
    assert.equal(towerMod.getTowerNormalHpMultiplier(1), 1.25);
    assert.equal(towerMod.getTowerNormalAtk(1), 13);
    assert.equal(towerMod.getTowerBossHp(5), 2200);
    assert.equal(towerMod.getTowerBossAtk(5), 22);
    assert.equal(towerMod.getTowerBossHp(50), 115000);
    assert.equal(towerMod.getTowerBossHp(100), 620000);
    assert.equal(towerMod.getTowerBossAtk(100), 420);

    for (let f = 1; f <= 100; f++) {
      const cfg = towerMod.getTowerFloorConfig(f);
      assert.ok(cfg.initialSpawnCount <= 7, `${f}층 초기 스폰 7마리 초과`);
      if (f % 5 === 4) {
        assert.equal(cfg.rhythm, 'elite');
        assert.ok(cfg.eliteCount >= 1 && cfg.eliteCount <= 2);
        assert.ok(cfg.eliteHpMultiplier >= 2.5 && cfg.eliteHpMultiplier <= 3.0);
      }
    }
  });

  check('A안 층수별 5등급 장비 확률표 합계 100%(1.0) 검증', () => {
    for (const fl of [5, 10, 15, 25, 30, 45, 50, 70, 75, 95, 100]) {
      const rates = gearsMod.getTowerEquipmentRarityRates(fl);
      const sum = Object.values(rates).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - 1) < 1e-9, `${fl}층 확률 합계가 1.0이 아님: ${sum}`);
    }
  });

  console.log('\n[3] 뱃지 211종 (기존 132 + 신규 79, 총 9,730★) 검증');
  check('뱃지 수량·중복 ID 없음·별 보상 총합 일치', () => {
    const all = badgesMod.ALL_BADGES;
    const ids = new Set(all.map((b) => b.id));
    assert.equal(ids.size, all.length, '중복 뱃지 ID 발견');
    const towerBadges = all.filter((b) => b.category === 'tower');
    const legacyBadges = all.filter((b) => b.category !== 'tower');
    assert.equal(legacyBadges.length, 132);
    assert.equal(towerBadges.length, 79);
    assert.equal(all.length, 211);

    const legacyStars = legacyBadges.reduce((a, b) => a + b.rewardStars, 0);
    const towerStars = towerBadges.reduce((a, b) => a + b.rewardStars, 0);
    assert.equal(legacyStars, 7400);
    assert.equal(towerStars, 2330);
    assert.equal(legacyStars + towerStars, 9730);
  });

  console.log('\n[4] 스토어 통합 · persist v12->v13 마이그레이션 · 프로필 격리 · A안 꼼수 차단 검증');
  const useGameStore = storeMod.useGameStore;

  check('persist 저장 키 starry-pets-storage-v4 및 version 13+ (v14 호환) 확인', () => {
    assert.equal(useGameStore.persist.getOptions().name, 'starry-pets-storage-v4');
    assert.ok(useGameStore.persist.getOptions().version >= 13);
  });

  check('v12 구세이브 migrate(v12->v13) 및 JSON 복원 시 stageProgress[1..10]·seenUnlockedBadgeIds 보존 & v13 타워 필드 초기화', () => {
    const legacyV12Payload = {
      activeProfileKey: 'theo',
      stars: 350,
      starterSelected: true,
      tutorialCompleted: true,
      pets: [
        {
          id: 'pet-corgi-1',
          speciesId: 'corgi',
          nickname: '코기',
          stage: 'child',
          exp: 260,
          level: 1,
          equippedAccessoryId: null,
        },
        {
          id: 'pet-egg-1',
          speciesId: 'cat',
          nickname: '알냥이',
          stage: 'egg',
          exp: 0,
          level: 1,
          equippedAccessoryId: null,
        },
      ],
      currentPetId: 'pet-corgi-1',
      selectedAdventurePetId: 'pet-corgi-1',
      highestStageCleared: 4,
      stageProgress: {
        1: { stage: 1, theme: 'meadow', unlocked: true, clearCount: 3, bossFigureUnlocked: true, trophyTier: 'silver' },
        2: { stage: 2, theme: 'toy_castle', unlocked: true, clearCount: 1, bossFigureUnlocked: true, trophyTier: 'bronze' },
      },
      equipmentInventory: [
        {
          id: 'legacy-hat-1',
          templateId: 'hat-star-knight',
          name: '별빛 기사의 투구',
          slot: 'hat',
          rarity: 'rare',
          dropStage: 2,
          attackBonus: 12,
          hpBonus: 30,
          moveSpeedBonus: 2,
          attackSpeedBonus: 0.02,
          setId: 'star_knight',
          assetPath: '/assets/items/gear_hat_knight.png',
          acquiredAt: '2026-12-01',
        },
      ],
      seenUnlockedBadgeIds: ['att_streak_3'],
      profiles: [
        { id: 'theo', name: 'Theo', createdAt: '2026-12-01' },
        { id: 'eden', name: 'Eden', createdAt: '2026-12-01' },
      ],
      profileSnapshots: {},
    };

    // 1) persist v12 -> v13 migrate 직접 검증
    const migrateFn = useGameStore.persist.getOptions().migrate;
    assert.equal(typeof migrateFn, 'function');
    const migrated = migrateFn(legacyV12Payload, 12);
    assert.equal(migrated.towerHighestFloor, 0);
    assert.equal(migrated.towerDailyAttemptsUsed, 0);
    assert.deepEqual(migrated.towerDefeatedBossIds, []);
    assert.equal(migrated.stageProgress[1].clearCount, 3);
    assert.deepEqual(migrated.seenUnlockedBadgeIds, ['att_streak_3']);

    // 2) JSON 백업 복원(importSaveJson) 검증
    const legacyJson = JSON.stringify({
      version: 6,
      exportedAt: '2026-12-01T00:00:00.000Z',
      data: legacyV12Payload,
    });
    const ok = useGameStore.getState().importSaveJson(legacyJson);
    assert.equal(ok, true);
    const st = useGameStore.getState();
    assert.equal(st.stars, 350);
    assert.equal(st.highestStageCleared, 4);
    assert.equal(st.stageProgress[1].clearCount, 3);
    assert.equal(st.stageProgress[1].trophyTier, 'silver');
    assert.equal(st.towerHighestFloor, 0);
    assert.equal(st.towerDailyAttemptsUsed, 0);
    assert.deepEqual(st.towerDefeatedBossIds, []);
    assert.deepEqual(st.seenUnlockedBadgeIds, ['att_streak_3']);
    // Phase 1 WebP .png -> .webp 자동 보정 유지 확인
    assert.equal(st.equipmentInventory[0].assetPath, '/assets/items/gear_hat_knight.webp');
  });

  check('알(egg) 펫 도전의 탑 입장 차단 확인', () => {
    const prevPets = useGameStore.getState().pets;
    useGameStore.setState({
      pets: prevPets.filter((p) => p.stage === 'egg'),
      selectedAdventurePetId: 'pet-egg-1',
    });
    const res = useGameStore.getState().startTowerRun(1);
    assert.equal(res.ok, false);
    useGameStore.setState({
      pets: prevPets,
      selectedAdventurePetId: 'pet-corgi-1',
    });
  });

  check('하루 3회 무료 입장(0★) 및 일반 모험 첫 무료 횟수 미침범 확인', () => {
    const starsBefore = useGameStore.getState().stars;
    assert.equal(useGameStore.getState().getTowerRemainingAttempts(), 3);
    assert.equal(useGameStore.getState().startTowerRun(1).ok, true);
    assert.equal(useGameStore.getState().startTowerRun(1).ok, true);
    assert.equal(useGameStore.getState().startTowerRun(1).ok, true);
    assert.equal(useGameStore.getState().getTowerRemainingAttempts(), 0);
    // 4번째 시도 차단
    assert.equal(useGameStore.getState().startTowerRun(1).ok, false);
    // 별 입장료 0★
    assert.equal(useGameStore.getState().stars, starsBefore);
    // 일반 모험 오늘 0회 유지 (첫 모험 무료 보호!)
    assert.equal(useGameStore.getState().getTodayRecord().adventuresPlayed, 0);
  });

  check('보스 돌파 정산(A안 1개 장비 + 신규 뱃지 별만 지급, 직접 별 0★) & 중복 지급 차단', () => {
    const starsBefore = useGameStore.getState().stars;
    const invBefore = useGameStore.getState().equipmentInventory.length;
    const summary1 = useGameStore.getState().completeTowerRun({
      startFloor: 1,
      highestClearedFloor: 10,
      highestBossFloorInRun: 10,
      defeatedBossIdsInRun: ['B01', 'B02'],
      monstersKilled: 42,
      petSpeciesId: 'corgi',
    });
    assert.equal(summary1.highestClearedFloor, 10);
    assert.deepEqual(summary1.newlyUnlockedCheckpoints, [6, 11]);
    assert.ok(summary1.rewardGear !== null);
    assert.equal(summary1.rewardGear.dropStage, 10);
    assert.equal(useGameStore.getState().equipmentInventory.length, invBefore + 1);
    assert.ok(summary1.newBadges.length > 0);
    // 직접 별 보상 0★, 오직 뱃지 보너스 별만 증가
    assert.equal(useGameStore.getState().stars, starsBefore + summary1.badgeBonusStars);

    // 같은 기록으로 다시 정산 시 이미 획득한 뱃지는 중복 지급 0★
    const starsAfter1 = useGameStore.getState().stars;
    const summary2 = useGameStore.getState().completeTowerRun({
      startFloor: 1,
      highestClearedFloor: 10,
      highestBossFloorInRun: 10,
      defeatedBossIdsInRun: ['B01', 'B02'],
      monstersKilled: 5,
      petSpeciesId: 'corgi',
    });
    assert.equal(summary2.badgeBonusStars, 0);
    assert.equal(summary2.newBadges.length, 0);
    assert.equal(useGameStore.getState().stars, starsAfter1);
  });

  check('A안 꼼수 차단: 체크포인트 시작 후 보스 0체 처치 종료 시 장비 0개', () => {
    const invBefore = useGameStore.getState().equipmentInventory.length;
    const summary = useGameStore.getState().completeTowerRun({
      startFloor: 11,
      highestClearedFloor: 13,
      highestBossFloorInRun: 0,
      defeatedBossIdsInRun: [],
      monstersKilled: 15,
      petSpeciesId: 'corgi',
    });
    assert.equal(summary.rewardGear, null);
    assert.equal(useGameStore.getState().equipmentInventory.length, invBefore);
    assert.equal(useGameStore.getState().towerHighestFloor, 13);
  });

  check('자녀 프로필(Theo / Eden) 도전의 탑 기록 완전 분리 & JSON 내보내기·복원', () => {
    useGameStore.getState().switchProfile('eden');
    assert.equal(useGameStore.getState().towerHighestFloor, 0);
    assert.equal(useGameStore.getState().towerDailyAttemptsUsed, 0);
    assert.deepEqual(useGameStore.getState().towerDefeatedBossIds, []);

    useGameStore.getState().switchProfile('theo');
    assert.equal(useGameStore.getState().towerHighestFloor, 13);
    assert.deepEqual(useGameStore.getState().towerDefeatedBossIds, ['B01', 'B02']);

    const exported = useGameStore.getState().exportSaveJson();
    useGameStore.getState().resetAllData();
    assert.equal(useGameStore.getState().towerHighestFloor, 0);
    assert.equal(useGameStore.getState().importSaveJson(exported), true);
    assert.equal(useGameStore.getState().towerHighestFloor, 13);
    assert.deepEqual(useGameStore.getState().towerDefeatedBossIds, ['B01', 'B02']);
  });

  console.log(`\n=== 모든 V7 자동화 검증 통과 (${passed}/${passed} PASS) ===`);
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
}
