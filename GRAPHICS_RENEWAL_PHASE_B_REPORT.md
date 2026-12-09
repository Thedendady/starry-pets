# Starry Pets V6 — Phase B 전체 모험 월드 확장 및 그래픽 품질 고도화 보고서

- **작성일**: 2026-12-09
- **작업 범위**: Phase B 5대 모험 테마 전체 완성(`푸른 초원`, `장난감 성`, `과자 숲`, `화산 협곡`, `우주 정거장`) · 외부 고품질 PNG 지연 로딩/자동 대체 구조 · 모험 로비 테마 미리보기 카드 · 7종 펫 공격/스킬 및 보상 연출 고도화 · 실제 브라우저 Canvas 성능 실측 · 고품질 PNG 제작 카탈로그 및 영문 프롬프트
- **사전 안전 백업**: `C:\Users\jb201\.gemini\antigravity\brain\f84f412e-ac8d-45f1-9805-d7ebc47a7130\scratch\backup-v6-phase-b-pre\starry-pets-pre-phase-b.zip` (`304,002 bytes`, SHA-256 `B738CB257A75CA0303CC8D61A94CF0F72D7FB0F3380824C78CEE9D732AB3251E`)
- **정책 준수**: Phase A 내 방 리뉴얼·기존 기능/수치/저장 호환성 및 `art/` 폴더 미커밋 원본 파일 100% 보존, Git 커밋·푸시·외부 배포·패키지 설치/삭제 미실행

---

## 1. 5개 모험 테마 실제 개선 화면 및 변경 전후 스크린샷 비교

모든 5개 테마와 모험 로비는 격리 프리뷰 서버(`http://127.0.0.1:4180/`)에서 동일한 프로필(`Theo`, 별 5,000, 코기·치즈냥·스피노) 기준 스테이지별 테스트 백업(`Stage 1 / 3 / 5 / 7 / 9`)으로 변경 전(BEFORE)과 변경 후(AFTER)를 촬영·육안 검수했습니다.

### 1) 변경 전후 스크린샷 경로 목록

| 대상 화면 | 변경 전 (BEFORE) | 변경 후 (AFTER) |
|---|---|---|
| **모험 로비 (Stage 3 기준, PC)** | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_97_shot_1_before_adventure_lobby.png` | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_133_shot_1_after_adventure_lobby.png` |
| **모험 로비 (모바일 `360×800`)** | — | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_168_shot_1_after_adventure_lobby_360.png` |
| **모험 로비 (모바일 `390×844`)** | — | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_168_shot_2_after_adventure_lobby_390.png` |
| **Stage 1 `푸른 초원 (meadow)`** | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_28_shot_1_before_adventure_meadow.png` | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_151_shot_1_after_meadow.png` |
| **Stage 3 `장난감 성 (toy_castle)`** | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_99_shot_1_before_toy_castle.png` | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_135_shot_1_after_toy_castle.png` |
| **Stage 5 `과자 숲 (candy_forest)`** | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_103_shot_1_before_candy_forest.png` | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_139_shot_1_after_candy_forest.png` |
| **Stage 7 `화산 협곡 (volcano_canyon)`** | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_107_shot_1_before_volcano_canyon.png` | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_143_shot_1_after_volcano_canyon.png` |
| **Stage 9 `우주 정거장 (space_station)`** | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_111_shot_1_before_space_station.png` | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_147_shot_1_after_space_station.png` |

---

## 2. 5개 모험 테마별 그래픽 특징 및 차별화 구조

단순 색상 치환을 완전히 배제하고, `src/engine/themes/` 아래에 공통 인터페이스(`AdventureThemeRenderer`)와 외부 PNG 지연 로딩·대체 Fallback(`themeAssetManifest.ts`)을 구축한 뒤 5개 테마 각각을 독립된 동화 세계로 구현했습니다.

