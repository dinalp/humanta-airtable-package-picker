'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Vendor } from '@/types';

interface SlotCarouselProps {
  title: string;
  vendors: Vendor[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isSpinning: boolean;
}

export default function SlotCarousel({
  title,
  vendors,
  selectedId,
  onSelect,
  isSpinning,
}: SlotCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Handle spin animation
  useEffect(() => {
    if (isSpinning && vendors.length > 0) {
      setIsAnimating(true);
      let spinCount = 0;
      const totalSpins = 15 + Math.floor(Math.random() * 10);

      const spinInterval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % vendors.length);
        spinCount++;

        if (spinCount >= totalSpins) {
          clearInterval(spinInterval);
          setIsAnimating(false);
          // Select the final vendor
          const finalIndex = (currentIndex + spinCount) % vendors.length;
          onSelect(vendors[finalIndex].id);
        }
      }, 100 + spinCount * 10); // Gradually slow down

      return () => clearInterval(spinInterval);
    }
  }, [isSpinning]);

  const currentVendor = vendors[currentIndex];

  const handleSwipe = (direction: 'up' | 'down') => {
    if (isAnimating || vendors.length === 0) return;

    const newIndex = direction === 'up'
      ? (currentIndex + 1) % vendors.length
      : (currentIndex - 1 + vendors.length) % vendors.length;

    setCurrentIndex(newIndex);
    onSelect(vendors[newIndex].id);
  };

  const getImageUrl = (vendor: Vendor) => {
    if (!vendor.coverImage || vendor.coverImage.length === 0) return null;
    return vendor.coverImage[0].thumbnails?.large?.url || vendor.coverImage[0].url;
  };

  if (vendors.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <h3 className="text-lg font-semibold mb-4 text-gray-600">{title}</h3>
        <div className="bg-gray-100 rounded-2xl p-8 text-center">
          <p className="text-gray-500">No options available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center p-2 sm:p-4">
      <h3 className="text-sm sm:text-lg font-semibold mb-2 sm:mb-4 text-gray-700">{title}</h3>

      {/* Slot machine frame */}
      <div
        ref={containerRef}
        className="relative w-full max-w-[160px] sm:max-w-[200px] h-[280px] sm:h-[340px] bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl p-1 shadow-2xl overflow-hidden"
      >
        {/* Shine effect on frame */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />

        {/* Inner slot window */}
        <div className="relative h-full bg-gradient-to-b from-gray-100 to-gray-200 rounded-xl overflow-hidden">
          {/* Top shadow overlay */}
          <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-black/30 to-transparent z-10 pointer-events-none" />
          {/* Bottom shadow overlay */}
          <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/30 to-transparent z-10 pointer-events-none" />

          {/* Center line indicator */}
          <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-red-500/50 z-20 pointer-events-none" />

          {/* Swipe indicators */}
          <button
            onClick={() => handleSwipe('down')}
            className="absolute top-2 left-1/2 -translate-x-1/2 z-30 text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isAnimating}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            onClick={() => handleSwipe('up')}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isAnimating}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Card content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentVendor?.id || 'empty'}
              initial={{ y: isAnimating ? -100 : 0, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: isAnimating ? 100 : 0, opacity: 0 }}
              transition={{
                duration: isAnimating ? 0.1 : 0.3,
                ease: isAnimating ? 'linear' : 'easeOut'
              }}
              className="h-full flex flex-col p-2 sm:p-3"
            >
              {/* Image */}
              <div className="relative h-24 sm:h-32 rounded-lg overflow-hidden bg-gray-300 mb-2">
                {getImageUrl(currentVendor) ? (
                  <img
                    src={getImageUrl(currentVendor)!}
                    alt={currentVendor.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Title */}
              <h4 className="font-bold text-sm sm:text-base text-gray-800 text-center mb-1 line-clamp-2">
                {currentVendor?.name}
              </h4>

              {/* Description */}
              <p className="text-xs text-gray-600 text-center line-clamp-3 flex-1">
                {currentVendor?.blurb}
              </p>

              {/* Selection indicator */}
              {selectedId === currentVendor?.id && (
                <div className="mt-2 flex justify-center">
                  <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                    ✓ Selected
                  </span>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Vendor counter */}
      <p className="mt-2 text-xs text-gray-500">
        {currentIndex + 1} of {vendors.length}
      </p>
    </div>
  );
}
