'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Vendor } from '@/types';

interface FullScreenCarouselProps {
  vendors: Vendor[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  side: 'left' | 'right';
  label: string;
  isLocked?: boolean;
  isDisabled?: boolean;
  disabledMessage?: string;
}

export default function FullScreenCarousel({
  vendors,
  selectedId,
  onSelect,
  side,
  label,
  isLocked = false,
  isDisabled = false,
  disabledMessage,
}: FullScreenCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastScrollTime = useRef(0);

  // Sync currentIndex when vendors array changes or when selectedId changes
  useEffect(() => {
    if (vendors.length === 0) {
      setCurrentIndex(0);
      return;
    }

    if (selectedId) {
      const selectedIndex = vendors.findIndex(v => v.id === selectedId);
      if (selectedIndex !== -1 && selectedIndex !== currentIndex) {
        setCurrentIndex(selectedIndex);
        return;
      }
    }

    if (currentIndex >= vendors.length) {
      setCurrentIndex(0);
    }
  }, [vendors, selectedId]);

  const navigateToIndex = useCallback((newIndex: number) => {
    if (vendors.length === 0 || isLocked || isDisabled) return;

    const wrappedIndex = ((newIndex % vendors.length) + vendors.length) % vendors.length;
    setCurrentIndex(wrappedIndex);
    onSelect(vendors[wrappedIndex].id);
  }, [vendors, onSelect, isLocked, isDisabled]);

  // Handle scroll/wheel events
  const handleWheel = useCallback((e: WheelEvent) => {
    if (isLocked || isDisabled) return;

    e.preventDefault();

    const now = Date.now();
    if (now - lastScrollTime.current < 300) return;
    lastScrollTime.current = now;

    if (e.deltaY > 0) {
      navigateToIndex(currentIndex + 1);
    } else {
      navigateToIndex(currentIndex - 1);
    }
  }, [currentIndex, navigateToIndex, isLocked, isDisabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const currentVendor = vendors.length > 0 ? vendors[currentIndex] : null;

  const getImageUrl = (vendor: Vendor | null) => {
    if (!vendor || !vendor.coverImage || vendor.coverImage.length === 0) return null;
    return vendor.coverImage[0].thumbnails?.large?.url || vendor.coverImage[0].url;
  };

  if (vendors.length === 0) {
    return (
      <div className="relative h-full w-full bg-neutral-900 flex items-center justify-center">
        <p className="text-white/40 text-sm tracking-widest uppercase">No options available</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${
        isLocked || isDisabled ? 'cursor-default' : 'cursor-ns-resize'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background Image */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentVendor?.id || 'empty'}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          {getImageUrl(currentVendor) ? (
            <img
              src={getImageUrl(currentVendor)!}
              alt={currentVendor?.name || ''}
              className={`w-full h-full object-cover transition-all duration-500 ${
                isDisabled ? 'blur-sm scale-105' : ''
              }`}
            />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br from-neutral-800 to-neutral-900 ${
              isDisabled ? 'blur-sm' : ''
            }`} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Gradient Overlay */}
      <div className={`absolute inset-0 bg-gradient-to-${side === 'left' ? 'r' : 'l'} from-black/60 via-black/30 to-transparent`} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

      {/* Disabled Overlay */}
      {isDisabled && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-black/60 flex items-center justify-center z-20"
        >
          <div className="text-center px-8">
            <p className="text-white/60 text-sm tracking-[0.2em] uppercase">
              {disabledMessage || 'Not available'}
            </p>
          </div>
        </motion.div>
      )}

      {/* Locked Indicator */}
      {isLocked && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute top-6 left-1/2 -translate-x-1/2 z-30"
        >
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full">
            <svg className="w-3 h-3 text-white/80" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
            <span className="text-white/80 text-xs tracking-[0.15em] uppercase">Locked</span>
          </div>
        </motion.div>
      )}

      {/* Content Overlay */}
      <div className={`absolute inset-0 flex flex-col justify-end p-6 sm:p-10 lg:p-12 ${side === 'right' ? 'items-end text-right' : 'items-start text-left'} ${isDisabled ? 'opacity-40' : ''}`}>
        {/* Label */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-white/60 text-xs tracking-[0.3em] uppercase mb-3"
        >
          {label}
        </motion.p>

        {/* Vendor Name */}
        <AnimatePresence mode="wait">
          <motion.h2
            key={currentVendor?.id || 'empty'}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="text-white text-2xl sm:text-3xl lg:text-4xl font-light tracking-tight mb-4"
          >
            {currentVendor?.name}
          </motion.h2>
        </AnimatePresence>

        {/* Description */}
        <AnimatePresence mode="wait">
          <motion.p
            key={`${currentVendor?.id}-blurb` || 'empty-blurb'}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="text-white/80 text-sm sm:text-base lg:text-lg max-w-md lg:max-w-lg leading-relaxed mb-8"
          >
            {currentVendor?.blurb}
          </motion.p>
        </AnimatePresence>

        {/* Progress Indicators */}
        {!isDisabled && (
          <div className={`flex gap-2 ${side === 'right' ? 'flex-row-reverse' : ''}`}>
            {vendors.map((_, index) => (
              <button
                key={index}
                onClick={() => !isLocked && navigateToIndex(index)}
                disabled={isLocked}
                className={`h-[2px] transition-all duration-500 ${
                  index === currentIndex
                    ? 'w-8 bg-white'
                    : `w-4 bg-white/30 ${isLocked ? '' : 'hover:bg-white/50'}`
                } ${isLocked ? 'cursor-default' : 'cursor-pointer'}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Scroll Hint - Only show when active */}
      {!isLocked && !isDisabled && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center text-white/50"
          >
            <svg className="w-5 h-5 rotate-180 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
            </svg>
            <span className="text-[10px] tracking-widest uppercase">Scroll</span>
            <svg className="w-5 h-5 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
            </svg>
          </motion.div>
        </motion.div>
      )}

      {/* Index Counter */}
      {!isDisabled && (
        <div className={`absolute top-6 ${side === 'left' ? 'left-6' : 'right-6'} text-white/40 text-xs tracking-widest ${isLocked ? 'top-16' : ''}`}>
          <span className="text-white">{String(currentIndex + 1).padStart(2, '0')}</span>
          <span className="mx-1">/</span>
          <span>{String(vendors.length).padStart(2, '0')}</span>
        </div>
      )}
    </div>
  );
}
