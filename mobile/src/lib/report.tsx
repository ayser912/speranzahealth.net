import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { ReportField, ReportSection } from './types';

/**
 * Wound report tool on the phone: the same sections (from the website) and the same calculations as the website tool
 * (area = length × width, % change against the previous area, tissue total).
 * Everything stays in the app's memory: nothing is sent, nothing is saved, and the entries are gone when the app is
 * closed. The photo stays on the phone and is only placed inside the report.
 */
export type Values = Record<string, string | string[]>;
export interface Photo { uri: string; base64?: string | null; mime?: string | null }

const fmt = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
export const format = (n: number) => fmt.format(n);
export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

export function num(v: Values, id: string) {
  const s = v[id];
  const n = typeof s === 'string' && s.trim() !== '' ? Number(s.replace(',', '.')) : NaN;
  return Number.isFinite(n) ? n : NaN;
}

export function areaInfo(v: Values, t: Record<string, string>) {
  const l = num(v, 'length'), w = num(v, 'width'), prev = num(v, 'prevArea');
  if (!(l > 0 && w > 0)) return null;
  const area = Math.round(l * w * 100) / 100;
  let change = '';
  if (prev > 0) {
    const pct = Math.round(((area - prev) / prev) * 1000) / 10;
    change = pct === 0 ? t.same : `${pct < 0 ? t.down : t.up} ${fmt.format(Math.abs(pct))}%`;
  }
  return { area, change };
}
const TISSUE = ['gran', 'epi', 'slough', 'necrotic'];
export const tissueAny = (v: Values) => TISSUE.some((id) => Number.isFinite(num(v, id)));
export const tissueSum = (v: Values) => TISSUE.map((id) => num(v, id)).filter(Number.isFinite).reduce((a, b) => a + b, 0);

/** Range check for a number field; returns the message or ''. */
export function numberError(f: ReportField, raw: string | string[] | undefined, t: Record<string, string>) {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return '';
  const n = Number(s.replace(',', '.'));
  if (!Number.isFinite(n)) return t.errNum;
  if ((f.min != null && n < f.min) || (f.max != null && n > f.max)) {
    return f.max != null ? t.errRange.replace('{min}', String(f.min ?? 0)).replace('{max}', String(f.max)) : t.errMin.replace('{min}', String(f.min ?? 0));
  }
  return '';
}
export const dateError = (raw: string | string[] | undefined) => {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return s && !/^\d{4}-\d{2}-\d{2}$/.test(s) ? 'Use the format YYYY-MM-DD.' : '';
};

function valueOf(f: ReportField, v: Values): string {
  const raw = v[f.id];
  if (f.type === 'checks') return Array.isArray(raw) ? raw.join(', ') : '';
  if (f.type === 'file') return '';
  const s = typeof raw === 'string' ? raw.trim() : '';
  return s && f.unit ? (f.unit === '%' ? `${s}%` : `${s} ${f.unit}`) : s;
}

export interface Built { sections: { title: string; rows: [string, string][]; photo: boolean }[]; filled: number; text: string; sub: string }

