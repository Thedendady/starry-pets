import type { StageThemeId } from '../../types/game';
import {
  createSeededRandom,
  isClearForProp,
  type ArenaBounds,
  type DoorBounds,
  type ThemeObstacleView,
} from './themeTypes';

export type CraftPixPropKind =
  // 푸른 초원 · 도전의 탑 저층
  | 'lantern_flower'
  | 'mushroom_cluster'
  | 'moss_pebble'
  | 'fence_piece'
  // 캔디 숲
  | 'candy_cane_post'
  | 'cream_mushroom'
  | 'star_candy_pebble'
  // 화산 협곡
  | 'glow_crystal_rock'
  | 'lava_crack_glow'
  // 장난감 성
  | 'block_pillar'
  | 'star_flag_post'
  // 우주 정거장 · 도전의 탑 고층
  | 'star_beacon'
  | 'nebula_dust';

interface CraftPixProp {
  x: number;
  y: number;
  scale: number;
  flip: boolean;
  phase: number;
  variant: number;
  kind: CraftPixPropKind;
}

/** 테마별 전경-배경 대비 강화를 위한 차분한 바닥 톤 보정 워시 (매 프레임 1회 fillRect 경량 처리) */
const FLOOR_CALMING_WASH: Record<StageThemeId, string> = {
  meadow: 'rgba(34, 62, 34, 0.14)',
  candy_forest: 'rgba(84, 48, 92, 0.13)',
  volcano_canyon: 'rgba(32, 16, 14, 0.13)',
  toy_castle: 'rgba(92, 66, 38, 0.12)',
  space_station: 'rgba(14, 12, 38, 0.14)',
};

const THEME_PROP_POOLS: Record<StageThemeId, CraftPixPropKind[]> = {
  meadow: ['lantern_flower', 'mushroom_cluster', 'moss_pebble', 'fence_piece'],
  candy_forest: ['candy_cane_post', 'cream_mushroom', 'star_candy_pebble'],
  volcano_canyon: ['glow_crystal_rock', 'lava_crack_glow'],
  toy_castle: ['block_pillar', 'star_flag_post'],
  space_station: ['star_beacon', 'nebula_dust'],
};

const INK = '#3D2314';

/**
 * UI-3: CraftPix 탑다운 RPG 스타일 비충돌 환경 장식 프롭 레이어 & 바닥 톤 보정
 * - 플레이어 이동·탄환 충돌에 전혀 간섭하지 않는 순수 배경 장식 레이어
 * - 방/층 진입 시 1회 결정론적 생성 + 매 프레임 뷰포트 컬링으로 60fps 보장
 */
export class CraftPixPropsLayer {
  private themeId: StageThemeId = 'meadow';
  private props: CraftPixProp[] = [];

