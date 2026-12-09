# Starry Pets 테마 방 배경 5종 적용 및 Phase C 시각 개선 보고서

- **작성일:** 2026-12-09
- **대상 프로젝트:** `C:\Users\jb201\OneDrive\바탕 화면\starry-pets`
- **작업 범위:**
  1. 준비된 5대 테마 방 전용 배경(`bg_theme_*.png`) 5종 최적화 적용, 상점 400별 직접 구매·미리보기·컬렉션 `3/3 vs 4/4` 연동, 러그·알·바닥·창문 실화면 검증 및 표시 보정
  2. Phase C 시각 개선(① 선물 상자 4단계 개봉 연출·단일 차감 보호·`바로 내 방에 놓기`, ② 명예 진열장 원목 선반·뱃지 도감 신규 1회 `NEW! ✨` 스티커, ③ 학습 2연속 정답 별빛 콤보 리본·펫 응원·따뜻한 오답 격려)
- **제약 준수:** 원본 이미지 5종 무수정 보존, 패키지 추가·업데이트 0건, 기존 파일 삭제 0건, Git 커밋·푸시·외부 배포 미실행, Phase B 5대 모험 월드 변경사항 100% 보존, 테스트 전용 로컬 격리(`http://127.0.0.1:4180/`, Supabase 미연결).

---

## 1. 작업 전 안전 백업 및 무결성 검증

Phase B 미커밋 변경 파일과 원본 테마 배경 5종을 포함한 작업 전 상태를 프로젝트 외부 경로에 타임스탬프 백업으로 보존하고, 압축 해제 재검증으로 누락 0건을 확인했습니다.

| 항목 | 내용 |
| :--- | :--- |
| **백업 ZIP 경로** | `C:\Users\jb201\.gemini\antigravity\brain\f84f412e-ac8d-45f1-9805-d7ebc47a7130\scratch\backup-pre-room-theme-phase-c-20261209-061548\starry-pets-pre-phase-c-20261209-061548.zip` |
| **크기 / 항목 수** | `60,744,524 bytes` (`57.93 MB`) / `90`개 엔트리 |
| **SHA-256** | `6316CC7BFAF54AECF247785E8F2C0CF527521360D16E41ECE6B9C33A46E8CFFA` |
| **재열람 무결성 확인** | Phase B 변경 파일(`AdventureEngine.ts`, `src/engine/themes/*`, `AdventureThemePreview.tsx`, `GRAPHICS_RENEWAL_PHASE_B_REPORT.md` 등) + 배경 원본 5종(`art/*/bg_theme_*.png`) 포함 확인 (`MISSING=0`) |

---

## 2. 테마 방 배경 5종 최적화 및 전후 비교

원본 5종(`1448×1086`, 정확한 4:3 비율)을 직접 열람해 구도·창문 위치·바닥 경계를 확인했습니다. 별도 패키지 설치 없이 Windows 내장 `.NET System.Drawing`(고품질 바이큐빅 리샘플링 `1200×900` 후 상·하 2px 대칭 크롭으로 `1200×896`, 가로세로 왜곡 및 주요 장식 손실 0%)과 Node.js 내장 `zlib` 기반 256색 Median-Cut + 가중 Floyd-Steinberg 불투명 PNG-8 인코더로 게임용 사본을 생성했습니다.

