/**
 * Starry Pets V6 Phase B — 시범 모험 테마 '푸른 초원(meadow)' 전용 동화풍 2D Canvas 렌더러
 *
 * 설계 원칙:
 * 1. 기존 아레나 크기(2000×2600), 충돌 히트박스, 스폰/포털/카메라 줌 로직을 일절 변경하지 않는다.
 * 2. 바닥 잔디 텍스처는 256×256 오프스크린 캔버스에 1회만 사전 렌더링(CanvasPattern 캐시)해
 *    매 프레임 fillRect 1회로 체커보드 수백 회 루프를 대체한다.
 * 3. 모든 비충돌 소품·조약돌·외곽 숲 캐노피는 엄격한 뷰포트 컬링(isVisible)을 적용한다.
 * 4. 부유 환경 파티클은 상한 24개로 고정하고, 프레임 저하 시 자동 축소(perfScale)한다.
 */

export interface ArenaBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface DoorBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MeadowObstacleView {
  x: number;
  y: number;
  w: number;
  h: number;
  destructible: boolean;
  hp: number;
  maxHp: number;
  kind: 'crate' | 'rock' | 'pillar';
}

export type MeadowPropKind =
  | 'daisy'
  | 'clover'
  | 'mushroom'
  | 'pond'
  | 'signpost'
  | 'stones'
  | 'crystal';

export interface MeadowProp {
  x: number;
  y: number;
  r: number;
  kind: MeadowPropKind;
  variant: number;
  phase: number;
}

export interface MeadowCanopy {
  x: number;
  y: number;
  r: number;
  tone: 0 | 1 | 2;
  hasFlower: boolean;
  flowerColor: string;
}

export interface MeadowPebble {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  color: string;
}

export interface MeadowAmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  kind: 'pollen' | 'dandelion' | 'petal';
}

export interface MeadowPathPoints {
  p0x: number;
  p0y: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  p3x: number;
  p3y: number;
  branchStartX: number;
  branchStartY: number;
  branchCtrlX: number;
  branchCtrlY: number;
  branchEndX: number;
  branchEndY: number;
}

export interface MeadowRoomDecor {
  path: MeadowPathPoints;
  pebbles: MeadowPebble[];
  props: MeadowProp[];
  canopies: MeadowCanopy[];
  motes: MeadowAmbientMote[];
}

export const MEADOW_MAX_AMBIENT_MOTES = 24;

/** 결정론적 경량 PRNG (같은 방에서 안정적인 소품 배치) */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 3차 베지어 곡선 위 점 샘플링 */
function cubicBezierPoint(
  t: number,
  p0x: number,
  p0y: number,
  c1x: number,
  c1y: number,
  c2x: number,
  c2y: number,
  p3x: number,
  p3y: number,
): { x: number; y: number } {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0x + 3 * mt2 * t * c1x + 3 * mt * t2 * c2x + t2 * t * p3x,
    y: mt2 * mt * p0y + 3 * mt2 * t * c1y + 3 * mt * t2 * c2y + t2 * t * p3y,
  };
}

/**
 * 256×256 오프스크린 유기적 잔디 타일 패턴 생성 (생성 시 1회만 호출)
 * 체커보드 격자 대신 따뜻한 햇살 얼룩과 손그림 풀잎·작은 들꽃을 타일링한다.
 */
