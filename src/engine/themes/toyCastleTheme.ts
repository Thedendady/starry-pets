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

type ToyPropKind =
  | 'teddy'
  | 'windup'
  | 'train'
  | 'rockingHorse'
  | 'giftMini'
  | 'starDeco'
  | 'puzzleMat';

interface ToyProp {
  x: number;
  y: number;
  r: number;
  kind: ToyPropKind;
  variant: number;
  phase: number;
}

interface ToyWallTower {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  roofColor: string;
  flagColor: string;
  hasFlag: boolean;
  phase: number;
}

interface ToyRailTie {
  x: number;
  y: number;
  angle: number;
}

interface ToyMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  kind: 'star' | 'confetti' | 'bubble';
}

interface ToyRoomDecor {
  railPath: {
    p0x: number;
    p0y: number;
    c1x: number;
    c1y: number;
    c2x: number;
    c2y: number;
    p3x: number;
    p3y: number;
  };
  ties: ToyRailTie[];
  props: ToyProp[];
  towers: ToyWallTower[];
  motes: ToyMote[];
}

/** 256×256 파스텔 나무 블록 & 퍼즐 매트 바닥 패턴 (1회 오프스크린 캐시) */
function createToyFloorPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // 따뜻한 크림 나무 블록 바탕 (전투 탄환 시인성을 위해 부드러운 파스텔 채도 유지)
  octx.fillStyle = '#FCEBC2';
  octx.fillRect(0, 0, size, size);

  // 2×2 큰 나무 블록 타일 느낌 + 은은한 파스텔 퍼즐 매트 사각형
  const tile = 128;
  const accents = ['#FDF2D2', '#F8E3B4', '#F9E6BC', '#FCEFD0'];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const tx = c * tile;
      const ty = r * tile;
      octx.fillStyle = accents[r * 2 + c];
      octx.beginPath();
      octx.roundRect(tx + 4, ty + 4, tile - 8, tile - 8, 16);
      octx.fill();

      // 미세한 나무 결 라인
      octx.strokeStyle = 'rgba(205, 164, 102, 0.2)';
      octx.lineWidth = 1.5;
      octx.beginPath();
      octx.moveTo(tx + 14, ty + 36);
      octx.quadraticCurveTo(tx + 64, ty + 30, tx + tile - 14, ty + 38);
      octx.moveTo(tx + 18, ty + 90);
      octx.quadraticCurveTo(tx + 64, ty + 96, tx + tile - 18, ty + 88);
      octx.stroke();

      // 파스텔 나무 블록 이음새 홈
      octx.strokeStyle = 'rgba(180, 134, 78, 0.22)';
      octx.lineWidth = 2;
      octx.strokeRect(tx + 3, ty + 3, tile - 6, tile - 6);
    }
  }

  // 모서리 귀여운 파스텔 별·동그라미 스탬프
  octx.fillStyle = 'rgba(125, 211, 252, 0.34)';
  octx.beginPath();
  octx.arc(32, 32, 7, 0, Math.PI * 2);
  octx.fill();

  octx.fillStyle = 'rgba(255, 175, 204, 0.36)';
  octx.beginPath();
  octx.arc(164, 164, 7, 0, Math.PI * 2);
  octx.fill();

  octx.fillStyle = 'rgba(134, 239, 172, 0.32)';
  octx.beginPath();
  octx.arc(216, 44, 5.5, 0, Math.PI * 2);
  octx.fill();

  return ctx.createPattern(off, 'repeat');
}

/**
 * 장난감 성(toy_castle) 테마 렌더러
 * 디자인 콘셉트: 아이가 직접 조립한 거대한 파스텔 장난감 왕국
 */
export class ToyCastleThemeRenderer implements AdventureThemeRenderer {
  public readonly themeId = 'toy_castle' as const;
  private floorPattern: CanvasPattern | null = null;
  private decor: ToyRoomDecor | null = null;
  private externalAssets: ThemeExternalAssets | null = null;

  public init(ctx: CanvasRenderingContext2D): void {
    this.floorPattern = createToyFloorPattern(ctx);
    this.externalAssets = acquireThemeExternalAssets('toy_castle', ctx);
  }

