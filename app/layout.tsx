import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Noto_Sans_SC } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import "./globals.css";

// Google Tag Manager container. The ID is public (it shows in page source).
// Empty = GTM is off (local and preview builds).
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "";

const nowstalgic = localFont({
  src: [
    { path: "../public/fonts/Nowstalgic-Light.otf", weight: "300" },
    { path: "../public/fonts/Nowstalgic-Regular.otf", weight: "400" },
    { path: "../public/fonts/Nowstalgic-Medium.otf", weight: "500" },
    { path: "../public/fonts/Nowstalgic-Semibold.otf", weight: "600" },
    { path: "../public/fonts/Nowstalgic-Bold.otf", weight: "700" },
    { path: "../public/fonts/Nowstalgic-Black.otf", weight: "900" },
  ],
  variable: "--font-nowstalgic",
  display: "swap",
});

const gtAmerica = localFont({
  src: [
    { path: "../public/fonts/GT-America-Thin.otf", weight: "100" },
    { path: "../public/fonts/GT-America-Light.otf", weight: "300" },
    { path: "../public/fonts/GT-America-Regular.otf", weight: "400" },
    { path: "../public/fonts/GT-America-Medium.otf", weight: "500" },
    // No semibold in GT-America — 600 resolves to Bold via browser fallback
    { path: "../public/fonts/GT-America-Bold.otf", weight: "700" },
    { path: "../public/fonts/GT-America-Black.otf", weight: "900" },
  ],
  variable: "--font-gt-america",
  display: "swap",
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  subsets: ["latin"],
  display: "swap",
});

const kaitiSCBlack = localFont({
  src: "../public/fonts/KaitiSC-Black-subset.otf",
  weight: "900",
  variable: "--font-kaiti-sc-black",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f4f5f5",
};

export const metadata: Metadata = {
  title: "Rhythm",
  description: "A community-wide commitment to building healthy rhythms across three dimensions.",
  manifest: "/manifest.json",
  appleWebApp: {
    title: "Rhythm",
    statusBarStyle: "default",
    capable: true,
    startupImage: [
      {
        url: "/splash/splash-1290x2796.png",
        media:
          "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/splash/splash-1179x2556.png",
        media:
          "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/splash/splash-1170x2532.png",
        media:
          "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/splash/splash-1125x2436.png",
        media:
          "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/splash/splash-828x1792.png",
        media:
          "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)",
      },
      {
        url: "/splash/splash-750x1334.png",
        media:
          "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)",
      },
      {
        url: "/splash/splash-2048x2732.png",
        media:
          "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)",
      },
      {
        url: "/splash/splash-1536x2048.png",
        media:
          "(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2)",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${nowstalgic.variable} ${gtAmerica.variable} ${notoSansSC.variable} ${kaitiSCBlack.variable} h-full antialiased`}
    >
      <head />
      <body className="min-h-full">
        {GTM_ID && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        {GTM_ID && (
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
          </Script>
        )}
        <div className="flex min-h-dvh flex-col">{children}</div>
        <Analytics />
      </body>
    </html>
  );
}
