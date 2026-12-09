# Starry Pets V7 업데이트 구현 및 검증 보고서

- **작성 기준일**: 2026-12-09
- **대상 범위**: V7 Phase 2(3슬롯 세트 시각 이펙트·데이터 정리) + Phase 3(별빛 도전의 탑 100층 · 보스 20종 · 12종 패턴 모듈 · 전용 뱃지 79종 · `persist v12 → v13`)
- **제외 및 보존 준수**: 신규 보스 이미지 파일(`art/tower-bosses/`, `public/assets/bosses/*.webp`) 미생성, `npm install`·`git commit`·`git push`·외부 배포 미실행, 기존 V6 방 꾸미기 71종·Phase 1 WebP 136종·펫 7종·학습 1,800문항·영어 MP3 388개·기존 뱃지 132종·일반 모험 4방·프로필 분리·JSON/Supabase 백업 100% 보존.

---

## 1. 변경 및 신규 파일 목록

### 신규 생성 파일 (5개)
| 파일 경로 | 역할 |
|---|---|
| `src/data/gearSetVisuals.ts` | 8개 활성 장비 세트별 대표 색상·글로우·오라 스타일·파티클 타입·투사체 틴트·2세트 보너스 단일 정의 |
| `src/data/towerBosses.ts` | 별빛 도전의 탑 보스 20종(`B01`~`B20`, 5~100층) 메타·12종 패턴 매핑·0-404 폴백 이미지 헬퍼(`getTowerBossImageUrl`) |
| `src/data/tower.ts` | 1~100층 HP/ATK 선형 보간 앵커·X1~X4 웨이브 리듬·4막 공정성(예고/딜타임)·체크포인트·강화 카드 5회 고정 규칙 |
| `src/components/adventure/TowerLobby.tsx` | 별빛 도전의 탑 로비(무료 3회·체크포인트 선택·4막 안내·보스 20종 도감·A안 확률표) |
| `scripts/test-v7-tower-and-sets.mjs` | V7 전 항목(세트·탑 100층·보스 20종 폴백·뱃지 211종·`v12→v13` 마이그레이션·프로필 격리·A안 꼼수 차단) 자동화 검증 스크립트 |

### 수정된 파일 (13개)
| 파일 경로 | 주요 변경 내용 |
|---|---|
| `src/data/gears.ts` | 빈 세트 `cloud_dream` 제거(8개 활성 세트 유지), `resolveEquippedSetStatus`(0/2/3세트 통합 판정), `getTowerEquipmentRarityRates`·`rollTowerRewardGear`(A안 보정표) 추가 |
| `src/engine/types.ts` | `giantBullet` 희귀/레어 설명 문구를 실제 수식(`+37.5%` / `+55%`)으로 일치화, `BattleMode`, 세트 HUD·타워 HUD/결과 메타 타입 확장 |
| `src/engine/AdventureEngine.ts` | 2세트 스탯+회전 링 오라, 3세트 발뒤꿈치 잔상(상한 18개)·투사체 글로우·적중 버스트·5타/패시브 파동 링, 도전의 탑 1~100층·X1~X4·동시 7마리 상한·보스 20종·12종 패턴(`P01`~`P12`)·`exitAndSaveTower()` 구현 |
| `src/data/badges.ts` | `'tower'` 카테고리 및 전용 뱃지 79종(`2,330★`) 추가 → 총 211종(`9,730★`) |
| `src/types/game.ts` | `TowerRunSummary` 및 탑 상태 필드 9종 추가 |
| `src/lib/cloudSync.ts` | `hasMeaningfulProgress`에 `towerHighestFloor`·`towerTotalRuns` 조건 반영 |
| `src/store/useGameStore.ts` | `persist` `version: 12 → 13`(저장 키 `starry-pets-storage-v4` 유지), 6개 동기화 지점 전체 반영, `getTowerRemainingAttempts`·`startTowerRun`·`completeTowerRun` 구현 |
| `src/components/adventure/BattleCanvas.tsx` | HUD 2/3세트 배지, 도전의 탑 층수·남은 카드·`저장 퇴장` / `기록 저장 후 나가기`, 도전의 탑 전용 정산 모달 구현 |
| `src/components/adventure/AdventureTab.tsx` | 상단 `[일반 모험]` / `[별빛 도전의 탑]` 모드 전환, 장비 탭 2/3세트 시각 이펙트 미리보기 안내 카드 추가 |
| `src/components/room/RoomStage.tsx` | 3세트 풀장착 시 내 방 대표 펫 주변 경량 CSS 별빛 오라·파티클 표시(`prefers-reduced-motion` 준수) |
| `src/components/room/BadgeCollectionModal.tsx` | `'도전의 탑'` 필터 탭 및 신규 79종 뱃지 실시간 진행률 연동 |
| `src/components/room/ShowcaseModal.tsx` | `'도전의 탑'` 필터 탭 및 신규 79종 뱃지 진행률 연동 |
| `src/index.css` | `.animate-set-aura-sparkle` 경량 키프레임 추가 및 `prefers-reduced-motion` 비활성화 규칙 반영 |

