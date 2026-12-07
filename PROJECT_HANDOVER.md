# Starry Pets (스타리 펫츠) 프로젝트 인수인계 보고서

> 작성 기준일: 2026-12-06  
> 기준 경로: `c:\Users\jb201\OneDrive\바탕 화면\starry-pets`  
> 본 문서는 실제 소스코드, 설정 파일, 에셋 디렉터리, Git 상태를 직접 분석하여 작성되었습니다. 코드만으로 확인할 수 없는 항목은 **확인 불가**로 표기했습니다.

---

## 1. 프로젝트 기본 정보

### 앱 이름 및 개발 목적
- **앱 이름**: Starry Pets (스타리 펫츠)
- **개발 목적**: 유치원생부터 초등학교 6학년(만 5~13세) 아동을 대상으로 **영어·수학·한글 학습**과 **펫 육성·내 방 꾸미기·탑뷰 액션 모험**을 결합한 교육용 2D 카툰 웹앱(PWA).
- **핵심 철학**: 학습을 통해서만 단일 재화인 **학습 별(★)**을 획득하고, 이를 먹이·방 꾸미기·영구 강화·모험 입장권에 소비하는 학습 동기부여 선순환 구조.

### 주요 사용자 및 핵심 기능
- **주요 사용자**: 만 5~13세 어린이(학습자) 및 학부모(구구단 잠금 학부모 설정으로 난이도 고정·일일 모험 제한·학습 리포트 확인).
- **핵심 기능**:
  1. **학습(퀴즈)**: 영어·수학·한글 3과목 × 6단계 × 단계당 100문제(총 1,800문제), 단계 내 `하:중:상 = 7:2:1` 혼합 출제, 오답 복습 루프, 승급 추천 팝업, 모바일 내장 숫자 키패드, 영어 Neural MP3 + Web Speech API 2단계 발음 재생.
  2. **내 방 & 펫 육성**: 7종 펫(코기·치즈냥·티라노·트리케라·모찌·구름이·스피노사우루스), 알→아기→어린이→성체→무한 레벨(`Lv.9,999`), 다중 펫 자율 배회 FSM AI(최대 6마리 + 알 단계 표시), 4:3 방 자유 드래그 배치, 명예 진열장 & 132종 확장 뱃지 도감.
  3. **모험(탑뷰 액션 전투)**: 60fps Canvas 엔진(`AdventureEngine.ts`), Lv.1~9,999 무한 스테이지(UI 끝 미표기), 20배+ 대형 추적 카메라 맵(`2000×2600`, 줌 아웃 `0.68`, 미니맵·방향 화살표·근처 포털), 7종 펫 고유 기본 공격 & 개별 액티브 스킬, 특수 적 5종, 3페이즈 광폭화 보스, 5등급 45종 베이스 장비 & 8종 3부위 세트 최초 1회 고정 랜덤 패시브, 20종 3등급 시너지 카드, 4대 스탯(`Lv.999`/`Lv.200`) 및 펫별 개별 스킬(`Lv.100`) 무한 강화.
  4. **상점**: 선물 상자 뽑기, 먹이 구매, 방 꾸미기 직구, 새 펫 알 입양, 별 충전(준비중 안내).
  5. **학부모 설정**: 구구단 인증 잠금, 오늘의 학습 리포트, 과목별 난이도 고정, 일일 모험 횟수 제한, JSON 세이브 백업/복원/초기화.

### 최초 개발 목표와 현재 개발 방향
- **최초 목표 (V1~V4)**: 4개 탭 기본 구조, 과목별 기초 퀴즈, 4종 펫, Lv.1~10 스테이지, 4등급 장비, 2D 카툰 PNG 교체 기반 구축.
- **현재 개발 방향 (V5 완료 단계)**: 학습 1,800문제 확장, 보수적 별 경제, 7종 펫 + Lv.9,999 성장, 자유 드래그 내 방 + 멀티 펫 AI, 무한 스테이지 + 20배 대형 카메라 맵 + 3페이즈 보스, 5등급 세트 장비 + 3등급 시너지 카드, **펫 꾸미기(액세서리) 전면 삭제**, 모바일 1화면·키보드·오디오 사용성 최적화.

---

## 2. 개발 환경 및 기술 구조

### 사용 언어 및 프레임워크
- **언어**: TypeScript (`~5.8.3`)
- **프론트엔드**: React (`^19.1.0`), React DOM (`^19.1.0`)
- **번들러**: Vite (`^6.3.5`) + `@vitejs/plugin-react` (`^4.5.0`)
- **스타일링**: Tailwind CSS v4 (`^4.1.7`, `@tailwindcss/vite`)
- **상태 관리**: Zustand (`^5.0.5`, `persist` 미들웨어)
- **아이콘**: Lucide React (`^0.511.0`)
- **개발용 자산 처리 도구 (`devDependencies`)**: `sharp` (`^0.35.6`), `pngjs` (`^7.0.0`), `msedge-tts` (`^2.1.1`)

