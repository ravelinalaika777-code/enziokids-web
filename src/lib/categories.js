// Smart keyword-based product categorization & short-name extractor

export const CATEGORY_COLOR_MAP = {
  amber: {
    pill: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-600 dark:bg-amber-400',
    ring: 'ring-amber-500/40'
  },
  blue: {
    pill: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    dot: 'bg-blue-600 dark:bg-blue-400',
    ring: 'ring-blue-500/40'
  },
  pink: {
    pill: 'bg-pink-100 text-pink-800 border-pink-300 dark:bg-pink-500/15 dark:text-pink-300 dark:border-pink-500/30',
    dot: 'bg-pink-600 dark:bg-pink-400',
    ring: 'ring-pink-500/40'
  },
  rose: {
    pill: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    dot: 'bg-rose-600 dark:bg-rose-400',
    ring: 'ring-rose-500/40'
  },
  indigo: {
    pill: 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    dot: 'bg-indigo-600 dark:bg-indigo-400',
    ring: 'ring-indigo-500/40'
  },
  emerald: {
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    ring: 'ring-emerald-500/40'
  },
  cyan: {
    pill: 'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
    dot: 'bg-cyan-600 dark:bg-cyan-400',
    ring: 'ring-cyan-500/40'
  },
  purple: {
    pill: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
    dot: 'bg-purple-600 dark:bg-purple-400',
    ring: 'ring-purple-500/40'
  },
  slate: {
    pill: 'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30',
    dot: 'bg-slate-600 dark:bg-slate-400',
    ring: 'ring-slate-500/40'
  }
};

export const DEFAULT_KEYWORD_CATEGORIES = [
  {
    id: 'cat_rompi_jas',
    name: 'Rompi, Jas & Formal',
    color: 'amber',
    keywords: ['rompi', 'jas', 'tuxedo', 'vest', 'blazer', 'dasi', 'suspender', 'formal', 'tudo', 'minho']
  },
  {
    id: 'cat_kemeja',
    name: 'Kemeja',
    color: 'blue',
    keywords: ['kemeja', 'shanghai', 'koko', 'denim', 'flanel', 'shirt', 'kiko', 'sean', 'hinoke', 'jerapah']
  },
  {
    id: 'cat_dress',
    name: 'Dress & Jumpsuit',
    color: 'pink',
    keywords: ['dress', 'gaun', 'polkadot', 'tutu', 'gamis', 'terusan', 'jumpsuit', 'talita']
  },
  {
    id: 'cat_spesial',
    name: 'Edisi Natal & 17 Agustus',
    color: 'rose',
    keywords: ['natal', 'christmas', 'noel', 'santa', 'agustus', 'merdeka']
  },
  {
    id: 'cat_kaos_atasan',
    name: 'Kaos, Jersey & Hoodie',
    color: 'emerald',
    keywords: ['kaos', 'dtf', 'jersey', 'fullprint', 'atasan', 'oversize', 'wangky', 'polo', 'sweater', 'jaket', 'hoodie', 'cardigan', 'piyama']
  },
  {
    id: 'cat_set_cewek',
    name: 'Setelan Perempuan',
    color: 'purple',
    keywords: ['perempuan', 'cewek', 'cewe', 'girl', 'cora', 'brownies', 'samoa', 'rok']
  },
  {
    id: 'cat_set_cowok',
    name: 'Setelan Laki-laki',
    color: 'indigo',
    keywords: ['laki', 'cowok', 'cowo', 'boy', 'dino', 'dinosaurus', 'songzi', 'hulk', 'luffy', 'karakter', 'cargo', 'sino', 'snowing', 'diorbear', 'lupin', 'orsou']
  },
  {
    id: 'cat_bawahan',
    name: 'Celana & Bawahan',
    color: 'cyan',
    keywords: ['celana', 'chino', 'jeans', 'jogger', 'legging']
  }
];

export const FALLBACK_CATEGORY = {
  id: 'cat_other',
  name: 'Lainnya',
  color: 'slate',
  keywords: []
};

export function categorizeProduct(productName, categories = DEFAULT_KEYWORD_CATEGORIES) {
  const lower = String(productName || '').toLowerCase();
  const list = Array.isArray(categories) && categories.length > 0 ? categories : DEFAULT_KEYWORD_CATEGORIES;
  for (const cat of list) {
    const kws = Array.isArray(cat.keywords) ? cat.keywords : [];
    for (const kw of kws) {
      const clean = String(kw || '').trim().toLowerCase();
      if (clean && lower.includes(clean)) {
        return { ...cat, matchedKeyword: clean };
      }
    }
  }
  return { ...FALLBACK_CATEGORY, matchedKeyword: null };
}

/**
 * Extracts a short, scannable model/product name from verbose marketplace SEO titles.
 */
export function extractShortProductName(fullName) {
  const raw = String(fullName || '').trim();
  if (!raw) return '-';
  if (raw.length <= 28) return raw;

  let cleaned = raw
    .replace(/\(\s*et\s*\d+\s*\)/gi, ' ')
    .replace(/\(\s*\d+\s*[-–]\s*\d+\s*(?:thn|tahun|bln|bulan)\s*\)/gi, ' ')
    .replace(/\b\d+\s*[-–]\s*\d+\s*(?:thn|tahun|bln|bulan)\b/gi, ' ')
    .replace(
      /\b(?:enzio\s*kids?|enziokids|enzokids|meijiaofficial|baju\s+anak\s+berkual\w*|baju\s+berkual\w*|berkual\w*|berkuaitas|fashion\s+korea|korean\s+style|terbaru|murah|import|premium|cod|termurah)\b/gi,
      ' '
    )
    .replace(
      /\b(?:baju\s+setelan\s+anak|baju\s+setelan|setelan\s+baju|setelan\s+kemeja|setelan\s+anak|baju\s+anak|anak\s+laki\s*[- ]?\s*laki|anak\s+perempuan|anak\s+cewek?|anak\s+cowok?|laki\s*[- ]?\s*laki|perempuan|cewek?|cowok?|anak)\b/gi,
      ' '
    )
    .replace(/[/|•]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || cleaned.length < 3) {
    return raw.slice(0, 34).trim() + (raw.length > 34 ? '…' : '');
  }
  if (cleaned.length > 38) {
    cleaned = cleaned.slice(0, 38).trim() + '…';
  }
  return cleaned;
}

export function getCategoryStyle(color) {
  return CATEGORY_COLOR_MAP[color] || CATEGORY_COLOR_MAP.slate;
}
