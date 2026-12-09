# Starry Pets 캐주얼 모바일 게임 UI 리뉴얼 보고서 (UI-1 · UI-2)

- **작성 기준일**: 2026-12-09
- **작업 범위**:
  - **UI-1**: 공통 입체 게임 버튼(3D Tactile Button), 알약형 상단 HUD(`TopBar.tsx`), 둥근 플로팅 독 하단 탭바(`BottomNav.tsx`), 모달·카드 게임 스킨 통일
  - **UI-2**: 내 방(`RoomStage.tsx`, `RoomTab.tsx`) Dreamy Room풍 미니어처 디오라마 박스 프레임, 하늘·별빛 발자국 배경, 미니 전구 가랜드, 가구·펫·알 접지 그림자 통일, 반투명 플로팅 구경 모드 버튼
- **보존 및 미실행 제약 준수**:
  - 기존 V6 방 꾸미기 71종(원근·창문 메타데이터 `floorMinY`/`floorMinX`/`floorMaxX`/`hasBuiltInWindow` 및 저장 좌표 `roomPlacement`), 3/3·4/4 컬렉션, 환경 애니메이션, 방 구경 모드 100% 보존
  - V7 3슬롯 세트 시각 이펙트 8종, 별빛 도전의 탑 100층·보스 20종 WebP·12종 패턴·뱃지 211종, 펫 7종, 학습 1,800문항, 영어 MP3 388개, 저장 키 `starry-pets-storage-v4` 및 `persist v13` 호환성 100% 보존
  - 전투 캔버스 내부 그래픽(`AdventureEngine.ts`) 미변경, 신규 이미지 생성·`npm install`·`git commit`·`git push`·외부 배포 미실행

---

## 1. 변경된 디자인 토큰 및 공통 유틸리티 (`src/index.css`)

| 클래스 / 토큰 | 역할 및 스타일 사양 |
|---|---|
| `.game-btn` | 캐주얼 게임 입체 버튼 기본 유틸리티 (`rounded-2xl`, `border: 2px solid #3D2314`, `border-bottom-width: 4px`, `min-height: 40px`, 상단 광택 하이라이트, 클릭 시 `translateY(2px)` + `border-bottom-width: 2px` 물리 눌림 피드백) |
| `.game-btn-primary` | 핑크/코랄 메인 CTA 그라데이션 (`#FF8AB5 → #FF6399`, 진한 베벨 `#9E2251`) |
| `.game-btn-secondary` | 크림 바탕 보조 버튼 (`#FFFDF7 → #FFF4DC`, 우드 베벨 `#8C6239`) |
| `.game-btn-gold` | 황금 별·꾸미기·상자 메인 CTA (`#FFE97A → #FFD036 → #F5B316`, 베벨 `#B4690E`) |
| `.game-btn-mint` | 학습 시작·이어 풀기·확인 CTA (`#7CF0A4 → #48DB7D`, 베벨 `#1D8A46`) |
| `.game-btn-sky` | 장착·사운드·서브탭 활성 버튼 (`#7EE1FF → #45C4EE`, 베벨 `#167CA3`) |
| `.game-btn-violet` | 별빛 도전의 탑·학부모 자물쇠 버튼 (`#9D75FF → #7348E8`, 베벨 `#4A24A8`) |
| `.game-hud-pill` | 둥근 알약형(Pill) 게임 HUD 프레임 (`#FFFDF7` 크림 바탕 + `#3D2314` `2px` 테두리 + `3.5px` 하단 베벨) |
| `.game-modal-frame` / `.game-modal-header` | 통일된 게임 모달 외곽(`rounded-[1.65rem]`, `border-[3px]`, `border-b-[6px]`, `#FFFDF7`) 및 상단 광택 헤더 |
| `.diorama-sky-backdrop` | 디오라마 바깥 여백용 파스텔 하늘·별빛·발자국 CSS SVG 패턴 배경 (외부 이미지 미사용) |
| `.diorama-box-frame` | Dreamy Room풍 미니어처 디오라마 박스(`rounded-[28px]`, 크림·우드 톤 입체 테두리 `border-[3px] border-b-[7px]`, 받침 그림자) |
| `.animate-fairy-bulb` | 디오라마 상단 테두리 안쪽 따뜻한 미니 전구 9구 반짝임 (`@media (prefers-reduced-motion: reduce)` 자동 정지 대응) |

---

## 2. 수정된 컴포넌트 목록 (11개 파일)

