import type { StudyGradeLevel, StudySubject } from '../types/game';

export type BadgeCategory =
  | 'attendance'
  | 'english'
  | 'math'
  | 'korean'
  | 'habit'
  | 'pet'
  | 'decor'
  | 'adventure';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary';

export interface BadgeMeta {
  id: string;
  category: BadgeCategory;
  tier: BadgeTier;
  title: string;
  description: string;
  icon: string;
  rewardStars: number;
  target: number;
  subject?: StudySubject;
  grade?: StudyGradeLevel;
}

export const BADGE_CATEGORY_LABELS: Record<BadgeCategory, string> = {
  attendance: '출석',
  english: '영어',
  math: '수학',
  korean: '한글',
  habit: '습관',
  pet: '육성',
  decor: '꾸미기',
  adventure: '모험',
};

export const BADGE_TIER_STYLE: Record<
  BadgeTier,
  { label: string; border: string; bg: string; badgeBg: string; text: string }
> = {
  bronze: { label: '브론즈', border: '#B45309', bg: '#FEF3C7', badgeBg: '#FDE68A', text: '#92400E' },
  silver: { label: '실버', border: '#64748B', bg: '#F1F5F9', badgeBg: '#E2E8F0', text: '#334155' },
  gold: { label: '골드', border: '#D97706', bg: '#FEF9C3', badgeBg: '#FDE047', text: '#854D0E' },
  diamond: { label: '다이아', border: '#0284C7', bg: '#E0F2FE', badgeBg: '#7DD3FC', text: '#075985' },
  legendary: { label: '전설', border: '#7C3AED', bg: '#F3E8FF', badgeBg: '#DDD6FE', text: '#5B21B6' },
};

const SUBJECT_NAMES: Record<StudySubject, string> = {
  english: '영어',
  math: '수학',
  korean: '한글',
};
const SUBJECTS: StudySubject[] = ['english', 'math', 'korean'];
const GRADES: StudyGradeLevel[] = [1, 2, 3, 4, 5, 6];

/** 1. 출석 뱃지 (14종: 연속 9종 + 누적 5종) */
const ATTENDANCE_BADGES: BadgeMeta[] = [
  { id: 'att_streak_3', category: 'attendance', tier: 'bronze', title: '3일 연속 출석', description: '3일 연속으로 Starry Pets 접속', icon: '📅', rewardStars: 10, target: 3 },
  { id: 'att_streak_7', category: 'attendance', tier: 'bronze', title: '일주일 개근상', description: '7일 연속으로 출석 달성', icon: '🗓️', rewardStars: 15, target: 7 },
  { id: 'att_streak_14', category: 'attendance', tier: 'silver', title: '2주 꾸준함', description: '14일 연속으로 출석 달성', icon: '✨', rewardStars: 25, target: 14 },
  { id: 'att_streak_20', category: 'attendance', tier: 'silver', title: '20일 성실 별', description: '20일 연속으로 출석 달성', icon: '🌟', rewardStars: 30, target: 20 },
  { id: 'att_streak_30', category: 'attendance', tier: 'gold', title: '한 달 개근왕', description: '30일 연속으로 출석 달성', icon: '🏅', rewardStars: 45, target: 30 },
  { id: 'att_streak_60', category: 'attendance', tier: 'gold', title: '두 달 습관 완성', description: '60일 연속으로 출석 달성', icon: '🎖️', rewardStars: 60, target: 60 },
  { id: 'att_streak_100', category: 'attendance', tier: 'diamond', title: '100일 연속 신화', description: '100일 연속으로 출석 달성', icon: '💎', rewardStars: 90, target: 100 },
  { id: 'att_streak_200', category: 'attendance', tier: 'diamond', title: '200일 별빛 약속', description: '200일 연속으로 출석 달성', icon: '🌠', rewardStars: 120, target: 200 },
  { id: 'att_streak_365', category: 'attendance', tier: 'legendary', title: '365일 1년 개근', description: '365일 연속으로 출석 달성', icon: '👑', rewardStars: 150, target: 365 },

  { id: 'att_total_10', category: 'attendance', tier: 'bronze', title: '누적 10일 출석', description: '총 10일 출석 체크 완료', icon: '☀️', rewardStars: 10, target: 10 },
  { id: 'att_total_30', category: 'attendance', tier: 'silver', title: '누적 30일 출석', description: '총 30일 출석 체크 완료', icon: '🌤️', rewardStars: 25, target: 30 },
  { id: 'att_total_50', category: 'attendance', tier: 'gold', title: '누적 50일 출석', description: '총 50일 출석 체크 완료', icon: '🌈', rewardStars: 40, target: 50 },
  { id: 'att_total_100', category: 'attendance', tier: 'diamond', title: '누적 100일 출석', description: '총 100일 출석 체크 완료', icon: '💫', rewardStars: 80, target: 100 },
  { id: 'att_total_365', category: 'attendance', tier: 'legendary', title: '누적 365일 출석', description: '총 365일 출석 체크 완료', icon: '🏆', rewardStars: 150, target: 365 },
];