  public buildRoom(
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    roomIndex: number,
    worldW: number,
    worldH: number,
  ): void {
    const rand = createSeededRandom(roomIndex * 6131 + 901);
    const centerX = worldW / 2;
    const sway = roomIndex % 2 === 0 ? -1 : 1;

    // 하단 → 상단 성문까지 이어지는 아기자기한 장난감 나무 철도
    const railPath = {
      p0x: centerX,
      p0y: arena.bottom + 8,
      c1x: centerX + sway * (260 + rand() * 100),
      c1y: arena.top + (arena.bottom - arena.top) * 0.68,
      c2x: centerX - sway * (250 + rand() * 90),
      c2y: arena.top + (arena.bottom - arena.top) * 0.32,
      p3x: door.x + door.w / 2,
      p3y: arena.top - 4,
    };

    // 철도 침목 샘플링 (48개)
    const ties: ToyRailTie[] = [];
    for (let i = 1; i <= 48; i++) {
      const t = i / 49;
      const p = sampleCubicBezier(
        t,
        railPath.p0x,
        railPath.p0y,
        railPath.c1x,
        railPath.c1y,
        railPath.c2x,
        railPath.c2y,
        railPath.p3x,
        railPath.p3y,
      );
      const pNext = sampleCubicBezier(
        Math.min(1, t + 0.01),
        railPath.p0x,
        railPath.p0y,
        railPath.c1x,
        railPath.c1y,
        railPath.c2x,
        railPath.c2y,
        railPath.p3x,
        railPath.p3y,
      );
      ties.push({
        x: p.x,
        y: p.y,
        angle: Math.atan2(pNext.y - p.y, pNext.x - p.x),
      });
    }

    const props: ToyProp[] = [];
    const spawnX = centerX;
    const spawnY = worldH - 220;
    const doorCX = door.x + door.w / 2;
    const doorCY = arena.top + 36;

    const tryPlace = (kind: ToyPropKind, r: number, maxTries = 20) => {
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

    // 퍼즐 매트 6개(바닥 포인트), 장난감 기차 3대, 목마 4개, 곰인형 6개, 태엽 장난감 8개, 미니 선물상자 10개, 별 장식 22개
    for (let i = 0; i < 6; i++) tryPlace('puzzleMat', 44);
    for (let i = 0; i < 3; i++) tryPlace('train', 30);
    for (let i = 0; i < 4; i++) tryPlace('rockingHorse', 24);
    for (let i = 0; i < 6; i++) tryPlace('teddy', 24);
    for (let i = 0; i < 8; i++) tryPlace('windup', 22);
    for (let i = 0; i < 10; i++) tryPlace('giftMini', 20);
    for (let i = 0; i < 22; i++) tryPlace('starDeco', 16);

    // 알록달록 외곽 성벽 블록 & 작은 성탑 + 흔들리는 깃발
    const towers: ToyWallTower[] = [];
    const blockColors = ['#72C8FA', '#FF99B8', '#FFE066', '#8CE3A2', '#C4B5FD'];
    const roofColors = ['#FF6B9D', '#38BDF8', '#FF9F43', '#A78BFA'];
    const flagColors = ['#FF5D8F', '#FFCE31', '#4CC9F0', '#52E082'];

    const addWallBlock = (x: number, y: number, w: number, h: number, idx: number, isTower: boolean) => {
      towers.push({
        x,
        y,
        w,
        h,
        color: blockColors[idx % blockColors.length],
        roofColor: roofColors[idx % roofColors.length],
        flagColor: flagColors[idx % flagColors.length],
        hasFlag: isTower,
        phase: rand() * Math.PI * 2,
      });
    };

    let idx = 0;
    for (let x = arena.left - 34; x <= arena.right + 10; x += 68) {
      if (x + 64 > door.x - 16 && x < door.x + door.w + 16) continue;
      addWallBlock(x, arena.top - 58, 62, 54, idx, idx % 3 === 0);
      idx++;
    }
    for (let x = arena.left - 34; x <= arena.right + 10; x += 68) {
      addWallBlock(x, arena.bottom + 4, 62, 54, idx, idx % 4 === 0);
      idx++;
    }
    for (let y = arena.top; y <= arena.bottom - 30; y += 68) {
      addWallBlock(arena.left - 58, y, 54, 62, idx, idx % 4 === 1);
      addWallBlock(arena.right + 4, y, 54, 62, idx + 1, idx % 4 === 2);
      idx += 2;
    }

    // 파스텔 별·종이조각·비눗방울 환경 파티클 24개
    const motes: ToyMote[] = [];
    const mColors = ['#FF8FAB', '#72DCFF', '#FFE066', '#8CE99A', '#C4B5FD'];
    const kinds: ToyMote['kind'][] = ['star', 'confetti', 'bubble'];
    for (let i = 0; i < THEME_MAX_AMBIENT_MOTES; i++) {
      motes.push({
        x: arena.left + rand() * (arena.right - arena.left),
        y: arena.top + rand() * (arena.bottom - arena.top),
        vx: 8 + rand() * 14,
        vy: -10 + rand() * 16,
        r: 2.8 + rand() * 2.8,
        color: mColors[i % mColors.length],
        phase: rand() * Math.PI * 2,
        kind: kinds[i % kinds.length],
      });
    }

    this.decor = { railPath, ties, props, towers, motes };
  }

  public drawWorld(ctx: CanvasRenderingContext2D, rc: ThemeRenderContext): void {
    if (!this.decor) return;
    const { arena, door, camX, camY, visibleW, visibleH, doorOpen, ink, time, isVisible } = rc;
    const arenaW = arena.right - arena.left;
    const arenaH = arena.bottom - arena.top;

    // 1. 외곽 장난감 왕국 파스텔 하늘·블루 매트 배경
    ctx.fillStyle = '#6AAEEB';
    ctx.fillRect(camX - 48, camY - 48, visibleW + 96, visibleH + 96);

    // 2. 바닥 (외부 PNG 패턴 우선, 미준비 시 256×256 파스텔 나무 블록 패턴 1회 fillRect)
    ctx.fillStyle = this.externalAssets?.groundTilePattern ?? this.floorPattern ?? '#FCEBC2';
    ctx.fillRect(arena.left, arena.top, arenaW, arenaH);

    // 3. 아레나 내부 따뜻한 가장자리 그늘 띠
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 130, 68, 0.22)';
    ctx.lineWidth = 24;
    ctx.strokeRect(arena.left + 12, arena.top + 12, arenaW - 24, arenaH - 24);
    ctx.restore();

    // 4. 바닥 퍼즐 매트 먼저 렌더 (철도 아래 깔림)
    for (const p of this.decor.props) {
      if (p.kind !== 'puzzleMat') continue;
      if (!isVisible(p.x, p.y, p.r + 30)) continue;
      this.drawProp(ctx, p, time, ink);
    }

    // 5. 장난감 나무 철도 오솔길
    this.drawToyRailway(ctx, this.decor, isVisible);

    // 6. 나머지 비충돌 장난감 소품 (곰인형, 태엽, 기차, 목마, 선물, 별 장식)
    for (const p of this.decor.props) {
      if (p.kind === 'puzzleMat') continue;
      if (!isVisible(p.x, p.y, p.r + 34)) continue;
      this.drawProp(ctx, p, time, ink);
    }

    // 7. 아레나 외곽 알록달록 성벽 & 나무 블록 탑 + 흔들리는 깃발
    this.drawCastleBorder(ctx, arena, this.decor.towers, time, ink, isVisible);

    // 8. 상단 장난감 성문 출구 게이트
    if (isVisible(door.x + door.w / 2, door.y + door.h / 2, 180)) {
      this.drawToyGate(ctx, door, doorOpen, time, ink);
    }
  }

