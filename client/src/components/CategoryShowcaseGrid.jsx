import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_LABELS } from '../utils/format';

const CATEGORY_ORDER = ['perfume', 'attar', 'solid_perfume', 'car_freshener'];

function CategoryRotatingCard({ categoryKey, cardIndex, items, onSelect }) {
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);

  // Build slides: if multiple products in category, rotate across products;
  // if single product (e.g., Solid Perfume), rotate across its gallery photos.
  const slides = useMemo(() => {
    if (!items.length) return [];
    if (items.length === 1) {
      const p = items[0];
      const photos = p.gallery?.length ? p.gallery : [p.image_url];
      return photos.map((img, i) => ({
        uid: `${p.id}-gal-${i}`,
        image: img
      }));
    }
    return items.map((p) => ({
      uid: `prod-${p.id}`,
      image: p.image_url
    }));
  }, [items]);

  // Smooth staggered auto-rotation (pauses on hover so user can inspect/click comfortably)
  useEffect(() => {
    if (slides.length <= 1 || paused) return undefined;
    let intervalId;
    const startDelay = setTimeout(() => {
      intervalId = setInterval(() => {
        setTick((prev) => (prev + 1) % slides.length);
      }, 6500);
    }, cardIndex * 1200);

    return () => {
      clearTimeout(startDelay);
      if (intervalId) clearInterval(intervalId);
    };
  }, [slides.length, paused, cardIndex]);

  const total = slides.length;
  const activeIdx = total ? tick % total : 0;
  const prevIdx = total > 1 ? (activeIdx - 1 + total) % total : activeIdx;
  const nextIdx = total > 1 ? (activeIdx + 1) % total : activeIdx;

  // Keep only [prev, active, next] mounted in stable UID keys for silky 1000ms CSS cross-fade & zero flicker
  const visibleSlides = useMemo(() => {
    if (total === 0) {
      return [
        {
          uid: `fallback-${categoryKey}`,
          image: '/images/serein.jpg',
          title: CATEGORY_LABELS[categoryKey],
          subtitle: '',
          idx: 0
        }
      ];
    }
    const indices = Array.from(new Set([prevIdx, activeIdx, nextIdx]));
    return indices.map((i) => ({ ...slides[i], idx: i }));
  }, [slides, total, prevIdx, activeIdx, nextIdx, categoryKey]);

  return (
    <button
      type="button"
      onClick={() => onSelect(categoryKey)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="group text-left rounded-t-[130px] sm:rounded-t-[140px] rounded-b-3xl bg-white border border-[#D5DEC9] p-2.5 overflow-hidden flex flex-col hover:border-[#9CAF88] hover:shadow-lg transition-all duration-300 cursor-pointer shrink-0 w-[64vw] min-[390px]:w-[58vw] sm:w-[240px] lg:w-auto snap-start"
    >
      {/* Top: Kinfolk-Inspired Arched Rotating Photo Stage */}
      <div className="relative aspect-[4/4.65] w-full rounded-t-[120px] sm:rounded-t-[130px] rounded-b-2xl bg-[#F7F5EF] border border-[#E9EEE3] overflow-hidden">
        {visibleSlides.map((slide) => {
          const isActive = slide.idx === activeIdx;
          const isPrev = slide.idx === prevIdx && total > 1;
          return (
            <img
              key={slide.uid}
              src={slide.image}
              alt={CATEGORY_LABELS[categoryKey]}
              loading={isActive && cardIndex < 2 ? 'eager' : 'lazy'}
              decoding="async"
              className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-[1300ms] ease-out will-change-[opacity,transform] ${
                isActive
                  ? 'opacity-100 scale-100 group-hover:scale-[1.04] z-10'
                  : isPrev
                  ? 'opacity-0 scale-[1.03] z-[5] pointer-events-none'
                  : 'opacity-0 scale-100 z-0 pointer-events-none'
              }`}
            />
          );
        })}

        {total > 1 && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E261B]/45 backdrop-blur-xs">
            {slides.slice(0, 6).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
                  activeIdx % Math.min(total, 6) === idx
                    ? 'w-4 bg-white'
                    : 'w-1.5 bg-white/45'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom: Simplified Category Name + Explore Button (No switching product names or prices) */}
      <div className="mt-2.5 px-3.5 py-2.5 rounded-2xl bg-[#F7F5EF] group-hover:bg-[#1E261B] transition-colors flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-[15px] font-extrabold text-[#1E261B] group-hover:text-white transition-colors truncate">
            {CATEGORY_LABELS[categoryKey]}
          </h3>
          <p className="text-[11px] font-semibold text-[#536B43] group-hover:text-[#9CAF88] transition-colors">
            {items.length} {items.length === 1 ? 'scent' : 'scents'}
          </p>
        </div>
        <span className="w-8 h-8 rounded-full bg-white border border-[#D5DEC9] flex items-center justify-center text-[#1E261B] group-hover:bg-[#E8412C] group-hover:text-white group-hover:border-[#E8412C] transition-colors shrink-0">
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </button>
  );
}

export function CategoryShowcaseGrid({ products, onSelectCategory }) {
  const byCategory = useMemo(() => {
    const grouped = {
      perfume: [],
      attar: [],
      solid_perfume: [],
      car_freshener: []
    };
    for (const p of products) {
      if (grouped[p.category]) {
        grouped[p.category].push(p);
      }
    }
    return grouped;
  }, [products]);

  return (
    <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 no-scrollbar lg:grid lg:grid-cols-4 lg:gap-4 xl:gap-5 lg:overflow-visible lg:pb-0">
      {CATEGORY_ORDER.map((catKey, idx) => (
        <CategoryRotatingCard
          key={catKey}
          categoryKey={catKey}
          cardIndex={idx}
          items={byCategory[catKey] || []}
          onSelect={onSelectCategory}
        />
      ))}
    </div>
  );
}
