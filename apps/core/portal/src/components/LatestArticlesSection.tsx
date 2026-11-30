import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Layers, User } from "lucide-react";
import { BLOG_POSTS, getLocalizedBlogPost } from "@/data/blog-posts";

function extractLeadParagraph(markdown: string): string {
  const blocks = markdown
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter((b) => b && !b.startsWith("#") && !b.startsWith("~~~") && !b.startsWith("-") && !b.startsWith("1."));
  const clean = (blocks[0] || "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
  return clean.length > 320 ? `${clean.slice(0, 317).trim()}...` : clean;
}

export default function LatestArticlesSection({ lang }: { lang: string }) {
  const isEn = lang !== "es" && lang !== "pt";
  const prefix = lang === "es" ? "" : `/${lang}`;

  // Prioritize rich software engineering, mobile, performance, cartography & security guides on homepage
  const sortedPosts = [...BLOG_POSTS]
    .filter((p) => !p.slug.includes("sorteos"))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((post) => getLocalizedBlogPost(post, lang));

  const featuredPost = sortedPosts[0];
  const gridPosts = sortedPosts.slice(1, 10);

  const categories = Array.from(new Set(sortedPosts.map((p) => p.category))).slice(0, 6);

  return (
    <section
      id="articles"
      className="py-16 scroll-mt-20 relative border-t border-[var(--glass-border)] transition-colors"
    >
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest border mb-4"
              style={{
                backgroundColor: "color-mix(in srgb, var(--primary) 10%, transparent)",
                borderColor: "color-mix(in srgb, var(--primary) 30%, transparent)",
                color: "var(--accent-text)",
              }}
            >
              <BookOpen size={14} />
              <span>
                {isEn
                  ? `Engineering Library · ${BLOG_POSTS.length} Articles`
                  : `Biblioteca de Ingeniería · ${BLOG_POSTS.length} Artículos`}
              </span>
            </div>
            <h2
              className="text-3xl md:text-4xl font-extrabold transition-colors"
              style={{ color: "var(--text-color)" }}
            >
              {isEn ? "Featured Technical " : "Guías y Artículos "}
              <span
                className="text-transparent bg-clip-text"
                style={{
                  backgroundImage: "linear-gradient(to right, var(--primary), var(--tertiary))",
                }}
              >
                {isEn ? "Guides" : "Destacados"}
              </span>
            </h2>
            <p className="max-w-2xl mt-3 text-base" style={{ color: "var(--text-muted)" }}>
              {isEn
                ? "Deep architectural documentation, production code patterns, offline storage benchmarks, and web performance optimization guides."
                : "Documentación práctica basada en sistemas reales en producción: arquitectura móvil Offline-First, cartografía SVG, seguridad HTTP, compresión local y optimización Core Web Vitals."}
            </p>
          </div>

          <Link
            href={`${prefix}/blog`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold border transition-all hover:scale-[1.03] shrink-0 self-start md:self-auto"
            style={{
              backgroundColor: "var(--glass-bg)",
              borderColor: "var(--glass-border)",
              color: "var(--accent-text)",
            }}
          >
            <span>
              {isEn
                ? `View all ${BLOG_POSTS.length} articles`
                : `Ver los ${BLOG_POSTS.length} artículos`}
            </span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Topic Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-bold mr-1"
            style={{ color: "var(--text-muted)" }}
          >
            <Layers size={13} />
            {isEn ? "Topics:" : "Temas:"}
          </span>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`${prefix}/blog`}
              className="px-3 py-1 rounded-full text-xs font-semibold border transition-colors hover:border-[var(--primary)]"
              style={{
                backgroundColor: "var(--pill-bg)",
                borderColor: "var(--glass-border)",
                color: "var(--text-color)",
              }}
            >
              {cat}
            </Link>
          ))}
        </div>

        {/* Flagship Featured Article */}
        {featuredPost && (
          <Link
            href={`${prefix}/blog/${featuredPost.slug}`}
            className="group block rounded-2xl border p-6 md:p-8 mb-8 transition-all duration-300 hover:scale-[1.01] shadow-[0_12px_36px_rgba(0,0,0,0.08)] interactive-card"
            style={
              {
                backgroundColor: "var(--glass-bg)",
                borderColor: "var(--glass-border)",
                backdropFilter: "blur(12px)",
                "--glow-bg": "var(--glass-bg)",
              } as React.CSSProperties
            }
          >
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span
                className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full text-white"
                style={{ backgroundColor: "var(--btn-primary-bg)" }}
              >
                {isEn ? "Featured Guide" : "Guía Destacada"}
              </span>
              <span
                className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border"
                style={{
                  backgroundColor: "var(--pill-bg)",
                  borderColor: "var(--glass-border)",
                  color: "var(--accent-text)",
                }}
              >
                {featuredPost.category}
              </span>
              <span
                className="inline-flex items-center gap-1 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                <Clock size={12} />
                {featuredPost.readingTimeMinutes} min {isEn ? "read" : "de lectura"}
              </span>
              <span
                className="inline-flex items-center gap-1 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                <User size={12} />
                Percy Acha Taipe · {featuredPost.updatedAt}
              </span>
            </div>

            <h3
              className="text-2xl md:text-3xl font-extrabold mb-3 leading-tight group-hover:text-[var(--primary)] transition-colors"
              style={{ color: "var(--text-color)" }}
            >
              {featuredPost.title}
            </h3>

            <p className="text-base leading-relaxed mb-3" style={{ color: "var(--text-muted)" }}>
              {featuredPost.excerpt}
            </p>

            <p
              className="text-sm leading-relaxed mb-5 opacity-90"
              style={{ color: "var(--text-muted)" }}
            >
              {extractLeadParagraph(featuredPost.content)}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t" style={{ borderColor: "var(--glass-border)" }}>
              <div className="flex flex-wrap gap-2">
                {featuredPost.tags.slice(0, 5).map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md border"
                    style={{
                      borderColor: "var(--glass-border)",
                      color: "var(--text-muted)",
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <span
                className="inline-flex items-center gap-1.5 text-sm font-bold group-hover:translate-x-1 transition-transform"
                style={{ color: "var(--accent-text)" }}
              >
                {isEn ? "Read full technical guide" : "Leer guía técnica completa"}{" "}
                <ArrowRight size={15} />
              </span>
            </div>
          </Link>
        )}

        {/* 9 Recent Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {gridPosts.map((post) => (
            <Link
              key={post.slug}
              href={`${prefix}/blog/${post.slug}`}
              className="group rounded-2xl border p-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] shadow-[0_8px_32px_rgba(0,0,0,0.08)] interactive-card"
              style={
                {
                  backgroundColor: "var(--glass-bg)",
                  borderColor: "var(--glass-border)",
                  backdropFilter: "blur(12px)",
                  "--glow-bg": "var(--glass-bg)",
                } as React.CSSProperties
              }
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border"
                    style={{
                      backgroundColor: "var(--pill-bg)",
                      borderColor: "var(--glass-border)",
                      color: "var(--accent-text)",
                    }}
                  >
                    {post.category}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <Clock size={12} />
                    {post.readingTimeMinutes} min
                  </span>
                </div>

                <h3
                  className="text-lg font-bold mb-3 leading-snug group-hover:text-[var(--primary)] transition-colors line-clamp-2"
                  style={{ color: "var(--text-color)" }}
                >
                  {post.title}
                </h3>

                <p
                  className="text-sm leading-relaxed line-clamp-3 mb-5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {post.excerpt}
                </p>
              </div>

              <div
                className="pt-4 border-t flex items-center justify-between text-xs font-semibold"
                style={{ borderColor: "var(--glass-border)" }}
              >
                <span style={{ color: "var(--text-muted)" }}>{post.updatedAt}</span>
                <span
                  className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                  style={{ color: "var(--accent-text)" }}
                >
                  {isEn ? "Read guide" : "Leer guía"} <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
