import { NextResponse } from 'next/server';
import salkeMetadata from '@/data/salke-metadata.json';

export async function GET() {
  return NextResponse.json({
    success: true,
    metadata: salkeMetadata,
  });
}
