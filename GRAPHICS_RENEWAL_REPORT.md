# Starry Pets V6 — UI·그래픽 리뉴얼 및 시범 모험 맵 개선 보고서

- **작성일**: 2026-12-09
- **기준 커밋**: `6b94595` (`main`, 미커밋 변경 보존, 별도 Git 커밋/푸시 및 배포 미실행)
- **사전 안전 백업**: `C:\Users\jb201\.gemini\antigravity\brain\f84f412e-ac8d-45f1-9805-d7ebc47a7130\scratch\backup-v6-pre-renewal\starry-pets-pre-v6-renewal.zip` (`288,679 bytes`, SHA-256 `65ADE1CF4C43B9BAD26A52D40F99901EBC21B5C879BD71A17CA2BB2F6183C357`)
- **적용 범위**:
  - **Phase A**: 글로벌 동화풍 2D 카툰 디자인 시스템 통일 + 메인 콘텐츠 **'내 방(RoomTab / RoomStage / DecoDrawer)'** 전면 리뉴얼 + 상점 테마 필터 + TopBar 빠른 펫 카드
  - **Phase B (시범 맵)**: 첫 번째 모험 테마 **'푸른 초원(meadow, Stage 1~2)'** 동화풍 리뉴얼 + 전투 타격감·보상 연출 강화 *(나머지 4개 테마 확장은 시범 맵 디자인 승인 후 진행 예정)*

---

## 1. 변경 전후 화면 비교 (스크린샷 경로 및 시각 변화 요약)

동일한 격리 테스트 세이브(`http://127.0.0.1:4180/`, 프로필 `Theo`, 별 2,500, 아기 웰시코기 `코기` + `치즈알`, **반딧불 서재 3종 세트** 배치 상태)에서 변경 전(BEFORE)과 변경 후(AFTER)를 촬영·육안 검수했습니다.

### 1) 스크린샷 증빙 경로 목록

| 구분 | 화면 설명 | 스크린샷 파일 경로 |
|---|---|---|
| **BEFORE (Phase A)** | 리뉴얼 전 내 방 기본 화면 (PC) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_22_shot_1_before_room_pc.png` |
| **BEFORE (Phase A)** | 리뉴얼 전 방 꾸미기 서랍 (PC) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_24_shot_1_before_room_drawer.png` |
| **BEFORE (Phase B)** | 리뉴얼 전 Stage 1 `푸른 초원` 전투 (PC) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_28_shot_1_before_adventure_meadow.png` |
| **AFTER (Phase A)** | 리뉴얼 후 내 방 기본 화면 (PC 1280×800) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_36_shot_1_after_room_pc.png` |
| **AFTER (Phase A)** | 방 꾸미기 `테마 세트` 탭 + 미보유 가구 실시간 방 미리보기 | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_45_shot_1_after_room_drawer_sets.png` |
| **AFTER (Phase A)** | 방 `구경` 모드 (HUD 숨김 인형의 집 감상) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_47_shot_1_after_room_view_mode.png` |
| **AFTER (Phase A)** | 상단 펫 바 클릭 → '우리 펫 친구' 빠른 펫 카드 모달 | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_49_shot_1_after_pet_card.png` |
| **AFTER (Phase A)** | 모바일 `390×844` 내 방 화면 | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_53_shot_1_after_room_390.png` |
| **AFTER (Phase A)** | 모바일 `360×800` 내 방 화면 (초기 점검 후 미세 잘림 해소본) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_65_shot_1_after_room_360_fixed.png` |
| **AFTER (Phase B)** | 리뉴얼 후 Stage 1 `푸른 초원` 전투 오솔길·숲·이끼 바위 (PC) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_69_shot_1_after_adventure_meadow.png` |
| **AFTER (Phase B)** | 리뉴얼 후 Stage 1 `푸른 초원` 전투 액션·그루터기·나무상자·연못·꽃밭 (PC) | `C:\Users\jb201\.gemini\antigravity\brain\f36809a9-199d-414a-a1ea-41c78a140d8e\browser_sandbox\screenshots\step_78_shot_1_after_adventure_meadow_action.png` |

### 2) 핵심 시각 변화 비교