export function buildReport(sections: ReportSection[], v: Values, t: Record<string, string>, photo: Photo | null): Built {
  const sub = [valueOf({ id: 'pcode', type: 'text' } as ReportField, v), valueOf({ id: 'date', type: 'date' } as ReportField, v)].filter(Boolean).join(' · ');
  const lines = [t.reportH + (sub ? ` — ${sub}` : ''), ''];
  const out: Built['sections'] = [];
  let filled = 0;
  for (const s of sections) {
    const rows: [string, string][] = [];
    for (const f of s.fields) { const x = valueOf(f, v); if (x) rows.push([f.label, x]); }
    if (s.calc === 'area') { const a = areaInfo(v, t); if (a) { rows.push([t.area, `${fmt.format(a.area)} cm²`]); if (a.change) rows.push([t.change, a.change]); } }
    if (s.calc === 'tissue' && tissueAny(v)) rows.push([t.tissueSum, `${fmt.format(tissueSum(v))}%`]);
    const hasPhoto = s.id === 'photo' && !!photo;
    if (!rows.length && !hasPhoto) continue;
    filled += rows.length + (hasPhoto ? 1 : 0);
    out.push({ title: s.title, rows, photo: hasPhoto });
    lines.push(s.title, ...rows.map(([k, x]) => `- ${k}: ${x}`), '');
  }
  lines.push(t.foot);
  return { sections: out, filled, text: lines.join('\n'), sub };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** Printable HTML (A4) for the PDF / print dialog. The logo and the photo are embedded; nothing is loaded from the internet. */
export function reportHtml(b: Built, t: Record<string, string>, photo: Photo | null, logoSvg: string) {
  const img = photo?.base64 ? `data:${photo.mime || 'image/jpeg'};base64,${photo.base64}` : photo?.uri || '';
  const secs = b.sections.map((s) => `
    <section>
      <h3>${esc(s.title)}</h3>
      ${s.rows.length ? `<dl>${s.rows.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>` : ''}
      ${s.photo && img ? `<img class="photo" src="${img}" alt="${esc(s.title)}"/>` : ''}
    </section>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Inter, Arial, sans-serif; color: #0E1B18; font-size: 11pt; line-height: 1.45; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #0A6B52; padding-bottom: 10px; margin-bottom: 14px; }
  header h1 { font-size: 18pt; margin: 0 0 4px; color: #071A16; }
  header p { margin: 0; color: #4A5B56; }
  header .logo svg { width: 150px; height: auto; }
  section { break-inside: avoid; border: 1px solid #DCE5E2; border-radius: 8px; padding: 10px 12px; margin: 0 0 10px; }
  h3 { margin: 0 0 6px; font-size: 12pt; color: #0A6B52; }
  dl { display: grid; grid-template-columns: 38% 1fr; gap: 4px 12px; margin: 0; }
  dt { color: #4A5B56; } dd { margin: 0; font-weight: 600; }
  .photo { max-width: 100%; max-height: 90mm; border-radius: 6px; margin-top: 6px; }
  .sign { display: flex; gap: 24px; margin-top: 22px; }
  .sign span { flex: 1; border-top: 1px solid #0E1B18; padding-top: 4px; color: #4A5B56; font-size: 10pt; }
  footer { margin-top: 16px; font-size: 9pt; color: #4A5B56; }
</style></head><body>
  <header><div><h1>${esc(t.reportH)}</h1>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}</div><div class="logo">${logoSvg}</div></header>
  ${secs}
  <div class="sign"><span>${esc(t.signature)}</span><span>${esc(t.stamp)}</span></div>
  <footer>${esc(t.foot)}</footer>
</body></html>`;
}

/* ---------- in-memory store, so the entries survive leaving the builder until the app is closed ---------- */
interface Store { values: Values; setValues: (v: Values) => void; photo: Photo | null; setPhoto: (p: Photo | null) => void; reset: () => void }
const Ctx = createContext<Store | null>(null);
export function ReportProvider({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<Values>({ date: today() });
  const [photo, setPhoto] = useState<Photo | null>(null);
  const value = useMemo(() => ({ values, setValues, photo, setPhoto, reset: () => { setValues({ date: today() }); setPhoto(null); } }), [values, photo]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useReport() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useReport outside ReportProvider');
  return v;
}
/** Whether a section has any entry (the date alone does not count, as on the website). */
export function sectionFilled(s: ReportSection, v: Values, photo: Photo | null) {
  return s.fields.some((f) => {
    if (f.type === 'file') return !!photo;
    if (f.id === 'date') return false;
    const x = v[f.id];
    return Array.isArray(x) ? x.length > 0 : typeof x === 'string' && x.trim() !== '';
  });
}
