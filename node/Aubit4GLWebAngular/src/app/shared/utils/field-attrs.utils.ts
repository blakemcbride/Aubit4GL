import { isoToDbdate } from './date.utils';

/**
 * Form field attributes from the .per file that the browser has to apply itself
 * (the JSON driver just forwards typed text): UPSHIFT/DOWNSHIFT, PICTURE, INCLUDE,
 * REQUIRED and DEFAULT.
 */

/** UPSHIFT / DOWNSHIFT, as typed */
export function applyShift(value: string, shift?: string | null): string {
  if (shift === 'up') return value.toUpperCase();
  if (shift === 'down') return value.toLowerCase();
  return value;
}

/**
 * PICTURE mask: '#' digit, 'A' letter, 'X' any character; every other character
 * is a literal that is inserted automatically. Characters that don't fit the
 * picture are dropped. Re-masking an already-masked value is stable.
 */
export function applyPicture(value: string, picture?: string | null): string {
  if (!picture) return value;
  const literals = new Set(picture.split('').filter(c => c !== '#' && c !== 'A' && c !== 'X'));
  // raw input = typed characters minus the mask's own literals
  const raw = value.split('').filter(c => !literals.has(c));
  let out = '';
  let ri = 0;
  for (const p of picture) {
    if (ri >= raw.length) break;
    if (p === '#' || p === 'A' || p === 'X') {
      // consume raw characters until one fits this slot (or none left)
      while (ri < raw.length) {
        const c = raw[ri++];
        if ((p === '#' && /[0-9]/.test(c)) || (p === 'A' && /[A-Za-z]/.test(c)) || p === 'X') { out += c; break; }
      }
    } else {
      out += p;
    }
  }
  // don't leave a dangling literal at the end
  while (out.length && literals.has(out[out.length - 1]) && out.length > raw.length) out = out.slice(0, -1);
  return out;
}

/** INCLUDE list ("N|Y" from the JSON form) -> allowed values */
export function parseInclude(include?: string | null): string[] {
  return include ? include.split('|').map(s => s.trim()).filter(s => s.length) : [];
}

/** DEFAULT attribute -> display text (TODAY in DBDATE format, quoted literals unquoted) */
export function resolveDefault(def: string | undefined | null, dbDate: string | undefined | null): string {
  if (def === undefined || def === null || def === '') return '';
  const d = String(def).trim();
  if (d.toUpperCase() === 'TODAY') {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return isoToDbdate(iso, dbDate);
  }
  return d.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
}

/**
 * FORMAT for numeric fields, e.g. "-####&.&&": '#' digit or blank, '&' digit or zero,
 * '-' floating minus sign, '.' decimal point; the integer part is right-aligned in
 * the picture. Non-numeric values are returned unchanged. Overflow gives '*'s.
 */
export function applyFormat(value: string, format?: string | null): string {
  if (!format) return value;
  const trimmed = value.trim();
  if (trimmed === '' || isNaN(Number(trimmed))) return value;
  const fmt = format.replace(/&amp;/g, '&');
  const dot = fmt.indexOf('.');
  const intPic = dot >= 0 ? fmt.substring(0, dot) : fmt;
  const decPic = dot >= 0 ? fmt.substring(dot + 1) : '';
  const num = Number(trimmed);
  const neg = num < 0;
  const fixed = Math.abs(num).toFixed(decPic.length);       // "1234.50"
  const [intDigits, decDigits = ''] = fixed.split('.');

  const slots = intPic.split('');
  const out: string[] = new Array(slots.length).fill(' ');
  let di = intDigits.length - 1;
  let firstDigit = slots.length;
  for (let i = slots.length - 1; i >= 0; i--) {
    const slot = slots[i];
    if (slot === '#' || slot === '&') {
      if (di >= 0) { out[i] = intDigits[di--]; firstDigit = i; }
      else if (slot === '&') { out[i] = '0'; firstDigit = i; }
    } else if (slot !== '-') {
      out[i] = slot;                                         // literal, e.g. ','
    }
  }
  const overflow = di >= 0 && intDigits.replace(/^0+(?=\d)/, '').length > 0 && di >= 0;
  if (overflow) return '*'.repeat(fmt.length);
  if (neg) {
    const p = firstDigit - 1;
    if (p < 0 || (slots[p] !== '-' && slots[p] !== '#')) return '*'.repeat(fmt.length);
    out[p] = '-';
  }
  return out.join('') + (dot >= 0 ? '.' + decDigits : '');
}
