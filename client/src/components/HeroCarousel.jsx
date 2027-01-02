import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';

const FALLBACK_SLIDES = [
  {
    id: 'perfume',
    eyebrow: 'THE PERFUME COLLECTION',
    title: 'Find the scent that feels like yours',
    subtitle: 'Long-lasting Eau de Parfum crafted in small batches with luminous florals, amber, and woods.',
    cta_text: 'Shop perfumes',
    cta_link: '/?type=perfume#shop',
    image_url: '/images/hero-perfume.jpg'
  }
];

export function HeroCarousel({ onSelectCategory }) {
  const { banners, settings, products } = useStore();
  const navigate = useNavigate();
  const slides = banners.length > 0 ? banners : FALLBACK_SLIDES;
  const [index, setIndex] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const freeThreshold = Number(settings?.free_shipping_threshold || 1999).toLocaleString('en-IN');
  const codEnabled = settings?.cod_enabled !== false;

  const spotlightCards = useMemo(() => {
    const preferred = ['velena-glow', '9-pm', 'flora-perfume', 'fury-roux-solid', 'serein'];
    const picked = [];
    for (const slug of preferred) {
      const found = products.find((p) => p.slug === slug);
      if (found) picked.push(found);
      if (picked.length === 3) break;
    }
    if (picked.length < 3) {
      for (const p of products) {
        if (!picked.some((x) => x.id === p.id)) picked.push(p);
        if (picked.length === 3) break;
      }
    }
    return picked;
  }, [products]);

  const handleHeroPointerMove = (e) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1280) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      rx: Number((-ny * 6.5).toFixed(2)),
      ry: Number((nx * 7.5).toFixed(2))
    });
  };

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[index] || slides[0];

  const handleCta = () => {
    const link = current.cta_link || '/#shop';
    if (link.includes('type=')) {
      const match = link.match(/type=([a-z_]+)/i);
      if (match && onSelectCategory) {
        onSelectCategory(match[1]);
      }
      document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (link.includes('#box')) {
      document.getElementById('box')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (link.includes('#shop')) {
      document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    navigate(link);
  };

  return (
    <section
      onMouseMove={handleHeroPointerMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative w-full h-[460px] sm:h-[540px] lg:h-[600px] overflow-hidden bg-[#E7EDE0] border-b border-[#D5DEC9]"
    >
      {slides.map((slide, idx) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
            idx === index ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-[1.03] z-0 pointer-events-none'
          }`}
        >
          <img
            src={slide.image_url}
            alt={slide.title}
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={idx === 0 ? 'high' : 'low'}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F7F5EF]/95 via-[#F7F5EF]/82 sm:via-[#E7EDE0]/58 to-transparent" />
        </div>
      ))}

      <div className="relative z-20 w-full max-w-[1760px] mx-auto px-4 min-[380px]:px-6 sm:px-8 lg:px-10 xl:px-14 h-full flex items-center justify-between gap-8">
        <div className="max-w-xl space-y-3.5 sm:space-y-4">
          {current.eyebrow && (
            <p className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-full bg-white/95 border border-[#D5DEC9] text-[#536B43] text-[10px] sm:text-[10.5px] font-bold tracking-[0.2em] sm:tracking-[0.22em] uppercase shadow-2xs">
              <Sparkles className="w-3 h-3 text-[#E8412C]" />
              {current.eyebrow}
            </p>
          )}
          <h1 className="font-crest text-[34px] min-[390px]:text-[38px] sm:text-[54px] lg:text-[62px] font-bold tracking-tight text-[#1E261B] leading-[1.03]">
            {current.title}
          </h1>
          {current.subtitle && (
            <p className="text-xs min-[390px]:text-sm sm:text-[15.5px] text-[#344030] font-medium leading-relaxed max-w-md">
              {current.subtitle}
            </p>
          )}
          <div className="pt-1.5 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
            {current.cta_text && (
              <button
                type="button"
                onClick={handleCta}
                className="group inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#E8412C] hover:bg-[#C93320] text-white text-sm font-bold cursor-pointer shadow-sm uf-btn-tactile"
              >
                <span>{current.cta_text}</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-5 py-3 rounded-full border border-[#1E261B]/20 bg-[#F7F5EF]/95 text-sm font-semibold text-[#1E261B] hover:bg-white cursor-pointer uf-btn-tactile"
            >
              Browse all
            </button>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-2 sm:gap-2.5 text-[11px] font-semibold text-[#344030]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/88 border border-[#D5DEC9]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
              Small-Batch Perfumes &amp; Pure Attar
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/88 border border-[#D5DEC9]">
              {codEnabled ? 'COD & UPI Accepted' : 'Razorpay UPI & Cards'}
            </span>
          </div>

          {slides.length > 1 && (
            <div className="pt-2 flex items-center gap-2.5">
              <div className="inline-flex items-center gap-2 bg-white/82 backdrop-blur-xs px-3 py-1.5 rounded-full border border-[#D5DEC9]">
                <span className="text-[11px] font-bold text-[#1E261B] tabular-nums">
                  {String(index + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1.5">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === index ? 'w-5 bg-[#E8412C]' : 'w-2 bg-[#1E261B]/25 hover:bg-[#1E261B]/45'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
                className="w-8 h-8 rounded-full bg-white/90 border border-[#D5DEC9] flex items-center justify-center text-[#1E261B] hover:border-[#E8412C] hover:text-[#E8412C] shadow-2xs transition-colors cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
                className="w-8 h-8 rounded-full bg-white/90 border border-[#D5DEC9] flex items-center justify-center text-[#1E261B] hover:border-[#E8412C] hover:text-[#E8412C] shadow-2xs transition-colors cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Desktop 3D Cursor-Reactive Spotlight Cards + Floating Trust Card */}
        <div className="hidden lg:flex flex-col items-end justify-end gap-5 self-end mb-8">
          {spotlightCards.length > 0 && (
            <div
              className="hidden xl:flex items-end -space-x-6 pr-2"
              style={{ perspective: '950px' }}
            >
              {spotlightCards.map((item, idx) => {
                const baseRot = idx === 0 ? -5 : idx === 1 ? 1.5 : 6;
                const offsetY = idx === 1 ? -14 : idx === 2 ? -4 : 0;
                const v = item.variants?.[0];
                return (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className="group relative w-[132px] rounded-2xl bg-white/95 border border-[#D5DEC9] p-2 shadow-xl hover:z-30 hover:shadow-2xl hover:border-[#9CAF88] transition-[box-shadow,border-color,transform] duration-300 ease-out will-change-transform"
                    style={{
                      zIndex: idx === 1 ? 20 : 10 + idx,
                      transform: `translate3d(0, ${offsetY}px, 0) rotateZ(${baseRot}deg) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                    }}
                  >
                    <div className="aspect-[3/3.6] rounded-xl overflow-hidden bg-[#F7F5EF]">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="pt-2 px-1">
                      <p className="text-[11px] font-extrabold text-[#1E261B] truncate group-hover:text-[#E8412C] transition-colors">
                        {item.name}
                      </p>
                      <p className="text-[10px] font-bold text-[#53604E] tabular-nums">
                        {v?.price ? formatINR(v.price) : 'Explore →'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Floating Trust Highlight Card (Nestora-inspired, anchored right on wide screens) */}
          <div className="flex flex-col gap-3 rounded-3xl bg-white/94 border border-[#D5DEC9] p-4 shadow-lg max-w-[260px]">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl bg-[#E7EDE0] border border-[#9CAF88]/45 flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4 text-[#536B43]" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#1E261B]">Free Pan-India Shipping</p>
                <p className="text-[11px] text-[#53604E]">On orders above ₹{freeThreshold}</p>
              </div>
            </div>
            <div className="border-t border-[#E9EEE3] pt-2.5 flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl bg-[#FCFBF7] border border-[#D5DEC9] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#E8412C]" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#1E261B]">100% Protected Checkout</p>
                <p className="text-[11px] text-[#53604E]">
                  {codEnabled ? 'Razorpay UPI & Cash on Delivery' : 'Verified Razorpay UPI & Cards'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
