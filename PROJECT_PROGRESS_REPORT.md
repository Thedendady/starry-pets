# Starry Pets 프로젝트 전체 진행 현황 리포트 (`PROJECT_PROGRESS_REPORT.md`)

> **작성 기준일**: 2026-12-08  
> **저장소**: `https://github.com/Thedendady/starry-pets.git` (`main` 브랜치, 최신 커밋 `6b94595` · 1~3단계 기준 커밋 `c1728d2`, `origin/main` 동기화)  
> **문서 성격**: 로컬 저장소의 실제 소스코드, Git 히스토리, 설정 파일, 테스트 결과를 전수 확인하여 작성한 현황 보고서 (외부 AI 검토 및 Google Play TWA 출시 의사결정용)

---

## 0. 문서 활용 요약 (핵심 수치 및 다음 실행 우선순위 TOP 5)

### 핵심 현황 요약표

| 구분 | 기준 항목 | 실제 확인 수치 / 상태 | 근거 파일 |
|---|---|---|---|
| **버전 / 커밋** | 앱 버전 / 최신 커밋 | `v0.1.0` / `6b94595` (`c1728d2` 1~3단계 + 신규 꾸미기 15종 반영, `origin/main` 동기화) | `package.json`, `git log` |
| **워킹트리 상태** | 로컬 작업 상태 | 클린 상태 (신규 작성된 `PROJECT_PROGRESS_REPORT.md`만 미추적) | `git status` |
| **학습 콘텐츠** | 과목별 퀴즈 은행 | **총 1,800문항** (영어 600 · 수학 600 · 한글 600, 1~6단계 × 100문항) | `src/data/quizzes/*.ts` |
| **영어 음성** | 원어민 MP3 매핑 | **388 / 388개(100%)** 승인 · SHA-256 검증 통과 (총 5.11 MB) | `src/data/english-recordings.json` |
| **게임 콘텐츠** | 펫 / 뱃지 / 장비 | 펫 **7종** · 뱃지 **132종** · 장비 **45종** 베이스(9세트 · 12패시브 · +20강) | `pets.ts`, `badges.ts`, `gears.ts` |
| **방 꾸미기** | 아이템 / 선물 상자 풀 | 총 **66종**(기존 51종 + 신규 5세트·15종) · 선물 상자 풀 **47종** 유지 | `src/data/decorations.ts` |
| **저장 / 백업** | 로컬 / 클라우드 | `starry-pets-storage-v4` (`persist` v12) + Supabase Anonymous Auth `(family_id, profile_id)` | `useGameStore.ts`, `supabase/schema.sql` |
| **빌드 / PWA** | 프로덕션 빌드 | `npm.cmd run build` **오류 0건 · 청크 경고 0건** · PWA precache **22 entries** | `vite.config.ts`, `dist/sw.js` |
| **출시 미비 항목** | 스토어 필수 요건 | 공식 Azure AI Speech 음원 교체, `/privacy` 페이지, `assetlinks.json`, `.aab` 미완료 | `package.json`, `public/` |

### 다음 실행 우선순위 TOP 5

| 순위 | 과제 | 핵심 작업 내용 | 출시 블로커 여부 |
|---|---|---|---|
| **1** | **음원 라이선스 정규화 및 `msedge-tts` 제거** | `scripts/generate-english-tts.mjs --generate`로 공식 **Azure AI Speech(S0)** 388개 재생성, `package.json`에서 비공식 `msedge-tts` 제거(Vercel `install-scripts` 경고 해소), AI 생성 음성 고지 추가 | **필수 (법적·스토어 리스크)** |
| **2** | **개인정보·가족 정책(Families Policy) 아키텍처 확정 및 `/privacy` 구축** | v1.0에서 **완전 무수집(로컬 저장 + 수동 JSON 백업)**으로 갈지 **Supabase 익명 클라우드 백업**을 유지할지 결정 후, 공개 `/privacy` 개인정보처리방침 페이지 배포 및 Data Safety 작성 | **필수 (Google Play 심사)** |
| **3** | **실환경 E2E 최종 점검** | Supabase 클라우드 유지 시 `Anonymous Sign-Ins` + `supabase/schema.sql` 적용 후 2기기 충돌·복원 실통신 테스트, 실기기(360px/390px) PWA 업데이트 보류·프로필 전환·신규 15종 방 꾸미기 터치 드래그 확인 | **필수 (품질 보증)** |
| **4** | **Android TWA 패키징 및 비공개 테스트 착수** | `public/.well-known/assetlinks.json` 배포, Bubblewrap 등으로 `.aab` 빌드·서명, 스토어 그래픽 에셋·IARC 등급·비공개 테스트(테스터 참여) 진행 | **필수 (Play 스토어 출시)** |
| **5** | **v1.0 출시 후 유지율 기반 4단계 확장·수익화 검토** | 무광고 정책 유지 하에 1회성 패밀리 패스·선택형 꾸미기 테마 팩, 주간 선택 미션, 연습 모험 모드, 중복 장비 확정 교환, 기기 내 영어 따라 말하기 녹음 순차 검토 | **출시 후 고도화** |

