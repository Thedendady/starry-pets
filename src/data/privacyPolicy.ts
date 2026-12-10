/**
 * Starry Pets 개인정보처리방침 공통 메타데이터 및 섹션 본문
 * - 정적 페이지(public/privacy/index.html, public/privacy.html)와 앱 내 학부모 모달 내용 일치 유지
 */
export const PRIVACY_APP_NAME = 'Starry Pets - 별빛 펫 키우기';
export const PRIVACY_EFFECTIVE_DATE = '2026-12-10';
export const DEFAULT_SUPPORT_EMAIL = 'kwonis@kcindustrial.com';

export function getSupportEmail(): string {
  const envEmail = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim();
  return envEmail && envEmail.length > 0 ? envEmail : DEFAULT_SUPPORT_EMAIL;
}

export interface PrivacyPolicySection {
  title: string;
  body: string[];
}

export const PRIVACY_POLICY_SECTIONS: PrivacyPolicySection[] = [
  {
    title: '1. 수집하는 개인정보 항목 없음',
    body: [
      '본 앱은 별도의 회원가입이나 로그인을 요구하지 않으며, 이름·이메일·전화번호·위치정보·광고 식별자(ADID/IDFA)·기기 고유번호 등 어떠한 개인정보도 외부 서버로 수집하거나 전송하지 않습니다.',
      '카메라, 마이크, 사진첩, 연락처 등 기기 민감 권한도 요구하지 않습니다.',
    ],
  },
  {
    title: '2. 기기 내 로컬 저장(localStorage) 안내',
    body: [
      '자녀 프로필, 학습 진도, 펫 성장, 방 꾸미기, 장비·뱃지 기록은 오직 사용자 기기 내부(브라우저 로컬 저장소)에만 저장됩니다.',
      '백업이나 기기 이전이 필요한 경우 보호자가 학부모 설정의 ‘JSON 파일 내보내기 / 가져오기’ 기능으로만 직접 파일로 백업·복원할 수 있습니다.',
    ],
  },
  {
    title: '3. 제3자 SDK 및 맞춤형 광고 미사용',
    body: [
      'Starry Pets v1.0은 완전 무료·무광고·무인앱결제 버전으로, 광고 SDK(AdMob 등), 행동 추적 애널리틱스, 외부 소셜 로그인 SDK 및 외부 결제 SDK를 일절 포함하지 않습니다.',
    ],
  },
  {
    title: '4. 아동 개인정보 보호 (Google Play 가족 정책 준수)',
    body: [
      '만 13세 미만 아동을 포함한 가족 대상 앱 기준(Google Play Families Policy)을 준수합니다.',
      '일반 게임 화면(내 방·학습·모험·도전의 탑·상점·진열장·뱃지)에는 외부 링크가 없으며, 설정 변경 및 정책 안내는 구구단 또는 4자리 PIN 학부모 게이트로 보호됩니다.',
    ],
  },
  {
    title: '5. 보호자 권리 및 데이터 삭제 방법',
    body: [
      '앱 내 학부모 설정의 ‘전체 데이터 초기화’, 기기 설정의 앱 데이터 삭제, 또는 브라우저 사이트 데이터 초기화를 통해 언제든 모든 기기 내 데이터를 즉시 완전 삭제할 수 있습니다.',
    ],
  },
];