| 테마명 | 원본 경로 | 게임용 사본 경로 (`public/`) | 원본 해상도·용량 | 게임용 해상도·용량 | 절감률 | 비고 |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **달빛 천문대** | `art/moonlight-observatory/bg_theme_moonlight.png` | `public/assets/rooms/bg_theme_moonlight.png` | `1448×1086` · `1,917.0 KB` (`1,963,026 B`) | `1200×896` · **`496.2 KB`** (`508,152 B`) | -74.1% | 목표 범위(400~900KB) 충족, 불투명 PNG |
| **도토리 우체국** | `art/acorn-post/bg_theme_acorn.png` | `public/assets/rooms/bg_theme_acorn.png` | `1448×1086` · `2,051.9 KB` (`2,101,198 B`) | `1200×896` · **`457.5 KB`** (`468,505 B`) | -77.7% | 목표 범위 충족, 불투명 PNG |
| **산호 조개마을** | `art/coral-cove/bg_theme_coral.png` | `public/assets/rooms/bg_theme_coral.png` | `1448×1086` · `1,817.3 KB` (`1,860,930 B`) | `1200×896` · **`475.7 KB`** (`487,136 B`) | -73.8% | 목표 범위 충족, 불투명 PNG |
| **딸기 빵집** | `art/strawberry-bakery/bg_theme_strawberry.png` | `public/assets/rooms/bg_theme_strawberry.png` | `1448×1086` · `1,739.2 KB` (`1,780,964 B`) | `1200×896` · **`386.0 KB`** (`395,218 B`) | -77.8% | 목표 하한(400KB)보다 **14.0KB 작음** — 파스텔 핑크 벽면·타일의 매끄러운 단색 영역 압축 효율이 높아 동일 화질(256색)에서 더 가볍게 압축됨 |
| **반딧불 서재** | `art/firefly-library/bg_theme_firefly_library.png` | `public/assets/rooms/bg_theme_firefly_library.png` | `1448×1086` · `1,994.2 KB` (`2,042,088 B`) | `1200×896` · **`503.5 KB`** (`515,613 B`) | -74.8% | 목표 범위 충족, 불투명 PNG |
| **합계** | 5종 원본 보존 | 5종 신규 추가 | `9,519.7 KB` (`9.30 MB`) | **`2,319.0 KB`** (`2.26 MB`) | **-75.6%** | 5종 모두 `tRNS` 투명 청크 없음, `1200×896` 일치 |

---

## 3. 꾸미기 수량·가격 및 선물 상자 구성 전후 비교

작업 전 실제 `src/data/decorations.ts`와 `src/store/useGameStore.ts`의 기준값을 전수 확인한 결과 기존 문서 기준값과 정확히 일치했습니다.

| 구분 | 적용 전 (실측) | 적용 후 (실측) | 변화·보존 여부 |
| :--- | :---: | :---: | :--- |
| **총 꾸미기 아이템 수 (`DECOR_ITEMS`)** | **66종** (방 테마 8 + 침대 12 + 창문 6 + 러그 12 + 장난감 20 + 벽장식 8) | **71종** (방 테마 13 + 기존 가구 58) | +5종 (신규 테마 방 배경 5종, 기존 가구 15종 중복 등록 없음) |
| **신규 테마 방 배경 가격** | - | 각 **400★** (5종 합계 **2,000★**) | 상점 `방 꾸미기 > 방 테마`에서 개별 상시 직접 구매 |
| **선물 상자 추첨 풀 (`GIFT_BOX_POOL`)** | **47종** | **47종** | **100% 보존** (`excludeFromGiftBox: true`, 300회 무작위 추첨 검증에서 신규 배경 0회 출현) |
| **선물 상자 가격 (`GIFT_BOX_PRICE`)** | **100★** | **100★** | **100% 보존** |
| **중복 환급 (`GIFT_BOX_DUPLICATE_REFUND`)** | **30★** | **30★** | **100% 보존** |
| **수집 진행률 구분** | 가구 3/3 표시 | **가구 세트 `3/3`** vs **테마 방 `4/4`** 분리 | 프로필별 보유 상태 기준 계산, 다른 테마 가구와 자유 혼용 가능 |
| **4/4 최초 완성 연출** | 없음 | 프로필별 **최초 1회** 테마 프레임 + 축하 카드 | `celebratedThemeRoomSets`에 기록되어 새로고침·재진입 시 미반복, 별·능력치 보너스 미추가 |

### 신규 추가된 배경 아이템 5종 명세

| 아이템 ID | 표시 이름 | 세트명 (`setName`) | 가격 | 자체 창문 숨김 | 바닥 표시 보정 (`floorMinY / X`) | 전용 환경 효과 (절제형·애니메이션 감소 대응) |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `theme-moonlight-observatory` | 달빛 천문대 배경 | 달빛 천문대 | 400★ | `hasBuiltInWindow: true` | `y ≥ 66%`, `x: 13~87%` | 은은한 별빛 반짝임 |
| `theme-acorn-post` | 도토리 우체국 배경 | 도토리 우체국 | 400★ | `hasBuiltInWindow: true` | `y ≥ 69%`, `x: 11~89%` | 부드러운 햇살 + 떠다니는 나뭇잎 |
| `theme-coral-cove` | 산호 조개마을 배경 | 산호 조개마을 | 400★ | `hasBuiltInWindow: true` | `y ≥ 63%`, `x: 14~86%` | 투명 물방울 + 바닥 잔물결 쉬머(`animate-water-ripple`) |
| `theme-strawberry-bakery` | 딸기 빵집 배경 | 딸기 빵집 | 400★ | `hasBuiltInWindow: true` | `y ≥ 67%`, `x: 10~90%` | 작은 하트 + 크림빛 반짝임 |
| `theme-firefly-library` | 반딧불 서재 배경 | 반딧불 서재 | 400★ | `hasBuiltInWindow: true` | `y ≥ 64%`, `x: 14~86%` | 반딧불 입자 + 독서등 따뜻한 불빛 글로우 |

