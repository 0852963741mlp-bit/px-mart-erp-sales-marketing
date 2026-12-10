import { NextResponse } from 'next/server';
import { executeScrapRecord } from '@/services/marketing-store.server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { state, scrap } = executeScrapRecord({
      store_id: String(body.store_id ?? 'STORE-TPE-001'),
      product_id: String(body.product_id ?? ''),
      batch_id: String(body.batch_id ?? ''),
      scrap_qty: Number(body.scrap_qty ?? 0),
      reason: String(body.reason ?? ''),
      reference_time: String(body.reference_time ?? '2026-12-09T16:30:00'),
    });

    return NextResponse.json({
      state,
      scrap,
      message: `報廢單 ${scrap.id} 已建立！已扣減庫存 ${scrap.scrap_qty} 件，依進價認列成本損失 NT$${scrap.cost_loss}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '建立報廢單失敗' },
      { status: 400 },
    );
  }
}
