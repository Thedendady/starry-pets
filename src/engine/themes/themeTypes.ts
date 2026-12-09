import type { StageThemeId } from '../../types/game';

/** 아레나 논리 경계 (기존 2000×2600 월드 규격 불변) */
export interface ArenaBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** 상단 출구 문 논리 경계 */
export interface DoorBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 충돌 장애물 렌더 뷰 (기존 히트박스 (x, y, w, h) 100% 보존) */
export interface ThemeObstacleView {
  x: number;
  y: number;
  w: number;
  h: number;
  destructible: boolean;
  hp: number;
  maxHp: number;
  kind: 'crate' | 'rock' | 'pillar';
}

/** 다음 방 포털 렌더 뷰 */
export interface ThemePortalView {
  x: number;
  y: number;
  r: number;
  active: boolean;
  pulse: number;
}

/** 매 프레임 테마 렌더링 컨텍스트 */
export interface ThemeRenderContext {
  arena: ArenaBounds;
  door: DoorBounds;
  camX: number;
  camY: number;
  visibleW: number;
  visibleH: number;
  doorOpen: boolean;
  ink: string;
  time: number;
  isVisible: (x: number, y: number, margin?: number) => boolean;
}

/** 테마별 외부 고품질 PNG 에셋 슬롯 (미존재·로딩 실패 시 Canvas 대체 그래픽 유지) */
export interface ThemeExternalAssets {
  groundTileImg: HTMLImageElement | null;
  groundTileLoaded: boolean;
  groundTilePattern: CanvasPattern | null;
  crateImg: HTMLImageElement | null;
  crateLoaded: boolean;
  rockImg: HTMLImageElement | null;
  rockLoaded: boolean;
  pillarImg: HTMLImageElement | null;
  pillarLoaded: boolean;
  portalImg: HTMLImageElement | null;
  portalLoaded: boolean;
}

/** 5개 모험 테마 공통 렌더러 계약 */
export interface AdventureThemeRenderer {
  readonly themeId: StageThemeId;
  /** 엔진 초기화 시 1회 호출: 오프스크린 바닥 패턴 캐싱 + 현재 테마 PNG 지연 로딩 */
  init(ctx: CanvasRenderingContext2D): void;
  /** 방 진입 시 1회 호출: 결정론적 오솔길·비충돌 소품·외곽 경계·부유 파티클 생성 */
  buildRoom(
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    roomIndex: number,
    worldW: number,
    worldH: number,
  ): void;
  /** 바닥·오솔길·비충돌 소품·외곽 경계·출구 게이트 렌더링 */
  drawWorld(ctx: CanvasRenderingContext2D, rc: ThemeRenderContext): void;
  /** 테마별 장애물 렌더링 (기존 충돌 박스 일치, 외부 PNG 준비 시 자동 교체) */
  drawObstacle(
    ctx: CanvasRenderingContext2D,
    o: ThemeObstacleView,
    ink: string,
    time: number,
  ): void;
  /** 테마별 고유 포털 렌더링 */
  drawPortal(
    ctx: CanvasRenderingContext2D,
    portal: ThemePortalView,
    ink: string,
    time: number,
  ): void;
  /** 테마별 환경 파티클 업데이트 & 렌더링 (최대 24개, 저성능 시 자동 축소) */
  drawAmbience(
    ctx: CanvasRenderingContext2D,
    rc: ThemeRenderContext,
    dt: number,
    perfScale: number,
  ): void;
  /** 성능 측정 및 디버그용 오브젝트 수 요약 */
  getStats(): { propsTotal: number; borderTotal: number; ambientCap: number };
}

/** 전 테마 공통 부유 환경 파티클 상한 */
export const THEME_MAX_AMBIENT_MOTES = 24;

/** 결정론적 경량 PRNG (방 번호별 재현 가능한 소품 배치) */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 3차 베지어 곡선 위 점 계산 */
export function sampleCubicBezier(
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

/** 스폰·출구·장애물과 겹치지 않는 비충돌 소품 배치 검사 */
export function isClearForProp(
  x: number,
  y: number,
  pad: number,
  spawnX: number,
  spawnY: number,
  doorCX: number,
  doorCY: number,
  obstacles: ThemeObstacleView[],
): boolean {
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
}

/** 외부 PNG 장애물 스프라이트가 로드된 경우 우선 렌더링 (미준비 시 false 반환 → Canvas fallback) */
export function tryDrawExternalObstaclePng(
  ctx: CanvasRenderingContext2D,
  o: ThemeObstacleView,
  assets: ThemeExternalAssets,
): boolean {
  let img: HTMLImageElement | null = null;
  if (o.destructible && assets.crateLoaded && assets.crateImg) {
    img = assets.crateImg;
  } else if (!o.destructible && o.kind === 'rock' && assets.rockLoaded && assets.rockImg) {
    img = assets.rockImg;
  } else if (!o.destructible && o.kind === 'pillar' && assets.pillarLoaded && assets.pillarImg) {
    img = assets.pillarImg;
  }
  if (!img) return false;

  ctx.save();
  ctx.fillStyle = 'rgba(43, 28, 18, 0.25)';
  ctx.beginPath();
  ctx.ellipse(
    o.x + o.w / 2 + 2,
    o.y + o.h - 2,
    o.w * 0.52,
    Math.max(8, o.h * 0.22),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.drawImage(img, o.x - 4, o.y - 8, o.w + 8, o.h + 10);
  ctx.restore();
  return true;
}