| 영역 | 변경 전 (BEFORE) | 변경 후 (AFTER) |
|---|---|---|
| **전체 톤 & PC 배경** | `#2B2338` 어두운 보라 잉크, PC 바깥 배경이 단순 2색 그라데이션 | 따뜻한 다크 브라운 잉크(`#3D2314`), 폭신한 입체 버튼·카드, PC 외곽에 둥실둥실 파스텔 구름·반짝이는 별 연출 |
| **상단 바(TopBar)** | 프로필 이름 `Th...` 말줄임 잘림, 중앙 펫 영역이 클릭 불가 표시줄 | `Theo` 온전 표기 + 아바타 배지, 중앙 펫 바 클릭 시 **'우리 펫 친구'** 빠른 펫 정보·1탭 대표 펫 전환 모달 오픈 |
| **내 방 스테이지(RoomStage)** | 가구·펫이 배경 위에 평면으로 떠 보임, 조명·분위기 연출 없음, `egg-wobble` CSS 이중 `translateX` | 낮 햇살 사선 빔 / 밤 별빛 비네트, 반딧불·별빛 램프 은은한 빛 번짐, 바닥 접지 그림자, 5종 테마 세트 부유 입자(반딧불·별가루 등) 및 완성 배지, 펫 호흡·러그 휴식·신규 가구 반응 대사·먹이 포물선 연출, 알 제자리 흔들림 수정 |
| **내 방 하단 & 서랍** | 하단에 큰 빈 크림 공백, 서랍 가로 OS 스크롤바 노출, 미보유 가구 미리보기 불가 | **내 방 꾸미기** 메인 CTA + **구경 모드(HUD 숨김)** + **간식 챙겨주기** + **테마 방 컬렉션(5세트)** 스트립으로 공백 해소; 서랍 OS 스크롤바 제거 + **테마 세트** 필터 + 미보유 가구 클릭 시 **방 안 실시간 미리보기(저장 무변경)** |
| **모험 `푸른 초원` (Stage 1~2)** | 2색 초록 `64×64` 체커보드 + 단색 초록 벽 + 갈색 둥근 네모 장애물 | 256×256 오프스크린 유기적 잔디 텍스처 + 구불구불한 조약돌 오솔길 + 데이지/클로버/버섯/연못/이정표/별빛 수정 + 겹겹이 동화 숲 캐노피 & 나무 울타리 + 이끼 바위/버섯 그루터기/황금 징 나무 상자 + 부유 꽃가루/민들레 + 4각 별 파티클·피격 스쿼시·보물상자 황금 빛기둥 |

---

## 2. 실제 구현한 디자인 개선 내용

### Phase A — 글로벌 디자인 시스템 & 내 방 메인 콘텐츠 강화
1. **글로벌 2D 동화 카툰 디자인 토큰 (`src/index.css`, `src/App.tsx`, `BottomNav.tsx`, `FloatingToast.tsx`)**
   - 경계선·잉크 색상을 따뜻한 다크 브라운 `#3D2314`로 통일하고, `.cartoon-card`, `.cartoon-btn`, `.cartoon-badge`에 포근한 상단 하이라이트와 눌림 탄성을 적용했습니다.
   - `.hide-scrollbar` 유틸리티를 추가하고, 기존 `.animate-egg-wobble`에서 발생하던 중복 `translateX(-50%)` 위치 튐 버그를 수정했습니다.
   - `.animate-pet-breath`, `.animate-sunbeam`, `.animate-lamp-glow`, `.animate-ambient-float`, `.animate-feed-arc`, `.animate-cloud-drift` 키프레임을 추가했습니다.
   - PC 넓은 화면 외곽에 파스텔 구름·반짝이는 별 배경을 추가해 앱 프레임 전체가 동화 일러스트 카드처럼 보이게 했습니다.
2. **상단 바 개선 및 빠른 펫 카드 (`src/components/layout/TopBar.tsx`)**
   - 프로필 버튼 너비·패딩을 최적화해 `Theo` 등의 이름이 잘리지 않도록 개선했습니다.
   - 360px 협소 화면에서도 펫 이름(`코기`)과 경험치(`200/600`)가 말줄임 없이 보이도록 반응형 단계 배지(`min-[415px]:inline`)를 적용했습니다.
   - 중앙 펫 바를 클릭 가능한 버튼으로 전환하고, React Portal 기반 **'우리 펫 친구'** 모달(현재 대표 펫 성장률·스킬·보유 펫 1탭 전환)을 구현했습니다.
