import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  RotateCcw,
  Loader2,
  Copy,
  Check,
  Bot,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChatMessage, sendAssistantMessage } from '../lib/assistantApi';
import {
  ASSISTANT_NAME_AR,
  ASSISTANT_NAME_EN,
  getAssistantName,
  getAssistantTagline,
} from '../lib/assistantIdentity';
import { formatAssistantMessage } from '../lib/messageFormatter';

interface SuggestionItem {
  ar: string;
  en: string;
}

const APP_SUGGESTIONS: SuggestionItem[] = [
  {
    ar: 'كيف أبدأ ختمة جماعية مع عائلتي؟',
    en: 'How to start a group Khatmah with family?',
  },
  {
    ar: 'إزاي أضيف ورد جديد؟',
    en: 'How do I add a new habit or wird?',
  },
  {
    ar: 'إزاي أغير حجم الخط في المصحف؟',
    en: 'How do I change font size in Quran reader?',
  },
  {
    ar: 'التطبيق بيشتغل من غير إنترنت؟',
    en: 'Does the app work offline?',
  },
  {
    ar: 'إزاي أشوف أطول سلسلة ليا؟',
    en: 'How to view my longest streak?',
  },
  {
    ar: 'فسر لي سورة الإخلاص',
    en: 'Explain Surah Al-Ikhlas',
  },
];

function getInitialMessages(isAr: boolean): ChatMessage[] {
  const assistantName = isAr ? ASSISTANT_NAME_AR : ASSISTANT_NAME_EN;
  return [
    {
      id: 'welcome-1',
      role: 'assistant',
      content: isAr
        ? `السلام عليكم ورحمة الله وبركاته 🌿\n\nأهلاً بك! أنا «${assistantName}»؛ رفيقك القرآني والإسلامي ومرشدك في تطبيق ثبات.\n\nيسعدني مساعدتك في:\n- تفسير وتدبر آيات القرآن الكريم وأحكام التجويد 📖\n- كيفية استخدام مزايا تطبيق ثبات (المصحف، الختمات، المسبحة، ومتابعة العادات) 🌿\n- البحث عن موضوعات القرآن والأدعية النبوية 🔍\n\n*ملاحظة: بالنسبة للفتاوى الفقهية الخاصة، يُرجى الرجوع لأهل العلم المعتبرين.*`
        : `Assalamu Alaikum wa Rahmatullah 🌿\n\nWelcome! I am «${assistantName}», your Quranic companion and guide for the Thabat app.\n\nI am glad to help you with:\n- Quranic reflection, Tafsir, and Tajweed rules 📖\n- How to use Thabat features (Mushaf, Khatmah, Tasbeeh, habit tracking) 🌿\n- Finding authentic Prophetic Duas and Athkar 🤲\n\n*Note: For detailed legal or jurisprudential fatwas, please consult qualified scholars.*`,
      timestamp: Date.now(),
    },
  ];
}