### 프론트엔드 및 백엔드 구조
- **프론트엔드 전용 SPA + PWA**: 별도의 백엔드 서버 없이 브라우저에서 100% 동작하는 클라이언트 사이드 아키텍처.
- **핵심 아키텍처 원칙 (`GEMINI.md` 규정)**:
  - **React UI 상태 (`src/store/useGameStore.ts`)**와 **60fps 전투 캔버스 루프 (`src/engine/AdventureEngine.ts`)**를 엄격히 분리.
  - `AdventureEngine`은 순수 TypeScript 클래스로 `requestAnimationFrame` 60fps 루프를 돌며, HUD 갱신(`onHudUpdate`), 시너지 선택(`onRequestSynergy`), 전투 종료(`onBattleEnd`) 콜백만 React(`BattleCanvas.tsx`)에 스로틀링 전달.

### 데이터베이스 및 서버 구성
- **데이터베이스**: 없음 (서버 DB 미사용).
- **클라이언트 영구 저장소**: 브라우저 `localStorage` (`name: 'starry-pets-storage-v4'`, 현재 스키마 **`version: 9`**, `migrate` + `sanitizePersistedState`로 구버전 세이브 자동 마이그레이션).
- **백업/복원**: 학부모 설정 모달(`ParentModal.tsx`)에서 JSON 내보내기/불러오기 제공.
- **서버 구성**: 없음 (정적 빌드 산출물 `dist/` 배포 구조).

### 외부 API 및 연동 서비스
- **Google Fonts**: `index.html`에서 `Fredoka`, `Jua`, `Noto Sans KR` 웹폰트 로드.
- **브라우저 내장 Web Speech API**: `window.speechSynthesis` (영어 MP3 미존재/실패 시 폴백 및 한글 읽기).
- **브라우저 Web Audio API**: `src/utils/sound.ts`에서 효과음(클릭, 정답, 오답, 사격, 대시, 스킬, 진화 팡파레 등) 신디사이저 생성.
- **Microsoft Edge Neural TTS (`msedge-tts`)**: 런타임 호출이 아닌 **개발 시점 오프라인 스크립트**(`scripts/generate-english-tts.mjs`)로 `public/audio/en/*.mp3` 사전 생성에 사용.
- **결제 / 인증 / 외부 서버 API**: 미연동 (`ShopTab.tsx`의 '별 충전' 탭은 추후 연동용 '준비중' 안내 화면).

### 전체 프로젝트 폴더 및 파일 구조
```text
starry-pets/
├── GEMINI.md                     # 프로젝트 개발 규칙 (한국어, SPEC.md 최우선, 빌드 검증 필수)
├── SPEC.md                       # V5 기능·수치·화면 기획 기준서
├── PROJECT_HANDOVER.md           # 본 인수인계 보고서
├── index.html                    # PWA 메타태그, 웹폰트 로드
├── package.json                  # 의존성 및 스크립트 (dev, build, preview)
├── vite.config.ts                # Vite + React + Tailwind v4 설정
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── public/
│   ├── manifest.json             # PWA 매니페스트
│   ├── icon-192.png / icon-512.png
│   ├── audio/en/                 # 영어 원어민 Neural MP3 (현재 90개 존재)
│   └── assets/
│       ├── rooms/                # 방 테마 배경 PNG (8개: 5개 연동 + 3개 신규 미연동)
│       ├── furniture/            # 침대·창문·러그·장난감·벽장식 PNG (39개: 21개 연동 + 18개 신규 미연동)
│       ├── pets/                 # 7종 펫 알/기본/성체 PNG (21개 전원 투명화·연동 완료)
│       ├── monsters/             # 일반·특수 5종·보스 PNG (14개 전원 투명화·연동 완료)
│       └── items/                # 18종 장비·트로피·먹이·별코인 등 PNG (30개 전원 투명화·연동 완료)
├── scripts/
│   ├── clean-all-assets.mjs      # 외곽 흰 배경 flood-fill 투명화 배치 스크립트
│   ├── clean-boss-pngs.mjs
│   ├── clean-pet-pngs.mjs
│   └── generate-english-tts.mjs  # 영어 Neural MP3 일괄 생성 스크립트
└── src/
    ├── main.tsx / App.tsx / index.css / vite-env.d.ts
    ├── types/
    │   ├── game.ts               # 전역 GameState, 펫, 꾸미기, 5등급 장비, 스테이지, 학부모 설정 타입
    │   └── quiz.ts               # 퀴즈 문제, 난이도 라벨, 티어 타입
    ├── store/
    │   └── useGameStore.ts       # Zustand 전역 스토어 + persist v9 마이그레이션
    ├── engine/
    │   ├── types.ts              # 20종 3등급 시너지 카드, HUD 스냅샷, 엔진 설정 타입
    │   └── AdventureEngine.ts    # 60fps 탑뷰 액션 전투 캔버스 엔진
    ├── data/
    │   ├── pets.ts               # 7종 펫 마스터 데이터, Lv.9,999 경험치 곡선, PNG 경로 매핑
    │   ├── badges.ts             # 132종 확장 뱃지 마스터 데이터
    │   ├── decorations.ts        # 51종 방 꾸미기 마스터 데이터 (액세서리 10종 삭제 완료)
    │   ├── gears.ts              # 5등급 45종 베이스 장비, 8종 3부위 세트, 12종 고정 랜덤 패시브
    │   ├── stages.ts             # Lv.1~9,999 동적 무한 스테이지 생성기, 5테마·10보스 순환
    │   └── quizzes/
    │       ├── index.ts          # 7:2:1 혼합 출제 엔진 (buildQuizSet)
    │       ├── english.ts        # 영어 1~6단계 600문제
    │       ├── math.ts           # 수학 1~6단계 600문제
    │       └── korean.ts         # 한글 1~6단계 600문제
    ├── utils/
    │   ├── sound.ts              # Web Audio API 카툰 효과음 합성기
    │   └── tts.ts                # 모바일 호환 단일 공용 Audio + 첫 터치 잠금 해제 + Web Speech 폴백
    └── components/
        ├── layout/               # TopBar.tsx, BottomNav.tsx
        ├── room/                 # RoomTab, RoomStage, DecoDrawer, DecorIllustration, PetIllustration, ShowcaseModal, BadgeCollectionModal
        ├── study/                # StudyTab, QuizMultiple, QuizInput(내장 숫자 키패드), QuizOrder, QuizVisuals
        ├── adventure/            # AdventureTab, BattleCanvas, SynergyModal
        ├── shop/                 # ShopTab, GiftBoxModal
        └── parent/               # ParentModal
```