3. **내 방 살아있는 디오라마 & 구경·미리보기 기능 (`src/components/room/RoomStage.tsx`, `DecoDrawer.tsx`, `RoomTab.tsx`, `src/data/decorations.ts`)**
   - `DECOR_THEME_SETS` 시각 메타데이터(5종 테마 세트 색상·부유 파티클 테마)를 추가했습니다. *(기존 66종 아이템 ID·가격·`GIFT_BOX_POOL` 47종·보상 로직 무변경)*
   - 방 조명(낮 창문 햇살 빔 / 밤 별빛 무드), 램프(`toy-firefly-lamp`, `toy-star-lamp`) 발광 오라, 침대·바닥 소품 접지 그림자, 5종 세트 완성 시 순수 시각 배지 및 분위기 입자(반딧불·별가루 등)를 적용했습니다.
   - **방 구경 모드(`isViewMode`)**: 배치/뱃지/진열장 HUD와 하단 패널을 숨기고 인형의 집처럼 감상할 수 있습니다.
   - **미보유 가구 실시간 방 미리보기(`previewItem`)**: `DecoDrawer`의 **테마 세트** 탭에서 미보유 가구를 누르면 저장 상태를 변경하지 않고 방에 임시 배치·미리보기 배너(`[상점 가기]`, `[닫기]`)를 제공합니다.
   - **먹이 주기 시각 연출(`lastFedEvent`)**: 간식 클릭 시 방 안 펫에게 간식이 포물선으로 날아가며 점프·하트·대사가 반응합니다.
   - **상점 테마 세트 필터 (`src/components/shop/ShopTab.tsx`)**: 상점 `방 꾸미기` 탭에서 5종 테마 세트별 칩(`N/3` 수집 현황 포함)으로 즉시 필터링할 수 있습니다.

### Phase B — 시범 모험 맵 `'푸른 초원(meadow)'` 리뉴얼 & 전투 연출 강화
1. **신규 순수 Canvas 테마 렌더러 분리 (`src/engine/meadowThemeRenderer.ts`)**
   - `AdventureEngine.ts`의 전투 로직·히트박스·밸런스 코드를 건드리지 않도록 시범 테마 렌더러를 별도 모듈로 분리했습니다.
   - **256×256 오프스크린 잔디 타일 패턴(`createMeadowGrassPattern`)**: 최초 1회만 생성·캐시해 체커보드 루프를 `fillRect` 1회 호출로 교체했습니다.
   - **구불구불한 동화 오솔길 & 샛길(`drawMeadowPaths`)**: 하단 스폰에서 상단 게이트로 이어지는 3중 흙길과 길가 조약돌(뷰포트 컬링)로 시선과 이동 방향을 자연스럽게 안내합니다.
   - **비충돌 환경 소품 7종(`drawMeadowProp`)**: 방마다 결정론적 시드로 연못(수련 잎·연꽃·잔물결), 나무 이정표, 별빛 수정, 빨간/크림 버섯, 데이지 꽃밭, 클로버, 이끼 디딤돌을 장애물·스폰과 겹치지 않게 배치하고 뷰포트 컬링합니다.
   - **외곽 동화 숲 & 나무 울타리 & 아치 게이트(`drawMeadowFenceAndCanopies`, `drawMeadowGate`)**: 단색 벽을 겹겹이 둥근 숲 캐노피·나무 울타리·통나무 덩굴 아치 게이트로 업그레이드했습니다.
   - **테마 장애물 3종(`drawMeadowObstacle`)**: 기존 충돌 박스 `(o.x, o.y, o.w, o.h)`를 1픽셀도 변경하지 않고, 나무 판자 상자(황금 징 + HP 손상 균열), 이끼 낀 동화 바위, 빨간 버섯이 자란 나이테 그루터기로 시각화했습니다.
   - **부유 환경 파티클(`updateAndDrawMeadowAmbience`)**: 햇살 꽃가루·민들레 홀씨·연분홍 꽃잎을 최대 24개로 제한하고, 프레임 `smoothDt > 0.036s` 감지 시 자동으로 절반 축소하는 성능 보호 로직을 포함했습니다.