---

## 4. 배치 보정, 러그·알 정렬, 로딩 및 폴백 처리

1. **자체 창문 중복 방지 및 기존 창문 100% 복원 (`RoomStage.tsx`)**
   - 신규 배경 5종은 일러스트 자체에 테마 창문이 그려져 있어 `hasBuiltInWindow: true`일 때만 **표시 단계에서 `roomPlacement.window` 오버레이를 숨깁니다.**
   - 저장 데이터(`roomPlacement.window`) 자체는 절대 지우지 않으므로 `햇살 파스텔 방` 등 일반 방으로 돌아오면 기존 창문(`window-sunny-wood` 또는 `무지개 아치 창문` 등)이 원래 위치에 즉시 복원됩니다.
2. **배경별 바닥선 접지 및 펫 이동 영역 보정 (`RoomStage.tsx`)**
   - 5종 배경마다 벽·바닥 경계선이 다르므로(`63%~69%`), 해당 테마가 활성화된 동안에만 **표시용 바닥 최소 Y(`floorMinY`)와 좌우 여백(`floorMinX~floorMaxX`)**으로 침대·러그·바닥 소품과 펫 자율 이동 영역을 클램프해 가구가 벽에 뜨거나 펫이 창문 위를 걷지 않도록 처리했습니다.
   - 기존 저장 좌표(`roomPlacement`)를 덮어쓰지 않아 기본 방 복귀 시 원래 좌표가 그대로 유지됩니다.
3. **러그 5종과 펫 알 접지점 연동 검증**
   - `public/assets/furniture/rug_*.png` 5종의 불투명 픽셀 바운딩 박스와 중심 오프셋을 픽셀 단위로 계측하고(`10px` 균일 여백, 중심 편차 `-0.002~-0.004`), `decorations.ts`의 `eggAnchorOffsetX/Y`와 `RoomStage.tsx`의 표시 보정 러그 좌표를 `computeEggPositions`에 동기화했습니다.
   - 실제 브라우저에서 러그를 좌우로 `-62.67px` 드래그했을 때 알이 `-62.66px` 함께 이동하고 새로고침 후에도 동일 좌표로 복원됨을 확인했습니다.
4. **지연 로딩 & 폴백 처리 (`DecorIllustration.tsx`)**
   - 현재 장착된 활성 방 배경만 `eager`(`loading="eager"`)로 즉시 불러오고, 상점·도감·서랍 내 비활성 배경 이미지는 `loading="lazy"`로 필요 시 로드합니다.
   - 테마 배경 이미지 로딩 실패 시 1차로 기본 방(`/assets/rooms/bg_pastel.png`)을 표시하고, 2차 실패 시 SVG 폴백(`FallbackThemeSvg`)으로 안전하게 렌더링합니다.
5. **실시간 미리보기 무부작용 보장 (`ThemeRoomPreviewModal.tsx`)**
   - 상점 배경 카드의 `내 방 미리보기`는 현재 프로필의 실제 펫·배치 가구 위에 후보 배경만 가상 합성하고, 컬렉션 `0/4~4/4` 미리보기는 4종 완성 구성을 보여줍니다. 모달을 닫아도 별·보유 목록·방 배치·저장이 열기 전 상태와 100% 동일하게 유지됩니다.

---

## 5. Phase C 시각 개선 구현 요약

