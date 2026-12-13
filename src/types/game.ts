// Starry Pets (스타리 펫츠) V4 전역 게임 데이터 타입 정의

/** 4개 메인 탭 */
export type MainTab = 'room' | 'study' | 'adventure' | 'shop';

/** 학습 과목 (영어, 수학, 한글) */
export type StudySubject = 'english' | 'math' | 'korean';

/** 학습 난이도 (1단계 유치원 ~ 6단계 초등 6학년) */
export type StudyGradeLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** 펫 성장 4단계: 알 -> 아기(60) -> 어린이(150) -> 성체(300) */
export type PetGrowthStage = 'egg' | 'baby' | 'child' | 'adult';

/** 초기 4종 + V5 신규 3종 펫 종 ID (추후 확장 가능하도록 string 허용) */
export type CorePetSpeciesId =
  | 'corgi'
  | 'cat'
  | 'tyranno'
  | 'triceratops'
  | 'mochi'
  | 'cloudy'
  | 'spino';
export type PetSpeciesId = CorePetSpeciesId | (string & {});

/** 펫 기본 마스터 정보 */
export interface PetSpeciesMeta {
  id: PetSpeciesId;
  name: string;
  speciesLabel: string;
  defaultNickname: string;
  skillName: string;
  skillDescription: string;
  awakenedSkillName: string;
  awakenedSkillDescription: string;
  adultAuraColor: string;
  /** public/assets/pets/ 경로 기준 이미지 베이스명 (추후 2D PNG 교체용) */
  assetBase: string;
  themeColor: string;
  accentColor: string;
  eggPatternColor: string;
  speechLines: string[];
}

/** 사용자가 보유/육성 중인 개별 펫 상태 */
export interface OwnedPet {
  id: string;
  speciesId: PetSpeciesId;
  nickname: string;
  exp: number;
  stage: PetGrowthStage;
  /** 성체 달성 이후 무한 레벨 (Lv.1 ~ Lv.9,999) */
  level: number;
  /** 현재 성체 레벨 내 누적 경험치 */
  levelExp: number;
  equippedAccessoryId: string | null;
  adoptedAt: string;
  adultAchievedAt?: string;
}

/** 먹이 종류 */
export type FoodType = 'normalSnack' | 'specialMeal';

/** 보유 먹이 인벤토리 */
export interface FoodInventory {
  normalSnack: number;
  specialMeal: number;
}

/** 먹이 주기 / 경험치 획득 결과 (진화 및 성체 레벨업 체크용) */
export interface FeedResult {
  success: boolean;
  expGained: number;
  prevStage: PetGrowthStage;
  nextStage: PetGrowthStage;
  evolved: boolean;
  becameAdult: boolean;
  levelsGained: number;
  newLevel: number;
}

/** 꾸미기 아이템 카테고리 */
export type DecorCategory =
  | 'theme'
  | 'bed'
  | 'window'
  | 'rug'
  | 'toy'
  | 'wall'
  | 'accessory';

/** 꾸미기 아이템 마스터 정보 */
export interface DecorItem {
  id: string;
  name: string;
  category: DecorCategory;
  price: number;
  /** 4:3 방 컨테이너 기준 퍼센트(%) 좌표 */
  x: number;
  y: number;
  width: number;
  height: number;
  /** 선물 상자 전용 희귀 아이템 여부 */
  giftBoxExclusive: boolean;
  /** public/assets/ 경로 (추후 2D 카툰 PNG 교체용) */
  imageUrl: string;
  primaryColor: string;
  secondaryColor: string;
  description: string;
  /** 디자인 세트명 (상점 미리보기·설명 표기용, 별도 능력치·보상 없음) */
  setName?: string;
  /** 기존 랜덤 선물 상자 추첨 풀 제외 여부 (기존 확률 보존용) */
  excludeFromGiftBox?: boolean;
  /** 신규 비대칭 러그 전용 알 바닥 접지점 보정 (러그 박스 폭/높이 대비 비율 오프셋) */
  eggAnchorOffsetX?: number;
  eggAnchorOffsetY?: number;
  /** 전용 방 배경 자체에 창문이 그려져 있어 기존 window 슬롯을 화면에서만 숨길지 여부 */
  hasBuiltInWindow?: boolean;
  /** 전용 방 배경별 바닥 시작 최소 Y(%) 및 좌우 바닥 범위(%) — 해당 테마 표시·이동에만 적용 */
  floorMinY?: number;
  floorMinX?: number;
  floorMaxX?: number;
}

