import { NextResponse } from 'next/server';
import base from '@/lib/airtable';

export async function GET() {
  try {
    const dinnerVendors = await base('Dinner Vendors')
      .select({ maxRecords: 5 })
      .firstPage();

    const experienceVendors = await base('Experience Vendors')
      .select({ maxRecords: 5 })
      .firstPage();

    return NextResponse.json({
      dinnerVendors: dinnerVendors.map((r) => ({
        id: r.id,
        fields: r.fields,
      })),
      experienceVendors: experienceVendors.map((r) => ({
        id: r.id,
        fields: r.fields,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
