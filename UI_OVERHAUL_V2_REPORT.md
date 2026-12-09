# Starry Pets UI 전면 개편 V2 · 5대 월드 일러스트 · 펫 성장 능력 UI 리포트

- **작성 기준일**: 2026-12-10
- **작업 범위**:
  - 1단계: 모바일 실기기 레이아웃 결함 4종 해결 (`BottomNav`, `AdventureTab`, `TowerLobby`, `StudyTab`, `App`, `TopBar`)
  - 2단계: 5개 모험 월드 미리보기 카드 전체 동화풍 벡터 일러스트 업그레이드 (`AdventureThemePreview`)
  - 3단계: 펫 성장 단계별 능력 해금·상승 및 성체 먹이 이득 UI 명확화 (`pets.ts`, `RoomTab`, `AdventureTab`, `TowerLobby`, `ShowcaseModal`)
  - 4단계: 와이어프레임 탈피 — 전반적인 캐주얼 모바일 게임 UI 스킨 전면 개편 (`index.css`, `App`, `TopBar`, `StudyTab`, `QuizMultiple`, `ShopTab`, `ShowcaseModal`, `BadgeCollectionModal`)
- **보존 원칙**: 기존 게임 로직, 전투 밸런스·성장 공식, 156종 WebP 에셋, 388개 영어 MP3, V6 방 꾸미기 71종, V7 별빛 도전의 탑 100층·보스 20종·뱃지 211종, 저장 키 `starry-pets-storage-v4`(persist v13) **100% 보존**

---

## 1. 핵심 요약

| 단계 | 주요 변경 내역 | 검증 결과 |
|---|---|---|
| **1단계 (모바일 레이아웃 4종)** | 하단 독 탭바 돌출 제거·`#2B180E` `font-extrabold` 고대비, 모험·탑 `sticky bottom-0` 첫 화면 노출, 비전투 래퍼 `pb-28` 하단 여백 확보, 상단 `'오늘 학습'` 실시간 합산 및 슬림화 | `390×844` · `360×800` 0px 겹침 / 0px 잘림 통과 |
| **2단계 (5대 월드 일러스트)** | 푸른 초원 · 장난감 성 · 과자 숲 · 화산 협곡 · 우주 정거장 5종 전체 동화풍 벡터 일러스트 업그레이드 + 하단 가독성 그라데이션 플레이트 | 5종 전체 `390×844` 육안 확인 통과 |
| **3단계 (펫 성장·능력 UI)** | 4단계(`알 → 아기 → 어린이 → 어른(성체)`) 성장 가이드 카드, 성체 `+35% + Lv.N 추가 = 총 +XX%` 및 다음 레벨 증가폭 미리보기, 먹이 토스트·성체 레벨업 축하 배너, 모험/진열장 능력 요약 배지 | 4단계 전환 · `Lv.5 → Lv.6` 먹이 레벨업(`+46% → +49%`) 실측 통과 |
| **4단계 (캐주얼 게임 UI 스킨)** | 하늘빛·민트·크림 별·구름 패턴 배경, `@layer components` 입체 크림 그라데이션 패널, 5색 섹션 헤더 리본, 광택 프로그레스 바, 스토리북 문제 보드·3D 입체 보기 타일, 골드 글로우 선택 하이라이트 | PC `1280×800` · 모바일 `390×844` · 소형 `360×800` 통과 |
| **5단계 (빌드 · 테스트 · 검증)** | `npm.cmd run build` 오류·청크 경고 0건, V7 테스트 `16/16`, 영어 음원 `388/388`, 3종 해상도 콘솔 오류 0건 · HTTP 404 0건 | 전 항목 통과 (실기기 미검증 구분) |

---

## 2. 수정 파일 목록

