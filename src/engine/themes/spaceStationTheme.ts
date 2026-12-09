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

type SpacePropKind =
  | 'planetWindow'
  | 'constellation'
  | 'starCrystal'
  | 'miniSpaceship'
  | 'cuteRobot'
  | 'energyPad'
  | 'starBadge';

interface SpaceProp {
  x: number;
  y: number;
  r: number;
  kind: SpacePropKind;
  variant: number;
  phase: number;
}

interface SpaceWindow {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
  hasPlanet: boolean;
  planetColor: string;
  phase: number;
}

interface GuideLight {
  x: number;
  y: number;
  phase: number;
}

interface SpaceMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  kind: 'star' | 'dust' | 'bubble';
}

interface SpaceRoomDecor {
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
  guideLights: GuideLight[];
  props: SpaceProp[];
  windows: SpaceWindow[];
  motes: SpaceMote[];
}

/** 256×256 파스텔 보라·남색 동화 우주 정거장 데크 패턴 (1회 오프스크린 캐시) */
function createSpaceFloorPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // 따뜻하고 포근한 파스텔 인디고·라벤더 데크 바탕 (탄환·빨간 예고선과 높은 대비 확보)
  octx.fillStyle = '#3B3672';
  octx.fillRect(0, 0, size, size);

  // 2×2 둥근 정거장 데크 패널
  const tile = 128;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const tx = c * tile;
      const ty = r * tile;
      octx.fillStyle = (r + c) % 2 === 0 ? '#433E80' : '#3F3A79';
      octx.beginPath();
      octx.roundRect(tx + 5, ty + 5, tile - 10, tile - 10, 16);
      octx.fill();

      octx.strokeStyle = 'rgba(165, 180, 252, 0.16)';
      octx.lineWidth = 2;
      octx.stroke();

      // 4모서리 작은 둥근 리벳
      octx.fillStyle = 'rgba(196, 181, 253, 0.25)';
      for (const [rx, ry] of [
        [16, 16],
        [tile - 16, 16],
        [16, tile - 16],
        [tile - 16, tile - 16],
      ]) {
        octx.beginPath();
        octx.arc(tx + rx, ty + ry, 2.5, 0, Math.PI * 2);
        octx.fill();
      }
    }
  }

  // 은은한 크림 별 점 8개
  const stars = [
    [64, 64],
    [192, 64],
    [64, 192],
    [192, 192],
    [128, 32],
    [224, 128],
  ];
  octx.fillStyle = 'rgba(255, 243, 176, 0.24)';
  for (const [sx, sy] of stars) {
    octx.beginPath();
    octx.arc(sx, sy, 2.4, 0, Math.PI * 2);
    octx.fill();
  }

  return ctx.createPattern(off, 'repeat');
}

/**
 * 우주 정거장(space_station) 테마 렌더러
 * 디자인 콘셉트: 차가운 사이버펑크가 아닌 따뜻하고 사랑스러운 파스텔 별빛 우주 여행
 * (배경 발광은 은은한 저알파로 유지해 전투 위험 장판/탄환 가독성과 절대 혼동되지 않게 설계)
 */
export class SpaceStationThemeRenderer implements AdventureThemeRenderer {
  public readonly themeId = 'space_station' as const;
  private floorPattern: CanvasPattern | null = null;
  private decor: SpaceRoomDecor | null = null;
  private externalAssets: ThemeExternalAssets | null = null;

  public init(ctx: CanvasRenderingContext2D): void {
    this.floorPattern = createSpaceFloorPattern(ctx);
    this.externalAssets = acquireThemeExternalAssets('space_station', ctx);
  }

