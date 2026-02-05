'use client';

import { Suspense, useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import SlotCarousel from '@/components/SlotCarousel';
import { ClaimData, Vendor, ExperienceVendor } from '@/types';

type AppState = 'loading' | 'ready' | 'spinning' | 'selected' | 'saving' | 'success' | 'error';
type ActiveCarousel = 'experience' | 'dinner' | null;

function PackagePicker() {
  const searchParams = useSearchParams();
  const claimId = searchParams.get('id');

  const [state, setState] = useState<AppState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ClaimData | null>(null);

  const [selectedExperience, setSelectedExperience] = useState<string | null>(null);
  const [selectedDinner, setSelectedDinner] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  // Track which carousel was last actively changed by the user
  const [activeCarousel, setActiveCarousel] = useState<ActiveCarousel>(null);

  // Fetch claim data on mount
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

      // Pre-select first options without triggering filtering
      if (result.experienceVendors.length > 0) {
        setSelectedExperience(result.experienceVendors[0].id);
      }
      if (result.dinnerVendors.length > 0) {
        setSelectedDinner(result.dinnerVendors[0].id);
      }

      setState('ready');
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  // Filter dinner vendors based on selected experience (only when experience carousel is active)
  const filteredDinnerVendors = useMemo(() => {
    if (!data) return [];

    // Only filter dinners when user is actively selecting experiences
    if (activeCarousel !== 'experience' || !selectedExperience) {
      return data.dinnerVendors;
    }

    const selectedExp = data.experienceVendors.find(e => e.id === selectedExperience);
    if (!selectedExp || selectedExp.viableDinnerVendors.length === 0) {
      return data.dinnerVendors;
    }

    return data.dinnerVendors.filter(d =>
      selectedExp.viableDinnerVendors.includes(d.id)
    );
  }, [data, selectedExperience, activeCarousel]);

  // Filter experience vendors based on selected dinner (only when dinner carousel is active)
  const filteredExperienceVendors = useMemo(() => {
    if (!data) return [];

    // Only filter experiences when user is actively selecting dinners
    if (activeCarousel !== 'dinner' || !selectedDinner) {
      return data.experienceVendors;
    }

    // Return experiences that have this dinner in their viable list
    const filtered = data.experienceVendors.filter(exp =>
      exp.viableDinnerVendors.includes(selectedDinner)
    );

    // If no experiences have this dinner as viable, show all
    return filtered.length > 0 ? filtered : data.experienceVendors;
  }, [data, selectedDinner, activeCarousel]);

  // Handle experience selection
  const handleExperienceSelect = useCallback((expId: string) => {
    setSelectedExperience(expId);
    setActiveCarousel('experience');

    if (!data) return;

    const selectedExp = data.experienceVendors.find(e => e.id === expId);
    if (selectedExp && selectedExp.viableDinnerVendors.length > 0) {
      // If current dinner is not viable for this experience, switch to first viable
      if (!selectedExp.viableDinnerVendors.includes(selectedDinner || '')) {
        setSelectedDinner(selectedExp.viableDinnerVendors[0]);
      }
    }
  }, [data, selectedDinner]);

  // Handle dinner selection
  const handleDinnerSelect = useCallback((dinnerId: string) => {
    setSelectedDinner(dinnerId);
    setActiveCarousel('dinner');

    if (!data) return;

    // Check if current experience has this dinner as viable
    const currentExp = data.experienceVendors.find(e => e.id === selectedExperience);
    if (currentExp && currentExp.viableDinnerVendors.length > 0) {
      if (!currentExp.viableDinnerVendors.includes(dinnerId)) {
        // Find an experience that has this dinner as viable
        const compatibleExp = data.experienceVendors.find(exp =>
          exp.viableDinnerVendors.includes(dinnerId)
        );
        if (compatibleExp) {
          setSelectedExperience(compatibleExp.id);
        }
      }
    }
  }, [data, selectedExperience]);

  const handleSpin = () => {
    setIsSpinning(true);
    setState('spinning');
    setActiveCarousel(null); // Reset so both carousels spin freely

    // Stop spinning after a delay
    setTimeout(() => {
      setIsSpinning(false);
      setState('selected');
    }, 2500);
  };

  const handleLockIn = async () => {
    if (!selectedExperience || !selectedDinner) {
      alert('Please select both an experience and a dinner option');
      return;
    }

    // Validate the pairing before saving
    const selectedExp = data?.experienceVendors.find(e => e.id === selectedExperience);
    if (selectedExp && selectedExp.viableDinnerVendors.length > 0) {
      if (!selectedExp.viableDinnerVendors.includes(selectedDinner)) {
        alert('This dinner is not available with the selected experience. Please choose a compatible pairing.');
        return;
      }
    }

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

      // Trigger confetti
      triggerConfetti();
      setState('success');
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Failed to save');
    }
  };

  const triggerConfetti = useCallback(() => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        clearInterval(interval);
        return;
      }

      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff'],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff'],
      });
    }, 50);
  }, []);

  const getSelectedVendor = (vendors: Vendor[], id: string | null) => {
    if (!id) return null;
    return vendors.find((v) => v.id === id);
  };

  // Check if current pairing is valid
  const isPairingValid = useMemo(() => {
    if (!data || !selectedExperience || !selectedDinner) return false;

    const selectedExp = data.experienceVendors.find(e => e.id === selectedExperience);
    if (!selectedExp || selectedExp.viableDinnerVendors.length === 0) {
      return true; // No restrictions, any pairing is valid
    }

    return selectedExp.viableDinnerVendors.includes(selectedDinner);
  }, [data, selectedExperience, selectedDinner]);

  // Loading state
  if (state === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-purple-900 via-purple-800 to-indigo-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4" />
          <p className="text-white text-lg">Loading your options...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (state === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-red-900 via-red-800 to-red-900 p-4">
        <div className="text-center bg-white/10 backdrop-blur rounded-2xl p-8 max-w-md">
          <div className="text-6xl mb-4">😕</div>
          <h1 className="text-2xl font-bold text-white mb-2">Oops!</h1>
          <p className="text-red-200">{error}</p>
        </div>
      </div>
    );
  }

  // Success state
  if (state === 'success') {
    const selectedExp = getSelectedVendor(data?.experienceVendors || [], selectedExperience);
    const selectedDin = getSelectedVendor(data?.dinnerVendors || [], selectedDinner);

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-800 via-emerald-700 to-teal-800 p-4">
        <div className="text-center bg-white/10 backdrop-blur rounded-2xl p-8 max-w-md">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold text-white mb-2">You&apos;re Booked!</h1>
          <p className="text-emerald-200 mb-6">Your perfect night is locked in.</p>

          <div className="space-y-4 text-left">
            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-emerald-300 text-sm uppercase tracking-wide">Experience</p>
              <p className="text-white font-semibold">{selectedExp?.name}</p>
            </div>
            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-emerald-300 text-sm uppercase tracking-wide">Dinner</p>
              <p className="text-white font-semibold">{selectedDin?.name}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main slot machine UI
  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-purple-800 to-indigo-900 flex flex-col">
      {/* Header */}
      <header className="text-center py-4 sm:py-6 px-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">Mix & Match</h1>
        <p className="text-purple-200 text-sm sm:text-base">
          {data?.claim.precinct && `Exploring ${data.claim.precinct}`}
        </p>
      </header>

      {/* Slot machines */}
      <div className="flex-1 flex items-center justify-center px-2 sm:px-4">
        <div className="flex gap-2 sm:gap-6 w-full max-w-lg justify-center">
          <SlotCarousel
            title="Experience"
            vendors={filteredExperienceVendors}
            selectedId={selectedExperience}
            onSelect={handleExperienceSelect}
            isSpinning={isSpinning}
          />
          <SlotCarousel
            title="Dinner"
            vendors={filteredDinnerVendors}
            selectedId={selectedDinner}
            onSelect={handleDinnerSelect}
            isSpinning={isSpinning}
          />
        </div>
      </div>

      {/* Pairing warning */}
      {!isPairingValid && (
        <div className="mx-4 mb-2 p-3 bg-yellow-500/20 border border-yellow-500/50 rounded-xl text-center">
          <p className="text-yellow-200 text-sm">
            ⚠️ This dinner isn&apos;t nearby this experience. Swipe to find a match!
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="p-4 sm:p-6 space-y-3">
        {state === 'ready' && (
          <button
            onClick={handleSpin}
            className="w-full py-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 font-bold text-lg rounded-full shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all"
          >
            🎰 Spin to Randomize!
          </button>
        )}

        {(state === 'selected' || state === 'ready') && selectedExperience && selectedDinner && (
          <button
            onClick={handleLockIn}
            disabled={state === 'saving' || !isPairingValid}
            className={`w-full py-4 font-bold text-lg rounded-full shadow-lg transition-all ${
              isPairingValid
                ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white hover:shadow-xl transform hover:scale-[1.02]'
                : 'bg-gray-500 text-gray-300 cursor-not-allowed'
            } disabled:opacity-50 disabled:transform-none`}
          >
            {state === 'saving' ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                Saving...
              </span>
            ) : (
              '🔒 Lock in this Night!'
            )}
          </button>
        )}

        {state === 'spinning' && (
          <div className="text-center text-white py-4">
            <p className="text-lg animate-pulse">Spinning...</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-purple-900 via-purple-800 to-indigo-900">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-4" />
            <p className="text-white text-lg">Loading...</p>
          </div>
        </div>
      }
    >
      <PackagePicker />
    </Suspense>
  );
}