---

## 1. 프로젝트 개요 및 기술 스택

### 1.1 앱 목적 및 대상 사용자
- **목적**: 학습(영어·수학·한글 퀴즈)으로 단일 재화인 **학습 별(★)**을 모아 펫을 육성하고, 내 방을 꾸미며, 60fps 탑뷰 액션 모험과 장비 강화를 즐기는 2D 카툰 교육 PWA 웹앱.
- **대상 사용자**: 유치원생 ~ 초등 6학년(만 5~13세, 6~7세 미취학 아동을 고려한 6단계 스포트라이트 튜토리얼 및 내장 숫자 키패드 지원) + 학부모(구구단/선택형 4자리 PIN 잠금, 일일·7일 주간 학습 리포트, 자녀별 학년 고정, 모험 횟수 제한).
- **현재 버전**: `0.1.0` (`package.json` 기준, `vite.config.ts`에서 `__APP_VERSION__` 및 KST 빌드 시각 `__BUILD_TIME__` 자동 주입).

### 1.2 Git 브랜치 및 최근 커밋 히스토리
- **원격 저장소**: `origin` → `https://github.com/Thedendady/starry-pets.git`
- **현재 브랜치**: `main` (`6b94595`, `origin/main`과 동일)

| 커밋 해시 | 날짜 | 요약 |
|---|---|---|
| `6b94595` | 2026-12-08 | 신규 방 꾸미기 5세트·15종 적용(최적화 PNG, 상점 세트 배지, 러그-알 보정, 선물 상자 풀 보존) 및 `art/` 원본 반영 *(커밋 메시지는 직전과 동일 문자열 사용)* |
| `c1728d2` | 2026-12-08 | **1~3단계 구현**: 백업 격리·충돌감지, 퀴즈 이어하기·다음날 오답복습, 프로필 분리·7일 리포트 |
| `d0446b9` | 2026-12-07 | Supabase 백업 테이블 및 컬럼 스키마 매핑 수정 |
| `29be113` | 2026-12-07 | 학부모 설정창 하단 앱 버전 및 서비스 워커 상태 표시 추가 |
| `77f9557` | 2026-12-07 | PWA 서비스 워커 자동 업데이트 감지 및 즉시 새로고침 기능 추가 |
| `476f583` | 2026-12-07 | 튜토리얼 말풍선 잘림 수정 및 영어 MP3 캐시 갱신 반영 |
| `23cd648` | 2026-12-07 | 튜토리얼 안내 말풍선 모바일 화면 잘림 수정 및 6단계 최신본 반영 |
| `3a2c1f4` | 2026-12-07 | 영어 발음·느리게 재생 배속 수정 및 장비 강화 체험 포함 6단계 튜토리얼 완성 |
| `2ea6c77` | 2026-12-07 | 스타팅 아기 펫 선택 및 기본 아이템·장비 자동 선물 6단계 튜토리얼 추가 |
| `501ff65` | 2026-12-07 | 학부모 설정창 테스트 코드(`theoeden`) 100,000별 지급 기능 추가 *(이후 `c1728d2`에서 DEV 전용 격리)* |
| `d032c64` | 2026-12-07 | 영어 388개 고유 대본 원어민 MP3 생성 및 전체 연동 |
| `2d15e68` / `a761c03` | 2026-12-07 | V5 UI·모바일 대응 개선 및 방·가구 26종 PNG 에셋 투명화·전체 적용 |
| `e4f84f7` | 2026-12-06 | Starry Pets V5 완성 |

- **현재 로컬 워킹트리 상태 (`git status -s` 확인)**:
  - 소스코드·에셋 모두 `6b94595`로 커밋·푸시 완료된 클린 상태이며, 신규 작성된 `PROJECT_PROGRESS_REPORT.md` 1건만 미추적.

### 1.3 기술 스택 (`package.json` · `vite.config.ts` 기준)
- **프론트엔드**: React `19.1.0`, React DOM `19.1.0`, Vite `6.3.5` (`@vitejs/plugin-react` `4.5.0`), TypeScript `~5.8.3`, Tailwind CSS `4.1.7` (`@tailwindcss/vite`), Lucide React `0.511.0`
- **상태 관리**: Zustand `5.0.5` (`persist` 미들웨어, `localStorage` 키 `starry-pets-storage-v4`, 현재 스키마 `version: 12`)
- **전투 엔진**: 순수 HTML5 Canvas 60fps 루프(`src/engine/AdventureEngine.ts`) — React 상태와 완전 분리
- **PWA**: `vite-plugin-pwa` `2.0.0` (Workbox `generateSW`, `registerType: 'autoUpdate'`, `skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`, 앱 셸 프리캐시 + `/audio/en/*.mp3`·`/assets/**` `CacheFirst` 90일/600개 런타임 캐싱)
- **오디오(TTS/효과음)**: 사전 생성 원어민 MP3 388개 + Web Speech API 2단계 폴백(`src/utils/tts.ts`), Web Audio API 효과음(`src/utils/sound.ts`)
- **DB/클라우드 백업**: `@supabase/supabase-js` `2.120.0`, Supabase Anonymous Auth 기반 가족·자녀 격리 테이블 `public.starry_pets_backups` (`supabase/schema.sql`)
- **빌드/에셋 개발 도구 (`devDependencies`)**: `msedge-tts` `2.1.1` *(출시 전 제거 대상)*, `sharp` `0.35.6`, `pngjs` `7.0.0`
- **배포**: GitHub `main` 푸시 연동 Vercel 자동 프로덕션 배포

