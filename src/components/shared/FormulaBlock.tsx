import { useMemo } from 'react';
import katex from 'katex';

interface FormulaBlockProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function FormulaBlock({ latex, displayMode = true, className = '' }: FormulaBlockProps) {
  const html = useMemo(() => {
    if (!latex.trim()) return '';
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  if (!latex.trim()) return null;

  return (
    <div
      className={`overflow-x-auto max-w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