export function createMeadowGrassPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const rand = mulberry32(20261209);

  // 따뜻한 동화 초원 기본 잔디색
  octx.fillStyle = '#9FE272';
  octx.fillRect(0, 0, size, size);

  // 부드러운 햇살·그늘 유기적 패치 (타일 경계 래핑 처리로 이음새 제거)
  const patches = [
    { x: 42, y: 48, rx: 48, ry: 34, color: 'rgba(184, 241, 134, 0.52)' },
    { x: 180, y: 66, rx: 56, ry: 38, color: 'rgba(134, 212, 92, 0.42)' },
    { x: 118, y: 148, rx: 62, ry: 42, color: 'rgba(182, 240, 132, 0.48)' },
    { x: 224, y: 196, rx: 52, ry: 36, color: 'rgba(132, 210, 90, 0.4)' },
    { x: 30, y: 214, rx: 46, ry: 32, color: 'rgba(176, 236, 128, 0.45)' },
    { x: 144, y: 236, rx: 44, ry: 28, color: 'rgba(138, 214, 96, 0.36)' },
    { x: 244, y: 14, rx: 44, ry: 30, color: 'rgba(179, 238, 130, 0.42)' },
  ];

  for (const p of patches) {
    octx.fillStyle = p.color;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = p.x + ox;
        const py = p.y + oy;
        if (px + p.rx < 0 || px - p.rx > size || py + p.ry < 0 || py - p.ry > size) {
          continue;
        }
        octx.beginPath();
        octx.ellipse(px, py, p.rx, p.ry, 0.25, 0, Math.PI * 2);
        octx.fill();
      }
    }
  }

  // 손그림 느낌의 잔디 풀잎 포기 (24개)
  octx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const gx = 10 + rand() * (size - 20);
    const gy = 14 + rand() * (size - 24);
    const h = 6 + rand() * 5;
    octx.strokeStyle = i % 3 === 0 ? '#5FA93D' : '#6EB949';
    octx.lineWidth = 2;

    octx.beginPath();
    octx.moveTo(gx, gy);
    octx.quadraticCurveTo(gx - 3, gy - h * 0.6, gx - 5, gy - h);
    octx.moveTo(gx, gy);
    octx.quadraticCurveTo(gx + 0.5, gy - h * 0.7, gx + 1, gy - h * 1.08);
    octx.moveTo(gx, gy);
    octx.quadraticCurveTo(gx + 3.5, gy - h * 0.55, gx + 5.5, gy - h * 0.88);
    octx.stroke();
  }

  // 아주 작은 은은한 들꽃/클로버 점 (10개)
  for (let i = 0; i < 10; i++) {
    const fx = 12 + rand() * (size - 24);
    const fy = 12 + rand() * (size - 24);
    octx.fillStyle = i % 2 === 0 ? 'rgba(255, 252, 232, 0.78)' : 'rgba(255, 231, 122, 0.75)';
    octx.beginPath();
    octx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    octx.fill();
  }

  return ctx.createPattern(off, 'repeat');
}

