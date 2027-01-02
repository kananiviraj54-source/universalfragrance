import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Palette,
  Search,
  X
} from 'lucide-react';
import { CATEGORY_LABELS, formatINR, getCategoryLabel } from '../utils/format';

export function ProductQuickSwitcher({
  products = [],
  currentProduct,
  theme
}) {
  const railRef = useRef(null);
  const activeChipRef = useRef(null);
  const searchInputRef = useRef(null);
  const hasMountedRef = useRef(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerCat, setPickerCat] = useState(currentProduct?.category || 'all');

  useEffect(() => {
    if (currentProduct?.category) {
      setPickerCat(currentProduct.category);
    }
    setPickerOpen(false);
    setSearchQuery('');
  }, [currentProduct?.slug, currentProduct?.category]);

  useEffect(() => {
    const el = activeChipRef.current;
    const container = railRef.current;
    if (!el || !container) return;

    const targetLeft = Math.max(
      0,
      el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2
    );

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      container.scrollTo({ left: targetLeft, behavior: 'auto' });
      return;
    }

    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;
    const chipLeft = el.offsetLeft;
    const chipRight = chipLeft + el.offsetWidth;
    const alreadyVisible = chipLeft >= viewLeft + 10 && chipRight <= viewRight - 10;

    if (!alreadyVisible) {
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, [currentProduct?.slug]);

  useEffect(() => {
    if (pickerOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [pickerOpen]);

  // Same-category list for clean in-category switching; if category has only 1 scent, include other scents in rail
  const sameCategoryProducts = useMemo(() => {
    if (!currentProduct) return products;
    return products.filter((p) => p.category === currentProduct.category);
  }, [products, currentProduct]);

  const railProducts = useMemo(() => {
    if (sameCategoryProducts.length > 1) return sameCategoryProducts;
    // Fallback if a category currently has only 1 item (e.g., Solid Perfume): keep current first, then others
    const others = products.filter((p) => p.id !== currentProduct?.id);
    return currentProduct ? [currentProduct, ...others] : products;
  }, [sameCategoryProducts, products, currentProduct]);

  const navPool = sameCategoryProducts.length > 1 ? sameCategoryProducts : products;
  const navIdx = navPool.findIndex((p) => p.slug === currentProduct?.slug);
  const prevProduct =
    navPool.length > 1 && navIdx >= 0
      ? navPool[(navIdx - 1 + navPool.length) % navPool.length]
      : null;
  const nextProduct =
    navPool.length > 1 && navIdx >= 0
      ? navPool[(navIdx + 1) % navPool.length]
      : null;

  const pickerResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = pickerCat === 'all' ? products : products.filter((p) => p.category === pickerCat);
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          String(p.short_notes || '').toLowerCase().includes(q) ||
          getCategoryLabel(p.category).toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, pickerCat, searchQuery]);

  const categoryLabel = getCategoryLabel(currentProduct?.category);

  const scrollRail = (dir) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(220, Math.round(el.clientWidth * 0.65)),
      behavior: 'smooth'
    });
  };

  return (
    <div className="mb-6 sm:mb-8 space-y-3">
      {/* Top Row: Category Back Link + Theme Pill + Same-Category Prev/Next + Search Drawer Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            to={currentProduct?.category ? `/?type=${currentProduct.category}#shop` : '/#shop'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold tracking-[0.12em] uppercase transition-opacity hover:opacity-80"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: theme.border,
              color: theme.ink
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {categoryLabel}</span>
          </Link>

          <span
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold border"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: theme.border,
              color: theme.muted
            }}
          >
            <Palette className="w-3 h-3" style={{ color: theme.accent }} />
            Aura:
            <span style={{ color: theme.accent }}>{theme.name}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Same-Category Prev / Counter / Next */}
          {navPool.length > 1 && (
            <div
              className="inline-flex items-center rounded-full border p-0.5 shadow-2xs"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: theme.border
              }}
            >
              {prevProduct && (
                <Link
                  to={`/product/${prevProduct.slug}`}
                  title={`Previous: ${prevProduct.name}`}
                  style={{ color: theme.ink }}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold hover:opacity-75 transition-opacity"
                >
                  <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline max-w-[115px] truncate">
                    {prevProduct.name}
                  </span>
                </Link>
              )}

              <span
                className="px-2 text-[10.5px] font-extrabold tabular-nums border-x"
                style={{
                  color: theme.muted,
                  borderColor: theme.borderSoft
                }}
              >
                {navIdx + 1}/{navPool.length}
              </span>

              {nextProduct && (
                <Link
                  to={`/product/${nextProduct.slug}`}
                  title={`Next: ${nextProduct.name}`}
                  style={{ color: theme.ink }}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold hover:opacity-75 transition-opacity"
                >
                  <span className="hidden sm:inline max-w-[115px] truncate">
                    {nextProduct.name}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              )}
            </div>
          )}

          {/* Quick Search / All Categories Switcher Button */}
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            aria-expanded={pickerOpen}
            style={{
              backgroundColor: pickerOpen ? theme.btnBg : theme.accent,
              color: '#FFFFFF'
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Switch Scent ({products.length})</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                pickerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable Searchable Product Grid Popover/Panel */}
      {pickerOpen && (
        <div
          className="rounded-3xl border p-4 sm:p-5 shadow-xl space-y-4 animate-uf-fade-soft"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.border
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: theme.muted }}
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search scent by name or note across ${products.length} blends...`}
                style={{
                  borderColor: theme.border,
                  color: theme.ink,
                  backgroundColor: '#FFFFFF'
                }}
                className="w-full pl-10 pr-4 py-2 rounded-full border text-xs sm:text-sm focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => {
                const active = pickerCat === catKey;
                const count =
                  catKey === 'all'
                    ? products.length
                    : products.filter((p) => p.category === catKey).length;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setPickerCat(catKey)}
                    style={{
                      backgroundColor: active ? theme.btnBg : '#FFFFFF',
                      borderColor: active ? theme.btnBg : theme.border,
                      color: active ? '#FFFFFF' : theme.ink
                    }}
                    className="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full border text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    {label} ({count})
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close scent switcher"
                className="p-1.5 rounded-full border cursor-pointer shrink-0 ml-1"
                style={{
                  borderColor: theme.border,
                  color: theme.muted,
                  backgroundColor: '#FFFFFF'
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {pickerResults.length === 0 ? (
            <p className="text-xs py-4 text-center" style={{ color: theme.muted }}>
              No scents matched &ldquo;{searchQuery}&rdquo;. Try another keyword or switch category.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
              {pickerResults.map((item) => {
                const isActive = item.slug === currentProduct?.slug;
                const minPrice = item.variants?.length
                  ? Math.min(...item.variants.map((v) => v.price))
                  : 0;
                return (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    onClick={() => setPickerOpen(false)}
                    style={{
                      backgroundColor: isActive ? theme.btnBg : '#FFFFFF',
                      borderColor: isActive ? theme.accent : theme.border,
                      color: isActive ? '#FFFFFF' : theme.ink
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-2xl border hover:shadow-sm transition-all min-w-0"
                  >
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-10 h-11 rounded-xl object-cover shrink-0 border"
                      style={{ borderColor: theme.borderSoft }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{item.name}</p>
                      <p
                        className="text-[10.5px] font-semibold truncate"
                        style={{
                          color: isActive ? theme.chipBg : theme.muted
                        }}
                      >
                        {minPrice ? formatINR(minPrice) : getCategoryLabel(item.category)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Always-Visible Horizontal Quick-Switch Thumbnail Strip (Above the Fold) */}
      {railProducts.length > 1 && (
        <div
          className="relative flex items-center gap-2 rounded-2xl border px-2.5 py-2 backdrop-blur-sm"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.border
          }}
        >
          <span
            className="hidden lg:inline-block shrink-0 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.18em]"
            style={{ color: theme.muted }}
          >
            {sameCategoryProducts.length > 1 ? `${categoryLabel}:` : 'Switch Scent:'}
          </span>

          {railProducts.length > 4 && (
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label="Scroll scents left"
              className="hidden sm:flex w-7 h-7 rounded-full border items-center justify-center shrink-0 cursor-pointer hover:opacity-80"
              style={{
                borderColor: theme.border,
                backgroundColor: '#FFFFFF',
                color: theme.ink
              }}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          )}

          <div
            ref={railRef}
            className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth"
            role="navigation"
            aria-label="Quick switch product"
          >
            {railProducts.map((item) => {
              const isActive = item.slug === currentProduct?.slug;
              const minPrice = item.variants?.length
                ? Math.min(...item.variants.map((v) => v.price))
                : 0;
              return (
                <Link
                  key={item.id}
                  ref={isActive ? activeChipRef : null}
                  to={`/product/${item.slug}`}
                  className="shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border transition-all"
                  style={{
                    backgroundColor: isActive ? theme.btnBg : '#FFFFFF',
                    borderColor: isActive ? theme.btnBg : theme.border,
                    color: isActive ? '#FFFFFF' : theme.ink,
                    boxShadow: isActive ? `0 4px 12px ${theme.glow}` : undefined
                  }}
                >
                  <img
                    src={item.image_url}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover shrink-0 border"
                    style={{
                      borderColor: isActive ? 'rgba(255,255,255,0.45)' : theme.borderSoft
                    }}
                  />
                  <span className="text-xs font-bold whitespace-nowrap">{item.name}</span>
                  {minPrice > 0 && (
                    <span
                      className="text-[10.5px] font-semibold tabular-nums whitespace-nowrap"
                      style={{ color: isActive ? theme.chipBg : theme.muted }}
                    >
                      {formatINR(minPrice)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {railProducts.length > 4 && (
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="Scroll scents right"
              className="hidden sm:flex w-7 h-7 rounded-full border items-center justify-center shrink-0 cursor-pointer hover:opacity-80"
              style={{
                borderColor: theme.border,
                backgroundColor: '#FFFFFF',
                color: theme.ink
              }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
