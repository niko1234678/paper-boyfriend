import type { Metadata } from "next";
import { Inspector } from "react-dev-inspector";
import "./globals.css";

export const metadata: Metadata = {
  title: "虚拟男友 | 你的专属陪伴",
  description: "选择一个你喜欢的虚拟男友，开始属于你们的甜蜜对话。温柔学长、阳光学弟、暖心程序员…总有一款适合你。",
  keywords: ["虚拟男友", "AI男友", "聊天", "陪伴", "恋爱"],
  openGraph: {
    title: "虚拟男友 · 专属陪伴",
    description: "选择一个你喜欢的虚拟男友，开启甜蜜聊天之旅 ❤️",
    locale: "zh_CN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === "DEV";

  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {isDev && <Inspector />}
        <main className="min-h-screen bg-gradient-to-b from-pink-50 to-white">
          {children}
        </main>
      </body>
    </html>
  );
}