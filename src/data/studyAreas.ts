import type { StudySubject } from '../types/game';

/** 학습 세부 영역 메타 정보 (부모 주간 리포트 취약 영역 집계 및 집중 연습 연동용) */
export interface StudyAreaMeta {
  key: string;
  subject: StudySubject;
  label: string;
}

export const STUDY_AREA_META: Record<string, StudyAreaMeta> = {
  // 영어
  eng_phonics_def: { key: 'eng_phonics_def', subject: 'english', label: '영어 · 영영 풀이' },
  eng_phonics_blank: { key: 'eng_phonics_blank', subject: 'english', label: '영어 · 예문 빈칸' },
  eng_phonics_meaning: { key: 'eng_phonics_meaning', subject: 'english', label: '영어 · 뜻 맞추기' },
  eng_phonics_spelling: { key: 'eng_phonics_spelling', subject: 'english', label: '영어 · 스펠링' },
  eng_standard: { key: 'eng_standard', subject: 'english', label: '영어 · 기초 회화·단어' },

  // 수학
  math_calc: { key: 'math_calc', subject: 'math', label: '수학 · 연산' },
  math_clock: { key: 'math_clock', subject: 'math', label: '수학 · 시계 읽기' },
  math_shape: { key: 'math_shape', subject: 'math', label: '수학 · 도형' },
  math_fraction: { key: 'math_fraction', subject: 'math', label: '수학 · 분수·소수' },
  math_word: { key: 'math_word', subject: 'math', label: '수학 · 문장제' },

  // 한글
  kor_jamo: { key: 'kor_jamo', subject: 'korean', label: '한글 · 자모 조립' },
  kor_listen: { key: 'kor_listen', subject: 'korean', label: '한글 · 듣기 낱말' },
  kor_vocab: { key: 'kor_vocab', subject: 'korean', label: '한글 · 반대말·어휘' },
  kor_sentence: { key: 'kor_sentence', subject: 'korean', label: '한글 · 조사·문장' },
};

export function getStudyAreaLabel(areaKey: string): string {
  return STUDY_AREA_META[areaKey]?.label ?? areaKey;
}

export function inferAreaKeyFromQuestion(
  questionId: string,
  subject: StudySubject,
  explicitAreaKey?: string,
): string {
  if (explicitAreaKey && STUDY_AREA_META[explicitAreaKey]) return explicitAreaKey;
  if (questionId.startsWith('eng_ph_def_')) return 'eng_phonics_def';
  if (questionId.startsWith('eng_ph_blk_')) return 'eng_phonics_blank';
  if (questionId.startsWith('eng_ph_mng_')) return 'eng_phonics_meaning';
  if (questionId.startsWith('eng_ph_spl_')) return 'eng_phonics_spelling';
  if (questionId.startsWith('math_clock_')) return 'math_clock';
  if (questionId.startsWith('math_shape_')) return 'math_shape';
  if (questionId.startsWith('math_frac_') || questionId.startsWith('math_dec_')) return 'math_fraction';
  if (questionId.startsWith('math_word_')) return 'math_word';
  if (questionId.startsWith('math_')) return 'math_calc';
  if (questionId.startsWith('kor_jamo_')) return 'kor_jamo';
  if (questionId.startsWith('kor_listen_')) return 'kor_listen';
  if (questionId.startsWith('kor_vocab_')) return 'kor_vocab';
  if (questionId.startsWith('kor_sent_')) return 'kor_sentence';
  if (subject === 'english') return 'eng_standard';
  if (subject === 'math') return 'math_calc';
  return 'kor_vocab';
}
