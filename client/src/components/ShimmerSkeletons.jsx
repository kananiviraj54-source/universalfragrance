import React from 'react';

function ShimmerBar({ className = '' }) {
  return <div className={`uf-shimmer rounded-full ${className}`} aria-hidden="true" />;
}

export function ProductDetailSkeleton() {
  return (
    <div
      className="relative py-6 sm:py-10 min-h-[75vh] bg-gradient-to-b from-white via-[#F7F5EF] to-[#E7EDE0]/45"
      aria-busy="true"
      aria-label="Loading fragrance studio"
    >
      <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 space-y-7">
        {/* Quick-switcher header & pill strip skeleton */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShimmerBar className="h-8 w-36" />
              <ShimmerBar className="hidden md:block h-8 w-32" />
            </div>
            <div className="flex items-center gap-2">
              <ShimmerBar className="h-8 w-36" />
              <ShimmerBar className="h-8 w-32" />
            </div>
          </div>

          <div className="flex items-center gap-2.5 overflow-hidden rounded-2xl border border-[#E2E8DA] bg-white/90 px-3 py-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full border border-[#E9EEE3] bg-[#FCFBF7]"
              >
                <div className="w-7 h-7 rounded-full uf-shimmer" />
                <ShimmerBar className="h-3.5 w-20" />
              </div>
            ))}
          </div>
        </div>

        {/* 2-Column Hero Deck & Conversion Card Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Rolling Deck Skeleton */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex justify-center sm:justify-start">
              <ShimmerBar className="h-9 w-56" />
            </div>

            <div className="relative h-[360px] sm:h-[450px] flex items-center justify-center">
              <div className="w-56 sm:w-72 aspect-[3/4] rounded-3xl border-2 border-white shadow-xl uf-shimmer" />
            </div>

            <div className="flex items-center justify-center gap-2.5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-14 h-16 rounded-xl border border-[#E2E8DA] uf-shimmer"
                />
              ))}
            </div>
          </div>

          {/* Right: Conversion Card Skeleton */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-white/95 border border-[#D5DEC9] p-6 sm:p-8 shadow-xl space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShimmerBar className="h-6 w-28" />
                    <ShimmerBar className="h-6 w-20" />
                  </div>
                  <ShimmerBar className="h-5 w-24" />
                </div>

                <div className="h-10 w-56 rounded-2xl uf-shimmer" />
                <div className="space-y-2 pt-1">
                  <ShimmerBar className="h-3.5 w-full" />
                  <ShimmerBar className="h-3.5 w-5/6" />
                </div>

                <div className="flex gap-2 pt-1">
                  <ShimmerBar className="h-6 w-20" />
                  <ShimmerBar className="h-6 w-24" />
                  <ShimmerBar className="h-6 w-16" />
                </div>
              </div>

              <div className="h-9 w-36 rounded-xl uf-shimmer" />

              <div className="h-24 w-full rounded-2xl border border-[#E9EEE3] uf-shimmer" />

              <div className="space-y-2.5">
                <ShimmerBar className="h-3 w-28" />
                <div className="grid grid-cols-3 gap-2.5">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-18 rounded-2xl border border-[#E2E8DA] uf-shimmer"
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center gap-3">
                  <ShimmerBar className="h-12 w-28" />
                  <ShimmerBar className="h-12 flex-1" />
                </div>
                <ShimmerBar className="h-12 w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CategoryGridSkeleton() {
  return (
    <div
      className="flex overflow-hidden gap-3.5 pb-2 lg:grid lg:grid-cols-4 lg:gap-4 xl:gap-5"
      aria-busy="true"
      aria-label="Loading collections"
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="shrink-0 w-[64vw] min-[390px]:w-[58vw] sm:w-[240px] lg:w-auto rounded-t-[130px] rounded-b-3xl bg-white border border-[#D5DEC9] p-2.5 space-y-2.5"
        >
          <div className="aspect-[4/4.65] w-full rounded-t-[120px] rounded-b-2xl uf-shimmer" />
          <div className="h-14 w-full rounded-2xl bg-[#F7F5EF] p-3.5 flex items-center justify-between">
            <div className="space-y-1.5 flex-1">
              <ShimmerBar className="h-3.5 w-24" />
              <ShimmerBar className="h-2.5 w-14" />
            </div>
            <div className="w-8 h-8 rounded-full uf-shimmer shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductCardsSkeleton({ count = 4 }) {
  return (
    <div className="flex gap-4 sm:gap-5 overflow-hidden" aria-busy="true" aria-label="Loading fragrances">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="shrink-0 w-[68vw] max-w-[235px] sm:w-[258px] sm:max-w-none lg:w-[272px] rounded-3xl bg-white border border-[#E2E8DA] overflow-hidden"
        >
          <div className="aspect-[4/4.3] w-full uf-shimmer" />
          <div className="p-4 sm:p-5 space-y-3">
            <ShimmerBar className="h-2.5 w-24" />
            <ShimmerBar className="h-5 w-36" />
            <ShimmerBar className="h-3 w-44" />
            <div className="flex gap-1.5 pt-1">
              <ShimmerBar className="h-6 w-12" />
              <ShimmerBar className="h-6 w-12" />
            </div>
            <div className="pt-2 border-t border-[#E9EEE3] flex items-center justify-between">
              <ShimmerBar className="h-5 w-16" />
              <ShimmerBar className="h-8 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageRouteSkeleton() {
  return (
    <div
      className="min-h-[65vh] bg-[#F7F5EF] py-10 px-4 sm:px-6 lg:px-10 xl:px-14"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="max-w-[1760px] mx-auto space-y-8">
        <div className="space-y-3 max-w-xl">
          <ShimmerBar className="h-3.5 w-28" />
          <div className="h-10 w-72 sm:w-96 rounded-2xl uf-shimmer" />
          <ShimmerBar className="h-4 w-64" />
        </div>
        <ProductCardsSkeleton count={4} />
      </div>
    </div>
  );
}

export function Studio3DSkeleton({ label = '' } = {}) {
  return (
    <div
      className="h-[430px] rounded-3xl border border-[#D5DEC9] bg-[#FCFBF7] relative overflow-hidden flex flex-col items-center justify-center gap-4 p-6"
      aria-busy="true"
      aria-label={label || 'Preparing 3D bottle preview'}
    >
      <div className="w-28 h-44 rounded-3xl uf-shimmer shadow-inner" />
      <div className="w-44 h-6 rounded-full uf-shimmer" />
      <div className="flex items-center gap-2 pt-2">
        <ShimmerBar className="h-8 w-24" />
        <ShimmerBar className="h-8 w-20" />
        <ShimmerBar className="h-8 w-20" />
      </div>
    </div>
  );
}