---

## 3. 현재 개발 진행 상황

### 전체 개발 완성도 추정치
- **약 92% (V5 핵심 기능 100% 구현 완료, 출시 전 에셋 마무리·실기기 검증·배포 절차 잔여)**

### 개발 완료된 기능
- **학습 시스템**: 3과목 총 1,800문제, 7:2:1 혼합 출제, 오답 복습 루프, 90% 3연속 승급 추천 팝업, 학습→펫 EXP 직접 지급, `visualViewport` 키보드 대응, 수학 내장 숫자 키패드, 모바일 호환 단일 `Audio` + Web Speech 2단계 폴백.
- **내 방 & 펫 육성**: 7종 펫(스피노사우루스 포함) 알/아기/어린이/성체/Lv.9,999 성장, 알 단계 방 표시 및 흔들림 애니메이션, 다중 펫 자율 배회 FSM AI, 방 가구 자유 드래그 배치·다중 장난감/벽장식, 펫 꾸미기(액세서리) 전면 삭제, 명예 진열장 & 132종 뱃지 도감(Portal 최상위, 대표 뱃지 기능 삭제), 진화 모달 Portal 최상위 단일 캐릭터 연출.
- **모험(액션 전투)**: 무한 스테이지(UI 끝 미표기), 출전 펫 독립 선택, 20배+ 대형 추적 카메라 맵(줌 아웃 `0.68`, 장애물 55~58% 축소, 미니맵, 외곽 방향 화살표, 방 클리어 근처 포털 + 비전투 이속 1.8배, 화면 밖 원거리 사격 차단), 7종 펫 고유 기본 공격 및 개별 액티브 스킬, 특수 적 5종 전용 PNG, 보스 3페이즈 광폭화 & 5종 위협 패턴, 5등급 45종 장비 & 18종 장비 PNG, 8종 3부위 세트 최초 1회 고정 랜덤 패시브, 부위·등급 필터 및 일괄 삭제, 20종 3등급 시너지 카드, 4대 스탯(`Lv.999`/`Lv.200`) & 펫별 스킬(`Lv.100`) 무한 강화.
- **상점 & 학부모 설정**: 5개 상점 탭(선물 상자, 먹이, 방 꾸미기, 새 알, 별 충전), 고정 플로팅 토스트(연속 구매 밀림 제거), 구구단 잠금 학부모 설정, 학습 리포트, JSON 백업/복원.

### 개발 중인 기능 (미커밋 작업 및 에셋 대기분)
- 현재 워킹 트리에 **수정된 소스 15개**가 아직 Git 커밋되지 않은 상태(`git status` 확인).
- `public/assets/rooms/`(3종) 및 `public/assets/furniture/`(18종)에 **신규 PNG 21개**가 막 추가되어 있으나, 아직 외곽 투명화 처리(가구 18종) 및 `src/data/decorations.ts` `imageUrl` 연결이 이루어지지 않은 상태.

