'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  PromotionPromoType,
  SalesOrderChannel,
  SalesPaymentPaymentMethod,
} from '@/types/erp';
import type {
  CartDraftItem,
  MarketingErpState,
} from '@/types/marketing-ui';
import {
  apiApplyXsgTag,
  apiCreatePromotion,
  apiRequestFefoReplenishment,
  apiResetDemoData,
  apiSubmitCheckout,
  apiSubmitScrap,
  apiSyncDailyFinance,
  apiTogglePromotion,
  buildDailyFinanceSummary,
  buildEnrichedStockList,
  calculateCartPricing,
  fetchMarketingState,
} from '@/services/marketing.service';

export type MarketingTab = 'replenishment' | 'promotions' | 'pos' | 'finance';

export interface StoreClockOption {
  label: string;
  sublabel: string;
  iso: string;
}

export const STORE_CLOCK_PRESETS: StoreClockOption[] = [
  {
    label: '10:00 早班',
    sublabel: '當日到期品剩 13h（8 折區間）',
    iso: '2026-12-09T10:00:00',
  },
  {
    label: '16:30 惜食光尖峰',
    sublabel: '當日品 ≤ 8h（6 折）/ 次日品 8~24h（8 折）',
    iso: '2026-12-09T16:30:00',
  },
  {
    label: '23:15 打烊清點',
    sublabel: '當日未售出全數逾效期（轉報廢）',
    iso: '2026-12-09T23:15:00',
  },
];

export interface ScrapPrefill {
  product_id: string;
  batch_id: string;
  max_qty: number;
  reason: string;
}

