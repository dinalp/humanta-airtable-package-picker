import { NextResponse } from 'next/server';
import base from '@/lib/airtable';

export async function GET() {
  try {
    // Try to fetch records from common table names to discover the structure
    const tablesToTry = ['Claims', 'Packages'];
    const results: Record<string, unknown[]> = {};

    for (const tableName of tablesToTry) {
      try {
        const records = await base(tableName)
          .select({ maxRecords: 3 })
          .firstPage();

        results[tableName] = records.map((record) => ({
          id: record.id,
          fields: record.fields,
        }));
      } catch {
        // Table doesn't exist, skip
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Connection successful!',
      tablesFound: Object.keys(results),
      sampleData: results,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
