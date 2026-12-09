import type { StageThemeId } from '../types/game';

/** V7 별빛 도전의 탑 보스 12종 재사용 패턴 모듈 ID */
export type TowerBossPatternId =
  | 'P01' // 1점: 직선 돌진 (예고 직선)
  | 'P02' // 1점: 점프 찍기 (원형 예고 충격파)
  | 'P03' // 1점: 부채꼴 3~5갈래 탄막
  | 'P04' // 1점: 다중 예고 낙하 장판 (3~5곳)
  | 'P05' // 2점: 지그재그 2연 돌진 (B16 2P 3연속)
  | 'P06' // 2점: 회전 회오리 추격
  | 'P07' // 2점: 360도 원형 탄막
  | 'P08' // 2점: 벽 반사탄 (테두리 1회 반사)
  | 'P09' // 2점: 유도 느린 별탄 (시간 후 소멸)
  | 'P10' // 2점: 십자·X자 레이저 빔 (예고선 후 발사)
  | 'P11' // 2점: 부하 쫄 소환 (2~3마리)
  | 'P12'; // 3점: 일시 보호막(3초 피해 감소) 및 반격 파동

export type TowerAct = 1 | 2 | 3 | 4;

export interface TowerBossMeta {
  id: string; // 'B01' ~ 'B20'
  floor: number; // 5, 10, ..., 100
  act: TowerAct;
  theme: StageThemeId;
  name: string;
  title: string;
  patterns: TowerBossPatternId[];
  phase2Desc: string;
  /** 추후 신규 보스 WebP 등록 시 교체될 경로 */
  customAssetPath: string;
  /** true로 전환 시 customAssetPath 즉시 사용 (현재 false -> 404 방지) */
  customAssetReady: boolean;
  /** 현재 404 없이 렌더링되는 기존 WebP 폴백 이미지 */
  fallbackAssetPath: string;
  /** 보스별 고유 색조·오라 색상 */
  fallbackTint: string;
  accentColor: string;
  /** 최초 처치 뱃지 보상 별 */
  firstKillBadgeStars: number;
}

/**
 * V7 별빛 도전의 탑 보스 20종 마스터 목록 (5층~100층, 5층 간격)
 * - 추후 public/assets/bosses/<파일명> 배치 후 customAssetReady: true 전환만으로 즉시 교체 가능
 */