| 테마 (스테이지) | 바닥 텍스처 (256×256 오프스크린 캐시) | 이동 경로 | 외곽 경계 & 출구 게이트 | 장애물 3종 (충돌 박스 100% 보존) | 비충돌 환경 소품 (뷰포트 컬링) | 환경 파티클 (최대 24) & 고유 포털 |
|---|---|---|---|---|---|---|
| **1. 푸른 초원** `meadow` (Stage 1~2) | 유기적 햇살·그늘 잔디 패턴 + 손그림 풀잎 24포기 + 들꽃 점 | 구불구불한 S자 모래 흙길 + 샛길 + 길가 조약돌 | 겹겹이 동화 숲 캐노피 + 나무 울타리 + 통나무 덩굴 아치 게이트 | 동화 나무 상자(황금 징·균열) / 이끼 동화 바위 / 버섯 나이테 그루터기 | 수련·연꽃 연못(잔물결), 나무 이정표, 별빛 수정, 빨간/크림 버섯, 데이지, 클로버, 디딤돌 (90개) | 햇살 꽃가루·민들레·꽃잎 / **🌿 초원 덩굴 별빛 포털** |
| **2. 장난감 성** `toy_castle` (Stage 3~4) | 파스텔 나무 블록 타일 + 미세 나무결 + 파스텔 도트 스탬프 | 침목이 깔린 구불구불 **장난감 나무 철도 레일** | 알록달록 스터드 성벽 블록 + 원뿔 지붕 성탑 + **바람에 흔들리는 깃발** + 블록 성문 | 리본 선물 상자 / 레고형 스터드 브릭 블록 / 뾰족 지붕 미니 나무 성탑 기둥 | 파스텔 퍼즐 매트, 곰인형, **회전 태엽 장난감**, 장난감 기차, **흔들 목마**, 미니 선물, 반짝 별 (59개) | 파스텔 종이별·색종이·비눗방울 / **🎠 황금 태엽 포털** |
| **3. 과자 숲** `candy_forest` (Stage 5~6) | 저채도 밀크·로즈 크림 프로스팅 + 바닐라·민트 스프링클 *(탄환·위험 장판 초고대비)* | 바닐라 아이싱 테두리 + 격자 무늬 **쿠키·웨이퍼 오솔길** | 캔디 케인 울타리 + 푹신한 마시멜로·솜사탕 나무 숲 + 줄무늬 캔디 게이트 | 크림 샌드 비스킷 상자 / 딸기 아이싱 초콜릿 바위 / 마시멜로·롤리팝 기둥 | 진저브레드 과자집, 딸기 크림 언덕, 롤리팝, **출렁이는 말랑 젤리**, 설탕 수정, 마카롱, 사탕 꽃 (72개) | 설탕 가루·스프링클·솜사탕 / **🍬 캔디 아치 소용돌이 포털** |
| **4. 화산 협곡** `volcano_canyon` (Stage 7~8) | 따뜻한 살구·테라코타 화산석 점토 + 둥근 자갈 *(어둡거나 무섭지 않은 동화 화산 톤)* | 은은한 호박빛 용암 테두리 위의 **편평한 돌다리 판석 길** | 둥근 화산석 봉우리 + 맥동하는 호박빛 용암 틈새 + 수정 횃불 화산 동굴 입구 | 철띠 탐험 보급 상자 / 황금 광맥 둥근 화산석 / 붉은·황금 수정 석주 기둥 | **시각 전용** 호박빛 용암 웅덩이(데미지 없음, 보글보글 방울), 미니 분화구, 붉은/황금 수정, 돌 화로 랜턴, 돌탑 (62개) | 피어오르는 황금 불씨·화산재 / **🔥 불꽃·수정 회전 포털** |
| **5. 우주 정거장** `space_station` (Stage 9~10) | 파스텔 인디고·라벤더 둥근 정거장 데크 패널 + 리벳 + 은은한 별 점 *(위험 범위와 발광 혼동 방지)* | 파스텔 유도등이 순차 점멸하는 **별빛 가이드 데크 통로** | 라벤더 우주선 선체 벽 + 바깥 행성·별이 보이는 **우주 전망 창문** + 에어록 게이트 | 별 스티커 우주 화물 캡슐 / 크레이터 파스텔 달 운석 / 유리 돔 별빛 에너지 장치 | 파스텔 토성 행성 바닥 유리창, 별자리 선, **부유 소형 UFO**, 웃는 안내 로봇, 별빛 수정, 저알파 에너지 패드 (61개) | 별빛 가루·성운 버블 / **✨ 은하수 별빛 웜홀 포털** |

### 외부 고품질 PNG 지연 로딩 및 자동 대체 구조 (`themeAssetManifest.ts`)
- 진입한 테마의 PNG 에셋만 `acquireThemeExternalAssets(themeId, ctx)`로 **지연 로딩**하며, 동일 테마 재진입 시 `Map` 캐시에서 이미지를 재사용합니다.
- 현재 미제작 상태에서 404 콘솔/네트워크 오류가 발생하지 않도록 `READY_ADVENTURE_THEME_ASSETS` 레지스트리에 실제 배치된 파일만 등록하는 방식을 적용했습니다.
- 추후 `public/assets/adventure/<themeId>/`에 PNG 파일을 넣고 경로를 등록하면 즉시 `groundTilePattern`, `obs_crate/rock/pillar`, `portal`, `lobbyBanner`가 교체되며, 로딩 실패 시 예외 없이 Canvas 렌더러로 안전하게 fallback 됩니다.

---

## 3. 7종 펫 전투·스킬 및 보상 연출 개선 결과

공격력·공격속도·스킬 재사용 시간·상태이상 지속시간·보스 체력·장비 드랍 확률·충돌 히트박스는 단 1건도 변경하지 않고 시각적 개성과 타격감만 강화했습니다.

