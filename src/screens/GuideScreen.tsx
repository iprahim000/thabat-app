import React, { useState, useMemo, useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  LifeBuoy,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  MessageCircle,
  Mail,
  HelpCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  GUIDE_NAME_AR,
  GUIDE_NAME_EN,
  GUIDE_TAGLINE_AR,
  GUIDE_TAGLINE_EN,
  getGuideName,
  getGuideTagline,
} from '../lib/guideIdentity';
import {
  getGuideCategories,
  getGuideTopics,
  getGuideFaqs,
  searchGuide,
  GuideCategory,
  GuideTopic,
} from '../data/guide';
import { GuideSearch } from '../components/guide/GuideSearch';
import { GuideCategoryCard } from '../components/guide/GuideCategoryCard';
import { GuideTopicDetail } from '../components/guide/GuideTopicDetail';
import { GuideFaqList } from '../components/guide/GuideFaqList';
import { DEVELOPER_WHATSAPP_NUMBER, getDeveloperWhatsAppUrl } from '../data/initialData';
import { DeveloperCard } from '../components/DeveloperCard';

export const GuideScreen: React.FC = () => {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  const categories = useMemo(() => getGuideCategories(), []);
  const allTopics = useMemo(() => getGuideTopics(), []);
  const allFaqs = useMemo(() => getGuideFaqs(), []);

  // WhatsApp support integration (imported from shared source in initialData)
  const whatsappNumber = DEVELOPER_WHATSAPP_NUMBER;
  const whatsappUrl = getDeveloperWhatsAppUrl(lang);
  const emailUrl = `mailto:enghima000@gmail.com?subject=${encodeURIComponent(
    isAr ? 'تطبيق ثبات - استفسار عن الدليل' : 'Thabat App - Guide Inquiry'
  )}`;

  // Filtered topics for active category
  const activeCategory = useMemo(() => {
    return categories.find((c) => c.id === activeCategoryId) || null;
  }, [categories, activeCategoryId]);

  const categoryTopics = useMemo(() => {
    if (!activeCategoryId) return [];
    return getGuideTopics(activeCategoryId);
  }, [activeCategoryId]);

  // Active topic object
  const activeTopic = useMemo(() => {
    if (!activeTopicId) return null;
    return allTopics.find((t) => t.id === activeTopicId) || null;
  }, [allTopics, activeTopicId]);

  // Search results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return searchGuide(searchQuery, lang);
  }, [searchQuery, lang]);

  // Native Android back button listener to pop internal levels first
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeListener: (() => void) | null = null;

    CapApp.addListener('backButton', () => {
      if (activeTopicId) {
        setActiveTopicId(null);
      } else if (activeCategoryId) {
        setActiveCategoryId(null);
      }
    }).then((handle) => {
      removeListener = () => handle.remove();
    }).catch(() => {});

    return () => {
      removeListener?.();
    };
  }, [activeTopicId, activeCategoryId]);

  // Scroll to top on navigation change
  const handleSelectCategory = (categoryId: string) => {
    setActiveCategoryId(categoryId);
    setActiveTopicId(null);
    setSearchQuery('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToCategories = () => {
    setActiveCategoryId(null);
    setActiveTopicId(null);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToTopics = () => {
    setActiveTopicId(null);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full space-y-6 pb-8" dir={isAr ? 'rtl' : 'ltr'}>
      {/* 
        ========================================================================
        1. Screen Header & Search Bar
        ========================================================================
      */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] shadow-xs">
            <LifeBuoy className="w-6 h-6 shrink-0" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] leading-tight">
              {getGuideName(lang)}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              {getGuideTagline(lang)}
            </p>
          </div>
        </div>

        {/* Instant Search Bar */}
        <GuideSearch
          value={searchQuery}
          onChange={(q) => {
            setSearchQuery(q);
            if (q.trim()) {
              setActiveTopicId(null);
            }
          }}
          isAr={isAr}
        />
      </div>

      {/* 
        ========================================================================
        2. View Mode 1: Search Results Active
        ========================================================================
      */}
      {searchResults ? (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs sm:text-sm font-bold text-[var(--text)]">
              {isAr ? `نتائج البحث عن: «${searchResults.query}»` : `Results for: "${searchResults.query}"`}
            </h2>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-[var(--accent-fg)] hover:underline cursor-pointer"
            >
              {isAr ? 'إلغاء البحث' : 'Clear filter'}
            </button>
          </div>

          {searchResults.topics.length === 0 && searchResults.faqs.length === 0 ? (
            /* Empty State */
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--warning-soft)] text-[var(--warning-soft-text)] flex items-center justify-center">
                <FileQuestion className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-[var(--text)]">
                {isAr ? `لم نجد نتائج لـ «${searchResults.query}»` : `No results found for "${searchResults.query}"`}
              </h3>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
                {isAr
                  ? 'جرب البحث بكلمات أخرى مثل: «المصحف»، «الختمة»، «حجم الخط»، «المسبحة»، أو استعرض الأقسام في الأسفل.'
                  : 'Try searching with general terms like "Quran", "Khatmah", "Font", or "Dhikr", or explore categories below.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <span>{isAr ? 'عرض جميع أقسام الدليل' : 'Browse All Guide Categories'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Matched Topics */}
              {searchResults.topics.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider px-1">
                    {isAr ? `الموضوعات المشروحة (${searchResults.topics.length})` : `Topics (${searchResults.topics.length})`}
                  </h3>
                  <div className="space-y-2">
                    {searchResults.topics.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveCategoryId(topic.categoryId);
                          setActiveTopicId(topic.id);
                        }}
                        className="w-full text-start p-3.5 sm:p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] transition-all flex items-center justify-between gap-3 shadow-xs cursor-pointer"
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <h4 className="font-bold text-xs sm:text-sm text-[var(--text)]">
                            {isAr ? topic.titleAr : topic.titleEn}
                          </h4>
                          <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                            {isAr ? topic.summaryAr : topic.summaryEn}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-[var(--accent-fg)] font-bold shrink-0">
                          <span>{isAr ? 'عرض' : 'View'}</span>
                          {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched FAQs */}
              {searchResults.faqs.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider px-1">
                    {isAr ? `الأسئلة الشائعة (${searchResults.faqs.length})` : `FAQs (${searchResults.faqs.length})`}
                  </h3>
                  <GuideFaqList faqs={searchResults.faqs} isAr={isAr} />
                </div>
              )}
            </div>
          )}
        </div>
      ) : activeTopic ? (
        /* 
          ========================================================================
          3. View Mode 2: Topic Detail View
          ========================================================================
        */
        <GuideTopicDetail
          topic={activeTopic}
          categoryTitle={activeCategory ? (isAr ? activeCategory.titleAr : activeCategory.titleEn) : undefined}
          onBack={handleBackToTopics}
          isAr={isAr}
        />
      ) : activeCategoryId ? (
        /* 
          ========================================================================
          4. View Mode 3: Category Topics List
          ========================================================================
        */
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
            <button
              type="button"
              onClick={handleBackToCategories}
              className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] text-xs sm:text-sm font-bold text-[var(--text)] transition-all cursor-pointer shadow-xs"
            >
              {isAr ? <ArrowRight className="w-4 h-4 text-[var(--accent-fg)]" /> : <ArrowLeft className="w-4 h-4 text-[var(--accent-fg)]" />}
              <span>{isAr ? 'جميع الأقسام' : 'All Categories'}</span>
            </button>

            {activeCategory && (
              <span className="text-xs font-bold text-[var(--text)]">
                {isAr ? activeCategory.titleAr : activeCategory.titleEn}
              </span>
            )}
          </div>

          {activeCategoryId === 'faq' ? (
            /* Direct FAQ list if FAQ category clicked */
            <div className="space-y-3">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-xs">
                <h2 className="font-bold text-sm text-[var(--text)]">
                  {isAr ? 'الأسئلة الشائعة وإجاباتها المباشرة' : 'Frequently Asked Questions'}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  {isAr
                    ? 'إجابات واضحة على أكثر الأسئلة تكراراً حول المصحف، الختمات، حفظ البيانات، والعمل دون إنترنت.'
                    : 'Clear answers to common questions about Quran reading, Khatmahs, and offline storage.'}
                </p>
              </div>
              <GuideFaqList faqs={allFaqs} isAr={isAr} />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-xs">
                <h2 className="font-bold text-sm text-[var(--text)]">
                  {activeCategory ? (isAr ? activeCategory.titleAr : activeCategory.titleEn) : ''}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  {activeCategory ? (isAr ? activeCategory.descriptionAr : activeCategory.descriptionEn) : ''}
                </p>
              </div>

              <div className="space-y-2">
                {categoryTopics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectTopic(topic.id)}
                    className="w-full text-start p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] transition-all flex items-center justify-between gap-3 shadow-xs cursor-pointer group"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <h3 className="font-bold text-xs sm:text-sm text-[var(--text)] group-hover:text-[var(--accent-fg)] transition-colors">
                        {isAr ? topic.titleAr : topic.titleEn}
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                        {isAr ? topic.summaryAr : topic.summaryEn}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[var(--accent-fg)] font-bold shrink-0">
                      <span>{isAr ? 'قراءة' : 'Read'}</span>
                      {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 
          ========================================================================
          5. View Mode 4: Main Overview (2-Column Category Grid + Top FAQs)
          ========================================================================
        */
        <div className="space-y-7 animate-in fade-in duration-200">
          {/* Quick Category Grid: 2 Columns on Mobile */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                {isAr ? 'أقسام الدليل الشامل:' : 'Guide Categories:'}
              </h2>
              <span className="text-[11px] text-[var(--text-muted)]">
                {categories.length} {isAr ? 'أقسام رئيسية' : 'sections'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {categories.map((cat) => {
                const count = cat.id === 'faq' ? allFaqs.length : getGuideTopics(cat.id).length;
                return (
                  <GuideCategoryCard
                    key={cat.id}
                    category={cat}
                    topicsCount={count}
                    onClick={() => handleSelectCategory(cat.id)}
                    isAr={isAr}
                  />
                );
              })}
            </div>
          </div>

          {/* Quick FAQ Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[var(--accent-fg)]" />
                <h2 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                  {isAr ? 'أهم الأسئلة الشائعة:' : 'Top Frequently Asked Questions:'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleSelectCategory('faq')}
                className="text-xs text-[var(--accent-fg)] hover:underline font-bold cursor-pointer"
              >
                {isAr ? 'عرض الكل' : 'View all'}
              </button>
            </div>

            <GuideFaqList faqs={allFaqs.slice(0, 5)} isAr={isAr} />
          </div>
        </div>
      )}

      {/* ====================================================================
          DEVELOPER CONTACT CARD (at the very bottom of Guide page)
          ==================================================================== */}
      <DeveloperCard className="mt-8" />
    </div>
  );
};

export default GuideScreen;
