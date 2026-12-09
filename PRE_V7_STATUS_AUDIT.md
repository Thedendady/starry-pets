# Starry Pets V7 착수 전 최신 현황 전수 감사 리포트 (`PRE_V7_STATUS_AUDIT.md`)

- **문서 기준일:** 2026-12-09
- **대상 경로:** `C:\Users\jb201\OneDrive\바탕 화면\starry-pets`
- **점검 방식:** 실제 소스코드·에셋 파일·Git 이력·`vite.config.ts`·`package.json`·`npm.cmd run build` 출력 직접 실측 (읽기 전용 점검, 소스·에셋·설정 무수정)

---

## 1. Git 상태 및 V6 적용 완료 여부

### 1-1. 브랜치 및 최근 커밋 10개 (`git log -n 10`)
- **현재 브랜치:** `main`
- **HEAD 커밋:** `6175444` (2026-12-09)

| 순서 | 커밋 해시 | 날짜 | 커밋 메시지 |
| :---: | :---: | :---: | :--- |
| 1 | `6175444` | 2026-12-09 | V6 그래픽 리뉴얼: 내 방 메인 콘텐츠 강화, UI 디자인 통일, 푸른 초원 모험 맵 및 전투 이펙트 개선, 성능 최적화 |
| 2 | `6b94595` | 2026-12-08 | 1~3단계 구현: 백업 격리·충돌감지, 퀴즈 이어하기·다음날 오답복습, 프로필 분리·7일 리포트 |
| 3 | `c1728d2` | 2026-12-08 | 1~3단계 구현: 백업 격리·충돌감지, 퀴즈 이어하기·다음날 오답복습, 프로필 분리·7일 리포트 |
| 4 | `d0446b9` | 2026-12-07 | Supabase 백업 테이블 및 컬럼 스키마 매핑 수정 |
| 5 | `29be113` | 2026-12-07 | 학부모 설정창 하단 앱 버전 및 서비스 워커 상태 표시 추가 |
| 6 | `77f9557` | 2026-12-07 | PWA 서비스 워커 자동 업데이트 감지 및 즉시 새로고침 기능 추가 |
| 7 | `476f583` | 2026-12-07 | 튜토리얼 말풍선 잘림 수정 및 영어 MP3 캐시 갱신 반영 |
| 8 | `23cd648` | 2026-12-07 | 튜토리얼 안내 말풍선 모바일 화면 잘림 수정 및 6단계 최신본 반영 |
| 9 | `3a2c1f4` | 2026-12-07 | 영어 발음·느리게 재생 배속 수정 및 장비 강화 체험 포함 6단계 튜토리얼 완성 |
| 10 | `2ea6c77` | 2026-12-07 | 스타팅 아기 펫 선택 및 기본 아이템·장비 자동 선물 6단계 튜토리얼 추가 |

### 1-2. 미커밋 변경 파일 목록 (`git status --short`)
Phase B(나머지 4개 모험 월드 확장) + 테마 방 배경 5종 적용 + Phase C(선물 상자·진열장·뱃지·학습 피드백) 작업이 로컬 작업 트리에 반영된 상태(미커밋)입니다.

- **수정 (`M`, 16개):**
  - 모험·전투: `src/components/adventure/AdventureTab.tsx`, `src/components/adventure/BattleCanvas.tsx`, `src/engine/AdventureEngine.ts`
  - 방·상점·학습: `src/components/room/BadgeCollectionModal.tsx`, `src/components/room/DecoDrawer.tsx`, `src/components/room/DecorIllustration.tsx`, `src/components/room/RoomStage.tsx`, `src/components/room/RoomTab.tsx`, `src/components/room/ShowcaseModal.tsx`, `src/components/shop/GiftBoxModal.tsx`, `src/components/shop/ShopTab.tsx`, `src/components/study/StudyTab.tsx`
  - 데이터·스토어·스타일: `src/data/decorations.ts`, `src/index.css`, `src/store/useGameStore.ts`, `src/types/game.ts`
- **신규 미추적 (`??`):**
  - 보고서: `GRAPHICS_RENEWAL_PHASE_B_REPORT.md`, `ROOM_THEME_UPDATE_REPORT.md` (존재 확인)
  - 테마 방 배경 원본 5종: `art/{acorn-post,coral-cove,firefly-library,moonlight-observatory,strawberry-bakery}/bg_theme_*.png`
  - 테마 방 배경 게임용 5종: `public/assets/rooms/bg_theme_{acorn,coral,firefly_library,moonlight,strawberry}.png`
  - 신규 소스: `src/components/adventure/AdventureThemePreview.tsx`, `src/components/room/ThemeRoomPreviewModal.tsx`, `src/engine/themes/` (`candyForestTheme.ts`, `index.ts`, `meadowTheme.ts`, `spaceStationTheme.ts`, `themeAssetManifest.ts`, `themeTypes.ts`, `toyCastleTheme.ts`, `volcanoCanyonTheme.ts`)

### 1-3. V6 구현 반영 실측 확인
- **`ROOM_THEME_UPDATE_REPORT.md` 존재 여부:** 프로젝트 루트에 존재 확인 (`2026-12-09` 작성).
- **신규 테마 방 배경 5종 파일 실측 (PNG IHDR 헤더·디스크 크기 직접 확인):**

