"use client";

import { useState, useEffect } from "react";
import { Timer, AlertTriangle, Flame, CheckCircle2 } from "lucide-react";

interface JobCountdownClockProps {
  endDate: string;
  status?: string;
  size?: "chip" | "sm" | "md" | "lg";
}

interface RemainingTime {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

// Single shared 1-second ticker across all mounted countdown clocks (0ms overhead even with 20 cards)
const tickSubscribers = new Set<() => void>();
let sharedInterval: ReturnType<typeof setInterval> | null = null;

function subscribeTick(cb: () => void): () => void {
  tickSubscribers.add(cb);
  if (!sharedInterval && typeof window !== "undefined") {
    sharedInterval = setInterval(() => {
      tickSubscribers.forEach((fn) => fn());
    }, 1000);
  }
  return () => {
    tickSubscribers.delete(cb);
    if (tickSubscribers.size === 0 && sharedInterval) {
      clearInterval(sharedInterval);
      sharedInterval = null;
    }
  };
}

function parseEndDateMs(endDate: string): number {
  if (!endDate) return 0;
  const cleanDate = endDate.trim();
  let target = 0;
  if (cleanDate.includes("-")) {
    const parts = cleanDate.split("-").map(Number);
    if (parts.length >= 3) {
      if (parts[0] > 1000) {
        target = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 23, 59, 59).getTime();
      } else {
        target = new Date(parts[2], (parts[1] || 1) - 1, parts[0] || 1, 23, 59, 59).getTime();
      }
    }
  } else if (cleanDate.includes("/")) {
    const parts = cleanDate.split("/").map(Number);
    if (parts.length >= 3) {
      if (parts[0] > 1000) {
        target = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 23, 59, 59).getTime();
      } else {
        target = new Date(parts[2], (parts[1] || 1) - 1, parts[0] || 1, 23, 59, 59).getTime();
      }
    }
  }
  if (!target || Number.isNaN(target)) {
    target = new Date(cleanDate).getTime();
  }
  return Number.isNaN(target) ? 0 : target;
}

function calculateRemaining(endDate: string): RemainingTime {
  const target = parseEndDateMs(endDate);
  if (!target) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { totalMs: diff, days, hours, minutes, seconds, isExpired: false };
}