| 영역 | 파일 경로 | 주요 변경 내용 |
|---|---|---|
| 공통 스타일 | `src/index.css` | `.game-btn*`, `.game-hud-pill`, `.game-modal-frame/header`, `.diorama-sky-backdrop`, `.diorama-box-frame`, `.animate-fairy-bulb` 추가 및 reduced-motion 등록 |
| 앱 프레임 | `src/App.tsx` | 앱 컨테이너 배경에 `.diorama-sky-backdrop` 적용 (PC·세로 긴 모바일에서 방이 공중에 떠 있는 미니어처 룸 연출) |
| 상단 HUD | `src/components/layout/TopBar.tsx` | 프로필 선택 배지·보유 별 카운터·대표 펫 카드·**일일 학습 진행률(`오늘 학습 N/10문제` + 연속 출석 칩)**을 `.game-hud-pill` 프레임으로 통일, 사운드·학부모 버튼 `.game-btn` 적용, 360px 이름 잘림 방지를 위해 프로필 칩 여백 미세 조정 |
| 하단 탭바 | `src/components/layout/BottomNav.tsx` | 둥근 플로팅 독(Dock, `rounded-[22px]`, `border-b-[5px]`) 구조 적용, 활성 탭 위로 떠오름(`-translate-y-1.5`) + 상단 하이라이트 바 강조 |
| 내 방 디오라마 | `src/components/room/RoomStage.tsx` | `.diorama-box-frame` + 하단 받침 그림자 + 상단 미니 전구 9구 가랜드 추가, 침대·바닥 소품·펫·알 통일 타원형 접지 그림자(`showShadow={false}`로 이중 그림자 방지) 적용, 우측 하단 반투명 플로팅 구경 모드 버튼(`Eye`/`구경 끝`) 배치 |
| 내 방 탭 | `src/components/room/RoomTab.tsx` | `내 방 꾸미기` 메인 CTA를 전폭 `.game-btn-gold`로 강조하고 구경 모드 진입을 `RoomStage` 플로팅 버튼으로 연결 |
| 학습 탭 | `src/components/study/StudyTab.tsx` | 상단 배너·오늘 풀이 알약 배지·이어 풀기·어제 틀린 문제 복습·`10문제 시작하기` CTA에 `.game-btn` 스킨 통일 |
| 모험/도전의 탑 | `src/components/adventure/AdventureTab.tsx`, `src/components/adventure/TowerLobby.tsx` | 3개 서브탭, `[일반 모험]`/`[별빛 도전의 탑]` 모드 토글, 체크포인트 버튼, 출전 CTA에 `.game-btn` 스킨 통일 |
| 상점 탭 | `src/components/shop/ShopTab.tsx` | 5개 서브탭, 랜덤 선물 상자 개봉, 테마 방 미리보기, 구매/장착 버튼에 `.game-btn` 스킨 통일 |
| 모달 4종 | `BadgeCollectionModal.tsx`, `ShowcaseModal.tsx`, `ThemeRoomPreviewModal.tsx`, `ParentModal.tsx` | `.game-modal-frame`, `.game-modal-header`, `40×40px` 입체 닫기 버튼(`.game-btn-secondary`) 및 `#FFFDF7` 내부 톤 통일 |

---

## 3. 빌드 · 자동화 테스트 · 3종 해상도 브라우저 검증 결과

| 검증 항목 | 실행 명령 / 환경 | 결과 | 상세 확인 내용 |
|---|---|---|---|
| 프로덕션 빌드 | `npm.cmd run build` | **PASS** | TypeScript·Vite 오류 0건, 청크 경고 0건, PWA precache 22 entries (`1385.22 KiB`) |
| V7 통합 자동화 테스트 | `node scripts/test-v7-tower-and-sets.mjs` | **PASS (16/16)** | 8개 활성 세트, 보스 20종 WebP, 체크포인트·카드 5회·A안 장비, 211종 뱃지, `v12→v13` 마이그레이션, 프로필 격리 통과 |
| 영어 음원 무결성 | `node scripts/test-english-audio.mjs` | **PASS** | 600문항 정책 및 고유 MP3 388/388 (100%, 5.11 MB) 유지 확인 |
| PC 브라우저 (`1280×800`) | 로컬 프리뷰 `http://127.0.0.1:4185` | **PASS** | 내 방 디오라마(`딸기 빵집`→`달빛 천문대` 전환, 5종 배경 목록 확인), 미니 전구 9구, 접지 그림자, 플로팅 구경 모드 토글, `배치 편집` 가구 드래그(`dx = -25.53px`), 뱃지 모달(`.game-modal-frame`) 정상 동작, **콘솔 오류 0건 · HTTP 404 0건** |
| 모바일 뷰포트 (`390×844`) | 로컬 프리뷰 `http://127.0.0.1:4185` | **PASS** | 내 방·학습·모험(별빛 도전의 탑 로비)·상점 4개 탭 모두 가로 넘침 0건(`scrollWidth === 390`), 헤더/하단 독 버튼 잘림 0건, **콘솔 오류 0건 · HTTP 404 0건** |
| 소형 모바일 (`360×800`) | 로컬 프리뷰 `http://127.0.0.1:4185` | **PASS** | 가로 넘침 0건(`scrollWidth === 360`), TopBar 모든 버튼(`left=8..right=352`) 및 하단 독 4개 탭(`left=16.85..right=342`) 겹침·잘림 0건 확인. 육안 검수 중 프로필 배지 `Theo` 말줄임(`Th…`) 발견 후 `TopBar.tsx` 여백 보정 및 재빌드 완료 |
| 모바일 실기기 검증 | 실제 Android/iOS 단말 | **미검증** | 데스크톱 브라우저의 모바일 해상도(`390×844`, `360×800`) 기준 검증 완료, 실기기 터치 감각·OS 안전영역은 실기기 확인 필요 |

### 캡처 및 육안 확인 스크린샷
- PC (`1280×800`) 내 방 디오라마 (`딸기 빵집`): `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_18_shot_1.png`
- PC (`1280×800`) 방 구경 모드: `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_18_shot_2.png`
- PC (`1280×800`) 뱃지 도감 모달: `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_28_shot_1.png`
- 모바일 (`390×844`) 학습 탭: `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_30_shot_2.png`
- 모바일 (`390×844`) 별빛 도전의 탑 로비: `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_47_shot_1.png`
- 모바일 (`390×844`) 상점 탭: `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_47_shot_2.png`
- 소형 모바일 (`360×800`) 내 방 디오라마 (`달빛 천문대`): `C:\Users\jb201\.gemini\antigravity\brain\fa072d68-b62d-425d-afe7-2e7d3e309d1c\browser_sandbox\screenshots\step_49_shot_1.png`
