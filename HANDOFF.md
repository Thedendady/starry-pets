# Starry Pets — 기술 인수인계서 (`HANDOFF.md`)

> **작성 기준일**: 2026-12-08  
> **대상 저장소**: `https://github.com/Thedendady/starry-pets.git` (`main` 브랜치, 기준 커밋 `d0446b9`)  
> **목적**: 다른 AI 개발 도구(GPT 등)가 기존 코드·규칙·저장 호환성을 훼손하지 않고 즉시 후속 개발을 이어갈 수 있도록 프로젝트 전체 구조를 기술 명세로 정리한 문서입니다.

---

## 0. 프로젝트 개요 및 필수 개발 규칙 (절대 준수)

- **앱 성격**: 유치원~초등 6학년(핵심 타깃 6~7세 포함) 대상 **학습(영어·수학·한글 1,800문항) + 펫 육성 + 방 꾸미기 + 60fps 탑뷰 액션 모험** 2D 카툰 PWA 교육 게임.
- **기술 스택**:
  - Frontend: Vite `6.3.5` + React `19.1.0` + TypeScript `~5.8.3` + Tailwind CSS `4.1.7` (`@tailwindcss/vite`) + Zustand `5.0.5` + Lucide Icons `0.511.0`
  - Cloud Backup: `@supabase/supabase-js` `2.120.0` (오프라인 우선 로컬 저장 + 온라인 복귀 자동 백업)
  - PWA: `vite-plugin-pwa` `2.0.0` (Workbox `generateSW`, `autoUpdate`)
  - Asset/Audio Tooling (`devDependencies`): `msedge-tts` `2.1.1`, `sharp` `0.35.6`, `pngjs` `7.0.0`
- **프로젝트 핵심 불변 규칙 (`AGENTS.md`, `GEMINI.md`, `SPEC.md` 기준)**:
  1. **React UI 상태(`src/store/useGameStore.ts`)와 60fps Canvas 전투 루프(`src/engine/AdventureEngine.ts`)는 반드시 분리 유지**한다.
  2. **자동 저장 키 `starry-pets-storage-v4`(현재 `persist` v11)와 기존 사용자 세이브 마이그레이션 호환성을 반드시 유지**한다. 비영구 UI 상태는 `partialize`에서 제외한다.
  3. **`public/assets/` 폴더 구조를 유지**해 2D 카툰 PNG 에셋 교체가 즉시 가능하도록 한다.
  4. **영어 음성은 파일명만 보고 연결하지 않는다.** 모든 수정·추가 후 `node scripts/test-english-audio.mjs`와 `node scripts/generate-english-tts.mjs --verify`로 600문항·388개 고유 대본·SHA-256·MP3 프레임 무결성을 검증한다.
  5. **모든 코드 변경 후 `npm.cmd run build`(Windows PowerShell 기준)로 `tsc -b && vite build` 오류 0건·청크 크기 경고 0건을 확인**한다.
  6. **언어 규칙**: 작업 계획, 코드 주석, 결과 보고, 커밋 메시지는 한국어로 작성한다.
  7. **승인 필요 작업**: 파일 삭제, 패키지 설치/업데이트, 음성 대량 생성, Git 커밋·푸시, 외부 배포는 명시적 승인 범위에서만 진행한다.

---

## 1. 프로젝트 디렉토리 구조 및 주요 파일별 역할

### 1.1 최상위 구조
```text
starry-pets/
├── index.html                  # 모바일 viewport, 테마 컬러, 폰트(Fredoka/Jua/Noto Sans KR) 로드
├── package.json                # 앱 버전(0.1.0) 및 스크립트(dev/build/preview)
├── vite.config.ts              # __APP_VERSION__/__BUILD_TIME__(KST) 주입, manualChunks, VitePWA 설정
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── SPEC.md / AGENTS.md / GEMINI.md / BALANCE_FINAL_REPORT.md
├── HANDOFF.md                  # 본 기술 인수인계서 (최신)
├── supabase/
│   └── schema.sql              # public.starry_pets_backups 테이블 및 RLS 정책 SQL
├── scripts/
│   ├── generate-english-tts.mjs       # 600문항·388고유대본 추출 및 --verify 무결성 검증
│   ├── test-english-audio.mjs         # 제출 전/후 발화 정책 + SHA-256 + MPEG-2 프레임 경계 검사
│   ├── english-audio-candidates.json  # 레거시 음성 후보 메타데이터
│   ├── 영어-음성-운영.md               # 영어 음성 운영·검수 정책 문서
│   ├── review-english.html            # 브라우저 청취 검수 도구
│   └── clean-all-assets.mjs / clean-boss-pngs.mjs / clean-pet-pngs.mjs # sharp 기반 PNG 누끼 스크립트
├── public/
│   ├── icon-192.png / icon-512.png / manifest.json
│   ├── assets/                        # 총 116개 카툰 PNG 에셋
│   │   ├── rooms/ (8)                 # 방 테마 배경 8종
│   │   ├── furniture/ (43)            # 침대·창문·러그·장난감·벽장식 투명 PNG
│   │   ├── pets/ (21)                 # 펫 7종 × (알/기본/성체) PNG
│   │   ├── items/ (30)                # 별 코인, 먹이, 선물상자, 트로피, 장비 아이콘
│   │   └── monsters/ (14)             # 일반 몬스터·보스 PNG
│   └── audio/en/generated/<sha256>/   # 388개 원어민 MP3 (`voice.mp3` + `record.json`)
└── src/                               # 앱 소스코드 (아래 상세)
```