| 파일 경로 | 주요 변경 내용 |
|---|---|
| `src/index.css` | 하늘빛·민트·크림 동화 배경(`.diorama-sky-backdrop`), `@layer components` 입체 게임 패널(`.cartoon-card`, `.cartoon-card-sm`), 하단 독 전용 버튼(`.dock-tab-btn*`), 5색 섹션 헤더 리본(`.game-section-ribbon`, `.game-ribbon-*`), 광택 프로그레스 바(`.game-progress-track/fill`), 스토리북 문제 보드(`.study-board-card`), 3D 입체 보기 타일(`.quiz-tile-btn`), 선택 골드 글로우(`.slot-selected-glow`) 정의 |
| `src/App.tsx` | 외부 데스크톱 배경 하늘·민트·크림 조화, `<main>` 스크롤포트 패딩 분리(`sticky bottom-0` 밀착 보장) + 비전투 내부 래퍼 `pb-28` 확보 |
| `src/components/layout/BottomNav.tsx` | 음수 `translateY`/돌출 제거, 독 외곽 `border-2 overflow-hidden` 연속화, 4개 활성 탭 `#2B180E` `font-extrabold` 고대비 적용 |
| `src/components/layout/TopBar.tsx` | 따뜻한 골드-크림 베젤, 광택 프로그레스 바 적용, `todayRecord` + 진행 중 `activeQuizSession.answerLogs`(1차 시도 고유 문항) 중복 없는 실시간 합산 및 2번째 줄 슬림 알약화 |
| `src/components/adventure/AdventureThemePreview.tsx` | 5개 모험 월드(`meadow`, `toy_castle`, `candy_forest`, `volcano_canyon`, `space_station`) 동화풍 벡터 일러스트 전면 업그레이드 + 하단 가독성 플레이트 + `5대 모험 월드 여정` 리본 헤더 + 컴팩트 높이 최적화 |
| `src/components/adventure/AdventureTab.tsx` | `'출전 펫 선택'` 컴팩트화 + 골드 리본 헤더 + 각 펫 슬롯 성장 단계·능력 요약 배지(`getPetCombatAbilityTag`) + 선택 골드 글로우 + `[모험 출발!]` `sticky bottom-0` 고정 액션 바 |
| `src/components/adventure/TowerLobby.tsx` | 탑 히어로 카드 내 현재 출전 펫 능력치 배지 추가, 라벤더 리본 체크포인트 헤더, 초컴팩트 여백으로 `360×800` 0px 겹침 달성, `[도전 시작!]` `sticky bottom-0` 고정 액션 바 |
| `src/data/pets.ts` | 실제 코드 공식(`ADULT_COMBAT_STAT_BONUS = 0.35`, `getPetLevelCombatBonus`, `ADULT_SKILL_POWER_MULT = 1.4`, `ADULT_MOVE_SPEED_BONUS_PCT = 12`) 기반 순수 UI 헬퍼(`getPetBasicAttackLabel`, `getPetNextLevelDeltaPct`, `getPetTotalAdultBonusPct`, `getPetCombatAbilityTag`) 추가 (밸런스 공식 변경 없음) |
| `src/components/room/RoomTab.tsx` | `'성장 단계 & 능력 변화 가이드'` 4단계 카드 추가, 성체 먹이 급여 실시간 토스트(다음 레벨 능력치 증가폭 표시), 성체 레벨업 즉시 축하 배너(`+prev% → +new%`), 알 부화/어린이 성장/성체 진화 모달 능력치 구체화, 섹션 리본 헤더 적용 |
| `src/components/room/ShowcaseModal.tsx` | 보유 펫 카드에 성장 단계·능력 요약 배지(`getPetCombatAbilityTag`) 및 선택 골드 글로우 적용, 섹션 헤더 리본 통일 |
| `src/components/room/BadgeCollectionModal.tsx` | 활성 카테고리 필터 칩에 골드 그라데이션 + `.slot-selected-glow` 적용 |
| `src/components/study/StudyTab.tsx` | 난이도 선택 라벤더 리본 헤더, 스토리북 문제 보드(`.study-board-card`), 채점 피드백 카드 자동 스크롤(`scrollIntoView`) + `.game-btn-gold` `[다음 문제 ->]` 버튼 적용 |
| `src/components/study/QuizMultiple.tsx` | 4지선다 보기 버튼을 3D 입체 타일 버튼(`.quiz-tile-btn`) 스킨으로 강화 |
| `src/components/shop/ShopTab.tsx` | 상점 아이템 카드 입체 그라데이션 프레임·상단 광택·장착 중 골드 글로우 하이라이트 적용 |

---

## 3. 5개 모험 월드 미리보기 일러스트 개선 결과

| 월드 (`StageThemeId`) | 적용 스테이지 | 주요 추가 동화풍 벡터 디테일 |
|---|---|---|
| **푸른 초원 (`meadow`)** | STAGE 1~2 | 3겹 다층 파스텔 언덕, 좌우 하얀 나무 픽켓 울타리, 따뜻한 황금빛 등불 꽃줄기 2개, 붉은·노란 점박이 버섯 군락, 뭉게구름과 팔랑이는 파스텔 나비 2마리 |
| **장난감 성 (`toy_castle`)** | STAGE 3~4 | 파스텔 크림·코랄·스카이블루·골드 원목 블록 성벽과 성가퀴(톱니 성벽), 중앙 아치형 원목 양문 + 황금 열쇠 메달 문장, 중앙·좌우 원뿔 지붕 탑과 펄럭이는 깃발·삼각 가랜드, 나무 블록 다리·곡선 장난감 기차 레일, 뭉게구름·별빛 |
| **과자 숲 (`candy_forest`)** | STAGE 5~6 | 딸기 우유 하늘·솜사탕 구름·별사탕 반짝임, 물결 딸기 생크림 언덕 2겹, 리본 달린 줄무늬 사탕 지팡이 아치, 핑크 아이싱 도넛 바위·민트 마카롱 바위, 롤리팝 나무·웨이퍼 오솔길 |
| **화산 협곡 (`volcano_canyon`)** | STAGE 7~8 | 노을빛 자주·호박 그라데이션 하늘, 다층 붉은·자주 협곡 절벽, 흐르는 따뜻한 용암 봉우리, 발광 수정 군락(루비·골드·자수정), 바닥 용암 균열 빛과 떠오르는 황금 불티 |
| **우주 정거장 (`space_station`)** | STAGE 9~10 | 깊은 밤하늘 성운 그라데이션, 고리가 있는 파스텔 토성 행성과 위성, 황금 별빛 코어를 품은 유리 관측 돔, 좌우 발광 별빛 비콘, 대각선으로 흐르는 유성(별똥별)과 별자리 |

