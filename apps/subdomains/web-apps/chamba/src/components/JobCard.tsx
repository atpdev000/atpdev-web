import Link from "next/link";
import {
  JobPosting,
  isCompetitorUrl,
  cleanEntityDisplayName,
  decodeHtmlEntities,
} from "@atpdev/database";
import {
  MapPin,
  Users,
  GraduationCap,
  ArrowRight,
  FileText,
  ShieldCheck,
  Star,
  Calendar,
} from "lucide-react";
import { EntityLogo } from "@/components/EntityLogo";
import { JobCountdownClock } from "@/components/JobCountdownClock";
import { SaveJobButton } from "@/components/SaveJobButton";
import { cleanJobTitle } from "@/lib/entityUtils";
import { resolveEntityLogoCandidates } from "@/lib/logoResolver";

interface JobCardProps {
  job: JobPosting;
}

type UrgencyTier = "urgent" | "soon" | "active" | "closed";

function getJobUrgencyTier(endDate?: string, status?: string): UrgencyTier {
  if (status === "Finalizado" || status === "Concluida") return "closed";
  if (!endDate) return "active";
  const clean = endDate.trim();
  let y = 0;
  let m = 0;
  let d = 0;
  const sep = clean.includes("-") ? "-" : clean.includes("/") ? "/" : "";
  if (sep) {
    const parts = clean.split(sep).map(Number);
    if (parts.length >= 3) {
      if (parts[0] > 1000) [y, m, d] = parts;
      else [d, m, y] = parts;
    }
  }
  if (!y || !m || !d) return "active";

  // Fecha calendario actual de Perú (UTC-5) para evitar desfases de zona horaria
  const peruNow = new Date(Date.now() - 5 * 3600 * 1000);
  const todayUtc = Date.UTC(peruNow.getUTCFullYear(), peruNow.getUTCMonth(), peruNow.getUTCDate());
  const diffDays = Math.floor((Date.UTC(y, m - 1, d) - todayUtc) / 86400000);

  if (diffDays < 0) return "closed";
  if (diffDays === 0) return "urgent";
  if (diffDays <= 2) return "soon";
  return "active";
}

const URGENCY_STYLES: Record<
  UrgencyTier,
  { topBar: string; cardSurface: string; closePill: string; closeIcon: string; closePrefix: string }
> = {
  urgent: {
    topBar: "from-rose-600 via-red-500 to-rose-400",
    cardSurface:
      "bg-gradient-to-br from-rose-50 via-white to-white dark:from-rose-950/40 dark:via-[#111827] dark:to-[#111827] border-rose-200 dark:border-rose-800/60 hover:border-rose-400 dark:hover:border-rose-500/70 hover:shadow-[0_12px_30px_-14px_rgba(225,29,72,0.28)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.65)]",
    closePill: "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/70 text-rose-800 dark:text-rose-300",
    closeIcon: "text-rose-600 dark:text-rose-400",
    closePrefix: "Cierra hoy",
  },
  soon: {
    topBar: "from-amber-500 via-orange-400 to-amber-300",
    cardSurface:
      "bg-gradient-to-br from-amber-50 via-white to-white dark:from-amber-950/35 dark:via-[#111827] dark:to-[#111827] border-amber-200 dark:border-amber-800/55 hover:border-amber-400 dark:hover:border-amber-500/65 hover:shadow-[0_12px_30px_-14px_rgba(217,119,6,0.25)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.65)]",
    closePill: "bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800/70 text-amber-900 dark:text-amber-300",
    closeIcon: "text-amber-600 dark:text-amber-400",
    closePrefix: "Cierre pronto",
  },
  active: {
    topBar: "from-emerald-600 via-emerald-500 to-teal-400",
    cardSurface:
      "bg-gradient-to-br from-emerald-50/70 via-white to-white dark:from-emerald-950/30 dark:via-[#111827] dark:to-[#111827] border-slate-200 dark:border-white/10 hover:border-emerald-600/55 dark:hover:border-emerald-500/50 hover:shadow-[0_10px_28px_-14px_rgba(5,150,105,0.2)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.6)]",
    closePill: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300",
    closeIcon: "text-emerald-700 dark:text-emerald-400",
    closePrefix: "Cierre",
  },
  closed: {
    topBar: "from-slate-400 to-slate-300 dark:from-slate-700 dark:to-slate-600",
    cardSurface: "bg-white dark:bg-[#111827] border-slate-200 dark:border-white/8",
    closePill: "bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300",
    closeIcon: "text-slate-500 dark:text-slate-400",
    closePrefix: "Cerrada",
  },
};

