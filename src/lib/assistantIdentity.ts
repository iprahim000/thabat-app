export const ASSISTANT_NAME_AR = 'رفيق';
export const ASSISTANT_NAME_EN = 'Rafeeq';
export const ASSISTANT_TAGLINE_AR = 'اسألني عن القرآن أو عن التطبيق';
export const ASSISTANT_TAGLINE_EN = 'Ask me about the Quran or the app';

export function getAssistantName(lang: string = 'ar'): string {
  return lang === 'ar' ? ASSISTANT_NAME_AR : ASSISTANT_NAME_EN;
}

export function getAssistantTagline(lang: string = 'ar'): string {
  return lang === 'ar' ? ASSISTANT_TAGLINE_AR : ASSISTANT_TAGLINE_EN;
}
