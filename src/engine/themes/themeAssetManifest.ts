import type { StageThemeId } from '../../types/game';
import type { ThemeExternalAssets } from './themeTypes';

/**
 * 외부 제작 고품질 PNG 에셋 경로 슬롯 정의
 *
 * 사용 방법:
 * - 추후 public/assets/adventure/<themeId>/ 폴더에 고품질 PNG 파일을 추가한 뒤
 *   아래 READY_ADVENTURE_THEME_ASSETS에 해당 경로를 활성화하면
 *   자동으로 지연 로딩되어 Canvas 기본 그래픽 대신 즉시 교체 적용된다.
 * - 파일이 등록되지 않았거나 네트워크/디코딩 로딩에 실패하면 404 낭비 없이
 *   현재 구현된 동화풍 2D Canvas 렌더러를 대체 그래픽으로 안전하게 유지한다.
 */
export interface ThemeExternalAssetUrls {
  groundTile?: string;
  crate?: string;
  rock?: string;
  pillar?: string;
  portal?: string;
  lobbyBanner?: string;
}

/** 권장 표준 저장 경로 규칙 (카탈로그 문서 및 향후 교체 기준) */
export const RECOMMENDED_ADVENTURE_ASSET_PATHS: Record<
  StageThemeId,
  Required<ThemeExternalAssetUrls>
> = {
  meadow: {
    groundTile: '/assets/adventure/meadow/ground_tile_meadow.png',
    crate: '/assets/adventure/meadow/obs_wood_crate.png',
    rock: '/assets/adventure/meadow/obs_moss_rock.png',
    pillar: '/assets/adventure/meadow/obs_mushroom_stump.png',
    portal: '/assets/adventure/meadow/portal_meadow.png',
    lobbyBanner: '/assets/adventure/meadow/lobby_banner_meadow.png',
  },
  toy_castle: {
    groundTile: '/assets/adventure/toy_castle/ground_tile_toy_castle.png',
    crate: '/assets/adventure/toy_castle/obs_gift_box.png',
    rock: '/assets/adventure/toy_castle/obs_wood_blocks.png',
    pillar: '/assets/adventure/toy_castle/obs_toy_tower.png',
    portal: '/assets/adventure/toy_castle/portal_toy_castle.png',
    lobbyBanner: '/assets/adventure/toy_castle/lobby_banner_toy_castle.png',
  },
  candy_forest: {
    groundTile: '/assets/adventure/candy_forest/ground_tile_candy_forest.png',
    crate: '/assets/adventure/candy_forest/obs_biscuit_box.png',
    rock: '/assets/adventure/candy_forest/obs_choco_rock.png',
    pillar: '/assets/adventure/candy_forest/obs_lollipop_pillar.png',
    portal: '/assets/adventure/candy_forest/portal_candy_forest.png',
    lobbyBanner: '/assets/adventure/candy_forest/lobby_banner_candy_forest.png',
  },
  volcano_canyon: {
    groundTile: '/assets/adventure/volcano_canyon/ground_tile_volcano_canyon.png',
    crate: '/assets/adventure/volcano_canyon/obs_supply_crate.png',
    rock: '/assets/adventure/volcano_canyon/obs_volcano_rock.png',
    pillar: '/assets/adventure/volcano_canyon/obs_crystal_pillar.png',
    portal: '/assets/adventure/volcano_canyon/portal_volcano_canyon.png',
    lobbyBanner: '/assets/adventure/volcano_canyon/lobby_banner_volcano_canyon.png',
  },
  space_station: {
    groundTile: '/assets/adventure/space_station/ground_tile_space_station.png',
    crate: '/assets/adventure/space_station/obs_space_capsule.png',
    rock: '/assets/adventure/space_station/obs_moon_meteor.png',
    pillar: '/assets/adventure/space_station/obs_energy_core.png',
    portal: '/assets/adventure/space_station/portal_space_station.png',
    lobbyBanner: '/assets/adventure/space_station/lobby_banner_space_station.png',
  },
};

/**
 * 실제 public/assets/adventure/ 에 준비 완료된 PNG 매니페스트.
 * (미제작 상태에서 불필요한 404 요청을 막기 위해 실제 배치된 파일만 등록한다.)
 */
export const READY_ADVENTURE_THEME_ASSETS: Partial<
  Record<StageThemeId, ThemeExternalAssetUrls>
> = {};

/** 테마별 로드된 이미지 캐시 (같은 테마 재입장 시 리소스 재사용) */
const assetCache = new Map<StageThemeId, ThemeExternalAssets>();

function createEmptyAssets(): ThemeExternalAssets {
  return {
    groundTileImg: null,
    groundTileLoaded: false,
    groundTilePattern: null,
    crateImg: null,
    crateLoaded: false,
    rockImg: null,
    rockLoaded: false,
    pillarImg: null,
    pillarLoaded: false,
    portalImg: null,
    portalLoaded: false,
  };
}

/**
 * 진입한 테마의 외부 PNG 에셋만 지연 로딩하고 재사용 캐시에 보관한다.
 * 로딩 실패 또는 미등록 시에도 예외 없이 Canvas 대체 그래픽으로 동작한다.
 */
export function acquireThemeExternalAssets(
  themeId: StageThemeId,
  ctx: CanvasRenderingContext2D,
): ThemeExternalAssets {
  const existing = assetCache.get(themeId);
  if (existing) {
    if (existing.groundTileLoaded && existing.groundTileImg && !existing.groundTilePattern) {
      existing.groundTilePattern = ctx.createPattern(existing.groundTileImg, 'repeat');
    }
    return existing;
  }

  const entry = createEmptyAssets();
  assetCache.set(themeId, entry);

  const urls = READY_ADVENTURE_THEME_ASSETS[themeId];
  if (!urls || typeof Image === 'undefined') {
    return entry;
  }

  const loadSlot = (
    url: string | undefined,
    onLoaded: (img: HTMLImageElement) => void,
  ) => {
    if (!url) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => onLoaded(img);
    img.onerror = () => {
      // 이미지 로딩 실패 시 안전하게 Canvas 대체 그래픽 유지
    };
    img.src = url;
  };

  loadSlot(urls.groundTile, (img) => {
    entry.groundTileImg = img;
    entry.groundTileLoaded = true;
    entry.groundTilePattern = ctx.createPattern(img, 'repeat');
  });
  loadSlot(urls.crate, (img) => {
    entry.crateImg = img;
    entry.crateLoaded = true;
  });
  loadSlot(urls.rock, (img) => {
    entry.rockImg = img;
    entry.rockLoaded = true;
  });
  loadSlot(urls.pillar, (img) => {
    entry.pillarImg = img;
    entry.pillarLoaded = true;
  });
  loadSlot(urls.portal, (img) => {
    entry.portalImg = img;
    entry.portalLoaded = true;
  });

  return entry;
}

/** 모험 로비 배너용 준비된 PNG URL 반환 (미준비 시 null → 테마 일러스트 카드 표시) */
export function getReadyLobbyBannerUrl(themeId: StageThemeId): string | null {
  return READY_ADVENTURE_THEME_ASSETS[themeId]?.lobbyBanner ?? null;
}
