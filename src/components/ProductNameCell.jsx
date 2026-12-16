import React, { useState } from 'react';
import { Copy, Check, Tag } from 'lucide-react';
import { categorizeProduct, extractShortProductName, getCategoryStyle } from '../lib/categories';

/**
 * Displays a marketplace product cleanly so long SEO names are NEVER cut off into unreadable text:
 * - Clickable category badge (derived automatically from keyword rules)
 * - Scannable bold short model name
 * - Full title wrapped cleanly underneath (selectable/highlightable + 1-click copy)
 */
export default function ProductNameCell({
  name,
  vari,
  categories,
  onCategoryClick,
  compact = false,
  darkMode = true
}) {
  const [copied, setCopied] = useState(false);
  const cat = categorizeProduct(name, categories);
  const style = getCategoryStyle(cat.color);
  const shortName = extractShortProductName(name);

  const handleCopy = (e) => {
    e.stopPropagation();
    try {
      navigator.clipboard?.writeText(String(name || ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch (_) {}
  };

  const handleCatClick = (e) => {
    if (!onCategoryClick) return;
    e.stopPropagation();
    onCategoryClick(cat.id);
  };

  return (
    <div className="group/prod min-w-[200px] max-w-[360px] select-text">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCatClick}
          title={
            cat.matchedKeyword
              ? `Kategori: ${cat.name} (kata kunci: "${cat.matchedKeyword}")${onCategoryClick ? ' — klik untuk filter' : ''}`
              : `Kategori: ${cat.name}${onCategoryClick ? ' — klik untuk filter' : ''}`
          }
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${style.pill} ${
            onCategoryClick ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
          {cat.name}
        </button>

        <span
          className={`text-xs font-extrabold leading-snug ${
            darkMode ? 'text-slate-100 group-hover/prod:text-blue-300' : 'text-slate-900 group-hover/prod:text-blue-600'
          }`}
        >
          {shortName}
        </span>

        {!compact && (
          <button
            type="button"
            onClick={handleCopy}
            title="Salin nama lengkap produk"
            className={`ml-auto inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] opacity-0 transition group-hover/prod:opacity-100 ${
              darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Disalin' : ''}
          </button>
        )}
      </div>

      {!compact && shortName !== name && (
        <div
          title={name}
          className={`mt-1 line-clamp-2 whitespace-normal break-words text-[11px] leading-relaxed ${
            darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {name}
        </div>
      )}

      {vari && (
        <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-slate-500/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
          <Tag className="h-2.5 w-2.5" /> {vari}
        </div>
      )}
    </div>
  );
}