### 1.2 `src/` 주요 파일별 역할

| 경로 | 역할 |
|---|---|
| `src/main.tsx` | React 루트 마운트 + `virtual:pwa-register` 기반 서비스 워커 60초/복귀 자동 업데이트 및 `controllerchange` 1회 자동 새로고침 |
| `src/App.tsx` | 메인 앱 프레임, 탭 라우팅(`StudyTab`/`AdventureTab`/`ShopTab`/`ParentModal`/`StarterPetModal`/`TutorialOverlay` `React.lazy` 지연 로딩), 출석 체크·오디오 잠금 해제·자동 백업 초기화 |
| `src/vite-env.d.ts` | `vite/client`, `vite-plugin-pwa/client`, Supabase 환경변수, `__APP_VERSION__`/`__BUILD_TIME__` 타입 선언 |
| `src/index.css` | Tailwind v4 `@theme` 카툰 디자인 토큰, `.cartoon-card`/`.cartoon-btn`, 애니메이션 키프레임 |
| `src/types/game.ts` | 전역 게임 상태(`GameState`), 펫·먹이·꾸미기·전투 장비·스탯·스테이지·학부모 설정 등 핵심 도메인 타입 |
| `src/types/quiz.ts` | 공통 퀴즈 인터페이스(`QuizQuestion`), 난이도 라벨(`STUDY_GRADE_LABELS`) |
| `src/store/useGameStore.ts` | Zustand + `persist`(`starry-pets-storage-v4`, v11) 단일 스토어. 경제·육성·방 꾸미기·장비 장착/강화·학습 정산·뱃지·6단계 튜토리얼·프로필/공용 백업 페이로드 추출·보너스 코드(`theoeden`) 처리 |
| `src/lib/supabase.ts` | Supabase 클라이언트 초기화(`VITE_SUPABASE_URL` + 공개 키 3종 폴백), `public.starry_pets_backups` `upsert`/`select` 및 상세 콘솔 오류 로깅, `starry-pets-backup-meta-v1` 로컬 백업 메타 영속화 |
| `src/lib/cloudSync.ts` | 오프라인 우선 자동 백업 엔진(`initAutoBackup`, `flushPendingBackups`): 상태 구독 → 변경된 `record_key`만 1초 디바운스 백업, `online`/`visibilitychange` 복귀 즉시 백업, 최초 실행 시 복원 또는 미존재 키 시드 백업 |
| `src/utils/tts.ts` | 단일 공용 `HTMLAudioElement` 기반 원어민 MP3 재생(`?v=<sha8>` 캐시 무효화) + `1.0x`/`0.7x` 배속 4중 고정 + Web Speech API 2단계 폴백 |
| `src/utils/sound.ts` | Web Audio API 기반 효과음(클릭, 정답, 오답, 구매, 먹이, 펫 바운스, 진화 팡파레, 선물 상자) |
| `src/engine/AdventureEngine.ts` / `types.ts` | 60fps HTML5 Canvas 탑뷰 슈팅/액션 전투 루프(React 상태와 완전 분리). 장착 장비의 `attackBonus`/`hpBonus`/시너지/세트 패시브 반영 |
| `src/data/pets.ts` | 펫 7종 마스터 데이터(`corgi`, `cat`, `tyranno`, `triceratops`, `mochi`, `cloudy`, `spino`), 진화 기준(`0/150/600/1800`), 성체 레벨업 곡선 |
| `src/data/decorations.ts` | 꾸미기 61종 마스터 데이터, 기본 4종(`DEFAULT_OWNED_DECOR_IDS`), 튜토리얼 기본 방 아이템 자동 선정(`getDefaultWelcomeDecorItem`) |
| `src/data/gears.ts` | 전투 장비 45종 템플릿, 5등급 희귀도, 9종 3부위 세트, 12종 고정 랜덤 패시브, 개별 장비 강화 공식(`getGearEnhanceCost`/`getGearEnhanceGain`), 튜토리얼 기본 장비 자동 생성(`createDefaultWelcomeGear`) |
| `src/data/badges.ts` / `stages.ts` | 131종 뱃지 컬렉션 정의 및 무한 스테이지/테마 설정 |
| `src/data/englishSpeech.ts` / `english-recordings.json` | 영어 문항 제출 전/후 발화 대본 키(`recordingKey`, `quizSpeech`) 및 388개 승인 MP3 레지스트리 |
| `src/data/quizzes/` | 영어(`english.ts` 600)·수학(`math.ts` 600)·한글(`korean.ts` 600) 총 1,800문항 + `index.ts` 출제 빌더 |
| `src/components/layout/` | `TopBar.tsx`(별·대표 펫 성장 게이지·사운드·학부모 버튼), `BottomNav.tsx`(4탭 + `data-tutorial` 앵커), `FloatingToast.tsx`(z-10000 Portal 토스트) |
| `src/components/room/` | `RoomTab.tsx`, `RoomStage.tsx`(4:3 방 스테이지·자율 펫 AI·가구 드래그), `DecoDrawer.tsx`, `DecorIllustration.tsx`, `PetIllustration.tsx`, `ShowcaseModal.tsx`, `BadgeCollectionModal.tsx` |
| `src/components/study/` | `StudyTab.tsx`, `QuizMultiple.tsx`, `QuizInput.tsx`(내장 숫자 키패드/모바일 키보드 대응), `QuizOrder.tsx`, `QuizVisuals.tsx` |
| `src/components/shop/` | `ShopTab.tsx`(선물상자/먹이/방꾸미기/새알/별충전), `GiftBoxModal.tsx` |
| `src/components/adventure/` | `AdventureTab.tsx`(출전 준비/영구 강화/장비 장착·+1 강화·일괄 삭제), `BattleCanvas.tsx`, `SynergyModal.tsx` |
| `src/components/tutorial/` | `StarterPetModal.tsx`(스타팅 아기 펫 3종 선택), `TutorialOverlay.tsx`(6단계 스포트라이트 오버레이) |
| `src/components/parent/ParentModal.tsx` | 구구단 잠금, 오늘 학습 리포트, 과목별 난이도 고정, 일일 모험 제한, 보너스 코드(`theoeden` +100,000별), 튜토리얼 다시 보기, 전체 초기화, 하단 배포 버전·SW 상태(터치 시 수동 업데이트 체크) |

