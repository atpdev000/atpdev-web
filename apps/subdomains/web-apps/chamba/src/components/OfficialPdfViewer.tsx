'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';

interface OfficialPdfEmbedProps {
  slug: string;
  fileUrl: string;
  title: string;
}

/**
 * Loads the proxied official PDF iframe strictly on the client after hydration
 * so Googlebot never discovers /api/bases-doc/* URLs blocked by robots.txt.
 */
export function OfficialPdfEmbed({ slug, fileUrl, title }: OfficialPdfEmbedProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const proxySrc = `/api/bases-doc/${encodeURIComponent(slug)}?raw_pdf=1&file_url=${encodeURIComponent(fileUrl)}`;

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-[520px] bg-white">
      {mounted ? (
        <iframe
          src={proxySrc}
          className="w-full h-full border-0 bg-white"
          title={title}
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
          Cargando visor oficial de bases...
        </div>
      )}
    </div>
  );
}

interface ServirDocxButtonProps {
  slug: string;
}

/**
 * Client-side download trigger for SERVIR .docx files without emitting a crawlable
 * <a href="/api/bases-doc/..."> link in SSR HTML.
 */
export function ServirDocxButton({ slug }: ServirDocxButtonProps) {
  const url = `/api/bases-doc/${encodeURIComponent(slug)}?format=docx`;

  return (
    <button
      type="button"
      onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
      className="w-full py-2.5 px-4 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
    >
      <FileText size={14} />
      <span>Word Oficial SERVIR (.docx)</span>
      <ExternalLink size={12} />
    </button>
  );
}

