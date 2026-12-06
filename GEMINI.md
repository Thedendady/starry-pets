# 프로젝트 개발 규칙 (Starry Pets)

1. 언어 규칙
- 모든 설명, 작업 계획, 코드 주석, 커밋 메시지는 한국어로 작성한다.

2. 기획 및 아키텍처 기준
- 모든 기능, 수치, 화면 구조는 루트 폴더의 SPEC.md를 최우선 기준으로 구현한다.
- 기술 스택은 Vite + React + TypeScript + Tailwind CSS v4 + Zustand + Lucide Icons를 사용한다.
- React UI 상태(src/store/useGameStore.ts)와 60fps 전투 캔버스 루프(src/engine/AdventureEngine.ts)는 반드시 분리한다.
- 그래픽 이미지는 public/assets/ 폴더 구조를 유지해 추후 2D 카툰 PNG 이미지로 즉시 교체할 수 있게 작성한다.

3. 작업 및 검증 원칙
- 한 번에 전체 앱을 구현하지 않고 사용자가 요청한 단계만 완성한다.
- 작업 완료 전 반드시 타입 오류와 빌드 오류(npm run build)가 없는지 검증하고 보고한다.
