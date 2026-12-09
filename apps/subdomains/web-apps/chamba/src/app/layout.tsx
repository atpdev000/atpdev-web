import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#0b0f19",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};
import { Outfit, Public_Sans, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import {
  ShieldCheck, PlusCircle, Scale, Cookie,
  Mail, Lock, Building2, BookOpen, FileCheck2
} from "lucide-react";
import { HeaderNav } from "@/components/HeaderNav";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { ChambaThemeListener } from "@/components/ChambaThemeListener";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { getSubdomainConfig } from "@atpdev/database";
import { SITE_URL } from "@/lib/siteConfig";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

function getPeruYear(): number {
  try {
    return Number(
      new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", year: "numeric" }).format(new Date())
    );
  } catch {
    return new Date().getFullYear();
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const currentYear = getPeruYear();
  const config = getSubdomainConfig("chamba");
  const rawDbTitle = config.seo?.meta_title || "";
  const defaultTitle =
    rawDbTitle && !/chamba\s*pro/i.test(rawDbTitle)
      ? rawDbTitle
      : `ConvocatoriasPE — Convocatorias Perú CAS ${currentYear} y Empleos del Estado`;
  const rawDbDesc = config.seo?.meta_description || "";
  const defaultDescription =
    rawDbDesc && !/chamba\s*pro/i.test(rawDbDesc)
      ? rawDbDesc
      : `ConvocatoriasPE: convocatorias de trabajo en Perú ${currentYear} — plazas CAS 1057, D.L. 728, prácticas, sector privado y empleo remoto. Bases oficiales en PDF y alertas diarias.`;
  const customKeywords = Array.isArray(config.seo?.keywords) && config.seo.keywords.length > 0
    ? config.seo.keywords
    : [];
  const rawAdsense = config.monetization?.adsense_client_id?.trim();
  const validAdsense =
    rawAdsense && !rawAdsense.includes("0000000000")
      ? rawAdsense.startsWith("ca-")
        ? rawAdsense
        : `ca-${rawAdsense}`
      : process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-5414009811868137";
  const gscToken =
    config.seo?.google_search_console_token ||
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: defaultTitle,
      template: "%s | ConvocatoriasPE",
    },
    description: defaultDescription,
    keywords: [
      ...new Set([
        ...customKeywords,
        "convocatoriaspe",
        "convocatoriaspe.com",
        "convocatorias peru",
        "chamba",
        "chamba peru",
        "empleos",
        "empleos peru",
        "trabajo",
        "trabajo peru",
        "bolsa de trabajo",
        "convocatorias de trabajo",
        `convocatorias de trabajo ${currentYear}`,
        "trabajo en el estado",
        `convocatorias cas ${currentYear}`,
        "portal de empleo peru",
        "servir convocatorias",
        "sunat empleos",
        "minedu convocatorias",
        "essalud convocatorias",
        "empleos lima",
        "trabajo lima",
        "trabajo remoto peru",
        "ofertas laborales peru",
      ]),
    ],
    alternates: {
      types: {
        "application/rss+xml": `${SITE_URL}/rss.xml`,
      },
    },
    icons: {
      icon: [
        { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      shortcut: "/favicon-48.png",
      apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    },
    openGraph: {
      title: defaultTitle,
      description: defaultDescription,
      url: SITE_URL,
      siteName: "ConvocatoriasPE",
      locale: "es_PE",
      type: "website",
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `ConvocatoriasPE — Convocatorias Perú CAS ${currentYear} y Empleos del Estado`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDescription,
      images: [`${SITE_URL}/opengraph-image`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    other: {
      "google-adsense-account": validAdsense,
    },
    ...(gscToken || process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? {
        verification: {
          ...(gscToken ? { google: gscToken } : {}),
          ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
            ? {
              other: {
                "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION,
              },
            }
            : {}),
        },
      }
      : {}),
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = getSubdomainConfig("chamba");
  const theme = config.theme || ({} as Record<string, string | undefined>);
  const adsenseEnabled =
    process.env.NEXT_PUBLIC_ENABLE_CHAMBA_ADSENSE === "true" &&
    config.modules?.adsense_enabled !== false &&
    config.monetization?.adsense_enabled !== false;
  const rawDbAdsense = config.monetization?.adsense_client_id?.trim();
  const validDbAdsense =
    rawDbAdsense && !rawDbAdsense.includes("0000000000")
      ? rawDbAdsense.startsWith("ca-")
        ? rawDbAdsense
        : `ca-${rawDbAdsense}`
      : "";
  const adsenseId =
    validDbAdsense ||
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    "ca-pub-5414009811868137";
  const adSlotsConfig = {
    enabled: adsenseEnabled,
    clientId: adsenseId,
    slots: {
      leaderboard:
        config.monetization?.adsense_slot_header ||
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_HEADER ||
        "",
      "in-feed":
        config.monetization?.adsense_slot_incontent ||
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_INCONTENT ||
        "",
      sidebar:
        config.monetization?.adsense_slot_sidebar ||
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR ||
        "",
      billboard:
        config.monetization?.adsense_slot_footer ||
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER ||
        "",
    },
  };
  const gaId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    "GTM-NTNBL2SV";
  const clarityId =
    process.env.NEXT_PUBLIC_CLARITY_ID ||
    "zpfpmmxy5k";
  const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const accentHex = theme.accent_color || theme.primary_color || "#10b981";
  const neonThickness = theme.neon_thickness || "4px";
  const neonGlow = neonThickness === "2px" ? "10px" : neonThickness === "4px" ? "18px" : neonThickness === "6px" ? "26px" : "36px";
  const radiusScale = theme.radius_scale === 'none' ? '0px' : theme.radius_scale === 'small' ? '0.375rem' : theme.radius_scale === 'medium' ? '1rem' : '9999px';

  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${theme.theme_mode === 'light' ? 'light' : 'dark'} ${outfit.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        {/* Core Web Vitals Resource Hints */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />

        {/* Dynamic Subdomain Theme Custom Properties */}
        <style dangerouslySetInnerHTML={{
          __html: `
            :root {
              --accent-emerald: ${accentHex};
              --accent-primary: ${accentHex};
              --primary: ${accentHex};
              --secondary: ${theme.secondary_color || '#0f172a'};
              --tertiary: ${theme.tertiary_color || '#1e293b'};
              --neutral: ${theme.neutral_color || '#64748b'};
              --neon-thickness: ${neonThickness};
              --neon-glow: ${neonGlow};
              --radius-scale: ${radiusScale};
              ${theme.font_headline && !['Space Grotesk', 'Outfit'].includes(theme.font_headline) ? `--font-space: "${theme.font_headline}", sans-serif; --font-heading: "${theme.font_headline}", sans-serif;` : ''}
              ${theme.font_body && !['Inter', 'Public Sans'].includes(theme.font_body) ? `--font-inter: "${theme.font_body}", sans-serif; --font-body: "${theme.font_body}", sans-serif;` : ''}
              ${theme.font_label && theme.font_label !== 'IBM Plex Mono' ? `--font-mono: "${theme.font_label}", monospace; --font-label: "${theme.font_label}", monospace;` : ''}
            }
          `
        }} />
        {/* Dynamically Load Google Fonts only if customized outside standard next/font bundle */}
        {(() => {
          const defaultFonts = ['Space Grotesk', 'Inter', 'IBM Plex Mono'];
          const customFonts = [theme.font_headline, theme.font_body, theme.font_label]
            .filter((f): f is string => Boolean(f) && !defaultFonts.includes(f as string));
          if (customFonts.length === 0) return null;
          return (
            <link
              rel="stylesheet"
              href={`https://fonts.googleapis.com/css2?${customFonts.map((f: string) => `family=${f.replace(/ /g, '+')}:wght@400;500;600;700;800;900`).join('&')}&display=swap`}
            />
          );
        })()}

        {/* Google Sitelinks Searchbox & WebSite Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "ConvocatoriasPE",
              alternateName: ["Convocatorias Perú", "convocatoriaspe.com", "ConvocatoriasPE.com"],
              url: SITE_URL,
              description: "ConvocatoriasPE: buscador de convocatorias CAS 1057, D.L. 728, 276 y sector privado en Perú con enlace directo a fuentes oficiales.",
              inLanguage: "es-PE",
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: `${SITE_URL}/empleos?q={search_term_string}`,
                },
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
        {/* Organization & Google Business Profile Schema (E-E-A-T, Local SEO & Knowledge Graph) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": ["Organization", "EmploymentAgency"],
              name: "ConvocatoriasPE",
              alternateName: ["Convocatorias Perú", "convocatoriaspe.com", "Convocatorias Perú Oficial"],
              legalName: "ATP DEV",
              url: SITE_URL,
              logo: `${SITE_URL}/icon-192.png`,
              image: `${SITE_URL}/opengraph-image`,
              description: "ConvocatoriasPE es la plataforma de difusión de convocatorias CAS 1057, D.L. 728, D.L. 276, Ley 30057 y empleos en el Perú con descarga directa de bases oficiales en PDF y enlaces institucionales verificados.",
              areaServed: {
                "@type": "Country",
                name: "Perú",
                sameAs: "https://es.wikipedia.org/wiki/Per%C3%BA"
              },
              address: {
                "@type": "PostalAddress",
                addressLocality: "Lima",
                addressRegion: "Lima",
                addressCountry: "PE",
              },
              sameAs: [
                "https://atpdev.dev",
                "https://t.me/convocatoriaspe",
                "https://whatsapp.com/channel/0029Vb8z5GfAe5Vx0CFY7H32",
              ],
              knowsAbout: [
                "Convocatorias CAS 1057",
                "Bases Oficiales de Convocatorias en PDF",
                "SERVIR Talento Perú",
                "Empleos en el Estado Peruano",
                "Convocatorias D.L. 728 y D.L. 276",
                "Prácticas Preprofesionales y Profesionales en el Estado"
              ],
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                name: "Servicios de Empleo y Convocatorias Oficiales en Perú",
                itemListElement: [
                  {
                    "@type": "Offer",
                    itemOffered: {
                      "@type": "Service",
                      name: "Buscador de Convocatorias CAS 1057, 728 y 276 con Bases Oficiales en PDF",
                      url: `${SITE_URL}/empleos`
                    }
                  },
                  {
                    "@type": "Offer",
                    itemOffered: {
                      "@type": "Service",
                      name: "Directorio de Portales Oficiales de Entidades del Estado Peruano",
                      url: `${SITE_URL}/organizaciones`
                    }
                  },
                  {
                    "@type": "Offer",
                    itemOffered: {
                      "@type": "Service",
                      name: "Publicación Gratuita de Ofertas de Empleo y Convocatorias",
                      url: `${SITE_URL}/publicar-empleo`
                    }
                  }
                ]
              },
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                email: "contacto@atpdev.dev",
                areaServed: "PE",
                availableLanguage: ["Spanish"],
              },
            }),
          }}
        />
      </head>
      <body
        suppressHydrationWarning={true}
        className="bg-[#f7f8fa] dark:bg-[#090e1a] text-slate-900 dark:text-slate-50 antialiased transition-colors"
      >
        {/* Anti-Extension Hydration Sanitizer: elimina atributos inyectados por extensiones del navegador (Bitdefender, UrbanVPN, LastPass, etc.) antes de la hidratación de React */}
        <Script
          id="anti-extension-hydration"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var badAttrs = ['bis_skin_checked', 'bis_register', 'cz-shortcut-listen', 'fdprocessedid'];
                function sanitize(el) {
                  if (!el || el.nodeType !== 1) return;
                  for (var i = 0; i < badAttrs.length; i++) {
                    if (el.hasAttribute(badAttrs[i])) el.removeAttribute(badAttrs[i]);
                  }
                  var attrs = el.attributes;
                  if (attrs) {
                    for (var j = attrs.length - 1; j >= 0; j--) {
                      var n = attrs[j].name;
                      if (n.indexOf('__processed_') === 0 || n.indexOf('bis_') === 0) {
                        el.removeAttribute(n);
                      }
                    }
                  }
                }
                if (typeof document !== 'undefined') {
                  sanitize(document.body);
                  var all = document.querySelectorAll('*');
                  for (var k = 0; k < all.length; k++) sanitize(all[k]);
                  try {
                    var obs = new MutationObserver(function(muts) {
                      for (var m = 0; m < muts.length; m++) {
                        var mut = muts[m];
                        if (mut.type === 'attributes') sanitize(mut.target);
                        else if (mut.type === 'childList') {
                          for (var p = 0; p < mut.addedNodes.length; p++) sanitize(mut.addedNodes[p]);
                        }
                      }
                    });
                    obs.observe(document.documentElement, { attributes: true, childList: true, subtree: true });
                    setTimeout(function() { try { obs.disconnect(); } catch (e) {} }, 3500);
                  } catch (e) {}
                }
              })();
            `
          }}
        />
        {/* Google Consent Mode v2 Default Signals (AdSense & GA4 Compliance) */}
        <Script
          id="google-consent-mode-default"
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
            `
          }}
        />

        {/* Google Analytics 4 (GA4) & Google Tag (GTM) */}
        {gaId && (
          <>
            <Script
              id="google-tags-loader"
              src={
                gaId.startsWith('GTM-')
                  ? `https://www.googletagmanager.com/gtm.js?id=${gaId}`
                  : `https://www.googletagmanager.com/gtag/js?id=${gaId}`
              }
              strategy="afterInteractive"
            />
            <Script id="google-tags-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                ${gaId.startsWith('G-') ? `gtag('config', '${gaId}', { page_path: window.location.pathname });` : ''}
                ${googleAdsId ? `gtag('config', '${googleAdsId}');` : ''}
              `}
            </Script>
          </>
        )}

        {/* Microsoft Clarity Behavioral Analytics */}
        {clarityId && (
          <Script
            id="microsoft-clarity-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                })(window, document, "clarity", "script", "${clarityId}");
                window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
              `
            }}
          />
        )}

        {/* Google AdSense Slot Config */}
        <Script
          id="chamba-ads-config"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `window.__CHAMBA_ADS_CONFIG__ = ${JSON.stringify(adSlotsConfig)};`,
          }}
        />

        <ChambaThemeListener />
        <AnalyticsTracker />
        <div className="min-h-screen flex flex-col">
          {/* Top Announcement Bar */}
          {config.branding?.announcement_enabled && (
            <div
              className="announcement-bar bg-slate-900 dark:bg-[#060a14] border-b border-slate-800 text-slate-200 text-xs py-2 px-4 text-center flex items-center justify-center gap-2 print:hidden"
            >
              <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
              <span className="truncate max-w-4xl">
                {config.branding.announcement_text || "Convocatorias oficiales del Estado y empresas verificadas con acceso directo a bases PDF."}
              </span>
            </div>
          )}

          {/* Global Navigation Header (iLovePDF High-Contrast & Spacious Design) */}
          <HeaderNav />

          {/* Main Content Area */}
          <main className="min-h-[calc(100vh-180px)]">{children}</main>

          {/* Global Footer (Google AdSense & E-E-A-T Compliant) */}
          <footer className="bg-white dark:bg-[#060a14] border-t border-slate-200 dark:border-white/8 py-14 px-4 sm:px-6 lg:px-8 mt-20 text-slate-600 dark:text-slate-400 text-xs transition-colors">
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10">

                {/* Col 1: Brand & Transparencia */}
                <div className="space-y-4 md:col-span-5">
                  <div className="flex items-center gap-2.5">
                    <div suppressHydrationWarning className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold font-display text-xs">
                      CP
                    </div>
                    <div>
                      <p className="text-slate-900 dark:text-slate-100 font-bold text-sm font-display">Convocatorias Perú</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Buscador de Convocatorias Oficiales y Empleo Remoto</p>
                    </div>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed max-w-sm">
                    Plataforma independiente desarrollada por <strong>ATP DEV</strong> para centralizar convocatorias públicas (CAS 1057, D.L. 728, D.L. 276), empleo formal y trabajo remoto internacional con enlace directo a fuentes oficiales, sin cobros ni intermediarios.
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[11px] pt-1">
                    <Link href="/convocatorias/cas" className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-medium">CAS 1057</Link>
                    <Link href="/convocatorias/728" className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-medium">D.L. 728</Link>
                    <Link href="/convocatorias/privado" className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-medium">Sector Privado</Link>
                    <Link href="/convocatorias/practicas" className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-medium">Prácticas</Link>
                    <Link href="/convocatorias/locacion" className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-medium">Locación</Link>
                    <Link href="/trabajo-remoto" className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 hover:border-emerald-500/60 transition-colors font-semibold">Remoto USD</Link>
                  </div>
                </div>

                {/* Col 2: Herramientas Gratuitas */}
                <div className="space-y-3 md:col-span-4">
                  <h4 className="font-display font-bold text-slate-900 dark:text-slate-100 text-sm">
                    Herramientas del Postulante
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-y-2 text-slate-600 dark:text-slate-400">
                    <li>
                      <Link href="/mis-postulaciones" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-semibold text-slate-800 dark:text-slate-200">
                        Mis Postulaciones y Checklist CAS
                      </Link>
                    </li>
                    <li>
                      <Link href="/match-cv" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <FileCheck2 size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Evaluador Curricular de Bases</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/crear-cv-cas" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                        Creador de CV Formato SERVIR
                      </Link>
                    </li>
                    <li>
                      <Link href="/simulador-entrevista-ia" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                        Simulador de Entrevista Técnica
                      </Link>
                    </li>
                    <li>
                      <Link href="/calculadora-sueldo" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                        Calculadora de Sueldo Neto CAS
                      </Link>
                    </li>
                    <li>
                      <Link href="/comparador-regimenes" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                        Comparador CAS vs 728 vs 276
                      </Link>
                    </li>
                    <li>
                      <Link href="/plantillas-anexos" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                        Plantillas y Anexos SERVIR
                      </Link>
                    </li>
                    <li>
                      <Link href="/guias" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <BookOpen size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Guías Laborales y Manuales CAS</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/organizaciones" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <Building2 size={13} className="text-slate-400 shrink-0" />
                        <span>Directorio de Entidades</span>
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Col 3: Legal & Cumplimiento */}
                <div className="space-y-3 md:col-span-3">
                  <h4 className="font-display font-bold text-slate-900 dark:text-slate-100 text-sm">
                    Institucional y Legal
                  </h4>
                  <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                    <li>
                      <Link href="/publicar-empleo" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <PlusCircle size={13} className="shrink-0" />
                        <span>Publicar Convocatoria (RRHH)</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/quienes-somos" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-slate-400 shrink-0" />
                        <span>Quiénes Somos</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/contacto" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <Mail size={13} className="text-slate-400 shrink-0" />
                        <span>Contacto y Soporte</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/politica-de-privacidad" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <Lock size={13} className="text-slate-400 shrink-0" />
                        <span>Política de Privacidad</span>
                      </Link>
                    </li>
                    <li>
                      <Link href="/politica-de-cookies" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <Cookie size={13} className="text-slate-400 shrink-0" />
                        <span>Política de Cookies</span>
                      </Link>
                    </li>
                    <li>
                      <a href="#cookies-config" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                        Configurar Cookies
                      </a>
                    </li>
                    <li>
                      <Link href="/terminos-y-condiciones" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                        <Scale size={13} className="text-slate-400 shrink-0" />
                        <span>Términos y Condiciones</span>
                      </Link>
                    </li>
                  </ul>
                </div>

              </div>

              {/* Regional Linking Hub for Programmatic SEO */}
              <div className="border-t border-slate-200 dark:border-white/8 pt-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-slate-900 dark:text-slate-200">
                    Convocatorias por departamento
                  </span>
                  <Link href="/empleos" className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:underline">
                    Ver todas las ofertas
                  </Link>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <Link href="/empleos/en/lima" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Lima</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/arequipa" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Arequipa</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/callao" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Callao</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/cusco" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Cusco</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/la-libertad" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">La Libertad (Trujillo)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/piura" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Piura</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/lambayeque" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Lambayeque (Chiclayo)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/junin" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Junín (Huancayo)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/ancash" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Áncash (Chimbote/Huaraz)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/ica" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Ica</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/cajamarca" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Cajamarca</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/puno" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Puno</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/san-martin" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">San Martín (Tarapoto)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/loreto" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Loreto (Iquitos)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/huanuco" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Huánuco</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/ayacucho" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Ayacucho</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/tacna" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Tacna</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/moquegua" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Moquegua</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/tumbes" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Tumbes</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/ucayali" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Ucayali (Pucallpa)</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/pasco" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Pasco</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/amazonas" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Amazonas</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/apurimac" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Apurímac</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/huancavelica" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Huancavelica</Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/empleos/en/madre-de-dios" className="py-1 px-1.5 inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Madre de Dios</Link>
                </div>
              </div>

              {/* Bottom Bar: Disclaimer Legal No Gubernamental */}
              <div className="border-t border-slate-200 dark:border-slate-900 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 font-medium text-center md:text-left">
                <p>
                  © {getPeruYear()} <strong>ConvocatoriasPE</strong> (Convocatorias Perú) — Desarrollado por <a href="https://atpdev.dev" target="_blank" className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold">ATP DEV</a>. Todos los derechos reservados.
                </p>
                <p className="max-w-md text-xs leading-relaxed text-pretty">
                  <strong>Aviso Legal:</strong> Convocatorias Perú es un portal privado e independiente de difusión laboral. No somos una entidad gubernamental ni representamos a SERVIR. Toda postulación se realiza de forma gratuita y directa en los portales oficiales de cada institución. Cumplimiento de la Ley&nbsp;N°&nbsp;29733.
                </p>
              </div>
            </div>
          </footer>

          {/* Global Regulatory Cookie Consent Banner */}
          <CookieConsentBanner />
        </div>
      </body>
    </html>
  );
}