### ① 상점 선물 상자 (`src/components/shop/GiftBoxModal.tsx`, `src/components/shop/ShopTab.tsx`)
- **4단계 짧은 개봉 연출 (약 1.18초):** `shaking`(420ms 흔들림) → `untying`(380ms 리본 풀림 `animate-ribbon-untie`) → `opening`(380ms 뚜껑 열림 `animate-lid-pop` + 황금빛 아우라·별 폭죽) → `revealed`(아이템 공개).
- **건너뛰기 및 접근성:** 연출 중 `연출 건너뛰기` 버튼 제공, `prefers-reduced-motion: reduce` 설정 시 즉시 결과 단계로 전환.
- **명확한 결과 구분 및 동선:** `NEW! 새 아이템`과 `중복 · +30별 환급` 배지·안내 카드 분리, 신규 방 아이템 획득 시 **`바로 내 방에 놓기`** 버튼으로 즉시 장착 후 `내 방` 탭 이동 연결(`상점에 머물며 방에 장착만 하기` 보조 버튼 함께 제공).
- **단일 차감·추첨·지급 보호:** `ShopTab`의 동기 락(`giftOpenLockRef`)과 `GiftBoxModal`의 `openSeq`별 1회 공개 가드(`revealedSeqRef`) 및 타이머 일괄 정리로 연속 탭·연출 건너뛰기·모달 닫기·탭 전환·새로고침 시에도 1회 구매에 차감·추첨·지급/환급이 정확히 1회만 처리됨.

### ② 명예 진열장 & 뱃지 도감 (`src/components/room/ShowcaseModal.tsx`, `src/components/room/BadgeCollectionModal.tsx`)
- **따뜻한 원목 선반 진열대 (`ShowcaseModal.tsx`):** 성체 펫 영구 피규어(7종, 3열 선반)와 모험 보스 피규어 & 동/은/금 트로피(10스테이지, 2열 선반)를 따뜻한 원목 선반 프레임 + 받침대 그림자로 재구성하고, 보유(`보유` / 트로피 등급·클리어 횟수)와 미보유(`목표` / `모을 목표` 점선 실루엣) 대비를 강화. 미확인 신규 뱃지가 있을 때 `뱃지 도감` 탭 버튼에 `NEW` 표시.
- **신규 달성 뱃지 1회 `NEW! ✨` 스티커 (`BadgeCollectionModal.tsx`):** `seenUnlockedBadgeIds` + `markBadgesSeen`을 프로필 단위로 저장하여 도감을 처음 열 때만 미확인 신규 뱃지에 짧은 `NEW! ✨` 스티커(`animate-sticker-pop`)와 상단 알림 배너를 표시하고 즉시 확인 처리. 도감을 닫았다 다시 열거나 새로고침해도 연출이 반복되지 않으며, 기존 v12 레거시 저장본의 기존 달성 뱃지는 로드 시 자동 확인 처리해 오작동 방지. 기존 9개 필터·획득일·달성 조건·보상 별·진행 바 100% 보존.

### ③ 학습 피드백 (`src/components/study/StudyTab.tsx`)
- **연속 정답 별빛 콤보 리본 & 펫 응원:** 세트 내 연속 정답 수(`sessionCombo`)를 추적해 2연속 정답 이상 시 기존 피드백 카드 최상단에 짧은 별빛 콤보 리본(`✨ N연속 정답! 별빛 콤보 반짝! xN`)을 표시하고, 대표 펫 미니 일러스트와 응원 문구 노출.
- **따뜻한 오답 격려:** 오답 시 대표 펫 미니 일러스트와 따뜻한 재도전 격려 문구 + 기존 세트 마지막 오답 복습 보상 안내 유지.
- **가림·밀림 및 기존 로직 보존:** 문제·보기 영역 미가림, `다음 문제` 버튼 위치 고정, 가상 키보드 열림 시 컴팩트 모드 유지, 기존 1,800문항·정답·난이도·별 지급 공식·영어 제출 전 정답 노출 방지·문제 전환 시 `stopSpeech()` 100% 보존.

### 전역 안전성 (`src/index.css`, `src/components/room/RoomStage.tsx`, `src/components/room/RoomTab.tsx`)
- `@media (prefers-reduced-motion: reduce)` 전역 대응 추가.
- 모든 장식 파티클·빛 효과에 `pointer-events-none` 적용.
- 최상위 Portal 모달(`z-[9999]`)이 열려 있을 때 `RoomStage`에 `isModalOpen`을 전달해 모달 뒤 가구 드래그를 차단.

---

## 6. 변경 및 추가 파일 목록

