import { NextResponse } from 'next/server';
import type {
  SalesOrderChannel,
  SalesPaymentPaymentMethod,
} from '@/types/erp';
import { executeCheckout } from '@/services/marketing-store.server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const channel: SalesOrderChannel =
      body.channel === 'PX_GO_DELIVERY' ? 'PX_GO_DELIVERY' : 'POS_STORE';
    const paymentMethod: SalesPaymentPaymentMethod = (
      ['CASH', 'CREDIT_CARD', 'PX_PAY', 'E_PAYMENT'].includes(
        body.payment_method,
      )
        ? body.payment_method
        : 'PX_PAY'
    ) as SalesPaymentPaymentMethod;

    const { state, order, orderItems, payment } = executeCheckout({
      store_id: String(body.store_id ?? 'STORE-TPE-001'),
      channel,
      member_id: body.member_id ? String(body.member_id) : null,
      payment_method: paymentMethod,
      items: Array.isArray(body.items) ? body.items : [],
      reference_time: String(body.reference_time ?? '2026-12-09T16:30:00'),
    });

    return NextResponse.json({
      state,
      order,
      order_items: orderItems,
      payment,
      message: `結帳成功！訂單 ${order.id} 實收 NT$${order.final_amount}（折讓 NT$${order.discount_amount}、贈點 ${order.earned_points} 點），已即時扣減賣場批號庫存`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '結帳失敗' },
      { status: 400 },
    );
  }
}