export const AssistantScreen: React.FC = () => {
  const { lang, isRTL, t } = useApp();
  const isAr = lang === 'ar';
  const assistantName = getAssistantName(lang);
  const assistantTagline = getAssistantTagline(lang);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('thabat_assistant_chat');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // ignore
      }
    }
    return getInitialMessages(isAr);
  });

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Persist messages
  useEffect(() => {
    try {
      localStorage.setItem('thabat_assistant_chat', JSON.stringify(messages));
    } catch (e) {
      // ignore
    }
  }, [messages]);

  // Auto-grow textarea between 1 and 4 lines
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    const nextHeight = Math.min(Math.max(textarea.scrollHeight, 44), 120);
    textarea.style.height = `${nextHeight}px`;
  }, [input]);

  const handleSend = async (textToSend?: string) => {
    const messageText = (textToSend || input).trim();
    if (!messageText || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const reply = await sendAssistantMessage(messageText, [...messages, userMessage]);
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: isOffline
          ? isAr
            ? `أنت الآن في وضع عدم الاتصال بالإنترنت. نود طمأنتك بأن كافة وظائف المصحف الشريف والأذكار والعادات اليومية والختمة الجماعية تعمل بكفاءة دون إنترنت. سيستأنف ${assistantName} الرد على استفساراتك فور عودة الاتصال 🌿`
            : `You are currently in Offline Mode. The Holy Quran, Adhkar, daily habits, and Group Khatmah are available offline. ${assistantName} will resume answering your questions once your connection is restored.`
          : isAr
          ? 'عذراً، حدث خطأ أثناء معالجة السؤال. يرجى المحاولة مرة أخرى.'
          : 'Sorry, an error occurred while processing your question. Please try again.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleResetChat = () => {
    const confirmText =
      t('assistantClearConfirm') ||
      (isAr ? 'هل تريد مسح المحادثة وبدء حوار جديد؟' : 'Do you want to reset the conversation?');
    if (window.confirm(confirmText)) {
      setMessages(getInitialMessages(isAr));
      localStorage.removeItem('thabat_assistant_chat');
    }
  };

  const handleCopy = (id: string, text: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isInitialState = messages.length <= 1;

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="flex flex-col w-full max-w-full h-[calc(100dvh-var(--app-header-h,4rem)-var(--app-tabbar-h,4.5rem)-env(safe-area-inset-bottom,0px))] min-h-0 overflow-hidden bg-[var(--color-surface-bg)] text-[var(--color-surface-text-primary)]"
    >
      {/* 
        Slim Identity Row (about 56px / h-14):
        40px avatar, name "رفيق", tagline, and 44x44 icon-only "new chat" button
      */}
      <header className="h-14 min-h-[56px] px-3 flex items-center justify-between gap-3 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-card)] shrink-0 z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[var(--color-brand-primary)] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Bot className="w-5 h-5 text-[var(--color-brand-accent)]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold font-tajawal text-[var(--color-surface-text-primary)] leading-tight truncate">
              {assistantName}
            </h2>
            <p className="text-xs text-[var(--color-surface-text-muted)] font-medium leading-tight line-clamp-1 truncate">
              {assistantTagline}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetChat}
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[var(--color-surface-text-muted)] hover:text-[var(--color-surface-text-primary)] hover:bg-[var(--color-surface-bg)] transition-colors cursor-pointer shrink-0 active:scale-95"
          title={t('assistantNewChat') || (isAr ? 'محادثة جديدة' : 'New chat')}
          aria-label={t('assistantNewChat') || (isAr ? 'محادثة جديدة' : 'New chat')}
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
        </button>
      </header>

      {/* 
        Single Vertical Scroll Area:
        The message list spans full screen width minus px-3 (12px per side).
        Themed thin scrollbar via .assistant-chat-scroll (no native white scrollbar).
      */}
      <div className="flex-1 overflow-y-auto min-h-0 assistant-chat-scroll px-3 py-3 space-y-3.5 w-full">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start w-full ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {/* Message Bubble: Assistant max-w-[94%], User max-w-[86%], no avatar column on mobile */}
              <div
                className={`p-3.5 sm:p-4 text-[15px] leading-7 break-words transition-all shadow-2xs relative ${
                  isUser
                    ? 'max-w-[86%] bg-[var(--color-brand-primary)] text-white rounded-2xl rounded-te-xs'
                    : 'max-w-[94%] bg-[var(--color-surface-card)] text-[var(--color-surface-text-primary)] border border-[var(--color-surface-border)] rounded-2xl rounded-ts-xs'
                }`}
              >
                {/* Formatted Content with safe parser */}
                <div className="font-tajawal text-start">
                  {isUser ? (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  ) : (
                    formatAssistantMessage(msg.content)
                  )}
                </div>

                {/* Compact Footer: timestamp and 44px hit-area copy button */}
                <div
                  className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[11px] ${
                    isUser
                      ? 'border-white/20 text-white/80'
                      : 'border-[var(--color-surface-border)] text-[var(--color-surface-text-muted)]'
                  }`}
                >
                  <span className="font-mono text-[10px]">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>

                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="min-w-[44px] min-h-[44px] -my-2 -me-2 px-2.5 py-1.5 hover:text-[var(--color-brand-primary)] rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 font-tajawal active:scale-95"
                      title={t('assistantCopy') || (isAr ? 'نسخ الإجابة' : 'Copy response')}
                      aria-label={
                        t('assistantCopy') ||
                        (isAr ? `نسخ إجابة ${assistantName}` : `Copy ${assistantName} response`)
                      }
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                            {t('assistantCopied') || (isAr ? 'تم النسخ' : 'Copied')}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span className="text-[10px]">
                            {t('assistantCopy') || (isAr ? 'نسخ' : 'Copy')}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isLoading && (
          <div className="flex items-start justify-start w-full">
            <div className="max-w-[94%] bg-[var(--color-surface-card)] border border-[var(--color-surface-border)] rounded-2xl rounded-ts-xs px-4 py-3 shadow-2xs flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-[var(--color-brand-primary)] animate-spin" />
              <span className="text-xs text-[var(--color-surface-text-primary)] font-medium font-tajawal">
                {t('assistantThinking') ||
                  (isAr
                    ? `جاري تدبر السؤال وصياغة الإجابة...`
                    : `Thinking and composing response...`)}
              </span>
            </div>
          </div>
        )}

        {/* 
          Empty-state suggestion cards:
          2-column cards (1 column below 340px), disappears after the first message!
        */}
        {isInitialState && (
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-center gap-1.5 py-0.5 text-[11px] text-[var(--color-surface-text-muted)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--color-brand-accent)]" />
              <span className="font-tajawal font-medium">
                {t('assistantPoweredBy') || (isAr ? 'يعمل بالذكاء الاصطناعي' : 'Powered by AI')}
              </span>
            </div>

            <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2 sm:gap-2.5 w-full pt-1">
              {APP_SUGGESTIONS.map((s, idx) => {
                const label = isAr ? s.ar : s.en;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSend(label)}
                    className="min-h-[44px] p-2.5 sm:p-3 rounded-xl text-start bg-[var(--color-surface-card)] hover:bg-[var(--color-surface-bg)] text-[var(--color-surface-text-primary)] border border-[var(--color-surface-border)] hover:border-[var(--color-brand-primary)] transition-all cursor-pointer font-tajawal text-xs sm:text-[13px] leading-snug active:scale-[0.98] shadow-2xs disabled:opacity-50"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 
        Composer Area:
        Last flex child of the root (not fixed), auto-growing textarea (1 to 4 lines),
        44px send button, ONE-line disclaimer (text-[11px]).
      */}
      <footer className="p-2.5 sm:p-3 bg-[var(--color-surface-card)] border-t border-[var(--color-surface-border)] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              t('assistantInputPlaceholder') ||
              (isAr
                ? `اسأل ${assistantName} عن القرآن أو عن التطبيق...`
                : `Ask ${assistantName} about the Quran or the app...`)
            }
            aria-label={
              t('assistantInputPlaceholder') ||
              (isAr
                ? `اسأل ${assistantName} عن القرآن أو عن التطبيق`
                : `Ask ${assistantName} about the Quran or the app`)
            }
            disabled={isLoading}
            className="flex-1 min-h-[44px] max-h-[120px] px-3.5 py-2.5 rounded-2xl bg-[var(--color-surface-bg)] text-[var(--color-surface-text-primary)] border border-[var(--color-surface-border)] placeholder-[var(--color-surface-text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--color-brand-primary)] font-tajawal text-sm sm:text-base resize-none transition-all"
          />

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label={isAr ? 'إرسال الرسالة' : 'Send message'}
            title={isAr ? 'إرسال' : 'Send'}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary-hover)] text-white font-bold transition-all shadow-sm active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer flex items-center justify-center shrink-0 mb-0.5"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className={`w-5 h-5 ${isRTL ? '-scale-x-100' : ''}`} />
            )}
          </button>
        </form>

        <p className="text-[11px] text-center text-[var(--color-surface-text-muted)] mt-1 font-tajawal truncate leading-tight">
          {isAr
            ? `${assistantName} مرشدك المساعد للقرآن والتطبيق. للفتاوى الفقهية الخاصة يُرجى استشارة أهل العلم.`
            : `${assistantName} is your Quran & app companion. For legal fatwas, please consult qualified scholars.`}
        </p>
      </footer>
    </div>
  );
};