  private drawToyRailway(
    ctx: CanvasRenderingContext2D,
    decor: ToyRoomDecor,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    const rp = decor.railPath;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(rp.p0x, rp.p0y);
      ctx.bezierCurveTo(rp.c1x, rp.c1y, rp.c2x, rp.c2y, rp.p3x, rp.p3y);
    };

    // 밝은 크림 매트 띠
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.72)';
    ctx.lineWidth = 76;
    tracePath();
    ctx.stroke();

    // 나무 철도 기반 트랙
    ctx.strokeStyle = '#D9A773';
    ctx.lineWidth = 54;
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#F2CE9B';
    ctx.lineWidth = 42;
    tracePath();
    ctx.stroke();

    // 침목 (뷰포트 컬링)
    for (const tie of decor.ties) {
      if (!isVisible(tie.x, tie.y, 34)) continue;
      ctx.save();
      ctx.translate(tie.x, tie.y);
      ctx.rotate(tie.angle);
      ctx.fillStyle = '#B57B48';
      ctx.beginPath();
      ctx.roundRect(-4, -22, 8, 44, 2);
      ctx.fill();
      ctx.restore();
    }

    // 두 줄 파스텔 철도 레일 홈
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 5;
    ctx.setLineDash([]);
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 14]);
    tracePath();
    ctx.stroke();
    ctx.restore();
  }

  private drawProp(
    ctx: CanvasRenderingContext2D,
    p: ToyProp,
    time: number,
    ink: string,
  ) {
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.kind === 'puzzleMat') {
      const colors = ['#D7F0FF', '#FFE0EC', '#D6F8E3', '#EDE4FF'];
      const c1 = colors[p.variant % colors.length];
      const c2 = colors[(p.variant + 1) % colors.length];
      const s = 34;
      // 2×2 파스텔 퍼즐 매트
      for (const [ox, oy, col] of [
        [-s, -s, c1],
        [0, -s, c2],
        [-s, 0, c2],
        [0, 0, c1],
      ] as const) {
        ctx.fillStyle = col;
        ctx.strokeStyle = 'rgba(61, 35, 20, 0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ox + 2, oy + 2, s - 4, s - 4, 8);
        ctx.fill();
        ctx.stroke();
      }
      // 퍼즐 돌기 점
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(0, -s * 0.5, 5.5, 0, Math.PI * 2);
      ctx.arc(-s * 0.5, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'teddy') {
      // 귀여운 곰인형
      ctx.fillStyle = 'rgba(61, 35, 20, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const fur = p.variant % 2 === 0 ? '#D49A6A' : '#E8B88A';
      ctx.fillStyle = fur;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      // 몸통
      ctx.beginPath();
      ctx.ellipse(0, 4, 11, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 귀 2개
      ctx.beginPath();
      ctx.arc(-8, -12, 4.5, 0, Math.PI * 2);
      ctx.arc(8, -12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 머리
      ctx.beginPath();
      ctx.arc(0, -6, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 주둥이 & 리본
      ctx.fillStyle = '#FFF1D6';
      ctx.beginPath();
      ctx.ellipse(0, -3.5, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(-3.5, -7.5, 1.4, 0, Math.PI * 2);
      ctx.arc(3.5, -7.5, 1.4, 0, Math.PI * 2);
      ctx.arc(0, -4.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF6B9D';
      ctx.beginPath();
      ctx.arc(0, 1.5, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'windup') {
      // 회전하는 황금 태엽 장난감
      ctx.fillStyle = 'rgba(61, 35, 20, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.variant % 2 === 0 ? '#72DCFF' : '#FF99B8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-11, -7, 22, 16, 6);
      ctx.fill();
      ctx.stroke();

      // 회전 태엽 열쇠
      ctx.save();
      ctx.translate(0, -10);
      const scaleX = Math.cos(time * 3.2 + p.phase);
      ctx.scale(Math.max(0.25, Math.abs(scaleX)), 1);
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.arc(-5, -4, 4.5, 0, Math.PI * 2);
      ctx.arc(5, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'train') {
      // 미니 장난감 기차
      ctx.fillStyle = 'rgba(61, 35, 20, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      // 기관차 본체
      ctx.fillStyle = '#FF6B9D';
      ctx.beginPath();
      ctx.roundRect(-20, -6, 26, 14, 4);
      ctx.fill();
      ctx.stroke();
      // 운전실
      ctx.fillStyle = '#4CC9F0';
      ctx.beginPath();
      ctx.roundRect(2, -13, 14, 21, 4);
      ctx.fill();
      ctx.stroke();
      // 굴뚝
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.roundRect(-15, -13, 7, 8, 2);
      ctx.fill();
      ctx.stroke();
      // 바퀴 3개
      ctx.fillStyle = '#3D2314';
      for (const wx of [-14, -2, 10]) {
        ctx.beginPath();
        ctx.arc(wx, 9, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === 'rockingHorse') {
      // 살랑살랑 흔들 목마
      const tilt = Math.sin(time * 2.6 + p.phase) * 0.12;
      ctx.rotate(tilt);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      // 흔들 받침 호
      ctx.strokeStyle = '#C98A4B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -2, 16, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
      // 목마 몸체
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillStyle = '#F4C28C';
      ctx.beginPath();
      ctx.roundRect(-11, -6, 20, 10, 5);
      ctx.fill();
      ctx.stroke();
      // 말 머리
      ctx.beginPath();
      ctx.ellipse(9, -11, 6.5, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 빨간 안장
      ctx.fillStyle = '#FF6B9D';
      ctx.beginPath();
      ctx.roundRect(-4, -8, 8, 5, 2);
      ctx.fill();
    } else if (p.kind === 'giftMini') {
      const boxCol = p.variant % 2 === 0 ? '#FFB3C6' : '#A5F3FC';
      ctx.fillStyle = 'rgba(61, 35, 20, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 9, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = boxCol;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-9, -8, 18, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD447';
      ctx.fillRect(-2.5, -8, 5, 16);
      ctx.fillRect(-9, -2.5, 18, 5);
    } else {
      // 반짝이는 별 모양 장식
      const twinkle = 0.78 + Math.sin(time * 3 + p.phase) * 0.22;
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = p.variant % 2 === 0 ? '#FFE066' : '#FFB3C6';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 9 : 4.2;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawCastleBorder(
    ctx: CanvasRenderingContext2D,
    arena: ArenaBounds,
    towers: ToyWallTower[],
    time: number,
    ink: string,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    // 아레나 테두리
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(
      arena.left,
      arena.top,
      arena.right - arena.left,
      arena.bottom - arena.top,
    );

    for (const tw of towers) {
      if (!isVisible(tw.x + tw.w / 2, tw.y + tw.h / 2, 74)) continue;
      ctx.save();
      // 성벽 블록 그림자
      ctx.fillStyle = 'rgba(35, 58, 94, 0.28)';
      ctx.beginPath();
      ctx.roundRect(tw.x + 3, tw.y + 5, tw.w, tw.h, 8);
      ctx.fill();

      // 알록달록 성벽 블록 본체
      ctx.fillStyle = tw.color;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(tw.x, tw.y, tw.w, tw.h, 8);
      ctx.fill();
      ctx.stroke();

      // 상단 하이라이트 띠
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.roundRect(tw.x + 5, tw.y + 5, tw.w - 10, 10, 4);
      ctx.fill();

      // 장난감 스터드(블록 돌기) 2개
      ctx.fillStyle = tw.color;
      ctx.beginPath();
      ctx.arc(tw.x + tw.w * 0.32, tw.y + tw.h * 0.55, 6, 0, Math.PI * 2);
      ctx.arc(tw.x + tw.w * 0.68, tw.y + tw.h * 0.55, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 나무 블록 탑 + 살랑살랑 흔들리는 깃발
      if (tw.hasFlag) {
        const cx = tw.x + tw.w / 2;
        const topY = tw.y - 8;
        ctx.fillStyle = tw.roofColor;
        ctx.beginPath();
        ctx.moveTo(cx, topY - 14);
        ctx.lineTo(cx - 18, topY + 10);
        ctx.lineTo(cx + 18, topY + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 깃대 + 흔들리는 삼각 깃발
        const wave = Math.sin(time * 4.2 + tw.phase) * 3.5;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, topY - 14);
        ctx.lineTo(cx, topY - 30);
        ctx.stroke();

        ctx.fillStyle = tw.flagColor;
        ctx.beginPath();
        ctx.moveTo(cx, topY - 30);
        ctx.lineTo(cx + 17, topY - 25 + wave);
        ctx.lineTo(cx, topY - 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
    ctx.restore();
  }

  private drawToyGate(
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
      ctx.fillStyle = 'rgba(255, 224, 102, 0.32)';
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 74 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // 장난감 성 아치 성문
    ctx.fillStyle = doorOpen ? '#4ADE80' : '#94A3B8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(door.x, door.y, door.w, door.h, [28, 28, 6, 6]);
    ctx.fill();
    ctx.stroke();

    // 좌우 블록 기둥 + 노란 별 문장
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.roundRect(door.x - 12, door.y + 4, 18, door.h, 6);
    ctx.roundRect(door.x + door.w - 6, door.y + 4, 18, door.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(cx, door.y + 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const label = doorOpen ? '🏰 다음 방' : '🔒 잠김';
    ctx.strokeText(label, cx, cy + 10);
    ctx.fillText(label, cx, cy + 10);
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
    // 접지 그림자
    ctx.fillStyle = 'rgba(61, 35, 20, 0.22)';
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
      // 1. 파괴 가능한 리본 선물 상자
      ctx.fillStyle = '#FF8FAB';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 10);
      ctx.fill();
      ctx.stroke();

      // 황금 리본 십자 띠
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(o.x + o.w / 2 - 5, o.y + 2, 10, o.h - 4);
      ctx.fillRect(o.x + 2, o.y + o.h / 2 - 5, o.w - 4, 10);

      // 상단 리본 매듭
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2 - 7, o.y + 6, 7, 4, -0.35, 0, Math.PI * 2);
      ctx.ellipse(o.x + o.w / 2 + 7, o.y + 6, 7, 4, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (o.hp < o.maxHp) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 10, o.y + 10);
        ctx.lineTo(o.x + o.w * 0.5, o.y + o.h * 0.52);
        ctx.lineTo(o.x + o.w * 0.35, o.y + o.h - 10);
        ctx.stroke();
      }
    } else if (o.kind === 'rock') {
      // 2. 쌓인 장난감 브릭 블록 장애물
      ctx.fillStyle = '#4CC9F0';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 12);
      ctx.fill();
      ctx.stroke();

      // 상단 광택 + 레고형 원형 스터드 4개
      ctx.fillStyle = '#90E0EF';
      ctx.beginPath();
      ctx.roundRect(o.x + 4, o.y + 4, o.w - 8, o.h * 0.3, 6);
      ctx.fill();

      ctx.fillStyle = '#4CC9F0';
      ctx.lineWidth = 2.2;
      for (const [sx, sy] of [
        [o.x + o.w * 0.3, o.y + o.h * 0.34],
        [o.x + o.w * 0.7, o.y + o.h * 0.34],
        [o.x + o.w * 0.3, o.y + o.h * 0.68],
        [o.x + o.w * 0.7, o.y + o.h * 0.68],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // 3. 나무 블록 미니 성탑 기둥
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(o.x + 2, o.y + 10, o.w - 4, o.h - 10, 8);
      ctx.fill();
      ctx.stroke();

      // 뾰족 빨간 원뿔 지붕
      ctx.fillStyle = '#FF6B9D';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y - 8);
      ctx.lineTo(o.x - 2, o.y + 14);
      ctx.lineTo(o.x + o.w + 2, o.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 아치형 작은 창문
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.roundRect(o.x + o.w / 2 - 5, o.y + o.h * 0.5, 10, 12, [5, 5, 1, 1]);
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
      ctx.fillStyle = active ? 'rgba(255, 224, 102, 0.34)' : 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 회전 황금 톱니(태엽) 외곽
      ctx.save();
      ctx.rotate(time * 1.4);
      ctx.fillStyle = active ? '#FFD447' : '#94A3B8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.roundRect(r - 4, -5, 10, 10, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 중앙 스카이 소용돌이 원반
      ctx.fillStyle = active ? '#72DCFF' : '#CBD5E1';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.rotate(-time * 2.2);
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    const label = active ? '🎠 장난감 포털' : '🔒 포털 대기';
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
      m.x += (m.vx + Math.sin(time * 1.5 + m.phase) * 7) * dt;
      m.y += (m.vy + Math.cos(time * 1.2 + m.phase) * 6) * dt;
      if (m.x > arena.right) m.x = arena.left;
      if (m.x < arena.left) m.x = arena.right;
      if (m.y > arena.bottom) m.y = arena.top;
      if (m.y < arena.top) m.y = arena.bottom;
      if (!isVisible(m.x, m.y, 24)) continue;

      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(time * 2.6 + m.phase) * 0.3;
      ctx.translate(m.x, m.y);
      if (m.kind === 'bubble') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (m.kind === 'confetti') {
        ctx.rotate(time * 2 + m.phase);
        ctx.fillStyle = m.color;
        ctx.fillRect(-m.r, -m.r * 0.55, m.r * 2, m.r * 1.1);
      } else {
        ctx.fillStyle = '#FFE066';
        const s = m.r * 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.35, -s * 0.35);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.35, s * 0.35);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.35, s * 0.35);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.35, -s * 0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public getStats() {
    return {
      propsTotal: this.decor?.props.length ?? 0,
      borderTotal: this.decor?.towers.length ?? 0,
      ambientCap: THEME_MAX_AMBIENT_MOTES,
    };
  }
}
