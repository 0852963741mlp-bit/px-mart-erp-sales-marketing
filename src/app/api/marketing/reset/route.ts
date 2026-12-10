import { NextResponse } from 'next/server';
import { resetMarketingState } from '@/services/marketing-store.server';

export async function POST() {
  const state = resetMarketingState();
  return NextResponse.json(state);
}