| 펫 | 기본 공격 투사체 연출 | 고유 스킬 연출 및 히트박스 일치 |
|---|---|---|
| **웰시코기** (`corgi`) | 회전 황금 뼈다귀 부메랑 + 이중 바람 회오리 호 궤적 | `starDash`: 실제 피해 반경(`340 + skillRadiusBonus`)과 시각 링 반경 100% 일치 + 회전 황금 별빛 바람 링 |
| **치즈 고양이** (`cat`) | 고속 3선 핑크 발톱 베기 아크 + 발광 꼬리 | `lightning`: 보라-핑크 전격 링 + 가장 가까운 적 최대 12마리 연쇄 번개 아크 |
| **트리케라톱스** (`triceratops`) | 청록·흰빛 이중 초승달 충격파 | `pillars`: 회전하는 6각 방패 보호막 링 + 6개 하늘빛 수호 빛기둥 |
| **모찌** (`mochi`) | 파스텔 핑크 폭신 떡탄 + 반짝 하이라이트 | `heartWave`: 핑크 이중 힐링 파동 + **하트(`shape: 'heart'`) 회복 파티클 14개** |
| **구름이** (`cloudy`) | 하늘빛 뭉게 깃털 유도탄 | `wind`: 6개 뭉게구름이 회전하는 하늘 폭풍 링 |
| **티라노사우루스** (`tyranno`) | 외곽 열기 + 이중 화염 코어 화염구 | `flame`: 적색·황금 이중 화염 파동 링 + 불꽃 스파크 |
| **스피노사우루스** (`spino`) | 청록빛 고속 아쿠아 제트 창 | `tsunami`: **실제 전방 부채꼴 히트박스(`±75°`, `tsunamiRange`)와 정확히 일치**하는 거대 청록 해일 아크 & 흰 물거품 |

### 보상·보스·타격 연출 고도화
- **몬스터 피격 탄성**: 피격 시 `scale(1.13, 0.87)` 탄성 스쿼시 + 경량 소프트 플래시(모바일 GPU 병목인 `ctx.filter = 'brightness(1.8)'` 제거).
- **치명타 & 처치 연출**: 치명타 `★데미지!` 초반 스케일 팝 애니메이션 + 실제 4각 스파클 별(`shape: 'star'`) 파티클.
- **보물상자 장비 등급별 빛기둥**: 방 클리어 보물상자 드롭 시 기존 `rollRandomGear` 로직 그대로 사전 롤링해 `common`(실버) · `uncommon`(초록) · `rare`(하늘) · `epic`(보라) · `legendary`(황금) 등급별 세로 빛기둥과 바닥 링을 표시합니다.
- **보스 페이즈 전환 & 눈 피로 방지**: 2페이즈(HP 60%) 화염 링, 3페이즈(HP 25%) 보라·황금 번개 링 추가; 화면 흔들림 최대 강도(`8.5`)·시간(`0.42s`) 및 스킬 플래시 최대 알파(`0.22`)를 상한 제한해 어린이 눈 피로를 방지했습니다.
- **결과 화면**: `BattleCanvas.tsx` 래퍼 배경을 현재 테마 색온도에 맞추고, 승리 결과 화면은 즉시 `'모험 로비로 돌아가기'` 버튼으로 건너뛸 수 있게 유지했습니다.

---

## 4. 모험 로비 개선 결과 (`AdventureThemePreview.tsx` + `AdventureTab.tsx`)

- **지역별 동화 일러스트 미리보기 배너**: 5개 모험 지역(`푸른 초원`, `장난감 성`, `과자 숲`, `화산 협곡`, `우주 정거장`)마다 고유한 동화책 SVG 씬과 프레임 색상(`#F4FDE8` ~ `#F5F3FF`)을 표시하며, 외부 고품질 PNG(`lobby_banner_<theme>.png`) 등록 시 즉시 교체됩니다.
- **출전 펫 VS 보스 미니 구도**: 배너 하단에 현재 선택된 출전 펫과 해당 스테이지 보스가 `VS` 구도로 배치되어 모험 기대감을 높입니다.
- **진행도 & 다음 월드 기대감**: `5대 모험 월드 여정` 5개 칩과 `다음 지역 [OO]까지 N스테이지!` 안내, 해당 지역에서 기대할 수 있는 장비 등급 안내 칩을 추가했습니다.
- **모바일·PC 레이아웃 검증**:
  - **PC `1280×800`**: 전체 로비 및 5대 월드 여정 바 깔끔하게 정렬, 콘솔·네트워크 오류 0건.
  - **모바일 `390×844`**: `html`/`body`/`header`/`main`/`nav` 모두 `390px` (가로 오버플로우 `0px`), 버튼 겹침 `0건`, 하단 출발 버튼까지 스크롤 없이 한 화면에 완전 표시.
  - **모바일 `360×800`**: `html`/`body`/`header`/`main`/`nav` 모두 `360px` (가로 오버플로우 `0px`), 5개 월드 칩 모두 한 줄 정렬, 버튼 겹침 `0건` *(800px 세로 높이 특성상 출발 버튼은 자연스러운 세로 스크롤 영역 하단에 위치)*.

---

## 5. 성능 측정 결과 (실제 브라우저 Canvas 실측 + Mock 벤치마크)