/** 2. 영어·수학·한글 과목별 뱃지 (72종: 과목당 24종) */
const SUBJECT_BADGES: BadgeMeta[] = SUBJECTS.flatMap((subject) => {
  const sName = SUBJECT_NAMES[subject];
  const sIcon = subject === 'english' ? '🔤' : subject === 'math' ? '🔢' : '📖';

  // 1~6단계 마스터 (90% 이상 3회 연속)
  const masterBadges: BadgeMeta[] = GRADES.map((grade) => ({
    id: `master_${subject}_${grade}`,
    category: subject,
    tier: grade <= 2 ? 'bronze' : grade <= 4 ? 'silver' : 'gold',
    title: `${sName} ${grade}단계 마스터`,
    description: `${sName} ${grade}단계 90% 이상 3회 연속 달성`,
    icon: '🎖️',
    rewardStars: 30,
    target: 3,
    subject,
    grade,
  }));

  // 1~6단계 완주 (고유 100문제 완료)
  const clearBadges: BadgeMeta[] = GRADES.map((grade) => ({
    id: `clear_${subject}_${grade}`,
    category: subject,
    tier: grade <= 2 ? 'silver' : grade <= 4 ? 'gold' : 'diamond',
    title: `${sName} ${grade}단계 완주`,
    description: `${sName} ${grade}단계 고유 100문제 모두 풀이`,
    icon: sIcon,
    rewardStars: 50,
    target: 100,
    subject,
    grade,
  }));

  // 과목별 누적 풀이 (50, 150, 300, 500, 1000, 2000)
  const solveTiers: [number, BadgeTier, number][] = [
    [50, 'bronze', 15],
    [150, 'bronze', 25],
    [300, 'silver', 40],
    [500, 'gold', 60],
    [1000, 'diamond', 95],
    [2000, 'legendary', 140],
  ];
  const solveBadges: BadgeMeta[] = solveTiers.map(([target, tier, reward]) => ({
    id: `subj_solve_${subject}_${target}`,
    category: subject,
    tier,
    title: `${sName} ${target.toLocaleString()}문제 돌파`,
    description: `${sName} 누적 ${target.toLocaleString()}문제 풀이 달성`,
    icon: '✏️',
    rewardStars: reward,
    target,
    subject,
  }));

  // 과목별 100점 누적 (1, 5, 15, 30, 50, 100)
  const perfTiers: [number, BadgeTier, number][] = [
    [1, 'bronze', 15],
    [5, 'bronze', 25],
    [15, 'silver', 40],
    [30, 'gold', 60],
    [50, 'diamond', 90],
    [100, 'legendary', 140],
  ];
  const perfectBadges: BadgeMeta[] = perfTiers.map(([target, tier, reward]) => ({
    id: `subj_perfect_${subject}_${target}`,
    category: subject,
    tier,
    title: `${sName} 100점 ${target}회`,
    description: `${sName} 첫 시도 100점 ${target}회 달성`,
    icon: '💯',
    rewardStars: reward,
    target,
    subject,
  }));

  return [...masterBadges, ...clearBadges, ...solveBadges, ...perfectBadges];
});