---

## 2. 핵심 데이터 모델(`src/types/game.ts`) 및 Zustand 상태 구조(`useGameStore.ts`)

### 2.1 핵심 도메인 모델 (`src/types/game.ts`)
- **`OwnedPet`**: `id`, `speciesId`, `nickname`, `exp`, `stage ('egg' | 'baby' | 'child' | 'adult')`, `level` (성체 Lv.1~9,999), `levelExp`, `equippedAccessoryId`, `adoptedAt`, `adultAchievedAt?`
  - 진화 경험치 기준 (`PET_GROWTH_THRESHOLDS`): `egg: 0`, `baby: 150`, `child: 600`, `adult: 1800`
  - 성체 레벨업 곡선: `floor(80 + 18 * L^0.72)` (`expFormulaVersion = 2`)
- **`RoomPlacement`**: `theme: string`, `bed/window/rug: PlacedDecor | null`, `toys: PlacedDecor[]` (다중), `wallDecos: PlacedDecor[]` (다중). 좌표는 4:3 방 기준 중심 퍼센트(`x: 10~90%`, 벽 `y: 12~44%`, 바닥 `y: 52~88%`).
- **`CombatEquipment`**: `id`, `templateId?`, `name`, `slot ('hat' | 'cape' | 'charm')`, `rarity ('common' | 'uncommon' | 'rare' | 'epic' | 'legendary')`, `enhanceLevel?: number` (0~20, 구세이브 호환용 optional), `dropStage?`, `attackBonus`, `hpBonus`, `moveSpeedBonus`, `attackSpeedBonus`, `critChanceBonus?`, `specialEffect?`, `synergyPetId?`, `synergyDesc?`, `setId?`, `lockedSetPassiveId?`, `assetPath`, `acquiredAt`
  - 개별 장비 강화 공식 (`src/data/gears.ts`):
    - 희귀도 계수 `factor`: `common 1.0`, `uncommon 1.25`, `rare 1.5`, `epic 1.85`, `legendary 2.2`
    - 비용: `floor((20 + 15 * enhanceLevel) * factor)` → **`common` 0→+1강 = 20별**
    - 상승치: `atkGain = max(2, round(2 * factor))`, `hpGain = max(6, round(6 * factor))` (`attackBonus`/`hpBonus`에 직접 누적되어 `AdventureEngine.ts`에 즉시 반영)
