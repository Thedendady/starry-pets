# Starry Pets Phase 4-A — Google Play 가족 정책 준수 및 v1.0 무수집·무료 출시 기반 보고서

- **작성 기준일**: 2026-12-10
- **대상 프로젝트**: `Starry Pets - 별빛 펫 키우기` (`c:\Users\jb201\OneDrive\바탕 화면\starry-pets`)
- **적용 범위**: Phase 4-A (정적 개인정보처리방침 `/privacy` 및 인앱 열람, `VITE_STORE_ZERO_DATA` 무수집 스토어 빌드 분리, 외부 링크·제3자 SDK 전수 감사, v1.0 완전 무료·무광고·무인앱결제 확정)
- **보존 기준**: V6 방 꾸미기 71종, V7 별빛 도전의 탑 100층·보스 20종 WebP·3슬롯 세트 이펙트·뱃지 211종, WebP 에셋 156종, 영어 MP3 388개, 학습 1,800문항, 저장 키 `starry-pets-storage-v4` 및 `persist v13` 호환성 100% 보존

---

## 1. 핵심 결과 요약

| 점검 항목 | 구현 / 검증 결과 | 상태 |
|---|---|---|
| 정적 개인정보처리방침 (`/privacy`, `/privacy/`, `/privacy.html`) | 무스크립트(Zero-JS) 반응형 정적 HTML 구축, HTTP 200 서빙, 6개 필수 항목 및 `kwonis@kcindustrial.com` 반영 (`VITE_SUPPORT_EMAIL` 오버라이드 지원) | **완료 (PASS)** |
| PWA 서비스 워커 · Vercel 라우팅 보호 | Workbox `navigateFallbackDenylist: [/^\/privacy(?:\/.*|\.html)?$/]` 및 `vercel.json` 명시 리라이트 적용, SW 활성 후에도 `/privacy` 하이재킹 없음 실측 확인 | **완료 (PASS)** |
| 앱 내 개인정보처리방침 열람 | 학부모 게이트 통과 후 `ParentModal` 내 `[개인정보처리방침 보기]` 버튼 → 외부 브라우저 이탈 없는 인앱 모달 전문 표시 | **완료 (PASS)** |
| 무수집 스토어 빌드 분리 (`VITE_STORE_ZERO_DATA`) | `.env.store` + `npm.cmd run build:store` 추가, 스토어 빌드 시 `isSupabaseConfigured = false` 강제·`createClient()` 및 모든 외부 동기화 네트워크 차단 | **완료 (PASS)** |
| 학부모 설정 백업 UI 분기 | 무수집 모드에서 클라우드 UI 숨김 + `'기기 내 안전 저장 모드 (외부 서버 전송 없음 · Google Play 가족 정책 준수)'` 배지 및 JSON 내보내기/가져오기만 노출 (일반 가족 웹앱 빌드에서는 기존 Supabase 기능 유지) | **완료 (PASS)** |
| 외부 링크 및 제3자 SDK 감사 | `src/` 및 4개 메인 탭 실렌더링 DOM 외부 링크 **0건**, 광고/애널리틱스/결제/소셜 SDK **0개**, 스토어 빌드 실행 중 외부 서버 요청 **0건** | **완료 (PASS)** |
| v1.0 완전 무료·무광고·무인앱결제 확정 | `ShopTab.tsx` 유료 패키지/보너스 별 구매 유도 문구 제거 → `'무료 세트'`·`'v1.0 무료 제공 안내'` 및 보호자 게이트 통과 후 v1.0 완전 무료 안내 모달 적용 | **완료 (PASS)** |
| 빌드 및 자동화 테스트 | `npm.cmd run build` PASS, `npm.cmd run build:store` PASS, `test-v7-tower-and-sets.mjs` **16/16 PASS**, `test-english-audio.mjs` **388/388 PASS** | **완료 (PASS)** |

---

## 2. 변경 및 신규 생성 파일 목록

### 신규 생성 파일 (5개)
1. `public/privacy/index.html` — `/privacy` 및 `/privacy/` 경로용 정적 개인정보처리방침 페이지 (9,323B, Zero-JS 반응형 HTML)
2. `public/privacy.html` — `/privacy.html` 직접 요청 호환 정적 개인정보처리방침 페이지 (9,323B)
3. `src/data/privacyPolicy.ts` — 앱 내 모달과 정적 페이지 공통 메타데이터(`PRIVACY_APP_NAME`, `PRIVACY_EFFECTIVE_DATE`, `PRIVACY_POLICY_SECTIONS`, `getSupportEmail()`)
4. `.env.store` — 스토어 무수집 전용 환경 변수 (`VITE_STORE_ZERO_DATA=true`)
5. `vercel.json` — Vercel 프로덕션 배포 시 `/privacy` 및 `/privacy/`가 SPA로 가로채이지 않고 정적 HTML을 반환하도록 리라이트 규칙 정의