---

## 2. PART A (Phase 2) — 3슬롯 세트 시각 이펙트 및 데이터 정리

### 데이터 불일치 정리
- `GEAR_SETS`에서 장비 템플릿이 0종이던 `cloud_dream`을 제거하여 실제 3부위 템플릿이 존재하는 **8개 활성 세트**만 노출되도록 정리했습니다. (기존 세이브 호환성 유지)
- `src/engine/types.ts`의 `giantBullet` 시너지 카드 설명을 실제 `applySynergy` 수식(`1 + 0.25 * mult`)과 정확히 일치하는 **희귀 +37.5% / 레어 +55%** 로 교정했습니다.
- 기존 3슬롯(`hat`, `cape`, `charm`), 5등급, 실패 없는 `+1~+20` 확정 강화, 3세트 12종 영구 각인 패시브(`SET_PASSIVE_POOL` / `lockedSetPassiveId`)를 그대로 보존했습니다.

### 8개 활성 세트 테마 및 2/3세트 연출
| 세트 ID | 세트명 | 2세트 보너스 | 2세트 시각 연출 | 3세트 추가 시각 연출 |
|---|---|---|---|---|
| `star_knight` | 별빛 기사 세트 | 공격력 +8% | 황금 별빛 회전 링 | 별가루 발걸음 잔상(≤18) + 황금 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `flame_hero` | 불꽃 용사 세트 | 공격력 +8% | 불꽃 회전 링 | 불씨 발걸음 잔상(≤18) + 화염 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `cosmos_explorer` | 우주 탐험 세트 | 스킬 충전 +12% | 은하 궤도 회전 링 | 성운 발걸음 잔상(≤18) + 보라 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `aegis_guard` | 초원 수호 세트 | 최대 체력 +10% | 방패 잎사귀 링 | 나뭇잎 잔상(≤18) + 초록 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `thunder_dash` | 번개 질주 세트 | 이동속도 +6% | 번개 스파크 링 | 번개 잔상(≤18) + 전격 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `venom_hunter` | 맹독 사냥꾼 세트 | 치명타 확률 +5% | 맹독 링 | 독방울 잔상(≤18) + 연두 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `frost_ice` | 서리 얼음 세트 | 최대 체력 +10% | 얼음 결정 링 | 눈꽃 잔상(≤18) + 빙결 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |
| `mecha_cyber` | 메카 사이버 세트 | 공격속도 +8% | 육각 사이버 링 | 네온 픽셀 잔상(≤18) + 시안 탄환 글로우 + 5타/패시브 파동 + 내 방 오라 |

---

## 3. PART B (Phase 3) — 별빛 도전의 탑 (100층 · 보스 20종 · 뱃지 79종)

### 핵심 규칙 구현 현황
- **입장 규칙**: 하루 3회 무료(KST `00:00` 초기화, 입장료 `0★`, 시간제한 없음). 알(`egg`) 상태 펫은 입장이 차단되며, 학부모 일일 모험 제한(`dailyAdventureLimit`)을 준수하되 일반 모험의 하루 첫 무료 횟수(`adventuresPlayed`)를 침범하지 않습니다.
- **경제 원칙**: 일반 모험과 도전의 탑 모두 웨이브·보스 직접 클리어 별 보상은 **`0★` 고정**이며, 별은 학습과 뱃지 최초 달성 시에만 지급됩니다.
- **체크포인트**: 5의 배수 보스 층 돌파 시 다음 일반 층 해금 (`0층 → [1]`, `17층 → [1, 6, 11, 16]`, `100층 → 96층까지 20개`).
- **강화 카드 총 5회 고정**:
  - `1층` 시작: `1·3·5·10·15층` 클리어 시 각 1회 (총 5회).
  - 체크포인트(`6층+`) 시작: 입장 즉시 준비 카드 3회 연속 선택 + 돌파하는 1번째·2번째 보스 각 1회 (총 5회).
  - 5회 완료 후 카드 선택창 미노출.
- **A안 장비 정산 및 꼼수 차단**: 도전 종료(패배 / `기록 저장 후 나가기` / 100층 완주) 시 이번 판에서 돌파한 최고 보스 층 기준으로 **최종 장비 1개**만 정산(5등급 상위 보정표 적용). 체크포인트에서 시작해 이번 판 보스를 1체도 돌파하지 못하면 장비 **0개** 지급.
- **1~100층 웨이브 & 12종 패턴 엔진**:
  - `X1(탐색전) → X2(혼성전) → X3(물량전) → X4(정예 전초전: 정예 1~2마리, HP 2.5~3.0배, 1점 패턴)` 리듬, 동시 일반 몹 **7마리 상한**, 1~100층 선형 보간 앵커 적용.
  - 12종 패턴 모듈(`P01` 직선 돌진 ~ `P12` 3초 보호막·반격 파동) + 4막 공정성(예고 `1.1s → 0.7s`, B20 2P `0.65s` / 확정 딜타임 `2.4s → 1.6s`) 구현.
