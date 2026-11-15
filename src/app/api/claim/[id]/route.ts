import { NextRequest, NextResponse } from 'next/server';
import base from '@/lib/airtable';
import { getFromCache, setInCache } from '@/lib/cache';

interface DinnerVendor {
  id: string;
  name: string;
  coverImage: Array<{ url: string; thumbnails?: { large?: { url: string } } }> | null;
  blurb: string;
}

interface ExperienceVendor {
  id: string;
  name: string;
  coverImage: Array<{ url: string; thumbnails?: { large?: { url: string } } }> | null;
  blurb: string;
  viableDinnerVendors: string[];
}

interface CachedVendors {
  dinnerVendors: DinnerVendor[];
  experienceVendors: ExperienceVendor[];
}

const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

async function getVendorsForPrecinct(precinct: string): Promise<CachedVendors> {
  const cacheKey = `vendors:${precinct}`;

  // Check cache first
  const cached = getFromCache<CachedVendors>(cacheKey);
  if (cached) {
    console.log(`Cache hit for precinct: ${precinct}`);
    return cached;
  }

  console.log(`Cache miss for precinct: ${precinct}, fetching from Airtable...`);

  // Fetch from Airtable
  const [dinnerRecords, experienceRecords] = await Promise.all([
    base('Dinner Vendors')
      .select({
        filterByFormula: `{Area} = "${precinct}"`,
      })
      .all(),
    base('Experience Vendors')
      .select({
        filterByFormula: `{Area} = "${precinct}"`,
      })
      .all(),
  ]);

  const vendors: CachedVendors = {
    dinnerVendors: dinnerRecords.map((record) => ({
      id: record.id,
      name: record.fields['Vendor name'] as string,
      coverImage: record.fields['Cover Image'] as Array<{ url: string; thumbnails?: { large?: { url: string } } }> | null,
      blurb: record.fields['Dinner blurb'] as string,
    })),
    experienceVendors: experienceRecords.map((record) => ({
      id: record.id,
      name: record.fields['Vendor name'] as string,
      coverImage: record.fields['Cover Image'] as Array<{ url: string; thumbnails?: { large?: { url: string } } }> | null,
      blurb: record.fields['Experience blurb'] as string,
      viableDinnerVendors: (record.fields['Viable Dinner Vendor'] as string[]) || [],
    })),
  };

  // Store in cache
  setInCache(cacheKey, vendors, CACHE_TTL);

  return vendors;
}

// GET: Fetch a claim by ID and return precinct + matching vendors
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Always fetch claim fresh (user-specific data)
    const claimRecord = await base('Claims').find(id);
    const precinct = claimRecord.fields['Selected Precinct'] as string;

    if (!precinct) {
      return NextResponse.json(
        { error: 'No precinct selected for this claim' },
        { status: 400 }
      );
    }

    // Get vendors (from cache or Airtable)
    const vendors = await getVendorsForPrecinct(precinct);

    return NextResponse.json({
      claim: {
        id: claimRecord.id,
        precinct,
        selectedDinner: claimRecord.fields['Selected Dinner'],
        selectedExperience: claimRecord.fields['Selected Experience'],
      },
      ...vendors,
    });
  } catch (error) {
    console.error('Error fetching claim:', error);
    return NextResponse.json(
      { error: 'Failed to fetch claim data' },
      { status: 500 }
    );
  }
}

// PATCH: Update claim with selected dinner and experience
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { selectedDinner, selectedExperience } = body;

    if (!selectedDinner || !selectedExperience) {
      return NextResponse.json(
        { error: 'Both dinner and experience must be selected' },
        { status: 400 }
      );
    }

    // Update the claim record with linked record IDs
    const updatedRecord = await base('Claims').update(id, {
      'Selected Dinner': [selectedDinner],
      'Selected Experience': [selectedExperience],
    });

    return NextResponse.json({
      success: true,
      claim: {
        id: updatedRecord.id,
        selectedDinner: updatedRecord.fields['Selected Dinner'],
        selectedExperience: updatedRecord.fields['Selected Experience'],
      },
    });
  } catch (error) {
    console.error('Error updating claim:', error);
    return NextResponse.json(
      { error: 'Failed to update claim' },
      { status: 500 }
    );
  }
}