| 테마명 | 아이템 ID | 실제 게임용 경로 | 포맷 (투명 청크) | 해상도 | 파일 용량 | 상점 가격 | 선물 상자 제외 |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| 달빛 천문대 | `theme-moonlight-observatory` | `public/assets/rooms/bg_theme_moonlight.png` | PNG-8 불투명 (`colorType=3`, `tRNS` 없음) | `1200×896` | `508,152 B` (`496.2 KB`) | `400★` | `excludeFromGiftBox: true` |
| 도토리 우체국 | `theme-acorn-post` | `public/assets/rooms/bg_theme_acorn.png` | PNG-8 불투명 (`colorType=3`, `tRNS` 없음) | `1200×896` | `468,505 B` (`457.5 KB`) | `400★` | `excludeFromGiftBox: true` |
| 산호 조개마을 | `theme-coral-cove` | `public/assets/rooms/bg_theme_coral.png` | PNG-8 불투명 (`colorType=3`, `tRNS` 없음) | `1200×896` | `487,136 B` (`475.7 KB`) | `400★` | `excludeFromGiftBox: true` |
| 딸기 빵집 | `theme-strawberry-bakery` | `public/assets/rooms/bg_theme_strawberry.png` | PNG-8 불투명 (`colorType=3`, `tRNS` 없음) | `1200×896` | `395,218 B` (`386.0 KB`) | `400★` | `excludeFromGiftBox: true` |
| 반딧불 서재 | `theme-firefly-library` | `public/assets/rooms/bg_theme_firefly_library.png` | PNG-8 불투명 (`colorType=3`, `tRNS` 없음) | `1200×896` | `515,613 B` (`503.5 KB`) | `400★` | `excludeFromGiftBox: true` |

- **방 꾸미기 최신 수량 (`src/data/decorations.ts` 실측):**
  - 전체 `DECOR_ITEMS`: **71종** 반영 완료 (`theme` 13, `bed` 12, `window` 6, `rug` 12, `toy` 20, `wall` 8; 기존 66종 + 신규 배경 5종).
  - 신규 배경 5종 모두 상점 `400★` 직구(합계 `2,000★`), `GIFT_BOX_POOL` **47종** 그대로 유지(`GIFT_BOX_PRICE = 100★`, `GIFT_BOX_DUPLICATE_REFUND = 30★`).
- **3/3 · 4/4 컬렉션, 원근 메타데이터, 환경 애니메이션 구현 상태:**
  - `getThemeSetProgress()` (`src/data/decorations.ts`)로 `가구 세트 3/3`과 `테마 방 4/4` 분리 집계, `ThemeRoomPreviewModal.tsx`에서 상점 실시간 미리보기·컬렉션 4/4 완성 미리보기 제공, `RoomTab.tsx`에서 최초 `4/4` 달성 시 프로필별 1회 축하 카드(`celebratedThemeRoomSets`) 표시.
  - 배경별 원근·창문 메타데이터(`hasBuiltInWindow: true`, `floorMinY`, `floorMinX`, `floorMaxX`)가 5종 모두에 정의되어 `RoomStage.tsx`에서 표시 단계에만 기존 창문 오버레이 숨김 및 바닥/펫 이동 범위 보정 적용(원본 `roomPlacement` 저장 좌표 보존).
  - 테마별 환경 애니메이션(달빛 별빛, 도토리 햇살·나뭇잎, 산호 물방울·물결, 딸기 하트·크림 반짝임, 반딧불 불빛·입자) 및 `src/index.css` 전역 `@media (prefers-reduced-motion: reduce)` 대응 구현 완료.
- **상태 저장 키 및 `persist` 버전 (`src/store/useGameStore.ts`):**
  - 메인 저장 키: **`starry-pets-storage-v4`**
  - Zustand `persist` 버전: **`version: 12`**
  - 보조 스토리지 키: `starry-pets-backup-meta-v2` (오프라인 클라우드 백업 메타), `starry-pets-sb-auth` (Supabase Anonymous Auth 세션)

---

## 2. 일반 모험·전투 엔진·경제 공식 정밀 추출 (V7 밸런스 보정용)

### 2-1. 일반 모험 구조·입장 규칙·클리어 보상
- **맵·방 구성 (`src/engine/AdventureEngine.ts`):**
  - 논리 뷰포트 `400×520`, 카메라 줌 `0.68` (`VISIBLE_W ≈ 588.2`, `VISIBLE_H ≈ 764.7`), 월드 `2000×2600` (25배 대형 맵).
  - **총 4개 방 (`roomIndex: 1 ~ 4`):**
    - **방 1~3 (일반 방):** 방당 총 몬스터 수 `baseEnemyCount + (room - 1) * 3`마리 (초기 `min(34, ceil(total * 0.65))`마리 스폰 + 나머지 35%는 `enemies.length < 28` 조건에서 3.6초 간격 최대 6마리씩 시야 외곽 웨이브 증원). 장애물 26개(`crate`/`rock`/`pillar`; `crate` 파괴 시 24% 확률 하트 드롭). 일반 몹 처치 시 9% 확률 하트 드롭.
    - **방 4 (보스 방):** 보스 1체 + 호위 몬스터 `min(10, 2 + floor(stage / 2))`마리. 장애물 16개.
- **입장 규칙 (`src/store/useGameStore.ts`):**
  - **하루 첫 모험 1회 무료 (`0★`), 2회차부터 `50★`** (`ADVENTURE_TICKET_PRICE = 50`).
  - 알(`egg`) 상태 펫은 출전 불가. 학부모 설정 `dailyAdventureLimit`은 첫 무료 판에도 동일하게 적용.
- **클리어 시 직접 별 보상:** **없음 (`0★`)**. `completeAdventureVictory()`는 직접 별을 지급하지 않으며, **신규 모험 뱃지 달성 시에만** 해당 뱃지의 `rewardStars`가 지급됨.
  - 주요 클리어 보상: **장비 드롭(4~5개/판)**, 보스 피규어 해금(10슬롯 순환), 보스 트로피 승급(`1회 동 / 3회 은 / 5회 금`), 다음 스테이지 해금(`currentStage + 1`, 내부 상한 `9,999`).

### 2-2. 모험 강화(시너지) 카드 풀 (20종 전체 목록)
- **출현 규칙 (`src/engine/types.ts`):** 방 1~3 클리어 시 20종 중 무작위 3택 1 제시. 카드 등급 확률은 **일반(1.0x) 60% / 희귀(1.5x) 28% / 레어(2.2x) 12%**.

