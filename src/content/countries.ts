/**
 * Countries for the course portal sign-up (Aissar, 1 Dec 2026: «الدولة خليها مثل المهنة اختيارات بأسماء كل البلدان»).
 * ISO 3166-1 alpha-2 codes; the names are generated in Arabic and English at build time (Intl.DisplayNames),
 * so there is nothing to translate by hand. Uninhabited territories are left out.
 * `nameOverrides` fixes names that should read differently on the platform.
 * The account stores the code (e.g. "JO"); the portal server turns it back into a name.
 */
import type { Lang } from '../config/site';

export const countryCodes = (
  'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK ' +
  'CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ ' +
  'GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU ' +
  'LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH ' +
  'PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL ' +
  'TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
).split(' ');

export const nameOverrides: Record<string, Record<Lang, string>> = {
  PS: { ar: 'فلسطين', en: 'Palestine' },
};

/** Arab countries, shown as a first group in the list (the platform's main audience). */
export const arabCodes = 'AE BH DJ DZ EG IQ JO KM KW LB LY MA MR OM PS QA SA SD SO SY TN YE'.split(' ');

/** Sorted { code, name } options for a select in the given language. */
export function countryOptions(lang: Lang) {
  const dn = new Intl.DisplayNames([lang], { type: 'region' });
  const collator = new Intl.Collator(lang);
  return countryCodes
    .map((code) => ({ code, name: nameOverrides[code]?.[lang] ?? dn.of(code) ?? code }))
    .sort((a, b) => collator.compare(a.name, b.name));
}
