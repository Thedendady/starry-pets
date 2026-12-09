# Starry Pets UI-3 전투·모험 캔버스 시각 및 타격감 업그레이드 리포트

- **작성 기준일**: 2026-12-09
- **작업 범위**: UI-3 — CraftPix 탑다운 RPG 스타일 전투·모험 캔버스 시각 완성도 및 타격감 업그레이드 (`AdventureEngine.ts`, `BattleCanvas.tsx`, `craftPixPropsLayer.ts`)
- **보존 원칙**: 기존 전투 밸런스(HP·ATK·이동속도·투사체 판정·12종 보스 패턴·3슬롯 세트 이펙트·드롭 확률), 1~100층 도전의 탑 규칙, 156종 WebP 에셋, 388개 영어 MP3, 저장 키 `starry-pets-storage-v4`(persist v13) **100% 보존**

---

## 1. 핵심 요약

| 항목 | 적용 결과 | 검증 상태 |
|---|---|---|
| 바닥 지형 톤 정돈 | 5개 월드(`meadow`, `candy_forest`, `volcano_canyon`, `toy_castle`, `space_station`) 및 도전의 탑 전 구간에 테마별 `FLOOR_CALMING_WASH` 적용 | 완료 |
| 전경 접지 그림자 통일 | 펫 · 일반 몹 · 정예 몹 · 보스 20종 · 보상 상자/드롭 · 장애물 전체에 이중 타원 접지 그림자(`drawContactShadow`) 통일 적용 | 완료 |
| 스프라이트 외곽 컨투어 | `ctx.filter` 없이 오프스크린 실루엣 스탬프 캐시(`getSpriteStamps`)로 8방향 `#2B180E` 외곽 림 1회 베이킹 | 완료 |
| 비충돌 환경 장식 프롭 | 5개 테마 × 13종 벡터 일러스트 소품(`CraftPixPropsLayer`), 방/층 진입 시 1회 결정론적 배치 + 뷰포트 컬링 | 완료 |
| 타격감 및 전투 피드백 | 몬스터·보스 피격 0.07초 실루엣 화이트 플래시, 치명타·3세트 파동·보스 처치 시 0.12초 감속 미세 흔들림(+ 일시정지 토글), 둥근 게임 폰트 + 진한 외곽선 데미지 팝업 | 완료 |
| 전투 HUD 스킨 통일 | `BattleCanvas.tsx` 상단 HUD(HP/보호막/층수, 보스 체력바, 2/3세트 배지, 일시정지/저장 퇴장) 및 일시정지 모달 `.game-hud-pill`·`.game-btn`·`.game-modal-frame` 통일 | 완료 |
| 빌드 및 자동화 테스트 | `npm.cmd run build` 오류·청크 경고 0건, V7 테스트 `16/16` 통과, 영어 음원 `388/388` 통과 | 통과 |
| 브라우저 화면·프레임 검증 | PC `1280×800` / 모바일 뷰포트 `390×844` 일반 모험·도전의 탑 5F(B01)·100F(B20) **콘솔 오류 0건, HTTP 404 0건, 평균 66.2~82.5 FPS** | 통과 (실기기 미검증 구분) |

---

## 2. 변경 및 신규 파일 목록

| 상태 | 파일 경로 | 주요 변경 내용 |
|---|---|---|
| **신규** | `src/engine/themes/craftPixPropsLayer.ts` | `CraftPixPropsLayer` 구현 — 5개 월드 바닥 톤 보정 워시(`FLOOR_CALMING_WASH`) 및 13종 비충돌 환경 장식 프롭 결정론적 배치·뷰포트 컬링 렌더링 |
| **수정** | `src/engine/themes/index.ts` | `CraftPixPropsLayer` 및 `CraftPixPropKind` export 추가 |
| **수정** | `src/engine/AdventureEngine.ts` | 바닥 톤 워시·프롭 레이어 연동, 오프스크린 실루엣 컨투어·화이트 플래시 스탬프 캐시(`spriteStampCache` / `getSpriteStamps`), 이중 타원 접지 그림자(`drawContactShadow`), 0.07초 피격 화이트 플래시, 0.12초 감속 미세 흔들림(`shakeDuration`, `shakeEnabled`, `setShakeEnabled`), 둥근 게임 폰트·외곽선 데미지 텍스트(`drawFloatingTexts`) 적용 |
| **수정** | `src/components/adventure/BattleCanvas.tsx` | 상단 플레이어/보스 체력 HUD, 활성 세트 배지, 강화 카드 카운터, 저장 퇴장·일시정지 버튼, 일시정지 모달에 `.game-hud-pill`·`.game-btn`·`.game-modal-frame` 스킨 통일 및 `타격 화면 흔들림: 켜짐/꺼짐` 토글 추가 |