| # | ID | 카드명 | 일반 (`common`) | 희귀 (`rare`) | 레어 (`legend`) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `bounce` | 벽 튕김 탄환 | 벽 튕김 `2회` (`max`) | 벽 튕김 `3회` | 벽 튕김 `5회` |
| 2 | `pierce` | 관통 별빛샷 | 적 관통 부여 | 관통 + `baseAttack ×1.20` | 관통 + `baseAttack ×1.45` |
| 3 | `homing` | 유도 별탄 | 유도 회전율 `5.5` | 유도 회전율 `8.0` | 유도 회전율 `11.5` |
| 4 | `freeze` | 빙결 얼음탄 | 둔화 `1.8초` | 둔화 `2.8초` | 둔화 `4.0초` |
| 5 | `lightning` | 번개 연쇄 | `2연쇄`, `×0.55` 피해 | `4연쇄`, `×0.75` 피해 | `6연쇄`, `×1.10` 피해 |
| 6 | `orbit` | 회전 궤도탄 | 구슬 `+2개` 누적 | 구슬 `+3개` 누적 | 구슬 `+5개` 누적 |
| 7 | `multishot` | 탄환 추가 발사 | 동시 발사 `+1발` 누적 | 동시 발사 `+2발` 누적 | 동시 발사 `+3발` 누적 |
| 8 | `atkUp` | 공격력 강화 | `baseAttack ×1.22` | `baseAttack ×1.35` | `baseAttack ×1.55` |
| 9 | `aspdUp` | 연사 속도 폭주 | `attackInterval / 1.20` (하한 `0.09s`) | `attackInterval / 1.32` | `attackInterval / 1.50` |
| 10 | `healUp` | 체력 회복 + 강화 | `maxHp +22` & `30%` 회복 | `maxHp +40` & `45%` 회복 | `maxHp +70` & `70%` 회복 |
| 11 | `explosive` | 폭발 별탄 | 광역 폭발 `×0.45` | 광역 폭발 `×0.75` | 광역 폭발 `×1.15` |
| 12 | `split3` | 분산 파편탄 | 적중 시 `2갈래` 분열 | 적중 시 `3갈래` 분열 | 적중 시 `5갈래` 분열 |
| 13 | `vampire` | 흡혈 별빛 | 처치 시 체력 `+3` 누적 | 처치 시 체력 `+6` 누적 | 처치 시 체력 `+11` 누적 |
| 14 | `giantBullet` | 거대화 탄환 | 크기 `+0.3` (상한 `2.2`), `baseAttack ×1.25` | 크기 `+0.5`, `baseAttack ×1.375` (`1+0.25×1.5`) | 크기 `+0.8`, `baseAttack ×1.55` (`1+0.25×2.2`) |
| 15 | `critPower` | 치명타 극대화 | 치확 `+10%`, 치피 `+0.30` | 치확 `+16%`, 치피 `+0.50` | 치확 `+24%`, 치피 `+0.80` (상한 치확 95%, 치피 3.8x) |
| 16 | `shieldRegen` | 보호막 재생 | 즉시 `+1회` & 매 방 `+1회` | 즉시 `+2회` & 매 방 `+1회` | 즉시 `+3회` & 매 방 `+2회` |
| 17 | `miniDrone` | 미니 드론 소환 | 자동 사격 드론 `+1기` 누적 (`×0.65`) | 드론 `+2기` 누적 | 드론 `+3기` 누적 |
| 18 | `knockback` | 넉백 충격파 | 넉백 `20` | 넉백 `32` | 넉백 `46` + `baseAttack ×1.35` |
| 19 | `skillAutoCharge` | 스킬 자동 충전 | 매초 `+4%` 누적 | 매초 `+7%` 누적 | 매초 `+12%` 누적 |
| 20 | `toxicTrail` | 맹독 장판 추가 | 처치 시 아군 독구름 `3.0초` | 아군 독구름 `4.5초` | 아군 독구름 `6.0초` |

*(참고: `giantBullet` 설명 텍스트는 희귀 +40% / 레어 +65%로 표기되어 있으나, 실제 엔진 `applySynergy` 수식은 `1 + 0.25 * mult`로 희귀 `+37.5%`, 레어 `+55%`를 적용함.)*

### 2-3. 영구 스탯 강화 & 펫별 스킬 강화 공식·누적 비용
- **비용 공식 (`src/store/useGameStore.ts`):**
  - 4대 영구 스탯 (`Lv` → `Lv+1`): `floor(30 + 13.5 * Lv^0.56)`
  - 펫별 개별 스킬 (`Lv` → `Lv+1`, `Lv ≥ 1`): `floor(50 + 26 * (Lv - 1)^0.62)`

| 항목 | 최대 레벨 | 기본치 & 레벨당 상승 공식 (`AdventureEngine.ts`) | 구간별 비용 (단일) | 누적 필요 별 비용 |
| :--- | :---: | :--- | :--- | :--- |
| **공격력 (`attackPower`)** | `999` | `18 + Lv × 4.5` | `0→1`: `30★` · `9→10`: `76★` · `99→100`: `206★` · `998→999`: `675★` | `0→10`: `583★` · `0→50`: `5,283★` · `0→100`: `14,265★` · `0→999`: **`442,692★`** |
| **최대 체력 (`maxHp`)** | `999` | `115 + Lv × 22` | 위와 동일 | `0→10`: `583★` · `0→100`: `14,265★` · `0→999`: **`442,692★`** |
| **공격 속도 (`attackSpeed`)** | `999` | `aspdBonus = Lv × 0.06`, `attackInterval = max(0.11, 0.46 / (1 + aspdBonus))` *(Lv.54 이후 초과분 `ov`는 치확 `+0.25 × ov/(ov+120)` & 치피 `+1.2 × ov/(ov+180)`로 점감 전환, 상한 치확 88%·치피 3.5x)* | 위와 동일 | `0→10`: `583★` · `0→100`: `14,265★` · `0→999`: **`442,692★`** |
| **이동 속도 (`moveSpeed`)** | `200` | `200 + min(18, Lv) × 9` (상한 `380`) *(Lv.19~200 초과분 `ov`는 대시 쿨타임 `max(0.65, 1.5 - 0.85 × ov/(ov+50))` 및 대시 후 2초 공격력 `+0.30 × ov/(ov+90)`로 전환)* | `0→1`: `30★` · `199→200`: `291★` | `0→10`: `583★` · `0→50`: `5,283★` · `0→100`: `14,265★` · `0→200`: **`39,397★`** |
| **펫별 스킬 (`petSkillLevels`)** | `100` *(초기 Lv.1)* | 스킬 배율 `baseAttack × (3.0 + Lv × 0.48) × (성체 1.4)`, 충전 속도 `+(Lv-1) × 1.5%`, 일부 반경 `+(Lv-1) × 2.4` (상한 +220) | `1→2`: `50★` · `10→11`: `151★` · `99→100`: `496★` | `1→10`: `955★` · `1→50`: `11,057★` · `1→100`: **`32,111★`** *(펫 1마리당)* |