2. **전투 타격감 & 연출 강화 (`src/engine/AdventureEngine.ts`, `src/components/adventure/BattleCanvas.tsx`)**
   - **몬스터 피격 스쿼시**: 피격 시 `scale(1.13, 0.87)` 탄성 연출 + 경량 소프트 플래시를 적용하고, 저사양 기기 부담이 큰 `ctx.filter = 'brightness(1.8)'`를 제거했습니다.
   - **4각 반짝 별 파티클 & 치명타 팝업**: `shape === 'star'` 파티클을 실제 4각 스파클 별로 렌더링하고, 치명타 데미지에 `★` 강조 및 초반 스케일 팝 애니메이션을 추가했습니다.
   - **전투 파티클 총량 상한**: `MAX_COMBAT_PARTICLES = 140`을 적용해 대규모 처치 시 프레임 드랍을 방어합니다.
   - **보물상자 레어도 빛기둥**: 드롭된 장비 상자 뒤에 황금빛 세로 빛기둥과 바닥 반짝이 링을 추가했습니다.
   - **7종 펫 투사체 디테일**: 코기 황금 뼈다귀 회전 글로우 링, 모찌 파스텔 쫀득 떡탄, 티라노 이중 화염구 코어 등을 강화했습니다.
   - **전투 HUD & 보스/승리 화면(`BattleCanvas.tsx`)**: `#3D2314` 동화 잉크 통일, 보스 등장 시 빨강-황금 경고 리본 배너, 승리 결과 헤더 반짝이 연출을 적용했습니다.

---

## 3. 수정 및 추가 파일 목록

`git status -s` 기준 실제 변경 파일은 총 **13개(수정 12개, 신규 1개)**이며 기존 미커밋 리포트(`PROJECT_PROGRESS_REPORT.md`, `DESIGN_DIRECTION_REPORT_V2.md`)는 그대로 보존했습니다.

### 신규 추가 파일 (1개)
- `src/engine/meadowThemeRenderer.ts` — Phase B 시범 테마 `푸른 초원(meadow)` 전용 오프스크린 잔디 패턴, 오솔길, 비충돌 소품 7종, 숲 캐노피·울타리·아치 게이트, 테마 장애물 3종, 상한 제한 부유 파티클 순수 Canvas 모듈

### 수정 파일 (12개)
- `src/index.css` — `#3D2314` 따뜻한 동화 카툰 디자인 토큰, `.hide-scrollbar`, `.animate-egg-wobble` 버그 수정, 방 조명·호흡·먹이 포물선·구름 애니메이션 추가
- `src/App.tsx` — PC 바깥 배경에 둥실둥실 파스텔 구름·별 데코 및 따뜻한 크림 프레임 적용
- `src/components/layout/TopBar.tsx` — 프로필 `Theo` 잘림 해소, 360px 반응형 중앙 펫바, Portal 기반 '우리 펫 친구' 빠른 펫 카드 및 1탭 대표 펫 교체 모달 추가
- `src/components/layout/BottomNav.tsx` — 포근한 스티커형 하단 네비게이션 도크 스타일 적용
- `src/components/layout/FloatingToast.tsx` — `#3D2314` 동화 스티커 토스트 스타일 통일
- `src/data/decorations.ts` — 5종 테마 세트 시각 메타데이터 `DECOR_THEME_SETS` 추가 *(기존 66종 아이템·가격·`GIFT_BOX_POOL` 무변경)*
- `src/components/room/RoomStage.tsx` — 낮/밤 방 조명, 램프 발광 오라, 바닥 접지 그림자, 5세트 분위기 입자/완성 배지, 구경 모드, 미보유 가구 실시간 미리보기, 먹이 포물선·펫 호흡·신규 가구 반응 대사 구현
- `src/components/room/DecoDrawer.tsx` — OS 스크롤바 제거, **테마 세트** 필터 탭(5세트 소유 현황 + 미보유 실시간 미리보기 & 상점 이동 바) 추가
- `src/components/room/RoomTab.tsx` — **내 방 꾸미기** 메인 CTA + **구경** 버튼, 360px 대응 간식 챙겨주기 카드, 하단 공백을 채우는 **테마 방 컬렉션** 5세트 카드 스트립 추가
- `src/components/shop/ShopTab.tsx` — 상점 `방 꾸미기` 탭에 5종 테마 세트 필터 칩(`N/3` 수집 진행률) 추가 및 `#3D2314` 톤 통일
- `src/engine/AdventureEngine.ts` — `meadowThemeRenderer` 연동, 몬스터 피격 스쿼시(`ctx.filter` 제거), 4각 별 파티클, 전투 파티클 상한(`140`), 치명타 `★` 팝업, 보물상자 황금 빛기둥, 펫 투사체 디테일 강화
- `src/components/adventure/BattleCanvas.tsx` — `#3D2314` 동화 전투 HUD 통일, 보스 등장 경고 리본 배너, 승리 결과 화면 반짝이 연출 강화

