'use client';

import { Suspense, useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import FullScreenCarousel from '@/components/FullScreenCarousel';
import { ClaimData, Vendor } from '@/types';

type AppState = 'loading' | 'selecting_experience' | 'selecting_dinner' | 'saving' | 'success' | 'error';

function PackagePicker() {
  const searchParams = useSearchParams();
  const claimId = searchParams.get('id');

  const [state, setState] = useState<AppState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ClaimData | null>(null);

  const [selectedExperience, setSelectedExperience] = useState<string | null>(null);
  const [selectedDinner, setSelectedDinner] = useState<string | null>(null);

  useEffect(() => {
    if (!claimId) {
      setState('error');
      setError('No claim ID provided. Please use ?id=recXXX in the URL.');
      return;
    }
    fetchClaimData();
  }, [claimId]);

  const fetchClaimData = async () => {
    try {
      setState('loading');
      const response = await fetch(`/api/claim/${claimId}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch data');
      }

      setData(result);

      if (result.experienceVendors.length > 0) {
        setSelectedExperience(result.experienceVendors[0].id);
      }
      if (result.dinnerVendors.length > 0) {
        setSelectedDinner(result.dinnerVendors[0].id);
      }

      setState('selecting_experience');
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  // Get filtered dinner vendors based on selected experience
  const filteredDinnerVendors = useMemo(() => {
    if (!data || !selectedExperience) return data?.dinnerVendors || [];

    const selectedExp = data.experienceVendors.find(e => e.id === selectedExperience);
    if (!selectedExp || selectedExp.viableDinnerVendors.length === 0) {
      return data.dinnerVendors;
    }

    return data.dinnerVendors.filter(d =>
      selectedExp.viableDinnerVendors.includes(d.id)
    );
  }, [data, selectedExperience]);

  // When experience is locked, set dinner to first viable option
  const handleLockExperience = useCallback(() => {
    if (!selectedExperience || !data) return;

    // Get viable dinners for this experience
    const selectedExp = data.experienceVendors.find(e => e.id === selectedExperience);
    if (selectedExp && selectedExp.viableDinnerVendors.length > 0) {
      // Set dinner to first viable option
      setSelectedDinner(selectedExp.viableDinnerVendors[0]);
    } else if (data.dinnerVendors.length > 0) {
      setSelectedDinner(data.dinnerVendors[0].id);
    }

    setState('selecting_dinner');
  }, [selectedExperience, data]);

  const handleChangeExperience = useCallback(() => {
    setState('selecting_experience');
  }, []);

  const handleConfirm = async () => {
    if (!selectedExperience || !selectedDinner) return;

    setState('saving');

    try {
      const response = await fetch(`/api/claim/${claimId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedExperience,
          selectedDinner,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to save selection');
      }

      triggerConfetti();
      setState('success');
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Failed to save');
    }
  };

  const triggerConfetti = useCallback(() => {
    const duration = 4000;
    const animationEnd = Date.now() + duration;

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        clearInterval(interval);
        return;
      }

      confetti({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.6 },
        colors: ['#ffffff', '#d4af37', '#c9b037'],
      });
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.6 },
        colors: ['#ffffff', '#d4af37', '#c9b037'],
      });
    }, 40);
  }, []);

  const getSelectedVendor = (vendors: Vendor[], id: string | null) => {
    if (!id) return null;
    return vendors.find((v) => v.id === id);
  };

  // Loading state
  if (state === 'loading') {
    return (
      <div className="h-screen w-screen bg-neutral-950 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="w-8 h-8 border border-white/20 border-t-white/80 rounded-full mx-auto mb-6"
          />
          <p className="text-white/40 text-xs tracking-[0.3em] uppercase">Curating your experience</p>
        </motion.div>
      </div>
    );
  }

  // Error state
  if (state === 'error') {
    return (
      <div className="h-screen w-screen bg-neutral-950 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md"
        >
          <p className="text-white/40 text-xs tracking-[0.3em] uppercase mb-4">Unable to load</p>
          <p className="text-white/60 text-sm">{error}</p>
        </motion.div>
      </div>
    );
  }

  // Success state
  if (state === 'success') {
    const selectedExp = getSelectedVendor(data?.experienceVendors || [], selectedExperience);
    const selectedDin = getSelectedVendor(data?.dinnerVendors || [], selectedDinner);

    return (
      <div className="h-screen w-screen bg-neutral-950 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-lg"
        >
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-white/40 text-xs tracking-[0.3em] uppercase mb-6"
          >
            Confirmed
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-white text-4xl sm:text-5xl lg:text-6xl font-light tracking-tight mb-8"
          >
            You&apos;re all set
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="space-y-4 text-left border-t border-white/10 pt-8"
          >
            <div className="flex justify-between items-baseline">
              <span className="text-white/40 text-xs tracking-[0.2em] uppercase">Experience</span>
              <span className="text-white text-sm">{selectedExp?.name}</span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-white/40 text-xs tracking-[0.2em] uppercase">Dinner</span>
              <span className="text-white text-sm">{selectedDin?.name}</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  const isSelectingExperience = state === 'selecting_experience';
  const isSelectingDinner = state === 'selecting_dinner';
  const isSaving = state === 'saving';

  // Main UI
  return (
    <div className="h-screen w-screen bg-neutral-950 overflow-hidden">
      {/* Split Screen */}
      <div className="flex flex-col md:flex-row h-full">
        {/* Experience Side */}
        <div className="flex-1 h-1/2 md:h-full relative">
          <FullScreenCarousel
            vendors={data?.experienceVendors || []}
            selectedId={selectedExperience}
            onSelect={setSelectedExperience}
            side="left"
            label="Experience"
            isLocked={isSelectingDinner || isSaving}
            isDisabled={false}
          />
        </div>

        {/* Divider */}
        <div className="hidden md:block w-px bg-white/10" />
        <div className="md:hidden h-px bg-white/10" />

        {/* Dinner Side */}
        <div className="flex-1 h-1/2 md:h-full relative">
          <FullScreenCarousel
            vendors={filteredDinnerVendors}
            selectedId={selectedDinner}
            onSelect={setSelectedDinner}
            side="right"
            label="Dinner"
            isLocked={isSaving}
            isDisabled={isSelectingExperience}
            disabledMessage="Choose your experience first"
          />
        </div>
      </div>

      {/* Step Indicator */}
      <div className="fixed top-0 left-0 right-0 z-40 pointer-events-none">
        <div className="flex flex-col items-center py-6">
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-white/40 text-[10px] tracking-[0.3em] uppercase mb-2"
          >
            {data?.claim.precinct}
          </motion.p>
          <div className="flex items-center gap-3">
            <div className={`h-[2px] w-8 transition-colors duration-300 ${isSelectingExperience ? 'bg-white' : 'bg-white/30'}`} />
            <div className={`h-[2px] w-8 transition-colors duration-300 ${isSelectingDinner || isSaving ? 'bg-white' : 'bg-white/30'}`} />
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 z-50">
        <AnimatePresence mode="wait">
          {/* Step 1: Lock Experience Button */}
          {isSelectingExperience && (
            <motion.div
              key="lock-experience"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center pb-8 pt-4 bg-gradient-to-t from-black/80 to-transparent"
            >
              <p className="text-white/50 text-xs tracking-[0.2em] uppercase mb-4">
                Step 1 of 2
              </p>
              <button
                onClick={handleLockExperience}
                className="group relative px-10 py-4 bg-white text-neutral-900 text-xs tracking-[0.2em] uppercase font-medium hover:bg-neutral-100 transition-all duration-300"
              >
                <span className="relative z-10">Lock in Experience</span>
                <motion.div
                  className="absolute inset-0 bg-neutral-900"
                  initial={{ scaleX: 0 }}
                  whileHover={{ scaleX: 1 }}
                  transition={{ duration: 0.3 }}
                  style={{ originX: 0 }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 text-xs tracking-[0.2em] uppercase">
                  Lock in Experience
                </span>
              </button>
            </motion.div>
          )}

          {/* Step 2: Confirm Dinner Button */}
          {isSelectingDinner && (
            <motion.div
              key="confirm-dinner"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center pb-8 pt-4 bg-gradient-to-t from-black/80 to-transparent"
            >
              <p className="text-white/50 text-xs tracking-[0.2em] uppercase mb-4">
                Step 2 of 2
              </p>
              <div className="flex items-center gap-4">
                <button
                  onClick={handleChangeExperience}
                  className="px-6 py-4 text-white/60 text-xs tracking-[0.15em] uppercase font-medium hover:text-white transition-colors duration-300"
                >
                  ← Change Experience
                </button>
                <button
                  onClick={handleConfirm}
                  className="group relative px-10 py-4 bg-white text-neutral-900 text-xs tracking-[0.2em] uppercase font-medium hover:bg-neutral-100 transition-all duration-300"
                >
                  <span className="relative z-10">Confirm Your Night</span>
                  <motion.div
                    className="absolute inset-0 bg-neutral-900"
                    initial={{ scaleX: 0 }}
                    whileHover={{ scaleX: 1 }}
                    transition={{ duration: 0.3 }}
                    style={{ originX: 0 }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 text-xs tracking-[0.2em] uppercase">
                    Confirm Your Night
                  </span>
                </button>
              </div>
            </motion.div>
          )}

          {/* Saving State */}
          {isSaving && (
            <motion.div
              key="saving"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center pb-8 pt-4 bg-gradient-to-t from-black/80 to-transparent"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                className="w-6 h-6 border border-white/20 border-t-white/80 rounded-full mb-4"
              />
              <p className="text-white/60 text-xs tracking-[0.2em] uppercase">
                Confirming your selection
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen bg-neutral-950 flex items-center justify-center">
          <div className="w-8 h-8 border border-white/20 border-t-white/80 rounded-full animate-spin" />
        </div>
      }
    >
      <PackagePicker />
    </Suspense>
  );
}
