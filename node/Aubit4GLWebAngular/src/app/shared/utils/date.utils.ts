/**
 * DBDATE handling. The 4GL runtime sends its DBDATE setting in the
 * PROGRAMSTARTUP env (e.g. "MDY4/") — the authoritative display/parse format
 * for DATE values. Dates arrive already formatted in this layout; these helpers
 * convert to/from ISO (yyyy-mm-dd) for the native date picker, and derive a
 * human placeholder.
 *
 * DBDATE grammar (Informix): the letters Y, M, D in display order; Y may be
 * followed by a digit (2 or 4) for the year width; any other char is the
 * separator. Examples: "MDY4/" = MM/DD/YYYY, "DMY2-" = DD-MM-YY,
 * "Y4MD" = YYYYMMDD (no separator).
 */

export interface DbDateFmt {
  order: ('Y' | 'M' | 'D')[];
  yearDigits: number;
  sep: string;
}

export function parseDbDate(fmt: string | undefined | null): DbDateFmt {
  const def: DbDateFmt = { order: ['M', 'D', 'Y'], yearDigits: 4, sep: '/' };
  if (!fmt) return def;
  const order: ('Y' | 'M' | 'D')[] = [];
  let yearDigits = 4;
  let sep = '';
  for (let i = 0; i < fmt.length; i++) {
    const ch = fmt[i].toUpperCase();
    if (ch === 'M' || ch === 'D' || ch === 'Y') {
      order.push(ch as 'Y' | 'M' | 'D');
      if (ch === 'Y' && /[0-9]/.test(fmt[i + 1] || '')) { yearDigits = parseInt(fmt[i + 1], 10); i++; }
    } else if (!/[0-9]/.test(ch)) {
      sep = fmt[i];
    }
  }
  if (order.length !== 3) return def;
  return { order, yearDigits, sep };
}

/** Human placeholder, e.g. "MM/DD/YYYY" */
export function dbdatePattern(fmt: string | undefined | null): string {
  const f = parseDbDate(fmt);
  const part = (c: 'Y' | 'M' | 'D') =>
    c === 'Y' ? 'Y'.repeat(f.yearDigits) : c.repeat(2);
  return f.order.map(part).join(f.sep);
}

/** DBDATE-formatted string (e.g. "07/24/2008") -> ISO "2008-07-24" ('' if unparseable) */
export function dbdateToIso(value: string, fmt: string | undefined | null): string {
  if (!value || !value.trim()) return '';
  const f = parseDbDate(fmt);
  const parts = f.sep ? value.trim().split(f.sep) : chunkFixed(value.trim(), f);
  if (parts.length !== 3) return '';
  const map: Record<string, string> = {};
  f.order.forEach((c, i) => { map[c] = parts[i]; });
  let y = map['Y'], m = map['M'], d = map['D'];
  if (y == null || m == null || d == null) return '';
  if (y.length === 2) y = (parseInt(y, 10) < 50 ? '20' : '19') + y;
  y = y.padStart(4, '0'); m = m.padStart(2, '0'); d = d.padStart(2, '0');
  if (!/^\d{4}$/.test(y) || !/^\d{2}$/.test(m) || !/^\d{2}$/.test(d)) return '';
  return `${y}-${m}-${d}`;
}

/** ISO "2008-07-24" -> DBDATE-formatted string per fmt */
export function isoToDbdate(iso: string, fmt: string | undefined | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const f = parseDbDate(fmt);
  const vals: Record<string, string> = {
    Y: f.yearDigits === 2 ? m[1].slice(2) : m[1],
    M: m[2],
    D: m[3],
  };
  return f.order.map(c => vals[c]).join(f.sep);
}

/** split a separator-less date string by the fixed widths in order */
function chunkFixed(value: string, f: DbDateFmt): string[] {
  const widths = f.order.map(c => (c === 'Y' ? f.yearDigits : 2));
  const out: string[] = [];
  let pos = 0;
  for (const w of widths) { out.push(value.substr(pos, w)); pos += w; }
  return out;
}
