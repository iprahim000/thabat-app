import React from 'react';

/**
 * Formats inline text safely without dangerouslySetInnerHTML.
 * - Extracts paired **bold** tokens into <span className="font-semibold">...</span>
 * - Strips any unmatched ** and stray *
 * - Renders strings as React child text nodes, escaping any HTML like <b>
 */
export function formatInlineText(text: string, keyPrefix: string = 'inline'): React.ReactNode[] {
  if (!text) return [];

  // Check if ** count is odd; if so, remove the trailing unmatched **
  const doubleStarCount = (text.match(/\*\*/g) || []).length;
  let cleanText = text;
  if (doubleStarCount % 2 !== 0) {
    const lastIdx = cleanText.lastIndexOf('**');
    if (lastIdx !== -1) {
      cleanText = cleanText.slice(0, lastIdx) + cleanText.slice(lastIdx + 2);
    }
  }

  const boldRegex = /\*\*([^*]+)\*\*/g;
  const elements: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = boldRegex.exec(cleanText)) !== null) {
    if (match.index > lastIndex) {
      const rawChunk = cleanText.slice(lastIndex, match.index).replace(/\*/g, '');
      if (rawChunk) {
        elements.push(rawChunk);
      }
    }
    const boldContent = match[1].replace(/\*/g, '');
    elements.push(
      <span key={`${keyPrefix}-b-${match.index}`} className="font-semibold">
        {boldContent}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < cleanText.length) {
    const trailingChunk = cleanText.slice(lastIndex).replace(/\*/g, '');
    if (trailingChunk) {
      elements.push(trailingChunk);
    }
  }

  return elements.length > 0 ? elements : [cleanText.replace(/\*/g, '')];
}

/**
 * Safe, dependency-free message formatter for assistant chat responses.
 * Supports paragraphs, bold text, bullet lists, numbered lists (including Arabic-Indic digits),
 * and renders list items with dedicated marker columns for perfect text alignment.
 */
export function formatAssistantMessage(content: string): React.ReactNode {
  if (!content) return null;

  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let currentList: { type: 'numbered' | 'bullet'; items: { marker: string; text: string }[] } | null = null;
  let currentParagraphLines: string[] = [];

  const flushParagraph = () => {
    if (currentParagraphLines.length > 0) {
      const pText = currentParagraphLines.join('\n');
      blocks.push(
        <p key={`p-${blocks.length}`} className="leading-7 whitespace-pre-line break-words">
          {formatInlineText(pText, `p-${blocks.length}`)}
        </p>
      );
      currentParagraphLines = [];
    }
  };

  const flushList = () => {
    if (currentList) {
      const list = currentList;
      blocks.push(
        <div key={`list-${blocks.length}`} className="space-y-1.5 my-1.5">
          {list.items.map((item, idx) => (
            <div key={`item-${idx}`} className="flex items-start gap-2 leading-7">
              <span className="shrink-0 w-6 text-start font-mono font-medium text-[var(--color-surface-text-muted)] select-none">
                {item.marker}
              </span>
              <span className="flex-1 min-w-0 break-words">
                {formatInlineText(item.text, `li-${blocks.length}-${idx}`)}
              </span>
            </div>
          ))}
        </div>
      );
      currentList = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Blank line indicates block separation
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    // Bullet list: - item, * item, • item
    const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/);
    if (bulletMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'bullet') {
        flushList();
        currentList = { type: 'bullet', items: [] };
      }
      currentList.items.push({ marker: '•', text: bulletMatch[1] });
      continue;
    }

    // Numbered list: 1. item, 1) item, ١. item, ١) item
    const numberedMatch = line.match(/^\s*([0-9]+|[٠-٩]+)[\.\)]\s+(.*)$/);
    if (numberedMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'numbered') {
        flushList();
        currentList = { type: 'numbered', items: [] };
      }
      currentList.items.push({ marker: `${numberedMatch[1]}.`, text: numberedMatch[2] });
      continue;
    }

    // Regular line in paragraph
    flushList();
    currentParagraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return <div className="space-y-2">{blocks}</div>;
}