### 수정된 파일 (7개)
1. `vite.config.ts`
   - `defineConfig(({ mode }) => ...)` 구조로 전환하고 `VITE_SUPPORT_EMAIL` 환경 변수를 읽어 `dist/privacy/index.html`·`dist/privacy.html`의 문의처 이메일을 빌드 시 자동 치환하는 `privacyEmailPlugin` 추가
   - `VitePWA` Workbox `globIgnores`에 `privacy/**`, `privacy.html` 추가
   - `navigateFallbackDenylist: [/^\/privacy(?:\/.*|\.html)?$/]` 추가로 PWA 서비스 워커 활성화 이후에도 `/privacy` 경로가 메인 SPA(`index.html`)로 가로채이지 않도록 차단
2. `package.json`
   - `"build:store": "vite build --mode store"` 스크립트 추가 (기존 `"build"` 스크립트 및 패키지 의존성 변경 없음)
3. `src/vite-env.d.ts`
   - `VITE_STORE_ZERO_DATA`, `VITE_SUPPORT_EMAIL` 타입 정의 추가
4. `src/lib/supabase.ts`
   - `isStoreZeroDataMode = import.meta.env.VITE_STORE_ZERO_DATA === 'true'` 도입
   - `isSupabaseConfigured = !isStoreZeroDataMode && Boolean(rawUrl && rawAnonKey)`로 강제 차단하여, 로컬 `.env`에 Supabase 키가 존재하더라도 스토어 빌드에서는 `createClient()` 호출 및 모든 원격 Auth/DB 요청을 원천 차단
5. `src/lib/cloudSync.ts`
   - `isStoreZeroDataMode || !isSupabaseConfigured`일 때 `initAutoBackup()`, `syncNowToCloud()`, `hydrateFromCloud()`, `triggerManualBackupSync()`, `resolveBackupConflict()`, `restorePreviousBackupPoint()` 전체를 조기 반환하여 온라인/오프라인 리스너 등록 및 외부 네트워크 호출을 0건으로 유지
6. `src/components/parent/ParentModal.tsx`
   - `!isSupabaseConfigured`일 때 상태 배지를 `'기기 내 안전 저장'`으로 표시하고, 클라우드 백업 시각·동기화 재시도 버튼·충돌 해결 UI·직전 클라우드 복원 지점 버튼을 숨긴 뒤 `'기기 내 안전 저장 모드 (외부 서버 전송 없음 · Google Play 가족 정책 준수)'` 안내 카드와 기존 `JSON 내보내기 / 가져오기`만 표시
   - 학부모 게이트 통과 영역에 `[개인정보처리방침 보기]` 버튼 및 인앱 전문 열람 모달(`z-[10000]`) 추가 (외부 `<a href>` 링크 없음)
7. `src/components/shop/ShopTab.tsx`
   - 기존 `'테마 패키지'` 탭을 `'무료 세트'`로 전환하고, 유료 구매 및 `'보너스 +400★'` 결제 유도 문구를 제거
   - 카드 배지·버튼을 `'v1.0 무료 제공'` / `'v1.0 무료 제공 안내 (보호자 확인)'`으로 정리
   - 학부모 게이트 통과 후 모달에 v1.0 확정 문구 적용:
     > "Starry Pets v1.0은 광고와 유료 결제가 없는 완전 무료 버전이에요! 이 테마의 모든 아이템(배경·침대·러그·소품)은 방 꾸미기 탭에서 학습으로 모은 별(★)로 100% 무료로 모을 수 있어요."

---

## 3. 외부 링크 · 제3자 SDK · 네트워크 무전송 감사 결과

### 3-1. 정적 코드 및 패키지 감사
- **`src/` 외부 링크 검색** (`<a `, `window.open`, `location.href`, `http://`, `https://`):
  - 외부 이동 링크 **0건** (유일한 일치 항목은 `src/index.css` 내부 데이터 URI SVG의 XML 네임스페이스 `xmlns='http://www.w3.org/2000/svg'`)
- **`package.json` 의존성 감사 (`dependencies`)**:
  - `@supabase/supabase-js` (스토어 빌드에서는 런타임 호출 0건), `lucide-react`, `react`, `react-dom`, `zustand`만 존재
  - 광고 SDK(AdMob 등), 애널리틱스(GA/Firebase 등), 소셜 로그인 SDK, 인앱결제 SDK **0개**

