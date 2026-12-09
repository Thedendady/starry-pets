import {
  MEADOW_MAX_AMBIENT_MOTES,
  buildMeadowRoomDecor,
  createMeadowGrassPattern,
  drawMeadowArenaWorld,
  drawMeadowObstacle,
  updateAndDrawMeadowAmbience,
  type MeadowRoomDecor,
} from '../meadowThemeRenderer';
import { acquireThemeExternalAssets } from './themeAssetManifest';
import {
  tryDrawExternalObstaclePng,
  type AdventureThemeRenderer,
  type ArenaBounds,
  type DoorBounds,
  type ThemeExternalAssets,
  type ThemeObstacleView,
  type ThemePortalView,
  type ThemeRenderContext,
} from './themeTypes';

/**
 * 푸른 초원(meadow) 테마 렌더러
 * - 기존 meadowThemeRenderer.ts의 모든 구현과 성능 최적화를 100% 보존한다.
 * - 외부 고품질 PNG 에셋이 준비되면 자동으로 교체하고, 미준비/실패 시 기존 Canvas 그래픽을 유지한다.
 */
export class MeadowThemeRenderer implements AdventureThemeRenderer {
  public readonly themeId = 'meadow' as const;
  private grassPattern: CanvasPattern | null = null;
  private decor: MeadowRoomDecor | null = null;
  private externalAssets: ThemeExternalAssets | null = null;

  public init(ctx: CanvasRenderingContext2D): void {
    this.grassPattern = createMeadowGrassPattern(ctx);
    this.externalAssets = acquireThemeExternalAssets('meadow', ctx);
  }

  public buildRoom(
    arena: ArenaBounds,
    door: DoorBounds,
    obstacles: ThemeObstacleView[],
    roomIndex: number,
    worldW: number,
    worldH: number,
  ): void {
    this.decor = buildMeadowRoomDecor(
      arena,
      door,
      obstacles,
      roomIndex,
      worldW,
      worldH,
    );
  }

  public drawWorld(ctx: CanvasRenderingContext2D, rc: ThemeRenderContext): void {
    if (!this.decor) return;
    const activePattern =
      this.externalAssets?.groundTilePattern ?? this.grassPattern;
    drawMeadowArenaWorld(ctx, {
      arena: rc.arena,
      door: rc.door,
      camX: rc.camX,
      camY: rc.camY,
      visibleW: rc.visibleW,
      visibleH: rc.visibleH,
      doorOpen: rc.doorOpen,
      ink: rc.ink,
      time: rc.time,
      grassPattern: activePattern,
      decor: this.decor,
      isVisible: rc.isVisible,
    });
  }

  public drawObstacle(
    ctx: CanvasRenderingContext2D,
    o: ThemeObstacleView,
    ink: string,
  ): void {
    if (this.externalAssets && tryDrawExternalObstaclePng(ctx, o, this.externalAssets)) {
      return;
    }
    drawMeadowObstacle(ctx, o, ink);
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
      const glowR = r + 10 + Math.sin(pulse) * 5;
      // 부드러운 연두·황금 빛 원반 (매 프레임 gradient 최소화)
      ctx.fillStyle = active
        ? 'rgba(134, 239, 172, 0.34)'
        : 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = active ? '#BBF7D0' : '#CBD5E1';
      ctx.strokeStyle = active ? '#22C55E' : '#64748B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 꽃잎·덩굴 회전 장식 링
      ctx.save();
      ctx.rotate(time * 0.9);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        ctx.fillStyle = i % 2 === 0 ? '#52C44B' : '#FFE066';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * (r + 2),
          Math.sin(a) * (r + 2),
          6.5,
          4,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // 내부 회전 점선
      ctx.save();
      ctx.rotate(-pulse * 0.5);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    const label = active ? '🌿 초원 포털' : '🔒 포털 대기';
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
    updateAndDrawMeadowAmbience(ctx, this.decor.motes, {
      arena: rc.arena,
      dt,
      time: rc.time,
      perfScale,
      isVisible: rc.isVisible,
    });
  }

  public getStats() {
    return {
      propsTotal: this.decor?.props.length ?? 0,
      borderTotal: this.decor?.canopies.length ?? 0,
      ambientCap: MEADOW_MAX_AMBIENT_MOTES,
    };
  }
}
