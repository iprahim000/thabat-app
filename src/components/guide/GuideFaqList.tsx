import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { GuideFaq } from '../../data/guide/types';

interface GuideFaqListProps {
  faqs: GuideFaq[];
  isAr?: boolean;
}

export const GuideFaqList: React.FC<GuideFaqListProps> = ({ faqs, isAr = true }) => {
  const [expandedId, setExpandedId] = useState<string | null>(faqs[0]?.id || null);

  const toggleFaq = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-2.5">
      {faqs.map((faq) => {
        const isExpanded = expandedId === faq.id;
        const question = isAr ? faq.questionAr : faq.questionEn;
        const answer = isAr ? faq.answerAr : faq.answerEn;

        return (
          <div
            key={faq.id}
            className={`border rounded-2xl transition-all duration-200 overflow-hidden ${
              isExpanded
                ? 'bg-[var(--surface)] border-[var(--border-strong)] shadow-xs'
                : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleFaq(faq.id)}
              className="w-full min-h-[48px] px-4 py-3.5 flex items-center justify-between gap-3 text-start cursor-pointer focus:outline-hidden"
              aria-expanded={isExpanded}
            >
              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                <HelpCircle className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm font-bold text-[var(--text)] leading-snug">
                  {question}
                </span>
              </div>
              <div className="p-1 rounded-lg bg-[var(--surface-2)] text-[var(--text-muted)] shrink-0 transition-transform">
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {isExpanded && (
              <div className="px-4 pb-4 pt-1 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-subtle)] animate-in fade-in duration-150 ps-10">
                <p>{answer}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