export function JobCard({ job }: JobCardProps) {
  const cleanEntity =
    cleanEntityDisplayName(job.entity_name) ||
    decodeHtmlEntities(job.entity_name) ||
    job.entity_name;
  const cleanTitle = cleanJobTitle(job.title) || decodeHtmlEntities(job.title) || job.title;

  const rawBases =
    job.bases_pdf_url &&
    job.bases_pdf_url.startsWith("http") &&
    !isCompetitorUrl(job.bases_pdf_url)
      ? job.bases_pdf_url
      : job.plazas?.find(
          (p) =>
            p.bases_url &&
            p.bases_url.startsWith("http") &&
            !isCompetitorUrl(p.bases_url) &&
            (p.bases_url.toLowerCase().includes(".pdf") ||
              p.bases_url.includes("drive.google.com") ||
              p.bases_url.includes("docs.google.com"))
        )?.bases_url;

  const isDirectBases = Boolean(
    rawBases &&
      (rawBases.toLowerCase().includes(".pdf") ||
        rawBases.includes("drive.google.com") ||
        rawBases.includes("docs.google.com"))
  );

  const basesHref =
    isDirectBases && rawBases
      ? rawBases
      : `/empleos/${encodeURIComponent(job.slug)}#documentos-oficiales`;

  const isPaidFeatured = job.plan_tier === "destacado" || job.plan_tier === "vip";
  const uStyle = URGENCY_STYLES[getJobUrgencyTier(job.end_date, job.status)];
  const logoCandidates = resolveEntityLogoCandidates(cleanEntity, job.entity_logo);

  const regimeBadgeClass =
    job.sector_type === "CAS 1057"
      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
      : job.sector_type === "D.L. 728"
      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";

  return (
    <article
      className={`rounded-2xl overflow-hidden p-5 flex flex-col justify-between gap-4 relative group transition-all border ${
        isPaidFeatured
          ? "bg-gradient-to-br from-amber-50 via-white to-white dark:from-amber-950/40 dark:via-[#111827] dark:to-[#111827] border-amber-300 dark:border-amber-600/55 shadow-[0_8px_24px_-12px_rgba(180,83,9,0.2)]"
          : uStyle.cardSurface
      }`}
    >
      {/* Franja superior semáforo (verde / ámbar / rojo) */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${
          isPaidFeatured ? "from-amber-500 via-yellow-400 to-amber-500" : uStyle.topBar
        }`}
      />
      <div className="space-y-3.5">
        {/* Top Row: Compact Institutional Logo + Entity Name + Bookmark */}
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/empleos/${job.slug}`}
            className="flex items-center gap-3 min-w-0 flex-1 group/entity"
            aria-label={`Convocatoria de empleo ${cleanTitle} en ${cleanEntity}`}
          >
            <EntityLogo
              entityName={cleanEntity}
              logoUrl={job.entity_logo}
              candidates={logoCandidates}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover/entity:text-emerald-700 dark:group-hover/entity:text-emerald-400 transition-colors truncate">
                  {cleanEntity}
                </span>
                {job.entity_verified && (
                  <ShieldCheck
                    size={13}
                    className="text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-label="Entidad verificada"
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${regimeBadgeClass}`}
                >
                  {job.sector_type}
                </span>
                <JobCountdownClock endDate={job.end_date} status={job.status} size="chip" />
                {isPaidFeatured && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40">
                    <Star size={10} className="fill-current" />
                    <span>{job.plan_tier === "vip" ? "VIP" : "Destacada"}</span>
                  </span>
                )}
              </div>
            </div>
          </Link>

          <SaveJobButton
            variant="icon"
            job={{
              slug: job.slug,
              title: cleanTitle,
              entity_name: cleanEntity,
              entity_logo: job.entity_logo,
              region: job.region,
              sector_type: job.sector_type,
              salary_text: job.salary_text,
              end_date: job.end_date,
              apply_url: job.apply_url,
              bases_pdf_url: basesHref,
            }}
          />
        </div>

        {/* Position Title */}
        <Link
          href={`/empleos/${job.slug}`}
          className="block"
          aria-label={`Ver convocatoria para ${cleanTitle}`}
        >
          <h3 className="font-display font-bold text-[16px] sm:text-[17px] text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
            {cleanTitle}
          </h3>
        </Link>

        {/* Salary Highlight */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="salary-pill px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold">
            {job.salary_text}
          </span>
          {job.plazas && job.plazas.length > 1 && (
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono-num font-semibold">
              {job.plazas.length} perfiles
            </span>
          )}
        </div>

        {/* Clean Plain Metadata Strip (Zero Pill Overload) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <MapPin size={13} className="text-slate-400 shrink-0" />
            <span className="truncate font-medium text-slate-700 dark:text-slate-300">
              {job.region}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono-num">
            <Users size={13} className="text-slate-400 shrink-0" />
            <span>
              {job.vacancies_count} vacante{job.vacancies_count > 1 ? "s" : ""}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 truncate">
            <GraduationCap size={13} className="text-slate-400 shrink-0" />
            <span className="truncate">{job.education_level}</span>
          </span>
        </div>
      </div>

      {/* Footer: Cierre semáforo + Bases PDF + CTA */}
      <div className="pt-3.5 border-t border-slate-200/70 dark:border-white/8 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono-num font-bold min-w-0 ${uStyle.closePill}`}
          title={`Fecha oficial de cierre: ${job.end_date || "Según bases"}`}
        >
          <Calendar size={12} className={`${uStyle.closeIcon} shrink-0`} />
          <span className="truncate">
            {uStyle.closePrefix}: {job.end_date || "Vigente"}
          </span>
        </span>

        <div className="flex items-center gap-1.5">
          {isDirectBases ? (
            <a
              href={basesHref}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-slate-300 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 font-semibold text-xs transition-colors inline-flex items-center gap-1"
              title="Abrir o descargar documento oficial de bases"
            >
              <FileText size={13} />
              <span className="hidden sm:inline">Bases</span>
            </a>
          ) : (
            <Link
              href={basesHref}
              className="px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-slate-300 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 font-semibold text-xs transition-colors inline-flex items-center gap-1"
              title="Ver documentos y bases oficiales"
            >
              <FileText size={13} />
              <span className="hidden sm:inline">Bases</span>
            </Link>
          )}
          <Link
            href={`/empleos/${job.slug}`}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 border border-transparent dark:border-emerald-500/40 text-white font-bold text-xs transition-colors inline-flex items-center gap-1.5 group/btn"
            aria-label={`Ver detalles, bases y requisitos de ${cleanTitle}`}
          >
            <span>Ver plaza</span>
            <ArrowRight
              size={13}
              className="group-hover/btn:translate-x-0.5 transition-transform"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
