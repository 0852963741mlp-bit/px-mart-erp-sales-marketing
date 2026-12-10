import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '全聯 ERP — 銷售與行銷管理模組（POS・小時達・惜食光）',
  description:
    '全聯福利中心管理資訊系統專題：門市 FEFO 調撥上架、惜食光即期動態定價、會員促銷、模擬 POS／小時達結帳、商品報廢單與財務會計分錄拋轉。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