---

## 4. 새로 필요한 그래픽 에셋 목록 (외부 제작 권장 카탈로그)

현재 Phase A·B는 기존 이미지 에셋과 경량 2D Canvas·CSS 그래픽으로 즉시 완성도를 높였으며, 아래 에셋을 추후 고품질 2D 카툰 PNG로 교체하면 상용 모바일 게임 수준의 일러스트 밀도를 더욱 끌어올릴 수 있습니다. 모든 경로는 기존 `public/assets/` 구조를 유지합니다.

### 공통 아트 가이드라인
- **그림체**: 따뜻한 크림·파스텔 색감, 둥글고 포근한 동화책 2D 카툰 일러스트, 외곽선은 어두운 코코아 브라운(`#3D2314`, 굵기 일관)
- **금지 사항**: 과도한 네온/사이버펑크 명도, 차가운 순흑(`#000000`) 외곽선, AI 생성 텍스트/글자, 불투명 흰 사각 배경

### 1) 우선순위 상 (P0 — 시범 맵 및 내 방 체감 효과 최상)

| 에셋명 | 파일명 및 저장 경로 | 사용 화면 | 권장 해상도 | 투명 PNG | 배치 시점 / 원근감 | 애니메이션 프레임 |
|---|---|---|---|---|---|---|
| 푸른 초원 타일 텍스처 | `public/assets/adventure/meadow/ground_tile_meadow.png` | 모험 Stage 1~2 바닥 | `512×512` (심리스 반복) | X (불투명) | 탑다운(Top-down 75°) | 정적 1장 |
| 이끼 동화 바위 | `public/assets/adventure/meadow/obs_moss_rock.png` | 모험 Stage 1~2 바위 장애물 | `256×256` | O (투명) | 탑다운 3/4 시점 | 정적 1장 |
| 버섯 나무 그루터기 | `public/assets/adventure/meadow/obs_mushroom_stump.png` | 모험 Stage 1~2 기둥 장애물 | `256×256` | O (투명) | 탑다운 3/4 시점 | 정적 1장 |
| 동화 나무 상자 (온전/금감) | `public/assets/adventure/meadow/obs_wood_crate.png` / `obs_wood_crate_cracked.png` | 모험 파괴 가능 상자 | `256×256` | O (투명) | 탑다운 3/4 시점 | 상태 2장 |
| 푸른 초원 숲 외곽 나무 | `public/assets/adventure/meadow/prop_forest_tree.png` | 모험 외곽 경계 숲 | `320×320` | O (투명) | 탑다운 3/4 시점 | 정적 1장 |
| 숲속 연못 + 수련 | `public/assets/adventure/meadow/prop_lily_pond.png` | 모험 비충돌 랜드마크 | `384×256` | O (투명) | 탑다운(Top-down) | 정적 1장(물결은 Canvas) |
| 방 테마 벽지(달빛/도토리/산호/딸기/반딧불) | `public/assets/room/bg_theme_moonlight.png` 등 5종 | 내 방 5대 테마 세트 맞춤 배경 | `960×720` (4:3) | X (불투명) | 3/4 정면 실내 원근 (기존 `bg_room_default.png`와 동일 바닥선) | 정적 각 1장 |

### 2) 우선순위 중 (P1 — 상점·가챠·보상·나머지 모험 테마 확장용)

