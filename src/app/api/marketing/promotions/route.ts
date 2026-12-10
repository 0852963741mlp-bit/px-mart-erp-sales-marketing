import { NextResponse } from 'next/server';
import type { PromotionPromoType } from '@/types/erp';
import {
  executeApplyXsgTag,
  executeCreatePromotion,
  executeTogglePromotion,
} from '@/services/marketing-store.server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.mode === 'APPLY_XSG_TAG') {
      const batchIds: string[] = Array.isArray(body.batch_ids)
        ? body.batch_ids.map(String)
        : [];
      const discountRate: 0.6 | 0.8 = body.discount_rate === 0.6 ? 0.6 : 0.8;
      if (batchIds.length === 0) {
        return NextResponse.json(
          { error: '請選擇至少一個即期批號套用惜食光標籤' },
          { status: 400 },
        );
      }
      const { state, promo } = executeApplyXsgTag({
        batch_ids: batchIds,
        discount_rate: discountRate,
        reference_time: String(body.reference_time ?? '2026-12-09T16:30:00'),
      });
      return NextResponse.json({
        state,
        promo,
        message: `已為 ${batchIds.length} 個生鮮批號一鍵套用「${promo.name}」電子促銷標籤`,
      });
    }

    const promoType = String(body.promo_type ?? 'DISCOUNT_RATE') as PromotionPromoType;
    if (!['DISCOUNT_RATE', 'BOGO', 'POINTS_MULTIPLIER'].includes(promoType)) {
      return NextResponse.json(
        { error: '促銷類型必須為 DISCOUNT_RATE / BOGO / POINTS_MULTIPLIER' },
        { status: 400 },
      );
    }

    const { state, promo } = executeCreatePromotion({
      name: String(body.name ?? ''),
      promo_type: promoType,
      discount_value: Number(body.discount_value ?? 0.8),
      target_condition: String(body.target_condition ?? ''),
      start_date: String(body.start_date ?? '2026-12-09 00:00:00'),
      end_date: String(body.end_date ?? '2026-12-31 23:59:59'),
    });

    return NextResponse.json({
      state,
      promo,
      message: `已建立促銷活動「${promo.name}」(${promo.id})`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '促銷活動操作失敗' },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id ?? '');
    const isActive = Boolean(body.is_active);
    const state = executeTogglePromotion(id, isActive);
    return NextResponse.json({
      state,
      message: `促銷活動 ${id} 已${isActive ? '啟用' : '停用'}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '更新促銷狀態失敗' },
      { status: 400 },
    );
  }
}
