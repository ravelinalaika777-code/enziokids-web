import React, { useState } from 'react';
import { Tag, Plus, Trash2, SlidersHorizontal, RotateCcw, Check, X } from 'lucide-react';
import {
  CATEGORY_COLOR_MAP,
  DEFAULT_KEYWORD_CATEGORIES,
  FALLBACK_CATEGORY,
  categorizeProduct,
  getCategoryStyle
} from '../lib/categories';

const COLOR_OPTIONS = Object.keys(CATEGORY_COLOR_MAP).filter((c) => c !== 'slate');

export function CategoryFilterBar({
  items,
  getName,
  categories,
  selectedCategoryId,
  onSelectCategory,
  onOpenManager,
  darkMode = true
}) {
  const counts = {};
  for (const item of items) {
    const cat = categorizeProduct(getName(item), categories);
    counts[cat.id] = (counts[cat.id] || 0) + 1;
  }

  const allCats = [...(categories || DEFAULT_KEYWORD_CATEGORIES), FALLBACK_CATEGORY].filter(
    (c) => (counts[c.id] || 0) > 0 || selectedCategoryId === c.id
  );

  return (
    <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => onSelectCategory('all')}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
          selectedCategoryId === 'all'
            ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
            : darkMode
            ? 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
        }`}
      >
        Semua Kategori
        <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[10px]">{items.length}</span>
      </button>

      {allCats.map((cat) => {
        const style = getCategoryStyle(cat.color);
        const active = selectedCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(active ? 'all' : cat.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
              active
                ? `${style.pill} ring-2 ${style.ring}`
                : darkMode
                ? 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${style.dot}`} />
            {cat.name}
            <span className="opacity-75">({counts[cat.id] || 0})</span>
          </button>
        );
      })}

      {onOpenManager && (
        <button
          type="button"
          onClick={onOpenManager}
          className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
            darkMode
              ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20'
              : 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Atur Kata Kunci Kategori
        </button>
      )}
    </div>
  );
}

export default function KeywordCategoryManager({
  categories,
  onChangeCategories,
  onClose,
  darkMode = true
}) {
  const [name, setName] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [color, setColor] = useState('emerald');
  const [editingId, setEditingId] = useState(null);
  const [editKeywords, setEditKeywords] = useState('');

  const list = Array.isArray(categories) && categories.length > 0 ? categories : DEFAULT_KEYWORD_CATEGORIES;

  const handleAdd = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const kws = keywordsText
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    if (!cleanName || kws.length === 0) return;

    const next = [
      ...list,
      {
        id: `cat_${Date.now()}`,
        name: cleanName,
        color,
        keywords: kws
      }
    ];
    onChangeCategories(next);
    setName('');
    setKeywordsText('');
  };

  const handleDelete = (id) => {
    onChangeCategories(list.filter((c) => c.id !== id));
  };

  const handleStartEdit = (cat) => {
    setEditingId(cat.id);
    setEditKeywords((cat.keywords || []).join(', '));
  };

  const handleSaveEdit = (id) => {
    const kws = editKeywords
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    onChangeCategories(list.map((c) => (c.id === id ? { ...c, keywords: kws } : c)));
    setEditingId(null);
  };

  return (
    <div
      className={`mb-5 rounded-2xl border p-4 shadow-sm ${
        darkMode ? 'border-indigo-500/30 bg-slate-900/90' : 'border-indigo-200 bg-indigo-50/40'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Tag className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold">Kategori Produk Otomatis (Berdasarkan Kata Kunci)</h3>
            <p className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Produk dengan nama panjang akan otomatis dikelompokkan berdasarkan kata kunci di bawah dan ikut tersimpan ke GitHub.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeCategories(DEFAULT_KEYWORD_CATEGORIES)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
              darkMode ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <RotateCcw className="h-3 w-3" /> Reset Default
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={`rounded-lg p-1.5 ${darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-white'}`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Add new category form */}
      <form onSubmit={handleAdd} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kategori (mis. Piyama)"
          className={`rounded-xl border px-3 py-2 text-xs outline-none sm:col-span-3 ${
            darkMode ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-300 bg-white text-slate-900'
          }`}
        />
        <input
          type="text"
          value={keywordsText}
          onChange={(e) => setKeywordsText(e.target.value)}
          placeholder="Kata kunci pisah koma (mis. piyama, tidur, baju malam)"
          className={`rounded-xl border px-3 py-2 text-xs outline-none sm:col-span-5 ${
            darkMode ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-300 bg-white text-slate-900'
          }`}
        />
        <select
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className={`rounded-xl border px-2.5 py-2 text-xs outline-none sm:col-span-2 ${
            darkMode ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-300 bg-white text-slate-900'
          }`}
        >
          {COLOR_OPTIONS.map((c) => (
            <option key={c} value={c}>
              Warna: {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500 sm:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah
        </button>
      </form>

      {/* Existing rules list */}
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {list.map((cat) => {
          const style = getCategoryStyle(cat.color);
          const isEditing = editingId === cat.id;
          return (
            <div
              key={cat.id}
              className={`flex flex-col gap-2 rounded-xl border p-3 ${
                darkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style.pill}`}>
                  <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                  {cat.name}
                </span>
                <div className="flex items-center gap-1">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => handleStartEdit(cat)}
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-400 hover:bg-blue-500/10"
                    >
                      Edit Kata Kunci
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(cat.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white"
                    >
                      <Check className="h-3 w-3" /> Simpan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    className="rounded-lg p-1 text-rose-400 hover:bg-rose-500/10"
                    title="Hapus kategori"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isEditing ? (
                <input
                  type="text"
                  value={editKeywords}
                  onChange={(e) => setEditKeywords(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${
                    darkMode ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-300 bg-slate-50 text-slate-900'
                  }`}
                />
              ) : (
                <div className="flex flex-wrap gap-1">
                  {(cat.keywords || []).map((kw) => (
                    <span
                      key={kw}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                        darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