/** 선물 상자 개봉 결과 */
export interface GiftBoxResult {
  success: boolean;
  item?: DecorItem;
  isDuplicate?: boolean;
  refund?: number;
}

/** 방 안에 배치된 개별 가구 좌표 (4:3 방 기준 중심 퍼센트 %) */
export interface PlacedDecor {
  id: string;
  x: number;
  y: number;
}

/** 내 방 배치 슬롯 (단일 슬롯: 테마/침대/창문/러그, 다중 슬롯: 장난감/벽장식) */
export interface RoomPlacement {
  theme: string;
  bed: PlacedDecor | null;
  window: PlacedDecor | null;
  rug: PlacedDecor | null;
  toys: PlacedDecor[];
  wallDecos: PlacedDecor[];
}

/** 5등급 전투 장비 희귀도 (일반·고급·희귀·영웅·전설) */
export type EquipmentRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary';

/** 전투 장비 부위 */
export type EquipmentSlot = 'hat' | 'cape' | 'charm';

/** 전투 장비 아이템 (V5 Phase 4: 5등급 + 펫 시너지 + 3부위 세트 + 최초 1회 고정 랜덤 패시브) */
export interface CombatEquipment {
  id: string;
  templateId?: string;
  name: string;
  slot: EquipmentSlot;
  rarity: EquipmentRarity;
  /** 개별 장비 강화 단계 (0 = 미강화, 구세이브 호환용 선택 필드) */
  enhanceLevel?: number;
  dropStage?: number;
  attackBonus: number;
  hpBonus: number;
  moveSpeedBonus: number;
  attackSpeedBonus: number;
  critChanceBonus?: number;
  specialEffect?: string;
  /** 특정 펫과 시너지가 발동하는 전용 태그 */
  synergyPetId?: PetSpeciesId;
  synergyDesc?: string;
  /** 3부위 세트 장비 ID (모자+망토+부적 동일 setId 장착 시 세트 패시브 발동) */
  setId?: string;
  /** 최초 3부위 세트 장착 시 1회 추첨되어 영구 고정되는 랜덤 패시브 ID (null = 미감정) */
  lockedSetPassiveId?: string | null;
  /** public/assets/items/ 경로 */
  assetPath: string;
  acquiredAt: string;
}

/** 장착 중인 전투 장비 슬롯 */
export interface EquippedCombatGear {
  hat: string | null;
  cape: string | null;
  charm: string | null;
}

/** 영구 강화 4대 스탯 (최대 10Lv) */
export interface StatUpgrades {
  moveSpeed: number;
  attackSpeed: number;
  attackPower: number;
  maxHp: number;
}

/** 무한 스테이지 번호 (내부 상한 9,999 — UI에 끝 표기 금지) */
export type StageLevel = number;

/** 스테이지 테마 */
export type StageThemeId =
  | 'meadow'
  | 'toy_castle'
  | 'candy_forest'
  | 'volcano_canyon'
  | 'space_station';

/** 보스 트로피 등급 (0회 없음, 1회 동, 3회 은, 5회 금) */
export type TrophyTier = 'none' | 'bronze' | 'silver' | 'gold';

/** 스테이지별 진행 및 보스 피규어/트로피 기록 */
export interface StageProgress {
  stage: StageLevel;
  theme: StageThemeId;
  unlocked: boolean;
  clearCount: number;
  bossFigureUnlocked: boolean;
  trophyTier: TrophyTier;
}