### 1.4 디렉토리 구조
```text
starry-pets/
├── AGENTS.md / GEMINI.md / SPEC.md / HANDOFF.md / BALANCE_FINAL_REPORT.md
├── PROJECT_PROGRESS_REPORT.md          # 본 진행 현황 리포트
├── package.json / vite.config.ts / index.html / tsconfig*.json
├── supabase/
│   └── schema.sql                      # 가족 격리 백업 테이블·이전 복원 지점·RLS 4종·권한 SQL
├── scripts/
│   ├── generate-english-tts.mjs        # Azure AI Speech REST 생성 및 --verify 무결성 검증
│   ├── test-english-audio.mjs          # 600문항 발화 정책·SHA-256·MPEG-2 프레임 경계 검사
│   ├── english-audio-candidates.json / 영어-음성-운영.md / review-english.html
│   └── clean-all-assets.mjs / clean-boss-pngs.mjs / clean-pet-pngs.mjs
├── art/                                # 신규 방 꾸미기 5세트·15종 고해상도 원본 보존 폴더
├── public/
│   ├── icon-192.png / icon-512.png / manifest.json
│   ├── assets/                         # 총 131개 PNG (rooms 8, furniture 58, pets 21, items 30, monsters 14)
│   └── audio/en/generated/<sha256>/    # 388개 영어 원어민 MP3 (voice.mp3 + record.json)
└── src/
    ├── main.tsx                        # SW 60초/포그라운드 업데이트 감지 + 퀴즈·전투 중 리로드 보류
    ├── App.tsx                         # 탭 라우팅(React.lazy 코드 스플리팅), 출석·백업·안전 리로드 훅
    ├── index.css / vite-env.d.ts
    ├── types/ (game.ts, quiz.ts)
    ├── store/useGameStore.ts           # Zustand 단일 스토어 (경제·학습·육성·방·장비·프로필·튜토리얼)
    ├── lib/ (supabase.ts, cloudSync.ts)# 익명 인증·충돌 감지·previous_state_json 복원·오프라인 동기화
    ├── utils/ (tts.ts, sound.ts)       # 공용 Audio MP3·배속 5중 고정·Web Speech 폴백·효과음
    ├── engine/ (AdventureEngine.ts, types.ts) # 60fps Canvas 탑뷰 전투 루프
    ├── data/
    │   ├── pets.ts / decorations.ts / gears.ts / badges.ts / stages.ts
    │   ├── englishSpeech.ts / english-recordings.json
    │   └── quizzes/ (english.ts, math.ts, korean.ts, index.ts)
    └── components/
        ├── layout/ (TopBar.tsx, BottomNav.tsx, FloatingToast.tsx)
        ├── room/ (RoomTab, RoomStage, DecoDrawer, DecorIllustration, PetIllustration, ShowcaseModal, BadgeCollectionModal)
        ├── study/ (StudyTab, QuizMultiple, QuizInput, QuizOrder, QuizVisuals)
        ├── shop/ (ShopTab, GiftBoxModal)
        ├── adventure/ (AdventureTab, BattleCanvas, SynergyModal)
        ├── tutorial/ (StarterPetModal, TutorialOverlay)
        └── parent/ (ParentModal)
```

---

## 2. 핵심 기능 구현 현황 (코드 기준 상세 명세)

### 2.1 학습 콘텐츠 및 영어 오디오 시스템
- **문제 은행 (`src/data/quizzes/`)**:
  - 영어(`english.ts`) **600문항**, 수학(`math.ts`) **600문항**, 한글(`korean.ts`) **600문항** — 총 **1,800문항** (과목별 1~6단계 × 각 100문항).
  - 모든 문제에 `tier` (1 기초 / 2 응용 / 3 심화)가 부여되어 10문제 세트 출제 시 **7 : 2 : 1 비율**로 미풀이 문항을 우선 출제(`buildQuizSet`).
  - `src/data/quizzes/index.ts`에 `QUIZ_BY_ID` 맵과 `getQuestionById(id)`를 구축해 이어하기 및 다음 날 오답 복습 문항 복원에 사용.
- **영어 MP3 388개 및 해시 캐시 무효화 (`src/data/englishSpeech.ts`, `english-recordings.json`, `src/utils/tts.ts`)**:
  - 영어 600문항의 제출 전/채점 후 발화 정책(제출 전 원문 210 · 단어 26 · 채점 후 전용 364)에서 추출된 **고유 대본 388개 전체 승인(`status: "approved"`) 및 SHA-256 지문 보유**.
  - 1단어 발음 왜곡(`Cat` 등 30종)은 소문자+마침표 정규화 + 앞뒤 무음 여유(`120ms/168ms`)로 재생성 완료.
  - MP3 요청 시 `/audio/en/${entry.file}?v=${entry.sha256.slice(0, 8)}` 쿼리를 붙여 브라우저·PWA Workbox 구버전 캐시를 자동 무효화.
