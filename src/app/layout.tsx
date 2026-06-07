import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '备胎辅助器',
  description: '约会聊天进度追踪器 - 轻松管理你的社交情报',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