/** 3. 학습 습관 뱃지 (12종) */
const HABIT_BADGES: BadgeMeta[] = [
  { id: 'habit_allround_1', category: 'habit', tier: 'bronze', title: '3과목 올라운더 I', description: '하루에 영어·수학·한글 3과목 모두 학습 1회', icon: '🌈', rewardStars: 20, target: 1 },
  { id: 'habit_allround_7', category: 'habit', tier: 'silver', title: '3과목 올라운더 II', description: '하루 3과목 모두 학습 7일 달성', icon: '🌟', rewardStars: 50, target: 7 },
  { id: 'habit_allround_30', category: 'habit', tier: 'diamond', title: '3과목 올라운더 III', description: '하루 3과목 모두 학습 30일 달성', icon: '👑', rewardStars: 120, target: 30 },

  { id: 'habit_review_10', category: 'habit', tier: 'bronze', title: '오답 정복왕 I', description: '오답 복습에서 10문제 재도전 성공', icon: '🔄', rewardStars: 15, target: 10 },
  { id: 'habit_review_50', category: 'habit', tier: 'silver', title: '오답 정복왕 II', description: '오답 복습에서 50문제 재도전 성공', icon: '💪', rewardStars: 35, target: 50 },
  { id: 'habit_review_150', category: 'habit', tier: 'gold', title: '오답 정복왕 III', description: '오답 복습에서 150문제 재도전 성공', icon: '🧠', rewardStars: 70, target: 150 },

  { id: 'habit_combo_20', category: 'habit', tier: 'bronze', title: '무결점 20콤보', description: '틀리지 않고 20문제 연속 정답', icon: '⚡', rewardStars: 20, target: 20 },
  { id: 'habit_combo_50', category: 'habit', tier: 'gold', title: '무결점 50콤보', description: '틀리지 않고 50문제 연속 정답', icon: '🔥', rewardStars: 50, target: 50 },
  { id: 'habit_combo_100', category: 'habit', tier: 'diamond', title: '무결점 100콤보', description: '틀리지 않고 100문제 연속 정답', icon: '🌠', rewardStars: 100, target: 100 },

  { id: 'habit_early_bird', category: 'habit', tier: 'silver', title: '부지런한 별', description: '오전 9시 이전에 퀴즈 학습 완료', icon: '🌅', rewardStars: 20, target: 1 },
  { id: 'habit_weekend_5', category: 'habit', tier: 'silver', title: '주말 학자 I', description: '주말(토/일) 학습 5회 달성', icon: '📚', rewardStars: 25, target: 5 },
  { id: 'habit_weekend_20', category: 'habit', tier: 'gold', title: '주말 학자 II', description: '주말(토/일) 학습 20회 달성', icon: '🎓', rewardStars: 60, target: 20 },
];

/** 4. 펫 육성 뱃지 (16종: 부화 3 + 성체 3 + 레벨 10) */
export const PET_LEVEL_MILESTONES: { level: number; title: string; reward: number; icon: string; tier: BadgeTier }[] = [
  { level: 10, title: 'Lv.10 새싹 파트너', reward: 15, icon: '🌱', tier: 'bronze' },
  { level: 25, title: 'Lv.25 반짝 단짝', reward: 20, icon: '✨', tier: 'bronze' },
  { level: 50, title: 'Lv.50 든든한 영웅', reward: 30, icon: '🛡️', tier: 'silver' },
  { level: 100, title: 'Lv.100 백레벨 챔피언', reward: 45, icon: '🔥', tier: 'silver' },
  { level: 250, title: 'Lv.250 별빛 수호자', reward: 60, icon: '🌠', tier: 'gold' },
  { level: 500, title: 'Lv.500 은하수 마스터', reward: 80, icon: '🪐', tier: 'gold' },
  { level: 1000, title: 'Lv.1000 천레벨 신화', reward: 100, icon: '💎', tier: 'diamond' },
  { level: 3000, title: 'Lv.3000 별빛 성좌', reward: 120, icon: '🌟', tier: 'diamond' },
  { level: 5000, title: 'Lv.5000 우주의 지배자', reward: 135, icon: '🌌', tier: 'legendary' },
  { level: 9999, title: 'Lv.9999 궁극의 전설', reward: 150, icon: '👑', tier: 'legendary' },
];

const PET_BADGES: BadgeMeta[] = [
  { id: 'pet_hatch_2', category: 'pet', tier: 'bronze', title: '펫 친구 2마리', description: '펫 2종 이상 부화 완료', icon: '🐣', rewardStars: 20, target: 2 },
  { id: 'pet_hatch_4', category: 'pet', tier: 'silver', title: '펫 친구 4마리', description: '펫 4종 이상 부화 완료', icon: '🐾', rewardStars: 40, target: 4 },
  { id: 'pet_hatch_6', category: 'pet', tier: 'gold', title: '펫 패밀리 완성', description: '펫 6종 모두 부화 완료', icon: '🏡', rewardStars: 80, target: 6 },
  { id: 'pet_adult_2', category: 'pet', tier: 'silver', title: '성체 파트너 2종', description: '서로 다른 펫 2종 성체 달성', icon: '⭐', rewardStars: 35, target: 2 },
  { id: 'pet_adult_4', category: 'pet', tier: 'gold', title: '성체 파트너 4종', description: '서로 다른 펫 4종 성체 달성', icon: '🌟', rewardStars: 70, target: 4 },
  { id: 'pet_adult_6', category: 'pet', tier: 'legendary', title: '올스타 성체 마스터', description: '펫 6종 이상 성체 달성', icon: '👑', rewardStars: 150, target: 6 },
  { id: 'pet_dino_trio', category: 'pet', tier: 'gold', title: '공룡 삼총사 완성', description: '티라노·트리케라·스피노 3종 공룡 모두 수집', icon: '🦖', rewardStars: 75, target: 3 },
  ...PET_LEVEL_MILESTONES.map((m) => ({
    id: `pet_lv_${m.level}`,
    category: 'pet' as const,
    tier: m.tier,
    title: m.title,
    description: `성체 펫 레벨 Lv.${m.level.toLocaleString()} 달성`,
    icon: m.icon,
    rewardStars: m.reward,
    target: m.level,
  })),
];

