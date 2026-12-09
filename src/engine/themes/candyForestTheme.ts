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

type CandyPropKind =
  | 'lollipop'
  | 'candyFlower'
  | 'creamHill'
  | 'jelly'
  | 'gingerbreadHouse'
  | 'sugarCrystal'
  | 'macaron';

interface CandyProp {
  x: number;
  y: number;
  r: number;
  kind: CandyPropKind;
  variant: number;
  phase: number;
}

interface MarshmallowTree {
  x: number;
  y: number;
  r: number;
  color: string;
  hiColor: string;
  sprinkleColor: string;
}

interface CandyWaferTile {
  x: number;
  y: number;
  angle: number;
}

interface CandyMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  kind: 'sugar' | 'sprinkle' | 'puff';
}

interface CandyRoomDecor {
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
  wafers: CandyWaferTile[];
  props: CandyProp[];
  trees: MarshmallowTree[];
  motes: CandyMote[];
}

/** 256×256 부드러운 딸기 크림·바닐라 프로스팅 바닥 패턴 (전투 탄환 대비를 위한 저채도 파스텔) */
function createCandyFloorPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const rand = createSeededRandom(55109);

  // 부드러운 밀크·로즈 크림 바탕 (빨강 위험 장판 및 분홍 탄환과 충돌하지 않는 차분한 크림 톤)
  octx.fillStyle = '#FCEAEF';
  octx.fillRect(0, 0, size, size);

  // 부드러운 크림 스월 패치 (래핑 처리)
  const patches = [
    { x: 52, y: 58, rx: 56, ry: 34, color: 'rgba(255, 250, 240, 0.72)' },
    { x: 186, y: 80, rx: 52, ry: 34, color: 'rgba(246, 214, 226, 0.45)' },
    { x: 118, y: 182, rx: 62, ry: 38, color: 'rgba(220, 249, 240, 0.42)' },
    { x: 224, y: 214, rx: 48, ry: 30, color: 'rgba(255, 247, 232, 0.65)' },
  ];

  for (const p of patches) {
    octx.fillStyle = p.color;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = p.x + ox;
        const py = p.y + oy;
        if (px + p.rx < 0 || px - p.rx > size || py + p.ry < 0 || py - p.ry > size) continue;
        octx.beginPath();
        octx.ellipse(px, py, p.rx, p.ry, 0.18, 0, Math.PI * 2);
        octx.fill();
      }
    }
  }

  // 아주 은은한 파스텔 스프링클 점 (16개)
  const spColors = [
    'rgba(167, 243, 208, 0.7)',
    'rgba(253, 230, 138, 0.75)',
    'rgba(249, 168, 212, 0.55)',
    'rgba(196, 181, 253, 0.55)',
  ];
  for (let i = 0; i < 16; i++) {
    const sx = 14 + rand() * (size - 28);
    const sy = 14 + rand() * (size - 28);
    const ang = rand() * Math.PI;
    octx.save();
    octx.translate(sx, sy);
    octx.rotate(ang);
    octx.fillStyle = spColors[i % spColors.length];
    octx.beginPath();
    octx.roundRect(-4.5, -1.6, 9, 3.2, 1.5);
    octx.fill();
    octx.restore();
  }

  return ctx.createPattern(off, 'repeat');
}

/**
 * 과자 숲(candy_forest) 테마 렌더러
 * 디자인 콘셉트: 분홍·크림·민트·초콜릿이 조화로운 동화 속 달콤한 과자 숲
 */
export class CandyForestThemeRenderer implements AdventureThemeRenderer {
  public readonly themeId = 'candy_forest' as const;
  private floorPattern: CanvasPattern | null = null;
  private decor: CandyRoomDecor | null = null;
  private externalAssets: ThemeExternalAssets | null = null;

  public init(ctx: CanvasRenderingContext2D): void {
    this.floorPattern = createCandyFloorPattern(ctx);
    this.externalAssets = acquireThemeExternalAssets('candy_forest', ctx);
  }