### 아직 시작하지 않은 기능
- **영어 510개 추가 문제 MP3 일괄 생성**: 현재 `public/audio/en/`에는 90개 MP3만 존재(나머지 510개 영어 문제는 Web Speech API 폴백으로 동작).
- **남은 벽장식 5종 PNG 제작 및 연동**: `wall_stars.png`, `wall_shelf.png`, `wall_rainbow.png`, `wall_board.png`, `wall_wreath.png` (현재 카툰 SVG로 렌더링 중).
- **오프라인 캐싱용 Service Worker 등록**: `manifest.json`과 아이콘은 있으나 실제 오프라인 캐싱 SW(`vite-plugin-pwa` 등)는 미구성.
- **유료 '별 충전' 결제 연동**: 기획상 추후 확장용으로 '준비중' 상태.
- **프로덕션 코드 스플리팅**: 단일 JS 번들(`~598 kB`) 분할 최적화 미적용.

### 실제 작동이 확인된 기능 vs 테스트하지 않은 기능
- **확인 완료**:
  - `npm.cmd run build` (`tsc -b && vite build`) **TypeScript 오류 0건, 빌드 오류 0건** 확인.
  - 기존 에셋 91종(방 5, 가구 21, 펫 21, 몬스터 14, 아이템 30) 디스크·코드 교차 검증 및 투명화 완료 확인.
  - 사용자가 로컬 브라우저(`http://localhost:5173/`)에서 Phase 2~4 UI, 진화 모달, 상점 연속 구매, 학습 키보드, 모바일 영어 듣기 등을 직접 테스트하며 피드백을 반영.
- **충분히 테스트하지 않은 영역 (확인 불가 / 실기기 추가 검증 필요)**:
  - **최신 수정된 모바일 영어 듣기(`tts.ts`) 및 내장 숫자 키패드(`QuizInput.tsx`)의 실제 안드로이드 크롬 / iOS 사파리 PWA 단말기 테스트** (빌드만 검증됨, 실기기 검증 필요).
  - **Lv.100+ 초고스테이지 / Lv.9,999 펫 / 지수 비용 곡선 극한 구간 밸런스 검증**.
  - **자동화 단위/E2E 테스트(Vitest, Playwright 등)**: 테스트 코드 미작성.

---

## 4. 화면 및 디자인

### 현재 구현된 화면 목록
1. **공통 레이아웃**: `TopBar`(학습 별, 대표 펫 썸네일·경험치 바, 사운드 토글, 학부모 잠금), `BottomNav`(내 방 / 학습 / 모험 / 상점 4개 탭), 출석 보너스 배너, 신규 뱃지 토스트.
2. **내 방 (`RoomTab`)**: `RoomStage`(4:3 방, 배치 편집, 뱃지/진열장 버튼, 다중 펫 AI & 알 표시), 방 꾸미기 단독 버튼, `DecoDrawer`(방 꾸미기 6카테고리 + 함께 놀 펫), 퀵 먹이 주기 바, 성체 안내 카드, 진화 축하 모달(Portal), `ShowcaseModal`(Portal), `BadgeCollectionModal`(Portal).
3. **학습 (`StudyTab`)**: 과목·단계(1~6) 선택 및 진행률 화면, 10문제 풀이 화면(`QuizMultiple` / `QuizInput`+숫자 키패드 / `QuizOrder` / `QuizVisuals`), 오답 복습 안내 화면, 완주 보상 및 승급 추천 팝업.
4. **모험 (`AdventureTab`)**: 출전 준비(출전 펫 선택, 현재 STAGE 카드, 보스 프리뷰, 100★ 출발), 영구 강화(4대 스탯 + 펫별 개별 스킬), 5등급 세트 장비 관리(3슬롯, 활성 세트 배너, 부위/등급 필터, 일괄 정리 + 확인 Portal 모달), `BattleCanvas`(60fps 2D Canvas, HUD, 대시/스킬 버튼, 일시정지, 결과 화면), `SynergyModal`(3등급 3택 1).
5. **상점 (`ShopTab`)**: 5개 탭(선물 상자 + `GiftBoxModal`, 먹이, 방 꾸미기, 새 알, 별 충전) + 고정 플로팅 토스트.
6. **학부모 설정 (`ParentModal`)**: 구구단 인증 화면 → 학습 리포트·난이도 고정·일일 모험 제한·JSON 백업/복원/초기화.

### UI/UX 디자인 구성
- **스타일**: 2D 카툰 모바일 게임풍 (`cartoon-card`, `cartoon-btn`, `cartoon-badge` 커스텀 클래스, `#3D2314` 굵은 다크 브라운 테두리 및 하단 입체 그림자, 따뜻한 크림 `#FFF9EC` 배경, `#FFCF33`·`#4CC9F0`·`#FF6B9D`·`#52E082` 포인트 컬러).
- **레이아웃**: 모바일 세로 우선(`max-w-md sm:max-w-lg`, `360×740 ~ 390×844` 기준 1화면 최적화), 주요 모달은 `createPortal(..., document.body)` + `z-[9999]` + `max-h-[85dvh]` 내부 스크롤 구조.

