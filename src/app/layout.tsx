import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { isMockOnly } from "@/lib/site-mode";
import { THEME_COLOR_DARK, THEME_COLOR_LIGHT, THEME_INIT_SCRIPT } from "@/lib/theme";
import { ThemeColorSync } from "@/components/shell/ThemeColorSync";
import { StandaloneSimSync } from "@/components/shell/StandaloneSimSync";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = new URL("https://quiz.rnhighpass.com");
const DEFAULT_TITLE = "多保命護理測驗網";
const DEFAULT_DESCRIPTION = "護理國考分章筆記與線上測驗";

export function generateMetadata(): Metadata {
  if (isMockOnly()) {
    return {
      title: "多保命 護理國考題庫",
      description: DEFAULT_DESCRIPTION,
      robots: { index: false, follow: false },
      appleWebApp: { capable: true, title: "多保命護理測驗", statusBarStyle: "default" },
    };
  }
  return {
    metadataBase: SITE_URL,
    title: {
      default: DEFAULT_TITLE,
      template: "%s｜多保命護理測驗",
    },
    description: DEFAULT_DESCRIPTION,
    openGraph: {
      siteName: "多保命護理測驗",
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      locale: "zh_TW",
      type: "website",
      url: "/",
    },
    twitter: {
      card: "summary_large_image",
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
    },
    // 從 iOS 主畫面開啟時以全螢幕 app 的樣子呈現
    appleWebApp: { capable: true, title: "多保命護理測驗", statusBarStyle: "default" },
  };
}

// viewport-fit=cover:讓頁面延伸到瀏海與 Home 指示條底下，再由各處用 env(safe-area-inset-*) 讓開。
// 加入主畫面或包成 app 後才不會上下留白條。
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR_DARK },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-page">
        <ThemeColorSync />
        <StandaloneSimSync />
        {children}
      </body>
    </html>
  );
}
