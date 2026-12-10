import { NextResponse } from 'next/server';
import { getMarketingState } from '@/services/marketing-store.server';

export async function GET() {
  try {
    const state = getMarketingState();
    return NextResponse.json(state);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '無法讀取行銷模組資料' },
      { status: 500 },
    );
  }
}
