/** Shapes of the website's content file (/portal/app.json) and of the portal server's answers. */

export interface ReadLink { url: string; label: string; screen?: 'report' | 'abwm' | 'community' | 'videos' }
export interface FreeCourse {
  id: string; icon: string; title: string; desc: string; learn: string[]; read: ReadLink[];
  video: { youtubeId: string } | null;
}
export interface Module { code: string; title: string; items?: string[] }
export interface AdvancedCourse { id: string; title: string; desc: string; modules: Module[]; includes: string[] }
export interface Format { title: string; desc: string; onRequest: boolean }
export interface VideoTopic { id: string; icon: string; title: string; desc: string; related: ReadLink | null }
export interface Video { code: string; platform: 'instagram' | 'youtube'; topic: string; title: string; date: string | null; url: string; embed: string }
export interface ReportField {
  id: string; type: 'text' | 'number' | 'date' | 'select' | 'checks' | 'textarea' | 'file';
  label: string; hint: string | null; options: string[] | null; unit: string | null;
  min: number | null; max: number | null; step: string | null; span: boolean;
}
export interface ReportSection { id: string; title: string; calc: 'area' | 'tissue' | null; fields: ReportField[] }

export interface Content {
  version: number;
  generatedAt: string;
  platform: { name: string; site: string; support: string; whatsapp: string; privacy: string; education: string };
  free: FreeCourse[];
  advanced: AdvancedCourse[];
  formats: Record<string, Format>;
  audiences: Record<string, string>;
  professions: Record<string, string>;
  countries: { code: string; name: string }[];
  arabCountries: string[];
  videos: {
    copy: {
      eyebrow: string; h1: string; lead: string; book: string; abwm: string; pitch: [string, string][];
      libH: string; libP: string; bandH: string; bandP: string; bookH: string; bookP: string; moreH: string;
    };
    topics: VideoTopic[];
    list: Video[];
  };
  abwm: {
    checked: string; eligibilityUrl: string; verifyUrl: string; card?: string;
    eyebrow: string; h1: string; lead: string; register: string; eligibility: string;
    whyH: string; why: [string, string, string][];
    certsH: string; certs: { code: string; full: string; who: string; list: string[] }[];
    candidate: string; detailsH: string; details: [string, string][];
    source: string; sourceTail: string; sourceLink: string;
    progH: string; prog: string[]; progBy: string; verify: string;
    stepsH: string; steps: [string, string][];
    regH: string; regP: string; topic: string; submit: string; independent: string;
  };
  community: {
    eyebrow: string; h1: string; lead: string; join: string; rulesCta: string;
    offerH: string; offer: [string, string, string][];
    rulesH: string; rulesLead: string; rules: [string, string][];
    howH: string; how: [string, string][];
    formH: string; formP: string; topic: string; submit: string;
    toolH: string; toolP: string; tool: string;
  };
  report: {
    copy: Record<string, string> & { how: unknown; privacy: unknown };
    sections: ReportSection[];
  };
}

export type RequestStatus = 'new' | 'coordinating' | 'confirmed' | 'cancelled';
export interface RequestSummary {
  id: string; ref: string; course: string; format: string; audience: string; participants: number;
  status: RequestStatus; createdAt: string;
}
export interface User {
  name: string; username: string; email: string; profession: string; country: string; lang: string; createdAt: string;
  progress: Record<string, { s: string; d?: string }>;
  requests: RequestSummary[];
  /** signed link to the profile photo, or null */
  avatar?: string | null;
  chatBlocked?: boolean;
}
