import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://masteratpdf.atpdev.dev"),
  alternates: {
    canonical: "/",
  },
  title: "MasterAtPDF Pro • Herramientas PDF Profesionales Online | ATP DEV",
  description: "Suite definitiva de herramientas PDF de alto rendimiento: unir, dividir, organizar, rotar, comprimir y convertir documentos con máxima privacidad en tu navegador.",
  keywords: "PDF tools, unir PDF, dividir PDF, comprimir PDF, organizar PDF, reemplazar pagina PDF, PDF a Word, Word a PDF, PDF a JPG, ATP DEV",
  authors: [{ name: "ATP DEV Ecosystem" }],
  icons: {
    icon: [
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon-48.png",
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    title: "MasterAtPDF Pro • Herramientas PDF Profesionales Online",
    description: "Suite definitiva de 24 herramientas PDF con arquitectura híbrida WebAssembly + PyMuPDF C++ y privacidad por diseño.",
    url: "https://masteratpdf.atpdev.dev",
    siteName: "MasterAtPDF Pro",
    images: [
      {
        url: "https://masteratpdf.atpdev.dev/og-image.png",
        width: 1200,
        height: 630,
        alt: "MasterAtPDF Pro — Suite de 24 Herramientas PDF Online",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MasterAtPDF Pro • Herramientas PDF Profesionales Online",
    description: "Suite definitiva de 24 herramientas PDF con arquitectura híbrida WebAssembly + PyMuPDF C++.",
    images: ["https://masteratpdf.atpdev.dev/og-image.png"],
  },
};

const rootJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": "https://masteratpdf.atpdev.dev/#webapp",
      name: "MasterAtPDF Pro",
      url: "https://masteratpdf.atpdev.dev",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any (Web Browser, Windows, macOS, Linux, Android, iOS)",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description:
        "Suite gratuita de 24 herramientas PDF online con arquitectura híbrida WebAssembly y PyMuPDF C++ para unir, dividir, comprimir, recortar, imprimir en póster, convertir a Office, cifrar con AES-256, redactar, reparar y firmar documentos PDF.",
      author: {
        "@type": "Person",
        name: "Percy Acha Taipe",
        url: "https://www.atpdev.dev/sobre-mi",
      },
      publisher: {
        "@type": "Organization",
        name: "ATP DEV",
        url: "https://www.atpdev.dev",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "GTM-KGJN7SDL";
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID || "zak4lzyye9";

  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('masteratpdf_theme');
                  var root = document.documentElement;
                  if (saved === 'dark' || saved === 'light') {
                    root.classList.add(saved);
                    root.style.colorScheme = saved;
                  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                    root.classList.add('dark');
                    root.style.colorScheme = 'dark';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(rootJsonLd) }}
        />
        <Script
          id="google-consent-default"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('consent', 'default', {
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'analytics_storage': 'denied',
                'wait_for_update': 500
              });
              gtag('set', 'ads_data_redaction', true);
            `,
          }}
        />
      </head>
      <body className={`${inter.variable} antialiased min-h-screen flex flex-col bg-canvas text-ink selection:bg-brand selection:text-white`}>
        {gaId && (
          <>
            <Script
              id="masteratpdf-google-tag"
              src={
                gaId.startsWith("GTM-")
                  ? `https://www.googletagmanager.com/gtm.js?id=${gaId}`
                  : `https://www.googletagmanager.com/gtag/js?id=${gaId}`
              }
              strategy="afterInteractive"
            />
            <Script id="masteratpdf-google-tag-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                ${gaId.startsWith("G-") ? `gtag('config', '${gaId}', { page_path: window.location.pathname });` : ""}
              `}
            </Script>
          </>
        )}
        {clarityId && (
          <Script
            id="masteratpdf-clarity"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                })(window, document, "clarity", "script", "${clarityId}");
                window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
              `,
            }}
          />
        )}
        <Header />
        <main className="flex-1 w-full">
          {children}
        </main>
        <Footer />
        <CookieConsentBanner />
      </body>
    </html>
  );
}
