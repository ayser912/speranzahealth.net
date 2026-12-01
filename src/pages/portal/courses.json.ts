import type { APIRoute } from 'astro';
import { freeCourses, advancedCourses, formats, audiences, professions } from '../../content/portal';
import { contact } from '../../config/site';

/**
 * Public copy of the course list (src/content/portal.ts) for the portal server (gallery app,
 * cases.speranzahealth.net/portal/api), which checks enrolment requests and writes the team email from it.
 * Titles and option names only; nothing private.
 */
export const GET: APIRoute = () => {
  const body = {
    version: 1,
    generatedAt: new Date().toISOString(),
    platform: { email: contact.email, support: contact.supportEmail, whatsapp: contact.whatsappE164 },
    free: freeCourses.map((c) => ({ id: c.id, title: c.title })),
    advanced: advancedCourses.map((c) => ({ id: c.id, title: c.title })),
    formats: Object.fromEntries(Object.entries(formats).map(([k, v]) => [k, v.title])),
    audiences,
    professions,
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