  public buildRoom(
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    roomIndex: number,
    worldW: number,
    worldH: number,
  ): void {
    const rand = createSeededRandom(roomIndex * 9973 + 9091);
    const centerX = worldW / 2;
    const sway = roomIndex % 2 === 0 ? 1 : -1;

    // 별빛 가이드 데크 통로
    const path = {
      p0x: centerX,
      p0y: arena.bottom + 8,
      c1x: centerX + sway * (220 + rand() * 110),
      c1y: arena.top + (arena.bottom - arena.top) * 0.68,
      c2x: centerX - sway * (220 + rand() * 110),
      c2y: arena.top + (arena.bottom - arena.top) * 0.32,
      p3x: door.x + door.w / 2,
      p3y: arena.top - 4,
    };

    const guideLights: GuideLight[] = [];
    for (let i = 1; i <= 34; i++) {
      const t = i / 35;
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
      guideLights.push({ x: p.x, y: p.y, phase: i * 0.45 });
    }

    const props: SpaceProp[] = [];
    const spawnX = centerX;
    const spawnY = worldH - 220;
    const doorCX = door.x + door.w / 2;
    const doorCY = arena.top + 36;

    const tryPlace = (kind: SpacePropKind, r: number, maxTries = 22) => {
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

    // 파스텔 행성 바닥 창 4개, 별자리 8개, 소형 우주선 5개, 귀여운 로봇 6개, 별빛 수정 10개, 에너지 패드 8개, 별 배지 20개
    for (let i = 0; i < 4; i++) tryPlace('planetWindow', 50);
    for (let i = 0; i < 8; i++) tryPlace('constellation', 32);
    for (let i = 0; i < 5; i++) tryPlace('miniSpaceship', 26);
    for (let i = 0; i < 6; i++) tryPlace('cuteRobot', 24);
    for (let i = 0; i < 10; i++) tryPlace('starCrystal', 20);
    for (let i = 0; i < 8; i++) tryPlace('energyPad', 24);
    for (let i = 0; i < 20; i++) tryPlace('starBadge', 16);

    // 외곽 우주 정거장 선체 벽면 & 우주 전망 창문
    const windows: SpaceWindow[] = [];
    const pCols = ['#FFB3C6', '#72DCFF', '#FFE066', '#A7F3D0'];
    for (let x = arena.left + 20; x <= arena.right - 100; x += 130) {
      if (x + 96 > door.x - 16 && x < door.x + door.w + 16) continue;
      windows.push({
        x,
        y: arena.top - 56,
        w: 92,
        h: 44,
        horizontal: true,
        hasPlanet: rand() < 0.55,
        planetColor: pCols[Math.floor(rand() * pCols.length)],
        phase: rand() * Math.PI * 2,
      });
    }
    for (let x = arena.left + 20; x <= arena.right - 100; x += 130) {
      windows.push({
        x,
        y: arena.bottom + 12,
        w: 92,
        h: 44,
        horizontal: true,
        hasPlanet: rand() < 0.5,
        planetColor: pCols[Math.floor(rand() * pCols.length)],
        phase: rand() * Math.PI * 2,
      });
    }
    for (let y = arena.top + 30; y <= arena.bottom - 100; y += 140) {
      windows.push({
        x: arena.left - 56,
        y,
        w: 44,
        h: 92,
        horizontal: false,
        hasPlanet: rand() < 0.5,
        planetColor: pCols[Math.floor(rand() * pCols.length)],
        phase: rand() * Math.PI * 2,
      });
      windows.push({
        x: arena.right + 12,
        y,
        w: 44,
        h: 92,
        horizontal: false,
        hasPlanet: rand() < 0.5,
        planetColor: pCols[Math.floor(rand() * pCols.length)],
        phase: rand() * Math.PI * 2,
      });
    }

    // 천천히 움직이는 파스텔 별빛 우주 파티클 24개
    const motes: SpaceMote[] = [];
    const mCols = ['#FFF3B0', '#A5F3FC', '#FBCFE8', '#DDD6FE'];
    const kinds: SpaceMote['kind'][] = ['star', 'dust', 'bubble'];
    for (let i = 0; i < THEME_MAX_AMBIENT_MOTES; i++) {
      motes.push({
        x: arena.left + rand() * (arena.right - arena.left),
        y: arena.top + rand() * (arena.bottom - arena.top),
        vx: -8 + rand() * 16,
        vy: -8 + rand() * 16,
        r: 2.2 + rand() * 2.4,
        color: mCols[i % mCols.length],
        phase: rand() * Math.PI * 2,
        kind: kinds[i % kinds.length],
      });
    }

    this.decor = { path, guideLights, props, windows, motes };
  }

  public drawWorld(ctx: CanvasRenderingContext2D, rc: ThemeRenderContext): void {
    if (!this.decor) return;
    const { arena, door, camX, camY, visibleW, visibleH, doorOpen, ink, time, isVisible } = rc;
    const arenaW = arena.right - arena.left;
    const arenaH = arena.bottom - arena.top;

    // 1. 외곽 깊은 파스텔 남색 우주 정거장 선체 바탕
    ctx.fillStyle = '#252154';
    ctx.fillRect(camX - 48, camY - 48, visibleW + 96, visibleH + 96);

    // 2. 바닥 (외부 PNG 패턴 우선, 미준비 시 256×256 파스텔 우주 정거장 데크 패턴 1회 fillRect)
    ctx.fillStyle = this.externalAssets?.groundTilePattern ?? this.floorPattern ?? '#3B3672';
    ctx.fillRect(arena.left, arena.top, arenaW, arenaH);

    // 3. 부드러운 라벤더 테두리 음영
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.16)';
    ctx.lineWidth = 24;
    ctx.strokeRect(arena.left + 12, arena.top + 12, arenaW - 24, arenaH - 24);
    ctx.restore();

    // 4. 별빛 가이드 통로
    this.drawStarlightPath(ctx, this.decor, time, isVisible);

    // 5. 비충돌 우주 정거장 소품
    for (const prop of this.decor.props) {
      if (!isVisible(prop.x, prop.y, prop.r + 36)) continue;
      this.drawProp(ctx, prop, time, ink);
    }

    // 6. 우주 정거장 외곽 벽면 & 파스텔 우주 창문
    this.drawStationBorder(ctx, arena, this.decor.windows, time, ink, isVisible);

    // 7. 상단 우주선 에어록 게이트
    if (isVisible(door.x + door.w / 2, door.y + door.h / 2, 180)) {
      this.drawSpaceGate(ctx, door, doorOpen, time, ink);
    }
  }