/** 방 입장 시 1회 호출: 오솔길·조약돌·비충돌 소품·외곽 숲 캐노피·환경 파티클 생성 */
export function buildMeadowRoomDecor(
  arena: ArenaBounds,
  door: DoorBounds,
  obstacles: MeadowObstacleView[],
  roomIndex: number,
  worldW: number,
  worldH: number,
): MeadowRoomDecor {
  const rand = mulberry32(roomIndex * 7919 + 4129);
  const centerX = worldW / 2;
  const sway = roomIndex % 2 === 0 ? 1 : -1;

  // 하단 스폰에서 상단 출구 게이트로 이어지는 부드러운 S자 오솔길
  const path: MeadowPathPoints = {
    p0x: centerX,
    p0y: arena.bottom + 8,
    c1x: centerX + sway * (220 + rand() * 120),
    c1y: arena.top + (arena.bottom - arena.top) * 0.7,
    c2x: centerX - sway * (210 + rand() * 110),
    c2y: arena.top + (arena.bottom - arena.top) * 0.3,
    p3x: door.x + door.w / 2,
    p3y: arena.top - 4,
    branchStartX: centerX + sway * 70,
    branchStartY: worldH * 0.54,
    branchCtrlX: centerX + sway * 340,
    branchCtrlY: worldH * 0.5,
    branchEndX: centerX + sway * 560,
    branchEndY: worldH * 0.42 + (rand() - 0.5) * 180,
  };

  // 길가 조약돌 생성 (오솔길 가장자리에 자연스럽게 흩뿌림)
  const pebbles: MeadowPebble[] = [];
  const pebbleColors = ['#D9B684', '#E6CA9B', '#C9A472', '#DFC295'];
  for (let i = 0; i < 46; i++) {
    const t = 0.04 + (i / 46) * 0.92 + (rand() - 0.5) * 0.015;
    const pt = cubicBezierPoint(
      Math.max(0.02, Math.min(0.98, t)),
      path.p0x,
      path.p0y,
      path.c1x,
      path.c1y,
      path.c2x,
      path.c2y,
      path.p3x,
      path.p3y,
    );
    const side = i % 2 === 0 ? 1 : -1;
    const offset = 36 + rand() * 24;
    pebbles.push({
      x: pt.x + side * offset,
      y: pt.y + (rand() - 0.5) * 20,
      rx: 4.5 + rand() * 5.5,
      ry: 3 + rand() * 3.5,
      rot: rand() * Math.PI,
      color: pebbleColors[i % pebbleColors.length],
    });
  }

  // 비충돌 환경 소품 배치 (장애물/스폰/출구와 겹치지 않게 검증)
  const props: MeadowProp[] = [];
  const spawnX = centerX;
  const spawnY = worldH - 220;
  const doorCX = door.x + door.w / 2;
  const doorCY = arena.top + 36;

  const isClearOfObstacles = (x: number, y: number, pad: number): boolean => {
    if (Math.hypot(x - spawnX, y - spawnY) < 110 + pad) return false;
    if (Math.hypot(x - doorCX, y - doorCY) < 120 + pad) return false;
    for (const o of obstacles) {
      if (
        x + pad > o.x - 16 &&
        x - pad < o.x + o.w + 16 &&
        y + pad > o.y - 16 &&
        y - pad < o.y + o.h + 16
      ) {
        return false;
      }
    }
    return true;
  };

  const tryPlaceProp = (kind: MeadowPropKind, r: number, maxTries = 18) => {
    for (let tries = 0; tries < maxTries; tries++) {
      const margin = r + 34;
      const x = arena.left + margin + rand() * (arena.right - arena.left - margin * 2);
      const y = arena.top + margin + rand() * (arena.bottom - arena.top - margin * 2);
      if (!isClearOfObstacles(x, y, r)) continue;
      // 같은 연못/큰 소품끼리 겹침 방지
      let overlap = false;
      for (const p of props) {
        if (Math.hypot(p.x - x, p.y - y) < p.r + r + 18) {
          overlap = true;
          break;
        }
      }
      if (overlap) continue;
      props.push({
        x,
        y,
        r,
        kind,
        variant: Math.floor(rand() * 4),
        phase: rand() * Math.PI * 2,
      });
      return;
    }
  };

  // 반짝이는 숲속 연못 2개 (시야 랜드마크)
  tryPlaceProp('pond', 66, 25);
  tryPlaceProp('pond', 54, 25);

  // 오솔길 근처 모험 이정표 2개
  for (const t of [0.22, 0.72]) {
    const pt = cubicBezierPoint(
      t,
      path.p0x,
      path.p0y,
      path.c1x,
      path.c1y,
      path.c2x,
      path.c2y,
      path.p3x,
      path.p3y,
    );
    const sx = pt.x + (t < 0.5 ? 72 : -72);
    const sy = pt.y;
    if (
      sx > arena.left + 48 &&
      sx < arena.right - 48 &&
      isClearOfObstacles(sx, sy, 26)
    ) {
      props.push({
        x: sx,
        y: sy,
        r: 22,
        kind: 'signpost',
        variant: t < 0.5 ? 0 : 1,
        phase: 0,
      });
    }
  }

  // 별빛 수정 군락 8개, 동화 버섯 14개, 이끼 디딤돌 12개, 데이지 꽃밭 28개, 클로버 24개
  for (let i = 0; i < 8; i++) tryPlaceProp('crystal', 20);
  for (let i = 0; i < 14; i++) tryPlaceProp('mushroom', 22);
  for (let i = 0; i < 12; i++) tryPlaceProp('stones', 24);
  for (let i = 0; i < 28; i++) tryPlaceProp('daisy', 22);
  for (let i = 0; i < 24; i++) tryPlaceProp('clover', 18);

  // 아레나 4면 외곽 둥글둥글 숲 나무 수관(캐노피) 생성
  const canopies: MeadowCanopy[] = [];
  const flowerColors = ['#FFE066', '#FF8FAB', '#FFFDF5', '#A5F3FC'];
  const pushCanopy = (x: number, y: number, r: number) => {
    canopies.push({
      x,
      y,
      r,
      tone: (Math.floor(rand() * 3) as 0 | 1 | 2),
      hasFlower: rand() < 0.35,
      flowerColor: flowerColors[Math.floor(rand() * flowerColors.length)],
    });
  };

  // 상단 숲 (출구 게이트 양옆은 비워둠)
  for (let x = arena.left - 34; x <= arena.right + 34; x += 58) {
    if (x > door.x - 42 && x < door.x + door.w + 42) continue;
    pushCanopy(x + (rand() - 0.5) * 14, arena.top - 34 + (rand() - 0.5) * 10, 36 + rand() * 14);
    pushCanopy(x + 24, arena.top - 64, 42 + rand() * 12);
  }
  // 하단 숲
  for (let x = arena.left - 34; x <= arena.right + 34; x += 60) {
    pushCanopy(x + (rand() - 0.5) * 14, arena.bottom + 34 + (rand() - 0.5) * 10, 36 + rand() * 14);
    pushCanopy(x + 20, arena.bottom + 64, 42 + rand() * 12);
  }
  // 좌측 숲
  for (let y = arena.top - 10; y <= arena.bottom + 10; y += 60) {
    pushCanopy(arena.left - 34 + (rand() - 0.5) * 10, y + (rand() - 0.5) * 14, 36 + rand() * 14);
    pushCanopy(arena.left - 66, y + 20, 42 + rand() * 12);
  }
  // 우측 숲
  for (let y = arena.top - 10; y <= arena.bottom + 10; y += 60) {
    pushCanopy(arena.right + 34 + (rand() - 0.5) * 10, y + (rand() - 0.5) * 14, 36 + rand() * 14);
    pushCanopy(arena.right + 66, y + 20, 42 + rand() * 12);
  }

  // 부유 환경 파티클 24개 초기화 (햇살 꽃가루, 민들레 홀씨, 연분홍 꽃잎)
  const motes: MeadowAmbientMote[] = [];
  const kinds: MeadowAmbientMote['kind'][] = ['pollen', 'dandelion', 'petal'];
  for (let i = 0; i < MEADOW_MAX_AMBIENT_MOTES; i++) {
    motes.push({
      x: arena.left + rand() * (arena.right - arena.left),
      y: arena.top + rand() * (arena.bottom - arena.top),
      vx: 10 + rand() * 16,
      vy: -6 + rand() * 14,
      r: 2.4 + rand() * 2.6,
      phase: rand() * Math.PI * 2,
      kind: kinds[i % kinds.length],
    });
  }

  return { path, pebbles, props, canopies, motes };
}

