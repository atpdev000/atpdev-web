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

interface JobCardProps {
  job: JobPosting;
}

export function JobCard({ job }: JobCardProps) {
  const cleanEntity =
    cleanEntityDisplayName(job.entity_name) ||
    decodeHtmlEntities(job.entity_name) ||
    job.entity_name;
  const cleanTitle = decodeHtmlEntities(job.title) || job.title;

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
      : `/api/bases-doc/${encodeURIComponent(job.slug)}`;

  const isPaidFeatured = job.plan_tier === "destacado" || job.plan_tier === "vip";

  const regimeBadgeClass =
    job.sector_type === "CAS 1057"
      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
      : job.sector_type === "D.L. 728"
      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";

  return (
    <article
      className={`rounded-2xl p-5 flex flex-col justify-between gap-4 relative group transition-all bg-white dark:bg-[#111827] border ${
        isPaidFeatured
          ? "border-amber-300 dark:border-amber-600/50 shadow-[0_8px_24px_-12px_rgba(180,83,9,0.18)]"
          : "border-slate-200 dark:border-white/8 hover:border-emerald-600/50 dark:hover:border-emerald-500/40 hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.12)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.6)]"
      }`}
    >
      <div className="space-y-3.5">
        {/* Top Row: Compact Institutional Logo + Entity Name + Bookmark */}
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/empleos/${job.slug}`}
            className="flex items-center gap-3 min-w-0 flex-1 group/entity"
            aria-label={`Convocatoria de empleo ${cleanTitle} en ${cleanEntity}`}
          >
            <EntityLogo entityName={cleanEntity} logoUrl={job.entity_logo} size="sm" />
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

      {/* Footer: Closing Date + Bases PDF + Clear CTA */}
      <div className="pt-3.5 border-t border-slate-100 dark:border-white/8 flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 text-[11px] font-mono-num text-slate-600 dark:text-slate-400 truncate"
          title={`Fecha oficial de cierre: ${job.end_date || "Según bases"}`}
        >
          <Calendar size={12} className="text-slate-400 shrink-0" />
          <span className="truncate">
            Cierre: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{job.end_date || "Vigente"}</strong>
          </span>
        </span>

        <div className="flex items-center gap-1.5">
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
