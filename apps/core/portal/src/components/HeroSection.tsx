import Link from "next/link";
import { SiteConfig } from "@atpdev/database";
import { ArrowRight, BookOpen, Code2, UserCheck } from "lucide-react";
import MagneticEffect from "@/components/MagneticEffect";
import { BLOG_POSTS } from "@/data/blog-posts";

export default function HeroSection({
  config,
  displayTechStack,
  lang = "es",
}: {
  config: SiteConfig | null;
  ui: Record<string, string>;
  displayTechStack: string[];
  lang?: string;
}) {
  const glowClass = "interactive-card";
  const linkPrefix = lang === "es" ? "" : `/${lang}`;
  const isEn = lang !== "es" && lang !== "pt";
  const articleCount = BLOG_POSTS.length;

  return (
    <section
      id="hero"
      className="relative flex flex-col items-center justify-center px-4 md:px-16 text-center overflow-hidden pt-28 pb-16"
    >
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--primary) 18%, transparent) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
        <div
          className="mb-5 px-4 py-1.5 border rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-colors"
          style={{
            borderColor: "var(--primary)",
            backgroundColor: "color-mix(in srgb, var(--primary) 12%, transparent)",
            color: "var(--accent-text)",
          }}
        >
          <BookOpen size={13} />
          <span>
            {isEn
              ? `Software Engineering Publication · ${articleCount} Original Guides`
              : `Publicación de Ingeniería de Software · ${articleCount} Guías Originales`}
          </span>
        </div>

        <h1
          className="text-4xl sm:text-5xl md:text-6xl font-extrabold mb-4 tracking-tight leading-[1.1] transition-colors"
          style={{ color: "var(--text-color)" }}
        >
          {isEn ? (
            <>
              ATP Dev —{" "}
              <span
                className="text-transparent bg-clip-text"
                style={{
                  backgroundImage: "linear-gradient(to right, var(--primary), var(--tertiary))",
                }}
              >
                Android, Web & Applied AI
              </span>{" "}
              Engineering
            </>
          ) : (
            <>
              ATP Dev — Ingeniería de{" "}
              <span
                className="text-transparent bg-clip-text"
                style={{
                  backgroundImage: "linear-gradient(to right, var(--primary), var(--tertiary))",
                }}
              >
                Software, Android e IA
              </span>
            </>
          )}
        </h1>

        <p
          className="text-base md:text-xl mb-8 max-w-2xl mx-auto leading-relaxed"
          style={{ color: "var(--text-muted)" }}
        >
          {isEn
            ? "In-depth engineering guides, Offline-First Kotlin & Room architectures, Next.js Core Web Vitals optimization, client-side computer vision, and documented production case studies."
            : "Guías técnicas documentadas sobre arquitectura Offline-First en Android (Kotlin y Room), optimización de Core Web Vitals con Next.js, procesamiento local en WebAssembly, visión computacional e infraestructura web en producción."}
        </p>

        {/* Editorial Author Credibility Line (E-E-A-T) */}
        <p className="text-xs sm:text-sm font-medium mb-8" style={{ color: "var(--text-muted)" }}>
          {isEn
            ? `Written and maintained by ${config?.full_name || "Percy Acha Taipe"}, Systems Engineer & Software Instructor.`
            : `Escrito y dirigido por ${config?.full_name || "Percy Acha Taipe"}, Ingeniero de Sistemas y Docente de Computación e Informática.`}
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3.5 mb-12 w-full sm:w-auto">
          <MagneticEffect intensity={0.2} className="inline-flex w-full sm:w-auto">
            <Link
              href={`${linkPrefix}/blog`}
              className={`w-full sm:w-auto text-white px-7 py-3.5 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 hover:opacity-90 hover:scale-[1.03] shadow-lg ${glowClass}`}
              style={
                {
                  backgroundColor: "var(--btn-primary-bg)",
                  "--glow-bg": "var(--btn-primary-bg)",
                  "--glow-border": "0px",
                } as React.CSSProperties
              }
            >
              <BookOpen size={16} />
              <span>{isEn ? "Explore Technical Guides" : "Explorar Guías Técnicas"}</span>
              <ArrowRight size={16} />
            </Link>
          </MagneticEffect>

          <MagneticEffect intensity={0.15} className="inline-flex w-full sm:w-auto">
            <a
              href="#portfolio"
              className={`w-full sm:w-auto border border-[var(--glass-border)] px-7 py-3.5 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 hover:scale-[1.03] ${glowClass}`}
              style={
                {
                  backgroundColor: "var(--glass-bg)",
                  backdropFilter: "blur(10px)",
                  color: "var(--text-color)",
                  "--glow-bg": "var(--glass-bg)",
                } as React.CSSProperties
              }
            >
              <Code2 size={16} />
              <span>{isEn ? "Engineering Case Studies" : "Estudios de Caso"}</span>
            </a>
          </MagneticEffect>

          <MagneticEffect intensity={0.15} className="inline-flex w-full sm:w-auto">
            <Link
              href={`${linkPrefix}/sobre-mi`}
              className={`w-full sm:w-auto border border-[var(--glass-border)] px-6 py-3.5 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 hover:scale-[1.03] ${glowClass}`}
              style={
                {
                  backgroundColor: "var(--glass-bg)",
                  backdropFilter: "blur(10px)",
                  color: "var(--text-color)",
                  "--glow-bg": "var(--glass-bg)",
                } as React.CSSProperties
              }
            >
              <UserCheck size={16} />
              <span>{isEn ? "About the Author" : "Sobre el Autor"}</span>
            </Link>
          </MagneticEffect>
        </div>

        <div className="text-center">
          <p
            className="text-[11px] uppercase tracking-[0.2em] font-bold mb-3"
            style={{ color: "var(--text-muted)" }}
          >
            {isEn ? "Editorial Coverage" : "Áreas Técnicas Cubiertas"}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {displayTechStack.slice(0, 8).map((tech) => (
              <span
                key={tech}
                className={`px-3.5 py-1.5 border border-[var(--glass-border)] rounded-full text-xs font-semibold shadow-sm transition-colors ${glowClass}`}
                style={
                  {
                    backgroundColor: "var(--pill-bg)",
                    color: "var(--text-color)",
                    "--glow-bg": "var(--pill-bg)",
                  } as React.CSSProperties
                }
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
