import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Heart, Medal, Move, RotateCcw, Sparkles, X } from 'lucide-react';
import { ALL_BADGES } from '../../data/badges';
import {
  DECOR_THEME_SETS,
  getDecorItemById,
  getThemeSetMetaByThemeId,
  type DecorThemeSetMeta,
} from '../../data/decorations';
import { resolveEquippedSetStatus } from '../../data/gears';
import { getPetSpeciesById } from '../../data/pets';
import { useGameStore } from '../../store/useGameStore';
import type { DecorItem, FoodType, OwnedPet, PlacedDecor } from '../../types/game';
import { playClickSound, playPetBounceSound } from '../../utils/sound';
import { DecorIllustration } from './DecorIllustration';
import { PetIllustration } from './PetIllustration';

interface RoomStageProps {
  isEditMode: boolean;
  isViewMode?: boolean;
  /** 상위 모달이 열려 있을 때 배경 가구 드래그 차단 */
  isModalOpen?: boolean;
  onToggleEditMode: () => void;
  onEnterViewMode?: () => void;
  onExitViewMode?: () => void;
  onOpenShowcase: () => void;
  onOpenBadges: () => void;
  previewItem?: DecorItem | null;
  lastFedEvent?: { id: number; foodType: FoodType } | null;
}

/** 디오라마 상단 테두리 안쪽 미니 전구 가랜드 좌표 (9구) */
const FAIRY_BULB_SLOTS = [
  { left: '8%', top: '7px', delay: '0s', color: '#FFF3B0' },
  { left: '18.5%', top: '12px', delay: '0.4s', color: '#FFE082' },
  { left: '29%', top: '14px', delay: '0.8s', color: '#FFF8DC' },
  { left: '39.5%', top: '13px', delay: '1.2s', color: '#FFD97D' },
  { left: '50%', top: '10px', delay: '1.6s', color: '#FFF3B0' },
  { left: '60.5%', top: '13px', delay: '0.3s', color: '#FFE082' },
  { left: '71%', top: '14px', delay: '0.9s', color: '#FFF8DC' },
  { left: '81.5%', top: '12px', delay: '1.4s', color: '#FFD97D' },
  { left: '92%', top: '7px', delay: '1.9s', color: '#FFF3B0' },
] as const;

/** 가구 ID별 펫 맞춤 상호작용 대사 (신규 5세트 포함) */
const FURNITURE_SPEECH_MAP: Record<string, string[]> = {
  'toy-wooden-telescope': ['저기 반짝이는 별이 보여! 🔭', '달님이 인사하는 것 같아! 🌙'],
  'toy-acorn-mailbox': ['오늘 반가운 편지가 왔을까? 💌', '도토리 우체통이 너무 귀여워!'],
  'toy-seahorse-rocker': ['이랴이랴! 흔들목마 신난다! 🐴', '바다 친구랑 같이 노는 기분이야!'],
  'toy-strawberry-pastry-case': ['딸기 케이크 냄새가 달콤해~ 🍓', '맛있는 빵이 가득해 보여!'],
  'toy-firefly-lamp': ['반딧불이 반짝반짝 예뻐! ✨', '따뜻한 불빛 아래서 책 읽자! 📖'],
  'bed-observatory-dome': ['별빛 돔 아래서 자면 꿀잠이야! 🌙'],
  'bed-acorn-house': ['도토리 집이 아늑하고 폭신해~ 🌰'],
  'bed-pearl-shell': ['진주조개 쿠션이 정말 부드러워! 🐚'],
  'bed-strawberry-brioche': ['빵 냄새 나는 폭신한 침대야~ 🍓'],
  'bed-open-storybook': ['동화책 침대에서 꿈나라 여행! 📖'],
};

/** 조명 발광 효과가 적용되는 가구별 빛 스타일 */
const GLOWING_LAMPS: Record<string, string> = {
  'toy-firefly-lamp':
    'radial-gradient(circle, rgba(254,240,138,0.62) 0%, rgba(134,239,172,0.28) 48%, rgba(254,240,138,0) 74%)',
  'toy-star-lamp':
    'radial-gradient(circle, rgba(255,224,102,0.58) 0%, rgba(253,230,138,0.22) 50%, rgba(255,224,102,0) 74%)',
};

const AMBIENT_PARTICLE_SLOTS = [
  { left: '16%', top: '34%', dx: '10px', dy: '-24px', dur: '4.4s', delay: '0s', size: 7 },
  { left: '34%', top: '52%', dx: '-8px', dy: '-28px', dur: '5.1s', delay: '1.1s', size: 6 },
  { left: '53%', top: '40%', dx: '9px', dy: '-22px', dur: '4.8s', delay: '0.5s', size: 8 },
  { left: '70%', top: '48%', dx: '-10px', dy: '-26px', dur: '5.4s', delay: '1.8s', size: 6 },
  { left: '84%', top: '38%', dx: '7px', dy: '-20px', dur: '4.6s', delay: '2.4s', size: 7 },
  { left: '44%', top: '66%', dx: '-6px', dy: '-22px', dur: '5.0s', delay: '2.9s', size: 5 },
];

type PetAiBehavior = 'walk' | 'idle' | 'lie' | 'sleep' | 'play';

interface RoamingPetState {
  petId: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  facingLeft: boolean;
  behavior: PetAiBehavior;
  nextDecisionAt: number;
  speech: string | null;
  speechUntil: number;
  bounceUntil: number;
}

interface FloatingHeart {
  id: number;
  x: number;
  y: number;
}

type DraggableCategory = 'bed' | 'window' | 'rug' | 'toy' | 'wall';

interface SelectedDecor {
  category: DraggableCategory;
  id: string;
}

const ROOM_SPEECH_LINES = [
  '오늘 영어 풀었어?',
  '별 모으러 같이 가자!',
  '내 방이 너무 포근해~',
  '같이 놀자! 신난다!',
  '퀴즈 풀고 간식 먹자!',
  '여기가 세상에서 제일 좋아!',
];

const DEFAULT_EGG_FLOOR_ANCHOR = { x: 50, y: 76 };
const EGG_MIN_SEPARATION = 11.5;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * 러그 기준 알 배치 좌표 계산
 * - 첫 번째 알은 러그 실제 바닥 중심(비대칭 신규 러그는 eggAnchorOffset 보정 반영, 러그가 없으면 50%, 76%)에 배치
 * - 여러 개의 알은 러그 크기와 방 경계를 고려해 서로 겹치지 않도록 자동 분산
 */
