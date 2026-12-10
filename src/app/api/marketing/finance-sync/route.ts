import { NextResponse } from 'next/server';
import { executeDailyFinanceSync } from '@/services/marketing-store.server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { state, postedEntries, postedLines } = executeDailyFinanceSync({
      store_id: String(body.store_id ?? 'STORE-TPE-001'),
      reference_time: String(body.reference_time ?? '2026-12-09T16:30:00'),
    });

    return NextResponse.json({
      state,
      posted_entries: postedEntries,
      posted_lines: postedLines,
      message: `已成功拋轉 ${postedEntries.length} 張借貸平衡會計傳票至財務會計模組（journal_entries / journal_entry_lines）`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '拋轉財務分錄失敗' },
      { status: 400 },
    );
  }
}
