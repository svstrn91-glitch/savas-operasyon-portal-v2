import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import salkeMetadata from '@/data/salke-metadata.json';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Oturum doğrulanamadı. Lütfen yeniden giriş yapın.' },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      supabaseConfigured: Boolean(getSupabaseAdmin()),
      metadata: {
        personnel: salkeMetadata.personnel || [],
        companies: salkeMetadata.companies || [],
        cities: salkeMetadata.cities || [],
        suppliers: salkeMetadata.suppliers || [],
      },
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    }
  );
}