*(전체 4대 스탯 만렙 합계 = `442,692 × 3 + 39,397 = 1,367,473★`)*

### 2-4. 3슬롯 장비 시스템 (`src/data/gears.ts`)
- **슬롯 3종:** `hat`(모자), `cape`(망토), `charm`(부적).
- **등급 5종 (`RARITY_META`):** `common`(일반, `1.0x`), `uncommon`(고급, `1.22x`), `rare`(희귀, `1.48x`), `epic`(영웅, `1.80x`), `legendary`(전설, `2.20x`). *(4등급이 아닌 **5등급** 체계)*
- **전체 베이스 템플릿 수량:** **45종** (`hat` 15 / `cape` 15 / `charm` 15 = 세트 장비 24종 + 펫 시너지 장비 21종).
  - **세트 정의 현황:** `GEAR_SETS`에는 9종(`star_knight`, `flame_hero`, `cosmos_explorer`, `aegis_guard`, `thunder_dash`, `venom_hunter`, `frost_ice`, `mecha_cyber`, `cloud_dream`)이 등록되어 있으며, 이 중 **8종 × 3부위 = 24종**만 템플릿이 존재(`cloud_dream`은 템플릿 0종).
  - **펫 시너지 장비:** 7종 펫 × 3부위 = **21종** (고유 시너지 %/고정치 보너스: 공격력 +18~25%, 체력 +22~28%, 공속 +18~22%, 치확 +16~18%, 스킬 충전 +30~35%, 이속 +28~32).
- **장비 기본 능력치 생성 공식 (`rollRandomGear`):**
  - `stageScale = 1 + (stage - 1) × 0.14 + sqrt(stage - 1) × 0.18`, `mult = statMult × stageScale`
  - `attackBonus = max(1, round(baseAtk × mult))` (고정치), `hpBonus = max(4, round(baseHp × mult))` (고정치)
  - `moveSpeedBonus = min(48, round(baseMoveSpd × statMult))`, `attackSpeedBonus = min(0.60, baseAspd × statMult)`, `critChanceBonus = min(0.35, baseCrit × statMult)`
  - `uncommon` 이상 일부 템플릿에 특수효과(`critChance`, `roomShield`, `skillChargeBonus`, `healOnKill`) 부여.
- **개별 장비 강화 (`+1 ~ +20`, 실패 없음 100% 성공):**
  - **비용 공식:** `floor((20 + 15 × enhanceLevel) × rarityFactor)`
  - **강화당 스탯 상승 공식:** `atkGain = max(2, round(2 × rarityFactor))`, `hpGain = max(6, round(6 × rarityFactor))` (고정 ATK/HP 누적 가산, % 상승 아님)