### 테마 방 배경 5종 및 Phase C 관련 수정·신규 파일
- **신규 에셋 (5종):**
  - `public/assets/rooms/bg_theme_moonlight.png`
  - `public/assets/rooms/bg_theme_acorn.png`
  - `public/assets/rooms/bg_theme_coral.png`
  - `public/assets/rooms/bg_theme_strawberry.png`
  - `public/assets/rooms/bg_theme_firefly_library.png`
- **신규 컴포넌트 (1종):**
  - `src/components/room/ThemeRoomPreviewModal.tsx` (상점 실시간 배경 미리보기 & 컬렉션 4/4 완성 미리보기 모달)
- **수정 소스 (12종):**
  - `src/types/game.ts` (`DecorItem` 표시 보정 필드, `GameState` 선택 필드 `celebratedThemeRoomSets`, `seenUnlockedBadgeIds`)
  - `src/data/decorations.ts` (신규 배경 5종 등록, `getThemeSetProgress` `3/3 vs 4/4` 분리, `GIFT_BOX_POOL` 47종 보존)
  - `src/store/useGameStore.ts` (프로필별 `celebratedThemeRoomSets`/`seenUnlockedBadgeIds` 저장·마이그레이션·액션 추가, `starry-pets-storage-v4` v12 호환 유지)
  - `src/index.css` (전역 `prefers-reduced-motion`, Phase C 키프레임 `ribbon-untie`, `lid-pop-open`, `sticker-pop`, `water-ripple-shimmer`)
  - `src/components/room/DecorIllustration.tsx` (`eager`/`lazy` 로딩 제어 및 기본 방·SVG 2단계 폴백)
  - `src/components/room/RoomStage.tsx` (`isModalOpen` 드래그 차단, 자체 창문 숨김, 테마 바닥선 접지·펫 이동 보정, 러그-알 동기화, 5대 테마 환경 효과, `4/4` vs `3/3` 배지·프레임)
  - `src/components/room/DecoDrawer.tsx` (`0/4~4/4` 컬렉션 표시 및 `ThemeRoomPreviewModal` 연동)
  - `src/components/room/RoomTab.tsx` (최초 1회 `4/4` 축하 카드, 컬렉션 4/4 미리보기 모달 연결, `isModalOpen` 전달)
  - `src/components/shop/ShopTab.tsx` (배경 카드 `내 방 미리보기` 연결, `giftOpenLockRef` 동기 중복 클릭 차단)
  - `src/components/shop/GiftBoxModal.tsx` (Phase C ① 4단계 개봉 연출, `연출 건너뛰기`, `바로 내 방에 놓기`, 단일 공개 보호)
  - `src/components/room/ShowcaseModal.tsx` (Phase C ② 원목 선반 피규어·트로피 진열대, 보유/목표 대비, 미확인 뱃지 `NEW` 배지)
  - `src/components/room/BadgeCollectionModal.tsx` (Phase C ② 신규 뱃지 1회 `NEW! ✨` 스티커 팝, 재오픈 미반복)
  - `src/components/study/StudyTab.tsx` (Phase C ③ 2연속 정답 별빛 콤보 리본, 펫 응원, 따뜻한 오답 격려)

*(기존 Phase B 미커밋 파일인 `AdventureTab.tsx`, `BattleCanvas.tsx`, `AdventureEngine.ts`, `AdventureThemePreview.tsx`, `src/engine/themes/*`, `GRAPHICS_RENEWAL_PHASE_B_REPORT.md`는 수정 없이 그대로 보존했습니다.)*

---

## 7. 빌드·회귀 테스트 및 브라우저 실화면 검증 결과

### ① 프로덕션 빌드 (`npm.cmd run build`)
- **결과:** **통과 (`exit 0`, TypeScript 오류 0건, Vite 빌드 오류 0건)**
- **빌드 시간:** `11.84s`
- **PWA precache:** `22 entries (1299.09 KiB)` (`dist/sw.js`, `dist/workbox-3c74349a.js` 생성 완료)

### ② 자동화 회귀·무결성 테스트 결과

