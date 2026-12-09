import { createPortal } from 'react-dom';
import { Check, Eye, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  getDecorItemById,
  getThemeSetProgress,
} from '../../data/decorations';
import { useGameStore } from '../../store/useGameStore';
import type { DecorItem, OwnedPet, PlacedDecor } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { DecorIllustration } from './DecorIllustration';
import { PetIllustration } from './PetIllustration';

interface ThemeRoomPreviewModalProps {
  isOpen: boolean;
  /** 'shop-bg': 현재 방의 실제 펫·가구에 선택한 배경만 미리보기 / 'collection-full': 테마 4종 전체 완성 모습 보기 */
  mode: 'shop-bg' | 'collection-full';
  /** shop-bg 모드에서 미리 볼 배경 아이템 */
  themeItem?: DecorItem | null;
  /** collection-full 모드에서 미리 볼 테마 세트명 */
  setName?: string | null;
  onClose: () => void;
  onBuyTheme?: (item: DecorItem) => void;
  onEquipTheme?: (item: DecorItem) => void;
  onGoToShopSet?: (setName: string) => void;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/**
 * 상점 배경 미리보기 & 컬렉션 완성 방 미리보기 전용 최상위 Portal 모달
 * - 닫기 시 별·소유권·배치·저장 상태를 일절 변경하지 않는다.
 */
export function ThemeRoomPreviewModal({
  isOpen,
  mode,
  themeItem = null,
  setName = null,
  onClose,
  onBuyTheme,
  onEquipTheme,
  onGoToShopSet,
}: ThemeRoomPreviewModalProps) {
  const stars = useGameStore((s) => s.stars);
  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const pets = useGameStore((s) => s.pets);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const activeRoomPetIds = useGameStore((s) => s.activeRoomPetIds);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);

  if (!isOpen) return null;

  const progress = setName
    ? getThemeSetProgress(setName, ownedDecorIds)
    : themeItem?.setName
      ? getThemeSetProgress(themeItem.setName, ownedDecorIds)
      : null;

  const effectiveThemeItem: DecorItem =
    mode === 'collection-full' && progress?.themeItem
      ? progress.themeItem
      : themeItem ?? getDecorItemById(roomPlacement.theme) ?? getDecorItemById('theme-sunny-room')!;

  const floorMinY = effectiveThemeItem.floorMinY ?? 58;
  const floorMinX = effectiveThemeItem.floorMinX ?? 12;
  const floorMaxX = effectiveThemeItem.floorMaxX ?? 88;
  const hideWindow = Boolean(effectiveThemeItem.hasBuiltInWindow);

  // 미리보기 표시용 가구 배치 계산 (절대 store를 수정하지 않음)
  const previewBed: PlacedDecor | null =
    mode === 'collection-full' && progress
      ? (() => {
          const b = progress.furnitureItems.find((i) => i.category === 'bed');
          return b ? { id: b.id, x: b.x, y: b.y } : null;
        })()
      : roomPlacement.bed;

  const previewRug: PlacedDecor | null =
    mode === 'collection-full' && progress
      ? (() => {
          const r = progress.furnitureItems.find((i) => i.category === 'rug');
          return r ? { id: r.id, x: r.x, y: r.y } : null;
        })()
      : roomPlacement.rug;

  const previewToys: PlacedDecor[] =
    mode === 'collection-full' && progress
      ? progress.furnitureItems
          .filter((i) => i.category === 'toy')
          .map((t) => ({ id: t.id, x: t.x, y: t.y }))
      : roomPlacement.toys;

  const previewWindow: PlacedDecor | null =
    mode === 'collection-full' || hideWindow ? null : roomPlacement.window;
  const previewWalls: PlacedDecor[] =
    mode === 'collection-full' ? [] : roomPlacement.wallDecos;

  const adjustCoords = (p: PlacedDecor, cat: 'bed' | 'rug' | 'toy' | 'window' | 'wall') => {
    if (cat === 'window' || cat === 'wall') return { x: p.x, y: p.y };
    const minY = cat === 'rug' ? Math.max(66, floorMinY + 7) : Math.max(62, floorMinY + 5);
    return {
      x: clamp(p.x, floorMinX + 4, floorMaxX - 4),
      y: clamp(p.y, minY, 88),
    };
  };

  // 현재 프로필의 펫·알 표시
  const hatchedPets: OwnedPet[] = pets
    .filter((p) => p.stage !== 'egg' && activeRoomPetIds.includes(p.id))
    .slice(0, 3);
  const eggPet = pets.find((p) => p.stage === 'egg');
  const shownPets: OwnedPet[] = [...hatchedPets];
  if (eggPet && !shownPets.some((p) => p.id === eggPet.id)) shownPets.push(eggPet);
  if (shownPets.length === 0) shownPets.push(currentPet);

