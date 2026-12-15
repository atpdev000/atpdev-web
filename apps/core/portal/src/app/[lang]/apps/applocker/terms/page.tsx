import type { Metadata } from "next";
import Link from "next/link";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang = "es" } = await params;
  const isEs = lang === "es";
  const BASE_URL = "https://www.atpdev.dev";
  const path = "/apps/applocker/terms";
  return {
    title: isEs
      ? "Términos y Condiciones — AppLocker"
      : "Terms & Conditions — AppLocker",
    description: isEs
      ? "Términos y Condiciones de uso de AppLocker (com.atpdev.applocker) por ATP Dev."
      : "Terms and Conditions of use for AppLocker (com.atpdev.applocker) by ATP Dev.",
    robots: { index: true, follow: true },
    alternates: {
      canonical: `${BASE_URL}${isEs ? "" : `/${lang}`}${path}`,
      languages: {
        es: `${BASE_URL}${path}`,
        en: `${BASE_URL}/en${path}`,
        "x-default": `${BASE_URL}${path}`,
      },
    },
  };
}

export default async function AppLockerTermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang = "es" } = await params;
  const isEs = lang === "es";

  return (
    <main className="min-h-screen pt-28 pb-16 px-4 max-w-4xl mx-auto">
      <div className="glass-panel p-8 md:p-12 rounded-3xl border border-white/10 backdrop-blur-xl">
        <div className="mb-8 border-b border-white/10 pb-6">
          <span className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            {isEs ? "Condiciones de Uso" : "Terms of Use"}
          </span>
          <h1 className="text-3xl md:text-4xl font-bold mt-2 text-white">
            {isEs ? "Términos y Condiciones — AppLocker" : "Terms & Conditions — AppLocker"}
          </h1>
          <p className="text-neutral-400 mt-2">
            AppLocker (com.atpdev.applocker) · ATP Dev ·{" "}
            {isEs ? "Última actualización: Diciembre 2026" : "Last updated: December 2026"}
          </p>
        </div>

        <div className="space-y-8 text-neutral-300 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              1. {isEs ? "Uso permitido" : "Permitted Use"}
            </h2>
            <p>
              {isEs
                ? "AppLocker está diseñada para proteger tu privacidad personal, fomentar hábitos digitales saludables y facilitar el control parental legítimo sobre dispositivos de menores bajo tu tutela. Queda prohibido usar la aplicación para vigilar dispositivos de terceros sin su consentimiento."
                : "AppLocker is designed to protect your personal privacy, support healthy digital habits, and enable legitimate parental supervision of devices belonging to minors under your care. Monitoring third-party devices without consent is strictly prohibited."}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              2. {isEs ? "Bóveda local y respaldos" : "Local Vault & Backups"}
            </h2>
            <p>
              {isEs
                ? "Los archivos guardados en la Bóveda Multimedia se cifran localmente en tu dispositivo. Eres responsable de exportar tus archivos antes de restablecer de fábrica tu teléfono o desinstalar la aplicación."
                : "Files stored in the Multimedia Vault are encrypted locally on your device. You are responsible for exporting your files before factory-resetting your phone or uninstalling the application."}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              3. {isEs ? "Suscripciones y pagos (AppLocker Pro)" : "Subscriptions & Payments (AppLocker Pro)"}
            </h2>
            <p>
              {isEs
                ? "Los planes de AppLocker Pro se gestionan y facturan exclusivamente mediante Google Play. Puedes cancelar o administrar tus suscripciones en cualquier momento desde tu cuenta de Google Play."
                : "AppLocker Pro plans are managed and billed exclusively through Google Play. You can manage or cancel your subscriptions anytime from your Google Play account."}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              4. {isEs ? "Contacto" : "Contact"}
            </h2>
            <p>
              {isEs
                ? "Para soporte, consultas legales o solicitudes de eliminación de datos escribe a hello@atpdev.dev."
                : "For support, legal inquiries, or data deletion requests, contact hello@atpdev.dev."}
            </p>
          </section>

          <div className="pt-6 border-t border-white/10 flex flex-wrap gap-4 text-sm">
            <Link
              href={isEs ? "/apps/applocker/privacy" : "/en/apps/applocker/privacy"}
              className="text-emerald-400 hover:underline"
            >
              {isEs ? "← Ver Política de Privacidad" : "← View Privacy Policy"}
            </Link>
            <a href="mailto:hello@atpdev.dev" className="text-neutral-400 hover:text-white">
              hello@atpdev.dev
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