/** 푸른 초원 시범 맵 전체 월드 렌더링 (바닥·오솔길·소품·울타리·숲·아치 게이트) */
export function drawMeadowArenaWorld(
  ctx: CanvasRenderingContext2D,
  opts: {
    arena: ArenaBounds;
    door: DoorBounds;
    camX: number;
    camY: number;
    visibleW: number;
    visibleH: number;
    doorOpen: boolean;
    ink: string;
    time: number;
    grassPattern: CanvasPattern | null;
    decor: MeadowRoomDecor;
    isVisible: (x: number, y: number, margin?: number) => boolean;
  },
) {
  const {
    arena,
    door,
    camX,
    camY,
    visibleW,
    visibleH,
    doorOpen,
    ink,
    time,
    grassPattern,
    decor,
    isVisible,
  } = opts;

  const arenaW = arena.right - arena.left;
  const arenaH = arena.bottom - arena.top;

  // 1. 외곽 깊은 동화 숲 바탕 (여백 없이 꽉 채움)
  ctx.fillStyle = '#3B7A3B';
  ctx.fillRect(camX - 48, camY - 48, visibleW + 96, visibleH + 96);

  // 2. 아레나 초원 바닥 (사전 렌더링된 256×256 유기적 잔디 패턴 단 1회 fillRect!)
  ctx.fillStyle = grassPattern ?? '#9FE272';
  ctx.fillRect(arena.left, arena.top, arenaW, arenaH);

  // 3. 아레나 가장자리 부드러운 숲 그늘 띠 (입체감)
  ctx.save();
  ctx.strokeStyle = 'rgba(46, 102, 46, 0.22)';
  ctx.lineWidth = 28;
  ctx.strokeRect(arena.left + 14, arena.top + 14, arenaW - 28, arenaH - 28);
  ctx.restore();

  // 4. 구불구불한 동화 오솔길 (본길 + 작은 샛길)
  drawMeadowPaths(ctx, decor.path, decor.pebbles, isVisible);

  // 5. 비충돌 바닥 환경 소품 (연못·디딤돌·클로버·데이지·버섯·별빛 수정·이정표)
  for (const prop of decor.props) {
    if (!isVisible(prop.x, prop.y, prop.r + 36)) continue;
    drawMeadowProp(ctx, prop, time, ink);
  }

  // 6. 아레나 경계 나무 울타리 + 외곽 겹겹이 숲 수관(캐노피)
  drawMeadowFenceAndCanopies(ctx, arena, door, decor.canopies, camX, camY, visibleW, visibleH, ink, isVisible);

  // 7. 상단 동화 숲 나무 아치형 출구 게이트
  if (isVisible(door.x + door.w / 2, door.y + door.h / 2, 180)) {
    drawMeadowGate(ctx, door, doorOpen, time, ink);
  }
}

