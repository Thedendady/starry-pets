import { acquireThemeExternalAssets } from './themeAssetManifest';
import {
  THEME_MAX_AMBIENT_MOTES,
  createSeededRandom,
  isClearForProp,
  sampleCubicBezier,
  tryDrawExternalObstaclePng,
  type AdventureThemeRenderer,
  type ArenaBounds,
  type DoorBounds,
  type ThemeExternalAssets,
  type ThemeObstacleView,
  type ThemePortalView,
  type ThemeRenderContext,
} from './themeTypes';

type VolcanoPropKind =
  | 'lavaPool'
  | 'redCrystal'
  | 'goldCrystal'
  | 'miniCrater'
  | 'cairn'
  | 'lantern'
  | 'pebbleCluster';

interface VolcanoProp {
  x: number;
  y: number;
  r: number;
  kind: VolcanoPropKind;
  variant: number;
  phase: number;
}

interface VolcanoPeak {
  x: number;
  y: number;
  r: number;
  hasLavaCrack: boolean;
  hasCrystal: boolean;
  phase: number;
}

interface BridgeStone {
  x: number;
  y: number;
  angle: number;
}

interface VolcanoMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  kind: 'ember' | 'ash' | 'spark';
}

interface VolcanoRoomDecor {
  path: {
    p0x: number;
    p0y: number;
    c1x: number;
    c1y: number;
    c2x: number;
    c2y: number;
    p3x: number;
    p3y: number;
  };
  bridgeStones: BridgeStone[];
  props: VolcanoProp[];
  peaks: VolcanoPeak[];
  motes: VolcanoMote[];
}

/** 256×256 따뜻한 테라코타 화산암·자갈 바닥 패턴 (어둡지 않고 포근한 모험 협곡 톤) */
function createVolcanoFloorPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const rand = createSeededRandom(77319);

  // 따뜻한 살구·테라코타 점토 화산 지반 (빨간 적 위험 장판과 대비 유지)
  octx.fillStyle = '#DFAD91';
  octx.fillRect(0, 0, size, size);

  const patches = [
    { x: 54, y: 64, rx: 58, ry: 38, color: 'rgba(238, 193, 165, 0.56)' },
    { x: 184, y: 78, rx: 54, ry: 36, color: 'rgba(196, 138, 112, 0.42)' },
    { x: 118, y: 184, rx: 64, ry: 40, color: 'rgba(244, 206, 174, 0.48)' },
    { x: 226, y: 214, rx: 50, ry: 32, color: 'rgba(188, 128, 104, 0.36)' },
  ];
  for (const p of patches) {
    octx.fillStyle = p.color;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = p.x + ox;
        const py = p.y + oy;
        if (px + p.rx < 0 || px - p.rx > size || py + p.ry < 0 || py - p.ry > size) continue;
        octx.beginPath();
        octx.ellipse(px, py, p.rx, p.ry, 0.2, 0, Math.PI * 2);
        octx.fill();
      }
    }
  }

  // 둥글고 귀여운 화산 자갈 18개
  for (let i = 0; i < 18; i++) {
    const px = 14 + rand() * (size - 28);
    const py = 14 + rand() * (size - 28);
    octx.fillStyle = i % 2 === 0 ? 'rgba(155, 102, 82, 0.36)' : 'rgba(255, 224, 186, 0.42)';
    octx.beginPath();
    octx.ellipse(px, py, 5 + rand() * 5, 3 + rand() * 3.5, rand() * Math.PI, 0, Math.PI * 2);
    octx.fill();
  }

  return ctx.createPattern(off, 'repeat');
}

/**
 * 화산 협곡(volcano_canyon) 테마 렌더러
 * 디자인 콘셉트: 무섭지 않고 따뜻한 호박빛이 흐르는 신비로운 동화 화산 협곡
 * (주의: 배경 용암 지형은 100% 시각 전용이며 충돌/데미지 판정을 절대 추가하지 않는다.)
 */
export class VolcanoCanyonThemeRenderer implements AdventureThemeRenderer {
  public readonly themeId = 'volcano_canyon' as const;
  private floorPattern: CanvasPattern | null = null;
  private decor: VolcanoRoomDecor | null = null;
  private externalAssets: ThemeExternalAssets | null = null;