> 기존 156종 WebP 에셋(`public/assets/**/*.webp`), 388개 영어 MP3(`public/audio/`), 전투 밸런스 상수(`src/data/tower.ts`, `src/data/towerBosses.ts`, `src/data/gears.ts`), 저장 구조(`src/store/useGameStore.ts`)는 수정하지 않았습니다.

---

## 3. 전후 비교 포인트 (시각 · 타격감 · UI)

### 3-1. 전경-배경 대비 및 캐릭터 시인성

| 영역 | 변경 전 | 변경 후 (UI-3) |
|---|---|---|
| **바닥 지형 톤** | 밝고 채도 높은 타일 위에 캐릭터·탄환이 겹쳐 일부 구간에서 전경 대비가 약해짐 | 5개 월드별 차분한 반투명 워시(`FLOOR_CALMING_WASH`, 알파 `0.12~0.14`)를 바닥 바로 위에 1회 `fillRect`로 정돈해 캐릭터·투사체·위험 예고선이 한눈에 부각됨 |
| **접지 그림자** | 엔티티마다 단일 연한 원형 그림자 또는 그림자 편차 존재 | `drawContactShadow()`로 펫·일반/정예 몹·보스 20종·보상 상자/드롭·장애물 전체에 **외곽 확산 타원 + 중심 밀착 코어 타원** 이중 접지 그림자를 통일 적용 |
| **스프라이트 외곽선** | WebP 스프라이트가 바닥과 경계가 얇아 작은 모바일 화면에서 실루엣 분리감이 약함 | 오프스크린 8방향 실루엣 스탬프(`#2B180E`)를 스프라이트 바로 뒤에 1회 `drawImage`로 합성해 탑다운 필드 위에서 캐릭터·보스 윤곽이 또렷하게 돋보임 |

### 3-2. 테마별 비충돌 환경 장식 프롭 (총 13종)

모든 프롭은 `isClearForProp()`으로 스폰 지점·포털·장애물과 겹치지 않게 배치되며, 이동·탄환 판정에 전혀 간섭하지 않는 순수 배경 장식 레이어로 동작합니다.

| 테마 | 적용 구간 | 비충돌 환경 장식 프롭 (Canvas 2D 벡터 일러스트) |
|---|---|---|
| **푸른 초원 (`meadow`)** | 일반 모험 초원 · 도전의 탑 저층(1~20F) | `lantern_flower`(따뜻한 빛을 내는 등불 꽃줄기), `mushroom_cluster`(붉은·노란 버섯 군락), `moss_pebble`(이끼 조약돌), `fence_piece`(작은 나무 울타리 조각) |
| **캔디 숲 (`candy_forest`)** | 일반 모험 캔디 숲 · 도전의 탑 21~40F | `candy_cane_post`(사탕 지팡이 말뚝), `cream_mushroom`(크림 버섯), `star_candy_pebble`(별사탕 조약돌) |
| **화산 협곡 (`volcano_canyon`)** | 일반 모험 화산 협곡 · 도전의 탑 41~60F | `glow_crystal_rock`(발광 수정 바위), `lava_crack_glow`(작은 용암 균열 빛) |
| **장난감 성 (`toy_castle`)** | 일반 모험 장난감 성 · 도전의 탑 61~80F | `block_pillar`(파스텔 블록 기둥), `star_flag_post`(별 깃발 말뚝) |
| **우주 정거장 (`space_station`)** | 일반 모험 우주 정거장 · 도전의 탑 고층(81~100F) | `star_beacon`(발광 별빛 비콘), `nebula_dust`(떠다니는 성운 먼지) |

### 3-3. 타격감 및 전투 피드백