/** 과목별 일일 학습 기록 */
export interface SubjectStudyStat {
  solved: number;
  correct: number;
}

/** 날짜별(YYYY-MM-DD) 학습 및 모험 기록 */
export interface DailyRecord {
  date: string;
  study: Record<StudySubject, SubjectStudyStat>;
  adventuresPlayed: number;
  /** 다음 날 오답 복습에서 다시 맞힌 문제 수 (주간 리포트 집계용) */
  nextDayReviewCorrectCount?: number;
  /** 당일 다음 날 오답 복습으로 획득한 추가 별 누적 (일일 상한 제어용) */
  nextDayReviewStarsEarned?: number;
}

/** 프로필별 오답 복습 이력 항목 (망각 곡선 1일 -> 3일 -> 7일 자동 복습 지원) */
export interface WrongHistoryItem {
  questionId: string;
  subject: StudySubject;
  /** 틀린 날짜 (KST YYYY-MM-DD) */
  wrongDate: string;
  /** 다음 날 오답 복습 완료(마스터) 여부 */
  reviewed: boolean;
  /** 복습 성공 날짜 (KST YYYY-MM-DD) */
  reviewedDate?: string;
  /** 다음 복습 예정일 (KST YYYY-MM-DD, 1일 -> 3일 -> 7일) */
  nextReviewDate?: string;
  /** 망각 곡선 복습 단계 (0: +1일, 1: +3일, 2: +7일) */
  reviewStage?: number;
  /** 연속 복습 정답 횟수 (3회 연속 정답 시 마스터 처리) */
  consecutiveCorrect?: number;
  /** 취약 영역 집계용 세부 영역 키 */
  areaKey?: string;
}

/** 오늘의 3분 퀘스트(영어 3 · 수학 3 · 한글 3) 진행 상태 */
export interface DailyQuestState {
  date: string;
  english: number;
  math: number;
  korean: number;
  claimed: boolean;
}

/** 세부 영역별 풀이·오답 통계 */
export interface StudyAreaStat {
  solved: number;
  wrong: number;
}

/** 주간 리포트 취약 영역 요약 항목 */
export interface WeakAreaSummary {
  areaKey: string;
  label: string;
  subject: StudySubject;
  solved: number;
  wrong: number;
  wrongRatePct: number;
}

/** 진행 중인 학습 퀴즈 세션 스냅샷 (새로고침·종료 후 이어하기 및 중복 보상 차단용) */
export interface ActiveQuizSession {
  sessionId: string;
  mode: 'standard' | 'next_day_review';
  subject: StudySubject;
  grade: StudyGradeLevel;
  phase: 'playing' | 'review_intro' | 'review';
  questionIds: string[];
  initialSetIds: string[];
  currentIdx: number;
  wrongQueueIds: string[];
  answerLogs: { questionId: string; isCorrect: boolean; isReview: boolean }[];
  firstTryCorrectCount: number;
  earnedQuestionStars: number;
  startedAt: string;
}

/** 자녀 프로필 메타 정보 */
export interface ChildProfileMeta {
  id: string;
  name: string;
  createdAt: string;
}

/** 학부모용 최근 7일 주간 학습 리포트 요약 */
export interface WeeklyStudyReport {
  days: number;
  startDate: string;
  endDate: string;
  /** 해당 기간 내 1문제 이상 풀거나 오답 복습을 완료한 공부 일수 */
  studyDays: number;
  solvedBySubject: Record<StudySubject, number>;
  correctBySubject: Record<StudySubject, number>;
  totalSolved: number;
  totalFirstTryCorrect: number;
  firstTryAccuracyPct: number;
  nextDayReviewCorrectCount: number;
  adventuresPlayed: number;
  /** 최근 7일 오답률 상위 취약 영역 (최대 2개) */
  weakAreas?: WeakAreaSummary[];
}

