/**
 * Decode the numeric text attribute the Aubit JSON driver puts on the wire
 * (e.g. DISPLAYAT "ATTRIBUTE":1280). Layout (incl/a4gl_libaubit4gl.h):
 *   colour = (attr >> 8) & 7   0 BLACK 1 RED 2 GREEN 3 YELLOW 4 BLUE 5 MAGENTA 6 CYAN 7 WHITE
 *   0x01000 REVERSE  0x02000 UNDERLINE  0x04000 BOLD  0x08000 BLINK
 *   0x10000 DIM      0x20000 INVISIBLE
 * -1 / 0 means "no attribute".
 *
 * NB: core/attribute.service.ts decodes a different (ExtJS-era) layout and is wrong
 * for this wire format; use this for anything coming from the JSON driver.
 */
const COLOURS = ['#000000', '#d32f2f', '#2e7d32', '#b58900', '#1565c0', '#c2185b', '#00838f', '#757575'];

export function attrToStyle(attr: number | string | undefined | null): { [css: string]: string } {
  const n = typeof attr === 'string' ? parseInt(attr, 10) : (attr ?? 0);
  const style: { [css: string]: string } = {};
  if (!n || n < 0 || isNaN(n)) return style;

  const colour = (n >> 8) & 7;
  if (colour !== 0) style['color'] = COLOURS[colour];
  if (n & 0x01000) {
    // reverse video: swap to a filled background in the foreground colour
    style['background-color'] = colour !== 0 ? COLOURS[colour] : '#1f2933';
    style['color'] = '#ffffff';
  }
  if (n & 0x02000) style['text-decoration'] = 'underline';
  if (n & 0x04000) style['font-weight'] = 'bold';
  if (n & 0x08000) style['text-decoration'] = (style['text-decoration'] ? style['text-decoration'] + ' ' : '') + 'overline';
  if (n & 0x10000) style['opacity'] = '0.6';
  if (n & 0x20000) style['visibility'] = 'hidden';
  return style;
}

/** One COLOR = ... [WHERE ...] entry of a form field (fcompile -json "colors"). */
export interface FieldColour { c: number; when?: any; }

/** A COLOR value is colour 0-7 plus the attribute bits; re-base it onto the wire layout attrToStyle decodes. */
export function formColourToStyle(c: number): { [css: string]: string } {
  return attrToStyle(((c & 7) << 8) | (c & ~7));
}

function likeToRegExp(pattern: string): RegExp {
  let re = '';
  for (const ch of pattern) re += ch === '%' || ch === '*' ? '.*' : ch === '_' || ch === '?' ? '.' : ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  return new RegExp('^' + re + '$', 's');
}

/** Evaluate a COLOR WHERE expression against the field's own content. rowIndex (1-based) feeds LINEISODD/LINEISEVEN. */
export function evalColourExpr(e: any, value: string, rowIndex: number): any {
  if (!e) return null;
  const ev = (x: any) => evalColourExpr(x, value, rowIndex);
  switch (e.t) {
    case 'int': return e.v;
    case 'str': return e.v;
    case 'field': return value;
    case 'special': return String(e.v).toUpperCase() === 'TRUE' ? true : String(e.v).toUpperCase() === 'FALSE' ? false : e.v;
    case 'odd': return rowIndex % 2 === 1;
    case 'even': return rowIndex % 2 === 0;
    case 'not': return !ev(e.e);
    case 'list': return (e.v as any[]).map(ev);
    case 'cmp': {
      const op = String(e.op).toUpperCase();
      const a = ev(e.a);
      if (op === 'ISNULL') return a === null || a === undefined || String(a).trim() === '';
      if (op === 'ISNOTNULL') return !(a === null || a === undefined || String(a).trim() === '');
      if (op === 'AND') return !!a && !!ev(e.b);
      if (op === 'OR') return !!a || !!ev(e.b);
      const b = ev(e.b);
      const same = (x: any, y: any) => cmpValues(x, y) === 0;
      if (op === 'BETWEEN') return cmpValues(a, b[0]) >= 0 && cmpValues(a, b[1]) <= 0;
      if (op === 'IN') return (b as any[]).some(x => same(a, x));
      if (op === 'LIKE' || op === 'MATCHES') return likeToRegExp(String(b)).test(String(a ?? '').trimEnd());
      if (op === 'NOTLIKE') return !likeToRegExp(String(b)).test(String(a ?? '').trimEnd());
      const r = cmpValues(a, b);
      switch (op) {
        case '=': case '==': return r === 0;
        case '<>': case '!=': return r !== 0;
        case '<': return r < 0;
        case '>': return r > 0;
        case '<=': return r <= 0;
        case '>=': return r >= 0;
      }
      return false;
    }
  }
  return null;
}

/** Numbers compare numerically when both sides look numeric, otherwise as text without trailing blanks. */
function cmpValues(a: any, b: any): number {
  const na = typeof a === 'number' ? a : (String(a ?? '').trim() !== '' && !isNaN(Number(a)) ? Number(a) : NaN);
  const nb = typeof b === 'number' ? b : (String(b ?? '').trim() !== '' && !isNaN(Number(b)) ? Number(b) : NaN);
  if (!isNaN(na) && !isNaN(nb)) return na < nb ? -1 : na > nb ? 1 : 0;
  const sa = String(a ?? '').trimEnd(), sb = String(b ?? '').trimEnd();
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/** The style of the first COLOR entry whose WHERE holds (an entry without WHERE always holds). */
export function fieldColourStyle(colors: FieldColour[] | undefined, value: string, rowIndex = 1): { [css: string]: string } | null {
  if (!colors?.length) return null;
  for (const c of colors) {
    if (!c.when || evalColourExpr(c.when, value, rowIndex)) {
      const s = formColourToStyle(c.c);
      return Object.keys(s).length ? s : null;
    }
  }
  return null;
}