  private drawStarlightPath(
    ctx: CanvasRenderingContext2D,
    decor: SpaceRoomDecor,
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

    ctx.strokeStyle = 'rgba(167, 139, 250, 0.28)';
    ctx.lineWidth = 76;
    trace();
    ctx.stroke();

    ctx.strokeStyle = '#524B96';
    ctx.lineWidth = 60;
    trace();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = 28;
    trace();
    ctx.stroke();

    // 은은한 별빛 유도등 (뷰포트 컬링)
    for (const gl of decor.guideLights) {
      if (!isVisible(gl.x, gl.y, 24)) continue;
      const pulse = 0.4 + Math.sin(time * 2.5 - gl.phase) * 0.35;
      ctx.fillStyle = `rgba(255, 243, 176, ${pulse})`;
      ctx.beginPath();
      ctx.arc(gl.x, gl.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawProp(
    ctx: CanvasRenderingContext2D,
    prop: SpaceProp,
    time: number,
    ink: string,
  ) {
    ctx.save();
    ctx.translate(prop.x, prop.y);

    if (prop.kind === 'planetWindow') {
      // 바닥 둥근 유리창 너머로 보이는 파스텔 토성·달
      const r = prop.r;
      ctx.fillStyle = '#241F4F';
      ctx.strokeStyle = '#9E97E6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 창문 안 작은 별 3개
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.arc(-16, -14, 2.2, 0, Math.PI * 2);
      ctx.arc(18, -10, 1.8, 0, Math.PI * 2);
      ctx.arc(12, 18, 2, 0, Math.PI * 2);
      ctx.fill();

      // 파스텔 행성 + 토성 고리
      const pCols = ['#FFB3C6', '#72DCFF', '#FFE066', '#A7F3D0'];
      ctx.fillStyle = pCols[prop.variant % pCols.length];
      ctx.beginPath();
      ctx.arc(0, 2, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 243, 176, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 7.5, -0.32, 0, Math.PI * 2);
      ctx.stroke();

      // 유리 반사광
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.ellipse(-10, -14, 14, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'constellation') {
      // 바닥에 은은히 그려진 별자리 선
      const pts = [
        [-18, -8],
        [-4, -14],
        [10, -4],
        [18, 10],
        [-2, 12],
      ];
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      const twinkle = 0.65 + Math.sin(time * 2.8 + prop.phase) * 0.3;
      ctx.fillStyle = `rgba(255, 243, 176, ${twinkle})`;
      for (const [x, y] of pts) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.kind === 'miniSpaceship') {
      // 귀여운 소형 로켓/UFO 모형 장식
      const hover = Math.sin(time * 2.5 + prop.phase) * 2.5;
      ctx.fillStyle = 'rgba(20, 16, 48, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, hover);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      // UFO 몸체
      ctx.fillStyle = '#A5F3FC';
      ctx.beginPath();
      ctx.ellipse(0, -4, 10, 8, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = prop.variant % 2 === 0 ? '#FFB3C6' : '#FFE066';
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 작은 창문 점 3개
      ctx.fillStyle = '#FFFDF7';
      for (const ox of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.arc(ox, 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.kind === 'cuteRobot') {
      // 웃는 얼굴 귀여운 우주 안내 로봇
      ctx.fillStyle = 'rgba(20, 16, 48, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      // 더듬이
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, -17, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 머리+몸통
      ctx.fillStyle = '#E0E7FF';
      ctx.beginPath();
      ctx.roundRect(-11, -10, 22, 18, 6);
      ctx.fill();
      ctx.stroke();
      // 스크린 얼굴
      ctx.fillStyle = '#312E81';
      ctx.beginPath();
      ctx.roundRect(-8, -7, 16, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#72DCFF';
      ctx.beginPath();
      ctx.arc(-3.5, -2.5, 1.8, 0, Math.PI * 2);
      ctx.arc(3.5, -2.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'starCrystal') {
      const twinkle = 0.68 + Math.sin(time * 3 + prop.phase) * 0.25;
      ctx.fillStyle = `rgba(186, 230, 253, ${0.2 * twinkle})`;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = prop.variant % 2 === 0 ? '#A5F3FC' : '#DDD6FE';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(6.5, -2);
      ctx.lineTo(4.5, 8);
      ctx.lineTo(-4.5, 8);
      ctx.lineTo(-6.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'energyPad') {
      // 은은한 바닥 에너지 패널 (위험 장판과 구분되도록 연한 민트/라벤더 저알파)
      ctx.fillStyle = 'rgba(99, 102, 241, 0.24)';
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-15, -15, 30, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 243, 176, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 243, 176, 0.65)';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawStationBorder(
    ctx: CanvasRenderingContext2D,
    arena: ArenaBounds,
    windows: SpaceWindow[],
    time: number,
    ink: string,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    ctx.save();
    // 둥근 우주선 벽 프레임 테두리
    ctx.strokeStyle = '#9E97E6';
    ctx.lineWidth = 7;
    ctx.strokeRect(
      arena.left,
      arena.top,
      arena.right - arena.left,
      arena.bottom - arena.top,
    );
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(
      arena.left,
      arena.top,
      arena.right - arena.left,
      arena.bottom - arena.top,
    );

    // 외곽 우주 전망 창문 (뷰포트 컬링)
    for (const win of windows) {
      if (!isVisible(win.x + win.w / 2, win.y + win.h / 2, 90)) continue;
      ctx.save();
      // 창틀
      ctx.fillStyle = '#635CB0';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(win.x - 4, win.y - 4, win.w + 8, win.h + 8, 16);
      ctx.fill();
      ctx.stroke();

      // 창문 안 깊은 별하늘
      ctx.fillStyle = '#1B1740';
      ctx.beginPath();
      ctx.roundRect(win.x, win.y, win.w, win.h, 12);
      ctx.fill();

      // 반짝이는 작은 별 2개
      const tw = 0.6 + Math.sin(time * 2.5 + win.phase) * 0.35;
      ctx.fillStyle = `rgba(255, 243, 176, ${tw})`;
      ctx.beginPath();
      ctx.arc(win.x + win.w * 0.25, win.y + win.h * 0.35, 2.2, 0, Math.PI * 2);
      ctx.arc(win.x + win.w * 0.78, win.y + win.h * 0.65, 2, 0, Math.PI * 2);
      ctx.fill();

      if (win.hasPlanet) {
        ctx.fillStyle = win.planetColor;
        ctx.beginPath();
        ctx.arc(win.x + win.w * 0.55, win.y + win.h * 0.5, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawSpaceGate(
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
      ctx.fillStyle = 'rgba(165, 243, 252, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 76 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // 우주선 에어록 게이트
    ctx.fillStyle = doorOpen ? '#72DCFF' : '#64748B';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(door.x, door.y, door.w, door.h, [28, 28, 8, 8]);
    ctx.fill();
    ctx.stroke();

    // 좌우 라벤더 에어록 기둥 + 별빛 표시등
    for (const gx of [door.x - 10, door.x + door.w - 6]) {
      ctx.fillStyle = '#8B83D6';
      ctx.beginPath();
      ctx.roundRect(gx, door.y + 8, 16, door.h - 4, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = doorOpen ? '#FFE066' : '#CBD5E1';
      ctx.beginPath();
      ctx.arc(gx + 8, door.y + 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const label = doorOpen ? '🚀 다음 방' : '🔒 잠김';
    ctx.strokeText(label, cx, cy + 8);
    ctx.fillText(label, cx, cy + 8);
    ctx.restore();
  }

  public drawObstacle(
    ctx: CanvasRenderingContext2D,
    o: ThemeObstacleView,
    ink: string,
    time: number,
  ): void {
    if (this.externalAssets && tryDrawExternalObstaclePng(ctx, o, this.externalAssets)) {
      return;
    }

    ctx.save();
    ctx.fillStyle = 'rgba(16, 12, 42, 0.34)';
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
      // 1. 파괴 가능한 파스텔 우주 화물 캡슐 상자
      ctx.fillStyle = '#A78BFA';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E0E7FF';
      ctx.beginPath();
      ctx.roundRect(o.x + 6, o.y + 6, o.w - 12, o.h * 0.3, 6);
      ctx.fill();

      // 별 스티커
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + o.h * 0.62, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (o.hp < o.maxHp) {
        ctx.strokeStyle = '#FFF3B0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 10, o.y + 8);
        ctx.lineTo(o.x + o.w * 0.52, o.y + o.h * 0.5);
        ctx.lineTo(o.x + o.w * 0.36, o.y + o.h - 8);
        ctx.stroke();
      }
    } else if (o.kind === 'rock') {
      // 2. 크레이터가 귀여운 파스텔 달 운석 바위
      ctx.fillStyle = '#8B87B8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, Math.min(24, o.w * 0.45));
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#A9A5D6';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w * 0.42, o.y + o.h * 0.3, o.w * 0.32, o.h * 0.2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 귀여운 달 크레이터 2개
      ctx.fillStyle = '#6D6999';
      ctx.beginPath();
      ctx.arc(o.x + o.w * 0.34, o.y + o.h * 0.56, 6, 0, Math.PI * 2);
      ctx.arc(o.x + o.w * 0.68, o.y + o.h * 0.44, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 3. 파스텔 별빛 에너지 장치 기둥
      const pulse = 0.72 + Math.sin(time * 3 + o.x * 0.01) * 0.22;
      ctx.fillStyle = '#736CC4';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x + 3, o.y + 10, o.w - 6, o.h - 10, 10);
      ctx.fill();
      ctx.stroke();

      // 상단 유리 돔 에너지 코어
      ctx.fillStyle = `rgba(165, 243, 252, ${pulse})`;
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + 12, o.w * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + 12, o.w * 0.16, 0, Math.PI * 2);
      ctx.fill();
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
      const glowR = r + 12 + Math.sin(pulse) * 4;
      ctx.fillStyle = active ? 'rgba(167, 139, 250, 0.32)' : 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 은하수 별빛 웜홀
      ctx.fillStyle = active ? '#312E81' : '#64748B';
      ctx.strokeStyle = active ? '#A5F3FC' : '#94A3B8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 회전 별 궤도 링
      ctx.save();
      ctx.rotate(time * 2);
      ctx.strokeStyle = '#FFF3B0';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? '#FFE066' : '#FBCFE8';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.fillStyle = ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    const label = active ? '✨ 별빛 포털' : '🔒 포털 대기';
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
      m.x += (m.vx + Math.sin(time * 1.1 + m.phase) * 5) * dt;
      m.y += (m.vy + Math.cos(time * 0.9 + m.phase) * 5) * dt;
      if (m.x > arena.right) m.x = arena.left;
      if (m.x < arena.left) m.x = arena.right;
      if (m.y > arena.bottom) m.y = arena.top;
      if (m.y < arena.top) m.y = arena.bottom;
      if (!isVisible(m.x, m.y, 24)) continue;

      ctx.save();
      ctx.globalAlpha = 0.48 + Math.sin(time * 2.4 + m.phase) * 0.3;
      ctx.fillStyle = m.color;
      if (m.kind === 'star') {
        const s = m.r * 1.3;
        ctx.translate(m.x, m.y);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.3, -s * 0.3);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.3, s * 0.3);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.3, s * 0.3);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.3, -s * 0.3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public getStats() {
    return {
      propsTotal: this.decor?.props.length ?? 0,
      borderTotal: this.decor?.windows.length ?? 0,
      ambientCap: THEME_MAX_AMBIENT_MOTES,
    };
  }
}