### 1) 실제 Chromium 브라우저 Canvas 실시간 프레임 계측 (`<canvas data-perf>`)
`AdventureEngine.ts`의 `requestAnimationFrame` 루프에서 React 상태 변경 없이 120프레임 링버퍼로 실제 프레임 간격(`dt`)과 `this.render()` 소요 시간을 계측한 결과입니다. (테스트 환경: 데스크톱 Chromium 내장 웹뷰, 1280×800, 활성 전투 중 120프레임 연속 샘플)

| 모험 테마 | 측정 스테이지 | 평균 FPS | 프레임 시간 중앙값 | 프레임 시간 p95 | `render()` 평균 시간 | `render()` p95 시간 | 최대 동시 파티클 (전투+환경) | 소품/경계 총량 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **푸른 초원 (`meadow`)** | Stage 1 | **82.5 FPS** | `12.10 ms` | `12.20 ms` | **`0.50 ms`** | `0.70 ms` | `50개` *(상한 164)* | `90 / 290` |
| **장난감 성 (`toy_castle`)** | Stage 3 | **81.5 FPS** | `12.10 ms` | `12.20 ms` | **`0.72 ms`** | `1.10 ms` | `54개` *(상한 164)* | `59 / 125` |
| **과자 숲 (`candy_forest`)** | Stage 5 | **82.2 FPS** | `12.10 ms` | `12.20 ms` | **`0.45 ms`** | `0.60 ms` | `58개` *(상한 164)* | `72 / 276` |
| **화산 협곡 (`volcano_canyon`)** | Stage 7 | **78.9 FPS** | `12.10 ms` | `12.20 ms` | **`0.47 ms`** | `0.60 ms` | `58개` *(상한 164)* | `62 / 280` |
| **우주 정거장 (`space_station`)** | Stage 9 | **82.5 FPS** | `12.10 ms` | `12.20 ms` | **`0.52 ms`** | `0.70 ms` | `60개` *(상한 164)* | `61 / 60` |

- 전 5개 테마 모두 실제 브라우저 `render()` 소요 시간이 **평균 `0.45 ~ 0.72 ms` (p95 최대 `1.10 ms`)**로 60fps 프레임 예산(`16.67 ms`)의 **7% 미만**입니다.
- 프레임 시간 중앙값 `12.1 ms` / p95 `12.2 ms`로 스파이크(지터)가 거의 없는 안정적 페이싱을 유지했습니다.

### 2) 5개 테마 공통 Draw Call & 컬링 구조 비교 (Node 1,000프레임 결정론적 벤치마크)

| 테마 | CPU 제출 시간 (ms/frame) | 평균 `fillRect`/frame | 평균 Draw Call/frame | 매 프레임 Gradient 생성 | 환경 파티클 상한 |
|---|---:|---:|---:|---:|---:|
| 기존 체커보드 (BEFORE) | `0.0044 ms` | `77.6회` | `97.1회` | `0회` | 없음 |
| `meadow` | `0.0335 ms` | `2.0회` | `243.4회` | **`0회`** | `24개` (저성능 시 `12개`) |
| `toy_castle` | `0.0216 ms` | `9.3회` | `149.2회` | **`0회`** | `24개` (저성능 시 `12개`) |
| `candy_forest` | `0.0254 ms` | `11.8회` | `147.8회` | **`0회`** | `24개` (저성능 시 `12개`) |
| `volcano_canyon` | `0.0183 ms` | `6.5회` | `130.5회` | **`0회`** | `24개` (저성능 시 `12개`) |
| `space_station` | `0.0173 ms` | `2.0회` | `86.3회` | **`0회`** | `24개` (저성능 시 `12개`) |

- 적용된 성능 보호 장치: 256×256 오프스크린 바닥 패턴 1회 캐싱 · 전 소품/경계 뷰포트 컬링 · 매 프레임 Gradient 생성 제거 · `ctx.filter` 완전 제거 · 전투 파티클 `140개` + 환경 파티클 `24개` 상한 · `smoothDt > 0.036s` 감지 시 환경 효과 50% 자동 축소 · 매 프레임 React 상태 변경 0회.

> **실기기 성능 미검증 명시**: 위 실측치는 데스크톱 Chromium 환경 기준이며, **실제 중저가 Android/iOS 스마트폰 GPU 래스터화 성능·장시간 플레이 발열·배터리 소모**는 아직 **미검증** 상태입니다.

---

## 6. 수정 및 추가 파일 목록

### 신규 추가 파일 (8개)
- `src/engine/themes/themeTypes.ts` — 5개 테마 공통 렌더러 계약, 시드 PRNG, 베지어 샘플러, 외부 PNG 장애물 우선 렌더 헬퍼
- `src/engine/themes/themeAssetManifest.ts` — 외부 고품질 PNG 표준 경로 매니페스트, 테마별 지연 로딩 캐시 및 안전 Fallback
- `src/engine/themes/meadowTheme.ts` — 기존 `meadowThemeRenderer.ts` 보존·래핑 + 초원 포털 + 외부 PNG 교체 지원
- `src/engine/themes/toyCastleTheme.ts` — 장난감 성 전용 동화풍 2D Canvas 렌더러
- `src/engine/themes/candyForestTheme.ts` — 과자 숲 전용 동화풍 2D Canvas 렌더러
- `src/engine/themes/volcanoCanyonTheme.ts` — 화산 협곡 전용 동화풍 2D Canvas 렌더러 *(시각 전용 용암)*
- `src/engine/themes/spaceStationTheme.ts` — 우주 정거장 전용 파스텔 별빛 동화 2D Canvas 렌더러
- `src/engine/themes/index.ts` — 5개 테마 팩토리(`createAdventureThemeRenderer`)
- `src/components/adventure/AdventureThemePreview.tsx` — 모험 로비 5대 월드 테마 일러스트 미리보기 카드