function computeEggPositions(
  eggPets: OwnedPet[],
  rug: PlacedDecor | null,
  rugItem: DecorItem | undefined,
): Record<string, { x: number; y: number }> {
  const result: Record<string, { x: number; y: number }> = {};
  if (eggPets.length === 0) return result;

  const rugWidthPct = rugItem?.width ?? 38;
  const rugHeightPct = rugItem?.height ?? 18;
  const offsetX = (rugItem?.eggAnchorOffsetX ?? 0) * rugWidthPct;
  const offsetY = (rugItem?.eggAnchorOffsetY ?? 0) * rugHeightPct;

  const anchorX = clamp(rug ? rug.x + offsetX : DEFAULT_EGG_FLOOR_ANCHOR.x, 14, 86);
  const anchorY = clamp(rug ? rug.y + offsetY : DEFAULT_EGG_FLOOR_ANCHOR.y, 58, 88);

  // 러그 너비에 맞춘 수평 간격(최소 13%, 최대 16%)으로 22% 폭 알들이 겹치지 않게 유지
  const stepX = clamp(rugWidthPct * 0.36, 13, 16);

  const offsetCandidates: [number, number][] = [
    [0, 0],
    [-stepX, 2],
    [stepX, 2],
    [-stepX * 1.8, 5],
    [stepX * 1.8, 5],
    [-stepX * 0.8, -7],
    [stepX * 0.8, -7],
    [0, 8],
    [-stepX * 2.5, 2],
    [stepX * 2.5, 2],
  ];

  const placed: { x: number; y: number }[] = [];

  eggPets.forEach((pet, idx) => {
    if (idx === 0) {
      const first = { x: anchorX, y: anchorY };
      placed.push(first);
      result[pet.id] = first;
      return;
    }

    let chosen: { x: number; y: number } | null = null;
    for (let c = 1; c < offsetCandidates.length; c++) {
      const [dx, dy] = offsetCandidates[c];
      const candX = clamp(anchorX + dx, 12, 88);
      const candY = clamp(anchorY + dy, 58, 90);
      const overlaps = placed.some(
        (p) => Math.hypot(p.x - candX, p.y - candY) < EGG_MIN_SEPARATION,
      );
      if (!overlaps) {
        chosen = { x: candX, y: candY };
        break;
      }
    }

    // 모든 후보가 겹치면 방 바닥 가로선에서 가장 먼 빈 자리 선택
    if (!chosen) {
      let best = { x: clamp(anchorX + stepX * idx, 12, 88), y: anchorY };
      let bestMinDist = -1;
      for (let gx = 14; gx <= 86; gx += 12) {
        for (const gy of [76, 68, 84]) {
          const minDist = Math.min(
            ...placed.map((p) => Math.hypot(p.x - gx, p.y - gy)),
          );
          if (minDist > bestMinDist) {
            bestMinDist = minDist;
            best = { x: gx, y: gy };
          }
        }
      }
      chosen = best;
    }

    placed.push(chosen);
    result[pet.id] = chosen;
  });

  return result;
}

/**
 * V5 Phase 2 내 방 4:3 스테이지
 * - 펫 55~60% / 가구 70~75% 컴팩트 비율로 넓고 쾌적한 공간감 확보
 * - 편집 모드 시 포인터 드래그 자유 이동(벽/바닥 클램핑) + 선택 해제/위치초기화
 * - 다중 펫 자율 행동 AI (walk, idle, lie, sleep+Zzz, play+✨, 말풍선, Y축 원근 정렬)
 */
