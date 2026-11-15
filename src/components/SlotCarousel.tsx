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

  // Sync currentIndex when vendors array changes or when selectedId changes
  useEffect(() => {
    if (vendors.length === 0) {
      setCurrentIndex(0);
      return;
    }

    // If we have a selectedId, find its index in the current vendors array
    if (selectedId) {
      const selectedIndex = vendors.findIndex(v => v.id === selectedId);
      if (selectedIndex !== -1) {
        setCurrentIndex(selectedIndex);
        return;
      }
    }

    // If currentIndex is out of bounds, reset to 0
    if (currentIndex >= vendors.length) {
      setCurrentIndex(0);
    }
  }, [vendors, selectedId]);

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
          if (vendors[finalIndex]) {
            onSelect(vendors[finalIndex].id);
          }
        }
      }, 100 + spinCount * 10);

      return () => clearInterval(spinInterval);
    }
  }, [isSpinning]);

  const currentVendor = vendors.length > 0 ? vendors[currentIndex] : null;

  const handleSwipe = (direction: 'up' | 'down') => {
    if (isAnimating || vendors.length === 0) return;

    const newIndex = direction === 'up'
      ? (currentIndex + 1) % vendors.length
      : (currentIndex - 1 + vendors.length) % vendors.length;

    setCurrentIndex(newIndex);
    onSelect(vendors[newIndex].id);
  };

  const getImageUrl = (vendor: Vendor | null) => {
    if (!vendor || !vendor.coverImage || vendor.coverImage.length === 0) return null;
    return vendor.coverImage[0].thumbnails?.large?.url || vendor.coverImage[0].url;
  };

  if (vendors.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <h3 className="text-lg font-semibold mb-4 text-white/70">{title}</h3>
        <div className="bg-white/10 rounded-2xl p-8 text-center">
          <p className="text-white/50">No options available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center p-2 sm:p-4">
      <h3 className="text-sm sm:text-lg font-semibold mb-2 sm:mb-4 text-white">{title}</h3>

      {/* Slot machine frame */}
      <div
        ref={containerRef}
        className="relative w-full max-w-[160px] sm:max-w-[200px] h-[280px] sm:h-[340px] bg-gradient-to-b from-white/20 to-white/10 rounded-2xl p-1 shadow-2xl overflow-hidden backdrop-blur-sm border border-white/20"
      >
        {/* Inner slot window */}
        <div className="relative h-full bg-white rounded-xl overflow-hidden shadow-inner">
          {/* Swipe indicators */}
          <button
            onClick={() => handleSwipe('down')}
            className="absolute top-2 left-1/2 -translate-x-1/2 z-30 text-gray-400 hover:text-gray-600 transition-colors p-1"
            disabled={isAnimating}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            onClick={() => handleSwipe('up')}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 text-gray-400 hover:text-gray-600 transition-colors p-1"
            disabled={isAnimating}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Card content */}
          <AnimatePresence mode="wait">
            {currentVendor && (
              <motion.div
                key={currentVendor.id}
                initial={{ y: isAnimating ? -100 : 0, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: isAnimating ? 100 : 0, opacity: 0 }}
                transition={{
                  duration: isAnimating ? 0.1 : 0.3,
                  ease: isAnimating ? 'linear' : 'easeOut'
                }}
                className="h-full flex flex-col p-3"
              >
                {/* Image */}
                <div className="relative h-28 sm:h-36 rounded-lg overflow-hidden bg-gradient-to-br from-purple-100 to-indigo-100 mb-2 flex-shrink-0">
                  {getImageUrl(currentVendor) ? (
                    <img
                      src={getImageUrl(currentVendor)!}
                      alt={currentVendor.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-purple-300">
                      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Title */}
                <h4 className="font-bold text-sm sm:text-base text-gray-800 text-center mb-1 line-clamp-2">
                  {currentVendor.name}
                </h4>

                {/* Description */}
                <p className="text-[10px] sm:text-xs text-gray-500 text-center line-clamp-4 flex-1 leading-relaxed">
                  {currentVendor.blurb}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Vendor counter */}
      <p className="mt-2 text-xs text-white/60">
        {currentIndex + 1} of {vendors.length}
      </p>
    </div>
  );
}