- **1.0x / 0.7x 배속 분리 및 모바일 재생 안정화 (`src/utils/tts.ts`)**:
  - 모듈 전역 단일 공용 `HTMLAudioElement` 사용 + 앱 첫 터치(`pointerdown`/`touchstart`) 시 `AudioContext.resume()` 및 0.05초 무음 WAV 재생으로 iOS/Android 미디어 잠금 해제.
  - `targetRate`(`1.0` 또는 `0.7`)에 대해 `defaultPlaybackRate`, `playbackRate`, `preservesPitch`(벤더 접두사 포함)를 `src` 지정 직후 · `load()` 직후 · `loadedmetadata` · `playing` · `play().then()` · 첫 `timeupdate` 시점에 다중 보정해 안드로이드 크롬의 1.0x 초기화 현상을 방지.
  - `NotAllowedError` 자동 재생 차단 시 `onAutoPlayBlocked`로 UI에 `'눌러서 듣기'` 펄스 힌트 표시, 파일 오류 시 Web Speech API로 즉시 폴백.

### 2.2 첫 플레이 및 6단계 인터랙티브 튜토리얼
- **스타팅 아기 펫 3종 선택 (`src/components/tutorial/StarterPetModal.tsx`)**:
  - `STARTER_PET_SPECIES_IDS`가 `PET_SPECIES_LIST`에서 최저 입양가 3종(`corgi`, `cat`, `triceratops`)을 자동 선정하며, 선택한 펫은 알을 건너뛰고 즉시 아기(`baby`, 150 EXP)로 시작.
- **6단계 스포트라이트 튜토리얼 (`src/components/tutorial/TutorialOverlay.tsx`, `useGameStore.ts`)**:
  1. **Step 1 (교감)**: 내 방 아기 펫 터치 → 하트 3연발 반응.
  2. **Step 2 (학습)**: 학습 탭 이동 → 퀴즈 1문제 정답 → 별 획득(간식비 30★ 미달 시 부족분 1회 보전) → 내 방 복귀.
  3. **Step 3 (먹이 & 환영 선물)**: 상점 `먹이` 탭에서 일반 간식(30★) 구매 → 내 방에서 급여 → 데이터 배열에서 자동 선정된 기본 방 소품(`toy-plant-pot`, 150★) + 기본 등급(`common`) 모험 장비 1종 + `+1` 강화비(20★) 자동 선물.
  4. **Step 4 (방 꾸미기)**: 방 꾸미기 서랍 열기 → 환영 선물 소품 배치.
  5. **Step 5 (모험 장비 장착·첫 강화 체험)**: 모험 탭 → 선물 장비 장착 → **`+1` 강화 버튼 직접 체험** → 강화 상승치 확인 카드.
  6. **Step 6 (완료 보상)**: 튜토리얼 완료 보너스 **+100★** 지급(프로필별 1회 한정, 학부모 `튜토리얼 다시 보기` 리플레이 모드에서는 기존 재화·데이터 무손상 미리보기).
- **모바일 말풍선 중앙 고정**: 너비 `min(calc(100vw - 32px), 360px)`, `left: 50%`, `translateX(-50%)`로 좌우 16px 여백 보장 및 강조 대상 위치에 따라 상/하단 16px 안전 여백 내 `clamp` 배치.

### 2.3 펫 육성 · 방 꾸미기 · 전투 및 경제 시스템
- **학습 경제 (`useGameStore.ts`)**:
  - 획득: 1문제 정답 `+5★` & 대표 펫 `+8 EXP`, 10문제 완주 보너스 `+10★`(총 60★), 일일 첫 출석 `+15★`, 성체 레벨업 `+5★`, 뱃지 132종 최초 달성 보너스, 다음 날 오답 복습 `+10★/문제`(일일 상한 `30★`).
  - 소비: 일반 간식 `30★(+15 EXP)`, 특제 영양식 `75★(+40 EXP)`, **하루 첫 모험 무료(0★) · 2회차부터 `50★`**, 선물 상자 `100★`(중복 환급 `30★`, 희귀 6종 `400★` 직구), 방 가구 `150~230★`, 방 테마 `300~380★`.
- **펫 육성 (`src/data/pets.ts`)**:
  - 7종(`corgi`, `cat`, `triceratops`, `mochi`, `cloudy`, `tyranno`, `spino`), 진화 기준 `알(0) → 아기(150) → 어린이(600) → 성체(1,800)`, 성체 이후 Lv.1~9,999 무한 레벨(`floor(80 + 18 * L^0.72)`, `expFormulaVersion = 2`).
