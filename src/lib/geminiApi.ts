// Client-side Gemini API Helper
// Connects strictly to backend proxy endpoints (/api/assistant/chat and /api/ask-verse).
// No API keys or direct Google AI endpoints are ever accessed from the client.

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const DEFAULT_ASSISTANT_FALLBACK =
  'عذراً، لم أتمكن من الحصول على إجابة في الوقت الحالي. يرجى التأكد من اتصال الإنترنت وإعادة المحاولة.';

const DEFAULT_VERSE_FALLBACK =
  'لم أجد مصدراً موثوقاً لهذه المعلومة في الوقت الحالي. يرجى مراجعة كتب التفسير المعتمدة.';

/**
 * Internal helper to send JSON POST requests with a 30-second AbortController timeout.
 * Returns the fallback message if the request fails, times out, or encounters an error.
 */
async function postJson(
  endpoint: string,
  body: unknown,
  fallbackMessage: string
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      if (errData?.error) {
        console.warn(`API ${endpoint} error:`, errData.error);
      }
      return fallbackMessage;
    }

    const data = await res.json().catch(() => null);
    if (data && typeof data.reply === 'string' && data.reply.trim().length > 0) {
      return data.reply;
    }

    return fallbackMessage;
  } catch (err) {
    console.warn(`Request to ${endpoint} failed:`, err);
    return fallbackMessage;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function sendAssistantMessage(
  userText: string,
  history: ChatMessage[] = []
): Promise<string> {
  return postJson(
    '/api/assistant/chat',
    {
      message: userText,
      messages: history.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    },
    DEFAULT_ASSISTANT_FALLBACK
  );
}

export async function askVerseQuestion(params: {
  verseKey: string;
  surahName: string;
  ayahNumber: number;
  verseText: string;
  userQuestion: string;
  language?: 'ar' | 'en';
}): Promise<string> {
  return postJson(
    '/api/ask-verse',
    params,
    DEFAULT_VERSE_FALLBACK
  );
}