### 수정 파일 (3개)
- `src/engine/AdventureEngine.ts` — 5개 테마 공통 렌더러 통합, 7종 펫 공격/스킬 연출(`starDash`, `heartWave`, `tsunami` 등), 장비 등급별 보물상자 빛기둥, 보스 2/3페이즈 전환 링, 눈 피로 방지 흔들림/플래시 상한, 실제 브라우저 Canvas `data-perf` 계측
- `src/components/adventure/AdventureTab.tsx` — 기존 스테이지 정보 카드를 `AdventureThemePreview`로 고도화 *(기존 스테이지 해금·입장권·펫 선택·강화·장비 로직 무변경)*
- `src/components/adventure/BattleCanvas.tsx` — 5개 테마별 조화로운 캔버스 래퍼 배경색 적용

---

## 7. 고품질 PNG 추가 제작 카탈로그 및 ChatGPT 영문 프롬프트

현재 Canvas·CSS 구현으로 즉시 플레이 가능한 동화풍 완성도를 확보했으나, **회화적 붓터치 질감·복합 반사광·세밀한 입체 음영·고밀도 일러스트 배경**은 외부 고품질 2D 카툰 PNG로 교체할 때 상용 모바일 게임 수준의 체감 상승이 가장 큽니다.

### 공통 아트 스펙
- **그림체**: Cozy children's storybook 2D cartoon illustration, warm pastel palette, clean soft shading, consistent warm cocoa-brown outlines (`#3D2314`)
- **금지**: Pure black (`#000000`) outlines, harsh neon/cyberpunk glare, text/letters/watermarks, baked square background boxes on transparent sprites

---

### A. 방 꾸미기 전용 배경 5종 (기존 `public/assets/rooms/` 규격 분석 기준)

기존 방 배경 파일 실측 결과(`bg_pastel.png` 등 `2400×1792`, 모바일 최적화본 `bg_forest_night.png` / `bg_spring_garden.png` / `bg_winter_snow.png` **`1200×896`**, 정확히 `4:2.987 ≈ 4:3` 비율)와 `RoomStage.tsx` 배치 좌표를 분석한 정확한 규격입니다.

- **권장 저장 해상도**: `1200×896` PNG (불투명, 4:3 실내 3/4 정면 원근, 파일 용량 목표 `400KB~900KB` 최적화)
- **정확한 원근 및 바닥선 규칙**:
  - **상단 벽면 (`y: 0% ~ 64%`)**: 좌우 원근 모서리 벽(`x ≈ 14%`, `86%`), 창문·벽장식 배치 여유 공간 유지
  - **걸레받이(바닥 경계선)**: **`y ≈ 64% ~ 66%`** 위치에 수평으로 정확히 정렬
  - **하단 바닥 (`y: 65% ~ 100%`)**: 펫·알·침대·러그·소품 배치 구간(`x: 14%~86%`, `y: 58%~88%`, 기본 알 중앙 `50%, 76%`) — **중앙 바닥은 반드시 비워 두어** 기존 66종 가구와 겹치지 않게 제작
- *(참고: 작업 폴더 `art/` 하위 5개 테마 디렉터리에 `bg_theme_*.png` 원본 파일 5종이 신규 배치된 상태가 확인되었으며, 승인 후 크기 최적화 및 `public/assets/rooms/` 연결 작업을 진행할 수 있습니다.)*

| 테마 방 배경 | 파일명 및 저장 경로 | 해상도 / 투명 | 시점 / 바닥선 | 충돌 | 애니메이션 |
|---|---|---|---|---|---|
| 달빛 천문대 배경 | `public/assets/rooms/bg_theme_moonlight.png` | `1200×896` / 불투명 | 3/4 정면 실내 / 바닥선 65% | X | 정적 1장 |
| 도토리 우체국 배경 | `public/assets/rooms/bg_theme_acorn.png` | `1200×896` / 불투명 | 3/4 정면 실내 / 바닥선 65% | X | 정적 1장 |
| 산호 조개마을 배경 | `public/assets/rooms/bg_theme_coral.png` | `1200×896` / 불투명 | 3/4 정면 실내 / 바닥선 65% | X | 정적 1장 |
| 딸기 빵집 배경 | `public/assets/rooms/bg_theme_strawberry.png` | `1200×896` / 불투명 | 3/4 정면 실내 / 바닥선 65% | X | 정적 1장 |
| 반딧불 서재 배경 | `public/assets/rooms/bg_theme_firefly_library.png` | `1200×896` / 불투명 | 3/4 정면 실내 / 바닥선 65% | X | 정적 1장 |

