import React from 'react';

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * Safely renders lightweight inline markdown (**bold**, *italic*, `code`) as React elements
 * without dangerouslySetInnerHTML.
 */
function renderInlineFormatting(text: string, keyPrefix: string): React.ReactNode[] {
  const inlineTokens = text.split(/(\*[^*\n]+\*|`[^`\n]+`)/g);
  return inlineTokens.map((token, idx) => {
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={`${keyPrefix}-em-${idx}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={`${keyPrefix}-code-${idx}`}
          className="font-mono-num rounded px-1.5 py-0.5 text-[0.9em] bg-[var(--bg-elevated)] text-[var(--accent-amber)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={`${keyPrefix}-txt-${idx}`}>{token}</React.Fragment>;
  });
}

export const RichText: React.FC<RichTextProps> = ({text, className}) => {
  const segments = text.split(/(\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*)/g);

  return (
    <span className={className}>
      {segments.map((segment, idx) => {
        if (segment.startsWith('***') && segment.endsWith('***') && segment.length > 6) {
          return (
            <strong key={`bi-${idx}`} className="font-semibold text-[var(--ink-primary)]">
              <em className="italic">{segment.slice(3, -3)}</em>
            </strong>
          );
        }
        if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
          return (
            <strong key={`b-${idx}`} className="font-semibold text-[var(--ink-primary)]">
              {renderInlineFormatting(segment.slice(2, -2), `b-${idx}`)}
            </strong>
          );
        }
        return (
          <React.Fragment key={`p-${idx}`}>
            {renderInlineFormatting(segment, `p-${idx}`)}
          </React.Fragment>
        );
      })}
    </span>
  );
};