/** 학부모 설정 */
export interface ParentSettings {
  /** 과목별 기본 난이도 고정 (null이면 자유 선택) */
  fixedGradeBySubject: Record<StudySubject, StudyGradeLevel | null>;
  /** 일일 모험 횟수 제한 (1~5회 또는 null = 무제한) */
  dailyAdventureLimit: number | null;
  /** 선택형 4자리 PIN 잠금 활성화 여부 (기본값 false = 구구단 인증 유지) */
  pinEnabled?: boolean;
  /** 학부모가 설정한 4자리 숫자 PIN (pinEnabled=true일 때 사용) */
  pinCode?: string | null;
}

/** 클라우드 백업 충돌 정보 (오프라인 수정 중 서버 데이터가 변경된 경우) */
export interface BackupConflictInfo {
  profileId: string;
  localUpdatedAt: string | null;
  remoteUpdatedAt: string;
  remoteState: Record<string, unknown>;
  previousState: Record<string, unknown> | null;
}

/** 출석 보너스 알림 상태 */
export interface AttendanceBonusNotice {
  date: string;
  amount: number;
  streak: number;
}

/** 신규 뱃지 획득 토스트 알림 */
export interface BadgeUnlockNotice {
  badgeId: string;
  title: string;
  icon: string;
  rewardStars: number;
}

/** 별빛 도전의 탑 1판 정산 요약 */
export interface TowerRunSummary {
  startFloor: number;
  highestClearedFloor: number;
  prevHighestFloor: number;
  newlyUnlockedCheckpoints: number[];
  highestBossFloorInRun: number;
  defeatedBossIdsInRun: string[];
  rewardGear: CombatEquipment | null;
  monstersKilled: number;
  newBadges: BadgeUnlockNotice[];
  badgeBonusStars: number;
}

/** 전역 게임 상태 */
export interface GameState {
  /** 단일 재화: 학습 별 */
  stars: number;
  /** 현재 활성 탭 */
  activeTab: MainTab;
  /** 사운드 활성화 여부 */
  soundEnabled: boolean;

  /** 보유 펫 목록 및 현재 선택 펫 */
  pets: OwnedPet[];
  currentPetId: string;
  /** 내 방에서 함께 배회할 부화 완료 펫 ID 목록 (최대 6마리) */
  activeRoomPetIds: string[];
  /** 명예 진열장에 영구 전시된 성체 펫 종 ID 목록 */
  adultPetFigures: PetSpeciesId[];

  /** 보유 먹이 인벤토리 */
  foodInventory: FoodInventory;

  /** 펫 ID별 개별 착용 액세서리 맵 (OwnedPet.equippedAccessoryId와 동기화) */
  petAccessories: Record<string, string | null>;
  /** 꾸미기 인벤토리(보유 아이템 ID 목록) 및 방 배치 */
  ownedDecorIds: string[];
  roomPlacement: RoomPlacement;

  /** 전투 장비 인벤토리 및 장착 슬롯 */
  equipmentInventory: CombatEquipment[];
  equippedGear: EquippedCombatGear;

  /** 영구 강화 (4대 스탯 Lv.999 / 이속 Lv.200, 펫별 개별 스킬 Lv.1~100) */
  statUpgrades: StatUpgrades;
  petSkillLevel: number;
  /** 펫 ID별 개별 스킬 레벨 (Lv.1 ~ Lv.100) */
  petSkillLevels: Record<string, number>;

  /** 모험 출전 펫 ID (내 방 대표 펫과 독립, 부화한 펫만 선택 가능) */
  selectedAdventurePetId: string | null;
  /** 현재 도전 중인 모험 스테이지 (1부터 시작, 클리어 시 +1 무한 진행) */
  currentStage: number;
  /** 대표 보스 10종 피규어 및 트로피 기록 (명예 진열장용) */
  stageProgress: Record<number, StageProgress>;

