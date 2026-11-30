// SERVER COMPONENT – fetches all data at build/request time, fully visible to Google
import type { Metadata } from "next";
import { getProjects, getSiteConfig, getSkills, getAIModels, Project } from "@atpdev/database";
import { translateProject, translateConfig, translateAiModel, translateSkill } from "@/utils/translate-server";
import { getUiDictionary } from "@/utils/i18n-ui";
import { getTechStackData } from "@/utils/tech-stack";

import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import Portfolio from "@/components/Portfolio";
import LatestArticlesSection from "@/components/LatestArticlesSection";
import ContactForm from "@/components/ContactForm";
import Footer from "@/components/Footer";
import { GlowWrapper } from "@/components/GlowWrapper";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const BASE_URL = "https://www.atpdev.dev";
  const path = lang === 'es' ? '' : `/${lang}`;
  const indexableLocales = ['es', 'en'];
  const shouldIndex = indexableLocales.includes(lang);

  return {
    robots: {
      index: shouldIndex,
      follow: true,
    },
    alternates: {
      canonical: `${BASE_URL}${path}`,
      languages: {
        "x-default": `${BASE_URL}`,
        ...Object.fromEntries(
          indexableLocales.map(l => [l, `${BASE_URL}${l === 'es' ? '' : '/' + l}`])
        )
      },
    },
  };
}

// Keep homepage editorial & AdSense policy-safe (exclude raffle/giveaway cards from homepage showcase)
const HOMEPAGE_EXCLUDED_SLUGS = new Set(["sorteos-pro", "descargador-pro"]);

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = (await params);

  const [projects, config, skills, aiModels] = await Promise.all([
    getProjects(),
    getSiteConfig(),
    getSkills(),
    getAIModels(),
  ]);

  const publicProjects = projects.filter(
    (p: Project) => p.status !== 'Privado' && !HOMEPAGE_EXCLUDED_SLUGS.has(p.slug || '')
  );

  const [tProjectsRaw, tConfig, tAiModels, tSkills] = await Promise.all([
    Promise.all(publicProjects.map(p => translateProject(p, lang))),
    translateConfig(config, lang),
    Promise.all(aiModels.map(m => translateAiModel(m, lang))),
    Promise.all(skills.map(s => translateSkill(s, lang))),
  ]);

  const tProjects = tProjectsRaw.map(({ long_description: _ld, screenshots: _sc, ...rest }) => ({
    ...rest,
    long_description: "",
    screenshots: [],
  }));

  const ui = getUiDictionary(lang);
  const { displayTechStack, augmentedSkills } = getTechStackData(tProjects, tSkills);

  const enableGlow = tConfig?.enable_glow_effect !== false;
  const glowStyle = tConfig?.glow_style || 'border';

  return (
    <main>
      <GlowWrapper enabled={enableGlow} className="w-full text-[var(--text-color)] transition-colors duration-500">
        {/* 1. Editorial Engineering Masthead */}
        <HeroSection config={tConfig} ui={ui} displayTechStack={displayTechStack} lang={lang} />
        {/* 2. Flagship Technical Articles & Guides FIRST (Content-first editorial structure) */}
        <LatestArticlesSection lang={lang} />
        {/* 3. Documented Engineering Case Studies */}
        <Portfolio projects={tProjects} ui={ui} aiModels={tAiModels} enableGlow={enableGlow} glowStyle={glowStyle} />
        {/* 4. Author Credentials & E-E-A-T Authority */}
        <AboutSection initialSkills={augmentedSkills} initialCredlyUrl={tConfig?.credly_url || ""} config={tConfig} lang={lang} uiDict={ui} enableGlow={enableGlow} glowStyle={glowStyle} />
        {/* 5. Editorial Contact & Footer */}
        <ContactForm config={tConfig} uiDict={ui} />
        <Footer config={tConfig} ui={ui} lang={lang} />
      </GlowWrapper>
    </main>
  );
}