### 3-2. 스토어 빌드(`build:store`) 실구동 네트워크 감사
- 로컬 프리뷰 서버(`http://127.0.0.1:4190`)에서 앱 최초 진입 → 스타터 펫 선택 → 4개 탭(`내 방`, `학습`, `모험`, `상점`) 순회 → 학부모 설정 → 개인정보처리방침 모달 → 상점 v1.0 무료 안내 모달 → `/privacy` 재방문까지 전체 세션 네트워크 추적 결과:
  - 접촉 호스트: `["127.0.0.1:4190"]` 단독
  - `supabase.co` 및 기타 외부 서버 요청: **0건**
  - DOM 내 외부 링크(`a[href^="http"]`, `a[target="_blank"]`, `<a>`): **0건**
  - 콘솔 에러: **0건**, HTTP 400 이상 응답: **0건**

---

## 4. 빌드 및 자동화 테스트 검증 결과

| 검증 명령 | 결과 | 상세 내용 |
|---|---|---|
| `npm.cmd run build` | **PASS** | `tsc -b && vite build` 오류 0건, 청크 경고 0건, PWA precache 21 entries (`1,434.33 KiB`) |
| `npm.cmd run build:store` | **PASS** | `vite build --mode store` 오류 0건, 청크 경고 0건, `dist/privacy/index.html` (9,323B) 및 `dist/privacy.html` (9,323B) 정상 생성, `dist/sw.js` 내 `denylist:[/^\/privacy(?:\/.*|\.html)?$/]` 포함 확인 |
| `node scripts/test-v7-tower-and-sets.mjs` | **PASS** | **16/16 PASS** (8개 세트·2/3세트 이펙트, 100층·보스 20종, 뱃지 211종, `starry-pets-storage-v4` & `persist v13`, 자녀 프로필 분리 및 JSON 백업·복원 보존) |
| `node scripts/test-english-audio.mjs` | **PASS** | **388/388 (100%) PASS** (600문항 영어 정책 및 388개 MP3 프레임 무결성 유지) |

---

## 5. 브라우저 실화면 검증 및 실기기 미검증 구분

### 5-1. 데스크톱 브라우저(PC·모바일 뷰포트) 실측 완료 항목
- 검증 환경: `npm.cmd run build:store` 산출물 로컬 프리뷰 (`http://127.0.0.1:4190`), 격리된 브라우저 세션
- **PC (1280×800)** & **모바일 뷰포트 (390×844)** 검증 항목:
  1. `/privacy` 및 `/privacy/` 직접 접속 시 HTTP 200 정적 개인정보처리방침 렌더링 확인
  2. PWA 서비스 워커 활성화(`SW: 최신 캐시 활성`) 이후에도 `/privacy` 및 `/privacy/` 재접속 시 SPA로 가로채이지 않고 정적 페이지 유지 확인
  3. 4개 메인 탭(`내 방`, `학습`, `모험`, `상점`) 외부 링크 0건 및 외부 서버 네트워크 요청 0건 확인
  4. `ParentModal` 구구단 게이트 통과 후 `'기기 내 안전 저장 모드 (외부 서버 전송 없음 · Google Play 가족 정책 준수)'` 노출, 클라우드 동기화 UI 미노출, `[개인정보처리방침 보기]` 인앱 모달 정상 표시 확인
  5. `ShopTab` `'무료 세트'` 탭에서 유료 결제 버튼 0건, 보호자 게이트 통과 후 v1.0 완전 무료 안내 문구 정확 일치 확인

### 5-2. 실기기(Android 스마트폰·TWA) 미검증 항목
- 본 검증은 데스크톱 브라우저의 PC(1280×800) 및 모바일 뷰포트(390×844) 환경에서 수행되었습니다.
- 실제 Android 실기기(Chrome PWA / TWA `.aab` 패키징 후 설치 환경)에서의 최종 동작 확인, Vercel 배포 도메인의 실제 `/privacy` 외부 크롤러 접근(Google Play Console 등록 시점) 확인은 배포 후 실기기 단계에서 추가 검증이 필요합니다.

---

## 6. Google Play 스토어 출시 다음 단계 안내

1. **음원 라이선스 교체 (Phase 4-B 권장)**: 현재 `public/audio/en/` 음원 중 비공식 `msedge-tts` 산출물을 상용 라이선스가 명확한 공식 TTS(예: Azure AI Speech S0)로 교체하고 AI 생성 음성 고지 여부 최종 검토
2. **스토어 배포 URL 반영**: 스토어용 배포 환경에서 `npm.cmd run build:store` 산출물을 호스팅하고, Google Play Console 개인정보처리방침 URL에 `https://<배포도메인>/privacy` 등록
3. **TWA 패키징**: `public/.well-known/assetlinks.json` 서명 지문 등록 및 Bubblewrap `.aab` 생성 → 비공개 테스트 진행