### 수정하거나 개선해야 할 디자인 요소
- `public/assets/`에 방금 추가된 21개 신규 방/가구 PNG를 투명화·연동하면 상점과 내 방의 SVG 비중이 대폭 줄어들어 시각 통일감이 완성됨.
- `SPEC.md` 4번·5번·6번 일부 설명에 삭제된 구 기능 문구('대표 뱃지 3개 즐겨찾기 핀 고정', '액세서리 80~150별', "'아기' 뱃지")가 남아 있어 차기 문서 동기화 필요.
- `ParentModal.tsx` 및 `GiftBoxModal.tsx`도 `BadgeCollectionModal`·`ShowcaseModal`처럼 `createPortal(..., document.body)` + `z-[9999]`로 통일하면 모바일 레이어 안전성이 더 높아짐.

---

## 5. 오류 및 미해결 문제

### 현재 발생하는 오류 및 버그
- **TypeScript / Vite 빌드 오류**: **0건** (최근 빌드 통과 기준).
- **런타임 치명적 버그**: 현재 확인된 크래시 없음.

### 이전 개발 과정에서 해결하지 못한 문제 / 잔여 과제
1. **신규 추가된 21개 PNG 미처리·미연동**: `git status` 기준 untracked 상태인 방 배경 3종(`bg_forest_night`, `bg_spring_garden`, `bg_winter_snow`)과 가구 18종(`bed_*`, `rug_*`, `toy_*`, `wall_map`, `window_*`)이 아직 투명화(가구 18종) 및 `src/data/decorations.ts` 경로 연결이 안 되어 있음.
2. **영어 MP3 부분 커버리지**: `public/audio/en/`에 90개만 존재하여 V5에서 확장된 나머지 510개 영어 문제는 Web Speech API 폴백을 사용함(`scripts/generate-english-tts.mjs` 재실행 필요).
3. **모바일 PWA 실기기 오디오 최종 검증 필요**: `tts.ts`를 단일 공용 `Audio` + 첫 터치 잠금 해제로 개편했으나, iOS Safari Standalone PWA 및 Android Chrome 실기기에서 실제 발음 테스트 필요.

### 보안상 취약점
- **학부모 설정 구구단 잠금**: 아동용 경량 잠금(3~9단 구구단)이며 고학년 어린이는 풀 수 있음. 서버 인증이나 비밀번호 암호화 구조는 없음(클라이언트 전용 교육 앱 특성상 의도된 설계).
- **LocalStorage 조작 가능성**: 모든 재화·장비·기록이 평문 JSON으로 `localStorage`에 저장되어 개발자 도구로 수정 가능. (유료 결제나 멀티플레이어 랭킹 도입 전 반드시 백엔드 검증 필요)
- **민감 정보 노출 여부**: `.env` 파일 및 하드코딩된 API 키/토큰 없음 (확인 완료).

### 기능 충돌 및 개선이 필요한 코드
- `src/store/useGameStore.ts`가 약 1,880줄의 단일 파일로 비대해져 슬라이스(pet, study, room, adventure, badge) 분리를 권장.
- `src/engine/AdventureEngine.ts`도 약 2,000줄 이상으로 단일 클래스에 모든 렌더링/AI/이펙트가 모여 있어 모듈 분리(Renderer / EnemyAI / ProjectileSystem) 리팩터링 권장.
- `useGameStore.ts`와 `game.ts`에 구버전 세이브 호환용 `equippedAccessoryId`, `petAccessories`, `togglePetAccessory`(현재 `() => false` 반환)가 남아 있음(하위 호환 목적이므로 삭제 시 마이그레이션 주의).
- Vite 프로덕션 빌드 시 단일 JS 청크가 `598 kB`로 `500 kB` 경고가 발생함(퀴즈 데이터 1,800문제를 과목별 동적 `import()`로 분리하면 초기 로딩 속도 대폭 개선 가능).

---

## 6. 개발 및 실행 방법

### 로컬 폴더 경로
- `c:\Users\jb201\OneDrive\바탕 화면\starry-pets`

### 앱 실행 방법과 명령어
> **Windows PowerShell 주의**: 실행 정책으로 `npm`이 차단될 수 있으므로 **`npm.cmd`** 사용을 권장합니다.

```powershell
# 의존성 설치 (최초 1회)
npm.cmd install

# 로컬 개발 서버 실행 (기본 http://localhost:5173/)
npm.cmd run dev

# TypeScript 타입 체크 + 프로덕션 빌드
npm.cmd run build

# 프로덕션 빌드 결과 미리보기
npm.cmd run preview
```