export function RoomStage({
  isEditMode,
  isViewMode = false,
  isModalOpen = false,
  onToggleEditMode,
  onEnterViewMode,
  onExitViewMode,
  onOpenShowcase,
  onOpenBadges,
  previewItem = null,
  lastFedEvent = null,
}: RoomStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const pets = useGameStore((s) => s.pets);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const activeRoomPetIds = useGameStore((s) => s.activeRoomPetIds);
  const adultPetFigures = useGameStore((s) => s.adultPetFigures);
  const unlockedBadgeIds = useGameStore((s) => s.unlockedBadgeIds);
  const equipmentInventory = useGameStore((s) => s.equipmentInventory);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const movePlacedDecor = useGameStore((s) => s.movePlacedDecor);

  const equippedSetStatus = resolveEquippedSetStatus(
    equipmentInventory.find((g) => g.id === equippedGear.hat) ?? null,
    equipmentInventory.find((g) => g.id === equippedGear.cape) ?? null,
    equipmentInventory.find((g) => g.id === equippedGear.charm) ?? null,
  );
  const roomFullSetVisual =
    equippedSetStatus.tier === 3 ? equippedSetStatus.visual : null;
  const resetPlacedDecorPosition = useGameStore((s) => s.resetPlacedDecorPosition);
  const removePlacedDecor = useGameStore((s) => s.removePlacedDecor);
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const completeTutorialPetTouch = useGameStore((s) => s.completeTutorialPetTouch);
  const tutorialTouchTriggeredRef = useRef(false);
  const tutorialStep1HoldRef = useRef(false);
  tutorialStep1HoldRef.current = tutorialActive && tutorialStep === 1;

  const [feedingAnim, setFeedingAnim] = useState<{
    id: number;
    foodType: FoodType;
    x: number;
    y: number;
  } | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);

  useEffect(() => {
    if (!tutorialActive || tutorialStep !== 1) {
      tutorialTouchTriggeredRef.current = false;
    }
  }, [tutorialActive, tutorialStep]);

  const effectiveThemeId =
    previewItem?.category === 'theme' ? previewItem.id : roomPlacement.theme;
  const themeItem =
    getDecorItemById(effectiveThemeId) ?? getDecorItemById('theme-sunny-room')!;
  const activeBgThemeSetMeta = getThemeSetMetaByThemeId(effectiveThemeId);
  const isNightTheme =
    effectiveThemeId === 'theme-starry-night' ||
    effectiveThemeId === 'theme-forest-night' ||
    effectiveThemeId === 'theme-moonlight-observatory' ||
    effectiveThemeId === 'theme-firefly-library';
  const hideWindowOverlay = Boolean(themeItem.hasBuiltInWindow);
  const floorMinY = themeItem.floorMinY ?? 58;
  const floorMinX = themeItem.floorMinX ?? 12;
  const floorMaxX = themeItem.floorMaxX ?? 88;
  const floorBoundsRef = useRef({ minY: floorMinY, minX: floorMinX, maxX: floorMaxX });
  floorBoundsRef.current = { minY: floorMinY, minX: floorMinX, maxX: floorMaxX };

  // 해당 테마 방 표시 시 바닥선 아래로 자연스럽게 보정 (원본 저장 좌표는 변경하지 않음)
  const getDisplayCoords = (
    placed: PlacedDecor,
    category: DraggableCategory,
  ): { x: number; y: number } => {
    if (category === 'window' || category === 'wall') {
      return { x: placed.x, y: placed.y };
    }
    const minY = category === 'rug' ? Math.max(66, floorMinY + 7) : Math.max(62, floorMinY + 5);
    return {
      x: clamp(placed.x, floorMinX + 4, floorMaxX - 4),
      y: clamp(placed.y, minY, 88),
    };
  };

  // 현재 방에 배치된 가구 + 전용 배경 기준으로 '가구 세트 3/3'과 '테마 방 4/4' 구분
  const placedItemsForSetCheck: DecorItem[] = [
    roomPlacement.bed ? getDecorItemById(roomPlacement.bed.id) : undefined,
    roomPlacement.rug ? getDecorItemById(roomPlacement.rug.id) : undefined,
    ...roomPlacement.toys.map((t) => getDecorItemById(t.id)),
  ].filter((x): x is DecorItem => Boolean(x));

  const setCountMap: Record<string, number> = {};
  for (const it of placedItemsForSetCheck) {
    if (it.setName) {
      setCountMap[it.setName] = (setCountMap[it.setName] ?? 0) + 1;
    }
  }
  const completedFurnitureSetMeta: DecorThemeSetMeta | null =
    DECOR_THEME_SETS.find((s) => (setCountMap[s.name] ?? 0) >= 3) ?? null;
  const fullThemeRoomMeta: DecorThemeSetMeta | null =
    activeBgThemeSetMeta && (setCountMap[activeBgThemeSetMeta.name] ?? 0) >= 3
      ? activeBgThemeSetMeta
      : null;
  const dominantSetMeta: DecorThemeSetMeta | null =
    fullThemeRoomMeta ??
    activeBgThemeSetMeta ??
    completedFurnitureSetMeta ??
    DECOR_THEME_SETS.find((s) => (setCountMap[s.name] ?? 0) >= 1) ??
    null;

  const [selectedDecor, setSelectedDecor] = useState<SelectedDecor | null>(null);
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const heartIdRef = useRef(0);

  // 드래그 상태
  const dragRef = useRef<{
    category: DraggableCategory;
    id: string;
    pointerId: number;
  } | null>(null);

  // 방에 표시할 펫 목록:
  // 1) 부화 완료되어 방에 켜 둔 activeRoomPetIds (최대 6마리)
  // 2) 보유 중인 모든 알(egg) 단계 펫(현재 대표 펫이 알이면 첫 번째로 우선 배치해 러그 정중앙에 표시)
  const hatchedActivePets: OwnedPet[] = pets
    .filter((p) => p.stage !== 'egg' && activeRoomPetIds.includes(p.id))
    .slice(0, 6);
  const rawEggPets: OwnedPet[] = pets.filter((p) => p.stage === 'egg');
  const eggPets: OwnedPet[] = [...rawEggPets].sort((a, b) => {
    if (a.id === currentPet.id) return -1;
    if (b.id === currentPet.id) return 1;
    return 0;
  });
  const displayPets: OwnedPet[] = [
    ...hatchedActivePets,
    ...eggPets.filter((e) => !hatchedActivePets.some((h) => h.id === e.id)),
  ];
  if (displayPets.length === 0) {
    displayPets.push(currentPet);
  }

  // 러그 정보 기반 알 실시간 배치 좌표 계산 (배경별 바닥 보정 좌표와 동기화)
  const placedRugItem = roomPlacement.rug
    ? getDecorItemById(roomPlacement.rug.id)
    : undefined;
  const effectiveRugPlaced: PlacedDecor | null = roomPlacement.rug
    ? {
        id: roomPlacement.rug.id,
        ...getDisplayCoords(roomPlacement.rug, 'rug'),
      }
    : null;
  const eggPositions = computeEggPositions(
    eggPets,
    effectiveRugPlaced,
    placedRugItem,
  );
  const rugSyncKey = effectiveRugPlaced
    ? `${effectiveRugPlaced.id}:${effectiveRugPlaced.x.toFixed(2)}:${effectiveRugPlaced.y.toFixed(2)}`
    : 'none';

  // 멀티 펫 자율 행동 상태 (FSM)
  const [aiStates, setAiStates] = useState<Record<string, RoamingPetState>>({});
  const placementRef = useRef(roomPlacement);
  placementRef.current = roomPlacement;

  useEffect(() => {
    if (!isEditMode) {
      setSelectedDecor(null);
      setDraggingKey(null);
    }
  }, [isEditMode]);

  // 먹이 주기 시 방 안 대표 펫에게 날아가는 먹이 + 기쁨 점프 + 하트 연출
  useEffect(() => {
    if (!lastFedEvent) return;
    const now = performance.now();
    const curSt = aiStates[currentPet.id];
    const eggPos = currentPet.stage === 'egg' ? eggPositions[currentPet.id] : undefined;
    const fx = eggPos?.x ?? curSt?.x ?? 50;
    const fy = eggPos?.y ?? curSt?.y ?? 72;

    setFeedingAnim({ id: lastFedEvent.id, foodType: lastFedEvent.foodType, x: fx, y: fy - 14 });
    const hid = ++heartIdRef.current;
    setHearts((prev) => [...prev.slice(-4), { id: hid, x: fx + 4, y: fy - 16 }]);
    setAiStates((prev) => {
      const target = prev[currentPet.id];
      if (!target) return prev;
      return {
        ...prev,
        [currentPet.id]: {
          ...target,
          speech:
            lastFedEvent.foodType === 'specialMeal'
              ? '우와! 특제 영양식 최고야! 😋✨'
              : '냠냠! 너무 맛있어! 🍪',
          speechUntil: now + 2400,
          bounceUntil: now + 650,
        },
      };
    });
    const t1 = window.setTimeout(() => {
      setFeedingAnim((cur) => (cur?.id === lastFedEvent.id ? null : cur));
    }, 1050);
    const t2 = window.setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== hid));
    }, 950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastFedEvent?.id]);

  // displayPets 또는 러그 위치/교체 변경 시 초기 위치 및 알 좌표 동기화
  useEffect(() => {
    const now = performance.now();
    setAiStates((prev) => {
      const next: Record<string, RoamingPetState> = {};
      displayPets.forEach((pet, idx) => {
        if (pet.stage === 'egg') {
          const eggPos = eggPositions[pet.id] ?? DEFAULT_EGG_FLOOR_ANCHOR;
          const existing = prev[pet.id];
          next[pet.id] = {
            petId: pet.id,
            x: eggPos.x,
            y: eggPos.y,
            tx: eggPos.x,
            ty: eggPos.y,
            facingLeft: false,
            behavior: 'idle',
            nextDecisionAt: existing?.nextDecisionAt ?? now + 1800 + idx * 700,
            speech: existing?.speech ?? null,
            speechUntil: existing?.speechUntil ?? 0,
            bounceUntil: existing?.bounceUntil ?? 0,
          };
          return;
        }

        if (prev[pet.id]) {
          next[pet.id] = prev[pet.id];
        } else {
          const startX =
            displayPets.length === 1 ? 50 : 24 + ((idx * 17) % 54);
          const startY = 64 + ((idx * 9) % 20);
          next[pet.id] = {
            petId: pet.id,
            x: startX,
            y: startY,
            tx: startX,
            ty: startY,
            facingLeft: false,
            behavior: 'idle',
            nextDecisionAt: now + 1800 + idx * 700,
            speech: null,
            speechUntil: 0,
            bounceUntil: 0,
          };
        }
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayPets.map((p) => `${p.id}:${p.stage}`).join(','), rugSyncKey]);

  // 펫 자율 AI 루프 (20fps 부드러운 이동 및 3~7초 행동 상태 전환)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = performance.now();
      const rp = placementRef.current;

      setAiStates((prev) => {
        const next: Record<string, RoamingPetState> = {};
        const entries = Object.values(prev);

        for (const st of entries) {
          const pet = displayPets.find((p) => p.id === st.petId);
          if (!pet) continue;

          // 알 단계 또는 Step 1 튜토리얼 대상 대표 펫은 터치하기 쉽도록 제자리 대기
          if (pet.stage === 'egg' || (tutorialStep1HoldRef.current && pet.id === currentPet.id)) {
            next[st.petId] = {
              ...st,
              x: tutorialStep1HoldRef.current && pet.id === currentPet.id ? 50 : st.x,
              y: tutorialStep1HoldRef.current && pet.id === currentPet.id ? 72 : st.y,
              tx: tutorialStep1HoldRef.current && pet.id === currentPet.id ? 50 : st.tx,
              ty: tutorialStep1HoldRef.current && pet.id === currentPet.id ? 72 : st.ty,
              behavior: 'idle',
              speech: st.speechUntil > now ? st.speech : null,
            };
            continue;
          }

          let { x, y, tx, ty, facingLeft, behavior, nextDecisionAt, speech, speechUntil } = st;
          if (speechUntil <= now) speech = null;

          // 목표 지점으로 부드럽게 이동
          const dx = tx - x;
          const dy = ty - y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.8) {
            const step = behavior === 'walk' ? 0.65 : 0.5;
            x += (dx / dist) * Math.min(step, dist);
            y += (dy / dist) * Math.min(step, dist);
            if (Math.abs(dx) > 0.2) facingLeft = dx < 0;
          }

          // 3~7초마다 독립적으로 다음 행동 결정 (배경별 바닥 범위 안에서만 이동해 벽/창문 침범 차단)
          const fb = floorBoundsRef.current;
          const petMinY = Math.max(58, fb.minY + 3);
          const petMaxY = 86;
          const petMinX = Math.max(14, fb.minX + 3);
          const petMaxX = Math.min(86, fb.maxX - 3);
          if (y < petMinY) y = petMinY;
          if (ty < petMinY) ty = petMinY;

          if (now >= nextDecisionAt) {
            const roll = Math.random();
            const dur = 3200 + Math.random() * 3800;
            nextDecisionAt = now + dur;

            if (roll < 0.38) {
              behavior = 'walk';
              tx = petMinX + Math.random() * (petMaxX - petMinX);
              ty = petMinY + Math.random() * (petMaxY - petMinY);
            } else if (roll < 0.56) {
              behavior = 'idle';
              tx = clamp(x, petMinX, petMaxX);
              ty = clamp(y, petMinY, petMaxY);
            } else if (roll < 0.7) {
              behavior = 'lie';
              // 러그가 있으면 러그 위에서 포근히 쉬기
              if (rp.rug) {
                tx = clamp(rp.rug.x + (Math.random() - 0.5) * 10, petMinX, petMaxX);
                ty = clamp(rp.rug.y + (Math.random() - 0.5) * 4, petMinY, petMaxY);
              } else {
                tx = clamp(x, petMinX, petMaxX);
                ty = clamp(y, petMinY, petMaxY);
              }
            } else if (roll < 0.85) {
              behavior = 'sleep';
              const sleepTarget = rp.bed ?? rp.rug;
              if (sleepTarget) {
                tx = clamp(sleepTarget.x + (Math.random() - 0.5) * 6, petMinX, petMaxX);
                ty = clamp(sleepTarget.y + 2, petMinY, petMaxY);
              }
            } else {
              behavior = 'play';
              if (rp.toys.length > 0) {
                const toy = rp.toys[Math.floor(Math.random() * rp.toys.length)];
                tx = clamp(toy.x + (Math.random() - 0.5) * 8, petMinX, petMaxX);
                ty = clamp(toy.y + 3, petMinY, petMaxY);
              }
            }

            // 가끔 귀여운 말풍선 (28% 확률 — 배치된 가구 ID 맞춤 대사 우선)
            if (!speech && Math.random() < 0.28) {
              const meta = getPetSpeciesById(pet.speciesId);
              const nearOther = entries.some(
                (other) => other.petId !== st.petId && Math.hypot(other.x - x, other.y - y) < 18,
              );
              const nearToy = rp.toys.find((t) => Math.hypot(t.x - x, t.y - y) < 18);
              const toyLines = nearToy ? FURNITURE_SPEECH_MAP[nearToy.id] : undefined;
              const bedLines = rp.bed ? FURNITURE_SPEECH_MAP[rp.bed.id] : undefined;
              if (nearOther) {
                speech = '안녕! 같이 놀자~! 💕';
              } else if (behavior === 'sleep' && rp.bed) {
                speech = bedLines
                  ? bedLines[Math.floor(Math.random() * bedLines.length)]
                  : '침대가 너무 폭신해~';
              } else if (behavior === 'play' && toyLines) {
                speech = toyLines[Math.floor(Math.random() * toyLines.length)];
              } else if (behavior === 'play' && rp.toys.length > 0) {
                speech = '장난감 최고야! 🎵';
              } else {
                const pool = [...ROOM_SPEECH_LINES, ...meta.speechLines];
                speech = pool[Math.floor(Math.random() * pool.length)];
              }
              speechUntil = now + 2600;
            }
          }

          next[st.petId] = {
            ...st,
            x,
            y,
            tx,
            ty,
            facingLeft,
            behavior,
            nextDecisionAt,
            speech,
            speechUntil,
          };
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayPets.map((p) => p.id).join(',')]);

  const handlePetTouch = (pet: OwnedPet) => {
    if (isEditMode) return;
    playPetBounceSound();
    const now = performance.now();
    const meta = getPetSpeciesById(pet.speciesId);
    const lines =
      pet.stage === 'egg'
        ? ['똑똑! 곧 부화할 것 같아!', '퀴즈 풀면 쑥쑥 자라요!']
        : meta.speechLines;
    const pickedLine = lines[Math.floor(Math.random() * lines.length)];

    const cur = aiStates[pet.id];
    const eggPos = pet.stage === 'egg' ? eggPositions[pet.id] : undefined;
    const hx = eggPos?.x ?? cur?.x ?? 50;
    const hy = eggPos?.y ?? cur?.y ?? 72;

    if (tutorialActive && tutorialStep === 1 && !tutorialTouchTriggeredRef.current) {
      tutorialTouchTriggeredRef.current = true;
      const burstIds = [++heartIdRef.current, ++heartIdRef.current, ++heartIdRef.current];
      const offsets: [number, number][] = [
        [0, -14],
        [-7, -10],
        [7, -11],
      ];
      setHearts((prev) => [
        ...prev.slice(-4),
        ...burstIds.map((id, i) => ({
          id,
          x: hx + offsets[i][0],
          y: hy + offsets[i][1],
        })),
      ]);
      window.setTimeout(() => {
        setHearts((prev) => prev.filter((h) => !burstIds.includes(h.id)));
      }, 950);
      window.setTimeout(() => {
        completeTutorialPetTouch();
      }, 650);
    } else {
      const hid = ++heartIdRef.current;
      setHearts((prev) => [...prev.slice(-5), { id: hid, x: hx, y: hy - 12 }]);
      window.setTimeout(() => {
        setHearts((prev) => prev.filter((h) => h.id !== hid));
      }, 950);
    }

    setAiStates((prev) => {
      const target = prev[pet.id];
      if (!target) return prev;
      return {
        ...prev,
        [pet.id]: {
          ...target,
          speech: pickedLine,
          speechUntil: now + 2500,
          bounceUntil: now + 540,
        },
      };
    });
  };

  // 포인터 드래그 핸들러 (모바일 터치 스크롤 충돌 방지)
  const startDecorDrag = (
    e: React.PointerEvent,
    category: DraggableCategory,
    id: string,
  ) => {
    if (!isEditMode || isViewMode || isModalOpen) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedDecor({ category, id });
    setDraggingKey(`${category}-${id}`);
    dragRef.current = { category, id, pointerId: e.pointerId };
  };

  const handleContainerPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    movePlacedDecor(drag.category, drag.id, pctX, pctY);
  };

  const endDecorDrag = (e: React.PointerEvent) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDraggingKey(null);
    }
  };

  /** 드래그 가능한 가구 아이템 공통 렌더러 (자연스러운 바닥 접지 그림자 + 조명 발광 포함) */
  const renderPlacedItem = (
    placed: PlacedDecor,
    category: DraggableCategory,
    zIndex: number,
  ) => {
    const item = getDecorItemById(placed.id);
    if (!item) return null;
    const itemKey = `${category}-${placed.id}`;
    const isSelected =
      isEditMode &&
      !isViewMode &&
      selectedDecor?.category === category &&
      selectedDecor?.id === placed.id;
    const isDragging = draggingKey === itemKey;
    const lampGlow = GLOWING_LAMPS[item.id];
    const needsFloorShadow = category === 'bed' || category === 'toy';
    const displayPos = getDisplayCoords(placed, category);

    return (
      <div
        key={itemKey}
        onPointerDown={(e) => startDecorDrag(e, category, placed.id)}
        className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ${
          isEditMode && !isViewMode && !isModalOpen
            ? 'cursor-grab active:cursor-grabbing touch-none'
            : 'pointer-events-none'
        } ${
          isSelected
            ? 'ring-2 ring-dashed ring-[#3D2314] bg-[#FFCF33]/20 rounded-2xl'
            : ''
        } ${isDragging ? 'scale-105' : ''}`}
        style={{
          left: `${displayPos.x}%`,
          top: `${displayPos.y}%`,
          width: `${item.width}%`,
          height: `${item.height}%`,
          zIndex: isSelected ? 140 : zIndex,
        }}
      >
        {/* 통일된 반투명 타원형 바닥 접지 그림자 (침대·바닥 소품·장난감, 러그 제외) */}
        {needsFloorShadow && (
          <div
            aria-hidden="true"
            className="absolute bottom-[-2.5%] left-1/2 -translate-x-1/2 pointer-events-none rounded-full z-0"
            style={{
              width: '86%',
              height: '22%',
              background:
                'radial-gradient(ellipse, rgba(61,35,20,0.32) 0%, rgba(61,35,20,0.13) 52%, rgba(61,35,20,0) 78%)',
            }}
          />
        )}

        {/* 조명 가구(반딧불 독서등 / 별빛 무드등) 은은한 따뜻한 빛 번짐 */}
        {lampGlow && (
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-[42%] pointer-events-none rounded-full animate-lamp-glow"
            style={{
              width: '195%',
              height: '155%',
              background: lampGlow,
            }}
          />
        )}

        <DecorIllustration item={item} className="w-full h-full relative z-10" />

        {/* 희귀 가구 배치 시 은은한 작은 별 반짝임 */}
        {item.giftBoxExclusive && !isSelected && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-0.5 text-[11px] text-[#FFE066] drop-shadow-[0_1px_1px_rgba(61,35,20,0.5)] animate-star-twinkle pointer-events-none z-20"
          >
            ✦
          </span>
        )}

        {isSelected && (
          <>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
                resetPlacedDecorPosition(category, placed.id);
              }}
              aria-label="기본 위치로 초기화"
              className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-[#4CC9F0] border-2 border-[#3D2314] flex items-center justify-center text-[#3D2314] z-50 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 stroke-[3]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
                removePlacedDecor(category, placed.id);
                setSelectedDecor(null);
              }}
              aria-label="가구 제거"
              className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-[#FF6B9D] border-2 border-[#3D2314] flex items-center justify-center text-white z-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </>
        )}
      </div>
    );
  };

  const nowTs = performance.now();

  return (
    <div className="relative pb-2 shrink-0">
      {/* 디오라마 하단 받침 그림자 (공중에 살짝 떠 있는 미니어처 룸 입체감) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[88%] h-4 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse, rgba(61,35,20,0.22) 0%, rgba(61,35,20,0.08) 55%, rgba(61,35,20,0) 80%)',
        }}
      />

      {/* Dreamy Room풍 크림·우드 톤 입체 미니어처 디오라마 박스 프레임 */}
      <div
        className="diorama-box-frame relative transition-shadow"
        style={
          fullThemeRoomMeta
            ? {
                boxShadow: `inset 0 2.5px 0 rgba(255,255,255,0.95), 0 0 0 3px ${fullThemeRoomMeta.frameBorder}66, 0 12px 24px rgba(61,35,20,0.22)`,
              }
            : undefined
        }
      >
        <div
          ref={containerRef}
          onPointerMove={handleContainerPointerMove}
          onPointerUp={endDecorDrag}
          onPointerCancel={endDecorDrag}
          onClick={() => {
            if (isEditMode) setSelectedDecor(null);
          }}
          className="relative w-full aspect-[4/3] rounded-[21px] border-2 border-[#3D2314]/85 overflow-hidden select-none shadow-[inset_0_3px_10px_rgba(61,35,20,0.14)]"
        >
          {/* 디오라마 상단 테두리 안쪽 따뜻한 미니 전구 가랜드 (CSS 경량, prefers-reduced-motion 준수) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-7 z-[136] overflow-hidden"
          >
            <svg
              viewBox="0 0 400 28"
              preserveAspectRatio="none"
              className="w-full h-full opacity-55"
            >
              <path
                d="M 0 4 Q 100 22 200 11 Q 300 22 400 4"
                fill="none"
                stroke="#5A3921"
                strokeWidth="1.6"
              />
            </svg>
            {FAIRY_BULB_SLOTS.map((bulb, idx) => (
              <span
                key={idx}
                className="absolute w-2 h-2 rounded-full border border-[#8A5A2B]/60 animate-fairy-bulb"
                style={{
                  left: bulb.left,
                  top: bulb.top,
                  backgroundColor: bulb.color,
                  animationDelay: bulb.delay,
                }}
              />
            ))}
          </div>
        {/* Layer 1: 방 테마 배경 (현재 활성 배경 우선 로드 + 실패 시 기본 방 자동 복구) */}
        <div className="absolute inset-0 z-0">
          <DecorIllustration item={themeItem} className="w-full h-full" eager />
        </div>

        {/* Layer 1.5: 테마별 절제된 조명·물결·햇살 효과 */}
        {effectiveThemeId === 'theme-coral-cove' ? (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[40%] z-[5] pointer-events-none overflow-hidden animate-water-ripple"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.34) 0%, rgba(125,211,252,0.16) 55%, rgba(125,211,252,0) 85%)',
            }}
          />
        ) : effectiveThemeId === 'theme-firefly-library' ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[5] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 34%, rgba(255,218,128,0.18) 0%, rgba(45,28,16,0.14) 100%)',
            }}
          />
        ) : !isNightTheme ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[5] pointer-events-none overflow-hidden"
          >
            <div
              className="absolute -top-6 left-[12%] w-[40%] h-[82%] animate-sunbeam"
              style={{
                background:
                  'linear-gradient(155deg, rgba(255,250,224,0.36) 0%, rgba(255,244,200,0.12) 52%, rgba(255,244,200,0) 85%)',
              }}
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[5] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 28%, rgba(255,234,150,0.14) 0%, rgba(30,27,75,0.18) 100%)',
            }}
          />
        )}

        {dominantSetMeta && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[135] pointer-events-none overflow-hidden"
          >
            {(fullThemeRoomMeta || completedFurnitureSetMeta
              ? AMBIENT_PARTICLE_SLOTS
              : AMBIENT_PARTICLE_SLOTS.slice(0, 3)
            ).map((pt, idx) => {
              const color =
                idx % 2 === 0
                  ? dominantSetMeta.particleColor
                  : dominantSetMeta.particleSecondary;
              const sym = dominantSetMeta.particleSymbol;
              return (
                <span
                  key={idx}
                  className="absolute animate-ambient-float"
                  style={
                    {
                      left: pt.left,
                      top: pt.top,
                      '--dx': pt.dx,
                      '--dy': pt.dy,
                      '--dur': pt.dur,
                      '--delay': pt.delay,
                    } as React.CSSProperties
                  }
                >
                  {sym === 'star' ? (
                    <span
                      style={{
                        color,
                        fontSize: `${pt.size + 4}px`,
                        textShadow: '0 0 6px rgba(255,224,102,0.75)',
                      }}
                    >
                      ✦
                    </span>
                  ) : sym === 'heart' ? (
                    <span
                      style={{
                        color: idx % 2 === 0 ? '#FB7185' : '#FEF08A',
                        fontSize: `${pt.size + 3}px`,
                        textShadow: '0 0 5px rgba(255,240,180,0.8)',
                      }}
                    >
                      {idx % 2 === 0 ? '♥' : '✦'}
                    </span>
                  ) : sym === 'leaf' ? (
                    <span
                      className="block rounded-tl-full rounded-br-full border border-[#3D2314]/35"
                      style={{
                        width: `${pt.size + 3}px`,
                        height: `${pt.size}px`,
                        backgroundColor: color,
                        transform: 'rotate(-24deg)',
                      }}
                    />
                  ) : sym === 'bubble' ? (
                    <span
                      className="block rounded-full border border-white/85"
                      style={{
                        width: `${pt.size + 2}px`,
                        height: `${pt.size + 2}px`,
                        backgroundColor: `${color}55`,
                      }}
                    />
                  ) : (
                    <span
                      className="block rounded-full"
                      style={{
                        width: `${pt.size}px`,
                        height: `${pt.size}px`,
                        backgroundColor: color,
                        boxShadow: `0 0 8px ${color}`,
                      }}
                    />
                  )}
                </span>
              );
            })}
          </div>
        )}

        {/* 방 구경 모드 전용: 방 HUD를 모두 숨기고 우상단 돌아가기 칩만 표시 */}
        {isViewMode ? (
          <>
            {(fullThemeRoomMeta || completedFurnitureSetMeta) && (
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-[150] pointer-events-none">
                <span
                  className="cartoon-badge px-3 py-0.5 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                  style={{
                    backgroundColor: (fullThemeRoomMeta ?? completedFurnitureSetMeta)!.accentBg,
                    color: (fullThemeRoomMeta ?? completedFurnitureSetMeta)!.accentText,
                  }}
                >
                  <Sparkles className="w-3 h-3" />
                  {fullThemeRoomMeta
                    ? `${fullThemeRoomMeta.name} 테마 방 완성 (4/4)`
                    : `${completedFurnitureSetMeta!.name} 가구 세트 (3/3)`}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
                onExitViewMode?.();
              }}
              aria-label="방 구경 모드 종료"
              className="absolute bottom-2.5 right-2.5 z-[150] min-h-[38px] rounded-full bg-[#FFFDF7]/85 backdrop-blur-sm border-2 border-[#3D2314] border-b-[3.5px] px-3 py-1 flex items-center gap-1 text-[11px] font-extrabold text-[#3D2314] shadow-sm active:translate-y-[1px] transition-transform cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>구경 끝</span>
            </button>
          </>
        ) : (
          <>
            {/* 편집 모드 안내 띠 */}
            {isEditMode && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-[150] pointer-events-none">
                <span className="cartoon-badge bg-[#FFE066] px-3 py-0.5 text-[10px] font-extrabold text-[#3D2314] whitespace-nowrap">
                  가구를 드래그해서 자유롭게 옮겨보세요!
                </span>
              </div>
            )}

            {/* 테마 방 4/4 또는 가구 세트 3/3 완성 시 하단 좌측 은은한 이름표 (편집 모드 제외) */}
            {!isEditMode && (fullThemeRoomMeta || completedFurnitureSetMeta) && (
              <div className="absolute bottom-2 left-2.5 z-[145] pointer-events-none">
                <span
                  className="cartoon-badge px-2.5 py-0.5 text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap opacity-95"
                  style={{
                    backgroundColor: (fullThemeRoomMeta ?? completedFurnitureSetMeta)!.accentBg,
                    color: (fullThemeRoomMeta ?? completedFurnitureSetMeta)!.accentText,
                  }}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  {fullThemeRoomMeta
                    ? `${fullThemeRoomMeta.name} 4/4`
                    : `${completedFurnitureSetMeta!.name} 3/3`}
                </span>
              </div>
            )}

            {/* 하단 우측: 방 구경 모드 반투명 플로팅 아이콘 버튼 (방 화면 가림 최소화) */}
            {!isEditMode && onEnterViewMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playClickSound();
                  onEnterViewMode();
                }}
                aria-label="방 구경 모드"
                title="방 구경 모드"
                className="absolute bottom-2.5 right-2.5 z-[150] w-10 h-10 rounded-full bg-[#FFFDF7]/78 backdrop-blur-sm border-2 border-[#3D2314]/80 border-b-[3.5px] flex items-center justify-center text-[#7C3AED] shadow-[0_3px_8px_rgba(61,35,20,0.16)] active:translate-y-[1px] transition-transform cursor-pointer"
              >
                <Eye className="w-4 h-4 stroke-[2.6]" />
              </button>
            )}

            {/* 상단 좌측: 배치 편집 토글 버튼 */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
                onToggleEditMode();
              }}
              className={`absolute top-[4.5%] left-[3%] z-[150] cartoon-btn px-2.5 py-1 flex items-center gap-1 text-[11px] font-extrabold ${
                isEditMode
                  ? 'bg-[#FFCF33] text-[#3D2314]'
                  : 'bg-[#FFFDF7]/95 text-[#3D2314]'
              }`}
            >
              <Move className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>{isEditMode ? '배치 완료' : '배치 편집'}</span>
            </button>

            {/* 상단 우측: 뱃지 도감 + 명예 진열장 버튼 */}
            <div className="absolute top-[4.5%] right-[3%] z-[150] flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playClickSound();
                  onOpenBadges();
                }}
                aria-label="뱃지 도감 열기"
                className="cartoon-btn bg-[#FF78A9] px-2 py-1 flex items-center gap-1 text-[#FFFDF7]"
              >
                <Medal className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="font-num text-[10px] font-extrabold leading-none">
                  {unlockedBadgeIds.length}/{ALL_BADGES.length}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playClickSound();
                  onOpenShowcase();
                }}
                aria-label="명예 진열장 열기"
                className="cartoon-btn bg-[#FFE066] px-2 py-1 flex items-center gap-1 text-[#3D2314]"
              >
                <img
                  src="/assets/furniture/shelf_trophy.webp"
                  alt="진열장"
                  className="w-4 h-4 object-contain"
                />
                <span className="text-[10px] font-extrabold leading-none">
                  진열장 {adultPetFigures.length}
                </span>
              </button>
            </div>
          </>
        )}

        {/* Layer 2: 러그 (항상 바닥 가장 아래 고정 z=8) */}
        {roomPlacement.rug && renderPlacedItem(roomPlacement.rug, 'rug', 8)}

        {/* Layer 3: 벽면 가구 (전용 창문 내장 배경에서는 기존 window 슬롯만 화면에서 숨기고 저장은 보존) */}
        {!hideWindowOverlay &&
          roomPlacement.window &&
          renderPlacedItem(roomPlacement.window, 'window', 12)}
        {roomPlacement.wallDecos.map((w) => renderPlacedItem(w, 'wall', 13))}

        {/* Layer 4: 바닥 가구 (침대 + 장난감 다중 배치, Y좌표 기반 동적 원근 z-index) */}
        {roomPlacement.bed &&
          renderPlacedItem(
            roomPlacement.bed,
            'bed',
            Math.round(20 + roomPlacement.bed.y),
          )}
        {roomPlacement.toys.map((t) =>
          renderPlacedItem(t, 'toy', Math.round(20 + t.y)),
        )}

        {/* 구매 전 임시 미리보기 오버레이 (저장 데이터 미변경) */}
        {previewItem && previewItem.category !== 'theme' && previewItem.category !== 'accessory' && (
          <div
            aria-label={`${previewItem.name} 미리보기`}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[138]"
            style={{
              left: `${previewItem.x}%`,
              top: `${previewItem.y}%`,
              width: `${previewItem.width}%`,
              height: `${previewItem.height}%`,
            }}
          >
            <div className="w-full h-full rounded-2xl ring-2 ring-dashed ring-[#F59E0B] bg-[#FFE066]/20 p-0.5 animate-pop-in">
              <DecorIllustration item={previewItem} className="w-full h-full opacity-95" />
            </div>
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#FFE066] text-[#3D2314] border-[1.5px] border-[#3D2314] rounded-full px-2 py-0.2 text-[9px] font-extrabold shadow-sm">
              미리보기
            </span>
          </div>
        )}

        {/* Layer 5: 다중 펫 자율 AI 배회 (기존 대비 55~60% 컴팩트 크기 + Y축 동적 z-index + 호흡 모션) */}
        {displayPets.map((pet) => {
          const st = aiStates[pet.id];
          const eggPos = pet.stage === 'egg' ? eggPositions[pet.id] : undefined;
          const px = eggPos?.x ?? st?.x ?? 50;
          const py = eggPos?.y ?? st?.y ?? 74;
          const behavior = st?.behavior ?? 'idle';
          const isBouncing = (st?.bounceUntil ?? 0) > nowTs;
          const isMoving = st ? Math.hypot(st.tx - st.x, st.ty - st.y) > 1.2 : false;
          // 알 PNG 하단 여백(~1.5%)과 바닥 그림자 중심을 보정해 러그 실제 중앙에 안착
          const topPct = pet.stage === 'egg' ? py + 1.5 : py + 8;

          const bodyTransform =
            behavior === 'lie'
              ? 'rotate(-10deg) translateY(6%)'
              : behavior === 'sleep'
                ? 'scale(0.95, 0.9) translateY(5%)'
                : behavior === 'play'
                  ? 'translateY(-6%)'
                  : '';

          return (
            <div
              key={pet.id}
              className="absolute -translate-x-1/2 -translate-y-full transition-[left,top] duration-75"
              style={{
                left: `${px}%`,
                top: `${topPct}%`,
                width: '22%',
                height: '29%',
                zIndex: Math.round(20 + py),
                pointerEvents: isEditMode ? 'none' : 'auto',
              }}
            >
              {/* 말풍선 */}
              {st?.speech && (
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap z-40 animate-pop-in pointer-events-none">
                  <div className="bg-[#FFFDF7] border-2 border-[#3D2314] rounded-2xl px-2 py-0.5 text-[10px] font-extrabold text-[#3D2314] shadow-[0_2px_0_#3D2314]">
                    {st.speech}
                  </div>
                </div>
              )}

              {/* 자기 상태 'Zzz' */}
              {behavior === 'sleep' && !isMoving && (
                <div className="absolute -top-5 right-0 text-[11px] font-extrabold text-[#6D28D9] animate-bounce pointer-events-none z-30">
                  Zzz
                </div>
              )}

              {/* 장난치기 상태 음표/반짝이 */}
              {behavior === 'play' && !isMoving && (
                <div className="absolute -top-5 left-1 text-xs animate-bounce pointer-events-none z-30">
                  🎵✨
                </div>
              )}

              {/* 3세트 풀장착 시 내 방 대표 펫 주변 은은한 테마 별빛 오라·파티클 */}
              {roomFullSetVisual &&
                pet.id === currentPet.id &&
                pet.stage !== 'egg' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 z-10"
                  >
                    <div
                      className="absolute inset-1 rounded-full animate-aura-pulse"
                      style={{
                        background: `radial-gradient(circle, ${roomFullSetVisual.glow} 0%, transparent 72%)`,
                      }}
                    />
                    {roomFullSetVisual.particleSymbols.slice(0, 3).map((sym, idx) => (
                      <span
                        key={idx}
                        className="absolute text-[10px] leading-none animate-set-aura-sparkle"
                        style={{
                          left: idx === 0 ? '8%' : idx === 1 ? '82%' : '46%',
                          top: idx === 0 ? '18%' : idx === 1 ? '26%' : '4%',
                          color: roomFullSetVisual.primary,
                          animationDelay: `${idx * 0.75}s`,
                        }}
                      >
                        {sym}
                      </span>
                    ))}
                  </div>
                )}

              {/* 펫·알 통일 반투명 타원형 접지 그림자 (좌표 불변, 바닥 안착감 강화) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[1.5%] left-1/2 -translate-x-1/2 rounded-full z-0"
                style={{
                  width:
                    pet.stage === 'adult'
                      ? '68%'
                      : pet.stage === 'baby'
                        ? '46%'
                        : pet.stage === 'egg'
                          ? '58%'
                          : '56%',
                  height: '15%',
                  background:
                    'radial-gradient(ellipse, rgba(61,35,20,0.32) 0%, rgba(61,35,20,0.12) 55%, rgba(61,35,20,0) 80%)',
                }}
              />

              <button
                type="button"
                data-tutorial={pet.id === currentPet.id ? 'room-pet' : undefined}
                onClick={() => handlePetTouch(pet)}
                aria-label={`${pet.nickname} 쓰다듬기`}
                className={`relative z-10 w-full h-full cursor-pointer focus:outline-none transition-transform ${
                  pet.stage === 'egg'
                    ? 'animate-egg-wobble'
                    : isBouncing
                      ? 'animate-bounce'
                      : isMoving
                        ? 'animate-bounce'
                        : 'animate-pet-breath'
                }`}
              >
                {/* 펫 이미지와 착용 액세서리만 좌우 반전 (말풍선·Zzz는 상위 래퍼에 있어 반전되지 않음) */}
                <div
                  className="w-full h-full transition-transform duration-300"
                  style={{
                    transform: `${st?.facingLeft ? 'scaleX(-1)' : ''} ${bodyTransform}`,
                  }}
                >
                  <PetIllustration
                    speciesId={pet.speciesId}
                    stage={pet.stage}
                    showShadow={false}
                  />
                </div>
              </button>
            </div>
          );
        })}

        {/* 먹이 주기 포물선 간식 연출 */}
        {feedingAnim && (
          <div
            key={feedingAnim.id}
            className="absolute pointer-events-none z-[165] animate-feed-arc"
            style={{ left: `${feedingAnim.x}%`, top: `${feedingAnim.y}%` }}
          >
            <img
              src={
                feedingAnim.foodType === 'specialMeal'
                  ? '/assets/items/food_feast.webp'
                  : '/assets/items/food_snack.webp'
              }
              alt="먹이"
              className="w-10 h-10 object-contain drop-shadow-[0_3px_4px_rgba(61,35,20,0.3)]"
            />
          </div>
        )}

        {/* 터치 하트 파티클 */}
        {hearts.map((h) => (
          <div
            key={h.id}
            className="absolute pointer-events-none z-[160] animate-float-heart"
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
          >
            <Heart className="w-5 h-5 fill-[#FF6B9D] text-[#3D2314] stroke-[2.5]" />
          </div>
        ))}
        </div>
      </div>
    </div>
  );
}