  public init(ctx: CanvasRenderingContext2D): void {
    this.floorPattern = createVolcanoFloorPattern(ctx);
    this.externalAssets = acquireThemeExternalAssets('volcano_canyon', ctx);
  }

  public buildRoom(
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    roomIndex: number,
    worldW: number,
    worldH: number,
  ): void {
    const rand = createSeededRandom(roomIndex * 9127 + 7001);
    const centerX = worldW / 2;
    const sway = roomIndex % 2 === 0 ? -1 : 1;

    // 하단 → 상단 화산 동굴 입구까지 이어지는 돌다리 & 판석 길
    const path = {
      p0x: centerX,
      p0y: arena.bottom + 8,
      c1x: centerX + sway * (220 + rand() * 110),
      c1y: arena.top + (arena.bottom - arena.top) * 0.68,
      c2x: centerX - sway * (210 + rand() * 110),
      c2y: arena.top + (arena.bottom - arena.top) * 0.32,
      p3x: door.x + door.w / 2,
      p3y: arena.top - 4,
    };

    const bridgeStones: BridgeStone[] = [];
    for (let i = 1; i <= 42; i++) {
      const t = i / 43;
      const p = sampleCubicBezier(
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
      const pn = sampleCubicBezier(
        Math.min(1, t + 0.01),
        path.p0x,
        path.p0y,
        path.c1x,
        path.c1y,
        path.c2x,
        path.c2y,
        path.p3x,
        path.p3y,
      );
      bridgeStones.push({ x: p.x, y: p.y, angle: Math.atan2(pn.y - p.y, pn.x - p.x) });
    }

    const props: VolcanoProp[] = [];
    const spawnX = centerX;
    const spawnY = worldH - 220;
    const doorCX = door.x + door.w / 2;
    const doorCY = arena.top + 36;

    const tryPlace = (kind: VolcanoPropKind, r: number, maxTries = 22) => {
      for (let t = 0; t < maxTries; t++) {
        const margin = r + 38;
        const x = arena.left + margin + rand() * (arena.right - arena.left - margin * 2);
        const y = arena.top + margin + rand() * (arena.bottom - arena.top - margin * 2);
        if (!isClearForProp(x, y, r, spawnX, spawnY, doorCX, doorCY, obstacles)) continue;
        let overlap = false;
        for (const p of props) {
          if (Math.hypot(p.x - x, p.y - y) < p.r + r + 20) {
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

    // 시각 전용 부드러운 용암 웅덩이 3개, 미니 분화구 5개, 붉은·황금 수정 16개, 돌탑 10개, 따뜻한 랜턴 8개, 자갈 20개
    for (let i = 0; i < 3; i++) tryPlace('lavaPool', 58);
    for (let i = 0; i < 5; i++) tryPlace('miniCrater', 26);
    for (let i = 0; i < 8; i++) tryPlace('redCrystal', 22);
    for (let i = 0; i < 8; i++) tryPlace('goldCrystal', 22);
    for (let i = 0; i < 8; i++) tryPlace('lantern', 20);
    for (let i = 0; i < 10; i++) tryPlace('cairn', 22);
    for (let i = 0; i < 20; i++) tryPlace('pebbleCluster', 18);

    // 외곽 둥근 화산석 절벽 봉우리 + 따뜻한 용암 틈새
    const peaks: VolcanoPeak[] = [];
    const pushPeak = (x: number, y: number, r: number) => {
      peaks.push({
        x,
        y,
        r,
        hasLavaCrack: rand() < 0.35,
        hasCrystal: rand() < 0.28,
        phase: rand() * Math.PI * 2,
      });
    };

    for (let x = arena.left - 34; x <= arena.right + 34; x += 62) {
      if (x > door.x - 42 && x < door.x + door.w + 42) continue;
      pushPeak(x + (rand() - 0.5) * 10, arena.top - 36, 36 + rand() * 14);
      pushPeak(x + 22, arena.top - 66, 42 + rand() * 12);
    }
    for (let x = arena.left - 34; x <= arena.right + 34; x += 62) {
      pushPeak(x + (rand() - 0.5) * 10, arena.bottom + 36, 36 + rand() * 14);
      pushPeak(x + 22, arena.bottom + 66, 42 + rand() * 12);
    }
    for (let y = arena.top; y <= arena.bottom; y += 62) {
      pushPeak(arena.left - 36, y + (rand() - 0.5) * 10, 36 + rand() * 14);
      pushPeak(arena.left - 66, y + 20, 42 + rand() * 12);
      pushPeak(arena.right + 36, y + (rand() - 0.5) * 10, 36 + rand() * 14);
      pushPeak(arena.right + 66, y + 20, 42 + rand() * 12);
    }

    // 따뜻한 불씨·화산재 파티클 24개
    const motes: VolcanoMote[] = [];
    const kinds: VolcanoMote['kind'][] = ['ember', 'spark', 'ash'];
    for (let i = 0; i < THEME_MAX_AMBIENT_MOTES; i++) {
      motes.push({
        x: arena.left + rand() * (arena.right - arena.left),
        y: arena.top + rand() * (arena.bottom - arena.top),
        vx: -6 + rand() * 16,
        vy: -16 - rand() * 14,
        r: 2.2 + rand() * 2.4,
        phase: rand() * Math.PI * 2,
        kind: kinds[i % kinds.length],
      });
    }

    this.decor = { path, bridgeStones, props, peaks, motes };
  }

  public drawWorld(ctx: CanvasRenderingContext2D, rc: ThemeRenderContext): void {
    if (!this.decor) return;
    const { arena, door, camX, camY, visibleW, visibleH, doorOpen, ink, time, isVisible } = rc;
    const arenaW = arena.right - arena.left;
    const arenaH = arena.bottom - arena.top;

    // 1. 외곽 따뜻한 화산 협곡 바위 바탕
    ctx.fillStyle = '#7C4338';
    ctx.fillRect(camX - 48, camY - 48, visibleW + 96, visibleH + 96);

    // 2. 바닥 (외부 PNG 패턴 우선, 미준비 시 256×256 테라코타 화산석 패턴 1회 fillRect)
    ctx.fillStyle = this.externalAssets?.groundTilePattern ?? this.floorPattern ?? '#DFAD91';
    ctx.fillRect(arena.left, arena.top, arenaW, arenaH);

    // 3. 따뜻한 호박빛 가장자리 비네트
    ctx.save();
    ctx.strokeStyle = 'rgba(138, 66, 46, 0.24)';
    ctx.lineWidth = 26;
    ctx.strokeRect(arena.left + 13, arena.top + 13, arenaW - 26, arenaH - 26);
    ctx.restore();

    // 4. 돌다리 오솔길 & 아래로 흐르는 호박빛 용암 개울(시각 전용)
    this.drawStoneBridgePath(ctx, this.decor, time, isVisible);

    // 5. 비충돌 화산 소품
    for (const prop of this.decor.props) {
      if (!isVisible(prop.x, prop.y, prop.r + 36)) continue;
      this.drawProp(ctx, prop, time, ink);
    }

    // 6. 외곽 둥근 화산석 절벽 봉우리 + 용암 틈새
    this.drawVolcanoBorder(ctx, arena, this.decor.peaks, time, ink, isVisible);

    // 7. 상단 화산 동굴 아치 입구
    if (isVisible(door.x + door.w / 2, door.y + door.h / 2, 180)) {
      this.drawVolcanoGate(ctx, door, doorOpen, time, ink);
    }
  }

  private drawStoneBridgePath(
    ctx: CanvasRenderingContext2D,
    decor: VolcanoRoomDecor,
    time: number,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    const p = decor.path;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(p.p0x, p.p0y);
      ctx.bezierCurveTo(p.c1x, p.c1y, p.c2x, p.c2y, p.p3x, p.p3y);
    };

    // 길 양옆 은은하게 빛나는 호박빛 용암 테두리(시각 전용)
    const glowAlpha = 0.42 + Math.sin(time * 2.4) * 0.1;
    ctx.strokeStyle = `rgba(255, 179, 71, ${glowAlpha})`;
    ctx.lineWidth = 86;
    trace();
    ctx.stroke();

    // 따뜻한 돌다리 외곽
    ctx.strokeStyle = '#8F6A5B';
    ctx.lineWidth = 72;
    trace();
    ctx.stroke();

    // 편평한 디딤돌 본체
    ctx.strokeStyle = '#C7AE9F';
    ctx.lineWidth = 60;
    trace();
    ctx.stroke();

    // 돌다리 판석 이음새 (뷰포트 컬링)
    for (const bs of decor.bridgeStones) {
      if (!isVisible(bs.x, bs.y, 36)) continue;
      ctx.save();
      ctx.translate(bs.x, bs.y);
      ctx.rotate(bs.angle);
      ctx.fillStyle = '#D9C4B6';
      ctx.strokeStyle = 'rgba(105, 68, 52, 0.38)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-14, -22, 28, 44, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawProp(
    ctx: CanvasRenderingContext2D,
    prop: VolcanoProp,
    time: number,
    ink: string,
  ) {
    ctx.save();
    ctx.translate(prop.x, prop.y);

    if (prop.kind === 'lavaPool') {
      // 부드럽게 빛나는 호박-황금 용암 웅덩이 (시각 전용 · 데미지 없음)
      const r = prop.r;
      const pulse = Math.sin(time * 2.2 + prop.phase) * 0.06;
      ctx.fillStyle = '#9E6856';
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 1.12, r * 0.74, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FF9F43';
      ctx.strokeStyle = '#B85D3B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.64, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 내부 밝은 황금 마그마 결
      ctx.fillStyle = '#FFD966';
      ctx.beginPath();
      ctx.ellipse(-r * 0.12, -r * 0.04, r * (0.62 + pulse), r * (0.34 + pulse), 0.15, 0, Math.PI * 2);
      ctx.fill();

      // 보글보글 작은 용암 방울 2개
      const b1 = (Math.sin(time * 3 + prop.phase) + 1) * 0.5;
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.arc(r * 0.22, r * 0.08, 4 + b1 * 4.5, 0, Math.PI * 2);
      ctx.arc(-r * 0.28, -r * 0.1, 3 + (1 - b1) * 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'redCrystal' || prop.kind === 'goldCrystal') {
      const isGold = prop.kind === 'goldCrystal';
      const twinkle = 0.75 + Math.sin(time * 3.2 + prop.phase) * 0.25;
      ctx.fillStyle = isGold
        ? `rgba(255, 224, 102, ${0.28 * twinkle})`
        : `rgba(255, 140, 105, ${0.26 * twinkle})`;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillStyle = isGold ? '#FFD447' : '#FF7B54';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(7, -2);
      ctx.lineTo(5, 8);
      ctx.lineTo(-5, 8);
      ctx.lineTo(-7, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isGold ? '#FFF8C5' : '#FFD6A5';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(3, -1);
      ctx.lineTo(-1, 0);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'miniCrater') {
      // 귀여운 작은 화산 분화구 연통
      ctx.fillStyle = '#8C584C';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFB347';
      ctx.beginPath();
      ctx.ellipse(0, 1, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.ellipse(0, 1, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'lantern') {
      // 따뜻한 돌 화로 랜턴
      const glow = 0.72 + Math.sin(time * 4 + prop.phase) * 0.24;
      ctx.fillStyle = `rgba(255, 214, 102, ${0.32 * glow})`;
      ctx.beginPath();
      ctx.arc(0, -3, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#9C7A6B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-8, -2, 16, 12, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.arc(0, -5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'cairn') {
      // 동글동글 쌓은 화산석 돌탑
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#A88272';
      ctx.beginPath();
      ctx.ellipse(0, 6, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#BF9886';
      ctx.beginPath();
      ctx.ellipse(0, -2, 8.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D4AF9D';
      ctx.beginPath();
      ctx.ellipse(0, -8, 5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#B88974';
      ctx.beginPath();
      ctx.ellipse(-6, -2, 7, 4.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(6, 4, 6, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawVolcanoBorder(
    ctx: CanvasRenderingContext2D,
    arena: ArenaBounds,
    peaks: VolcanoPeak[],
    time: number,
    ink: string,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(
      arena.left,
      arena.top,
      arena.right - arena.left,
      arena.bottom - arena.top,
    );

    for (const pk of peaks) {
      if (!isVisible(pk.x, pk.y, pk.r + 24)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(62, 26, 20, 0.32)';
      ctx.beginPath();
      ctx.arc(pk.x + 3, pk.y + 6, pk.r, 0, Math.PI * 2);
      ctx.fill();

      // 둥글고 귀여운 화산석 봉우리
      ctx.fillStyle = '#8F5346';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pk.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#AE6B5B';
      ctx.beginPath();
      ctx.arc(pk.x - pk.r * 0.2, pk.y - pk.r * 0.22, pk.r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // 은은한 호박빛 용암 틈새
      if (pk.hasLavaCrack) {
        const pulse = 0.65 + Math.sin(time * 2.5 + pk.phase) * 0.28;
        ctx.strokeStyle = `rgba(255, 196, 86, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pk.x - 8, pk.y + 4);
        ctx.lineTo(pk.x + 2, pk.y - 2);
        ctx.lineTo(pk.x + 10, pk.y + 8);
        ctx.stroke();
      }

      if (pk.hasCrystal) {
        ctx.fillStyle = '#FFD447';
        ctx.beginPath();
        ctx.arc(pk.x + pk.r * 0.25, pk.y - pk.r * 0.2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawVolcanoGate(
    ctx: CanvasRenderingContext2D,
    door: DoorBounds,
    doorOpen: boolean,
    time: number,
    ink: string,
  ) {
    const cx = door.x + door.w / 2;
    const cy = door.y + door.h / 2;
    ctx.save();

    if (doorOpen) {
      const pulse = 1 + Math.sin(time * 4) * 0.08;
      ctx.fillStyle = 'rgba(255, 212, 71, 0.34)';
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 78 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // 화산 동굴 아치 입구
    ctx.fillStyle = doorOpen ? '#FFB347' : '#64748B';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(door.x, door.y, door.w, door.h, [34, 34, 6, 6]);
    ctx.fill();
    ctx.stroke();

    // 양옆 빛나는 황금 수정 횃불 기둥
    for (const gx of [door.x - 10, door.x + door.w - 6]) {
      ctx.fillStyle = '#7C4D40';
      ctx.beginPath();
      ctx.roundRect(gx, door.y + 10, 16, door.h - 6, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.arc(gx + 8, door.y + 8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const label = doorOpen ? '🌋 다음 방' : '🔒 잠김';
    ctx.strokeText(label, cx, cy + 8);
    ctx.fillText(label, cx, cy + 8);
    ctx.restore();
  }

  public drawObstacle(
    ctx: CanvasRenderingContext2D,
    o: ThemeObstacleView,
    ink: string,
  ): void {
    if (this.externalAssets && tryDrawExternalObstaclePng(ctx, o, this.externalAssets)) {
      return;
    }

    ctx.save();
    ctx.fillStyle = 'rgba(72, 32, 24, 0.25)';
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
      // 1. 파괴 가능한 화산 탐험 보급 나무 상자
      ctx.fillStyle = '#C97B4B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 10);
      ctx.fill();
      ctx.stroke();

      // 어두운 철띠 2줄 + 황금 리벳
      ctx.fillStyle = '#6B524A';
      ctx.fillRect(o.x + 2, o.y + 8, o.w - 4, 6);
      ctx.fillRect(o.x + 2, o.y + o.h - 14, o.w - 4, 6);

      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + o.h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (o.hp < o.maxHp) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 12, o.y + 6);
        ctx.lineTo(o.x + o.w * 0.45, o.y + o.h * 0.55);
        ctx.lineTo(o.x + o.w * 0.65, o.y + o.h - 6);
        ctx.stroke();
      }
    } else if (o.kind === 'rock') {
      // 2. 둥글고 귀여운 화산석 + 황금빛 광맥
      ctx.fillStyle = '#7E5750';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, Math.min(22, o.w * 0.44));
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9D736A';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w * 0.44, o.y + o.h * 0.3, o.w * 0.32, o.h * 0.2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 따뜻한 호박빛 수정 맥
      ctx.strokeStyle = '#FFD447';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w * 0.3, o.y + o.h * 0.58);
      ctx.lineTo(o.x + o.w * 0.54, o.y + o.h * 0.48);
      ctx.lineTo(o.x + o.w * 0.72, o.y + o.h * 0.66);
      ctx.stroke();
    } else {
      // 3. 붉은·황금 화산 수정 석주 기둥
      ctx.fillStyle = '#8F5B4F';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x + 4, o.y + 12, o.w - 8, o.h - 12, 10);
      ctx.fill();
      ctx.stroke();

      // 꼭대기 빛나는 황금·코랄 수정 클러스터
      ctx.fillStyle = '#FF7B54';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y - 6);
      ctx.lineTo(o.x + o.w - 6, o.y + 16);
      ctx.lineTo(o.x + 6, o.y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w * 0.38, o.y + 2);
      ctx.lineTo(o.x + o.w * 0.54, o.y + 18);
      ctx.lineTo(o.x + o.w * 0.26, o.y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  public drawPortal(
    ctx: CanvasRenderingContext2D,
    portal: ThemePortalView,
    ink: string,
    time: number,
  ): void {
    const { x, y, r, active, pulse } = portal;
    ctx.save();
    ctx.translate(x, y);

    if (this.externalAssets?.portalLoaded && this.externalAssets.portalImg) {
      const sz = r * 2.4;
      ctx.drawImage(this.externalAssets.portalImg, -sz / 2, -sz / 2, sz, sz);
    } else {
      const glowR = r + 11 + Math.sin(pulse) * 4;
      ctx.fillStyle = active ? 'rgba(255, 179, 71, 0.34)' : 'rgba(148, 163, 184, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 불꽃·수정 회전 링
      ctx.save();
      ctx.rotate(time * 1.6);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        ctx.fillStyle = i % 2 === 0 ? '#FFD447' : '#FF7B54';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r + 10), Math.sin(a) * (r + 10));
        ctx.lineTo(Math.cos(a - 0.22) * (r - 2), Math.sin(a - 0.22) * (r - 2));
        ctx.lineTo(Math.cos(a + 0.22) * (r - 2), Math.sin(a + 0.22) * (r - 2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = active ? '#FFF3B0' : '#CBD5E1';
      ctx.strokeStyle = active ? '#FF8C42' : '#64748B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    const label = active ? '🔥 불꽃 포털' : '🔒 포털 대기';
    ctx.strokeText(label, 0, -r - 12);
    ctx.fillText(label, 0, -r - 12);
    ctx.restore();
  }

  public drawAmbience(
    ctx: CanvasRenderingContext2D,
    rc: ThemeRenderContext,
    dt: number,
    perfScale: number,
  ): void {
    if (!this.decor) return;
    const { arena, time, isVisible } = rc;
    const activeCount = Math.max(
      6,
      Math.min(THEME_MAX_AMBIENT_MOTES, Math.round(this.decor.motes.length * perfScale)),
    );

    for (let i = 0; i < activeCount; i++) {
      const m = this.decor.motes[i];
      m.x += (m.vx + Math.sin(time * 1.8 + m.phase) * 9) * dt;
      m.y += m.vy * dt;
      if (m.x > arena.right) m.x = arena.left;
      if (m.x < arena.left) m.x = arena.right;
      if (m.y < arena.top) m.y = arena.bottom;
      if (m.y > arena.bottom) m.y = arena.top;
      if (!isVisible(m.x, m.y, 24)) continue;

      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(time * 3 + m.phase) * 0.3;
      ctx.fillStyle =
        m.kind === 'ember' ? '#FFD447' : m.kind === 'spark' ? '#FF9F43' : 'rgba(255, 245, 235, 0.7)';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  public getStats() {
    return {
      propsTotal: this.decor?.props.length ?? 0,
      borderTotal: this.decor?.peaks.length ?? 0,
      ambientCap: THEME_MAX_AMBIENT_MOTES,
    };
  }
}