- **`GameState` 영속 필드 분류** (`useGameStore.ts`에서 클라우드 백업용으로 분리):
  - **프로필별 상태 (`extractProfileState` → `record_key: 'theo' | 'eden'`)**: `stars`, `pets`, `currentPetId`, `selectedAdventurePetId`, `currentStage`, `activeRoomPetIds`, `adultPetFigures`, `foodInventory`, `petAccessories`, `ownedDecorIds`, `roomPlacement`, `equipmentInventory`, `equippedGear`, `statUpgrades`, `petSkillLevel`, `petSkillLevels`, `stageProgress`, 학습 누적/콤보/뱃지 전체, 출석 기록, `dailyRecords`, `expFormulaVersion`, `starterSelected`, `tutorialCompleted`, `tutorialRewardClaimed`
  - **공용 설정 상태 (`extractSharedState` → `record_key: 'shared'`)**: `soundEnabled`, `parentSettings` (`fixedGradeBySubject`, `dailyAdventureLimit`)
- **비영구 런타임 UI 상태 (`partialize` 제외 — `starry-pets-storage-v4` 미저장)**:
  - `activeTab`, `badgeToastQueue`, `pendingAttendanceBonus`
  - `pendingBackup` (별도 로컬 키 `starry-pets-backup-meta-v1`과 동기화), `activeProfileKey` (현재 기본 `'theo'`)
  - `showStarterPicker`, `tutorialActive`, `tutorialStep (1~6)`, `tutorialQuizAnswered`, `tutorialGearEquipped`, `tutorialGearEnhanced`, `tutorialGearEnhanceResult`, `tutorialWelcomeGearId`, `tutorialReplayMode`, `tutorialToast`

### 2.2 주요 경제·밸런스 상수 (`useGameStore.ts`)
- 정답당 `5별` + 펫 경험치 `8 EXP`, 10문제 완주 보너스 `10별`, 출석 보너스 `15별`
- 일반 간식 `30별 (+15 EXP)`, 특제 영양식 `75별 (+40 EXP)`
- 모험 입장권: 하루 첫 모험 `0별(무료)`, 두 번째 모험부터 `50별` (학부모 `dailyAdventureLimit` 우선 적용)
- 선물 상자 `100별`, 중복 환급 `30별`, 상자 전용 희귀 6종 `400별` 직구 가능
- 펫 차등 입양가: `corgi 0`, `cat 300`, `triceratops 450`, `mochi 650`, `cloudy 900`, `tyranno 1150`, `spino 1500`
- 영구 강화 비용: 스탯 `floor(30 + 13.5 * L^0.56)`, 펫 고유 스킬 `floor(50 + 26 * (L - 1)^0.62)`
- 보너스 코드 (`redeemBonusCode`, 프로덕션 활성화): `rawCode.trim().toLowerCase() === 'theoeden'` → 보유 `stars + 100,000` (횟수 제한 없음)

### 2.3 저장 마이그레이션 (`persist` v11)
- 로컬 저장 키: `starry-pets-storage-v4`, `version: 11`
- `migrate`: 구버전 세이브에 별·학습·펫·출석·뱃지·일일 기록 중 하나라도 있으면(`hasExistingPlayProgress`) 자동으로 `starterSelected: true`, `tutorialCompleted: true`, `tutorialRewardClaimed: true` 설정해 기존 플레이어를 방해하지 않음.
- `merge`: 동기 rehydrate 시점에 `showStarterPicker = !starterSelected`, `tutorialActive = starterSelected && !tutorialCompleted`를 즉시 확정해 첫 렌더 깜빡임 방지.

---

## 3. Supabase 연동 구조 (오프라인 우선 로컬 저장 + 온라인 자동 백업)

> 패밀리코드(`familyCode`, `kwon-family`)와 수동 JSON 백업 UI는 전면 삭제되었습니다.

### 3.1 DB 테이블 스키마 및 RLS / GRANT 권한 (`supabase/schema.sql`)
- **테이블**: `public.starry_pets_backups`
  - `record_key text primary key` — 허용 키: `'theo'`, `'eden'`, `'shared'`
  - `state_json jsonb not null` — 순수 게임 상태 JSON 스냅샷
  - `updated_at timestamptz not null default now()`
  - 인덱스: `idx_starry_pets_backups_updated_at (updated_at desc)`
- **RLS 정책 (`supabase/schema.sql`에 포함)**:
  - `alter table public.starry_pets_backups enable row level security;`
  - `anon`, `authenticated` 역할에 대해 `record_key in ('theo', 'eden', 'shared')` 조건으로 `SELECT`, `INSERT`, `UPDATE` 정책 3종 생성.
- **GRANT 권한 주의사항 (트러블슈팅 필수 체크)**:
  - 기본 Supabase 프로젝트는 `public` 스키마 테이블에 `anon`/`authenticated` 권한이 자동 부여되지만, 프로젝트 설정이나 수동 테이블 생성 환경에 따라 `42501 permission denied for table starry_pets_backups`가 발생할 수 있습니다. 이 경우 Supabase SQL Editor에서 아래 `GRANT`를 추가 실행해야 합니다.
  ```sql
  grant usage on schema public to anon, authenticated;
  grant select, insert, update on table public.starry_pets_backups to anon, authenticated;
  ```