### 필요한 프로그램 및 라이브러리
- **Node.js**: `v26.14.0` 확인 (권장 LTS 20+ 이상)
- **npm**: `11.21.3` 확인
- **주요 패키지**: `react`, `react-dom`, `zustand`, `lucide-react`, `vite`, `tailwindcss`, `@tailwindcss/vite`, `typescript`, `sharp`(이미지 투명화 스크립트용), `msedge-tts`(영어 MP3 생성 스크립트용).

### 환경변수 설정 방법
- 현재 프로젝트에 `.env` 파일 및 필요한 환경변수는 **없음**.

### Git 및 GitHub 연결 여부
- **Git 초기화**: 완료 (`main` 브랜치)
- **GitHub 원격 저장소**: 연결됨 — `origin` → `https://github.com/Thedendady/starry-pets.git`
- **최신 커밋**: `e4f84f7 Starry Pets V5 완성`
- **현재 미커밋 상태**: 수정된 소스 파일 15개(`M`) + 신규 untracked 이미지 21개(`??`).

### 서버 및 앱 배포 현황
- **배포 여부 / 호스팅 URL(Vercel, Netlify, GitHub Pages 등)**: 프로젝트 설정 파일에 배포 설정 파일(`vercel.json`, `netlify.toml`, `.github/workflows/` 등)이 없어 **확인 불가**.

---

## 7. 기존 개발 기록

### Gemini 및 Antigravity와 진행했던 주요 개발 내용
1. **1~4단계 (V1~V4)**: 4개 탭 기본 UI, 3과목 학습, 4종 펫 육성, 2D 카툰 PNG 전환, 영어 Neural MP3 90개 생성, 60fps 모험 전투 엔진·Lv.1~10 스테이지·4등급 장비·명예 진열장·학부모 설정·PWA 아이콘 구축.
2. **V5 Phase 1**: 과목별 600문제(총 1,800문제) 확장, 7:2:1 난이도 혼합 출제, 승급 추천 팝업, 131종 뱃지 도감, 보수적 별 경제, 성체 이후 `Lv.9,999` 무한 성장, 신규 펫 모찌·구름이 추가.
3. **V5 Phase 2**: 내 방 4:3 공간 확대, 포인터 드래그 자유 배치, 장난감/벽장식 다중 배치, 최대 6마리 멀티 펫 자율 AI, 모찌·구름이 PNG 투명화 연동.
4. **V5 Phase 3**: 신규 장난감 10종 PNG 투명화 연동, 스테이지 선택 UI 제거 및 `Lv.9,999` 무한 진행(끝 미표기), 출전 펫 독립 선택, 20배+ 대형 추적 카메라 맵(`2000×2600`, 줌 아웃 `0.68`), 미니맵·방향 화살표·근처 포털·비전투 이속 1.8배, 화면 밖 원거리 사격 차단, 특수 적 5종 전용 PNG(`mob_speedster`, `mob_missile`, `mob_shielded`, `mob_toxic`, `mob_spawner`).
5. **V5 Phase 4 & 긴급 수정**: 18종 장비 PNG 투명화·매핑, 5등급 45종 장비 & 8종 3부위 세트 최초 1회 고정 랜덤 패시브, 부위·등급 일괄 삭제, 20종 3등급 시너지 카드, 4대 스탯(`Lv.999`/`Lv.200`) & 펫별 스킬(`Lv.100`) 무한 강화, 7번째 신규 펫 **스피노사우루스(`spino`)** 풀 패키지(아쿠아 제트 창·해일 쓰나미·공룡 삼총사 뱃지), 7종 펫 고유 기본 공격 차별화, 장애물 축소, 보스 3페이즈 광폭화, 알 단계 방 표시 수정, 진화 모달 Portal 중복 수정.

### 이전에 결정한 개발 방향과 요구사항
- `GEMINI.md` 규칙: 모든 설명·주석·커밋은 한국어, `SPEC.md` 최우선 기준, React 상태(`useGameStore.ts`)와 60fps Canvas(`AdventureEngine.ts`) 엄격 분리, 작업 완료 전 `npm.cmd run build` 0 오류 검증 필수.
- UI 규칙: 무한 스테이지의 끝(`/ 9,999`, `최종 스테이지`)을 UI에 절대 표기하지 않음.
- 이미지 포맷 주의: 사용자가 추가하는 `.png` 파일은 실제로 WebP 포맷인 경우가 많아 `pngjs`가 실패하므로 반드시 **`sharp`**로 디코딩 후 외곽 flood-fill 투명화 + 진짜 PNG로 저장해야 함.

