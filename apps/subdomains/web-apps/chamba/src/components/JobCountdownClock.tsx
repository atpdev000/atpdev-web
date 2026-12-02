"use client";

import { useState, useEffect } from "react";
import { Clock, AlertTriangle, Flame, CheckCircle2 } from "lucide-react";

interface JobCountdownClockProps {
  endDate: string;
  status?: string;
  size?: "sm" | "md" | "lg";
}

export function JobCountdownClock({
  endDate,
  status,
  size = "md",
}: JobCountdownClockProps) {
  const calculateRemaining = () => {
    if (!endDate) {
      return { totalMs: 0, days: 0, hours: 0, minutes: 0, isExpired: true };
    }
    let target = 0;
    const cleanDate = endDate.trim();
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
    if (!target || isNaN(target)) {
      target = new Date(cleanDate).getTime();
    }
    if (!target || isNaN(target)) {
      return { totalMs: 0, days: 0, hours: 0, minutes: 0, isExpired: true };
    }

    const diff = target - Date.now();
    if (diff <= 0) {
      return { totalMs: 0, days: 0, hours: 0, minutes: 0, isExpired: true };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return { totalMs: diff, days, hours, minutes, isExpired: false };
  };

  const [mounted, setMounted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(calculateRemaining);

  useEffect(() => {
    setMounted(true);
    let isMounted = true;
    const timer = setInterval(() => {
      if (isMounted) setTimeLeft(calculateRemaining());
    }, 60000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [endDate]);

  const { days, hours, minutes, isExpired } = timeLeft;
  const isConcluded = isExpired || status === "Finalizado" || status === "Concluida";

  if (!mounted) {
    if (size === "sm") {
      return (
        <div
          suppressHydrationWarning
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-num text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300"
          title={`Fecha de cierre: ${endDate}`}
        >
          <Clock size={12} className="text-emerald-600 dark:text-emerald-400" />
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
          <Clock size={14} className="text-emerald-600 dark:text-emerald-400" />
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
            <Clock size={18} className="text-emerald-700 dark:text-emerald-400" />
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
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/40",
    badgeBorder: "border-emerald-200 dark:border-emerald-800/60",
    badgeText: "text-emerald-800 dark:text-emerald-300",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    cellBg: "bg-white dark:bg-slate-900/80 border-emerald-200/80 dark:border-emerald-800/50",
    label: "Convocatoria vigente",
    subtext: "Tiempo disponible para preparar y enviar tu expediente",
    icon: Clock,
    isUrgent: false,
  };

  if (isConcluded) {
    theme = {
      badgeBg: "bg-slate-100 dark:bg-slate-800/70",
      badgeBorder: "border-slate-200 dark:border-slate-700",
      badgeText: "text-slate-700 dark:text-slate-300",
      iconColor: "text-slate-500 dark:text-slate-400",
      cellBg: "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700",
      label: "Proceso concluido",
      subtext: "El plazo oficial de postulación ha finalizado",
      icon: CheckCircle2,
      isUrgent: false,
    };
  } else if (days === 0) {
    theme = {
      badgeBg: "bg-rose-50 dark:bg-rose-950/40",
      badgeBorder: "border-rose-200 dark:border-rose-800/60",
      badgeText: "text-rose-800 dark:text-rose-300",
      iconColor: "text-rose-600 dark:text-rose-400",
      cellBg: "bg-white dark:bg-slate-900/80 border-rose-200 dark:border-rose-800/60",
      label: "Cierra hoy",
      subtext: "Últimas horas para remitir tus documentos",
      icon: Flame,
      isUrgent: true,
    };
  } else if (days === 1) {
    theme = {
      badgeBg: "bg-rose-50 dark:bg-rose-950/40",
      badgeBorder: "border-rose-200 dark:border-rose-800/60",
      badgeText: "text-rose-800 dark:text-rose-300",
      iconColor: "text-rose-600 dark:text-rose-400",
      cellBg: "bg-white dark:bg-slate-900/80 border-rose-200 dark:border-rose-800/60",
      label: "Vence mañana",
      subtext: "Etapa final de recepción de postulaciones",
      icon: Flame,
      isUrgent: true,
    };
  } else if (days < 4) {
    theme = {
      badgeBg: "bg-amber-50 dark:bg-amber-950/40",
      badgeBorder: "border-amber-200 dark:border-amber-800/60",
      badgeText: "text-amber-900 dark:text-amber-300",
      iconColor: "text-amber-600 dark:text-amber-400",
      cellBg: "bg-white dark:bg-slate-900/80 border-amber-200 dark:border-amber-800/60",
      label: "Por vencer",
      subtext: "Últimos días para postular antes del cierre",
      icon: AlertTriangle,
      isUrgent: false,
    };
  }

  const IconComponent = theme.icon;

  if (size === "sm") {
    return (
      <div
        suppressHydrationWarning
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-num text-[11px] font-semibold ${theme.badgeBg} ${theme.badgeBorder} ${theme.badgeText}`}
        title={`Fecha de cierre: ${endDate}`}
      >
        <IconComponent size={12} className={theme.iconColor} />
        <span suppressHydrationWarning>
          {isConcluded
            ? "Concluida"
            : days === 0
            ? `${hours}h restantes`
            : `${days}d restantes`}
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
        <IconComponent size={14} className={theme.iconColor} />
        <span suppressHydrationWarning>
          {isConcluded
            ? "Finalizada"
            : days === 0
            ? `${theme.label} (${hours}h ${minutes}m)`
            : `${days} ${days === 1 ? "día" : "días"} restantes`}
        </span>
      </div>
    );
  }

  return (
    <div
      suppressHydrationWarning
      className={`p-4 sm:p-5 rounded-xl border ${theme.badgeBg} ${theme.badgeBorder} space-y-3.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border ${theme.cellBg}`}>
            <IconComponent size={18} className={theme.iconColor} />
          </div>
          <div>
            <p className={`font-display font-bold text-sm ${theme.badgeText}`}>
              {theme.label}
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
        <div className="grid grid-cols-3 gap-2.5 font-mono-num" suppressHydrationWarning>
          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-xl sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {String(days).padStart(2, "0")}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Días</span>
          </div>

          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-xl sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {String(hours).padStart(2, "0")}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Horas</span>
          </div>

          <div className={`rounded-xl border p-2.5 text-center ${theme.cellBg}`} suppressHydrationWarning>
            <span className={`block text-xl sm:text-2xl font-extrabold ${theme.badgeText}`} suppressHydrationWarning>
              {String(minutes).padStart(2, "0")}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Minutos</span>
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
