'use client';

interface FloatingSocialChannelsProps {
  whatsappUrl: string;
  telegramUrl: string;
}

export function FloatingSocialChannels({
  whatsappUrl,
  telegramUrl,
}: FloatingSocialChannelsProps) {
  return (
    <aside
      aria-label="Canales oficiales de alertas"
      className="fixed bottom-5 left-4 sm:left-5 z-40 flex flex-col items-start gap-3 print:hidden"
    >
      {/* Canal oficial de Telegram */}
      <a
        href={telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Únete al canal oficial de Telegram de ConvocatoriasPE"
        className="group relative flex items-center"
      >
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#229ED9] text-white shadow-[0_8px_24px_-6px_rgba(34,158,217,0.65)] ring-2 ring-white/80 dark:ring-slate-900/90 transition-transform duration-200 group-hover:scale-110 active:scale-95">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#229ED9]/45 animate-ping motion-reduce:animate-none [animation-duration:3.2s]"
          />
          <svg
            viewBox="0 0 24 24"
            className="relative h-6 w-6 fill-current -translate-x-[1px]"
            aria-hidden="true"
          >
            <path d="M21.94 4.66a1.1 1.1 0 0 0-1.17-.18L2.64 11.72a1.05 1.05 0 0 0 .06 1.97l4.46 1.46 1.72 5.36a.95.95 0 0 0 1.56.41l2.58-2.38 4.42 3.24a1.1 1.1 0 0 0 1.73-.66l2.98-15.2a1.1 1.1 0 0 0-.21-.86ZM9.56 14.37l8.24-6.08-6.43 7.56-.34 2.79-1.26-3.93-3.17-1.04 12.14-4.84-9.18 5.54Z" />
          </svg>
        </span>
        <span className="pointer-events-none ml-2.5 hidden sm:inline-flex items-center rounded-full bg-slate-900/95 dark:bg-slate-800/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg opacity-0 -translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 whitespace-nowrap">
          Canal de Telegram
        </span>
      </a>

      {/* Canal oficial de WhatsApp */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Únete al canal oficial de WhatsApp de ConvocatoriasPE"
        className="group relative flex items-center"
      >
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_-6px_rgba(37,211,102,0.7)] ring-2 ring-white/80 dark:ring-slate-900/90 transition-transform duration-200 group-hover:scale-110 active:scale-95">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#25D366]/50 animate-ping motion-reduce:animate-none [animation-duration:2.6s]"
          />
          <svg
            viewBox="0 0 24 24"
            className="relative h-6 w-6 fill-current"
            aria-hidden="true"
          >
            <path d="M12.04 2a9.94 9.94 0 0 0-8.57 15l-1.12 4.1 4.2-1.1A9.95 9.95 0 1 0 12.04 2Zm5.8 14.07c-.24.68-1.42 1.3-1.97 1.38-.5.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.27-5.04-4.47-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.78-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.15.2-.3.39-.25.66-.15.27.1 1.72.81 2.02.96.3.15.49.22.56.34.07.13.07.72-.17 1.4Z" />
          </svg>
        </span>
        <span className="pointer-events-none ml-2.5 hidden sm:inline-flex items-center rounded-full bg-slate-900/95 dark:bg-slate-800/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg opacity-0 -translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 whitespace-nowrap">
          Alertas por WhatsApp
        </span>
      </a>
    </aside>
  );
}
