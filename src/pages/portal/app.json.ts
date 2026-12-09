import type { APIRoute } from 'astro';
import { freeCourses, advancedCourses, formats, audiences, professions, type Reading } from '../../content/portal';
import { countryOptions, arabCodes } from '../../content/countries';
import { proTopics, videos, videoUrl, embedUrl } from '../../content/videos';
import { abwmCopy, abwmChecked, abwmPromoLead } from '../../content/pro/abwm';
import { communityCopy } from '../../content/pro/community';
import { proVideosCopy } from '../../content/pro/pro-videos';
import { reportSections, reportCopy } from '../../content/report-tool';
import { articleBySlug, articlePath } from '../../content/articles/index';
import { contact, site } from '../../config/site';
import { path, pages, credentialsHref, type PageKey } from '../../lib/routes';

/**
 * Content for the Speranza Health mobile app (9 Dec 2026, Aissar: «تطبيق كامل لبوابة التعليم والتدريب»).
 * The app reads this file when it opens (and keeps the last copy for offline use), so every change to the
 * courses, videos, ABWM, community or report-tool copy reaches the app without an app update.
 * Sources: src/content/portal.ts, videos.ts, countries.ts, report-tool.ts and src/content/pro/{abwm,community,
 * pro-videos}.ts — the same files the website pages use. The app is English only (Aissar, 9 Dec 2026), so only the
 * English text is published here. Nothing private: the same text is on the public pages.
 */
const origin = `https://${site.domain}`;
const abs = (p: string) => `${origin}${p}`;
/** Pages that the app shows natively instead of opening the website. */
const native: Partial<Record<PageKey, string>> = { reportTool: 'report', abwm: 'abwm', community: 'community', proVideos: 'videos' };

function reading(r: Reading) {
  if ('page' in r) return { url: abs(path('en', r.page)), label: pages[r.page].nav.en, ...(native[r.page] ? { screen: native[r.page] } : {}) };
  const a = articleBySlug(r.article);
  return a ? { url: abs(articlePath('en', a.slug)), label: a.en.card ?? a.en.h1 } : null;
}
/** Drops the search-engine title and description of a page copy. */
const body = <T extends { title: string; description: string }>({ title: _t, description: _d, ...rest }: T) => rest;
const related = (r?: { page?: PageKey; article?: string }) =>
  r?.page ? reading({ page: r.page }) : r?.article ? reading({ article: r.article }) : null;

export const GET: APIRoute = () => {
  const data = {
    version: 1,
    generatedAt: new Date().toISOString(),
    platform: {
      name: site.brandName,
      site: origin,
      support: contact.supportEmail,
      whatsapp: contact.whatsappE164,
      privacy: abs(path('en', 'legal')),
      education: abs(path('en', 'education')),
    },
    free: freeCourses.map((c) => ({
      id: c.id, icon: c.icon, title: c.title, desc: c.desc, learn: c.learn,
      read: c.read.map(reading).filter(Boolean),
      video: c.video,
    })),
    advanced: advancedCourses.map((c) => ({ id: c.id, title: c.title, desc: c.desc, modules: c.modules, includes: c.includes ?? [] })),
    formats: Object.fromEntries(Object.entries(formats).map(([k, v]) => [k, { title: v.title.en, desc: v.desc, onRequest: v.onRequest }])),
    audiences: Object.fromEntries(Object.entries(audiences).map(([k, v]) => [k, v.en])),
    professions: Object.fromEntries(Object.entries(professions).map(([k, v]) => [k, v.en])),
    countries: countryOptions('en'),
    arabCountries: arabCodes,
    videos: {
      copy: body(proVideosCopy.en),
      topics: proTopics.map((t) => ({ id: t.id, icon: t.icon, title: t.title.en, desc: t.desc.en, related: related(t.related) })),
      list: videos.filter((v) => v.audience === 'professionals').map((v) => ({
        code: v.code, platform: v.platform, topic: v.topic, title: v.title.en, date: v.date ?? null, url: videoUrl(v), embed: embedUrl(v),
      })),
    },
    abwm: { checked: abwmChecked, card: `${abwmPromoLead.en}.`, eligibilityUrl: 'https://abwmcertified.org/eligibility/', verifyUrl: abs(credentialsHref('en')), ...body(abwmCopy.en) },
    community: body(communityCopy.en),
    report: {
      copy: body(reportCopy.en),
      sections: reportSections.map((s) => ({
        id: s.id, title: s.title.en, calc: s.calc ?? null,
        fields: s.fields.map((f) => ({
          id: f.id, type: f.type, label: f.label.en, hint: f.hint?.en ?? null, options: f.options?.en ?? null,
          unit: f.unit?.en ?? null, min: f.min ?? null, max: f.max ?? null, step: f.step ?? null, span: !!f.span,
        })),
      })),
    },
  };
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