> 모든 월드 배너 하단에 은은한 반투명 가독성 그라데이션 플레이트(`from-[#2B180E]/38`)를 배치해 `출전 펫 VS BOSS` 배지가 밝은 배경·어두운 배경 어디서나 선명하게 읽히도록 조정했습니다.

---

## 4. 펫 성장 단계별 능력 해금·상승 UI 명세 (코드 공식 100% 대조)

`src/data/pets.ts` 및 `src/engine/AdventureEngine.ts`의 실제 구현 공식을 그대로 UI에 투명하게 연결했습니다.

| 성장 단계 | 필요 EXP | 내 방 가이드 카드 & 모험/진열장 표시 내용 |
|---|---|---|
| **알 (`egg`)** | `0 ~ 149` | `부화(150 EXP) 시 모험·도전의 탑 출전 해금 + 기본 공격 [종별 기본 공격] & 고유 스킬 [스킬명] 활성화` / 슬롯 배지: `알 · 부화 필요` |
| **아기 (`baby`)** | `150 ~ 599` | 현재 해금된 기본 공격·고유 스킬 표시 + `어린이(600 EXP) → 어른(성체, 1,800 EXP) 진화 시 전 전투 능력치 +35% · 이속 +12% 각성 & 각성 스킬 위력 ×1.4 강화` / 슬롯 배지: `아기 · 기본 스킬` |
| **어린이 (`child`)** | `600 ~ 1,799` | 현재 해금된 기본 공격·고유 스킬 표시 + `다음 단계 어른(성체, 1,800 EXP) 진화 시 전 전투 능력치 +35% · 이속 +12% 각성 & 각성 스킬 [각성 스킬명] 위력 ×1.4 강화` / 슬롯 배지: `어린이 · 기본 스킬` |
| **어른 / 성체 (`adult`)** | `1,800+` (`Lv.1 ~ 9,999`) | `👑 성체 각성 +35% + 성체 Lv.N 추가 +XX% = 총 +XX% 적용 중 (스킬 위력 ×1.4 · 이속 +12%)` + `먹이 급여로 성체 레벨업 시 전 능력치 추가 상승(최대 +300%) · 레벨당 +5★ & 육성 뱃지 해금` + `▶ 다음 Lv.(N+1) 달성 시 전 능력치 +X% 상승 (필요 N EXP)` / 슬롯 배지: `어른 Lv.N · +XX%` |

- **먹이 급여 & 레벨업 즉시 피드백 실측 (`별빛코기` 성체 Lv.5 → Lv.6)**:
  - 일반 간식(`+15 EXP`) 급여 시 토스트: `냠냠! +15 EXP · 성체 Lv.5 성장 중 (다음 레벨 시 전 능력치 +3%)`
  - 특제 영양식(`+40 EXP`) 급여로 레벨업 시 즉시 축하 배너: `별빛코기 성체 Lv.6 달성! (+5★)` / `모험 전투 능력치 +46% → +49% 상승!`

---

## 5. 빌드 · 자동화 테스트 · 3종 해상도 브라우저 검증 결과

### 5-1. 빌드 및 자동화 테스트

| 검증 항목 | 실행 명령 | 결과 | 비고 |
|---|---|---|---|
| 프로덕션 빌드 | `npm.cmd run build` | **통과 (오류 0건, 청크 경고 0건)** | `tsc -b && vite build` (11.71s), PWA precache `22 entries (1430.57 KiB)` |
| V7 도전의 탑·세트 테스트 | `node scripts/test-v7-tower-and-sets.mjs` | **16/16 통과** | persist v13·체크포인트·보스 20종·뱃지 211종 정상 |
| 영어 음원 무결성 테스트 | `node scripts/test-english-audio.mjs` | **388/388 통과** | 총 `5.11 MB`, 누락/손상 0건 |

### 5-2. 3종 해상도 브라우저 실측 (`http://127.0.0.1:4188` 로컬 프리뷰)