  /** V5 학습 누적 & 확장 뱃지 컬렉션 (131종) */
  solvedQuestionIds: Record<string, true>;
  totalProblemsSolved: number;
  perfectSetCount: number;
  subjectSolvedCounts: Record<StudySubject, number>;
  subjectPerfectCounts: Record<StudySubject, number>;
  highScoreStreakByKey: Record<string, number>;
  masteredStageKeys: string[];
  allRounderDates: string[];
  reviewCorrectCount: number;
  currentCorrectCombo: number;
  maxCorrectCombo: number;
  earlyBirdCount: number;
  weekendStudyDates: string[];
  totalBossClears: number;
  highestStageCleared: number;
  unlockedBadgeIds: string[];
  unlockedBadgeDates: Record<string, string>;
  badgeToastQueue: BadgeUnlockNotice[];

  /** 출석 체크 */
  lastAttendanceDate: string | null;
  attendanceStreak: number;
  maxAttendanceStreak: number;
  totalAttendanceDays: number;
  /** 당일 출석 보너스 팝업/배너 표시용 */
  pendingAttendanceBonus: AttendanceBonusNotice | null;

  /** 학부모 설정 및 일일 기록 */
  parentSettings: ParentSettings;
  dailyRecords: Record<string, DailyRecord>;
  /** 성체 펫 경험치 공식 마이그레이션 버전 (멱등성 보장용: 2 = V5 재설계 공식) */
  expFormulaVersion: number;
  /** 스타팅 아기 펫 선택 완료 여부 (프로필별 독립 저장) */
  starterSelected: boolean;
  /** 6단계 체험형 튜토리얼 완료 여부 (프로필별 독립 저장) */
  tutorialCompleted: boolean;
  /** 튜토리얼 완료 보너스 100별 수령 여부 (중복 지급 방지) */
  tutorialRewardClaimed: boolean;
  /** 진행 중인 10문제(또는 복습) 학습 이어하기 세션 (프로필별 독립 저장) */
  activeQuizSession: ActiveQuizSession | null;
  /** 보상 정산 완료된 학습 세션 ID 목록 (중복 보상 지급 차단) */
  completedSessionIds: string[];
  /** 첫 시도 오답 누적 이력 (다음 날 오답 3문제 복습용, 프로필별 독립 저장) */
  wrongHistory: WrongHistoryItem[];
  /** 이미 4/4 완성 축하 카드를 확인한 테마 방 세트명 목록 (프로필별 1회 표시 보장) */
  celebratedThemeRoomSets?: string[];
  /** 뱃지 도감에서 이미 확인한 획득 뱃지 ID 목록 (신규 뱃지 스티커 연출 1회 보장) */
  seenUnlockedBadgeIds?: string[];
  /** V7 별빛 도전의 탑 (1~100층, 프로필별 독립 저장 — 기존 stageProgress[1..10] 보존) */
  towerHighestFloor: number;
  towerDailyAttemptsDate: string;
  towerDailyAttemptsUsed: number;
  towerTotalRuns: number;
  towerTotalMonstersKilled: number;
  towerDefeatedBossIds: string[];
  towerBossKillCounts: Record<string, number>;
  towerPetHighestFloors: Record<string, number>;
  towerPetDefeatedBossIds: Record<string, string[]>;
  /** V14 중복 출제 방지용 최근 풀이 문제 고유 키 큐 (자녀별 최대 60개) */
  recentQuestionIds?: string[];
  /** V14 오늘의 3분 퀘스트 진행 상태 (영 3 · 수 3 · 한 3, 일일 1회 보상) */
  dailyQuest?: DailyQuestState;
  /** V14 날짜별 세부 영역 풀이·오답 통계 (부모 주간 리포트 취약 영역 집계용) */
  areaStatsByDate?: Record<string, Record<string, StudyAreaStat>>;
  /** V14 학부모가 [집중 연습 켜기]를 활성화한 취약 영역 키 목록 */
  focusedWeakAreas?: string[];
  /** 등록된 자녀 프로필 목록 (기본 Theo, Eden + 학부모 추가/수정) */
  profiles: ChildProfileMeta[];
  /** 자녀 프로필별 격리 저장 스냅샷 맵 (profileId -> 프로필 전용 상태) */
  profileSnapshots: Record<string, Record<string, unknown>>;
}
