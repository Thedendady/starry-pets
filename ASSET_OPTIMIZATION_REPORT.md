# Starry Pets 게임 에셋 WebP 일괄 최적화 보고서 (`ASSET_OPTIMIZATION_REPORT.md`)

- **작성일:** 2026-12-09
- **대상 경로:** `C:\Users\jb201\OneDrive\바탕 화면\starry-pets`
- **작업 범위:** 기존 `public/assets/` 하위 5개 폴더(`rooms`, `pets`, `furniture`, `monsters`, `items`) 총 **136개 PNG → WebP 일괄 변환**, `src/` 참조 경로 `.webp` 전환, `starry-pets-storage-v4`(persist v12) 세이브 호환 보정, 검증 통과 후 중복 PNG 136개 정리
- **보존·제외 준수:**
  - `art/` 원본 폴더(20개 PNG), `public/audio/`(영어 MP3 388개 + 메타 JSON 388개), `public/icon-192.png`, `public/icon-512.png`, `public/manifest.json` **100% 무수정 보존**
  - V7 기능 구현 및 신규 보스 이미지 등록 제외
  - 패키지 설치(`npm install`), `git commit`, `git push`, 외부 배포 미실행

---

## 1. 폴더별 변환 수량 및 최적화 전후 용량 비교

기설치된 `sharp` (`^0.35.6`) 기반 신규 스크립트 [scripts/optimize-assets.mjs](file:///c:/Users/jb201/OneDrive/바탕%20화면/starry-pets/scripts/optimize-assets.mjs)를 작성·실행하여 모든 출력 파일의 크기(`> 0B`), `sharp().metadata()` 정상 디코딩, 원본 확대 방지(`withoutEnlargement: true`), 알파 채널 보존(`hasAlpha`)을 전수 검증했습니다.

| 폴더 (`public/assets/`) | 변환 수 | 리사이즈·품질 규칙 | 최적화 전 (PNG) | 최적화 후 (WebP) | 절감 용량 | 절감률 | 알파 채널 보존 |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **`rooms`** | `13` | 최대 가로 `1280px` (4:3 및 기존 `1200×896` 유지), `quality: 86`, `effort: 6` | `28.42 MB` (`29,802,036 B`) | **`1.12 MB`** (`1,174,858 B`) | `-27.30 MB` | **`-96.1%`** | 불투명 대상 |
| **`pets`** | `21` | 최대 `512×512` (`fit: inside`), `quality: 84`, `alphaQuality: 92`, `effort: 6` | `34.08 MB` (`35,738,842 B`) | **`0.74 MB`** (`774,538 B`) | `-33.34 MB` | **`-97.8%`** | **`21/21` (100%)** |
| **`furniture`** | `58` | 최대 `512×512` (`fit: inside`), `quality: 84`, `alphaQuality: 92`, `effort: 6` | `56.32 MB` (`59,054,434 B`) | **`1.94 MB`** (`2,029,976 B`) | `-54.38 MB` | **`-96.6%`** | **`58/58` (100%)** |
| **`monsters`** | `14` | 최대 `512×512` (`fit: inside`), `quality: 84`, `alphaQuality: 92`, `effort: 6` | `27.24 MB` (`28,559,563 B`) | **`0.63 MB`** (`656,320 B`) | `-26.61 MB` | **`-97.7%`** | **`14/14` (100%)** |
| **`items`** | `30` | `512×512`(2종) / `256×256`(28종) (`fit: inside`), `quality: 84`, `alphaQuality: 92`, `effort: 6` | `42.30 MB` (`44,359,926 B`) | **`0.63 MB`** (`655,554 B`) | `-41.68 MB` | **`-98.5%`** | **`30/30` (100%)** |
| **전체 합계** | **`136`** | - | **`188.36 MB`** (`197,514,801 B`) | **`5.05 MB`** (`5,291,246 B`) | **`-183.32 MB`** | **`-97.3%`** | **`123/123` (100%)** |

### 방 배경(`rooms/`) 13종 변환 상세
- **기존 대형 방 5종 (`2400×1792 → 1280×956`):** `bg_candy.webp` (`41.9 KB`, `-99.2%`), `bg_forest.webp` (`38.7 KB`, `-99.1%`), `bg_ocean.webp` (`38.6 KB`, `-99.2%`), `bg_pastel.webp` (`32.6 KB`, `-99.3%`), `bg_space.webp` (`43.1 KB`, `-98.9%`)
- **기존 `1200×896` 방 3종 (`1200×896` 유지):** `bg_forest_night.webp` (`83.9 KB`, `-94.6%`), `bg_spring_garden.webp` (`42.0 KB`, `-96.2%`), `bg_winter_snow.webp` (`68.7 KB`, `-94.1%`)
- **신규 5대 테마 방 배경 (`1200×896` 유지):**
  - `bg_theme_moonlight.webp`: `496.2 KB → 166.0 KB` (`-66.6%`)
  - `bg_theme_acorn.webp`: `457.5 KB → 143.6 KB` (`-68.6%`)
  - `bg_theme_coral.webp`: `475.7 KB → 155.3 KB` (`-67.4%`)
  - `bg_theme_strawberry.webp`: `386.0 KB → 110.3 KB` (`-71.4%`)
  - `bg_theme_firefly_library.webp`: `503.5 KB → 182.7 KB` (`-63.7%`)

---

## 2. `items/` 30종 256px / 512px 구분 적용 내역

실제 소스코드(`ShopTab.tsx`, `GiftBoxModal.tsx`, `AdventureEngine.ts`, `TopBar.tsx`, `RoomStage.tsx`, `RoomTab.tsx`, `ShowcaseModal.tsx`, `BattleCanvas.tsx`, `gears.ts`)에서 렌더링되는 최대 CSS/Canvas 표시 크기를 전수 조사하여 3× Retina 선명도를 확보할 수 있도록 구분 적용했습니다.

| 해상도 기준 | 수량 | 적용 파일 목록 | 적용 근거 |
| :--- | :---: | :--- | :--- |
| **최대 `512×512`** | **2종** | `gift_box.webp`, `loot_chest.webp` | `gift_box`는 상점·개봉 모달에서 `128×128px`(`w-32 h-32`) 대형 카드로 표시, `loot_chest`는 2D 전투 캔버스 스테이지 위 대형 보상 상자로 렌더링 |
| **최대 `256×256`** | **28종** | `star_coin.webp`, `food_snack.webp`, `food_feast.webp`, `trophy_bronze.webp`, `trophy_silver.webp`, `trophy_gold.webp`, `acc_cape_hero.webp`, `acc_ribbon.webp`, `acc_sunglasses.webp`, `acc_wizard_hat.webp`, `gear_hat_{cosmic,dragon,frost,knight,mecha,venom}.webp`, `gear_cape_{forest,frost,galaxy,lightning,mecha,venom}.webp`, `gear_charm_{clover,cosmic,frost,mecha,shield,venom}.webp` | 상단 HUD·버튼·장비 카드·트로피 슬롯(`14~68px` CSS) 전용 아이콘으로 `256px`에서 3.7× 이상 고해상도 유지 |

---

## 3. 수정·추가된 파일 목록 및 PWA 캐시 점검

### 신규 생성 스크립트 (1개)
- `scripts/optimize-assets.mjs` (`sharp` 기반 일괄 변환·검증 및 `--clean-png-only` 중복 PNG 정리 지원)

### `.webp` 경로 전환 및 세이브 보정 수정 소스 (16개)
- **데이터·스토어·엔진 (5개):**
  - `src/data/decorations.ts` (70개 `imageUrl` `.png → .webp`)
  - `src/data/gears.ts` (48개 `assetPath`/폴백 `.png → .webp` + `getGearIconUrl()` 구경로 자동 보정)
  - `src/data/pets.ts` (`getPetImageUrl()` 3개 반환 템플릿 `.webp` 전환)
  - `src/data/stages.ts` (10개 보스 `imageUrl` `.webp` 전환)
  - `src/engine/AdventureEngine.ts` (9개 일반 몹 + `loot_chest` 총 10개 경로 `.webp` 전환)
  - `src/store/useGameStore.ts` (`normalizeEquipmentAssetPaths()` 추가 — `sanitizePersistedState()` 및 `persist.merge()`에서 구세이브 `.png` 보정)
- **UI 컴포넌트 (10개):**
  - `src/components/adventure/BattleCanvas.tsx` (트로피 3종)
  - `src/components/layout/TopBar.tsx` (`star_coin.webp`)
  - `src/components/room/DecorIllustration.tsx` (`DEFAULT_FALLBACK_ROOM_URL` `bg_pastel.webp`)
  - `src/components/room/RoomStage.tsx` (`shelf_trophy.webp`, `food_feast.webp`, `food_snack.webp`)
  - `src/components/room/RoomTab.tsx` (`food_snack.webp`, `food_feast.webp`)
  - `src/components/room/ShowcaseModal.tsx` (트로피 3종)
  - `src/components/room/ThemeRoomPreviewModal.tsx` (`star_coin.webp`)
  - `src/components/shop/GiftBoxModal.tsx` (`gift_box.webp`, `star_coin.webp`)
  - `src/components/shop/ShopTab.tsx` (`star_coin.webp`, `gift_box.webp`, `food_snack.webp`, `food_feast.webp`)
  - `src/components/study/StudyTab.tsx` (`star_coin.webp`)

*(참고: `src/engine/themes/themeAssetManifest.ts`의 `/assets/adventure/.../*.png`는 아직 실물 에셋이 없는 미래 선택형 오버라이드 경로이므로 이번 5개 폴더 범위에서 제외하여 무수정 유지함.)*

### `vite.config.ts` PWA 캐시 호환성 확인
- **`globIgnores`:** `['audio/**', 'assets/**/*.{png,jpg,jpeg,webp,gif,svg,mp3,wav}']` — `.webp`가 이미 프리캐시 제외 대상에 포함되어 있어 앱 셸 프리캐시 비대화 없음.
- **`runtimeCaching` (`starry-pets-assets`):** `url.pathname.startsWith('/assets/') && /\.(?:png|jpe?g|webp|gif|svg)$/i.test(url.pathname)` (`CacheFirst`, 최대 600개, 90일) — `.webp` 자동 런타임 캐싱 정상 지원 확인(수정 불필요).

---

## 4. 세이브 데이터(`starry-pets-storage-v4`, `persist` v12) 호환성 확인

| 저장 필드 | 저장 방식 | 호환성 조치 및 검증 결과 |
| :--- | :---: | :--- |
| `ownedDecorIds`, `roomPlacement` | **ID 매핑** | `decorations.ts`에서 ID → `.webp`로 자동 해석 (기존 세이브 100% 호환) |
| `pets`, `adultPetFigures`, `activeRoomPetIds` | **종 ID(`speciesId`) 매핑** | `getPetImageUrl()`이 `.webp` 반환 (기존 세이브 100% 호환) |
| `stageProgress` | **스테이지 번호 매핑** | `stages.ts`에서 `.webp` 반환 (기존 세이브 100% 호환) |
| **`equipmentInventory[].assetPath`** | **예외: 경로 문자열 직접 저장** | `useGameStore.ts`의 `normalizeEquipmentAssetPaths()`를 `sanitizePersistedState()`(JSON 복원·Supabase 복원·프로필 전환·`migrate`)와 `persist.merge()`(동일 v12 즉시 하이드레이션 + `profileSnapshots` 내부 포함) 양쪽에 적용하고, `gears.ts`의 `getGearIconUrl()`에서도 `.png → .webp` 2중 정규화 추가. 실제 구세이브 `.png` 장비(`gear_hat_knight.png`, `acc_cape_hero.png`, 커스텀 `gear_charm_clover.png`) 복원 시 `.webp`로 자동 보정됨을 단위 테스트와 브라우저 실화면에서 모두 검증 완료. |

---

## 5. 빌드·테스트·브라우저 404 검증 결과

### ① 빌드 및 자동화 테스트
| 검증 항목 | 실행 명령 | 결과 | 상세 |
| :--- | :--- | :---: | :--- |
| **최종 프로덕션 빌드** | `npm.cmd run build` (PNG 정리 후 재실행) | **통과 (`exit 0`)** | TypeScript·Vite 오류 및 청크 경고 **0건** (`12.87s`), PWA precache **`22 entries (1,299.93 KiB)`**, `dist/assets/` 내 `.webp` 136개 / `.png` **0개** 확인 |
| **영어 음원 388개 무결성** | `node scripts/test-english-audio.mjs` | **통과** | 600문항 제출 전·해설·재도전 정책, 고유 대본 `388/388(100%)` 승인·MP3 무결성(`5.11 MB`) 유지 확인 |
| **정적 경로·v12 세이브 검증** | `scratch/verify-webp-migration.mjs` | **통과** | `src/` 내 114개 고유 `/assets/*.webp` 참조 실물 파일 100% 일치, 잔존 `.png` 0건, 7종 펫×전 단계 `.webp` 확인, v12 `.png` 장비 자동 보정 및 `art/`(20 PNG)·`public/icon-*.png` 보존 확인 |
| **1~3단계 스토어 회귀** | `scratch/test-all-stages.mjs` | **통과** | `ALL_STAGES_1_2_3_TESTS_PASSED` |

### ② 로컬 프리뷰 브라우저 실화면 및 404 검증 (`http://127.0.0.1:4181/`)
- **1차 검증 (PC `1280×800` & 모바일 뷰포트 `390×844`):**
  - `내 방` (신규 테마 5종 순환 + 기존 `햇살 파스텔 방` + 가구 + 펫 7종), `명예 진열장` (성체 7종 + 보스 트로피 3종), `상점` (`선물 상자` 개봉·`먹이`·`방 꾸미기`), `모험` 로비(구세이브 `.png` 장비 `.webp` 보정 확인) 및 Stage 1 `푸른 초원` 실시간 전투 화면 전수 확인.
  - **결과:** 콘솔 오류 **`0건`**, `/assets/` 404 요청 **`0건`**, 깨진 이미지(`naturalWidth === 0`) **`0건`**, 모바일 `390×844` 가로 넘침 없음(`bodyWidth=390`).
- **2차 검증 (중복 PNG 136개 완전 삭제 및 재빌드 후 `1280×800` 재검증):**
  - `public/assets/`와 `dist/assets/`에 `.png`가 0개인 상태에서 캐시 초기화·재접속 후 `내 방`(21장), `상점·선물상자·방 꾸미기`(26장), `모험 로비·장비·실시간 전투`(20장) 재확인.
  - **결과:** 404 **`0건`**, 깨진 이미지 **`0건`**, 콘솔 오류 **`0건`**.
- **미검증 항목:** 데스크톱 브라우저의 모바일 뷰포트(`390×844`) 기준 검증이며, 실제 iOS/Android 스마트폰 실기기에서의 네트워크 로딩 속도 및 체감 메모리는 별도 실기기 확인이 필요합니다.

### ③ 대표 검증 스크린샷 경로
- PC `1280×800` 내 방 (달빛 천문대 + 펫 7종): `C:\Users\jb201\.gemini\antigravity\brain\1aa3d05b-6a43-4de8-aaf2-fb108ce07672\browser_sandbox\screenshots\step_14_shot_1_webp_room_pc.png`
- PC `1280×800` 명예 진열장 (성체 7종 + 스피노 알): `C:\Users\jb201\.gemini\antigravity\brain\1aa3d05b-6a43-4de8-aaf2-fb108ce07672\browser_sandbox\screenshots\step_20_shot_1_webp_showcase_pc.png`
- PC `1280×800` 선물 상자 개봉 결과: `C:\Users\jb201\.gemini\antigravity\brain\1aa3d05b-6a43-4de8-aaf2-fb108ce07672\browser_sandbox\screenshots\step_24_shot_1_webp_shop_giftbox_pc.png`
- PC `1280×800` 일반 모험 Stage 1 전투: `C:\Users\jb201\.gemini\antigravity\brain\1aa3d05b-6a43-4de8-aaf2-fb108ce07672\browser_sandbox\screenshots\step_30_shot_1_webp_adventure_pc.png`
- 모바일 `390×844` 내 방: `C:\Users\jb201\.gemini\antigravity\brain\1aa3d05b-6a43-4de8-aaf2-fb108ce07672\browser_sandbox\screenshots\step_34_shot_1_webp_room_mobile_390.png`
- 모바일 `390×844` 상점: `C:\Users\jb201\.gemini\antigravity\brain\1aa3d05b-6a43-4de8-aaf2-fb108ce07672\browser_sandbox\screenshots\step_41_shot_1_webp_shop_mobile_390_recheck.png`