### 3.2 클라이언트 환경변수 및 신형 공개 키 지원 (`src/lib/supabase.ts`)
- URL: `VITE_SUPABASE_URL`
- 공개 키 폴백 순서: `VITE_SUPABASE_ANON_KEY` → `VITE_SUPABASE_PUBLISHABLE_KEY` → `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
- 설치된 `@supabase/supabase-js` `2.120.0`은 신형 `sb_publishable_...` 키를 네이티브 지원합니다.
- 환경변수 미설정 시 `isSupabaseConfigured = false`, `supabase = null`로 조용히 `localStorage` 단독 모드로 폴백합니다.
- 모든 `upsert`/`select` 호출은 `supabase.schema('public').from('starry_pets_backups')`를 명시하며 `{ onConflict: 'record_key' }`를 사용합니다. 실패/예외 시 브라우저 콘솔에 `[StarryPets Backup]` 접두어로 `table`, `record_key`, `status`, `code`, `message`, `details`, `hint`를 상세 출력합니다.

### 3.3 오프라인 우선 저장·복구 및 자동 백업 흐름 (`src/lib/cloudSync.ts`)
- 로컬 백업 메타 키: `starry-pets-backup-meta-v1` (`{ pendingBackup, dirtyKeys, updatedAtByKey }`)
- **상태 변경 시 (`useGameStore.subscribe`)**:
  1. Zustand `persist`가 즉시 `starry-pets-storage-v4`에 1차 로컬 저장.
  2. 프로필(`activeProfileKey`)과 공용(`shared`) 스냅샷을 직전 값과 비교해 **실제로 변경된 `record_key`만** `dirtyKeys`에 추가하고 `pendingBackup = true` 기록.
  3. 온라인(`navigator.onLine !== false`)이면 **1초(1000ms) 디바운스**로 변경된 키만 `upsertBackupRecord` 실행.
  4. 업로드 도중 새로 변경된 키는 최신 `updatedAtByKey` 비교를 통해 `dirtyKeys`에서 제거하지 않고 재예약(경합 유실 방지).
- **오프라인 복귀 시**:
  - `window` `'online'` 이벤트 및 `document` `'visibilitychange'`(`visibilityState === 'visible'`) 발생 시 `pendingBackup === true`면 디바운스 대기 없이 **즉시** `flushPendingBackups()` 실행.
- **앱 최초 실행 시 (`restoreLatestBackupsOnStartup`)**:
  - `pendingBackup === true`이면 오프라인 변경분을 덮어쓰지 않고 먼저 클라우드로 즉시 업로드.
  - `pendingBackup === false`이면 `fetchBackupRecords(['theo', 'eden', 'shared'])` 조회 후, 원격 `updated_at`이 로컬 `updatedAtByKey[key]`보다 최신인 항목만 `applyRestoredBackup()`으로 자동 복원(`activeTab` 보존, 빈 원격 데이터가 로컬 진행도를 덮는 상황 차단).
  - 정상 조회(`rows !== null`) 결과 DB에 아직 행이 없는 현재 활성 키(`theo`, `shared`)는 현재 로컬 상태로 **즉시 초기 시드 백업** 수행.
- **현재 한계/참고**: 백업 레이어는 `'theo'`·`'eden'`·`'shared'` 키 분리를 지원하지만, 앱 UI의 다중 자녀 프로필 전환 스위처(민준↔민찬 전환 UI)는 아직 미구현 상태이며 현재 `activeProfileKey`는 기본값 `'theo'`로 동작합니다.

---

## 4. 영어 TTS 오디오 매핑 및 `1.0x`/`0.7x` 배속 제어 방식

### 4.1 대본 키 및 388개 오디오 레지스트리
- **대본 결정 (`src/data/englishSpeech.ts`)**:
  - `recordingKey(text, pronunciation?)`: 앞뒤 공백 제거 + 연속 공백 1칸 + 소문자 정규화 (`pronunciation` 있으면 `|<pronunciation>` 결합).
  - `quizSpeech(question, graded)`: 제출 전(`before`)과 채점 후(`after`) 대본을 엄격 분리. (총 600문항 = 제출 전 기존 210 + 단어 전용 26 + 채점 후 전용 364 → 고유 대본 **388개**).
- **레지스트리 (`src/data/english-recordings.json`)**:
  - 388/388 (100%) `status: "approved"`, 파일 경로 `generated/<sha256(key)>/voice.mp3`.
  - 음성 구성: `en-US-AriaNeural` 358개 + **`en-US-JennyNeural` 30개** (대문자 시작 1단어 30종: `Apple`~`Zebra` 26종 + 요일 4종).
  - **`Cat` 오독 수정 이력**: 기존 `en-US-AriaNeural`에서 1단어 `Cat`/`cat.`을 고유명사 `"Kate"`로 읽던 문제를 확인하고, 30종 1단어를 소문자+마침표(`cat.` 등, 요일은 `Monday.` 등) 정규화 + `en-US-JennyNeural`(-8%, 24kHz 48kbps mono) + 앞 `120ms`(5프레임)/뒤 `168ms`(7프레임) 정식 MPEG-2 Layer III 무음 패딩으로 재생성 및 실제 청취(`"Cat"`)·무결성 검증 완료.
- **검증 명령 (음성 변경 시 필수 실행)**:
  ```powershell
  node scripts/test-english-audio.mjs
  node scripts/generate-english-tts.mjs --verify
  ```

### 4.2 캐시 무효화 및 `1.0x`/`0.7x` 배속 제어 (`src/utils/tts.ts`, `StudyTab.tsx`)
- **단일 공용 오디오 인스턴스**: `sharedAudio` 1개만 재사용(모바일 iOS/Android 오디오 잠금 우회용, 첫 `pointerdown`/`touchstart`에 무음 WAV + `AudioContext.resume()`).
- **PWA/브라우저 캐시 무효화**: MP3 URL에 `english-recordings.json`의 `sha256` 앞 8자리를 쿼리스트링으로 부착 (`/audio/en/${entry.file}?v=${entry.sha256.slice(0, 8)}`). Workbox의 `url.pathname` 매칭은 그대로 유지되면서 새 파일 해시 변경 시 구버전 캐시를 자동 우회합니다.
- **배속 분리 (`StudyTab.tsx` → `speakEnglish`)**:
  - `모범 발음` / `다시 듣기`: `1.0x`
  - `느리게`: `0.7x` (`rate < 0.9 ? 0.7 : rate`)
- **브라우저·안드로이드 크롬 배속 풀림 방지 (5중 고정)**:
  1. `audio.defaultPlaybackRate = targetRate` + `audio.playbackRate = targetRate` + `preservesPitch = true`
  2. `audio.load()` 직후 `play()` 호출 **직전** 재적용
  3. `onloadedmetadata` 핸들러에서 재적용
  4. `onplaying` 및 `play().then(...)`에서 재적용
  5. **첫 `ontimeupdate` 시점**에 `|audio.playbackRate - targetRate| > 0.01`이면 1회 강제 재보정 후 핸들러 해제
- **폴백**: MP3 디코딩·로드 실패 시 `speakWithWebSpeechFallback`으로 자동 전환 (단, 자동 재생 차단 `NotAllowedError` 시에는 `onAutoPlayBlocked`로 '눌러서 듣기' 펄스 힌트 표시).

---

## 5. 6단계 체험형 튜토리얼 및 PWA 서비스 워커 자동 갱신 흐름

### 5.1 스타팅 아기 펫 3종 선택 + 6단계 튜토리얼
- **자동 선정 규칙 (하드코딩 없음)**:
  - **스타팅 아기 펫 3종** (`STARTER_PET_SPECIES_IDS`): `PET_SPECIES_LIST` 최저 입양가 3종 → `corgi`(0별), `cat`(300별), `triceratops`(450별). 선택 시 무료 입양 및 즉시 `stage: 'baby'`, `exp: 150`으로 방·모험 출전 슬롯 배치.
  - **환영 방 아이템 1종** (`getDefaultWelcomeDecorItem()`): 방 테마·상자 전용·기본 4종 제외 최저가 기본 등급 → `toy-plant-pot` (`새싹 작은 화분`, 150별).
  - **환영 모험 장비 1종** (`createDefaultWelcomeGear()`): 특수효과 없는 최저 기본 능력치 템플릿 + 최저 티어 `common` → `hat-thunder-dash` (`번개 질주 바이저`, ID `gear-tutorial-welcome`).
- **6단계 진행 상태 머신 (`TutorialOverlay.tsx` + `useGameStore.ts`)**:
  - **Step 1 (아기 펫 교감)**: `[data-tutorial="room-pet"]` 스포트라이트 (AI가 펫을 중앙 `x=50, y=72`에 고정 대기) → 터치 시 하트 3연속 이펙트 + `0.65초` 후 Step 2.
  - **Step 2 (학습으로 별 모으기)**: `nav-study` → `study-start-btn` → 퀴즈 풀이 중 비차단 상단 배너 → 1문제 정답(`recordQuizAnswer(true)`) 시 신규 유저 최소 30별 보장 + `nav-room` 복귀 안내 → 방 복귀 시 Step 3.
  - **Step 3 (상점 먹이 구매 및 급여)**: `nav-shop` → `shop-tab-food` → `shop-buy-snack` → `nav-room` → `room-feed-snack` 1회 급여 성공 시 **환영 방 아이템 1종 + 환영 모험 장비 1종 + 해당 장비 1레벨 강화 비용(`20별`)** 자동 지급 후 Step 4.
  - **Step 4 (방 꾸미기 배치)**: `room-deco-btn` → `DecoDrawer` 자동 카테고리 전환 → `deco-welcome-item` 클릭 시 배치 보장 + 서랍 닫기 + Step 5.
  - **Step 5 (모험 장비 장착 + 첫 강화 `+1` 체험)**: `nav-adventure` → `adv-tab-gear` (필터 자동 해제·환영 장비 최상단 정렬) → `adv-equip-welcome-gear` 장착 → 즉시 `adv-enhance-welcome-gear` 스포트라이트 → `+1` 강화 완료 후 올라간 능력치(`공격력 +2 · 체력 +6`)와 `"장비를 강화하면 모험에서 몬스터를 더 쉽게 이길 수 있어요!"` 카드 확인 시 Step 6.
  - **Step 6 (완료 보상)**: 축하 카드 `시작하기! (+100별)` 클릭 → 보너스 `100별` 지급(1회 한정 `tutorialRewardClaimed`) + `tutorialCompleted = true`.
- **보조 장치**:
  - **건너뛰기**: 우측 상단 상시 버튼. 클릭 시에도 환영 방 아이템·장비 2종이 누락 없이 자동 지급됨.
  - **학부모 '튜토리얼 다시 보기'** (`startTutorialReplay`): 기존 펫·별·학습 기록을 훼손하지 않고 `tutorialReplayMode = true`로 스타팅 선택부터 Step 6까지 전체 재체험 가능(중복 아이템·중복 보상 차단, Step 5 무료 체험 강화 지원).
  - **모바일 말풍선 안전 배치**: `width: min(calc(100vw - 32px), 360px)`, `left: 50%`, `transform: translateX(-50%)`(중앙 카드는 `translate(-50%, -50%)`), 위치 래퍼와 `animate-pop-in` 분리, `bubbleRef` 높이 측정 기반 상하 `16px` 클램핑.

### 5.2 PWA 오프라인 캐싱 및 자동 갱신 (`vite.config.ts`, `src/main.tsx`, `ParentModal.tsx`)
- **코드 스플리팅 (`manualChunks`)**: `vendor-react`, `vendor-supabase`, `vendor-ui`, `vendor-misc`, `data-audio-map`, `data-quizzes`, `engine-adventure` + 6개 lazy 모달/탭 청크 → 최대 단일 청크 `226.55 kB` (500 kB 경고 0건).
- **Workbox 전략**:
  - **프리캐시**: 앱 셸(`**/*.{js,css,html}`, 아이콘 2종, `manifest.webmanifest`) 22개 항목(`~1.09 MB`). `audio/**`와 `assets/**/*.{png,...}`는 `globIgnores`로 제외.
  - **런타임 캐시 (`CacheFirst`, 최대 600개, 90일)**:
    - `starry-pets-en-audio`: `/audio/en/*.mp3` (`rangeRequests: true` 포함)
    - `starry-pets-assets`: `/assets/**` 이미지 확장자만 매칭(JS/CSS 혼입 차단)
  - **즉시 교체 설정**: `registerType: 'autoUpdate'`, `skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`.
- **클라이언트 업데이트 감지 (`src/main.tsx`)**:
  - `registerSW({ immediate: true })` 등록 후 앱 실행 시 즉시 + **60초 주기** + `document` `visibilitychange`(`visible`) 복귀 시 `registration.update()` 호출.
  - `navigator.serviceWorker` `'controllerchange'` 발생 시 `hadController` + `isRefreshing` 2중 가드로 최초 설치 깜빡임과 무한 루프를 막고 **구버전→신버전 교체 시 1회만 `window.location.reload()`**.
- **배포 버전·SW 진단 표시 (`ParentModal.tsx`)**:
  - `vite.config.ts`에서 `__APP_VERSION__` (`package.json` `version`)과 KST(UTC+9) `__BUILD_TIME__` (`YYMMDD.HHmm`) 주입.
  - 학부모 설정창 최하단에 `v0.1.0 (YYMMDD.HHmm) · SW: {미지원|새 버전 대기 중|업데이트 설치 중|최신 캐시 활성|미등록}` 표시, 터치 시 `registration.update()` 수동 체크.

---

## 6. 최근 커밋 히스토리 요약 및 향후 작업 체크리스트

### 6.1 최근 커밋 히스토리 (`main`, 최신순)
| 커밋 | 요약 |
|---|---|
| `d0446b9` | Supabase 백업 테이블(`public.starry_pets_backups`)·컬럼 매핑 명시, 신형 공개 키 환경변수 폴백, 초기 시드 백업, 상세 콘솔 오류 로그 |
| `29be113` | 학부모 설정창 하단 앱 버전·KST 빌드 타임스탬프 및 SW 상태 표시(터치 수동 업데이트 체크) 추가 |
| `77f9557` | `virtual:pwa-register` 60초/포그라운드 복귀 자동 업데이트 감지 및 `controllerchange` 1회 자동 새로고침 추가 |
| `476f583` | 영어 MP3 URL `?v=<sha8>` 캐시 무효화 및 안드로이드 크롬 첫 `timeupdate` 배속 재보정 추가 |
| `23cd648` | 모바일 튜토리얼 말풍선 오른쪽 잘림 수정(`translate`/애니메이션 래퍼 분리, `min(calc(100vw - 32px), 360px)`, 상하 16px 클램핑) |
| `3a2c1f4` | `Cat` 포함 1단어 30종 `en-US-JennyNeural` 재생성, `1.0x`/`0.7x` 배속 분리, 개별 장비 `+1` 강화 및 Step 5 체험 튜토리얼 완성 |
| `2ea6c77` | 스타팅 아기 펫 3종 선택 및 기본 방 아이템·기본 장비 자동 선물 6단계 튜토리얼 추가 |
| `501ff65` | 학부모 설정창 프로덕션 대응 보너스 코드(`theoeden` +100,000별) 추가 |
| `d032c64` | 영어 600문항·388개 고유 대본 원어민 MP3 전량 생성 및 100% 검증 연동 |
| `2d15e68` / `a761c03` | V5 UI·모바일 대응 개선 및 신규 방 배경 3종·가구 PNG 투명화·연동 |
| `e4f84f7` | Starry Pets V5 완성 |

### 6.2 향후 작업 체크리스트 (미검증 / 후속 과제)
- [ ] **실기기(Android Chrome / iOS Safari PWA) 최종 E2E 검증**:
  - [ ] Vercel 프로덕션(`d0446b9`) 접속 후 학부모 설정창 하단 `v0.1.0 (YYMMDD.HHmm) · SW: 최신 캐시 활성` 확인 및 새 배포 시 백그라운드 복귀 → 자동 새로고침 동작 확인
  - [ ] Supabase `public.starry_pets_backups` 테이블에 `theo`·`shared` 행 실제 적재 확인 (콘솔에 `42501` 권한 오류가 뜨면 섹션 3.1의 `GRANT` SQL 추가 실행, Vercel 환경변수 `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` 또는 `VITE_SUPABASE_PUBLISHABLE_KEY` 확인)
  - [ ] 비행기 모드(오프라인) 학습·별 수급 → 온라인 복귀 시 자동 백업(`pendingBackup` true→false) 및 타 기기 복원 확인
  - [ ] 영어 `Cat` 문항 실제 청감 확인(`/kæt/`) 및 `모범 발음(1.0x)` vs `느리게(0.7x)` 속도 차이 실청감 확인
  - [ ] `360×800`, `390×844` 실기기에서 스타팅 3종 선택 → 6단계 튜토리얼(장비 장착·`+1` 강화 포함) 말풍선 위치·터치 통과·건너뛰기·학부모 '튜토리얼 다시 보기' 확인
- [ ] **다중 자녀 프로필 전환 UI (`theo` 민준 ↔ `eden` 민찬)**:
  - 현재 백업 스키마(`record_key: 'theo' | 'eden' | 'shared'`)와 `activeProfileKey` 기반은 준비되어 있으나, 상단바/시작 화면에서 민준(`theo`)과 민찬(`eden`) 프로필을 전환하고 로컬 프로필 스냅샷을 교체하는 UI·스토어 액션은 추후 구현 필요.
- [ ] **Google Play 스토어 TWA(Trusted Web Activity) 패키징 준비**:
  - [ ] 프로덕션 도메인 확정 및 `public/.well-known/assetlinks.json` (Android 앱 서명 SHA-256 지문) 배치
  - [ ] `manifest.webmanifest`에 `id`, `screenshots`, `categories`, maskable 전용 아이콘 분리 점검 및 Lighthouse PWA/성능 점검
  - [ ] Bubblewrap CLI(`@bubblewrap/cli`)로 Android TWA AAB 빌드 생성 및 내부 테스트 트랙 검증
  - [ ] 앱스토어/플레이스토어 심사 정책 점검(아동 대상 가족 정책, 외부 링크·학부모 게이트, 개인정보처리방침 URL)
- [ ] **미완성 소품 에셋 1종 보완(선택)**:
  - `src/data/decorations.ts`의 `wall-chalkboard`(꼬마 칠판 보드)는 현재 이미지 파일이 없어 SVG 폴백으로 렌더링됨 (`public/assets/furniture/wall_chalkboard.png` 추가 시 즉시 PNG 전환 가능).
