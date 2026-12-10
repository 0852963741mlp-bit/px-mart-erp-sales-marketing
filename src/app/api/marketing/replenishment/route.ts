import { NextResponse } from 'next/server';
import { executeFefoReplenishment } from '@/services/marketing-store.server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { state, createdRecords } = executeFefoReplenishment({
      store_id: String(body.store_id ?? 'STORE-TPE-001'),
      product_id: String(body.product_id ?? ''),
      requested_qty: Number(body.requested_qty ?? 0),
      employee_id: String(body.employee_id ?? 'EMP-003'),
      reference_time: String(body.reference_time ?? '2026-12-09T16:30:00'),
    });

    return NextResponse.json({
      state,
      created_records: createdRecords,
      message: `已完成 FEFO 先進先出調撥上架，共產生 ${createdRecords.length} 筆補貨紀錄`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'FEFO 調撥上架失敗' },
      { status: 400 },
    );
  }
}