- **전용 뱃지 79종 (`2,330★`)**:
  - 층수 10종(`540★`) + 보스 최초 격파 20종(`350★`) + 보스 도감 4종(`210★`) + 누적 도전 5종(`150★`) + 누적 처치 5종(`170★`) + 펫별 층수 21종(`560★`) + 펫별 보스 14종(`350★`).
  - 전체 뱃지 **211종** (기존 132종 `7,400★` + 신규 79종 `2,330★` = **`9,730★`**), 프로필별 최초 1회 지급.
- **`persist v12 → v13` 마이그레이션**: 저장 키 `starry-pets-storage-v4` 유지, 기존 `stageProgress[1..10]`·`seenUnlockedBadgeIds`·`.png → .webp` 자동 보정 및 자녀 프로필(`Theo`/`Eden`) 완전 분리 검증 완료.

---

## 4. 빌드 · 자동화 테스트 · 브라우저 검증 결과

| 검증 항목 | 실행 명령 / 환경 | 결과 | 비고 |
|---|---|---|---|
| 프로덕션 빌드 | `npm.cmd run build` (`tsc -b && vite build`) | **PASS** | TypeScript·Vite 오류 0건, 청크 경고 0건, PWA precache 22 entries (1375.96 KiB) |
| 영어 음원 무결성 | `node scripts/test-english-audio.mjs` | **PASS** | 600문항 정책 및 고유 MP3 388/388 (100%, 5.11 MB) 정상 |
| V7 통합 자동화 테스트 | `node scripts/test-v7-tower-and-sets.mjs` | **PASS (16/16)** | 8개 활성 세트, `giantBullet` 문구, 보스 20종 폴백 실파일, 체크포인트·5회 카드·A안 꼼수 차단, 211종 뱃지, `v12→v13` 마이그레이션, 프로필 격리·JSON 복원 통과 |
| 기존 1~3단계 회귀 | `node .../scratch/test-all-stages.mjs` | **PASS** | `ALL_STAGES_1_2_3_TESTS_PASSED` (기존 기능 회귀 0건) |
| PC 브라우저 검증 | 로컬 프리뷰 `http://127.0.0.1:4183` (`1280×800`) | **PASS** | 내 방 3세트 오라, 뱃지 `0/211`·`도전의 탑` 탭, 장비 3세트 VFX 미리보기, 탑 로비(`17/100층`, `3/3회`, `1/6/11/16층`, 보스 도감 20종) 확인, **콘솔 오류 0건 · HTTP 404 0건** |
| 모바일 뷰포트 검증 | 로컬 프리뷰 `http://127.0.0.1:4183` (`390×844`) | **PASS** | 6층 체크포인트 준비 카드 3회 연속 선택 → 6F 전투 HUD(`별빛 기사 세트 3세트`, `탐색전 · 남은 강화 카드 2회`) → `저장 퇴장` 정산 모달(`직접 클리어 별 0★`, 보스 미돌파 장비 0개, 뱃지 8종 `+110★`) 확인, **콘솔 오류 0건 · HTTP 404 0건** |
| 모바일 실기기 검증 | 실제 Android/iOS 단말 | **미검증** | 데스크톱 브라우저의 모바일 화면 크기(`390×844`)로만 검증했으며, 실제 스마트폰 터치·GPU 발열·PWA 설치 상태는 실기기 테스트 필요 |

---

## 5. 추후 신규 보스 WebP 20종 이미지 교체 절차

현재 `src/data/towerBosses.ts`의 20종 보스는 모두 `customAssetReady: false`로 설정되어 있어, 네트워크로 `/assets/bosses/`를 요청하지 않고 기존 `public/assets/monsters/*.webp` 폴백 이미지 + 보스별 고유 색조 오라·왕관으로 404 없이 렌더링됩니다.

추후 신규 보스 WebP 이미지를 준비하면 아래 3단계만으로 즉시 적용됩니다:

1. **이미지 배치**: `512×512` 이하 투명 배경 WebP 파일을 `public/assets/bosses/` 폴더에 `src/data/towerBosses.ts`의 `customAssetPath`와 동일한 파일명(`boss_b01_acorn_squirrel.webp` ~ `boss_b20_galaxy_dragon.webp`)으로 저장합니다.
2. **플래그 전환**: `src/data/towerBosses.ts`에서 등록이 완료된 보스 항목의 `customAssetReady` 값을 `false` → `true`로 변경합니다. (`getTowerBossImageUrl()`이 자동으로 `customAssetPath`를 반환합니다.)
3. **검증**: `npm.cmd run build` 및 `node scripts/test-v7-tower-and-sets.mjs` 실행 후, 탑 로비의 `보스 도감`과 보스 층 전투에서 404 없이 신규 일러스트가 출력되는지 확인합니다.