| 등급 | `rarityFactor` | `0→+1` 비용 | `+19→+20` 비용 | `+0→+20` 총 비용 | 1강당 상승 (`ATK / HP`) | `+20` 누적 상승 (`ATK / HP`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 일반 (`common`) | `1.00` | `20★` | `305★` | `3,250★` | `+2 / +6` | `+40 / +120` |
| 고급 (`uncommon`) | `1.25` | `25★` | `381★` | `4,055★` | `+3 / +8` | `+60 / +160` |
| 희귀 (`rare`) | `1.50` | `30★` | `457★` | `4,870★` | `+3 / +9` | `+60 / +180` |
| 영웅 (`epic`) | `1.85` | `37★` | `564★` | `6,005★` | `+4 / +11` | `+80 / +220` |
| 전설 (`legendary`) | `2.20` | `44★` | `671★` | `7,150★` | `+4 / +13` | `+80 / +260` |

- **현재 세트 보너스 & 시각 이펙트 적용 현황:**
  - **2세트 보너스:** **미구현 (없음)**.
  - **3세트 보너스:** `resolveActiveSetBonus()`가 모자·망토·부적 3부위가 모두 동일한 `setId`일 때만 판정하며, 최초 3부위 동시 장착 시 12종 고정 패시브(`SET_PASSIVE_POOL`: `invuln_shield`, `star_meteor`, `kill_heal_pct`, `dash_berserk`, `shock_aura`, `extra_missile`, `boss_slayer`, `toxic_immune`, `crit_surge`, `skill_overdrive`, `room_barrier`, `vampire_fang`) 중 1종을 무작위 추첨해 3부위에 영구 각인(`lockedSetPassiveId`).
  - **시각 이펙트 적용 현황:** `BattleCanvas.tsx` 및 `RoomStage.tsx`에는 **3슬롯 세트 전용 시각 오라·파티클·프레임 이펙트가 현재 전혀 구현되어 있지 않음**(코드 참조 0건). 현재는 `AdventureTab.tsx` 장착 UI의 텍스트·배지 요약과 전투 엔진 내 일부 패시브 발동 VFX(번개 아크·운석·플로팅 텍스트)만 존재.
- **장비 드롭 확률 및 수량 규칙:**
  - **수량:** 일반 방 1~3 클리어 시 보상 상자 각 1개씩(최대 3개, 픽업 시 획득) + 방 4 보스 처치 시 `1개(55%)` 또는 `2개(45%)` 자동 지급 = **클리어 1판당 총 4~5개**. 패배 시에도 이미 주운 상자 장비는 인벤토리에 보관(인벤토리 최대 200개).
  - **세트 템플릿 출현 확률:** 일반 상자 `44%` / 보스 드롭 `58%`.
  - **5등급 확률 (`getEquipmentRarityRates`, `Stage 11~49` 선형 보간):**

| 구간 / 출처 | 일반 | 고급 | 희귀 | 영웅 | 전설 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Stage 1~10 일반 상자 | `58.0%` | `28.0%` | `10.0%` | `3.2%` | `0.8%` |
| Stage 1~10 보스 드롭 | `52.0%` | `28.0%` | `13.0%` | `5.2%` | `1.8%` |
| Stage 50+ 일반 상자 | `36.0%` | `28.0%` | `21.0%` | `11.5%` | `3.5%` |
| Stage 50+ 보스 드롭 | `30.0%` | `28.0%` | `24.0%` | `13.5%` | `4.5%` |

### 2-5. 몬스터·보스 기본 수치 및 스케일링 공식 (`src/data/stages.ts`, `AdventureEngine.ts`)
- **일반 몬스터 기본 HP·ATK:**
  - 기본 HP: `charger` 46, `speedster` 38, `missile` 50, `shielded` 58(타격 쉴드 `min(8, 3 + floor(stage/4))`회), `toxic` 54, `spawner` 78(사망 시 미니 2~3체 소환), `shooter3` 48, `aoe` 56, `mini` 22.
  - 기본 ATK: 일반 `13`, 미니 `8`, 보스 `18`.
- **스케일링 공식 (`s = stage - 1`, `cycle = floor(s / 10)`):**
  - `enemyHpMultiplier = round2(1.25 + s × 0.45 + s^1.42 × 0.16)`
  - `enemyDamageMultiplier = round2(1.0 + s × 0.22 + s^1.20 × 0.05)`
  - `baseEnemyCount = min(84, round(16 + s × 2.8 + min(24, cycle × 8)))`
  - **보스 10종 아키타입 순환 (`slot 1~10`):** `baseHp` `320 / 420 / 540 / 680 / 850 / 1050 / 1280 / 1550 / 1880 / 2250`
  - `bossMaxHp = round(arch.baseHp × 2.6 × (1 + cycle × 2.2 + s^1.44 × 0.12))`
  - `bossDmg = round(18 × enemyDamageMultiplier)`

| Stage | 테마 | 보스명 | `baseEnemyCount` | `enemyHpMult` | `enemyDmgMult` | `bossMaxHp` | `bossDmg` |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | `meadow` | 대왕 젤리 슬라임 | 16 | `1.25×` | `1.00×` | `832` | `18` |
| 5 | `candy_forest` | 쿠키 마법 골렘 | 27 | `4.20×` | `2.14×` | `4,162` | `39` |
| 10 | `space_station` | 다크 스타 엠페러 | 41 | `8.92×` | `3.68×` | `22,463` | `66` |
| 20 | `space_station` | 강화된 다크 스타 엠페러 | 77 | `20.27×` | `6.89×` | `67,444` | `124` |
| 50 | `space_station` | 신화의 다크 스타 엠페러 | 84 | `63.50×` | `17.12×` | `247,972` | `308` |
| 100 | `space_station` | 무한의 다크 스타 엠페러 | 84 | `154.92×` | `35.19×` | `646,550` | `633` |

---

## 3. 펫·뱃지·학습·시스템 최신 현황 대조

### 3-1. 펫 7종 목록 및 전투 차이 (`src/data/pets.ts`, `AdventureEngine.ts`)
- **총 7종 확인.** 기본 스탯 공식(`ATK/HP/SPD/ASPD`)은 공통이며, **성체 각성 `+35%` + 성체 레벨(`Lv.1~9,999`) 점감 보너스(`240·d/(d+85) + 60·d/(d+600)`, 상한 `+300%`)**가 공통 적용됩니다. 단, **기본 공격 스타일·계수·고유 액티브 스킬·전용 시너지 장비 3부위**에서 명확한 전투 차이가 존재합니다.

| # | ID | 이름 | 입양가 | 기본 공격 스타일·계수 (`AdventureEngine.ts`) | 고유 액티브 스킬 (`triggerSkill`) |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 1 | `corgi` | 웰시코기 | `0★` | 부메랑 왕복 관통 (`×1.08`, 사거리 340) | 반경 `340+` 스타 대시 충격파 + 이속 버프 + 1초 무적 |
| 2 | `cat` | 치즈 고양이 | `300★` | 발톱 다발 (`+2발`, 공속 `×0.78`, 치확 `+12%`, 발당 `×0.48`) | 최근접 12체 번개 연쇄 (`×1.15`) + 2.5초 둔화 |
| 3 | `triceratops` | 트리케라톱스 | `450★` | 관통 초승달 파동 (`×1.10`, 넉백 38) | 보호막 `+2`(성체 `+3`) + 적 탄막 삭제 + 반경 320 피해 |
| 4 | `mochi` | 모찌 | `650★` | 1회 도탄 떡탄 (`×1.15`, 1.5초 둔화) | 최대 HP `14%` 회복 + 반경 350 광역 피해 |
| 5 | `cloudy` | 구름이 | `900★` | 자동 유도 깃털탄 (`+1발`, 발당 `×0.72`) | 적 탄막 삭제 + 반경 380 회오리 폭풍 (`×1.10`) |
| 6 | `tyranno` | 티라노사우루스 | `1,150★` | 화염구 (`×1.15`, 반경 94 스플래시) | 반경 360 메테오 화염 폭발 (`×1.25`) |
| 7 | `spino` | 스피노사우루스 | `1,500★` | 고속 관통 물줄기 창 (`×1.20`, 2초 젖음 디버프: 받는 피해 `+15%`) | 전방 부채꼴 해일 쓰나미 (`×1.20`, 넉백·젖음) + 소용돌이 물장판 |

### 3-2. 기존 뱃지 132종 전체 현황 (`src/data/badges.ts` 실측)
- **총 개수:** **132종** *(코드 주석은 `131종`으로 구기재되어 있으나 실제 `ALL_BADGES.length === 132`)*
- **기존 뱃지 총 별 보상 합계:** **`7,400★`**

| 카테고리 | 코드 키 | 뱃지 수 | 별 보상 합계 | 비고 |
| :--- | :--- | :---: | :---: | :--- |
| 출석 | `attendance` | `14` | `850★` | 연속 9종 + 누적 5종 |
| 영어 | `english` | `24` | `1,225★` | 단계 마스터 6 + 완주 6 + 누적 6 + 100점 6 |
| 수학 | `math` | `24` | `1,225★` | 단계 마스터 6 + 완주 6 + 누적 6 + 100점 6 |
| 한글 | `korean` | `24` | `1,225★` | 단계 마스터 6 + 완주 6 + 누적 6 + 100점 6 |
| 습관 | `habit` | `12` | `585★` | 3과목 올라운더 3 + 오답 정복 3 + 콤보 3 + 아침 1 + 주말 2 |
| 육성 | `pet` | `17` | `1,225★` | 부화 3 + 성체 3 + 공룡 삼총사 1 + 성체 레벨 10 |
| 꾸미기 | `decor` | `5` | `195★` | 보유 수 3 + 장난감 동시 배치 2 |
| **모험** | `adventure` | **`12`** | **`870★`** | 아래 상세 목록 참조 |
| **합계** | - | **`132`** | **`7,400★`** | - |

- **기존 모험 뱃지 12종 전수 목록 및 공백 확인:**
  - 스테이지 돌파 7종: `adv_stage_5`(20★), `adv_stage_10`(35★), `adv_stage_25`(50★), `adv_stage_50`(70★), `adv_stage_100`(100★), `adv_stage_500`(130★), `adv_stage_1000`(150★)
  - **보스 누적 처치 3종 (이미 존재):** `adv_boss_10`(보스 헌터 I, 25★), `adv_boss_50`(보스 헌터 II, 60★), `adv_boss_100`(보스 헌터 III, 110★)
  - 장비 2종: `adv_set_gear`(세트 장비 첫 완성, 40★), `adv_legend_gear`(전설의 보물 발견, 80★)
  - **미존재 확인:** **일반 모험 누적 도전 횟수 뱃지**, **일반 몬스터 누적 처치 수 뱃지**, **도전의 탑 관련 뱃지**는 현재 코드에 **존재하지 않음** (스토어에도 `totalMonstersKilled`, `totalAdventureRuns` 누적 카운터 미존재 — `dailyRecords[date].adventuresPlayed`만 존재).

### 3-3. 학습·운영 기능 보존 상태 대조

| 기능 항목 | 실측 확인 상태 | 근거 파일 및 핵심 수치 |
| :--- | :---: | :--- |
| **총 학습 문항 수** | **보존 (`1,800문항`)** | `src/data/quizzes/{english,math,korean}.ts` — 영어 600 + 수학 600 + 한글 600 (과목별 1~6단계 각 정확히 100문항) |
| **영어 MP3 오디오** | **보존 (`388개`)** | `public/audio/en/generated/*/*.mp3` **388개** (`5,353,920 B`, `5.11 MB`) + 메타 `.json` 388개, `src/data/english-recordings.json` 388키 100% 매핑 |
| **10문제 이어하기** | **보존** | `activeQuizSession` + `completedSessionIds` (`useGameStore.ts`, `StudyTab.tsx`) — 중복 보상 차단 |
| **다음 날 오답 복습** | **보존** | `wrongHistory`, 최대 `3문제`, 정답당 `+10★`, 일일 상한 `DAILY_NEXT_DAY_REVIEW_STAR_CAP = 30★` |
| **자녀 프로필 분리** | **보존** | 기본 `Theo`, `Eden` + 추가/수정(`addProfile`, `renameProfile`, `switchProfile`), `profileSnapshots` 완전 분리 |
| **7일 주간 리포트** | **보존** | `computeWeeklyStudyReport()` (`useGameStore.ts`) + `ParentModal.tsx` UI 표시 |
| **학부모 게이트** | **보존** | 기본 구구단 인증 + 선택형 4자리 PIN 토글(`parentSettings.pinEnabled`, `pinCode`) |
| **JSON 백업·복원** | **보존** | `exportSaveJson()` / `importSaveJson()` + `ParentModal.tsx` 내보내기/가져오기 버튼 |
| **Supabase 백업 연동** | **코드 구현 완료 (로컬 미활성)** | `src/lib/supabase.ts`, `src/lib/cloudSync.ts`, `supabase/schema.sql` (`public.starry_pets_backups`, `(family_id, profile_id)` PK, `previous_state_json`, RLS `auth.uid() = family_id`). 현재 로컬 작업 폴더에는 `.env*` 파일이 없어 `isSupabaseConfigured === false` (로컬 저장 단독 모드)로 동작 |

---

## 4. 에셋 최적화·PWA 캐시·빌드 건전성 점검

### 4-1. `art/` 및 `public/assets/` · `public/audio/` 용량 전수 요약

| 루트 / 하위 폴더 | 파일 수 | 포맷 구성 | 총 용량 | 비고 |
| :--- | :---: | :--- | :---: | :--- |
| **`art/` 합계 (원본)** | **20** | `.png` 20 | **`36.56 MB`** (`38,334,079 B`) | 5개 테마 폴더 각 4개 PNG (가구 3 + 배경 1), 빌드 미포함 |
| `art/acorn-post` | 4 | `.png` 4 | `7.61 MB` | 원본 보존 |
| `art/coral-cove` | 4 | `.png` 4 | `7.24 MB` | 원본 보존 |
| `art/firefly-library` | 4 | `.png` 4 | `7.47 MB` | 원본 보존 |
| `art/moonlight-observatory` | 4 | `.png` 4 | `6.16 MB` | 원본 보존 |
| `art/strawberry-bakery` | 4 | `.png` 4 | `8.09 MB` | 원본 보존 |
| **`public/assets/` 합계** | **136** | **`.png` 136 (`.webp` 0)** | **`188.36 MB`** (`197,514,801 B`) | **대부분 고해상도 PNG(WebP 미전환) — 경량화 여지 매우 큼** |
| `public/assets/furniture` | 58 | `.png` 58 | `56.32 MB` (`59,054,434 B`) | 평균 ~994 KB/장 |
| `public/assets/items` | 30 | `.png` 30 | `42.30 MB` (`44,359,926 B`) | 평균 ~1.41 MB/장 |
| `public/assets/monsters` | 14 | `.png` 14 | `27.24 MB` (`28,559,563 B`) | 평균 ~1.95 MB/장 |
| `public/assets/pets` | 21 | `.png` 21 | `34.08 MB` (`35,738,842 B`) | 평균 ~1.62 MB/장 |
| `public/assets/rooms` | 13 | `.png` 13 | `28.42 MB` (`29,802,036 B`) | 신규 5종 합 `2.26 MB` / 기존 8종 합 `26.16 MB` |
| **`public/audio/` 합계** | **776** | `.mp3` 388 + `.json` 388 | **`5.28 MB`** (`5,537,025 B`) | MP3 `5.11 MB` + 메타 JSON `0.17 MB` |
| `public/` 루트 | 3 | `icon-192.png`, `icon-512.png`, `manifest.json` | `0.48 MB` (`501,216 B`) | PWA 아이콘 2종 프리캐시 포함 |

### 4-2. 이미지 최적화·정리 스크립트 및 `sharp` 현황
- **`package.json` `devDependencies`:** `sharp ^0.35.6`, `pngjs ^7.0.0`, `msedge-tts ^2.1.1`이 설치되어 있음.
- **프로젝트 내 스크립트 실측 (`scripts/`):**
  - **`sharp`를 호출하는 스크립트:** **현재 프로젝트 내 0개** (소스·`scripts/` 전체 검색 결과 참조 없음).
  - **`pngjs` 기반 이미지 정리 스크립트 (3개):** `scripts/clean-all-assets.mjs`, `scripts/clean-boss-pngs.mjs`, `scripts/clean-pet-pngs.mjs` (투명 배경·가장자리 정리용).
  - **영어 TTS 생성·검증 스크립트:** `scripts/generate-english-tts.mjs`, `scripts/test-english-audio.mjs`, `scripts/review-english.html`, `scripts/english-audio-candidates.json`, `scripts/영어-음성-운영.md`.

### 4-3. `vite.config.ts` PWA 프리캐시 및 런타임 캐시 설정
- **프리캐시 대상:** `globPatterns: ['**/*.{js,css,html}']` + `includeAssets: ['icon-192.png', 'icon-512.png']` (`audio/**` 및 `assets/**/*.{png,jpg,jpeg,webp,gif,svg,mp3,wav}`는 `globIgnores`로 프리캐시 제외).
- **실측 프리캐시 규모:** **`22 entries (1,299.09 KiB ≈ 1.27 MB)`** (`skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`).
- **런타임 캐시 (`CacheFirst`):**
  - `starry-pets-en-audio`: `/audio/en/*.mp3` — 최대 `600`개, `90일`, `rangeRequests: true`.
  - `starry-pets-assets`: `/assets/**.(png|jpg|jpeg|webp|gif|svg)` — 최대 `600`개, `90일`. *(참고: `public/assets/`가 현재 `188.36 MB`이므로 V7에서 보스 20종·타워 에셋 추가 전 `sharp` 기반 WebP/리사이즈 최적화를 병행하는 것이 브라우저 스토리지 쿼터 안정성에 매우 유리함.)*

### 4-4. `package.json` 스크립트·테스트 파일·빌드 결과
- **`package.json` 스크립트:** `dev` (`vite`), `build` (`tsc -b && vite build`), `preview` (`vite preview`). *(별도 `test` npm 스크립트는 미등록)*
- **저장소 내 테스트 파일:** `scripts/test-english-audio.mjs` (영어 600문항·388 MP3 무결성 검증).
  - *(참고: 세션 보조 자동화 검증 스크립트 `test-all-stages.mjs`, `test-room-theme-phase-c.mjs` 등은 프로젝트 외부 `scratch/`에 보관되어 있으며 레포 내부에는 포함되지 않음)*
- **`npm.cmd run build` 실측 결과 (`2026-12-09` 실행):**
  - **종료 코드:** `0` (`✓ built in 16.64s`, `1,734 modules transformed`)
  - **TypeScript / Vite 오류 및 청크 경고:** **0건** (최대 청크 `engine-adventure` `263.00 kB`, `vendor-supabase` `226.55 kB`, `vendor-react` `223.22 kB` 모두 500kB 한도 이하)
  - **`msedge-tts` 경고:** 로컬 `npm.cmd run build`에서는 번들에 포함되지 않아 **경고 0건**이나, `package.json` `devDependencies`에 `msedge-tts`가 남아 있어 Vercel `npm install` 단계에서는 install-scripts 경고가 계속 발생할 수 있음.

---

## 5. V7 착수 전 체크포인트 (3슬롯 세트 이펙트 · 별빛 도전의 탑 100층 · 보스 20종 · 전용 뱃지)

### 5-1. 핵심 수정·추가 대상 파일 경로 목록

| V7 기능 축 | 수정 대상 기존 파일 | 신규 생성 권장 파일 |
| :--- | :--- | :--- |
| **1) 3슬롯 세트 시각 이펙트** | `src/data/gears.ts` (세트별 시각 테마/2세트 여부 정의 시), `src/engine/AdventureEngine.ts` (전투 펫 주변 세트 오라/트레일 렌더링), `src/components/adventure/BattleCanvas.tsx` (HUD 활성 세트 뱃지/표시), `src/components/room/RoomStage.tsx` (내 방 대표 펫 세트 오라/장식 반영), `src/components/adventure/AdventureTab.tsx` (장착창 세트 이펙트 미리보기) | `src/data/gearSetVisuals.ts` (세트 ID별 오라 색상·파티클·프레임 매핑 단일화) |
| **2) 별빛 도전의 탑 100층 & 보스 20종** | `src/types/game.ts` (타워 진행 상태·보스 도감/기록 타입), `src/store/useGameStore.ts` (타워 입장·클리어·보상·프로필 분리·백업), `src/engine/types.ts` (전투 모드 `'adventure' \| 'tower'`, 층별 규칙), `src/engine/AdventureEngine.ts` (타워 1방 보스전/웨이브 및 신규 보스 패턴 10종 추가), `src/components/adventure/AdventureTab.tsx` (일반 모험 / 도전의 탑 모드 전환 UI), `src/components/adventure/BattleCanvas.tsx` (타워 HUD·보상 결과창), `src/components/room/ShowcaseModal.tsx` (보스 20종 진열 확장 시) | `src/data/tower.ts` (1~100층 구성·보상·규칙), `src/data/towerBosses.ts` (보스 20종 메타·패턴·HP/ATK 공식), `src/components/adventure/TowerLobby.tsx` (100층 타워 UI) |
| **3) 전용 뱃지 & 누적 통계** | `src/data/badges.ts` (타워·일반 모험 누적 도전·몬스터 처치 뱃지 추가 및 카테고리/필터 연동), `src/store/useGameStore.ts` (`totalAdventureRuns`, `totalMonstersKilled`, `towerHighestFloor` 등 카운터 갱신 및 뱃지 해금 체크), `src/components/room/BadgeCollectionModal.tsx` (신규 뱃지 진행률 분기 추가) | - |
| **4) 에셋 경량화 (선택 권장)** | `public/assets/**`, `src/data/*.ts` (확장자 변경 시) | `scripts/optimize-assets.mjs` (기설치된 `sharp` 활용한 PNG/WebP 경량화) |