### 마지막으로 작업한 내용
1. 진화 축하 모달(`RoomTab.tsx`)을 `createPortal` 최상위(`z-[9999]`) + 단일 캐릭터 스테이지로 수정해 방 가구/펫 겹침 제거.
2. 모바일 1화면 최적화(`TopBar`, `BottomNav`, `RoomTab`), 학습 키보드 가림 해결(`StudyTab` `visualViewport`, `QuizInput` 내장 숫자 키패드), 상점 고정 플로팅 토스트(`ShopTab`), **펫 꾸미기(액세서리) 전면 삭제** 및 미제작 PNG 26종 목록 추출.
3. 모바일(Android Chrome, iOS Safari PWA) 영어 듣기 재생 문제 해결(`tts.ts` 단일 공용 `Audio` + 첫 터치 잠금 해제 + Web Speech 50ms 안전 폴백 + `StudyTab` `'눌러서 듣기'` 펄스 힌트).

### 다음으로 진행하기로 했던 작업
- 사용자가 새로 추가한 **방 배경 3종 + 가구 18종 PNG(총 21개 untracked 파일)**의 외곽 흰 배경 투명화(`sharp` flood-fill, 방 배경 제외) 및 `src/data/decorations.ts` `imageUrl` 연결.
- 나머지 벽장식 5종 PNG 제작·연동 및 영어 추가 510문제 Neural MP3 일괄 생성.
- 미커밋 작업 정리 후 Git 커밋/푸시 및 모바일 실기기 QA·정적 호스팅 배포.

---

## 8. 향후 개발 계획

### 우선순위별 남은 작업
| 우선순위 | 작업 내용 | 비고 |
| :---: | :--- | :--- |
| **P0 (즉시)** | 새로 추가된 untracked 가구 18종 `sharp` 외곽 투명화 + 방 3종 포함 21개 `decorations.ts` `imageUrl` 연결 | 디스크에 이미 파일 존재 |
| **P0 (즉시)** | 현재 미커밋 변경사항 15개 + 신규 21개 PNG 검수 후 Git 커밋 및 `origin/main` 푸시 | 작업 분실 방지 |
| **P1 (높음)** | 안드로이드 크롬 / iOS 사파리 PWA 실기기에서 영어 듣기(`tts.ts`), 내장 숫자 키패드, 터치 조이스틱 동작 검증 | 실기기 필수 QA |
| **P1 (높음)** | `scripts/generate-english-tts.mjs` 실행으로 V5 확장 영어 510문제 MP3 추가 생성(총 600개 완성) | 현재 90/600개 |
| **P2 (중간)** | 남은 미제작 벽장식 5종 PNG 추가 및 `SPEC.md` 삭제된 구 문구(액세서리·대표 뱃지 등) 동기화 | 시각 완성도 100% |
| **P2 (중간)** | 퀴즈 데이터 과목별 동적 `import()` 코드 스플리팅 및 `ParentModal`/`GiftBoxModal` Portal 통일 | 초기 로딩 최적화 |
| **P3 (출시)** | Service Worker 오프라인 캐싱 구성, 정적 호스팅(Vercel/Netlify/Cloudflare Pages) 배포, 도메인·HTTPS 연결 | PWA 설치 지원 |

### 실제 서비스 출시까지 필요한 절차
1. P0~P1 작업 완료 및 `npm.cmd run build` 0 오류 확인.
2. HTTPS 지원 정적 호스팅(Vercel, Netlify, Cloudflare Pages 등)에 `dist/` 배포 (`https://` 환경이어야 PWA 설치 및 iOS/Android 오디오·Speech API가 정상 동작).
3. 실제 모바일 단말기(iOS Safari 홈 화면 추가 PWA + Android Chrome)에서 학습·소리·전투·LocalStorage 영구 저장 E2E 점검.
4. (추후 유료 결제/계정 동기화 도입 시) 백엔드 API·인증·결제 심사 절차 별도 진행.

---

## 9. AI 개발 인수인계

다른 AI 개발 도구(ChatGPT, Claude, Cursor 등)가 프로젝트를 **처음부터 다시 만들지 않고 정확히 이어서 개발**할 수 있도록 핵심 파일과 작업 가이드를 정리합니다.