---

### B. 모험 그래픽 에셋 카탈로그 (5개 지역 + 공통 보상·UI)

| 분류 | 파일명 및 저장 경로 (`public/assets/...`) | 권장 해상도 | 투명 PNG | 시점 / 원근감 | 바닥 접촉점 | 충돌 여부 | 프레임 |
|---|---|---|---|---|---|---|---|
| **5개 지역 심리스 바닥 타일** | `adventure/{meadow,toy_castle,candy_forest,volcano_canyon,space_station}/ground_tile_{theme}.png` | `512×512` (심리스) | X | Top-down 75° | 타일 전체 | X | 정적 1장 |
| **파괴 가능 장애물 5종** | `adventure/{theme}/obs_{wood_crate,gift_box,biscuit_box,supply_crate,space_capsule}.png` (+ `_cracked.png`) | `256×256` | O | Top-down 3/4 | 하단 중앙 `y=86%` | O (박스 일치) | 2상태(정상/균열) |
| **파괴 불가 바위/블록 5종** | `adventure/{theme}/obs_{moss_rock,wood_blocks,choco_rock,volcano_rock,moon_meteor}.png` | `256×256` | O | Top-down 3/4 | 하단 중앙 `y=86%` | O (박스 일치) | 정적 1장 |
| **파괴 불가 기둥/탑 5종** | `adventure/{theme}/obs_{mushroom_stump,toy_tower,lollipop_pillar,crystal_pillar,energy_core}.png` | `256×256` | O | Top-down 3/4 | 하단 중앙 `y=88%` | O (박스 일치) | 정적 1장 |
| **지역별 비충돌 소품 (각 5~8종)** | `adventure/{theme}/prop_{name}.png` (연못/이정표/곰인형/기차/과자집/롤리팝/용암웅덩이/수정/토성창/로봇 등) | `192×192` ~ `384×256` | O | Top-down 3/4 | 하단 중앙 `y=85%` | **X (비충돌)** | 정적 1장 (움직임은 Canvas) |
| **외곽 경계 오브젝트 5종** | `adventure/{theme}/border_{forest_tree,castle_tower,marshmallow_tree,volcano_peak,space_window}.png` | `320×320` | O | Top-down 3/4 | 하단 중앙 `y=85%` | 외곽 벽 | 정적 1장 |
| **지역별 포털 5종** | `adventure/{theme}/portal_{theme}.png` | `256×256` | O | Top-down 정면 | 정중앙 `50%, 50%` | 트리거 원 | 1장(회전은 Canvas) |
| **모험 로비 대표 일러스트 5종** | `adventure/{theme}/lobby_banner_{theme}.png` | `1080×360` (3:1) | X | 동화책 가로 전경 | 하단 전경 | X | 정적 1장 |
| **장비 등급별 보물 상자 5종** | `items/loot_chest_{common,uncommon,rare,epic,legendary}.png` | `256×256` | O | 정면 약간 위 3/4 | 하단 중앙 `y=88%` | 픽업 원 | 2상태(닫힘/열림) |
| **스킬 이펙트 스프라이트 7종** | `vfx/skill_{corgi,cat,tyranno,triceratops,mochi,cloudy,spino}.png` | `512×512` (또는 4프레임 시트 `1024×256`) | O | Top-down | 중심 `50%, 50%` | X | 4프레임 권장 |
| **보스 등장 리본 프레임** | `ui/boss_warning_ribbon.png` | `960×220` | O | 2D 플랫 UI | 중앙 정렬 | X | 정적 1장 |

---

### C. ChatGPT 이미지 생성 도구용 전문 영문 프롬프트

#### 1) 모험 심리스 바닥 타일 (5개 지역)
- **푸른 초원 (`ground_tile_meadow.png`)**
  > `Seamless tileable top-down 2D cartoon game ground texture (512x512 square) of a warm sunlit storybook meadow. Soft bright pastel green grass (#9FE272) with organic painterly sunlit mottling, tiny hand-drawn grass blade tufts, and delicate mini white daisies and clover clusters. Cozy children's mobile game illustration style, soft cel shading, zero grid lines, no characters, no text, seamless wrapping edges.`
- **장난감 성 (`ground_tile_toy_castle.png`)**
  > `Seamless tileable top-down 2D cartoon game ground texture (512x512 square) of a cozy children's toy kingdom playroom floor. Warm cream pastel wooden block tiles (#FCEBC2) with subtle hand-painted wood grain, soft rounded bevel seams, and very gentle pastel sky-blue and blush-pink playmat accents. Low-contrast cozy storybook illustration style designed for high bullet visibility, no characters, no text, seamless wrapping edges.`
- **과자 숲 (`ground_tile_candy_forest.png`)**
  > `Seamless tileable top-down 2D cartoon game ground texture (512x512 square) of a fairy-tale candy forest floor. Soft low-saturation milk-vanilla and pastel rose-cream frosting ground (#FCEAEF) with gentle creamy swirls and tiny delicate mint and butter-yellow sugar sprinkles. Warm children's storybook 2D mobile game art style, calm brightness so bright red danger markers stand out clearly, no characters, no text, seamless wrapping edges.`