- **전투 및 장비 (`src/engine/AdventureEngine.ts`, `src/data/gears.ts`)**:
  - React UI와 분리된 60fps Canvas 탑뷰 오픈 필드(2000×2600, 무한 스테이지 내부 상한 9,999).
  - 45종 베이스 템플릿, 5등급(`common`~`legendary`), 9종 3부위 세트, 12종 최초 1회 고정 랜덤 패시브, **개별 장비 `+1~+20` 강화**(`floor((20 + 15 * L) * rarityFactor)`, 공격력·체력 즉시 누적), 영구 4대 스탯(`Lv.999` / 이속 `Lv.200`) 및 펫별 개별 스킬(`Lv.1~100`).
- **방 꾸미기 · 러그 · 알 위치 연동 (`src/data/decorations.ts`, `src/components/room/RoomStage.tsx`)**:
  - 4:3 방 스테이지, 단일 슬롯(테마/침대/창문/러그) + 다중 슬롯(장난감/벽장식), 편집 모드 드래그 자유 이동(벽 `y:12~44%`, 바닥 `y:52~88%`, `x:10~90%`), Y축 원근 z-index 정렬, 최대 6마리 자율 AI 배회.
  - 펫 알은 `computeEggPositions`로 러그 위치 변경·새로고침 시 자동 추적.
  - **신규 5세트·15종 반영 (`6b94595`)**: 달빛 천문대 · 도토리 우체국 · 산호 조개마을 · 딸기 빵집 · 반딧불 서재 각 침대/러그/바닥 소품 추가(총 66종, 180~230★), `excludeFromGiftBox: true`로 기존 선물 상자 풀 47종 확률 보존, 신규 비대칭 러그 3종(`편지봉투`, `딸기꽃 체크`, `반딧불 책갈피`)에 `eggAnchorOffsetX/Y` 바닥 중심 보정 적용 완료.
- **뱃지 컬렉션 (`src/data/badges.ts`)**:
  - 코드 기준 실제 등록 수는 **132종**(출석 14 + 과목 72 + 습관 12 + 펫 17 + 꾸미기 5 + 모험 12; 일부 주석/SPEC에 131종으로 기재된 경미한 수치 차이 확인).

### 2.4 1~3단계 고도화 구현 내역 (커밋 `c1728d2` 반영 완료)

#### 1단계: 저장·복원 안전성 및 배포 방어 코드
- **학습·전투 중 SW 자동 새로고침 보류 (`src/main.tsx`, `useGameStore.ts`, `StudyTab.tsx`, `BattleCanvas.tsx`, `App.tsx`)**:
  - `controllerchange` 발생 시 `isQuizInProgress || isBattleInProgress`이면 즉시 리로드하지 않고 `pendingAppUpdate = true` 저장.
  - 퀴즈 결과 종료/나가기 또는 `내 방` 탭 복귀 시 `applyPendingAppUpdateIfSafe()`가 1회 안전 새로고침 수행(`pendingAppReloadTriggered`로 중복 차단).
- **프로덕션 치트 코드 완전 격리 (`useGameStore.ts`, `ParentModal.tsx`)**:
  - `redeemBonusCode`(+100,000★), `devGrantTestStars`, `devUnlockStages` 및 관련 UI를 `import.meta.env.DEV` 내부로 완전 격리해 프로덕션 번들에서 제거. `SPEC.md` 현행화 완료.
- **Supabase Anonymous Auth 가족 격리 백업 & 충돌 감지 (`supabase/schema.sql`, `src/lib/supabase.ts`, `src/lib/cloudSync.ts`)**:
  - `auth.signInAnonymously()`로 발급된 `auth.uid()`를 `family_id`로 사용하고, PK를 `(family_id, profile_id)`로 변경(구 `record_key` 테이블은 `starry_pets_backups_legacy`로 자동 보존 마이그레이션).
  - RLS 4종(`select`/`insert`/`update`/`delete`, `to authenticated`, `auth.uid() = family_id`) 적용 및 `anon` 권한 `revoke`.
  - 덮어쓰기 직전 서버 행을 조회해 `detectBackupConflict`로 충돌 판정, 기존 `state_json`을 `previous_state_json`에 보관.
- **학부모 설정창 백업 UI & 선택형 4자리 PIN (`src/components/parent/ParentModal.tsx`)**:
  - 수동 JSON 내보내기/가져오기 복원, 실시간 백업 상태 배지(`기기에 저장됨`/`업로드 대기`/`동기화 중...`/`충돌 확인 필요`), 마지막 백업 시각, 수동 동기화 재시도, 충돌 3지선다(`현재 기기 유지`/`서버 최신 복원`/`이전 지점 복원`), 직전 복원 지점 불러오기.
  - 기본 구구단 인증을 유지하면서 원할 때만 켜는 **선택형 4자리 PIN 잠금** 토글(`pinEnabled`, `pinCode`) 추가.

#### 2단계: 학습 지속성 강화
- **10문제 이어하기 및 중복 보상 차단 (`src/types/game.ts`, `useGameStore.ts`, `StudyTab.tsx`)**:
  - 진행 중 퀴즈 상태(`ActiveQuizSession`: `sessionId`, `mode`, `subject`, `grade`, `phase`, `questionIds`, `currentIdx`, `wrongQueueIds`, `answerLogs`, `firstTryCorrectCount`, `earnedQuestionStars`)를 프로필별 `localStorage`에 실시간 저장하고 `이어 풀기` / `처음부터 다시` 카드 제공.
  - 완료된 `sessionId`를 `completedSessionIds`(최대 200건)에 기록해 재제출·재접속 시 `alreadyCompleted: true` 반환 및 별·풀이 수 중복 적립 차단.
