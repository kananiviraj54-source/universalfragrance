import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpDown,
  Droplets,
  GitCompare,
  LayoutGrid,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Truck,
  X
} from 'lucide-react';
import { HeroCarousel } from '../components/HeroCarousel';
import { CategoryShowcaseGrid } from '../components/CategoryShowcaseGrid';
import { HorizontalScrollRail } from '../components/HorizontalScrollRail';
import { ProductCard } from '../components/ProductCard';
import { BoxBuilder } from '../components/BoxBuilder';
import { InstagramReelsStrip } from '../components/InstagramReelsStrip';
import { useStore } from '../context/StoreContext';
import { CATEGORY_LABELS, OCCASION_OPTIONS, parseOccasions } from '../utils/format';

const HIGHLIGHT_FILTERS = [
  { key: 'all', label: 'All Highlights' },
  { key: 'bestseller', label: 'Bestsellers' },
  { key: 'new_arrival', label: 'New Arrivals' },
  { key: 'signature', label: 'Signature' },
  { key: 'pure_oil', label: 'Pure Oil' }
];

export function HomePage() {
  const { products, settings, loading, compareIds, clearCompare } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('type') || 'all';
  const [activeCategory, setActiveCategory] = useState(
    CATEGORY_LABELS[initialCat] ? initialCat : 'all'
  );
  const [showFullCatalog, setShowFullCatalog] = useState(() =>
    Boolean(initialCat && initialCat !== 'all' && CATEGORY_LABELS[initialCat])
  );
  const [highlightTab, setHighlightTab] = useState('all');
  const [activeOccasion, setActiveOccasion] = useState('all');
  const [activeSize, setActiveSize] = useState('all');
  const [onlyNewArrivals, setOnlyNewArrivals] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount =
    (activeOccasion !== 'all' ? 1 : 0) +
    (activeSize !== 'all' ? 1 : 0) +
    (onlyNewArrivals ? 1 : 0);

  useEffect(() => {
    const t = searchParams.get('type');
    if (t && CATEGORY_LABELS[t]) {
      setActiveCategory(t);
      setShowFullCatalog(true);
    }
  }, [searchParams]);

  useEffect(() => {
    const handler = (e) => {
      if (e.detail && CATEGORY_LABELS[e.detail]) {
        setActiveCategory(e.detail);
        setShowFullCatalog(true);
      }
    };
    window.addEventListener('uf:select-category', handler);
    return () => window.removeEventListener('uf:select-category', handler);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length, perfume: 0, attar: 0, solid_perfume: 0, car_freshener: 0 };
    for (const p of products) {
      if (counts[p.category] !== undefined) counts[p.category] += 1;
    }
    return counts;
  }, [products]);

  const isCatalogExpanded =
    showFullCatalog ||
    activeCategory !== 'all' ||
    activeOccasion !== 'all' ||
    onlyNewArrivals ||
    Boolean(searchQuery.trim());

  // Minimal Home Curated Highlights: max 6 items (2 rows on desktop 3-col, 3 rows on mobile 2-col)
  const curatedHighlights = useMemo(() => {
    let list = [...products];
    if (highlightTab === 'bestseller') {
      list = list.filter((p) => String(p.badge || '').toLowerCase().includes('bestseller'));
    } else if (highlightTab === 'new_arrival') {
      list = list.filter((p) => String(p.badge || '').toLowerCase().includes('new'));
    } else if (highlightTab === 'signature') {
      list = list.filter((p) => String(p.badge || '').toLowerCase().includes('signature'));
    } else if (highlightTab === 'pure_oil') {
      list = list.filter((p) => String(p.badge || '').toLowerCase().includes('pure'));
    } else {
      const scored = list.filter((p) => {
        const b = String(p.badge || '').toLowerCase();
        return p.featured || b.includes('bestseller') || b.includes('new') || b.includes('signature');
      });
      if (scored.length >= 8) {
        const picks = [];
        const seen = new Set();
        for (const cat of ['perfume', 'attar', 'solid_perfume', 'car_freshener']) {
          const match = scored.find((p) => p.category === cat && !seen.has(p.id));
          if (match) {
            picks.push(match);
            seen.add(match.id);
          }
        }
        for (const p of scored) {
          if (picks.length >= 8) break;
          if (!seen.has(p.id)) {
            picks.push(p);
            seen.add(p.id);
          }
        }
        return picks.slice(0, 8);
      }
    }
    return list.slice(0, 8);
  }, [products, highlightTab]);

  const availableSizes = useMemo(() => {
    const scope =
      activeCategory === 'all'
        ? products
        : products.filter((p) => p.category === activeCategory);
    const seen = new Map();
    for (const p of scope) {
      for (const v of p.variants || []) {
        const lbl = String(v.label || '').trim();
        if (!lbl) continue;
        const k = lbl.toLowerCase();
        if (!seen.has(k)) seen.set(k, lbl);
      }
    }
    return Array.from(seen.values()).sort((a, b) => {
      const na = parseFloat(a) || 9999;
      const nb = parseFloat(b) || 9999;
      return na - nb || a.localeCompare(b);
    });
  }, [products, activeCategory]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeCategory !== 'all') {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (activeOccasion !== 'all') {
      list = list.filter((p) =>
        parseOccasions(p.occasions).some(
          (o) => o.toLowerCase() === activeOccasion.toLowerCase()
        )
      );
    }
    if (activeSize !== 'all') {
      const szKey = activeSize.trim().toLowerCase();
      list = list.filter((p) =>
        (p.variants || []).some((v) => String(v.label || '').trim().toLowerCase() === szKey)
      );
    }
    if (onlyNewArrivals) {
      list = list.filter((p) => String(p.badge || '').toLowerCase().includes('new'));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.short_notes.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.top_notes.toLowerCase().includes(q) ||
          p.heart_notes.toLowerCase().includes(q) ||
          p.base_notes.toLowerCase().includes(q) ||
          String(p.occasions || '').toLowerCase().includes(q)
      );
    }

    const minPrice = (p) =>
      p.variants?.length ? Math.min(...p.variants.map((v) => v.price)) : 0;

    if (sortBy === 'price_asc') {
      list.sort((a, b) => minPrice(a) - minPrice(b));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => minPrice(b) - minPrice(a));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => b.id - a.id);
    }
    return list;
  }, [products, activeCategory, activeOccasion, activeSize, onlyNewArrivals, searchQuery, sortBy]);

  const selectCategory = (cat) => {
    setActiveCategory(cat);
    setActiveSize('all');
    setShowFullCatalog(true);
    if (cat === 'all') {
      searchParams.delete('type');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ type: cat }, { replace: true });
    }
    setTimeout(() => {
      document.getElementById('collection-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const resetToMinimalHome = () => {
    setSearchQuery('');
    setActiveOccasion('all');
    setActiveSize('all');
    setOnlyNewArrivals(false);
    setFiltersOpen(false);
    setActiveCategory('all');
    setShowFullCatalog(false);
    searchParams.delete('type');
    setSearchParams(searchParams, { replace: true });
    setTimeout(() => {
      document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  return (
    <main>
      <HeroCarousel onSelectCategory={selectCategory} />

      {/* Immediate Trust & Craftsmanship Bar (Forma-inspired placement directly under Hero) */}
      <section className="bg-white border-b border-[#D5DEC9] py-4 sm:py-5">
        <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 flex overflow-x-auto snap-x snap-mandatory gap-3.5 sm:gap-5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-4 lg:gap-5 xl:gap-6 lg:overflow-visible">
          <div className="shrink-0 w-[68vw] max-w-[250px] sm:w-[240px] lg:w-full lg:max-w-none snap-start flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FCFBF7] border border-[#E9EEE3]">
            <div className="w-9 h-9 rounded-xl bg-[#9CAF88]/25 border border-[#9CAF88]/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#536B43]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-[13px] font-bold text-[#1E261B] truncate">8–12h Lasting Oils</h3>
              <p className="text-[11px] text-[#53604E] truncate">High-concentration EDP blends</p>
            </div>
          </div>

          <div className="shrink-0 w-[68vw] max-w-[250px] sm:w-[240px] lg:w-full lg:max-w-none snap-start flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FCFBF7] border border-[#E9EEE3]">
            <div className="w-9 h-9 rounded-xl bg-[#9CAF88]/25 border border-[#9CAF88]/50 flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4 text-[#536B43]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-[13px] font-bold text-[#1E261B] truncate">100% Alcohol-Free Attar</h3>
              <p className="text-[11px] text-[#53604E] truncate">Pure 6 ml glass roll-on bottles</p>
            </div>
          </div>

          <div className="shrink-0 w-[68vw] max-w-[250px] sm:w-[240px] lg:w-full lg:max-w-none snap-start flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FCFBF7] border border-[#E9EEE3]">
            <div className="w-9 h-9 rounded-xl bg-[#9CAF88]/25 border border-[#9CAF88]/50 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#536B43]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-[13px] font-bold text-[#1E261B] truncate">Small-Batch Craft</h3>
              <p className="text-[11px] text-[#53604E] truncate">Solid balms &amp; car diffusers</p>
            </div>
          </div>

          <div className="shrink-0 w-[68vw] max-w-[250px] sm:w-[240px] lg:w-full lg:max-w-none snap-start flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FCFBF7] border border-[#E9EEE3]">
            <div className="w-9 h-9 rounded-xl bg-[#E8412C]/12 border border-[#E8412C]/30 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4 text-[#E8412C]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-[13px] font-bold text-[#1E261B] truncate">
                Free Ship ₹{Number(settings?.free_shipping_threshold || 1999).toLocaleString('en-IN')}+
              </h3>
              <p className="text-[11px] text-[#53604E] truncate">
                {settings?.cod_enabled !== false ? 'Pan-India COD & Razorpay UPI' : 'Live Courier Tracking · UPI'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Kinfolk-Style Left Title + Right 4 Arched Collection Cards (Full-Screen Grid) */}
      <section id="shop" className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 pt-10 sm:pt-14 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-10 items-center">
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center gap-3">
              <p className="eyebrow whitespace-nowrap">SHOP BY CATEGORY</p>
              <span className="h-[1px] flex-1 bg-[#9CAF88]/55 max-w-[70px]" aria-hidden="true" />
            </div>

            <h2 className="font-crest text-3xl sm:text-4xl xl:text-[44px] font-bold tracking-tight text-[#1E261B] leading-[1.06]">
              Four signature collections
            </h2>

            <p className="text-xs sm:text-sm text-[#53604E] leading-relaxed max-w-xs">
              Explore all {products.length} blends across perfumes, alcohol-free 6 ml attar, solid balms &amp; car diffusers.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isCatalogExpanded ? (
                <button
                  type="button"
                  onClick={resetToMinimalHome}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D5DEC9] bg-white hover:border-[#1E261B] text-xs font-bold text-[#1E261B] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Minimal Home View
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => selectCategory('all')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E8412C] hover:bg-[#C93320] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Explore All {products.length} Scents
                </button>
              )}
              <Link
                to="/compare"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D5DEC9] bg-white hover:border-[#E8412C] text-xs font-bold text-[#1E261B] transition-colors"
              >
                <GitCompare className="w-3.5 h-3.5 text-[#E8412C]" />
                Compare
              </Link>
            </div>
          </div>

          <div className="lg:col-span-9 min-w-0">
            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-80 rounded-t-[110px] rounded-b-3xl bg-[#F7F5EF] animate-pulse border border-[#E2E8DA]"
                  />
                ))}
              </div>
            ) : (
              <CategoryShowcaseGrid products={products} onSelectCategory={selectCategory} />
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Minimal Curated Highlights OR Expanded Filterable Catalog */}
      <section className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 pb-16 sm:pb-20 pt-6">
        {!isCatalogExpanded ? (
          <div className="space-y-7">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-t border-[#E2E8DA] pt-10">
              <div>
                <p className="eyebrow mb-1.5">CURATED HIGHLIGHTS</p>
                <h2 className="font-crest text-3xl sm:text-4xl font-bold tracking-tight text-[#1E261B]">
                  Bestsellers &amp; New Arrivals
                </h2>
                <p className="text-xs sm:text-sm text-[#53604E] mt-1">
                  Handpicked favourites — filter by tag or click Show All to browse all {products.length} products.
                </p>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:flex-wrap md:pb-0">
                {HIGHLIGHT_FILTERS.map((tab) => {
                  const active = highlightTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setHighlightTab(tab.key)}
                      className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1E261B] text-white border-[#1E261B]'
                          : 'bg-white text-[#53604E] border-[#D5DEC9] hover:text-[#1E261B] hover:border-[#1E261B]/40'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {loading ? (
              <div className="flex gap-4 overflow-hidden">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="shrink-0 w-[220px] sm:w-[258px] h-96 rounded-3xl bg-[#F7F5EF] animate-pulse border border-[#E2E8DA]"
                  />
                ))}
              </div>
            ) : (
              <HorizontalScrollRail
                ariaLabel="Curated highlights"
                gapClass="gap-4 sm:gap-5"
                resetKey={highlightTab}
              >
                {curatedHighlights.map((product) => (
                  <div
                    key={product.id}
                    className="shrink-0 snap-start w-[68vw] max-w-[235px] sm:w-[258px] sm:max-w-none lg:w-[272px] animate-uf-fade-soft"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </HorizontalScrollRail>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => selectCategory('all')}
                className="px-7 py-3 rounded-full bg-[#E8412C] hover:bg-[#C93320] text-white text-sm font-bold transition-colors cursor-pointer shadow-xs"
              >
                Show All {products.length} Products →
              </button>
            </div>
          </div>
        ) : (
          <div id="collection-results" className="space-y-6 border-t border-[#E2E8DA] pt-8 scroll-mt-20">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1.5">FULL COLLECTION</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E261B]">
                  {activeCategory === 'all'
                    ? 'All Fragrances'
                    : CATEGORY_LABELS[activeCategory]}{' '}
                  <span className="text-lg font-semibold text-[#53604E]">
                    ({filteredProducts.length})
                  </span>
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#53604E] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search scents or notes..."
                    className="w-full sm:w-64 pl-10 pr-4 py-2.5 rounded-full border border-[#D5DEC9] bg-white text-sm text-[#1E261B] placeholder:text-[#53604E]/70 focus:outline-none focus:border-[#E8412C]"
                  />
                </div>

                <div className="relative inline-flex items-center">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#53604E] absolute left-3.5 pointer-events-none" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort products"
                    className="pl-9 pr-4 py-2.5 rounded-full border border-[#D5DEC9] bg-[#F7F5EF] text-xs font-semibold text-[#1E261B] focus:outline-none focus:border-[#E8412C] cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="newest">Newest Arrivals</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setFiltersOpen((v) => !v)}
                  aria-expanded={filtersOpen}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-xs font-bold cursor-pointer uf-btn-tactile ${
                    filtersOpen || activeFilterCount > 0
                      ? 'bg-[#1E261B] text-white border-[#1E261B]'
                      : 'bg-white text-[#1E261B] border-[#D5DEC9] hover:border-[#1E261B]/50'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#E8412C] text-white text-[10px] leading-none font-extrabold">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {filtersOpen && (
              <div className="rounded-3xl bg-[#FCFBF7] border border-[#D5DEC9] p-4 sm:p-5 space-y-3 shadow-xs animate-uf-fade-soft">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#E9EEE3]">
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#536B43]">
                    Filter &amp; Switch Collection
                  </span>
                  <div className="flex items-center gap-2">
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOccasion('all');
                          setActiveSize('all');
                          setOnlyNewArrivals(false);
                        }}
                        className="text-[11px] font-bold text-[#E8412C] hover:underline cursor-pointer"
                      >
                        Clear filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFiltersOpen(false)}
                      aria-label="Close filters"
                      className="p-1 rounded-full hover:bg-[#E7EDE0] text-[#53604E] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:pb-0">
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                    const active = activeCategory === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectCategory(key)}
                        className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1E261B] text-white border-[#1E261B]'
                            : 'bg-white text-[#1E261B] border-[#D5DEC9] hover:border-[#1E261B]/40'
                        }`}
                      >
                        <span>{label}</span>
                        <span className={`text-[10px] ${active ? 'text-[#E7EDE0]' : 'text-[#53604E]'}`}>
                          {categoryCounts[key] ?? 0}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setOnlyNewArrivals((v) => !v)}
                    className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                      onlyNewArrivals
                        ? 'bg-[#E8412C] text-white border-[#E8412C]'
                        : 'bg-white text-[#E8412C] border-[#E8412C]/40 hover:border-[#E8412C]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    New Arrivals
                  </button>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:pb-0">
                  <span className="shrink-0 whitespace-nowrap text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#53604E] mr-1">
                    Occasion:
                  </span>
                  {['all', ...OCCASION_OPTIONS].map((occ) => {
                    const active = activeOccasion === occ;
                    return (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => setActiveOccasion(occ)}
                        className={`shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E7EDE0] text-[#E8412C] border-[#E8412C]'
                            : 'bg-white text-[#53604E] border-[#D5DEC9] hover:text-[#1E261B]'
                        }`}
                      >
                        {occ === 'all' ? 'All Occasions' : occ}
                      </button>
                    );
                  })}
                </div>

                {availableSizes.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:pb-0">
                    <span className="shrink-0 whitespace-nowrap text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#53604E] mr-1">
                      Bottle Size:
                    </span>
                    {['all', ...availableSizes].map((sz) => {
                      const active = activeSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setActiveSize(sz)}
                          className={`shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1E261B] text-white border-[#1E261B]'
                              : 'bg-white text-[#53604E] border-[#D5DEC9] hover:text-[#1E261B]'
                          }`}
                        >
                          {sz === 'all' ? 'All Sizes' : sz}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl bg-[#F7F5EF] border border-[#D5DEC9] p-12 text-center">
                <p className="text-lg font-bold text-[#1E261B]">No matching scents found</p>
                <p className="text-sm text-[#53604E] mt-1">
                  Try clearing your search or switching to another fragrance family.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveOccasion('all');
                    setActiveSize('all');
                    setOnlyNewArrivals(false);
                    selectCategory('all');
                  }}
                  className="mt-5 px-6 py-2.5 rounded-full bg-[#1E261B] text-white text-xs font-bold hover:bg-[#E8412C] transition-colors cursor-pointer"
                >
                  Show all products
                </button>
              </div>
            ) : (
              <HorizontalScrollRail
                ariaLabel="Collection products"
                gapClass="gap-4 sm:gap-5"
                resetKey={`${activeCategory}-${activeOccasion}-${activeSize}-${onlyNewArrivals}-${sortBy}`}
              >
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="shrink-0 snap-start w-[68vw] max-w-[235px] sm:w-[258px] sm:max-w-none lg:w-[272px]"
                  >
                    <ProductCard
                      product={product}
                      preferredSize={activeSize !== 'all' ? activeSize : ''}
                    />
                  </div>
                ))}
              </HorizontalScrollRail>
            )}
          </div>
        )}
      </section>

      {/* Make Your Own Box (Minimal by default, expands on box tier click) */}
      {settings.show_box_section !== false && <BoxBuilder />}

      {/* Instagram Reels & Creator Collabs Marketing Highlight */}
      <InstagramReelsStrip variant="home" />

      {/* Boutique Brand Craft & Store Promise Footer Strip */}
      <section className="bg-[#FCFBF7] py-10 sm:py-12 border-b border-[#D5DEC9]">
        <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow mb-1.5">HANDCRAFTED IN SMALL BATCHES</p>
            <h2 className="font-crest text-2xl sm:text-3xl font-bold text-[#1E261B]">
              Everyday luxury formulated for lasting skin projection
            </h2>
            <p className="text-xs sm:text-sm text-[#53604E] mt-1.5 leading-relaxed">
              Every EDP spray, alcohol-free 6 ml attar, 12 gm solid balm, and hanging car diffuser is blended for clean longevity across Indian weather — backed by encrypted Razorpay checkout &amp; order tracking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/compare"
              className="px-5 py-2.5 rounded-full border border-[#D5DEC9] bg-white hover:border-[#1E261B] text-xs font-bold text-[#1E261B] transition-colors"
            >
              Compare Scent Notes →
            </Link>
            <Link
              to="/track"
              className="px-5 py-2.5 rounded-full bg-[#1E261B] hover:bg-[#E8412C] text-white text-xs font-bold transition-colors"
            >
              Track Your Order
            </Link>
          </div>
        </div>
      </section>

      {/* Floating Compare Tray when products picked */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-max max-w-[calc(100vw-24px)] rounded-full bg-[#1E261B] text-white px-3.5 sm:px-5 py-2 sm:py-2.5 shadow-2xl border border-[#E8412C]/50 flex items-center gap-2.5 sm:gap-4">
          <span className="text-[11px] sm:text-xs font-bold flex items-center gap-1.5 truncate">
            <GitCompare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E7EDE0] shrink-0" />
            <span className="truncate">{compareIds.length} scent{compareIds.length > 1 ? 's' : ''} selected</span>
          </span>
          <Link
            to="/compare"
            className="shrink-0 whitespace-nowrap px-3 sm:px-4 py-1.5 rounded-full bg-[#E8412C] hover:bg-[#C93320] text-white text-[11px] sm:text-xs font-bold transition-colors"
          >
            Compare →
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            className="p-1 rounded-full text-[#9CAF88] hover:text-white cursor-pointer"
            aria-label="Clear compare list"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </main>
  );
}