export function useMarketingErp() {
  const [state, setState] = useState<MarketingErpState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<MarketingTab>('promotions');
  const [referenceTime, setReferenceTime] = useState<string>(
    STORE_CLOCK_PRESETS[1].iso,
  );
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // POS / PX Go Cart State
  const [channel, setChannel] = useState<SalesOrderChannel>('POS_STORE');
  const [memberId, setMemberId] = useState<string>('MEM-880123');
  const [paymentMethod, setPaymentMethod] =
    useState<SalesPaymentPaymentMethod>('PX_PAY');
  const [cartItems, setCartItems] = useState<CartDraftItem[]>([]);
  const [scrapPrefill, setScrapPrefill] = useState<ScrapPrefill | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshState = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchMarketingState();
      setState(data);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : '載入資料失敗',
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const salesFloorStock = useMemo(() => {
    if (!state) return [];
    return buildEnrichedStockList(
      state.inventory,
      state.product_batches,
      state.products,
      state.promotions,
      referenceTime,
      'SALES_FLOOR',
    );
  }, [state, referenceTime]);

  const warehouseStock = useMemo(() => {
    if (!state) return [];
    return buildEnrichedStockList(
      state.inventory,
      state.product_batches,
      state.products,
      state.promotions,
      referenceTime,
      'WAREHOUSE',
    );
  }, [state, referenceTime]);

  const cartPricing = useMemo(() => {
    if (!state) {
      return {
        items: [],
        subtotal_amount: 0,
        discount_amount: 0,
        final_amount: 0,
        earned_points: 0,
        points_multiplier: 1,
        points_promo_name: null,
        hasExpiredItem: false,
      };
    }
    return calculateCartPricing(
      cartItems,
      state.promotions,
      state.product_batches,
      state.products,
      memberId.trim() ? memberId.trim() : null,
      referenceTime,
    );
  }, [state, cartItems, memberId, referenceTime]);

  const dailyFinanceSummary = useMemo(() => {
    if (!state) return null;
    return buildDailyFinanceSummary(state);
  }, [state]);

  // Cart manipulation
  const addToCart = useCallback(
    (productId: string, batchId: string, maxStock: number) => {
      setCartItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.product_id === productId && i.batch_id === batchId,
        );
        if (idx >= 0) {
          const nextQty = Math.min(maxStock, prev[idx].quantity + 1);
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: nextQty };
          return next;
        }
        return [...prev, { product_id: productId, batch_id: batchId, quantity: 1 }];
      });
    },
    [],
  );

  const updateCartQty = useCallback(
    (batchId: string, quantity: number, maxStock: number) => {
      setCartItems((prev) => {
        if (quantity <= 0) {
          return prev.filter((i) => i.batch_id !== batchId);
        }
        const bounded = Math.min(maxStock, quantity);
        return prev.map((i) =>
          i.batch_id === batchId ? { ...i, quantity: bounded } : i,
        );
      });
    },
    [],
  );

  const clearCart = useCallback(() => setCartItems([]), []);

  const jumpToScrap = useCallback((prefill: ScrapPrefill) => {
    setScrapPrefill(prefill);
    setActiveTab('pos');
  }, []);

  // Mutation Actions
  const handleFefoReplenish = useCallback(
    async (productId: string, requestedQty: number, employeeId: string) => {
      if (!state) return;
      try {
        setBusy(true);
        const res = await apiRequestFefoReplenishment({
          store_id: state.store_id,
          product_id: productId,
          requested_qty: requestedQty,
          employee_id: employeeId,
          reference_time: referenceTime,
        });
        setState(res.state);
        showToast('success', res.message);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : '調撥失敗');
      } finally {
        setBusy(false);
      }
    },
    [state, referenceTime, showToast],
  );

  const handleApplyXsgTag = useCallback(
    async (batchIds: string[], discountRate: 0.6 | 0.8) => {
      try {
        setBusy(true);
        const res = await apiApplyXsgTag({
          batch_ids: batchIds,
          discount_rate: discountRate,
          reference_time: referenceTime,
        });
        setState(res.state);
        showToast('success', res.message);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : '套用標籤失敗');
      } finally {
        setBusy(false);
      }
    },
    [referenceTime, showToast],
  );

  const handleCreatePromotion = useCallback(
    async (input: {
      name: string;
      promo_type: PromotionPromoType;
      discount_value: number;
      target_condition: string;
      start_date: string;
      end_date: string;
    }) => {
      try {
        setBusy(true);
        const res = await apiCreatePromotion(input);
        setState(res.state);
        showToast('success', res.message);
        return true;
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : '新增促銷失敗');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [showToast],
  );

  const handleTogglePromotion = useCallback(
    async (id: string, isActive: boolean) => {
      try {
        setBusy(true);
        const res = await apiTogglePromotion({ id, is_active: isActive });
        setState(res.state);
        showToast('success', res.message);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : '更新失敗');
      } finally {
        setBusy(false);
      }
    },
    [showToast],
  );

  const handleCheckout = useCallback(async () => {
    if (!state || cartItems.length === 0) return;
    try {
      setBusy(true);
      const res = await apiSubmitCheckout({
        store_id: state.store_id,
        channel,
        member_id: memberId.trim() ? memberId.trim() : null,
        payment_method: paymentMethod,
        items: cartItems,
        reference_time: referenceTime,
      });
      setState(res.state);
      setCartItems([]);
      showToast('success', res.message);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '結帳失敗');
    } finally {
      setBusy(false);
    }
  }, [state, cartItems, channel, memberId, paymentMethod, referenceTime, showToast]);

  const handleSubmitScrap = useCallback(
    async (input: {
      product_id: string;
      batch_id: string;
      scrap_qty: number;
      reason: string;
    }) => {
      if (!state) return false;
      try {
        setBusy(true);
        const res = await apiSubmitScrap({
          store_id: state.store_id,
          ...input,
          reference_time: referenceTime,
        });
        setState(res.state);
        setScrapPrefill(null);
        // Remove scrapped batch from cart if present
        setCartItems((prev) => prev.filter((c) => c.batch_id !== input.batch_id));
        showToast('success', res.message);
        return true;
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : '開立報廢單失敗');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [state, referenceTime, showToast],
  );

  const handleSyncDailyFinance = useCallback(async () => {
    if (!state) return;
    try {
      setBusy(true);
      const res = await apiSyncDailyFinance({
        store_id: state.store_id,
        reference_time: referenceTime,
      });
      setState(res.state);
      showToast('success', res.message);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '拋轉財務失敗');
    } finally {
      setBusy(false);
    }
  }, [state, referenceTime, showToast]);

  const handleResetDemo = useCallback(async () => {
    try {
      setBusy(true);
      const fresh = await apiResetDemoData();
      setState(fresh);
      setCartItems([]);
      setScrapPrefill(null);
      setReferenceTime(STORE_CLOCK_PRESETS[1].iso);
      showToast('success', '已重置所有全聯門市示範資料至初始狀態');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '重置失敗');
    } finally {
      setBusy(false);
    }
  }, [showToast]);

  return {
    state,
    loading,
    busy,
    activeTab,
    setActiveTab,
    referenceTime,
    setReferenceTime,
    toast,
    setToast,
    salesFloorStock,
    warehouseStock,
    channel,
    setChannel,
    memberId,
    setMemberId,
    paymentMethod,
    setPaymentMethod,
    cartItems,
    cartPricing,
    addToCart,
    updateCartQty,
    clearCart,
    scrapPrefill,
    setScrapPrefill,
    jumpToScrap,
    dailyFinanceSummary,
    handleFefoReplenish,
    handleApplyXsgTag,
    handleCreatePromotion,
    handleTogglePromotion,
    handleCheckout,
    handleSubmitScrap,
    handleSyncDailyFinance,
    handleResetDemo,
  };
}