| 연출 요소 | 변경 전 | 변경 후 (UI-3) |
|---|---|---|
| **피격 하이라이트** | 짧은 반투명 틴트 또는 기본 흔들림 위주 | 몬스터·보스 피격 시 **0.07초** 동안 스프라이트 실루엣과 정확히 일치하는 화이트 플래시 스탬프(`flashCanvas`)를 오버레이해 타격 순간을 직관적으로 인지 |
| **카메라 미세 흔들림** | 제한적 피격 흔들림, 개별 on/off 제어 없음 | 치명타 적중·3세트 특수 파동 발동·보스 처치 시 **0.12초 내외** 감속 보간(제곱 감쇠) 미세 흔들림 적용. `prefers-reduced-motion: reduce` 환경에서는 기본 꺼짐이며, 일시정지 모달의 **`타격 화면 흔들림: 켜짐/꺼짐`** 버튼으로 언제든 전환 가능 |
| **데미지·치명타 팝업** | 기본 시스템 산세리프 텍스트 | `"Fredoka", "Jua", "Noto Sans KR"` 둥근 게임 타이포그래피 + `lineJoin = 'round'` 진한 코코아 브라운 외곽선(`strokeText`) 및 치명타(`★숫자!`) 강조 스케일 적용 |
| **전투 HUD (`BattleCanvas.tsx`)** | 기존 모험 전용 사각 반투명 바 | UI-1/UI-2와 통일된 `.game-hud-pill` 크림 알약 프레임 + `.game-btn` 입체 버튼 + `.game-modal-frame` 일시정지 모달로 앱 전반 일관성 완성 |

---

## 4. 성능(60fps 프레임) 보호 처리 방식

모바일 환경에서 60fps를 안정적으로 유지하기 위해 다음 4가지 경량화 원칙을 적용했습니다.

1. **실시간 `ctx.filter` 완전 배제**:
   - `ctx.filter = 'blur(...)'` 또는 `'drop-shadow(...)'`는 모바일 Canvas 2D에서 프레임 드롭의 주요 원인이므로 일체 사용하지 않았습니다.
2. **오프스크린 실루엣 스탬프 캐시 (`spriteStampCache`)**:
   - `getSpriteStamps(img, stampSize)`가 이미지·규격 조합당 최초 1회만 오프스크린 캔버스에 `outlineCanvas`(8방향 `#2B180E` 컨투어)와 `flashCanvas`(`source-in` `#FFFFFF` 실루엣)를 베이킹하고, 매 프레임에는 GPU 가속 `drawImage()`만 수행합니다.
3. **단일 패스 바닥 톤 워시 + 결정론적 프롭 뷰포트 컬링**:
   - 바닥 톤 정돈은 아레나 영역 1회 `fillRect`로 끝나며, 비충돌 장식 프롭(최대 52개, 최소 간격 125px)은 방/층 진입 시 1회 생성 후 매 프레임 카메라 뷰포트 바깥 오브젝트를 즉시 스킵(뷰포트 컬링)합니다.
4. **기존 파티클 상한 유지**:
   - 3세트 테마 파티클 상한(동시 18개) 및 저성능 자동 효과 축소 로직을 그대로 유지했습니다.

---

## 5. 빌드 · 자동화 테스트 · 브라우저 실측 결과

### 5-1. 빌드 및 자동화 테스트

| 검증 항목 | 실행 명령 | 결과 | 비고 |
|---|---|---|---|
| 프로덕션 빌드 | `npm.cmd run build` | **통과 (오류 0건, 청크 경고 0건)** | `tsc -b && vite build` (15.06s), PWA precache `22 entries (1396.63 KiB)` |
| V7 도전의 탑·세트 테스트 | `node scripts/test-v7-tower-and-sets.mjs` | **16/16 통과** | 보스 20종 에셋·패턴·체크포인트·뱃지 211종·persist v13 정상 |
| 영어 음원 무결성 테스트 | `node scripts/test-english-audio.mjs` | **388/388 통과** | 총 `5.11 MB`, 누락/손상 0건 |

### 5-2. 브라우저 시각·프레임 실측 (`http://127.0.0.1:4186` 로컬 프리뷰)

> **검증 환경 구분**: 아래 모바일 검증은 **PC 데스크톱 브라우저의 `390×844` 모바일 뷰포트**에서 수행한 결과이며, 실제 스마트폰(Android/iOS 실기기) 터치·발열 테스트는 별도 **미검증 항목**으로 구분합니다.