| 에셋명 | 파일명 및 저장 경로 | 사용 화면 | 권장 해상도 | 투명 PNG | 배치 시점 / 원근감 | 애니메이션 프레임 |
|---|---|---|---|---|---|---|
| 선물상자 뽑기 개봉 2단계 | `public/assets/items/gift_box_closed.png` / `gift_box_open.png` | 상점 가구 선물상자 뽑기 | `512×512` | O (투명) | 정면 약간 위 3/4 | 2프레임(닫힘/열림) |
| 펫 부화 알 금감 연출 | `public/assets/pets/egg_crack_overlay.png` | 알 → 아기 진화 연출 | `512×512` | O (투명) | 정면 | 2~3프레임 |
| 보스 등장 리본 프레임 | `public/assets/ui/boss_warning_ribbon.png` | 모험 4번 방 보스 등장 | `800×200` | O (투명) | 2D 플랫 UI | 정적 1장 |
| 나머지 4개 모험 테마 타일 & 장애물 | `public/assets/adventure/{toy_castle,candy_forest,volcano_canyon,space_station}/` | 모험 Stage 3~10+ | 타일 `512×512`, 장애물 `256×256` | 타일 X / 장애물 O | 탑다운 3/4 시점 | 정적 각 1장 |

### 3) ChatGPT(DALL·E / GPT Image) 바로 복사해서 쓰는 일러스트 생성 프롬프트

- **푸른 초원 심리스 잔디 타일 (`ground_tile_meadow.png`)**
  > `Seamless top-down 2D cartoon game ground texture of a warm fairy-tale sunlit meadow. Soft pastel bright green grass (#9FE272) with organic sunlit patches, tiny hand-painted grass tufts, a few tiny white daisies and clover leaves. Cozy children's storybook mobile game art style, clean soft shading, no grid lines, no characters, no text, seamless tileable square 512x512.`
- **푸른 초원 장애물 3종 시트 (`obs_moss_rock.png` / `obs_mushroom_stump.png` / `obs_wood_crate.png`)**
  > `Cozy 2D storybook cartoon mobile game prop sprite on pure transparent background, top-down 3/4 view, thick warm dark brown outlines (#3D2314), soft warm shading: a cute rounded mossy meadow boulder topped with lush bright green moss and two tiny yellow wildflowers. No text, no drop shadow baked on floor, centered square 256x256 PNG.`
- **반딧불 서재 전용 4:3 방 배경 (`bg_theme_firefly_library.png`)**
  > `Cozy 2D cartoon children's dollhouse room background in 4:3 aspect ratio, 3/4 front interior perspective matching a classic virtual pet room: warm honey-wood floorboards in the lower 35%, cream parchment walls with built-in dark walnut bookshelves filled with colorful storybook spines in the upper wall, soft golden lantern light, warm dark brown outlines (#3D2314), no furniture on the floor (leave floor clear for player-placed bed and rug), no characters, no text.`

---

## 5. 기존 기능 회귀 테스트 결과

모든 코드 변경 후 프로덕션 빌드 및 기존 회귀 테스트 3종을 재실행하여 전 항목 통과를 확인했습니다.

| 검증 항목 | 실행 명령 | 결과 | 비고 |
|---|---|---|---|
| **TypeScript + Vite + PWA 빌드** | `npm.cmd run build` | **통과 (exit 0)** | TS 오류 0건, Vite 청크 경고 0건, PWA precache 22 entries (`1195.91 KiB`) |
| **1·2·3단계 핵심 로직 회귀 테스트** | `node ".../scratch/test-all-stages.mjs"` | **통과** | `ALL_STAGES_1_2_3_TESTS_PASSED` (저장 v12 마이그레이션, JSON 백업·복원, 7일 리포트, 퀴즈 중단·재개, 오답 재풀이, PWA 업데이트 보류) |
| **신규 가구 15종 무결성·영속성 테스트** | `node ".../scratch/test-decor-15.mjs"` | **통과** | `DECOR_15_INTEGRITY_AND_PERSISTENCE_PASSED` (66종 전체·신규 15종 PNG·`GIFT_BOX_POOL` 47종·러그 알 오프셋·저장 복원) |
| **영어 오디오·대본 무결성 테스트** | `node scripts/test-english-audio.mjs` | **통과** | 600문항 제출 전·해설·재도전 정책, 고유 대본 `388/388(100%)` 승인·MP3 프레임 무결성 통과 |
| **브라우저 콘솔 & 네트워크 오류 점검** | 격리 프리뷰 `http://127.0.0.1:4180/` 전 화면 순회 | **오류 0건** | 콘솔 에러 0건, 실패 네트워크 요청(`!ok`) 0건 |

