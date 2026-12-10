'use client';

import React from 'react';
import type {
  DailyFinanceSyncSummary,
  JournalEntryDraft,
  MarketingErpState,
} from '@/types/marketing-ui';
import { CheckCircleIcon, DownloadIcon, LedgerIcon } from './Icons';

interface FinanceSyncPanelProps {
  state: MarketingErpState;
  summary: DailyFinanceSyncSummary;
  busy: boolean;
  onSyncDailyFinance: () => Promise<void>;
}

function JournalCard({
  title,
  subtitle,
  draft,
}: {
  title: string;
  subtitle: string;
  draft: JournalEntryDraft;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
            {subtitle} · source_type=&apos;{draft.entry.source_type}&apos;
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            draft.is_balanced
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-slate-100 text-slate-500 border border-slate-200'
          }`}
        >
          <CheckCircleIcon className="w-3.5 h-3.5" />
          {draft.is_balanced ? '借貸平衡' : '尚無金額'}
        </span>
      </div>

      <div className="p-4 flex-1">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2 pr-3 font-medium whitespace-nowrap">會計科目 (chart_of_accounts)</th>
              <th className="pb-2 pr-3 font-medium">分錄摘要</th>
              <th className="pb-2 px-2 font-medium text-right whitespace-nowrap">借方 Debit</th>
              <th className="pb-2 pl-2 font-medium text-right whitespace-nowrap">貸方 Credit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {draft.lines.map((line) => (
              <tr key={line.id}>
                <td className="py-2.5 pr-3 whitespace-nowrap">
                  <span className="font-mono font-semibold text-slate-700">
                    {line.account_code}
                  </span>{' '}
                  <span className="font-medium text-slate-900">
                    {line.account_name}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-slate-600">
                  {line.line_description}
                </td>
                <td className="py-2.5 px-2 text-right font-semibold text-slate-900 whitespace-nowrap">
                  {line.debit_amount > 0 ? `$${line.debit_amount.toFixed(2)}` : '—'}
                </td>
                <td className="py-2.5 pl-2 text-right font-semibold text-slate-900 whitespace-nowrap">
                  {line.credit_amount > 0
                    ? `$${line.credit_amount.toFixed(2)}`
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 font-bold text-slate-900 tabular-nums">
              <td colSpan={2} className="pt-2.5">
                借貸合計檢核（SUM(debit) === SUM(credit)）
              </td>
              <td className="pt-2.5 text-right text-[#0052A3]">
                ${draft.total_debit.toFixed(2)}
              </td>
              <td className="pt-2.5 text-right text-[#0052A3]">
                ${draft.total_credit.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export function FinanceSyncPanel({
  state,
  summary,
  busy,
  onSyncDailyFinance,
}: FinanceSyncPanelProps) {
  const handleExportJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      source_module: 'MARKETING',
      target_module: 'FINANCE',
      store_id: summary.store_id,
      business_date: summary.business_date,
      accounting_period_id: summary.accounting_period.id,
      daily_totals: {
        gross_sales_subtotal: summary.gross_sales_subtotal,
        total_discount_amount: summary.total_discount_amount,
        xsg_discount_amount: summary.xsg_discount_amount,
        member_promo_discount_amount: summary.member_promo_discount_amount,
        net_sales_final_amount: summary.net_sales_final_amount,
        total_scrap_qty: summary.total_scrap_qty,
        total_scrap_cost_loss: summary.total_scrap_cost_loss,
      },
      journal_entries: [
        summary.sales_journal_draft.entry,
        summary.scrap_journal_draft.entry,
      ],
      journal_entry_lines: [
        ...summary.sales_journal_draft.lines,
        ...summary.scrap_journal_draft.lines,
      ],
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `px-mart-daily-finance-sync-${summary.business_date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar & KPI Strip */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <LedgerIcon className="w-4 h-4 text-[#0052A3]" />
              每日營運數據拋轉財務會計（營收・折讓・報廢損耗自動分錄）
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              會計期間：<code className="font-mono text-slate-800">{summary.accounting_period.id}</code>（狀態：
              <span className="font-semibold text-emerald-700">
                {summary.accounting_period.period_status}
              </span>
              ）· 嚴格遵循複式簿記借貸平衡不變式。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              匯出財務對接 JSON
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onSyncDailyFinance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052A3] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#004082] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <CheckCircleIcon className="w-4 h-4" />
              {busy ? '拋轉過帳中...' : '一鍵拋轉今日分錄至財務會計模組'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 tabular-nums">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-xs font-medium text-slate-500">
              當日銷售原價總額 (subtotal)
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              NT${summary.gross_sales_subtotal.toFixed(2)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              門市 POS {summary.pos_orders_count} 筆 · 小時達{' '}
              {summary.px_go_orders_count} 筆
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
            <div className="text-xs font-medium text-amber-800">
              折扣折讓總金額 (discount)
            </div>
            <div className="text-2xl font-bold text-amber-700 mt-1">
              NT${summary.total_discount_amount.toFixed(2)}
            </div>
            <div className="text-[11px] text-amber-800/80 mt-1">
              惜食光 ${summary.xsg_discount_amount} · 會員活動 $
              {summary.member_promo_discount_amount}
            </div>
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4">
            <div className="text-xs font-medium text-[#0052A3]">
              實收淨額 (final_amount)
            </div>
            <div className="text-2xl font-bold text-[#0052A3] mt-1">
              NT${summary.net_sales_final_amount.toFixed(2)}
            </div>
            <div className="text-[11px] text-slate-600 mt-1">
              現金 ${summary.payment_breakdown.CASH} · 刷卡 $
              {summary.payment_breakdown.CREDIT_CARD} · PX Pay $
              {summary.payment_breakdown.PX_PAY}
            </div>
          </div>

          <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
            <div className="text-xs font-medium text-red-700">
              過期／破損報廢損耗 (cost_loss)
            </div>
            <div className="text-2xl font-bold text-red-600 mt-1">
              NT${summary.total_scrap_cost_loss.toFixed(2)}
            </div>
            <div className="text-[11px] text-red-700/80 mt-1">
              累計報廢 {summary.total_scrap_qty} 件（嚴格依批次進價認列）
            </div>
          </div>
        </div>
      </section>

      {/* Auto-generated Double-Entry Journal Previews */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <JournalCard
          title="自動生成傳票 #1：每日銷貨收入與促銷折讓分錄"
          subtitle={summary.sales_journal_draft.entry.voucher_no}
          draft={summary.sales_journal_draft}
        />
        <JournalCard
          title="自動生成傳票 #2：每日生鮮過期與破損報廢損耗分錄"
          subtitle={summary.scrap_journal_draft.entry.voucher_no}
          draft={summary.scrap_journal_draft}
        />
      </div>

      {/* Posted Journal Entries + Cross-Module Event Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            財務總帳已拋轉傳票（journal_entries）
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2 font-medium">傳票號碼</th>
                  <th className="pb-2 font-medium">來源類型</th>
                  <th className="pb-2 font-medium">摘要</th>
                  <th className="pb-2 font-medium">狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.journal_entries.slice(0, 8).map((je) => (
                  <tr key={je.id} className="hover:bg-slate-50">
                    <td className="py-2 font-mono text-slate-800">
                      {je.voucher_no}
                    </td>
                    <td className="py-2">
                      <span
                        className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          je.source_type === 'SCRAP'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-blue-50 text-[#0052A3] border border-blue-200'
                        }`}
                      >
                        {je.source_type}
                      </span>
                    </td>
                    <td className="py-2 text-slate-700">{je.description}</td>
                    <td className="py-2">
                      <span className="inline-flex rounded bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold">
                        {je.posting_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            跨模組事件拋轉日誌（Production / Finance / HR Hooks）
          </h3>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {state.cross_module_logs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        log.target_module === 'FINANCE'
                          ? 'bg-blue-100 text-[#0052A3]'
                          : log.target_module === 'PRODUCTION'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      MARKETING → {log.target_module}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {log.action}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {log.timestamp.slice(11, 19)}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">{log.payload_summary}</p>
                <div className="text-[10px] font-mono text-slate-500 mt-1">
                  目標資料表：{log.target_tables.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