- **다음 날 오답 최대 3문제 복습 모드 (`useGameStore.ts`, `StudyTab.tsx`)**:
  - 1차 시도 오답을 KST 날짜(`getKstDateString`)와 함께 `wrongHistory`(최대 300건)에 기록.
  - 날짜가 지나면 미복습 오답 최대 3건을 `어제 틀린 문제 N개 복습하기` 카드로 노출, 복습 정답 시 문제당 `+10★` 지급(일일 최대 `DAILY_NEXT_DAY_REVIEW_STAR_CAP = 30★`, `dailyRecords[today].nextDayReviewCorrectCount` 집계).

#### 3단계: 자녀 프로필 분리 및 7일 주간 리포트
- **자녀 프로필 전환 및 데이터·난이도 완전 분리 (`TopBar.tsx`, `ParentModal.tsx`, `useGameStore.ts`)**:
  - 기본 `Theo`(`theo`), `Eden`(`eden`) 제공 및 학부모의 새 프로필 추가(`addProfile`)·이름 수정(`renameProfile`) 지원.
  - `persist` v11 → v12 마이그레이션으로 기존 데이터 무손실 보존. `profileSnapshots`와 Supabase `(family_id, profile_id)`에 펫·별·방·장비·튜토리얼·이어하기·오답·일일 로그·**과목별 학년 고정(`fixedGradeBySubject`)**을 프로필별로 완전 분리 저장(공용 설정 `soundEnabled`, `dailyAdventureLimit`, `pinEnabled`/`pinCode`만 `'shared'` 공유).
  - 승급 추천 팝업(90% 이상 3연속)은 학부모 고정 단계가 있을 때 덮어쓰지 않고 항상 고정 단계 최우선.
- **최근 7일 주간 학습 리포트 (`ParentModal.tsx`, `computeWeeklyStudyReport`)**:
  - `오늘의 학습 리포트` 바로 아래에 선택 자녀의 최근 7일(KST, 8일 이전 제외) **공부한 날(출석 일수)**, **첫 시도 정답률(%)**, **다음 날 오답 복습 성공 수**, **과목별(한글/영어/수학) 풀이 수·정답률** 표시.

---

## 3. 검증 및 배포 현황

### 3.1 프로덕션 빌드 결과 (`npm.cmd run build`)
- **명령**: `tsc -b && vite build`
- **결과**: **성공 (종료 코드 0, TypeScript 오류 0건, Vite/Rollup 청크 크기 경고 0건)**.
- **PWA 산출물**: `dist/sw.js`, `dist/workbox-3c74349a.js`, `dist/manifest.webmanifest`, **precache 22 entries** (커밋 `c1728d2` 기준 `1134.28 KiB`, 현재 미커밋 15종 반영 빌드 기준 `1140.54 KiB`).
- **코드 스플리팅 청크**: `vendor-react`(223 kB), `vendor-supabase`(227 kB), `engine-adventure`(184 kB), `data-audio-map`(171 kB), `index`(60 kB), `data-quizzes`(56 kB), `AdventureTab`(37 kB), `StudyTab`(33 kB), `ParentModal`(23 kB) 등 지연 로딩 분할 유지.

### 3.2 자동화 테스트 통과 상세
- **1~3단계 통합 자동화 테스트 (`test-all-stages.mjs` → `ALL_STAGES_1_2_3_TESTS_PASSED`)**:
  - **[1단계]** 프로덕션(`DEV=false`) 빌드에서 `redeemBonusCode`/`devGrantTestStars`/`devUnlockStages` 완전 미존재 확인; `isQuizInProgress`·`isBattleInProgress` 중 `applyPendingAppUpdateIfSafe()` 차단 후 안전 시점 1회만 `reload()` 호출 확인; `detectBackupConflict` 충돌 감지·동일 스냅샷 무시·`previous_state_json` 유지 확인; 4자리 PIN 설정 저장 확인.
  - **[2단계]** 10문제 `activeQuizSession`의 `starry-pets-storage-v4` 영속화 및 `getQuestionById` 복원 확인; `recordStudySession` 동일 `sessionId` 재제출 시 `alreadyCompleted: true` 및 별·풀이 수 0 증가 확인; `wrongHistory` 어제 이전 최대 3문제 추출(당일 오답 제외) 및 4번째 복습 시 일일 `30★` 상한 초과 차단 확인.
  - **[3단계]** `Theo`↔`Eden`↔신규(`Minji`) 전환 및 이름 수정 시 별·펫·풀이·오답·튜토리얼·과목별 학년 고정 완전 격리(공용 PIN 유지) 확인; 비활성 프로필 원격 복원 격리 확인; 다중 프로필 및 구버전 단일 JSON 백업·복원 하위호환 확인; `computeWeeklyStudyReport` 7일 윈도우 집계(8일 전 데이터 제외, `studyDays=3`, `totalSolved=40`, `firstTryAccuracyPct=85%`, `nextDayReviewCorrectCount=5`) 확인.