export function JobCountdownClock({
  endDate,
  status,
  size = "md",
}: JobCountdownClockProps) {
  const [mounted, setMounted] = useState(false);
  const [timeLeft, setTimeLeft] = useState<RemainingTime>(() => calculateRemaining(endDate));

  useEffect(() => {
    setMounted(true);
    setTimeLeft(calculateRemaining(endDate));
    return subscribeTick(() => {
      setTimeLeft(calculateRemaining(endDate));
    });
  }, [endDate]);

  const { days, hours, minutes, seconds, isExpired } = timeLeft;
  const isConcluded = isExpired || status === "Finalizado" || status === "Concluida";

  const pad = (n: number) => String(n).padStart(2, "0");

  // SSR / Pre-hydration stable fallback (matches traffic-light color immediately with zero flash)
  if (!mounted) {
    const ssrClass = isConcluded
      ? "bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
      : days === 0
      ? "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300"
      : days <= 2
      ? "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300"
      : "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300";
    const ssrIconClass = isConcluded
      ? "text-slate-500 dark:text-slate-400"
      : days === 0
      ? "text-rose-600 dark:text-rose-400"
      : days <= 2
      ? "text-amber-600 dark:text-amber-400"
      : "text-emerald-600 dark:text-emerald-400";

    if (size === "chip") {
      return (
        <span
          suppressHydrationWarning
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border font-mono-num text-[11px] font-bold whitespace-nowrap ${ssrClass}`}
          title={`Fecha de cierre: ${endDate}`}
        >
          <Timer size={11} className={`${ssrIconClass} shrink-0`} />
          <span suppressHydrationWarning>{isConcluded ? "Cerrada" : endDate || "Vigente"}</span>
        </span>
      );
    }

    if (size === "sm") {
      return (
        <div
          suppressHydrationWarning
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-num text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300"
          title={`Fecha de cierre: ${endDate}`}
        >
          <Timer size={12} className="text-emerald-600 dark:text-emerald-400" />
          <span suppressHydrationWarning>{endDate || "Vigente"}</span>
        </div>
      );
    }

    if (size === "md") {
      return (
        <div
          suppressHydrationWarning
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono-num text-xs bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300"
          title={`Cierre de postulaciones: ${endDate}`}
        >
          <Timer size={14} className="text-emerald-600 dark:text-emerald-400" />
          <span suppressHydrationWarning>Cierre: {endDate}</span>
        </div>
      );
    }

    return (
      <div
        suppressHydrationWarning
        className="p-4 sm:p-5 rounded-xl border bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-white dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
            <Timer size={18} className="text-emerald-700 dark:text-emerald-400" />
          </div>
          <div>
            <p className="font-display font-bold text-sm text-emerald-900 dark:text-emerald-200">
              Convocatoria vigente
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Plazo abierto para postulación
            </p>
          </div>
        </div>
        <div className="text-right font-mono-num text-xs">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">Cierre oficial</span>
          <span className="font-bold text-slate-900 dark:text-white">{endDate}</span>
        </div>
      </div>
    );
  }

  let theme = {
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/50",
    badgeBorder: "border-emerald-200 dark:border-emerald-800/60",
    badgeText: "text-emerald-800 dark:text-emerald-300",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    dotColor: "bg-emerald-500",
    pingColor: "bg-emerald-400",
    cellBg: "bg-white dark:bg-slate-900/80 border-emerald-200/80 dark:border-emerald-800/50",
    label: "Convocatoria vigente",
    subtext: "Tiempo disponible para preparar y enviar tu expediente",
    icon: Timer,
    pulse: true,
  };

  if (isConcluded) {
    theme = {
      badgeBg: "bg-slate-100 dark:bg-slate-800/70",
      badgeBorder: "border-slate-200 dark:border-slate-700",
      badgeText: "text-slate-700 dark:text-slate-300",
      iconColor: "text-slate-500 dark:text-slate-400",
      dotColor: "bg-slate-400",
      pingColor: "bg-slate-400",
      cellBg: "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700",
      label: "Proceso concluido",
      subtext: "El plazo oficial de postulación ha finalizado",
      icon: CheckCircle2,
      pulse: false,
    };
  } else if (days === 0) {
    theme = {
      badgeBg: "bg-rose-50 dark:bg-rose-950/50",
      badgeBorder: "border-rose-200 dark:border-rose-800/70",
      badgeText: "text-rose-800 dark:text-rose-300",
      iconColor: "text-rose-600 dark:text-rose-400",
      dotColor: "bg-rose-500",
      pingColor: "bg-rose-400",
      cellBg: "bg-white dark:bg-slate-900/80 border-rose-200 dark:border-rose-800/60",
      label: "¡Cierra hoy!",
      subtext: "Últimas horas para remitir tus documentos",
      icon: Flame,
      pulse: true,
    };
  } else if (days <= 2) {
    theme = {
      badgeBg: "bg-amber-50 dark:bg-amber-950/50",
      badgeBorder: "border-amber-200 dark:border-amber-800/70",
      badgeText: "text-amber-900 dark:text-amber-300",
      iconColor: "text-amber-600 dark:text-amber-400",
      dotColor: "bg-amber-500",
      pingColor: "bg-amber-400",
      cellBg: "bg-white dark:bg-slate-900/80 border-amber-200 dark:border-amber-800/60",
      label: days === 1 ? "Vence mañana" : "Últimos días",
      subtext: "Etapa final de recepción de postulaciones",
      icon: AlertTriangle,
      pulse: true,
    };
  }

  const IconComponent = theme.icon;

  // Compact Live Chronometer Chip (designed for top badge strip next to CAS 1057 on JobCard)
  if (size === "chip") {
    const liveChronoText = isConcluded
      ? "Cerrada"
      : days === 0
      ? `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
      : `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

    return (
      <span
        suppressHydrationWarning
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border font-mono-num text-[11px] font-bold tracking-tight whitespace-nowrap ${theme.badgeBg} ${theme.badgeBorder} ${theme.badgeText}`}
        title={`Tiempo restante para postular — Cierre oficial: ${endDate}`}
      >
        {theme.pulse ? (
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${theme.pingColor}`} />
            <span className={`relative inline-flex rounded-full h-2 w-2 ${theme.dotColor}`} />
          </span>
        ) : (
          <IconComponent size={11} className={`${theme.iconColor} shrink-0`} />
        )}
        <Timer size={11} className={`${theme.iconColor} shrink-0`} />
        <span className="tabular-nums" suppressHydrationWarning>
          {liveChronoText}
        </span>
      </span>
    );
  }

  if (size === "sm") {
    return (
      <div
        suppressHydrationWarning
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-num text-[11px] font-semibold ${theme.badgeBg} ${theme.badgeBorder} ${theme.badgeText}`}
        title={`Fecha de cierre: ${endDate}`}
      >
        {theme.pulse && (
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${theme.pingColor}`} />
            <span className={`relative inline-flex rounded-full h-2 w-2 ${theme.dotColor}`} />
          </span>
        )}
        <IconComponent size={12} className={theme.iconColor} />
        <span className="tabular-nums" suppressHydrationWarning>
          {isConcluded
            ? "Concluida"
            : days === 0
            ? `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
            : `${days}d ${pad(hours)}h ${pad(minutes)}m`}
        </span>
      </div>
    );
  }

  if (size === "md") {
    return (
      <div
        suppressHydrationWarning
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono-num text-xs font-semibold ${theme.badgeBg} ${theme.badgeBorder} ${theme.badgeText}`}
        title={`Cierre de postulaciones: ${endDate}`}
      >
        {theme.pulse && (
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${theme.pingColor}`} />
            <span className={`relative inline-flex rounded-full h-2 w-2 ${theme.dotColor}`} />
          </span>
        )}
        <IconComponent size={14} className={theme.iconColor} />
        <span className="tabular-nums" suppressHydrationWarning>
          {isConcluded
            ? "Finalizada"
            : days === 0
            ? `${theme.label} · ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
            : `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`}
        </span>
      </div>
    );
  }

  // Full 4-unit Digital Chronometer Panel (for Job Detail Hero)
  return (
    <div
      suppressHydrationWarning
      className={`p-4 sm:p-5 rounded-xl border ${theme.badgeBg} ${theme.badgeBorder} space-y-3.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border ${theme.cellBg} relative`}>
            <IconComponent size={18} className={theme.iconColor} />
            {theme.pulse && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${theme.pingColor}`} />
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${theme.dotColor}`} />
              </span>
            )}
          </div>
          <div>
            <p className={`font-display font-bold text-sm flex items-center gap-2 ${theme.badgeText}`}>
              <span>{theme.label}</span>
              {!isConcluded && (
                <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/70 border border-current/20">
                  En vivo
                </span>
              )}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">{theme.subtext}</p>
          </div>
        </div>

        <div className="text-left sm:text-right font-mono-num text-xs">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">Cierre oficial</span>
          <span className="font-bold text-slate-900 dark:text-white">{endDate}</span>
        </div>
      </div>

      {!isConcluded ? (
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5 font-mono-num tabular-nums" suppressHydrationWarning>
          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-lg sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {pad(days)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">Días</span>
          </div>

          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-lg sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {pad(hours)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">Horas</span>
          </div>

          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-lg sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {pad(minutes)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">Min</span>
          </div>

          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-lg sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {pad(seconds)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">Seg</span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 p-3 text-center text-xs text-slate-600 dark:text-slate-300">
          Esta convocatoria ha concluido su período oficial de recepción de postulaciones.
        </div>
      )}
    </div>
  );
}
