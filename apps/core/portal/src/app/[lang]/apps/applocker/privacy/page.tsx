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
  const path = "/apps/applocker/privacy";
  return {
    title: isEs
      ? "Política de Privacidad — AppLocker"
      : "Privacy Policy — AppLocker",
    description: isEs
      ? "Política de Privacidad oficial de AppLocker (com.atpdev.applocker). Permisos sensibles, bóveda cifrada, cámara IA offline, control parental y eliminación de cuenta."
      : "Official Privacy Policy for AppLocker (com.atpdev.applocker). Sensitive permissions, encrypted vault, offline AI camera, parental control, and account deletion.",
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

export default async function AppLockerPrivacyPage({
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
            {isEs ? "Legal y Transparencia · Google Play" : "Legal & Transparency · Google Play"}
          </span>
          <h1 className="text-3xl md:text-4xl font-bold mt-2 text-white">
            {isEs ? "Política de Privacidad — AppLocker" : "Privacy Policy — AppLocker"}
          </h1>
          <p className="text-neutral-400 mt-2">
            AppLocker (com.atpdev.applocker) · ATP Dev ·{" "}
            {isEs ? "Última actualización: Diciembre 2026" : "Last updated: December 2026"}
          </p>
        </div>

        <div className="space-y-8 text-neutral-300 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              1. {isEs ? "Información que recopilamos y finalidad" : "Information We Collect & Purpose"}
            </h2>
            <p>
              {isEs
                ? "AppLocker recopila únicamente la información estrictamente necesaria para brindar seguridad, recuperación de acceso y control parental voluntario:"
                : "AppLocker collects only the minimum information strictly necessary to provide app protection, recovery codes, and opt-in parental control:"}
            </p>
            <ul className="list-disc pl-6 mt-3 space-y-2 text-sm text-neutral-300">
              <li>
                <strong>{isEs ? "Cuenta de Google / Correo electrónico (Firebase Auth):" : "Google Account / Email (Firebase Auth):"}</strong>{" "}
                {isEs
                  ? "Se utiliza para autenticar al usuario, enviar códigos OTP temporales de desbloqueo de emergencia y vincular dispositivos familiares."
                  : "Used to authenticate the user, deliver temporary emergency OTP unlock codes, and link family devices."}
              </li>
              <li>
                <strong>{isEs ? "Control Parental (opcional):" : "Parental Control (opt-in):"}</strong>{" "}
                {isEs
                  ? "Cuando un padre y un hijo vinculan sus teléfonos mediante un código FAM-XXXXXX, se sincronizan en Firestore la lista de aplicaciones instaladas, la app activa actual, los bloqueos remotos y, solo si el padre lo habilita, las fotos/mensajes de evidencia de tarea."
                  : "When a parent and child link their phones with a FAM-XXXXXX code, installed apps list, foreground app status, remote lock rules, and (only if enabled by the parent) task completion photos/messages are synced via Firebase Firestore."}
              </li>
              <li>
                <strong>{isEs ? "Claves, Patrón 3×3 y Bóveda Multimedia:" : "PIN, 3×3 Pattern & Media Vault:"}</strong>{" "}
                {isEs
                  ? "Se almacenan cifrados localmente en tu dispositivo (SHA-256 con salt y cifrado local). Nunca subimos tus fotos privadas de la bóveda a ningún servidor."
                  : "Stored encrypted locally on your device (salted SHA-256 and local encryption). Your private vault photos and videos are never uploaded to any server."}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              2. {isEs ? "Uso de permisos sensibles de Android" : "Use of Sensitive Android Permissions"}
            </h2>
            <ul className="list-disc pl-6 space-y-2 text-sm text-neutral-300">
              <li>
                <strong>{isEs ? "Acceso de Uso (PACKAGE_USAGE_STATS):" : "Usage Access (PACKAGE_USAGE_STATS):"}</strong>{" "}
                {isEs
                  ? "Necesario únicamente para detectar qué aplicación está en primer plano y mostrar la pantalla de bloqueo cuando abres una app protegida."
                  : "Used solely to detect which app is in the foreground and display the lock screen when a protected app is opened."}
              </li>
              <li>
                <strong>{isEs ? "Mostrar sobre otras apps (SYSTEM_ALERT_WINDOW):" : "Display over other apps (SYSTEM_ALERT_WINDOW):"}</strong>{" "}
                {isEs
                  ? "Permite superponer la pantalla de bloqueo de AppLocker sobre las aplicaciones restringidas."
                  : "Allows displaying the AppLocker lock screen over restricted apps."}
              </li>
              <li>
                <strong>{isEs ? "Administrador del Dispositivo (BIND_DEVICE_ADMIN):" : "Device Administrator (BIND_DEVICE_ADMIN):"}</strong>{" "}
                {isEs
                  ? "Se utiliza exclusivamente para la función de Protección Anti-Desinstalación, impidiendo que terceros desinstalen la app sin autorización."
                  : "Used exclusively for Anti-Uninstall Protection so unauthorized users cannot uninstall the app."}
              </li>
              <li>
                <strong>{isEs ? "Cámara (CAMERA):" : "Camera (CAMERA):"}</strong>{" "}
                {isEs
                  ? "Se utiliza de forma 100 % offline con Google ML Kit Pose Detection para el reto de sentadillas anti-procrastinación, para capturar selfies locales de intrusos (si lo activas) o para enviar evidencia al padre cuando el hijo pulsa el botón de cámara."
                  : "Used 100% offline with Google ML Kit Pose Detection for the anti-procrastination squat challenge, for local intruder selfies (if enabled), or when a child voluntarily snaps a task completion photo for their parent."}
              </li>
              <li>
                <strong>{isEs ? "Biometría (USE_BIOMETRIC):" : "Biometrics (USE_BIOMETRIC):"}</strong>{" "}
                {isEs
                  ? "Delegada al sistema operativo Android para desbloqueo rápido con huella o rostro; AppLocker nunca lee ni almacena datos biométricos."
                  : "Delegated to the Android OS for fast fingerprint/face unlock; AppLocker never reads or stores biometric templates."}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              3. {isEs ? "Publicidad y Suscripciones" : "Advertising & Subscriptions"}
            </h2>
            <p>
              {isEs
                ? "La versión gratuita muestra anuncios gestionados por Google AdMob y ofrece recompensas opcionales. Las compras y suscripciones de AppLocker Pro se procesan de forma segura a través de Google Play Billing."
                : "The free tier displays ads served by Google AdMob and optional rewarded ads. AppLocker Pro purchases and subscriptions are processed securely through Google Play Billing."}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">
              4. {isEs ? "Eliminación de cuenta y derechos del usuario" : "Account Deletion & User Rights"}
            </h2>
            <p>
              {isEs
                ? "Puedes eliminar permanentemente tu cuenta de Firebase, tus vínculos familiares y todos tus datos locales directamente desde la app en Configuración → Privacidad y Cuenta → Eliminar mi cuenta y datos, o escribiendo a hello@atpdev.dev."
                : "You can permanently delete your Firebase account, family links, and all local data directly inside the app via Settings → Privacy & Account → Delete my account & data, or by contacting hello@atpdev.dev."}
            </p>
          </section>

          <div className="pt-6 border-t border-white/10 flex flex-wrap gap-4 text-sm">
            <Link
              href={isEs ? "/apps/applocker/terms" : "/en/apps/applocker/terms"}
              className="text-emerald-400 hover:underline"
            >
              {isEs ? "Ver Términos y Condiciones →" : "View Terms & Conditions →"}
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