- **화산 협곡 (`ground_tile_volcano_canyon.png`)**
  > `Seamless tileable top-down 2D cartoon game ground texture (512x512 square) of a friendly warm fairy-tale volcanic canyon floor. Warm terracotta peach-clay stone ground (#DFAD91) with soft rounded volcanic pebbles and gentle warm sunlit dust patches. Not dark or scary—cozy children's adventure storybook art style, calm mid-tone contrast for clear combat readability, no lava pools baked in, no characters, no text, seamless wrapping edges.`
- **우주 정거장 (`ground_tile_space_station.png`)**
  > `Seamless tileable top-down 2D cartoon game ground texture (512x512 square) of a cute storybook pastel space station deck. Cozy soft lavender-indigo rounded metallic floor panels (#3B3672) with gentle rounded corner rivets and faint tiny cream star dust speckles. Warm whimsical children's fantasy space illustration style—not gritty sci-fi or harsh neon cyberpunk—clean low-glare surface for high projectile readability, no characters, no text, seamless wrapping edges.`

#### 2) 모험 장애물 스프라이트 (투명 PNG, 256×256)
- **장난감 성 선물 상자 / 브릭 블록 / 성탑 (`obs_gift_box.png` 등)**
  > `Isolated 2D storybook cartoon game prop sprite on pure transparent background, top-down 3/4 view, centered in 256x256 square, consistent thick warm dark-brown outlines (#3D2314), soft plump cel shading: a cute pastel pink gift box wrapped with a shiny golden ribbon and bow on top, toy-kingdom children's game style. No floor drop shadow baked outside the sprite, no text, crisp alpha edges.`
- **과자 숲 초콜릿 바위 / 롤리팝 기둥 (`obs_choco_rock.png` 등)**
  > `Isolated 2D storybook cartoon game prop sprite on pure transparent background, top-down 3/4 view, centered in 256x256 square, consistent warm dark-brown outlines (#3D2314), soft cozy shading: a cute rounded glossy milk-chocolate boulder topped with melting pastel strawberry cream icing drizzle and two tiny mint sprinkles. Children's fairy-tale mobile game art, no baked ground shadow, no text.`
- **화산 협곡 수정 석주 / 둥근 화산석 (`obs_crystal_pillar.png` 등)**
  > `Isolated 2D storybook cartoon game prop sprite on pure transparent background, top-down 3/4 view, centered in 256x256 square, consistent warm dark-brown outlines (#3D2314), warm friendly palette: a cute rounded terracotta volcanic stone pillar crowned with glowing amber-gold and warm coral crystals. Children's adventure storybook style, not scary, no baked shadow, no text.`
- **우주 정거장 달 운석 / 별빛 에너지 장치 (`obs_energy_core.png` 등)**
  > `Isolated 2D storybook cartoon game prop sprite on pure transparent background, top-down 3/4 view, centered in 256x256 square, consistent warm dark-brown outlines (#3D2314): a cute pastel lavender-blue space station energy pedestal topped with a rounded glass dome containing a softly glowing golden starlight orb. Cozy whimsical storybook space art, no harsh neon glare, no baked shadow, no text.`

#### 3) 모험 로비 대표 일러스트 배너 (5개 지역, 3:1 와이드 `1080×360`)
- **공통 템플릿 (테마별 괄호 부분만 교체)**
  > `Wide 3:1 horizontal 2D storybook cartoon mobile game banner illustration (1080x360), warm children's fairy-tale palette, clean cocoa-brown outlines (#3D2314), rich painterly cel shading, clear open foreground band along bottom 25% for UI badges: [SCENE: e.g., "a whimsical pastel Toy Kingdom castle built from colorful wooden blocks with fluttering triangle flags, a cute miniature wooden train track curving across a cream playroom hill, and floating paper stars"]. Cheerful cozy adventure mood, no characters, no text, no UI elements.`

#### 4) 장비 등급별 보물 상자 & 보스 등장 리본
- **등급별 보물 상자 (`loot_chest_legendary.png`)**
  > `Isolated 2D storybook cartoon game icon sprite on pure transparent background, 3/4 front-top view, centered in 256x256 square, warm cocoa-brown outlines (#3D2314): an adorable plump golden legendary treasure chest decorated with star clasps and glowing cream-gold sparkles peeking from the lid seam. Cozy children's mobile game style, no baked floor shadow, no text.`
- **보스 등장 경고 리본 (`boss_warning_ribbon.png`)**
  > `Isolated 2D cartoon mobile game UI banner ribbon frame on pure transparent background, wide 960x220 aspect ratio, warm dark-brown outlines (#3D2314): a dynamic cute fairy-tale crimson-coral and golden-yellow heraldic scroll ribbon with small golden star studs at both ends and a clean empty center area for Korean boss title text. Strictly no text, no letters, no skull horror imagery.`