### 기존 기능 보존 확인
- 영어·수학·한글 총 1,800문항 및 영어 MP3 388개 연결: **무변경 보존**
- 펫 7종, 방 꾸미기 66종(신규 5세트 15종 포함), 배지 132종, 장비 45종/+20 강화, 6단계 튜토리얼: **무변경 보존**
- 멀티 프로필 격리, 저장 키 `starry-pets-storage-v4`(persist v12), JSON 백업·복원, Supabase Anonymous Auth 자동 백업, PWA 업데이트 보류: **무변경 보존**
- React UI 상태(`useGameStore.ts`)와 60fps Canvas 루프(`src/engine/AdventureEngine.ts`, `meadowThemeRenderer.ts`) 분리: **100% 준수**
- 전투 수치·히트박스·보상·경제 밸런스(구구단 인증, 하루 첫 모험 무료·이후 50별, 진화 EXP 등): **무변경 보존**

---

## 6. PC 및 모바일 화면 검증 결과

> **검증 범위 구분 안내**: 아래 결과는 데스크톱 환경의 **내장 웹뷰 브라우저 뷰포트 리사이즈 검증** 결과입니다. **실제 안드로이드/iOS 스마트폰 실기기(터치 감도, 사파리/크롬 주소창 높이 변화, 노치/세이프에어리어, 실기기 60fps 발열)**는 아직 미검증 상태입니다.

| 뷰포트 | 검증 상태 | 레이아웃·오버플로우 실측 | 발견 및 조치 사항 |
|---|---|---|---|
| **PC `1280×800`** | 브라우저 검증 완료 | 가로 오버플로우 없음, PC 외곽 구름·별 배경 및 중앙 앱 프레임 정상 정렬 | 내 방·꾸미기 서랍(테마 세트+미리보기)·구경 모드·펫 카드 모달·모험 `푸른 초원` 전투 모두 정상. 구경 모드 안내 문구 방향(`우측 상단` → `좌측 상단`) 불일치를 발견해 즉시 수정 완료. |
| **모바일 `390×844`** | 브라우저 검증 완료 | `html`/`body`/`header`/`main`/`nav` 모두 `390px` 이내 (가로 오버플로우 `0px`), 버튼 겹침 없음 | `Theo`, `2,500`, `일반 간식`, `특제 영양식`, `내 방 꾸미기`, `구경` 모두 잘림 없이 정상 표시. |
| **모바일 `360×800`** | 브라우저 검증 완료 | `html`/`body`/`header`/`nav` 모두 `360px` 이내 (가로 오버플로우 `0px`), 버튼 겹침 없음 | 1차 점검에서 중앙 펫바 `코...` 및 `특제 ...` 미세 말줄임 발견 → `TopBar.tsx` 협소 폭 단계 배지 반응형 처리 및 `RoomTab.tsx` 간식 카드 패딩 최적화 적용 → 2차 재촬영(`step_65_shot_1_after_room_360_fixed.png`)에서 **`코기 200/600`**과 **`특제 영양식`** 온전 노출 확인! |
| **실제 스마트폰 실기기** | **미검증** | — | 실기기 배포 후 터치 드래그 조이스틱, 가구 드래그 배치, PWA 홈화면 실행, 저사양 기기 발열·FPS 점검 필요. |

---

## 7. 전투 성능 비교 (시범 맵 `푸른 초원`)

동일 조건(월드 `2000×2600`, 논리 뷰포트 `400×520`, `CAMERA_ZOOM = 0.68`, 장애물 26개, 1,000프레임 이동 경로)에서 변경 전(체커보드+단색 사각형)과 변경 후(`meadowThemeRenderer`)의 Canvas 2D 명령 제출 비용을 벤치마크(`scratch/bench-meadow-render.mjs`)로 측정했습니다.

