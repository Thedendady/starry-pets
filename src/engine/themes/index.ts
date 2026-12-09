import type { StageThemeId } from '../../types/game';
import { CandyForestThemeRenderer } from './candyForestTheme';
import { MeadowThemeRenderer } from './meadowTheme';
import { SpaceStationThemeRenderer } from './spaceStationTheme';
import { ToyCastleThemeRenderer } from './toyCastleTheme';
import { VolcanoCanyonThemeRenderer } from './volcanoCanyonTheme';
import type { AdventureThemeRenderer } from './themeTypes';

/** 스테이지 테마 ID에 맞는 전용 동화풍 2D Canvas 테마 렌더러 인스턴스 생성 */
export function createAdventureThemeRenderer(
  themeId: StageThemeId,
): AdventureThemeRenderer {
  switch (themeId) {
    case 'meadow':
      return new MeadowThemeRenderer();
    case 'toy_castle':
      return new ToyCastleThemeRenderer();
    case 'candy_forest':
      return new CandyForestThemeRenderer();
    case 'volcano_canyon':
      return new VolcanoCanyonThemeRenderer();
    case 'space_station':
      return new SpaceStationThemeRenderer();
  }
}

export * from './themeTypes';
export * from './themeAssetManifest';
export * from './craftPixPropsLayer';
