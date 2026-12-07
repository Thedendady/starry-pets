import type { QuizQuestion } from '../types/quiz';

export function recordingKey(text: string, pronunciation?: string) {
  const normalized = text.trim().replace(/\s+/g, ' ').toLowerCase();
  return pronunciation ? normalized + '|' + pronunciation : normalized;
}

export function quizSpeech(question: QuizQuestion | undefined, graded: boolean) {
  if (!question) return null;
  if (question.subject !== 'english') {
    return question.ttsText ? { text: question.ttsText, key: '', lang: question.ttsLang ?? 'ko-KR' } : null;
  }
  const audio = question.englishAudio;
  const text = graded ? audio?.after : audio?.before;
  if (!text) return null;
  const pronunciation = graded ? audio?.pronunciation : undefined;
  return {
    key: recordingKey(text, pronunciation),
    text: pronunciation === 'read-present-past' ? 'Today I read books. Yesterday I read a book.' : text,
    lang: 'en-US' as const,
  };
}