| 테스트 항목 | 실행 스크립트 | 결과 | 상세 확인 내용 |
| :--- | :--- | :---: | :--- |
| **영어 음원 388개 무결성** | `node scripts/test-english-audio.mjs` | **통과** | 600문항 제출 전·해설·재도전 정책, 고유 대본 `388/388(100%)` 승인·MP3 프레임 무결성(최소 `11,232B`, 총 `5.11MB`) 통과 |
| **1~3단계 통합 스토어 회귀** | `scratch/test-all-stages.mjs` | **통과** | SW 업데이트 보류, 치트 격리, 프로필 분리, 퀴즈 이어하기, 다음 날 오답 3문제 복습, 7일 리포트 전체 통과 (`ALL_STAGES_1_2_3_TESTS_PASSED`) |
| **테마 배경 5종 & Phase C 통합** | `scratch/test-room-theme-phase-c.mjs` | **통과** | 총 71종 / 상자 풀 47종 / 100★·30★ / 5종 배경 400★(합 2,000★)·PNG `1200×896` 불투명 검증 / `3/3 vs 4/4` / TestA·TestB 2프로필 구매·잔액 부족·중복 구매·격리 / 창문·좌표 복원 / 300회 선물 상자 추첨(신규 배경 0건) / 레거시 v12 JSON 백업·복원(`seenUnlockedBadgeIds` 자동 시딩) 통과 (`ROOM_THEME_AND_PHASE_C_TESTS_PASSED`) |
| **구버전 가구 15종 전용 테스트** | `scratch/test-decor-15.mjs` | **기대값 구버전(66종)** | 과거 작업 시 작성된 스크립트 87행이 총 수량을 `66`으로 고정 비교(`71 !== 66`)하여 중단됨. 신규 배경 5종 반영 후 71종 기준 전수 검증은 위 `test-room-theme-phase-c.mjs`에서 통과 확인 |

### ③ 브라우저 실화면 검증 결과 (`http://127.0.0.1:4180/`, 콘솔 오류 0건)

| 검증 영역 | 검증 내용 및 실측 결과 |
| :--- | :--- |
| **5개 테마 완성 방 배치** | 달빛 천문대·도토리 우체국·산호 조개마을·딸기 빵집·반딧불 서재 5종 모두 배경·침대·러그·소품·펫·알이 한 화면에서 자연스럽게 접지되며 자체 창문 중복 0건 확인 |
| **러그 드래그·알 연동·새로고침** | 러그를 `-62.67px` 이동 시 알이 `-62.66px` 동일하게 추종했고 새로고침 후에도 위치 유지 확인 |
| **상점 미리보기·구매·4/4 축하·프로필 격리** | TestA에서 `내 방 미리보기` 닫기 후 별(`1,200★`)·`3/4` 변화 없음 확인 → `400★` 구매(`800★`) 후 `4/4` 축하 카드 1회 노출, 새로고침 후 미반복 확인 → TestB는 `150★`·`0/4` 격리 및 잔액 부족 구매 차단 확인 |
| **기본 방 복귀 시 창문·좌표 복원** | `반딧불 서재 배경` → `햇살 파스텔 방` 전환 시 저장된 창문(`무지개 아치 창문`) 재표시, 배지 `4/4 → 3/3` 자동 전환, 가구 4종 좌표 유지 확인 |
| **Phase C ① 선물 상자** | `1,700★`에서 1회 개봉 → `창문 · NEW! 새 아이템 (무지개 아치 창문)` 획득, 단일 차감(`-100★`) + `인테리어 새싹` 뱃지 보상(`+15★`) = `1,615★` 확인, `바로 내 방에 놓기` 클릭 시 모달 종료 및 `내 방` 즉시 장착·이동 확인 |
| **Phase C ② 진열장·뱃지 도감** | 원목 선반 펫 피규어(2/7)·보스 트로피(Lv.1 금·Lv.2 은·Lv.3 동, Lv.4~10 목표 슬롯) 확인; 신규 달성 뱃지 최초 열람 시 `NEW! ✨` 스티커+배너 표시(`true`), 닫고 재진입 시 미반복(`false`) 확인 |
| **Phase C ③ 학습 피드백** | 영어 1단계 Q1 정답(`+5별 · 펫 +8 EXP`)·펫 응원 확인, 수학 1단계 Q1·Q2 연속 정답 시 `2연속 정답! 별빛 콤보 반짝! x2` 리본 + 펫 응원 확인, Q3 의도적 오답 시 따뜻한 재도전 격려 카드 확인(문제·보기 미가림, `다음 문제` 버튼 고정) |
| **뷰포트별 레이아웃 (데스크톱 브라우저)** | **PC `1280×800`**, **모바일 크기 `390×844`**, **모바일 크기 `360×800`** 모두 가로 넘침 없음(`overflowX: false`, `scrollWidth === innerWidth`) 및 헤더·본문·하단 탭 버튼 겹침 0건(`[]`) 확인 |