export const TOWER_BOSSES: TowerBossMeta[] = [
  // ==================== 1막 (5~25층, 최초 처치 각 10★) ====================
  {
    id: 'B01',
    floor: 5,
    act: 1,
    theme: 'meadow',
    name: '도토리 집배원 다람쥐',
    title: '숲길 배달부',
    patterns: ['P01', 'P02'],
    phase2Desc: '2페이즈: 직선 돌진 속도 상승',
    customAssetPath: '/assets/bosses/boss_b01_acorn_squirrel.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_meadow.webp',
    fallbackTint: '#D97706',
    accentColor: '#FDE68A',
    firstKillBadgeStars: 10,
  },
  {
    id: 'B02',
    floor: 10,
    act: 1,
    theme: 'candy_forest',
    name: '딸기 크림 파티시에 곰',
    title: '달콤 제빵사',
    patterns: ['P03', 'P04'],
    phase2Desc: '2페이즈: 부채꼴 탄막 +1발 추가',
    customAssetPath: '/assets/bosses/boss_b02_strawberry_bear.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_candy.webp',
    fallbackTint: '#FB7185',
    accentColor: '#FFE4E6',
    firstKillBadgeStars: 10,
  },
  {
    id: 'B03',
    floor: 15,
    act: 1,
    theme: 'meadow',
    name: '산호 왕관 소라게 기사',
    title: '물결 방패수',
    patterns: ['P04', 'P02', 'P01'],
    phase2Desc: '2페이즈: 다중 낙하 장판 +1개 추가',
    customAssetPath: '/assets/bosses/boss_b03_coral_crab.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/mob_shielded.webp',
    fallbackTint: '#14B8A6',
    accentColor: '#99F6E4',
    firstKillBadgeStars: 10,
  },
  {
    id: 'B04',
    floor: 20,
    act: 1,
    theme: 'toy_castle',
    name: '반딧불 사서 부엉이',
    title: '서재의 지혜자',
    patterns: ['P11', 'P03'],
    phase2Desc: '2페이즈: 부하 쫄 소환 +1마리 추가',
    customAssetPath: '/assets/bosses/boss_b04_firefly_owl.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/mob_spawner.webp',
    fallbackTint: '#84CC16',
    accentColor: '#FEF08A',
    firstKillBadgeStars: 10,
  },
  {
    id: 'B05',
    floor: 25,
    act: 1,
    theme: 'space_station',
    name: '초승달 천문학자 여우',
    title: '1막 수호자',
    patterns: ['P07', 'P01'],
    phase2Desc: '2페이즈: 360도 원형 탄막 2연 발사',
    customAssetPath: '/assets/bosses/boss_b05_crescent_fox.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_space.webp',
    fallbackTint: '#818CF8',
    accentColor: '#FDE047',
    firstKillBadgeStars: 10,
  },

  // ==================== 2막 (30~50층, 최초 처치 각 15★) ====================
  {
    id: 'B06',
    floor: 30,
    act: 2,
    theme: 'meadow',
    name: '숲속 우체통 나무 골렘',
    title: '단단한 파수꾼',
    patterns: ['P05', 'P02', 'P04'],
    phase2Desc: '2페이즈: 점프 찍기 시 충격파 탄환 추가',
    customAssetPath: '/assets/bosses/boss_b06_mailbox_golem.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_meadow.webp',
    fallbackTint: '#92400E',
    accentColor: '#86EFAC',
    firstKillBadgeStars: 15,
  },
  {
    id: 'B07',
    floor: 35,
    act: 2,
    theme: 'candy_forest',
    name: '마카롱 케이크 여왕벌',
    title: '설탕빛 비행왕',
    patterns: ['P08', 'P03', 'P01'],
    phase2Desc: '2페이즈: 벽 반사탄 +1발 추가',
    customAssetPath: '/assets/bosses/boss_b07_macaron_bee.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_candy.webp',
    fallbackTint: '#F59E0B',
    accentColor: '#FBCFE8',
    firstKillBadgeStars: 15,
  },
  {
    id: 'B08',
    floor: 40,
    act: 2,
    theme: 'space_station',
    name: '진주 등대 해파리 마녀',
    title: '심해 광선의 마녀',
    patterns: ['P10', 'P04', 'P02'],
    phase2Desc: '2페이즈: 십자 레이저 직후 X자 교차 발사',
    customAssetPath: '/assets/bosses/boss_b08_pearl_jellyfish.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/mob_bomber.webp',
    fallbackTint: '#06B6D4',
    accentColor: '#E0F2FE',
    firstKillBadgeStars: 15,
  },
  {
    id: 'B09',
    floor: 45,
    act: 2,
    theme: 'toy_castle',
    name: '마법 잉크병 고양이 연금술사',
    title: '별잉크 제조사',
    patterns: ['P11', 'P09', 'P03'],
    phase2Desc: '2페이즈: 유도 별탄 +1발 추가',
    customAssetPath: '/assets/bosses/boss_b09_inkwell_cat.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_toy.webp',
    fallbackTint: '#7C3AED',
    accentColor: '#DDD6FE',
    firstKillBadgeStars: 15,
  },
  {
    id: 'B10',
    floor: 50,
    act: 2,
    theme: 'toy_castle',
    name: '황금 망원경 태엽 수호자',
    title: '2막 수호자',
    patterns: ['P06', 'P07', 'P04'],
    phase2Desc: '2페이즈: 회전 회오리 직후 원형 탄막 방출',
    customAssetPath: '/assets/bosses/boss_b10_clockwork_guardian.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_toy.webp',
    fallbackTint: '#EAB308',
    accentColor: '#7DD3FC',
    firstKillBadgeStars: 15,
  },

  // ==================== 3막 (55~75층, 최초 처치 각 20★) ====================
  {
    id: 'B11',
    floor: 55,
    act: 3,
    theme: 'meadow',
    name: '고대 떡갈나무 특급 사슴',
    title: '숲의 질주자',
    patterns: ['P05', 'P06', 'P08'],
    phase2Desc: '2페이즈: 지그재그 돌진 후 벽 반사탄 발사',
    customAssetPath: '/assets/bosses/boss_b11_oak_deer.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/mob_speedster.webp',
    fallbackTint: '#16A34A',
    accentColor: '#FDE68A',
    firstKillBadgeStars: 20,
  },
  {
    id: 'B12',
    floor: 60,
    act: 3,
    theme: 'candy_forest',
    name: '딸기 설탕 샹들리에 백조',
    title: '무도회의 별빛',
    patterns: ['P07', 'P09', 'P10'],
    phase2Desc: '2페이즈: 원형 탄막 엇박자 2연 발사',
    customAssetPath: '/assets/bosses/boss_b12_strawberry_swan.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_candy.webp',
    fallbackTint: '#EC4899',
    accentColor: '#FFF1F2',
    firstKillBadgeStars: 20,
  },
  {
    id: 'B13',
    floor: 65,
    act: 3,
    theme: 'meadow',
    name: '산호 궁전 대왕 거북',
    title: '바다 성채의 왕',
    patterns: ['P10', 'P08', 'P11'],
    phase2Desc: '2페이즈: 십자·X자 레이저 폭 확대',
    customAssetPath: '/assets/bosses/boss_b13_coral_turtle.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/mob_shielded.webp',
    fallbackTint: '#0284C7',
    accentColor: '#67E8F9',
    firstKillBadgeStars: 20,
  },
  {
    id: 'B14',
    floor: 70,
    act: 3,
    theme: 'volcano_canyon',
    name: '마도서 수호 반딧불 용',
    title: '서고의 고대룡',
    patterns: ['P12', 'P11', 'P09'],
    phase2Desc: '2페이즈: 보호막 해제 시 부하 쫄 즉시 소환',
    customAssetPath: '/assets/bosses/boss_b14_grimoire_dragon.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_volcano.webp',
    fallbackTint: '#65A30D',
    accentColor: '#FEF08A',
    firstKillBadgeStars: 20,
  },
  {
    id: 'B15',
    floor: 75,
    act: 3,
    theme: 'volcano_canyon',
    name: '만월 성좌 사자 수호신',
    title: '3막 수호자',
    patterns: ['P12', 'P05', 'P07'],
    phase2Desc: '2페이즈: 반격 파동과 360도 원형 탄막 동시 발동',
    customAssetPath: '/assets/bosses/boss_b15_constellation_lion.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_volcano.webp',
    fallbackTint: '#F97316',
    accentColor: '#FDE047',
    firstKillBadgeStars: 20,
  },

  // ==================== 4막 (80~100층, 최초 처치 각 25★) ====================
  {
    id: 'B16',
    floor: 80,
    act: 4,
    theme: 'space_station',
    name: '쌍꼬리 혜성 페가수스',
    title: '유성우의 천마',
    patterns: ['P12', 'P05', 'P06', 'P02'],
    phase2Desc: '2페이즈: 지그재그 돌진 3연속 전개',
    customAssetPath: '/assets/bosses/boss_b16_comet_pegasus.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_space.webp',
    fallbackTint: '#38BDF8',
    accentColor: '#FDE047',
    firstKillBadgeStars: 25,
  },
  {
    id: 'B17',
    floor: 85,
    act: 4,
    theme: 'candy_forest',
    name: '프리즘 성운 나비여왕',
    title: '무지개 성운의 지배자',
    patterns: ['P12', 'P07', 'P08', 'P03'],
    phase2Desc: '2페이즈: 벽 반사탄과 부채꼴 탄막 교차 발사',
    customAssetPath: '/assets/bosses/boss_b17_nebula_butterfly.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_candy.webp',
    fallbackTint: '#D946EF',
    accentColor: '#A5F3FC',
    firstKillBadgeStars: 25,
  },
  {
    id: 'B18',
    floor: 90,
    act: 4,
    theme: 'volcano_canyon',
    name: '일식 천체 피닉스',
    title: '태양과 그림자의 불사조',
    patterns: ['P12', 'P10', 'P09', 'P04'],
    phase2Desc: '2페이즈: 십자 + X자 레이저 연속 발사',
    customAssetPath: '/assets/bosses/boss_b18_eclipse_phoenix.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_volcano.webp',
    fallbackTint: '#EF4444',
    accentColor: '#FACC15',
    firstKillBadgeStars: 25,
  },
  {
    id: 'B19',
    floor: 95,
    act: 4,
    theme: 'space_station',
    name: '은하 시계탑 블랙홀 기사',
    title: '시공간의 수호 기사',
    patterns: ['P12', 'P11', 'P10', 'P06'],
    phase2Desc: '2페이즈: 소환 쫄 이동속도 대폭 상승',
    customAssetPath: '/assets/bosses/boss_b19_blackhole_knight.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_space.webp',
    fallbackTint: '#6366F1',
    accentColor: '#F472B6',
    firstKillBadgeStars: 25,
  },
  {
    id: 'B20',
    floor: 100,
    act: 4,
    theme: 'space_station',
    name: '성좌의 제왕 은하수 드래곤',
    title: '별빛 도전의 탑 최종 제왕',
    patterns: ['P12', 'P05', 'P07', 'P10'],
    phase2Desc: '2페이즈: 예고 시간 0.65초, 핵심 패턴 2종 연속 연계',
    customAssetPath: '/assets/bosses/boss_b20_galaxy_dragon.webp',
    customAssetReady: false,
    fallbackAssetPath: '/assets/monsters/boss_space.webp',
    fallbackTint: '#A855F7',
    accentColor: '#FFCF33',
    firstKillBadgeStars: 25,
  },
];

export const TOWER_BOSS_BY_ID: Record<string, TowerBossMeta> = Object.fromEntries(
  TOWER_BOSSES.map((b) => [b.id, b]),
);

export const TOWER_BOSS_BY_FLOOR: Record<number, TowerBossMeta> = Object.fromEntries(
  TOWER_BOSSES.map((b) => [b.floor, b]),
);

export function getTowerBossByFloor(floor: number): TowerBossMeta | undefined {
  return TOWER_BOSS_BY_FLOOR[floor];
}

export function getTowerBossById(id: string): TowerBossMeta | undefined {
  return TOWER_BOSS_BY_ID[id];
}

/**
 * 404 없는 안전한 타워 보스 이미지 경로 반환
 * - customAssetReady === false 동안은 /assets/bosses/에 네트워크 요청을 보내지 않음
 * - 추후 실제 WebP 파일 추가 후 customAssetReady: true로 변경하면 즉시 신규 일러스트 표시
 */
export function getTowerBossImageUrl(boss: TowerBossMeta): string {
  return boss.customAssetReady ? boss.customAssetPath : boss.fallbackAssetPath;
}