- **영어 오디오 무결성 검사 (`node scripts/test-english-audio.mjs`)**:
  - **통과**: 600문항 발화 정책, 고유 대본 **388/388(100%)** 승인, SHA-256 일치, MPEG-2 Layer III 24kHz 프레임 경계 검사 통과(최소 11,232B, 총 5.11 MB).
- **신규 5세트·15종 꾸미기 검증 (`6b94595` 반영분)**:
  - `test-decor-15.mjs` (**`DECOR_15_INTEGRITY_AND_PERSISTENCE_PASSED`**): 66종 ID 중복 없음, 15종 PNG 실존, `GIFT_BOX_POOL` 47종 유지, 뱃지 조건 및 튜토리얼 선물(`toy-plant-pot`) 유지, 구매·차감·재구매 차단·혼합 배치·구버전 JSON 호환 통과.
  - 격리 로컬 프리뷰(`http://127.0.0.1:4179`, Supabase 미연동) 브라우저 검증: 상점 15종 로딩·별 부족 차단·3슬롯 구매·드래그 이동·새로고침 복원·5종 러그 좌/중/우 알 추적·5세트 스크린샷·PC z-order 확인 완료.

### 3.3 GitHub 푸시 · Vercel 배포 · 실기기 테스트 현황
- **GitHub / Vercel**: `c1728d2`(1~3단계 고도화) 및 `6b94595`(신규 방 꾸미기 5세트·15종)까지 `origin/main` 푸시 및 Vercel 프로덕션 자동 배포 연동 완료.
- **실기기 테스트 완료 / 미검증 구분**:
  - **완료**: PWA 서비스 워커 자동 갱신, 학부모 설정창 버전·SW 상태 표시, 영어 발음(`Cat` 및 `1.0x`/`0.7x` 배속), 6단계 튜토리얼 모바일 말풍선 중앙 정렬 등 `c1728d2` 이전 핵심 UX 실기기 확인 완료.
  - **미검증(실환경 확인 필요)**:
    1. Supabase 실프로젝트에서 `Anonymous Sign-Ins` 활성화 + `supabase/schema.sql` 적용 후 2대 기기 간 익명 인증 백업·충돌 감지·`previous_state_json` 복원 실통신 E2E.
    2. 실제 스마트폰(360px/390px)에서의 상단 바 프로필 드롭다운, 학부모 설정창 4자리 PIN·7일 리포트 스크롤, 신규 15종 방 꾸미기 터치 드래그.

### 3.4 Vercel 빌드 로그 경고 사항 및 정리 필요성
- **확인된 경고**: `package.json` `devDependencies`에 포함된 **`msedge-tts` (`^2.1.1`)** 및 하위 의존성 관련 `install-scripts` 경고(및 `sharp` 등 로컬 오프라인 에셋/음성 제작 전용 도구가 CI `npm install` 시 함께 설치됨).
- **문제점 및 정리 방안**:
  - `msedge-tts`, `sharp`, `pngjs`는 **런타임 웹앱 번들(`src/`)에서 전혀 import하지 않는 로컬 스크립트 전용 도구**임에도 `package.json` `devDependencies`에 들어 있어 Vercel 빌드 시간 증가 및 `install-scripts` 경고를 유발.
  - 공식 Azure AI Speech로 388개 음원 교체를 완료한 뒤 **`msedge-tts`를 `package.json`에서 완전 제거**하고, 이미지 처리 스크립트도 필요 시 별도 로컬 도구로 분리하면 Vercel 빌드 경고와 공급망 리스크를 동시에 제거할 수 있음.

---

## 4. Google Play 스토어(TWA) 출시 전 남은 과제 및 의사결정 체크리스트

### 4.1 음원 라이선스 정규화 (최우선)
- [ ] **현재 상태**: `src/data/english-recordings.json` 388개 전체가 비공식 `Microsoft Edge Neural TTS (msedge-tts)` (`en-US-AriaNeural` 358 + `en-US-JennyNeural` 30)로 생성되어 있어 상용 스토어 배포 시 Microsoft 이용약관 위반 리스크 존재.
- [ ] **실행 방법**: 이미 구현된 `scripts/generate-english-tts.mjs --generate`에 공식 **Azure AI Speech (Standard S0)** 키·리전(`AZURE_SPEECH_REGION`, `AZURE_SPEECH_KEY`, `STARRY_TTS_VOICE`, `STARRY_TTS_TERMS`)을 연결해 388개 전체 재생성(1단어 30종 무음 여유/정규화 로직 포함 검증) 후 `node scripts/test-english-audio.mjs` 통과 확인.
- [ ] **의존성 제거**: `package.json` 및 `package-lock.json`에서 `msedge-tts` 제거.
- [ ] **AI 음성 고지**: 앱 내 학부모 설정창 또는 개인정보처리방침/정보 영역에 *"영어 학습 음성은 AI 음성 합성(Azure AI Speech)으로 생성되었습니다"* 고지 문구 반영.