---

## 8. 미검증 항목 (실제 휴대폰 하드웨어 vs 브라우저 뷰포트 구분)

- **실제 스마트폰(iOS Safari / Android Chrome / TWA 실기기) 실측 미검증:** 이번 검증은 데스크톱 브라우저의 `1280×800`, `390×844`, `360×800` 뷰포트에서 수행했습니다. 실제 휴대폰 터치 드래그 감도, 모바일 OS 가상 키보드 팝업 시 `visualViewport` 높이 변화, 실제 모바일 GPU에서의 5대 테마 환경 효과 및 Phase B 5대 모험 맵 FPS/발열은 실기기 테스트가 별도로 필요합니다.
- **운영 Supabase 실클라우드 동기화 미검증:** 요청 제약에 따라 로컬 프리뷰(`isSupabaseConfigured === false`) 환경에서 운영 DB와 완전 격리하여 검증했으며, 실제 Supabase 클라우드 업서트·충돌 복원은 운영 환경에서 별도 확인이 필요합니다.
- **Phase B 전투 벤치마크 재측정 생략:** Phase B 모험 전투 엔진(`AdventureEngine.ts`, `src/engine/themes/*`)은 본 작업에서 수정하지 않았으므로 기존 `GRAPHICS_RENEWAL_PHASE_B_REPORT.md`의 실측 수치가 그대로 유효하며, 1단계 `푸른 초원` 진입·이동·복귀 정상 동작만 회귀 확인했습니다.
- **선물 상자 `연출 건너뛰기` 버튼 실클릭 타임라인:** 코드상 1~3단계(`1.18초`) 내 `연출 건너뛰기` 클릭 및 `prefers-reduced-motion` 즉시 공개를 구현하고 정적·스토어 단일 차감을 검증했으나, 브라우저 자동화 캡처에서는 결과 공개 시점(`phase_c_giftbox_result`)을 우선 검증했습니다.

---

## 9. 대표 검증 스크린샷 경로

### 5대 테마 완성 방 (배경·침대·러그·소품·펫·알 배치)
1. **달빛 천문대 (`4/4`):**
   `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_183_shot_1_theme_room_moonlight.png`
2. **도토리 우체국 (`4/4`):**
   `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_183_shot_2_theme_room_acorn.png`
3. **산호 조개마을 (`4/4`):**
   `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_185_shot_1_theme_room_coral.png`
4. **딸기 빵집 (`4/4`):**
   `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_187_shot_1_theme_room_strawberry.png`
5. **반딧불 서재 (`4/4`):**
   `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_189_shot_1_theme_room_firefly.png`

### 러그 이동·상점 미리보기·기본 방 복귀·모바일 뷰포트
- **러그 좌우 이동 후 알 추종 & 새로고침 유지:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_193_shot_1_theme_room_rug_moved.png`
- **상점 배경 실시간 미리보기 모달:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_201_shot_1_shop_bg_preview.png`
- **기본 방(`햇살 파스텔 방`) 복귀 시 창문·좌표 복원:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_338_shot_1_bg_switch_back_sunny.png`
- **모바일 뷰포트 `390×844` (`반딧불 서재 4/4`):**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_351_shot_1_theme_room_390.png`
- **모바일 뷰포트 `360×800` (`반딧불 서재 4/4`):**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_351_shot_2_theme_room_360.png`

### Phase C 대표 화면 (선물 상자 · 진열장 · 뱃지 도감 · 학습 피드백)
- **① 상점 선물 상자 결과 & `바로 내 방에 놓기`:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_336_shot_1_phase_c_giftbox_result.png`
- **② 명예 진열장 원목 선반 (성체 펫 피규어 & 보스 트로피):**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_282_shot_1_phase_c_showcase.png`
- **② 뱃지 도감 신규 달성 1회 `NEW! ✨` 스티커:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_288_shot_1_phase_c_badges_new_sticker.png`
- **③ 학습 2연속 정답 별빛 콤보 리본 & 펫 응원:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_344_shot_1_phase_c_study_combo.png`
- **③ 학습 오답 시 따뜻한 재도전 격려 & 펫 응원:**
  `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_346_shot_1_phase_c_study_wrong.png`