> **검증 환경 구분**: 모바일 검증은 **PC 데스크톱 브라우저의 `390×844`·`360×800` 모바일 뷰포트**에서 수행했으며, 실제 스마트폰(Android/iOS 실기기)의 동적 주소창·하단 제스처 바·가상 키보드 반응은 **미검증 항목**으로 구분합니다.

| 검증 항목 | 해상도 | 실측 수치 및 결과 |
|---|---|---|
| **하단 독 탭바 4종** | `390×844` | 4개 탭 모두 `buttonRect.top - dockRect.top = +12px` (상단 돌출·테두리 끊김 **0건**), 활성 `#2B180E` `font-extrabold` 선명도 확인 |
| **일반 모험 첫 화면 (`scrollTop=0`)** | `360×800` / `390×844` | `[모험 출발!]` 버튼 `5대 모험 월드 여정` 아래 **`+30.53px`**, `BottomNav` 위 **`+23px`** (겹침 **0px**, 스크롤 없이 노출) |
| **별빛 도전의 탑 첫 화면 (`scrollTop=0`)** | `360×800` | 보라색 그라데이션 히어로 카드 고대비 확인, `[1층부터 도전 시작! (무료)]` `시작 체크포인트 선택` 카드 아래 **`+24.47px`** (겹침 **0px**), `BottomNav` 위 **`+4px`** |
| **5대 모험 월드 일러스트** | `390×844` | 초원(1F)·장난감 성(3F)·과자 숲(5F)·화산 협곡(7F)·우주 정거장(9F) 5종 전체 캡처 및 배지 대비 육안 확인 |
| **학습 `[다음 문제]` & 실시간 `'오늘 학습'`** | `360×800` | `0/10문제` → Q1 직후 `1/10문제` → Q2 직후 `2/10문제` 실시간 상승, `[다음 문제]` 버튼 `BottomNav` 위 **`+106.61px`** 온전한 노출 |
| **내 방 4단계 성장 가이드 & 성체 먹이** | `390×844` / `1280×800` | `알·아기·어린이·어른(성체)` 4단계별 가이드, 성체 `Lv.5→Lv.6` 먹이 토스트·축하 배너(`+46% → +49%`) 및 진열장 능력 배지 확인 |
| **콘솔 오류 / HTTP 404** | 전 해상도 | **콘솔 오류 0건 / HTTP >= 400 0건** |

### 5-3. 대표 검증 스크린샷 증적 경로

- **모바일 `390×844` 내 방 (성장 단계 & 능력 변화 가이드)**:
  `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_66_shot_1_verify_room_guide_390x844.png`
- **모바일 `390×844` 상점 방 꾸미기 (입체 카드 + 골드 글로우 + 하단 독)**:
  `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_58_shot_1_shop_deco_390x844.png`
- **모바일 `390×844` 5대 모험 월드 일러스트**:
  - 푸른 초원: `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_58_shot_2_world1_390x844.png`
  - 장난감 성: `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_58_shot_3_world2_390x844.png`
  - 과자 숲: `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_58_shot_4_world3_390x844.png`
  - 화산 협곡: `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_58_shot_5_world4_390x844.png`
  - 우주 정거장: `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_58_shot_6_world5_390x844.png`
- **소형 모바일 `360×800` 일반 모험 첫 화면 (0px 겹침)**:
  `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_43_shot_1_adv_360x800_verified.png`
- **소형 모바일 `360×800` 별빛 도전의 탑 첫 화면 (보라 히어로 + 0px 겹침)**:
  `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_64_shot_1_verify_tower_purple_360x800.png`
- **소형 모바일 `360×800` 학습 (실시간 `2/10문제` + 스토리북 보드 + 3D 타일 + `[다음 문제]`)**:
  `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_72_shot_1_verify_study_feedback_360x800.png`
- **PC `1280×800` 내 방 및 모험**:
  - 내 방: `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_52_shot_1_pc_room_1280x800.png`
  - 모험(장난감 성): `C:\Users\jb201\.gemini\antigravity\brain\9060b583-8738-4a56-baeb-e8910d640aae\browser_sandbox\screenshots\step_54_shot_1_pc_adventure_toy_1280x800.png`

---

## 6. 미검증 항목 및 작업 제약 준수

- **실기기 미검증 항목**: 실제 Android/iOS 스마트폰 단말에서의 브라우저 주소창 축소/확장, 가상 키보드 열림 시 학습 입력형(`QuizInput`) 스크롤, 하단 제스처 영역(`env(safe-area-inset-bottom)`) 여백 확인.
- **작업 제약 준수**: 신규 이미지 파일 생성, `npm install`, `git commit`, `git push`, 외부 배포 미실행. 기존 게임 로직·밸런스·에셋·persist v13 호환성 100% 보존.