#### 5) 5대 테마 전용 방 배경 (`1200×896`, 기존 가구 좌표·원근 완전 호환)
- **공통 규격 프롬프트 (예: 달빛 천문대 `bg_theme_moonlight.png`)**
  > `Cozy 2D storybook cartoon virtual-pet dollhouse room background in exact 4:3 aspect ratio (1200x896), front 3/4 interior perspective matching a classic pet room: straight horizontal baseboard floor horizon line positioned exactly at 65% height from the top, subtle side perspective corner walls at 14% and 86% width, warm dark-brown outlines (#3D2314). Upper wall (0-64%): deep twilight periwinkle starry wallpaper with subtle golden constellation motifs and arched wooden molding. Lower floor (65-100%): warm polished honey-walnut floorboards. CRITICAL: leave the entire floor and central wall completely empty and clear of any beds, rugs, lamps, tables, or characters so player furniture can be placed freely. No text.`

---

## 8. 기존 기능 회귀 테스트 결과

| 검증 항목 | 실행 명령 | 결과 | 상세 |
|---|---|---|---|
| **TypeScript + Vite + PWA 빌드** | `npm.cmd run build` | **통과 (exit 0)** | TS 오류 0건, Vite 경고 0건, PWA precache 22 entries (`1264.25 KiB`) |
| **1·2·3단계 핵심 기능 회귀 테스트** | `node ".../scratch/test-all-stages.mjs"` | **통과** | `ALL_STAGES_1_2_3_TESTS_PASSED` (저장 v12 마이그레이션, JSON 백업·복원, 7일 리포트, 퀴즈 중단·재개, 오답 재풀이, PWA 업데이트 보류) |
| **신규 가구 15종 무결성·영속성 테스트** | `node ".../scratch/test-decor-15.mjs"` | **통과** | `DECOR_15_INTEGRITY_AND_PERSISTENCE_PASSED` (66종·신규 15종·`GIFT_BOX_POOL` 47종·러그 알 오프셋·복원) |
| **영어 오디오·대본 무결성 테스트** | `node scripts/test-english-audio.mjs` | **통과** | 600문항 제출 전·해설·재도전 정책, 고유 대본 `388/388(100%)` 승인·MP3 프레임 무결성 통과 |
| **실제 브라우저 5개 테마 런타임 점검** | 격리 프리뷰 `http://127.0.0.1:4180/` 전 테마 순회 | **통과** | 콘솔 에러 `0건`, 실패 네트워크 요청 `0건` (`50/50` 성공) |

---

## 9. 모바일 실기기 미검증 항목

1. **실기기 60fps·GPU·발열**: 데스크톱 Chromium에서 5개 테마 모두 평균 `78.9~82.5 FPS` 및 `render() 0.45~0.72ms`를 실측했으나, 실제 중저가 Android/iOS 스마트폰에서의 GPU 래스터화 프레임 유지율·발열·배터리는 **미검증**입니다.
2. **실기기 터치 조작성**: 전투 가상 드래그 조이스틱, 대시·스킬 동시 탭, 내 방 가구 드래그 배치의 실제 손가락 터치 감도는 **미검증**입니다.
3. **실기기 뷰포트/PWA 환경**: iOS Safari 하단 홈 인디케이터(Safe Area), Android Chrome 주소창 숨김/노출 시 세로 높이 변화, 홈 화면 추가(PWA Standalone) 환경은 **미검증**입니다.

---

## 10. Phase C 개선 계획 — 수집·선물 상자·신규 방 배경 통합

다음 Phase C에서는 모험과 학습의 보상을 **수집·꾸미기·개봉의 즐거움**으로 연결하는 고도화를 권장합니다.

1. **신규 5대 테마 전용 방 배경(`art/*/bg_theme_*.png`) 최적화 및 게임 연동**:
   - 현재 `art/`에 준비된 5종 방 배경 원본의 바닥선·해상도(`1200×896`)를 검수·최적화해 `public/assets/rooms/`에 배치하고, 5종 테마 세트와 연결해 아이가 벽지까지 완벽하게 테마 방을 완성할 수 있게 확장.
2. **상점 가구 선물상자 뽑기 개봉 연출 강화 (`GiftBoxModal.tsx`)**:
   - 상자 흔들림 → 리본 풀림 → 빛줄기 개봉 → 신규/중복 환급 스탬프 및 "바로 내 방에 놓기" 원클릭 동선 추가.
3. **펫 도감·명예 진열장·배지 수집 UI 감성 고도화 (`ShowcaseModal.tsx`, `BadgeCollectionModal.tsx`)**:
   - 진열장 보스 피규어·트로피에 따뜻한 나무 선반 스탠드 연출, 배지 획득 시 축하 스티커 효과 강화.
4. **학습 화면 피드백 및 콤보 리본 (`StudyTab.tsx`)**:
   - 연속 정답 시 따뜻한 별빛 콤보 배지와 펫 응원 리액션 강화 (기존 1,800문항·388 MP3·오답 재풀이·별 보상 공식 100% 유지).