  public buildRoom(
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    roomIndex: number,
    worldW: number,
    worldH: number,
  ): void {
    const rand = createSeededRandom(roomIndex * 8111 + 2048);
    const centerX = worldW / 2;
    const sway = roomIndex % 2 === 0 ? 1 : -1;

    // 바삭한 쿠키 & 웨이퍼 오솔길
    const path = {
      p0x: centerX,
      p0y: arena.bottom + 8,
      c1x: centerX + sway * (210 + rand() * 120),
      c1y: arena.top + (arena.bottom - arena.top) * 0.67,
      c2x: centerX - sway * (220 + rand() * 110),
      c2y: arena.top + (arena.bottom - arena.top) * 0.33,
      p3x: door.x + door.w / 2,
      p3y: arena.top - 4,
    };

    const wafers: CandyWaferTile[] = [];
    for (let i = 1; i <= 40; i++) {
      const t = i / 41;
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
      wafers.push({ x: p.x, y: p.y, angle: Math.atan2(pn.y - p.y, pn.x - p.x) });
    }

    const props: CandyProp[] = [];
    const spawnX = centerX;
    const spawnY = worldH - 220;
    const doorCX = door.x + door.w / 2;
    const doorCY = arena.top + 36;

    const tryPlace = (kind: CandyPropKind, r: number, maxTries = 20) => {
      for (let t = 0; t < maxTries; t++) {
        const margin = r + 36;
        const x = arena.left + margin + rand() * (arena.right - arena.left - margin * 2);
        const y = arena.top + margin + rand() * (arena.bottom - arena.top - margin * 2);
        if (!isClearForProp(x, y, r, spawnX, spawnY, doorCX, doorCY, obstacles)) continue;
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

    // 진저브레드 과자집 3채, 딸기 크림 언덕 5개, 롤리팝 10개, 설탕 수정 8개, 젤리 12개, 사탕 꽃 22개, 마카롱 12개
    for (let i = 0; i < 3; i++) tryPlace('gingerbreadHouse', 44);
    for (let i = 0; i < 5; i++) tryPlace('creamHill', 40);
    for (let i = 0; i < 10; i++) tryPlace('lollipop', 22);
    for (let i = 0; i < 8; i++) tryPlace('sugarCrystal', 20);
    for (let i = 0; i < 12; i++) tryPlace('jelly', 20);
    for (let i = 0; i < 12; i++) tryPlace('macaron', 18);
    for (let i = 0; i < 22; i++) tryPlace('candyFlower', 18);

    // 외곽 푹신푹신 마시멜로 & 솜사탕 나무 캐노피
    const trees: MarshmallowTree[] = [];
    const palette = [
      { c: '#F9A8D4', hi: '#FCE7F3', sp: '#A7F3D0' },
      { c: '#A7F3D0', hi: '#ECFDF5', sp: '#F9A8D4' },
      { c: '#FFF5E1', hi: '#FFFFFF', sp: '#FDE047' },
      { c: '#D8B4FE', hi: '#F3E8FF', sp: '#FFE066' },
    ];
    const pushTree = (x: number, y: number, r: number) => {
      const p = palette[Math.floor(rand() * palette.length)];
      trees.push({ x, y, r, color: p.c, hiColor: p.hi, sprinkleColor: p.sp });
    };

    for (let x = arena.left - 30; x <= arena.right + 30; x += 62) {
      if (x > door.x - 42 && x < door.x + door.w + 42) continue;
      pushTree(x + (rand() - 0.5) * 10, arena.top - 36, 36 + rand() * 12);
      pushTree(x + 22, arena.top - 66, 40 + rand() * 10);
    }
    for (let x = arena.left - 30; x <= arena.right + 30; x += 62) {
      pushTree(x + (rand() - 0.5) * 10, arena.bottom + 36, 36 + rand() * 12);
      pushTree(x + 22, arena.bottom + 66, 40 + rand() * 10);
    }
    for (let y = arena.top; y <= arena.bottom; y += 62) {
      pushTree(arena.left - 36, y + (rand() - 0.5) * 10, 36 + rand() * 12);
      pushTree(arena.left - 66, y + 20, 40 + rand() * 10);
      pushTree(arena.right + 36, y + (rand() - 0.5) * 10, 36 + rand() * 12);
      pushTree(arena.right + 66, y + 20, 40 + rand() * 10);
    }

    // 설탕 가루·스프링클·솜사탕 파티클 24개
    const motes: CandyMote[] = [];
    const mCols = ['#FFFFFF', '#A7F3D0', '#FDE68A', '#F9A8D4'];
    const kinds: CandyMote['kind'][] = ['sugar', 'sprinkle', 'puff'];
    for (let i = 0; i < THEME_MAX_AMBIENT_MOTES; i++) {
      motes.push({
        x: arena.left + rand() * (arena.right - arena.left),
        y: arena.top + rand() * (arena.bottom - arena.top),
        vx: 7 + rand() * 14,
        vy: -5 + rand() * 13,
        r: 2.5 + rand() * 2.5,
        color: mCols[i % mCols.length],
        phase: rand() * Math.PI * 2,
        kind: kinds[i % kinds.length],
      });
    }

    this.decor = { path, wafers, props, trees, motes };
  }

  public drawWorld(ctx: CanvasRenderingContext2D, rc: ThemeRenderContext): void {
    if (!this.decor) return;
    const { arena, door, camX, camY, visibleW, visibleH, doorOpen, ink, time, isVisible } = rc;
    const arenaW = arena.right - arena.left;
    const arenaH = arena.bottom - arena.top;

    // 1. 외곽 라벤더·딸기 시럽 숲 바탕
    ctx.fillStyle = '#B87FD6';
    ctx.fillRect(camX - 48, camY - 48, visibleW + 96, visibleH + 96);

    // 2. 바닥 (외부 PNG 패턴 우선, 미준비 시 256×256 크림 프로스팅 패턴 1회 fillRect)
    ctx.fillStyle = this.externalAssets?.groundTilePattern ?? this.floorPattern ?? '#FCEAEF';
    ctx.fillRect(arena.left, arena.top, arenaW, arenaH);

    // 3. 부드러운 크림 가장자리 테두리
    ctx.save();
    ctx.strokeStyle = 'rgba(219, 134, 175, 0.22)';
    ctx.lineWidth = 26;
    ctx.strokeRect(arena.left + 13, arena.top + 13, arenaW - 26, arenaH - 26);
    ctx.restore();

    // 4. 쿠키 & 웨이퍼 오솔길
    this.drawWaferPath(ctx, this.decor, isVisible);

    // 5. 비충돌 과자 숲 소품
    for (const prop of this.decor.props) {
      if (!isVisible(prop.x, prop.y, prop.r + 36)) continue;
      this.drawProp(ctx, prop, time, ink);
    }

    // 6. 과자 울타리 + 마시멜로 나무 숲
    this.drawCandyBorder(ctx, arena, door, this.decor.trees, ink, isVisible);

    // 7. 상단 캔디 아치 게이트
    if (isVisible(door.x + door.w / 2, door.y + door.h / 2, 180)) {
      this.drawCandyGate(ctx, door, doorOpen, time, ink);
    }
  }

  private drawWaferPath(
    ctx: CanvasRenderingContext2D,
    decor: CandyRoomDecor,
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

    // 바닐라 아이싱 외곽 테두리
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 82;
    trace();
    ctx.stroke();

    // 구운 쿠키 테두리
    ctx.strokeStyle = '#D49A62';
    ctx.lineWidth = 70;
    trace();
    ctx.stroke();

    // 따뜻한 웨이퍼 본체
    ctx.strokeStyle = '#F2CA94';
    ctx.lineWidth = 58;
    trace();
    ctx.stroke();

    // 웨이퍼 격자 쿠키 무늬 (뷰포트 컬링)
    for (const w of decor.wafers) {
      if (!isVisible(w.x, w.y, 36)) continue;
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.angle);
      ctx.strokeStyle = 'rgba(180, 118, 62, 0.35)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12, -20);
      ctx.lineTo(12, 20);
      ctx.moveTo(-12, 20);
      ctx.lineTo(12, -20);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawProp(
    ctx: CanvasRenderingContext2D,
    prop: CandyProp,
    time: number,
    ink: string,
  ) {
    ctx.save();
    ctx.translate(prop.x, prop.y);

    if (prop.kind === 'gingerbreadHouse') {
      // 아기자기한 미니 진저브레드 과자집 (비충돌 디오라마 소품)
      ctx.fillStyle = 'rgba(130, 72, 100, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      // 쿠키 벽체
      ctx.fillStyle = '#D6945A';
      ctx.beginPath();
      ctx.roundRect(-22, -6, 44, 24, 6);
      ctx.fill();
      ctx.stroke();

      // 딸기 크림 지붕
      ctx.fillStyle = '#FF99B8';
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(-27, -4);
      ctx.lineTo(27, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 흰 아이싱 눈물 장식
      ctx.fillStyle = '#FFFDF7';
      for (const ox of [-16, -5, 6, 17]) {
        ctx.beginPath();
        ctx.arc(ox, -4, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // 초콜릿 아치 문 & 민트 창문
      ctx.fillStyle = '#6F4229';
      ctx.beginPath();
      ctx.roundRect(-6, 4, 12, 14, [6, 6, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#A7F3D0';
      ctx.beginPath();
      ctx.arc(-14, 4, 4, 0, Math.PI * 2);
      ctx.arc(14, 4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'creamHill') {
      // 딸기 크림 언덕 + 작은 딸기 꼭지
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = '#F3C6D6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFD1E3';
      ctx.beginPath();
      ctx.ellipse(0, -2, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // 꼭대기 귀여운 미니 딸기
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -8, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(0, -14, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'lollipop') {
      // 빙글빙글 롤리팝 사탕
      ctx.fillStyle = 'rgba(130, 72, 100, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 13, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.roundRect(-2.2, -2, 4.4, 15, 2);
      ctx.fill();
      ctx.stroke();

      const swCol = prop.variant % 2 === 0 ? '#FF8FAB' : '#6EE7B7';
      ctx.fillStyle = swCol;
      ctx.beginPath();
      ctx.arc(0, -9, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 소용돌이 흰 선
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -9, 6, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -9, 2.5, Math.PI * 0.5, Math.PI * 2);
      ctx.stroke();
    } else if (prop.kind === 'jelly') {
      // 말랑말랑 반짝 젤리 (살짝 숨쉬듯 출렁)
      const wobble = Math.sin(time * 3.2 + prop.phase) * 0.08;
      ctx.scale(1 + wobble, 1 - wobble);
      const jColors = ['#6EE7B7', '#FDE047', '#F9A8D4', '#93C5FD'];
      ctx.fillStyle = jColors[prop.variant % jColors.length];
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11, 7);
      ctx.quadraticCurveTo(-11, -10, 0, -10);
      ctx.quadraticCurveTo(11, -10, 11, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(-4, -4, 3.2, 1.8, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'sugarCrystal') {
      const twinkle = 0.72 + Math.sin(time * 3.1 + prop.phase) * 0.28;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * twinkle})`;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = prop.variant % 2 === 0 ? '#A5F3FC' : '#FBCFE8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(7, -1);
      ctx.lineTo(4, 8);
      ctx.lineTo(-4, 8);
      ctx.lineTo(-7, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'macaron') {
      const mCols = ['#A7F3D0', '#FDE68A', '#C4B5FD', '#FBCFE8'];
      ctx.fillStyle = mCols[prop.variant % mCols.length];
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 3, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(-10, -1, 20, 3.5);
      ctx.fillStyle = mCols[prop.variant % mCols.length];
      ctx.beginPath();
      ctx.ellipse(0, -3, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // 사탕 꽃
      const pCol = prop.variant % 2 === 0 ? '#FFFDF7' : '#A7F3D0';
      ctx.fillStyle = pCol;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + prop.phase;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 5, Math.sin(a) * 5, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCandyBorder(
    ctx: CanvasRenderingContext2D,
    arena: ArenaBounds,
    door: DoorBounds,
    trees: MarshmallowTree[],
    ink: string,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    ctx.save();
    // 과자 모양 울타리(웨하스 크림 가로대)
    ctx.strokeStyle = '#FFFDF7';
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

    // 캔디 케인 울타리 말뚝
    const drawPost = (px: number, py: number) => {
      if (!isVisible(px, py, 28)) return;
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px - 6, py - 8, 12, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF8FAB';
      ctx.fillRect(px - 4, py - 2, 8, 4);
    };
    for (let x = arena.left; x <= arena.right; x += 96) {
      if (x < door.x - 18 || x > door.x + door.w + 18) drawPost(x, arena.top);
      drawPost(x, arena.bottom);
    }
    for (let y = arena.top + 96; y < arena.bottom; y += 96) {
      drawPost(arena.left, y);
      drawPost(arena.right, y);
    }

    // 외곽 푹신한 마시멜로·솜사탕 나무 캐노피
    for (const tr of trees) {
      if (!isVisible(tr.x, tr.y, tr.r + 24)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(116, 62, 134, 0.25)';
      ctx.beginPath();
      ctx.arc(tr.x + 3, tr.y + 6, tr.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = tr.color;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = tr.hiColor;
      ctx.beginPath();
      ctx.arc(tr.x - tr.r * 0.22, tr.y - tr.r * 0.22, tr.r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // 작은 스프링클 2개
      ctx.fillStyle = tr.sprinkleColor;
      ctx.beginPath();
      ctx.roundRect(tr.x + 6, tr.y - 4, 8, 3.5, 2);
      ctx.roundRect(tr.x - 10, tr.y + 8, 8, 3.5, 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawCandyGate(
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
      ctx.fillStyle = 'rgba(167, 243, 208, 0.36)';
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 76 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = doorOpen ? '#6EE7B7' : '#94A3B8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(door.x, door.y, door.w, door.h, [30, 30, 6, 6]);
    ctx.fill();
    ctx.stroke();

    // 캔디 케인 줄무늬 기둥
    for (const gx of [door.x - 10, door.x + door.w - 6]) {
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.roundRect(gx, door.y + 6, 16, door.h - 2, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF6B9D';
      for (let sy = 16; sy < door.h - 6; sy += 16) {
        ctx.fillRect(gx + 2, door.y + sy, 12, 6);
      }
    }

    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const label = doorOpen ? '🍭 다음 방' : '🔒 잠김';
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
    ctx.fillStyle = 'rgba(120, 66, 94, 0.22)';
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
      // 1. 파괴 가능한 크림 샌드 비스킷 상자
      ctx.fillStyle = '#E5A869';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 10);
      ctx.fill();
      ctx.stroke();

      // 중간 바닐라 크림 층
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(o.x + 3, o.y + o.h * 0.43, o.w - 6, o.h * 0.16);

      // 비스킷 구멍 점 4개
      ctx.fillStyle = '#B8763C';
      for (const [dx, dy] of [
        [0.3, 0.25],
        [0.7, 0.25],
        [0.3, 0.76],
        [0.7, 0.76],
      ]) {
        ctx.beginPath();
        ctx.arc(o.x + o.w * dx, o.y + o.h * dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (o.hp < o.maxHp) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + o.w * 0.4, o.y + 4);
        ctx.lineTo(o.x + o.w * 0.55, o.y + o.h * 0.5);
        ctx.lineTo(o.x + o.w * 0.42, o.y + o.h - 6);
        ctx.stroke();
      }
    } else if (o.kind === 'rock') {
      // 2. 윤기 나는 초콜릿 바위 + 딸기 아이싱 드리즐
      ctx.fillStyle = '#7C4A32';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, Math.min(22, o.w * 0.42));
      ctx.fill();
      ctx.stroke();

      // 상단 딸기 크림 드리즐
      ctx.fillStyle = '#FFB3C6';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w * 0.5, o.y + o.h * 0.26, o.w * 0.4, o.h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w * 0.36, o.y + o.h * 0.21, o.w * 0.14, o.h * 0.08, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 3. 마시멜로·롤리팝 기둥
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x + 4, o.y + 4, o.w - 8, o.h - 4, 14);
      ctx.fill();
      ctx.stroke();

      // 파스텔 민트·핑크 띠
      ctx.fillStyle = '#A7F3D0';
      ctx.fillRect(o.x + 7, o.y + o.h * 0.35, o.w - 14, 7);
      ctx.fillStyle = '#FBCFE8';
      ctx.fillRect(o.x + 7, o.y + o.h * 0.6, o.w - 14, 7);

      // 꼭대기 핑크 롤리팝 캡
      ctx.fillStyle = '#FF8FAB';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + 8, o.w * 0.36, 0, Math.PI * 2);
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
      const glowR = r + 10 + Math.sin(pulse) * 4;
      ctx.fillStyle = active ? 'rgba(249, 168, 212, 0.36)' : 'rgba(148, 163, 184, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 도넛형 캔디 아치 포털 링
      ctx.fillStyle = active ? '#FFFDF7' : '#CBD5E1';
      ctx.strokeStyle = active ? '#FF6B9D' : '#64748B';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 회전 민트·딸기 소용돌이
      ctx.save();
      ctx.rotate(time * 2.1);
      ctx.strokeStyle = active ? '#6EE7B7' : '#94A3B8';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    const label = active ? '🍬 캔디 포털' : '🔒 포털 대기';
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
      m.x += (m.vx + Math.sin(time * 1.3 + m.phase) * 7) * dt;
      m.y += (m.vy + Math.cos(time * 1.1 + m.phase) * 5) * dt;
      if (m.x > arena.right) m.x = arena.left;
      if (m.x < arena.left) m.x = arena.right;
      if (m.y > arena.bottom) m.y = arena.top;
      if (m.y < arena.top) m.y = arena.bottom;
      if (!isVisible(m.x, m.y, 24)) continue;

      ctx.save();
      ctx.globalAlpha = 0.52 + Math.sin(time * 2.5 + m.phase) * 0.3;
      ctx.translate(m.x, m.y);
      ctx.fillStyle = m.color;
      if (m.kind === 'sprinkle') {
        ctx.rotate(time * 1.5 + m.phase);
        ctx.beginPath();
        ctx.roundRect(-m.r * 1.3, -m.r * 0.45, m.r * 2.6, m.r * 0.9, 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public getStats() {
    return {
      propsTotal: this.decor?.props.length ?? 0,
      borderTotal: this.decor?.trees.length ?? 0,
      ambientCap: THEME_MAX_AMBIENT_MOTES,
    };
  }
}