| 시나리오 | 해상도 | 테마 | 평균 FPS | 프레임 중앙값 / p95 | 평균 렌더 / p95 렌더 | 콘솔 오류 / HTTP 404 |
|---|---|---|---|---|---|---|
| 일반 모험 STAGE 1 전투 | PC `1280×800` | `meadow` | **81.8 FPS** | `12.1 ms` / `12.2 ms` | `1.37 ms` / `1.8 ms` | **0건 / 0건** |
| 별빛 도전의 탑 5F 보스 (B01 도토리 집배원 다람쥐) | 모바일 `390×844` | `meadow` | **82.5 FPS** | `12.1 ms` / `12.2 ms` | `0.49 ms` / `0.6 ms` | **0건 / 0건** |
| 별빛 도전의 탑 100F 보스 (B20 성좌의 제왕 은하수 드래곤) | 모바일 `390×844` | `space_station` | **66.2 FPS** | `15.1 ms` / `16.0 ms` | `0.87 ms` / `1.2 ms` | **0건 / 0건** |

- **일시정지 모달 흔들림 토글 확인**: `타격 화면 흔들림: 켜짐` → `꺼짐` → `켜짐` 정상 전환 확인.
- **육안 확인 결과**:
  - 일반 모험(`meadow`) 및 도전의 탑 5F·100F 화면 모두 바닥 톤 대비가 안정적이며 펫·몬스터·보스 외곽 컨투어 및 이중 접지 그림자가 선명하게 표시됨.
  - 초원 등불 꽃줄기·버섯 군락·이끼 조약돌·나무 울타리, 우주 정거장 별빛 비콘·성운 먼지 프롭이 이동·전투 가독성을 방해하지 않고 자연스럽게 어우러짐.
  - 치명타(`★13660!`)·일반 데미지(`7083`)·피격 데미지(`-420`) 둥근 외곽선 폰트가 보스전 탄막 속에서도 또렷하게 읽히며, 상단 `.game-hud-pill`·`.game-btn` HUD 요소가 `390×844` 폭에서 겹침·잘림 없이 정렬됨.

### 5-3. 캡처 스크린샷 증적 경로

- **PC `1280×800` 일반 모험 STAGE 1 (`meadow`)**:
  `C:\Users\jb201\.gemini\antigravity\brain\1ffdfe15-65df-488c-8cae-29bb3c15da36\browser_sandbox\screenshots\step_26_shot_1.png`
- **모바일 `390×844` 도전의 탑 5F 보스 B01 (`meadow`)**:
  `C:\Users\jb201\.gemini\antigravity\brain\1ffdfe15-65df-488c-8cae-29bb3c15da36\browser_sandbox\screenshots\step_67_shot_1.png`
- **모바일 `390×844` 도전의 탑 100F 보스 B20 진입 (`space_station`)**:
  `C:\Users\jb201\.gemini\antigravity\brain\1ffdfe15-65df-488c-8cae-29bb3c15da36\browser_sandbox\screenshots\step_95.png`
- **모바일 `390×844` 도전의 탑 100F 보스 B20 2페이즈 전투·치명타 팝업 (`space_station`)**:
  `C:\Users\jb201\.gemini\antigravity\brain\f84f412e-ac8d-45f1-9805-d7ebc47a7130\browser_evidence\1ffdfe15-65df-488c-8cae-29bb3c15da36\final_step_97.png`

---

## 6. 미검증 항목 및 제약 준수 확인

- **실기기 미검증 항목**:
  - 실제 Android/iOS 스마트폰 실기기(저사양 단말 포함)에서의 장시간 전투 60fps 유지, 터치 드래그 조작감, 물리 발열 여부
  - 나머지 3개 테마(`candy_forest`, `volcano_canyon`, `toy_castle`)의 브라우저 실전투 캡처는 코드·빌드 검증 완료되었으나 이번 시각 캡처에서는 대표 저층(`meadow`) 및 최상층(`space_station`) 2개 테마로 샘플링 확인
- **작업 제약 준수**:
  - 신규 이미지 생성, `npm install`, `git commit`, `git push`, 외부 배포 미실행
  - 기존 전투 밸런스·156종 WebP 에셋·388개 영어 음원·저장 데이터 호환성 100% 보존