  public build(
    themeId: StageThemeId,
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    seed: number,
  ) {
    this.themeId = themeId;
    this.props = [];

    const rng = createSeededRandom(seed * 7919 + themeId.length * 313);
    const pool = THEME_PROP_POOLS[themeId];
    const spawnX = (arena.left + arena.right) / 2;
    const spawnY = arena.bottom - 148;
    const doorCX = door.x + door.w / 2;
    const doorCY = door.y + door.h / 2;

    const targetCount = 52;
    let attempts = 0;

    while (this.props.length < targetCount && attempts < targetCount * 6) {
      attempts++;
      const x = arena.left + 58 + rng() * (arena.right - arena.left - 116);
      const y = arena.top + 68 + rng() * (arena.bottom - arena.top - 136);

      if (!isClearForProp(x, y, 24, spawnX, spawnY, doorCX, doorCY, obstacles)) {
        continue;
      }

      // 인접 프롭 간 과밀 방지
      let tooClose = false;
      for (const existing of this.props) {
        if (Math.hypot(existing.x - x, existing.y - y) < 125) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const kind = pool[Math.floor(rng() * pool.length)];
      this.props.push({
        x,
        y,
        scale: 0.86 + rng() * 0.32,
        flip: rng() < 0.5,
        phase: rng() * Math.PI * 2,
        variant: Math.floor(rng() * 3),
        kind,
      });
    }
  }

  /** 바닥 지형 명도·채도를 한 톤 차분하게 정돈 (전경 캐릭터·탄환 시인성 극대화) */
  public drawFloorCalmingWash(ctx: CanvasRenderingContext2D, arena: ArenaBounds) {
    ctx.save();
    ctx.fillStyle = FLOOR_CALMING_WASH[this.themeId];
    ctx.fillRect(arena.left, arena.top, arena.right - arena.left, arena.bottom - arena.top);
    ctx.restore();
  }

  /** 뷰포트 컬링 적용 테마별 비충돌 장식 프롭 렌더링 */
  public drawProps(
    ctx: CanvasRenderingContext2D,
    time: number,
    isVisible: (x: number, y: number, margin?: number) => boolean,
  ) {
    for (const p of this.props) {
      if (!isVisible(p.x, p.y, 56)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.flip ? -p.scale : p.scale, p.scale);

      switch (p.kind) {
        case 'lantern_flower':
          this.drawLanternFlower(ctx, time, p.phase);
          break;
        case 'mushroom_cluster':
          this.drawMushroomCluster(ctx, p.variant);
          break;
        case 'moss_pebble':
          this.drawMossPebble(ctx);
          break;
        case 'fence_piece':
          this.drawFencePiece(ctx);
          break;
        case 'candy_cane_post':
          this.drawCandyCanePost(ctx);
          break;
        case 'cream_mushroom':
          this.drawCreamMushroom(ctx, p.variant);
          break;
        case 'star_candy_pebble':
          this.drawStarCandyPebble(ctx, p.variant);
          break;
        case 'glow_crystal_rock':
          this.drawGlowCrystalRock(ctx, time, p.phase, p.variant);
          break;
        case 'lava_crack_glow':
          this.drawLavaCrackGlow(ctx, time, p.phase);
          break;
        case 'block_pillar':
          this.drawBlockPillar(ctx, p.variant);
          break;
        case 'star_flag_post':
          this.drawStarFlagPost(ctx, time, p.phase, p.variant);
          break;
        case 'star_beacon':
          this.drawStarBeacon(ctx, time, p.phase);
          break;
        case 'nebula_dust':
          this.drawNebulaDust(ctx, time, p.phase, p.variant);
          break;
      }
      ctx.restore();
    }
  }

  public getPropCount(): number {
    return this.props.length;
  }

  private drawTinyShadow(ctx: CanvasRenderingContext2D, rx: number, ry: number, oy = 6) {
    ctx.fillStyle = 'rgba(34, 22, 16, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawLanternFlower(ctx: CanvasRenderingContext2D, time: number, phase: number) {
    const pulse = 0.72 + Math.sin(time * 2.4 + phase) * 0.22;
    this.drawTinyShadow(ctx, 11, 4.5, 9);

    // 따뜻한 꽃등불 빛 번짐
    ctx.fillStyle = `rgba(255, 226, 128, ${0.24 * pulse})`;
    ctx.beginPath();
    ctx.arc(8, -11, 16, 0, Math.PI * 2);
    ctx.fill();

    // 휘어진 초록 줄기
    ctx.strokeStyle = '#2F6E39';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.quadraticCurveTo(-7, -14, 7, -15);
    ctx.stroke();

    // 작은 잎사귀
    ctx.fillStyle = '#4CA958';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6, 1, 5.5, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 등불 꽃봉오리
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(8, -10, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(7, -11, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawMushroomCluster(ctx: CanvasRenderingContext2D, variant: number) {
    this.drawTinyShadow(ctx, 14, 5, 7);
    const capColor = variant === 0 ? '#E85D75' : variant === 1 ? '#F59E0B' : '#EF4444';

    // 작은 옆 버섯
    ctx.fillStyle = '#FFF4DC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(5, -2, 5, 8);
    ctx.strokeRect(5, -2, 5, 8);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(7.5, -3, 6.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 메인 버섯
    ctx.fillStyle = '#FFF7E8';
    ctx.fillRect(-7, -4, 7, 11);
    ctx.strokeRect(-7, -4, 7, 11);
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.arc(-3.5, -5, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 흰 점무늬
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(-7, -9, 2, 0, Math.PI * 2);
    ctx.arc(-1, -11, 1.8, 0, Math.PI * 2);
    ctx.arc(1.5, -7.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawMossPebble(ctx: CanvasRenderingContext2D) {
    this.drawTinyShadow(ctx, 14, 5.5, 5);
    ctx.fillStyle = '#9BA49E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-2, 1, 11, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B8C0BA';
    ctx.beginPath();
    ctx.ellipse(8, 3, 5.5, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 이끼 패치
    ctx.fillStyle = '#62B85F';
    ctx.beginPath();
    ctx.ellipse(-4, -3, 6.5, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFencePiece(ctx: CanvasRenderingContext2D) {
    this.drawTinyShadow(ctx, 19, 4.5, 8);
    ctx.fillStyle = '#B87A45';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    // 가로 판자
    ctx.beginPath();
    ctx.roundRect(-17, -6, 34, 5, 2);
    ctx.roundRect(-17, 1, 34, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    // 세로 말뚝 2개
    ctx.fillStyle = '#CC8C52';
    ctx.beginPath();
    ctx.roundRect(-14, -13, 6, 21, 2.5);
    ctx.roundRect(8, -13, 6, 21, 2.5);
    ctx.fill();
    ctx.stroke();
  }

  private drawCandyCanePost(ctx: CanvasRenderingContext2D) {
    this.drawTinyShadow(ctx, 10, 4, 9);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-2, 8);
    ctx.lineTo(-2, -10);
    ctx.arc(4, -10, 6, Math.PI, 0, false);
    ctx.stroke();

    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 5.5;
    ctx.stroke();

    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 5.5;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private drawCreamMushroom(ctx: CanvasRenderingContext2D, variant: number) {
    this.drawTinyShadow(ctx, 13, 4.5, 7);
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(-4, -3, 8, 10);
    ctx.strokeRect(-4, -3, 8, 10);

    ctx.fillStyle = variant === 0 ? '#F472B6' : variant === 1 ? '#A78BFA' : '#67E8F9';
    ctx.beginPath();
    ctx.arc(0, -4, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(-4.5, -8, 2.2, 0, Math.PI * 2);
    ctx.arc(3.5, -9, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStarCandyPebble(ctx: CanvasRenderingContext2D, variant: number) {
    const colors = ['#FDE047', '#F9A8D4', '#7DD3FC'];
    const drawMiniStar = (cx: number, cy: number, r: number, col: string) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const ia = a + Math.PI / 5;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(ia) * r * 0.48, cy + Math.sin(ia) * r * 0.48);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawMiniStar(-6, 2, 6.5, colors[variant % 3]);
    drawMiniStar(6, -2, 5, colors[(variant + 1) % 3]);
    drawMiniStar(4, 6, 4.2, colors[(variant + 2) % 3]);
  }

  private drawGlowCrystalRock(
    ctx: CanvasRenderingContext2D,
    time: number,
    phase: number,
    variant: number,
  ) {
    const pulse = 0.65 + Math.sin(time * 2.5 + phase) * 0.25;
    this.drawTinyShadow(ctx, 16, 6, 7);

    const glowCol = variant === 0 ? '251, 146, 60' : '244, 63, 94';
    ctx.fillStyle = `rgba(${glowCol}, ${0.22 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -4, 19, 0, Math.PI * 2);
    ctx.fill();

    // 바위 받침
    ctx.fillStyle = '#574240';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 발광 수정 조각 2개
    ctx.fillStyle = variant === 0 ? '#FBBF24' : '#FB7185';
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(-9, -12);
    ctx.lineTo(-1, -16);
    ctx.lineTo(4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(2, 3);
    ctx.lineTo(6, -9);
    ctx.lineTo(11, -5);
    ctx.lineTo(8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawLavaCrackGlow(ctx: CanvasRenderingContext2D, time: number, phase: number) {
    const pulse = 0.6 + Math.sin(time * 3 + phase) * 0.3;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(249, 115, 22, ${0.42 * pulse})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.lineTo(-5, -2);
    ctx.lineTo(4, 3);
    ctx.lineTo(15, -4);
    ctx.stroke();

    ctx.strokeStyle = `rgba(254, 240, 138, ${0.82 * pulse})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  private drawBlockPillar(ctx: CanvasRenderingContext2D, variant: number) {
    this.drawTinyShadow(ctx, 13, 5, 8);
    const cols = ['#7DD3FC', '#F9A8D4', '#FDE047'];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;

    ctx.fillStyle = cols[variant % 3];
    ctx.beginPath();
    ctx.roundRect(-11, -2, 22, 10, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cols[(variant + 1) % 3];
    ctx.beginPath();
    ctx.roundRect(-8, -12, 16, 10, 3);
    ctx.fill();
    ctx.stroke();

    // 상단 별 점
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(0, -7, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStarFlagPost(
    ctx: CanvasRenderingContext2D,
    time: number,
    phase: number,
    variant: number,
  ) {
    const wave = Math.sin(time * 3.5 + phase) * 2.2;
    this.drawTinyShadow(ctx, 9, 4, 9);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(-4, -16);
    ctx.stroke();

    ctx.fillStyle = variant === 0 ? '#FF6B9D' : variant === 1 ? '#38BDF8' : '#A78BFA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -15);
    ctx.lineTo(13, -11 + wave);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFCF33';
    ctx.beginPath();
    ctx.arc(2, -10 + wave * 0.4, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStarBeacon(ctx: CanvasRenderingContext2D, time: number, phase: number) {
    const pulse = 0.7 + Math.sin(time * 2.8 + phase) * 0.25;
    this.drawTinyShadow(ctx, 12, 5, 8);

    ctx.fillStyle = `rgba(56, 189, 248, ${0.24 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -7, 17, 0, Math.PI * 2);
    ctx.fill();

    // 금속 받침
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 5, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 부유 마름모 크리스탈
    const bob = Math.sin(time * 3 + phase) * 2;
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.moveTo(0, -16 + bob);
    ctx.lineTo(6.5, -8 + bob);
    ctx.lineTo(0, 0 + bob);
    ctx.lineTo(-6.5, -8 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(0, -9 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawNebulaDust(
    ctx: CanvasRenderingContext2D,
    time: number,
    phase: number,
    variant: number,
  ) {
    const pulse = 0.55 + Math.sin(time * 1.8 + phase) * 0.25;
    ctx.save();
    ctx.globalAlpha = 0.28 * pulse;
    ctx.fillStyle = variant === 0 ? '#C084FC' : variant === 1 ? '#38BDF8' : '#F472B6';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 18, 9, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(6, -3, 11, 5.5, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.78 * pulse;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-8, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(8, 2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