| 지표 | 변경 전 (BEFORE) | 변경 후 (AFTER) | 해석 |
|---|---|---|---|
| **프레임당 `fillRect` 호출 수** | `77.6회` | **`2.0회`** | 256×256 오프스크린 잔디 패턴 캐싱으로 76회 체커 루프 제거 |
| **프레임당 Gradient 생성 수** | `0회` | **`0회`** *(열린 게이트 가시 시 1회)* | 매 프레임 그라데이션 재생성 부담 차단 |
| **프레임당 총 Draw Call (Mock 2D)** | `97.1회` | `243.4회` | 오솔길·소품·숲 캐노피·테마 장애물·부유 파티클 추가분 반영 |
| **비충돌 소품 뷰포트 컬링률** | 해당 없음 | **88.3% 컬링** (`90개` 중 평균 `10.5개`만 렌더) | 화면 밖 소품 CPU/Canvas 비용 0 |
| **외곽 숲 캐노피 뷰포트 컬링률** | 해당 없음 | **91.7% 컬링** (`290개` 중 평균 `24.0개`만 렌더) | 외곽 숲 밀도를 유지하면서 렌더 부하 최소화 |
| **JS CPU 명령 제출 시간 (1,000프레임 평균)** | `0.0044 ms/frame` | **`0.0360 ms/frame`** | 60fps 예산(`16.67ms`)의 **0.22%** 수준 |
| **피격 시 `ctx.filter` 사용 여부** | `brightness(1.8)` 매 피격 프레임 사용 | **제거 (경량 스쿼시 + 소프트 링 대체)** | 모바일 Safari/Chrome에서 `ctx.filter`로 인한 GPU 프레임 드랍 요인 제거 |
| **파티클 총량 안전 상한** | 무제한 | **전투 `140개` + 환경 `24개` (저성능 시 `12개` 자동 축소)** | 다수 몬스터 동시 처치 시 프레임 저하 방지 |

> **성능 검증 한계 명시**: 위 수치는 데스크톱 Node.js Mock Canvas 2D CPU 제출 시간 및 뷰포트 컬링 실측치이며, **실제 스마트폰 GPU 래스터화 성능(실제 60fps 유지율·배터리·발열)**은 실기기 테스트 전까지 **미검증**으로 구분합니다.

---

## 8. 남아 있는 문제 및 다음 개발 작업

### 현재 남아 있는 과제 / 미검증 항목
1. **나머지 4개 모험 테마 미적용 (의도적 보류)**: `장난감 성(toy_castle)`, `과자 숲(candy_forest)`, `화산 협곡(volcano_canyon)`, `우주 정거장(space_station)`은 이번 시범 맵(`푸른 초원`)의 디자인 방향을 사용자님께서 확인·승인하신 뒤 동일한 아키텍처로 확장하도록 보류했습니다.
2. **상점·학습·도감·트레이닝 화면의 세부 감성 고도화**: 글로벌 CSS 토큰(`#3D2314`, 폭신한 버튼/카드)은 전 탭에 자동 반영되었으나, 상점 선물상자 뽑기 개봉 연출, 학습 콤보/정답 축하 리본, 모험 로비 스테이지 월드맵 감성 카드는 후속 Phase에서 집중 고도화할 여지가 있습니다.
3. **실제 스마트폰 실기기 검증**: 360px/390px 브라우저 뷰포트 검증은 완료했으나, 실기기 터치 조작성·모바일 브라우저 주소창 레이아웃·실제 60fps 측정이 남아 있습니다.
4. **외부 고품질 일러스트 PNG 교체**: 4절 카탈로그의 5대 테마 전용 방 배경 및 모험 타일/장애물 PNG를 확보하면 `public/assets/` 경로에 그대로 교체 투입할 수 있습니다.

### 권장 다음 단계 로드맵
1. **[사용자 디자인 검수]**: `푸른 초원` 시범 맵과 리뉴얼된 `내 방` 스크린샷을 확인하고 톤·밀도·색감 피드백 확정
2. **[Phase B 확장]**: 승인된 시범 맵 구조(`src/engine/meadowThemeRenderer.ts` 패턴)로 나머지 4개 모험 테마(`toy_castle`, `candy_forest`, `volcano_canyon`, `space_station`) 순차 확장
3. **[Phase C — 상점·가챠 & 수집 재미 강화]**: 선물상자 개봉 연출, 신규 테마 가구 쇼케이스 강조, 펫/진열장 수집 연출 강화
4. **[Phase D — 학습·모험 로비 감성 리뉴얼]**: 학습 화면 정답·콤보 피드백 및 모험 로비 테마별 월드 카드 감성 강화
5. **[최종 배포 전 실기기 검수 & 커밋]**: 승인 후 Git 커밋·푸시 및 모바일 실기기(Android/iOS) 60fps·터치 최종 확인