### 5-2. `persist` 마이그레이션 (`v12 → v13`) 호환성 주의 체크포인트
`starry-pets-storage-v4` (`src/store/useGameStore.ts`)와 `JSON 백업·복원`, `Supabase(family_id, profile_id)`가 모두 동일한 스냅샷 구조를 공유하므로 V7 신규 필드 추가 시 아래 **6개 지점을 반드시 함께** 갱신해야 합니다.

1. **`GameState` (`src/types/game.ts`) & `createInitialGameState()` (`useGameStore.ts`):**
   - V7 신규 상태(예: `towerHighestFloor`, `towerClearedFloors`, `towerDailyAttempts`, `towerBossFigures`, `totalAdventureRuns`, `totalMonstersKilled` 등)는 **반드시 기본값(0 / `[]` / `{}`)** 을 가져야 하며, 기존 필드(`stageProgress`, `currentStage`, `equipmentInventory`, `equippedGear`, `unlockedBadgeIds`, `seenUnlockedBadgeIds`)의 키·타입을 변경하지 않아야 합니다.
2. **`extractProfileState(s)` (`useGameStore.ts` L826~878):**
   - V7 신규 필드는 자녀별(`Theo`, `Eden` 등)로 완전히 분리되어야 하므로 **반드시 `extractProfileState`에 포함**해야 합니다. 누락 시 프로필 전환(`switchProfile`) 및 Supabase 프로필별 백업에서 타워 기록이 유실되거나 자녀 간 섞이는 버그가 발생합니다.
