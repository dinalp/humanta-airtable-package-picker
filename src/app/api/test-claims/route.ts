import { NextResponse } from 'next/server';
import base from '@/lib/airtable';

export async function GET() {
  try {
    const records = await base('Claims')
      .select({ maxRecords: 3 })
      .firstPage();

    return NextResponse.json({
      claims: records.map((record) => ({
        id: record.id,
        fields: record.fields,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