### 4.2 개인정보 및 Google Play 가족 정책 (Families Policy)
- [ ] **아키텍처 의사결정 (완전 무수집 vs Supabase 유지)**:

| 비교 항목 | 옵션 A: 완전 무수집 (v1.0 로컬 저장 + 수동 JSON 백업) | 옵션 B: Supabase Anonymous Auth 클라우드 백업 유지 |
|---|---|---|
| **Google Play Data Safety / 가족 정책 심사** | **"데이터 수집 안 함" 선언 가능** → 심사 통과 속도·안정성 최상 | 익명 UUID(`auth.uid()`), 게임 진행 JSON 전송을 **데이터 수집/전송으로 명시**해야 하며, 데이터 삭제 요청 경로·보관 기간 고지 필수 |
| **사용자 편의성** | 기기 분실·삭제 시 학부모 수동 JSON 백업 필요 | 오프라인 우선 + 온라인 복귀 자동 백업 + 직전 복원 지점 + 충돌 해결 |
| **운영 비용/장애 대응** | 백엔드 유지비·장애 리스크 0 | Supabase 프로젝트 모니터링·RLS·익명 세션 만료 관리 필요 |
| **권장 전략** | **v1.0 심사 안전 최우선 시 권장** (이미 `VITE_SUPABASE_*` 미설정 시 자동으로 로컬 단독 모드 동작) | **멀티 기기 가족 동기화 필수 시 선택** (`supabase/schema.sql` 적용 + 삭제 API/고지 보강) |

- [ ] **개인정보처리방침(`/privacy`) 페이지 구축**: 현재 저장소 내 `privacy` 관련 파일 0건. Vercel 프로덕션 도메인에 공개 접근 가능한 `/privacy` 페이지(한국어/영어, 수집 항목·보관·삭제 방법·연락처·아동 보호 고지) 추가 및 Play Console 등록.
- [ ] **학부모 게이트(Parental Gate) 점검**: 현재 기본 구구단 인증 + 선택형 4자리 PIN으로 외부 링크/설정/백업/초기화 보호 중. 향후 외부 URL(개인정보처리방침, 결제 등)이 추가될 경우 모든 외부 이탈 지점에 학부모 게이트 적용 여부 점검.

### 4.3 TWA 패키징 및 Google Play 출시 준비
- [ ] **Digital Asset Links 배포**: 현재 `public/.well-known/assetlinks.json` 미존재. Play App Signing SHA-256 지문으로 `assetlinks.json` 생성·배포해 TWA 주소창 없는 전체화면(Standalone) 검증 통과.
- [ ] **Android App Bundle(`.aab`) 생성**: Bubblewrap CLI 또는 PWABuilder로 패키지명·버전코드·아이콘(`icon-192.png`, `icon-512.png` maskable 확인)·스플래시 구성 후 서명된 `.aab` 생성.
- [ ] **스토어 등록 에셋 및 심사 요건 준비**:
  - 앱 아이콘(512×512), 그래픽 이미지(1024×500), 스마트폰·태블릿 스크린샷(최소 4~8장), 짧은/자세한 설명(한국어/영어).
  - 대상 연령(만 5~13세 포함 → **아동 대상 앱 / 가족 정책 프로그램** 신청), IARC 콘텐츠 등급 설문, 무광고 선언.
  - 개인 개발자 계정 기준 **비공개 테스트(Closed Testing)** 요건(테스터 opt-in 및 14일 연속 유지 등) 계획 수립 및 실행.

### 4.4 향후 수익화 및 4단계 확장 후보 (v1.0 이후 로드맵)
- **수익화 원칙 (무광고 정책 고정)**:
  - 아동 대상 앱 신뢰성과 가족 정책 준수를 위해 **제3자 광고 전면 배제(무광고)**.
  - **v1.0 무료 출시**로 실사용 피드백·유지율 검증 후, 학부모 게이트 뒤에서 **1회성 패밀리 패스(영구 잠금 해제)** 및 **선택형 꾸미기 테마 팩(능력치·학습 불균형 없는 순수 코스메틱)** 검토 (`ShopTab`의 `별 충전` 탭은 현재 준비중 화면 유지).
- **4단계 기능 확장 후보**:
  1. **주간 선택 미션**: 부담 없는 자율 목표(예: 주 3일 출석, 3과목 체험 등) 달성 시 꾸미기/별 소량 보상.
  2. **연습 모험 모드**: 하루 무료 1회 및 50★ 입장권과 별도로, 보상 없이 조작·스킬을 자유 연습할 수 있는 저부담 모드.
  3. **중복 장비 확정 교환(천장/분해 교환)**: 중복·저등급 장비를 분해/교환해 원하는 부위·세트 장비를 확정 획득하는 피로도 완화 장치.
  4. **기기 내 영어 따라 말하기 녹음**: 서버 업로드 없이 브라우저 로컬 메모리(`MediaRecorder`)로만 아이 발음을 녹음·즉시 재생해 원어민 MP3와 비교 청취(아동 음성 개인정보 미수집 유지).