function drawMeadowPaths(
  ctx: CanvasRenderingContext2D,
  path: MeadowPathPoints,
  pebbles: MeadowPebble[],
  isVisible: (x: number, y: number, margin?: number) => boolean,
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 작은 샛길
  const traceBranch = () => {
    ctx.beginPath();
    ctx.moveTo(path.branchStartX, path.branchStartY);
    ctx.quadraticCurveTo(
      path.branchCtrlX,
      path.branchCtrlY,
      path.branchEndX,
      path.branchEndY,
    );
  };
  ctx.strokeStyle = 'rgba(182, 144, 90, 0.55)';
  ctx.lineWidth = 46;
  traceBranch();
  ctx.stroke();

  ctx.strokeStyle = '#EBD3A4';
  ctx.lineWidth = 36;
  traceBranch();
  ctx.stroke();

  // 메인 S자 오솔길 (3중 레이어: 부드러운 잔디 경계 → 따뜻한 모래흙 → 중앙 햇살 하이라이트)
  const traceMain = () => {
    ctx.beginPath();
    ctx.moveTo(path.p0x, path.p0y);
    ctx.bezierCurveTo(
      path.c1x,
      path.c1y,
      path.c2x,
      path.c2y,
      path.p3x,
      path.p3y,
    );
  };

  ctx.strokeStyle = 'rgba(142, 198, 92, 0.65)';
  ctx.lineWidth = 88;
  traceMain();
  ctx.stroke();

  ctx.strokeStyle = '#CBA46E';
  ctx.lineWidth = 74;
  traceMain();
  ctx.stroke();

  ctx.strokeStyle = '#EED7A8';
  ctx.lineWidth = 64;
  traceMain();
  ctx.stroke();

  ctx.strokeStyle = '#F7E7C4';
  ctx.lineWidth = 34;
  traceMain();
  ctx.stroke();

  // 길가 조약돌 (뷰포트 컬링)
  for (const pb of pebbles) {
    if (!isVisible(pb.x, pb.y, 20)) continue;
    ctx.save();
    ctx.translate(pb.x, pb.y);
    ctx.rotate(pb.rot);
    ctx.fillStyle = pb.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, pb.rx, pb.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawMeadowProp(
  ctx: CanvasRenderingContext2D,
  prop: MeadowProp,
  time: number,
  ink: string,
) {
  ctx.save();
  ctx.translate(prop.x, prop.y);

  if (prop.kind === 'pond') {
    const r = prop.r;
    // 연못 부드러운 모래/잔디 가장자리
    ctx.fillStyle = '#D5E59C';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.12, r * 0.78, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // 맑은 하늘빛 수면
    ctx.fillStyle = '#6BD4F2';
    ctx.strokeStyle = '#4B9FC2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.68, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 수면 밝은 반사광
    ctx.fillStyle = 'rgba(224, 249, 255, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.18, r * 0.42, r * 0.18, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 은은한 잔물결 링
    const ripple = (Math.sin(time * 2.2 + prop.phase) + 1) * 0.5;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 - ripple * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r * 0.14, r * 0.1, r * (0.18 + ripple * 0.22), r * (0.1 + ripple * 0.12), 0, 0, Math.PI * 2);
    ctx.stroke();

    // 수련 잎 2장 + 연분홍 연꽃 1송이
    ctx.fillStyle = '#53B848';
    ctx.strokeStyle = '#2F6F2C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.14, 13, 0.35, Math.PI * 2 - 0.25);
    ctx.lineTo(-r * 0.42, r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(r * 0.42, -r * 0.14, 10, 1.4, Math.PI * 2 + 0.8);
    ctx.lineTo(r * 0.42, -r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 연꽃 봉오리
    ctx.fillStyle = '#FF99C8';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.12, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.12, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'daisy') {
    const offsets = [
      { x: -8, y: -4, s: 1 },
      { x: 9, y: -2, s: 0.85 },
      { x: 0, y: 7, s: 0.92 },
    ];
    const petalColor = prop.variant === 0 ? '#FFFDF7' : prop.variant === 1 ? '#FFE57F' : '#FFD1E3';
    for (const o of offsets) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(o.s, o.s);
      ctx.fillStyle = '#62B344';
      ctx.beginPath();
      ctx.ellipse(0, 3, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = petalColor;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + prop.phase;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFBA26';
      ctx.beginPath();
      ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (prop.kind === 'clover') {
    const leaves = prop.variant === 0 ? 4 : 3;
    ctx.fillStyle = '#53A83B';
    for (let i = 0; i < leaves; i++) {
      const a = (i * Math.PI * 2) / leaves + prop.phase;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#89DC66';
    for (let i = 0; i < leaves; i++) {
      const a = (i * Math.PI * 2) / leaves + prop.phase;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 4.6, Math.sin(a) * 4.6 - 1, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'mushroom') {
    const caps = [
      { x: -5, y: 2, s: 1.05, red: prop.variant !== 2 },
      { x: 8, y: 5, s: 0.72, red: prop.variant !== 1 },
    ];
    for (const m of caps) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(m.s, m.s);
      // 그림자
      ctx.fillStyle = 'rgba(61, 35, 20, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // 기둥
      ctx.fillStyle = '#FFF5E1';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-3.8, -2, 7.6, 8, 3);
      ctx.fill();
      ctx.stroke();
      // 버섯 갓
      ctx.fillStyle = m.red ? '#F25C66' : '#F4B860';
      ctx.beginPath();
      ctx.ellipse(0, -3, 10, 6.5, 0, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(10, 0, 0, 0);
      ctx.quadraticCurveTo(-10, 0, -10, -3);
      ctx.fill();
      ctx.stroke();
      // 흰 점박이
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(-4, -5, 1.8, 0, Math.PI * 2);
      ctx.arc(3.5, -5.5, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -2.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (prop.kind === 'stones') {
    const pieces = [
      { x: -8, y: -3, rx: 10, ry: 7, c: '#C6C2B8' },
      { x: 7, y: 4, rx: 8, ry: 5.5, c: '#B3AFA5' },
      { x: -2, y: 8, rx: 6, ry: 4, c: '#D4D0C6' },
    ];
    for (const s of pieces) {
      ctx.fillStyle = s.c;
      ctx.strokeStyle = 'rgba(61, 35, 20, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.rx, s.ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (prop.kind === 'signpost') {
    // 그림자
    ctx.fillStyle = 'rgba(61, 35, 20, 0.2)';
    ctx.beginPath();
    ctx.ellipse(2, 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 나무 기둥
    ctx.fillStyle = '#9C6644';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-3.5, -14, 7, 26, 2.5);
    ctx.fill();
    ctx.stroke();
    // 화살표 팻말 (위/옆을 가리키는 모험 표지판)
    const dir = prop.variant === 0 ? 1 : -1;
    ctx.fillStyle = '#E8BA7A';
    ctx.beginPath();
    ctx.moveTo(-13 * dir, -12);
    ctx.lineTo(10 * dir, -12);
    ctx.lineTo(17 * dir, -6);
    ctx.lineTo(10 * dir, 0);
    ctx.lineTo(-13 * dir, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 작은 풀잎 장식
    ctx.fillStyle = '#5EB643';
    ctx.beginPath();
    ctx.ellipse(-6, 11, 5, 2.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'crystal') {
    const twinkle = 0.72 + Math.sin(time * 3.4 + prop.phase) * 0.28;
    // 부드러운 바닥 글로우
    ctx.fillStyle = `rgba(167, 243, 208, ${0.26 * twinkle})`;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    // 별빛 수정 2개
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = prop.variant % 2 === 0 ? '#7CE8FF' : '#FFF07C';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(6, -2);
    ctx.lineTo(4, 7);
    ctx.lineTo(-4, 7);
    ctx.lineTo(-6, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.7 * twinkle;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(2.5, -2);
    ctx.lineTo(-1, -1);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawMeadowFenceAndCanopies(
  ctx: CanvasRenderingContext2D,
  arena: ArenaBounds,
  door: DoorBounds,
  canopies: MeadowCanopy[],
  camX: number,
  camY: number,
  visibleW: number,
  visibleH: number,
  ink: string,
  isVisible: (x: number, y: number, margin?: number) => boolean,
) {
  // 1. 아레나 4면 경계 따뜻한 나무 울타리 가로대 & 말뚝
  ctx.save();
  ctx.strokeStyle = '#C99663';
  ctx.lineWidth = 6;
  // 상단 울타리 (출구 문 좌/우 분리)
  if (camY < arena.top + 80) {
    ctx.beginPath();
    ctx.moveTo(arena.left, arena.top);
    ctx.lineTo(door.x - 10, arena.top);
    ctx.moveTo(door.x + door.w + 10, arena.top);
    ctx.lineTo(arena.right, arena.top);
    ctx.stroke();
  }
  if (camY + visibleH > arena.bottom - 80) {
    ctx.beginPath();
    ctx.moveTo(arena.left, arena.bottom);
    ctx.lineTo(arena.right, arena.bottom);
    ctx.stroke();
  }
  if (camX < arena.left + 80) {
    ctx.beginPath();
    ctx.moveTo(arena.left, arena.top);
    ctx.lineTo(arena.left, arena.bottom);
    ctx.stroke();
  }
  if (camX + visibleW > arena.right - 80) {
    ctx.beginPath();
    ctx.moveTo(arena.right, arena.top);
    ctx.lineTo(arena.right, arena.bottom);
    ctx.stroke();
  }

  // 아레나 카툰 윤곽선
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(
    arena.left,
    arena.top,
    arena.right - arena.left,
    arena.bottom - arena.top,
  );

  // 울타리 말뚝 (뷰포트 컬링)
  const drawPost = (px: number, py: number) => {
    if (!isVisible(px, py, 30)) return;
    ctx.fillStyle = '#D9A773';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(px - 6, py - 8, 12, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F3CFA2';
    ctx.beginPath();
    ctx.arc(px, py - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let x = arena.left; x <= arena.right; x += 96) {
    if (x < door.x - 18 || x > door.x + door.w + 18) drawPost(x, arena.top);
    drawPost(x, arena.bottom);
  }
  for (let y = arena.top + 96; y < arena.bottom; y += 96) {
    drawPost(arena.left, y);
    drawPost(arena.right, y);
  }
  ctx.restore();

  // 2. 외곽 겹겹이 동화 숲 나무 캐노피 (뷰포트 컬링)
  const baseTones = ['#4E9A44', '#5CAB4D', '#43893E'];
  const hiTones = ['#7BD062', '#8CE06E', '#6DC258'];

  for (const c of canopies) {
    if (!isVisible(c.x, c.y, c.r + 24)) continue;
    ctx.save();
    // 그림자
    ctx.fillStyle = 'rgba(29, 63, 30, 0.35)';
    ctx.beginPath();
    ctx.arc(c.x + 3, c.y + 6, c.r, 0, Math.PI * 2);
    ctx.fill();

    // 나무 수관 본체
    ctx.fillStyle = baseTones[c.tone];
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 햇살 하이라이트 잎 덩어리
    ctx.fillStyle = hiTones[c.tone];
    ctx.beginPath();
    ctx.arc(c.x - c.r * 0.22, c.y - c.r * 0.24, c.r * 0.52, 0, Math.PI * 2);
    ctx.fill();

    // 숲 꽃봉오리 포인트
    if (c.hasFlower) {
      ctx.fillStyle = c.flowerColor;
      ctx.beginPath();
      ctx.arc(c.x + c.r * 0.28, c.y - c.r * 0.12, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMeadowGate(
  ctx: CanvasRenderingContext2D,
  door: DoorBounds,
  doorOpen: boolean,
  time: number,
  ink: string,
) {
  const cx = door.x + door.w / 2;
  const cy = door.y + door.h / 2;

  ctx.save();
  // 열림 시 따뜻한 빛 오라
  if (doorOpen) {
    const pulse = 1 + Math.sin(time * 4) * 0.08;
    const grad = ctx.createRadialGradient(cx, cy + 8, 12, cx, cy + 8, 86 * pulse);
    grad.addColorStop(0, 'rgba(255, 240, 124, 0.72)');
    grad.addColorStop(0.55, 'rgba(92, 232, 146, 0.35)');
    grad.addColorStop(1, 'rgba(92, 232, 146, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 86 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // 나무 아치 게이트 본체
  ctx.fillStyle = doorOpen ? '#52E082' : '#7E8799';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(door.x, door.y, door.w, door.h, [28, 28, 6, 6]);
  ctx.fill();
  ctx.stroke();

  // 좌우 통나무 기둥
  ctx.fillStyle = '#B87D4B';
  ctx.beginPath();
  ctx.roundRect(door.x - 8, door.y + 8, 16, door.h - 4, 6);
  ctx.roundRect(door.x + door.w - 8, door.y + 8, 16, door.h - 4, 6);
  ctx.fill();
  ctx.stroke();

  // 아치 위 초록 덩굴 잎사귀
  ctx.fillStyle = '#6BCB56';
  for (const ox of [-32, 0, 32]) {
    ctx.beginPath();
    ctx.ellipse(cx + ox, door.y + 4, 15, 9, ox * 0.008, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 중앙 팻말 텍스트
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const label = doorOpen ? '⬆️ 다음 방' : '🔒 잠김';
  ctx.strokeText(label, cx, cy + 8);
  ctx.fillText(label, cx, cy + 8);
  ctx.restore();
}

/**
 * 푸른 초원 전용 테마 장애물 렌더링
 * 기존 충돌 박스 (o.x, o.y, o.w, o.h)를 100% 일치시켜 히트박스 왜곡 없이 감성 품질만 극대화한다.
 */
export function drawMeadowObstacle(
  ctx: CanvasRenderingContext2D,
  o: MeadowObstacleView,
  ink: string,
) {
  ctx.save();

  // 부드러운 접지 그림자
  ctx.fillStyle = 'rgba(42, 74, 34, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    o.x + o.w / 2 + 2,
    o.y + o.h - 2,
    o.w * 0.54,
    Math.max(8, o.h * 0.24),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (o.destructible) {
    // 1. 파괴 가능한 동화 나무 상자 (판자 + 황금 모서리 쇠징 + 나뭇잎)
    ctx.fillStyle = '#DDA15E';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(o.x, o.y, o.w, o.h, 10);
    ctx.fill();
    ctx.stroke();

    // 윗면 밝은 목재 하이라이트
    ctx.fillStyle = '#F0C084';
    ctx.beginPath();
    ctx.roundRect(o.x + 4, o.y + 4, o.w - 8, o.h * 0.32, 6);
    ctx.fill();

    // 가로 판자 틈 + X자 보강목
    ctx.strokeStyle = '#9C6644';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(o.x + 6, o.y + o.h / 2);
    ctx.lineTo(o.x + o.w - 6, o.y + o.h / 2);
    ctx.moveTo(o.x + 9, o.y + 9);
    ctx.lineTo(o.x + o.w - 9, o.y + o.h - 9);
    ctx.moveTo(o.x + o.w - 9, o.y + 9);
    ctx.lineTo(o.x + 9, o.y + o.h - 9);
    ctx.stroke();

    // 4모서리 황금 징
    ctx.fillStyle = '#FFE066';
    for (const [cx, cy] of [
      [o.x + 8, o.y + 8],
      [o.x + o.w - 8, o.y + 8],
      [o.x + 8, o.y + o.h - 8],
      [o.x + o.w - 8, o.y + o.h - 8],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // HP 손상 시 균열 표시
    if (o.hp < o.maxHp) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w * 0.35, o.y + 4);
      ctx.lineTo(o.x + o.w * 0.48, o.y + o.h * 0.45);
      ctx.lineTo(o.x + o.w * 0.38, o.y + o.h * 0.72);
      ctx.stroke();
    }
  } else if (o.kind === 'rock') {
    // 2. 이끼가 포근하게 덮인 둥근 동화 바위
    ctx.fillStyle = '#A6A096';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(o.x, o.y, o.w, o.h, Math.min(24, o.w * 0.42));
    ctx.fill();
    ctx.stroke();

    // 바위 상단 밝은 면
    ctx.fillStyle = '#C4BEB4';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w * 0.44, o.y + o.h * 0.34, o.w * 0.34, o.h * 0.22, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 포근한 이끼 모자
    ctx.fillStyle = '#6AC351';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w * 0.5, o.y + o.h * 0.24, o.w * 0.36, o.h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8FE36E';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w * 0.44, o.y + o.h * 0.2, o.w * 0.2, o.h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();

    // 작은 노랑 들꽃 포인트
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(o.x + o.w * 0.68, o.y + o.h * 0.22, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 3. 나무 그루터기 기둥 + 옆에 자란 빨간 버섯
    ctx.fillStyle = '#9E6843';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(o.x, o.y + 4, o.w, o.h - 4, 12);
    ctx.fill();
    ctx.stroke();

    // 윗면 절단면 + 나이테
    ctx.fillStyle = '#F2D6B3';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + 12, o.w * 0.45, Math.min(12, o.h * 0.26), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#C99663';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + 12, o.w * 0.24, Math.min(6.5, o.h * 0.14), 0, 0, Math.PI * 2);
    ctx.stroke();

    // 그루터기 옆 귀여운 빨간 버섯
    ctx.fillStyle = '#F25C66';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(o.x + o.w - 8, o.y + o.h - 10, 6.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(o.x + o.w - 9, o.y + o.h - 12.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** 부유 햇살 꽃가루·민들레 홀씨·꽃잎 업데이트 & 렌더링 (최대 24개, 저성능 시 절반 축소) */
export function updateAndDrawMeadowAmbience(
  ctx: CanvasRenderingContext2D,
  motes: MeadowAmbientMote[],
  opts: {
    arena: ArenaBounds;
    dt: number;
    time: number;
    perfScale: number;
    isVisible: (x: number, y: number, margin?: number) => boolean;
  },
) {
  const { arena, dt, time, perfScale, isVisible } = opts;
  const activeCount = Math.max(
    6,
    Math.min(MEADOW_MAX_AMBIENT_MOTES, Math.round(motes.length * perfScale)),
  );

  for (let i = 0; i < activeCount; i++) {
    const m = motes[i];
    m.x += (m.vx + Math.sin(time * 1.4 + m.phase) * 8) * dt;
    m.y += (m.vy + Math.cos(time * 1.1 + m.phase) * 6) * dt;

    if (m.x > arena.right) m.x = arena.left;
    if (m.x < arena.left) m.x = arena.right;
    if (m.y > arena.bottom) m.y = arena.top;
    if (m.y < arena.top) m.y = arena.bottom;

    if (!isVisible(m.x, m.y, 24)) continue;

    const pulse = 0.55 + Math.sin(time * 2.6 + m.phase) * 0.35;
    ctx.save();
    ctx.globalAlpha = pulse;
    if (m.kind === 'pollen') {
      ctx.fillStyle = '#FFF394';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (m.kind === 'dandelion') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - 3, m.y + 4);
      ctx.stroke();
    } else {
      ctx.translate(m.x, m.y);
      ctx.rotate(time + m.phase);
      ctx.fillStyle = '#FFD1E3';
      ctx.beginPath();
      ctx.ellipse(0, 0, m.r * 1.2, m.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
