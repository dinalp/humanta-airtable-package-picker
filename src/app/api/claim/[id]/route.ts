import { NextRequest, NextResponse } from 'next/server';
import base from '@/lib/airtable';

// GET: Fetch a claim by ID and return precinct + matching vendors
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Fetch the claim record
    const claimRecord = await base('Claims').find(id);
    const precinct = claimRecord.fields['Selected Precinct'] as string;

    if (!precinct) {
      return NextResponse.json(
        { error: 'No precinct selected for this claim' },
        { status: 400 }
      );
    }

    // Fetch dinner vendors matching precinct
    // Note: Add {Status} = "Active" filter when vendors are marked active
    const dinnerVendors = await base('Dinner Vendors')
      .select({
        filterByFormula: `{Area} = "${precinct}"`,
      })
      .all();

    // Fetch experience vendors matching precinct
    const experienceVendors = await base('Experience Vendors')
      .select({
        filterByFormula: `{Area} = "${precinct}"`,
      })
      .all();

    return NextResponse.json({
      claim: {
        id: claimRecord.id,
        precinct,
        selectedDinner: claimRecord.fields['Selected Dinner'],
        selectedExperience: claimRecord.fields['Selected Experience'],
      },
      dinnerVendors: dinnerVendors.map((record) => ({
        id: record.id,
        name: record.fields['Vendor name'] as string,
        coverImage: record.fields['Cover Image'] as Array<{ url: string; thumbnails?: { large?: { url: string } } }>,
        blurb: record.fields['Dinner blurb'] as string,
      })),
      experienceVendors: experienceVendors.map((record) => ({
        id: record.id,
        name: record.fields['Vendor name'] as string,
        coverImage: record.fields['Cover Image'] as Array<{ url: string; thumbnails?: { large?: { url: string } } }>,
        blurb: record.fields['Experience blurb'] as string,
        viableDinnerVendors: (record.fields['Viable Dinner Vendor'] as string[]) || [],
      })),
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