3. **`sanitizePersistedState(raw)` & `persist.migrate` (`version: 12 → 13`):**
   - 구버전(v12 이하) 저장본과 구 JSON 백업 파일에는 V7 신규 필드가 없으므로 `?? 0`, `Array.isArray(...) ? ... : []` 안전 폴백을 적용해야 합니다.
   - 특히 `seenUnlockedBadgeIds`는 기존 v12 세이브의 기달성 뱃지가 신규 뱃지처럼 재팝업되지 않도록 현재 시딩 로직을 보존하고, V7 신규 뱃지만 실제 달성 시 미확인 상태로 추가되도록 유지해야 합니다.
4. **`importSaveJson()` (`useGameStore.ts` L3097~3138) & `applyRestoredBackup()`:**
   - v12 이전 JSON 백업 파일을 v13 앱에서 불러올 때 `sanitizePersistedState`를 경유해 V7 기본값이 자동 채워지고, `profileSnapshots[activeKey]`에도 반영되는지 별도 테스트 데이터로 검증해야 합니다.
5. **`hasMeaningfulProgress()` (`src/lib/cloudSync.ts` L36~49):**
   - 오프라인 충돌 감지 시 타워 진행도(`towerHighestFloor > 0`)도 유의미한 진행도로 인식되도록 조건을 보강하면, 타워만 플레이한 기기의 데이터가 초기 상태 서버 데이터에 덮어쓰이는 상황을 방지할 수 있습니다.
6. **기존 `stageProgress` (1~10 슬롯) 보존:**
   - 일반 모험 명예 진열장(`stageProgress[1..10]`)은 기존 저장본과 1:1 호환을 유지하고, V7의 도전의 탑 20종 보스 기록은 별도 필드(예: `towerBossProgress` 또는 `towerUnlockedBossIds`)로 분리하는 것이 마이그레이션 리스크가 가장 낮습니다.