### 핵심 소스코드 파일 맵
| 파일 경로 | 역할 및 수정 시 참고사항 |
| :--- | :--- |
| `SPEC.md` / `GEMINI.md` | 전체 기획 기준 및 개발 규칙. 새 기능 추가 전 반드시 먼저 읽을 것. |
| `src/types/game.ts` | 전역 상태(`GameState`), 7종 펫, 5등급 장비, 스테이지, 학부모 설정 타입 정의의 단일 진실 원천. |
| `src/store/useGameStore.ts` | Zustand 전역 스토어(`persist` v9). 상태 필드 추가 시 반드시 `createInitialGameState`, `sanitizePersistedState`, `migrate`, `partialize`, `exportSaveJson`을 함께 갱신하고 `version`을 +1 할 것. |
| `src/engine/AdventureEngine.ts` | 60fps 순수 TypeScript 전투 캔버스 엔진. React 상태를 직접 참조하지 않으며 생성자 `config`와 콜백으로만 통신. 논리 월드 `2000×2600`, 뷰포트 `400×520`, `CAMERA_ZOOM = 0.68`. |
| `src/engine/types.ts` | 20종 3등급 시너지 카드(`SYNERGY_TEMPLATES`, `rollSynergyChoices`) 및 `BattleHudSnapshot` 정의. |
| `src/data/gears.ts` | 5등급 45종 베이스 장비, 8종 3부위 세트, 12종 고정 랜덤 패시브, `getGearIconUrl`, `resolveActiveSetBonus`. |
| `src/data/stages.ts` | `getStageConfig(stage)` Lv.1~9,999 무한 스테이지 결정론적 생성기, 5테마·10보스 순환. |
| `src/data/pets.ts` | 7종 펫(`corgi`, `cat`, `tyranno`, `triceratops`, `mochi`, `cloudy`, `spino`) 메타, `PET_PNG_BASE`, `HAS_STAGE_VARIANTS`, Lv.9,999 경험치 공식. |
| `src/data/decorations.ts` | 51종 방 꾸미기 마스터 데이터(액세서리 삭제됨). 신규 PNG 연동 시 `imageUrl`만 채우면 `DecorIllustration`이 자동 렌더링. |
| `src/data/quizzes/index.ts` | `buildQuizSet()` — 미풀이 문제 우선 + 7:2:1(`tier` 1:2:3) 혼합 출제 로직. |
| `src/utils/tts.ts` | 모바일 호환 단일 공용 `HTMLAudioElement` + 첫 터치 잠금 해제 + 2단계 Web Speech 폴백. |
| `src/components/room/RoomStage.tsx` | 4:3 방, 드래그 배치, 다중 펫 FSM AI, 알 단계 표시. 펫 방향 전환 시 이미지 래퍼만 `scaleX(-1)` 반전(말풍선·`Zzz` 반전 금지). |
| `src/components/study/QuizInput.tsx` | 숫자 문제 전용 내장 키패드(`readOnly` + `inputMode="none"`) 및 주관식 키보드 대응. |

### 이어서 개발할 때 권장 작업 순서
1. **환경 확인**: `npm.cmd run build`가 0 오류로 통과하는지 먼저 확인.
2. **대기 중인 21개 신규 PNG 연동**:
   - `public/assets/furniture/`의 untracked 18개 PNG를 `sharp` 외곽 flood-fill 투명화 처리(방 배경 `public/assets/rooms/` 3개는 배경이므로 투명화 금지!).
   - `src/data/decorations.ts`에서 해당 21개 아이템의 `imageUrl: ''`을 실제 `/assets/...` 경로로 채움.
3. **Git 커밋**: 변경사항 15개 + 신규 PNG 21개 + `decorations.ts`를 커밋 및 푸시.
4. **영어 MP3 확장(선택)**: `scripts/generate-english-tts.mjs`를 `src/data/quizzes/english.ts` 600문제 전체 대상으로 실행(네트워크 필요).
5. **실기기 QA 및 배포**: `npm.cmd run build` → `dist/` 배포 → 모바일 실기기 검증.

### 절대 주의사항 (함정 방지)
1. **Windows PowerShell 명령어**: `npm` 대신 **`npm.cmd`** 사용, `&&` 대신 `;` 사용.
2. **PNG 파일 포맷 함정**: 사용자가 추가한 `.png` 파일 중 상당수가 WebP 인코딩 파일임. `pngjs`를 쓰면 파싱 에러가 나므로 **반드시 `sharp`를 사용**해 RGBA raw 버퍼로 디코딩한 뒤 외곽 flood-fill 투명화 후 진짜 `.png()`로 저장할 것.
3. **React ↔ Canvas 분리 유지**: `AdventureEngine.ts` 내부에서 Zustand 스토어를 직접 구독하거나 매 프레임 React `setState`를 호출하지 말 것(60fps 드랍 원인).
4. **모달 레이어 규칙**: `RoomStage` 내부 요소가 `z-[150]`까지 사용하므로, 모든 모달은 반드시 `createPortal(..., document.body)` + `z-[9999]`로 렌더링할 것.
5. **무한 스테이지 UI 규칙**: 내부 상한은 `9,999`이나 UI 어디에도 `/ 9,999`, `최종 스테이지`, `총 스테이지 수`를 표기하지 말 것.
6. **LocalStorage 하위 호환**: 기존 사용자 세이브가 깨지지 않도록 `useGameStore.ts`의 `name: 'starry-pets-storage-v4'` 키를 유지하고, 구조 변경 시 `version` 증가 + `migrate` 안전 처리 필수.
7. **완료 전 필수 검증**: 모든 코드 수정 작업 후 반드시 `npm.cmd run build` (`tsc -b && vite build`)로 TypeScript 및 빌드 오류 0건을 확인할 것.