  const rugMeta = previewRug ? getDecorItemById(previewRug.id) : undefined;
  const rugPos = previewRug ? adjustCoords(previewRug, 'rug') : { x: 50, y: 76 };
  const eggAnchorX = clamp(
    rugPos.x + (rugMeta?.eggAnchorOffsetX ?? 0) * (rugMeta?.width ?? 38),
    14,
    86,
  );
  const eggAnchorY = clamp(
    rugPos.y + (rugMeta?.eggAnchorOffsetY ?? 0) * (rugMeta?.height ?? 18),
    58,
    88,
  );

  const isThemeOwned = ownedDecorIds.includes(effectiveThemeItem.id);
  const isThemeEquipped = roomPlacement.theme === effectiveThemeItem.id;
  const canAffordTheme = stars >= effectiveThemeItem.price;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-[#3D2314]/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-preview-modal-title"
      onClick={() => {
        playClickSound();
        onClose();
      }}
    >
      <div
        className="cartoon-card w-full max-w-[420px] max-h-[88dvh] flex flex-col bg-[#FFFDF7] overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div
          className="flex items-center justify-between border-b-[3px] border-[#3D2314] px-4 py-3 shrink-0"
          style={{ backgroundColor: progress?.meta.accentBg ?? '#FFE066' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-4 h-4 stroke-[2.6] text-[#3D2314] shrink-0" />
            <h2
              id="theme-preview-modal-title"
              className="text-sm sm:text-base font-extrabold text-[#3D2314] truncate font-display"
            >
              {mode === 'collection-full' && progress
                ? `${progress.meta.name} 완성 방 미리보기`
                : `${effectiveThemeItem.name} 방 미리보기`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onClose();
            }}
            aria-label="미리보기 닫기"
            className="cartoon-btn w-8 h-8 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314] shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* 본문 */}
        <div className="p-3.5 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* 4:3 실시간 미리보기 스테이지 */}
          <div className="relative w-full aspect-[4/3] rounded-2xl border-[3px] border-[#3D2314] overflow-hidden bg-[#FFF8E7] select-none">
            <div className="absolute inset-0">
              <DecorIllustration item={effectiveThemeItem} className="w-full h-full" eager />
            </div>

            {previewRug && (() => {
              const item = getDecorItemById(previewRug.id);
              if (!item) return null;
              const pos = adjustCoords(previewRug, 'rug');
              return (
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${item.width}%`, height: `${item.height}%`, zIndex: 8 }}
                >
                  <DecorIllustration item={item} className="w-full h-full" />
                </div>
              );
            })()}

            {previewWindow && (() => {
              const item = getDecorItemById(previewWindow.id);
              if (!item) return null;
              return (
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ left: `${previewWindow.x}%`, top: `${previewWindow.y}%`, width: `${item.width}%`, height: `${item.height}%`, zIndex: 12 }}
                >
                  <DecorIllustration item={item} className="w-full h-full" />
                </div>
              );
            })()}

            {previewWalls.map((w) => {
              const item = getDecorItemById(w.id);
              if (!item) return null;
              return (
                <div
                  key={w.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ left: `${w.x}%`, top: `${w.y}%`, width: `${item.width}%`, height: `${item.height}%`, zIndex: 13 }}
                >
                  <DecorIllustration item={item} className="w-full h-full" />
                </div>
              );
            })}

            {previewBed && (() => {
              const item = getDecorItemById(previewBed.id);
              if (!item) return null;
              const pos = adjustCoords(previewBed, 'bed');
              return (
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${item.width}%`, height: `${item.height}%`, zIndex: Math.round(20 + pos.y) }}
                >
                  <DecorIllustration item={item} className="w-full h-full" />
                </div>
              );
            })()}

            {previewToys.map((t) => {
              const item = getDecorItemById(t.id);
              if (!item) return null;
              const pos = adjustCoords(t, 'toy');
              return (
                <div
                  key={t.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${item.width}%`, height: `${item.height}%`, zIndex: Math.round(20 + pos.y) }}
                >
                  <DecorIllustration item={item} className="w-full h-full" />
                </div>
              );
            })}

            {/* 현재 프로필 펫 & 알 미리보기 */}
            {shownPets.map((pet, idx) => {
              const isEgg = pet.stage === 'egg';
              const px = isEgg ? eggAnchorX : clamp(38 + idx * 14, floorMinX + 6, floorMaxX - 6);
              const py = isEgg ? eggAnchorY : Math.max(floorMinY + 6, 76);
              const topPct = isEgg ? py + 1.5 : py + 8;
              return (
                <div
                  key={pet.id}
                  className="absolute -translate-x-1/2 -translate-y-full pointer-events-none"
                  style={{
                    left: `${px}%`,
                    top: `${topPct}%`,
                    width: '22%',
                    height: '29%',
                    zIndex: Math.round(20 + py),
                  }}
                >
                  <PetIllustration speciesId={pet.speciesId} stage={pet.stage} />
                </div>
              );
            })}

            <div className="absolute top-2 left-2 cartoon-badge bg-[#FFFDF7]/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#3D2314]">
              {mode === 'collection-full'
                ? '✨ 4종 전체 완성 모습 (미리보기)'
                : '👀 현재 내 펫·가구 그대로 미리보기'}
            </div>
          </div>

          <p className="text-[11px] font-bold text-[#7D5A44] text-center">
            {mode === 'collection-full'
              ? '미리보기를 닫아도 현재 별과 방 배치는 바뀌지 않아요.'
              : '닫기를 누르면 별·보유 목록·방 배치가 열기 전 그대로 유지돼요.'}
          </p>

          {/* 테마 세트 진행률 요약 (가구 세트 3/3 vs 테마 방 4/4 명확 구분) */}
          {progress && (
            <div className="cartoon-card-sm bg-[#FFF8E7] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                <span className="text-[#3D2314] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                  {progress.meta.name} 수집 현황
                </span>
                <div className="flex items-center gap-1">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] border border-[#3D2314] ${
                      progress.furnitureComplete
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-white text-[#6B4630]'
                    }`}
                  >
                    가구 {progress.furnitureOwned}/{progress.furnitureTotal}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] border border-[#3D2314]"
                    style={{
                      backgroundColor: progress.fullRoomComplete ? progress.meta.accentBg : '#FFFDF7',
                      color: progress.fullRoomComplete ? progress.meta.accentText : '#6B4630',
                    }}
                  >
                    테마 방 {progress.totalOwned}/{progress.totalCount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {progress.allItems.map((it) => {
                  const owned = ownedDecorIds.includes(it.id);
                  return (
                    <div
                      key={it.id}
                      className={`rounded-xl border-[1.5px] p-1.5 text-center ${
                        owned
                          ? 'border-[#3D2314] bg-[#FFFDF7]'
                          : 'border-[#D6CBB8] bg-[#F7F1E5] opacity-80'
                      }`}
                    >
                      <div className="w-full h-9 flex items-center justify-center overflow-hidden rounded-lg">
                        <DecorIllustration item={it} className="w-full h-full" />
                      </div>
                      <div className="text-[9px] font-extrabold text-[#3D2314] truncate mt-1">
                        {it.category === 'theme' ? '전용 배경' : it.name}
                      </div>
                      <div className="text-[8.5px] font-bold text-[#7D5A44]">
                        {owned ? '보유 ✓' : `${it.price}★`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 하단 액션 버튼 */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onClose();
              }}
              className="cartoon-btn bg-[#FFF8E7] text-[#3D2314] py-2.5 text-xs font-extrabold"
            >
              닫기
            </button>

            {mode === 'shop-bg' ? (
              isThemeOwned ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipTheme?.(effectiveThemeItem);
                    onClose();
                  }}
                  className={`cartoon-btn py-2.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
                    isThemeEquipped ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#4CC9F0] text-[#3D2314]'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  {isThemeEquipped ? '현재 사용 중' : '바로 적용하기'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onBuyTheme?.(effectiveThemeItem);
                  }}
                  className={`cartoon-btn py-2.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
                    canAffordTheme ? 'bg-[#FFCF33] text-[#3D2314]' : 'bg-[#E5DFD0] text-[#8E83A3]'
                  }`}
                >
                  <img src="/assets/items/star_coin.webp" alt="별" className="w-4 h-4 object-contain" />
                  {effectiveThemeItem.price}별 구매하기
                </button>
              )
            ) : progress?.fullRoomComplete ? (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  progress.allItems.forEach((it) => {
                    if (ownedDecorIds.includes(it.id)) equipDecorItem(it.id);
                  });
                  onClose();
                }}
                className="cartoon-btn bg-[#52E082] text-[#3D2314] py-2.5 text-xs font-extrabold flex items-center justify-center gap-1"
              >
                <Sparkles className="w-4 h-4" />
                4종 한 번에 꾸미기
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  if (progress && onGoToShopSet) {
                    onGoToShopSet(progress.meta.name);
                  }
                  onClose();
                }}
                className="cartoon-btn bg-[#FFE066] text-[#3D2314] py-2.5 text-xs font-extrabold flex items-center justify-center gap-1"
              >
                <ShoppingBag className="w-4 h-4" />
                상점에서 모으기
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