/** 5. 꾸미기 뱃지 (5종) */
const DECOR_BADGES: BadgeMeta[] = [
  { id: 'decor_own_10', category: 'decor', tier: 'bronze', title: '인테리어 새싹', description: '꾸미기 아이템 10종 수집', icon: '🎨', rewardStars: 15, target: 10 },
  { id: 'decor_own_20', category: 'decor', tier: 'silver', title: '인테리어 디자이너', description: '꾸미기 아이템 20종 수집', icon: '🛋️', rewardStars: 35, target: 20 },
  { id: 'decor_own_40', category: 'decor', tier: 'gold', title: '방 꾸미기 마스터', description: '꾸미기 아이템 40종 수집', icon: '🏰', rewardStars: 80, target: 40 },
  { id: 'decor_toys_3', category: 'decor', tier: 'bronze', title: '놀이방 완성!', description: '방에 서로 다른 장난감 3종 이상 동시 배치', icon: '🧸', rewardStars: 20, target: 3 },
  { id: 'decor_toys_5', category: 'decor', tier: 'gold', title: '장난감 천국', description: '방에 서로 다른 장난감 5종 이상 동시 배치', icon: '🎠', rewardStars: 45, target: 5 },
];

/** 6. 모험 뱃지 (12종: 추후 Phase 3~4 수치와 자동 연동) */
const ADVENTURE_BADGES: BadgeMeta[] = [
  { id: 'adv_stage_5', category: 'adventure', tier: 'bronze', title: '스테이지 5 돌파', description: '모험 스테이지 Lv.5 클리어', icon: '⚔️', rewardStars: 20, target: 5 },
  { id: 'adv_stage_10', category: 'adventure', tier: 'silver', title: '스테이지 10 돌파', description: '모험 스테이지 Lv.10 클리어', icon: '🛡️', rewardStars: 35, target: 10 },
  { id: 'adv_stage_25', category: 'adventure', tier: 'silver', title: '스테이지 25 돌파', description: '모험 스테이지 Lv.25 클리어', icon: '🗡️', rewardStars: 50, target: 25 },
  { id: 'adv_stage_50', category: 'adventure', tier: 'gold', title: '스테이지 50 돌파', description: '모험 스테이지 Lv.50 클리어', icon: '🔥', rewardStars: 70, target: 50 },
  { id: 'adv_stage_100', category: 'adventure', tier: 'diamond', title: '스테이지 100 돌파', description: '모험 스테이지 Lv.100 클리어', icon: '💎', rewardStars: 100, target: 100 },
  { id: 'adv_stage_500', category: 'adventure', tier: 'diamond', title: '스테이지 500 돌파', description: '모험 스테이지 Lv.500 클리어', icon: '🌠', rewardStars: 130, target: 500 },
  { id: 'adv_stage_1000', category: 'adventure', tier: 'legendary', title: '스테이지 1000 돌파', description: '모험 스테이지 Lv.1000 클리어', icon: '👑', rewardStars: 150, target: 1000 },

  { id: 'adv_boss_10', category: 'adventure', tier: 'bronze', title: '보스 헌터 I', description: '보스 누적 10회 처치', icon: '👾', rewardStars: 25, target: 10 },
  { id: 'adv_boss_50', category: 'adventure', tier: 'gold', title: '보스 헌터 II', description: '보스 누적 50회 처치', icon: '🐉', rewardStars: 60, target: 50 },
  { id: 'adv_boss_100', category: 'adventure', tier: 'diamond', title: '보스 헌터 III', description: '보스 누적 100회 처치', icon: '🏆', rewardStars: 110, target: 100 },

  { id: 'adv_set_gear', category: 'adventure', tier: 'gold', title: '세트 장비 첫 완성', description: '모자·망토·부적 3부위 모두 장착 완료', icon: '✨', rewardStars: 40, target: 1 },
  { id: 'adv_legend_gear', category: 'adventure', tier: 'legendary', title: '전설의 보물 발견', description: '전설 이상 등급 전투 장비 획득', icon: '🌟', rewardStars: 80, target: 1 },
];

/** 전체 131종 확장 뱃지 마스터 목록 */
export const ALL_BADGES: BadgeMeta[] = [
  ...ATTENDANCE_BADGES,
  ...SUBJECT_BADGES,
  ...HABIT_BADGES,
  ...PET_BADGES,
  ...DECOR_BADGES,
  ...ADVENTURE_BADGES,
];

export const BADGE_MAP: Record<string, BadgeMeta> = Object.fromEntries(
  ALL_BADGES.map((b) => [b.id, b]),
);
