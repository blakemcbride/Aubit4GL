'use strict';
/**
 * Renders the JSON that `fcompile -json` writes for a form (labels, lines and fields at character positions) as an HTML
 * page that looks like the screen: a monospace grid, fields as boxes with their attributes in the tooltip. No dependency
 * on the VS Code API.
 */
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };

/** Flatten the layout tree to its leaf items, remembering which container each came from. */
function leaves(items, out = []) {
    for (const it of items || []) {
        if (!it || typeof it !== 'object' || it['type:'] === 'last') continue;
        if (Array.isArray(it.items) && it.type !== 'FormField') { out.push({ ...it, container: true }); leaves(it.items, out); } else out.push(it);
    }
    return out;
}

function fieldTooltip(f) {
    const w = f.widget || {};
    const bits = [`${f.name || f.colName}`, f.sqlType ? `type ${f.sqlType}` : '', w.type ? `widget ${w.type}` : '',
        f.required ? 'required' : '', f.defaultValue !== undefined ? `default ${f.defaultValue}` : '', f.include ? `include ${f.include}` : '',
        w.shift ? `${w.shift}shift` : '', w.picture ? `picture ${w.picture}` : '', f.format ? `format ${f.format}` : '', w.comments ? `comment: ${w.comments}` : '',
        f.tabIndex ? `tab order ${f.tabIndex}` : ''].filter(Boolean);
    return bits.join('\n');
}

/**
 * @param {object} form  parsed fcompile JSON
 * @returns {{html:string, fields:{name:string, colName:string, line:number}[]}}  html is the BODY content (see pageHtml)
 */
function renderForm(form) {
    const items = leaves(form.layout);
    const width = num(form.width) || 80, height = num(form.height) || 24;
    const parts = [];
    const fields = [];
    for (const it of items) {
        const x = num(it.posX), y = num(it.posY);
        switch (it.type) {
            case 'Label':
                parts.push(`<span class="lbl" style="left:${x}ch;top:${y}em">${esc(it.text)}</span>`);
                break;
            case 'HLine':
                parts.push(`<span class="hl${it.doubleLine ? ' dbl' : ''}" style="left:${x}ch;top:${y}em;width:${num(it.gridWidth)}ch"></span>`);
                break;
            case 'VLine':
                parts.push(`<span class="vl" style="left:${x}ch;top:${y}em;height:${num(it.gridHeight) || 1}em"></span>`);
                break;
            case 'FormField': {
                const w = it.widget || {};
                const wx = num(w.posX !== undefined ? w.posX : it.posX), wy = num(w.posY !== undefined ? w.posY : it.posY);
                const gw = Math.max(1, num(w.gridWidth) || num(w.width) || 1);
                const cls = ['fld', it.required ? 'req' : '', /check/i.test(w.type) ? 'chk' : '', /button/i.test(w.type) ? 'btn' : ''].filter(Boolean).join(' ');
                const label = /button/i.test(w.type) ? (w.text || it.colName) : '';
                parts.push(`<span class="${cls}" data-field="${esc(it.colName || it.name)}" data-row="${wy}" data-col="${Math.max(0, wx - 1)}" data-w="${gw}" title="${esc(fieldTooltip(it))}" style="left:${wx}ch;top:${wy}em;width:${gw}ch"><span class="tag">${esc(label || it.colName)}</span><span class="rz" title="drag to resize"></span></span>`);
                fields.push({ name: it.name, colName: it.colName });
                break;
            }
            default:
                if (it.container && (it.posX !== undefined || it.posY !== undefined)) {
                    const bw = num(it.width) || num(it.gridWidth), bh = num(it.height) || num(it.gridHeight);
                    if (bw && bh && it.type !== 'Screen') parts.push(`<span class="box" title="${esc(it.type)}" style="left:${x}ch;top:${y}em;width:${bw}ch;height:${bh}em"><span class="tag">${esc(it.type)}</span></span>`);
                }
        }
    }
    return { html: `<div class="screen" style="width:${width}ch;height:${height}em">${parts.join('')}</div>`, fields, width, height };
}

const CSS = `
body { margin: 0; padding: 12px; background: var(--vscode-editor-background, #fff); color: var(--vscode-editor-foreground, #222); font-family: var(--vscode-editor-font-family, monospace); }
.bar { font: 12px var(--vscode-font-family, sans-serif); opacity: .75; margin-bottom: 8px; }
.err { white-space: pre-wrap; color: var(--vscode-errorForeground, #c00); font: 12px var(--vscode-editor-font-family, monospace); }
.screen { position: relative; font-size: 14px; line-height: 1em; border: 1px solid var(--vscode-panel-border, #888); background: var(--vscode-editorWidget-background, transparent); padding: 4px; box-sizing: content-box; }
.screen > span { position: absolute; white-space: pre; }
.lbl { }
.hl { border-top: 1px solid currentColor; height: 0; margin-top: .5em; } .hl.dbl { border-top: 3px double currentColor; }
.vl { border-left: 1px solid currentColor; width: 0; }
.fld { height: 1em; box-sizing: border-box; border-bottom: 1px solid var(--vscode-focusBorder, #0078d4); background: var(--vscode-input-background, rgba(128,128,128,.15)); cursor: pointer; overflow: hidden; }
.fld.req { border-bottom-color: var(--vscode-errorForeground, #c00); }
.fld .tag { font-size: 10px; opacity: .55; line-height: 1em; vertical-align: top; }
.fld .rz { position: absolute; right: 0; top: 0; width: 5px; height: 100%; cursor: ew-resize; } .fld.dragging { opacity: .6; outline: 1px dashed var(--vscode-focusBorder, #0078d4); z-index: 5; }
.fld:hover { outline: 1px solid var(--vscode-focusBorder, #0078d4); }
.fld.chk { border: 1px solid currentColor; }
.fld.btn { border: 1px solid currentColor; border-radius: 3px; text-align: center; }
.box { border: 1px dashed var(--vscode-panel-border, #888); } .box .tag { font-size: 10px; opacity: .6; }
`;

/** The whole page (CSP: no external resources; the script only posts a message back to the extension). */
function pageHtml(bodyHtml, { title = 'Form preview', cspSource = '', nonce = '' } = {}) {
    const csp = `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';`;
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>${esc(title)}</title><style>${CSS}</style></head><body>${bodyHtml}
<script nonce="${nonce}">const vscode = acquireVsCodeApi();
// a click on a field jumps to its definition; dragging moves it (whole character cells); the right edge resizes it
const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;font-size:14px;line-height:1em;white-space:pre'; probe.textContent = '0000000000'; document.body.appendChild(probe);
const cell = () => ({ w: probe.getBoundingClientRect().width / 10, h: probe.getBoundingClientRect().height });
let drag = null;
document.addEventListener('mousedown', e => { const f = e.target.closest('.fld'); if (!f || e.button !== 0) return; drag = { f, x: e.clientX, y: e.clientY, resize: e.target.classList.contains('rz'), moved: false }; e.preventDefault(); });
document.addEventListener('mousemove', e => { if (!drag) return; const c = cell(); const dx = Math.round((e.clientX - drag.x) / c.w), dy = Math.round((e.clientY - drag.y) / c.h);
  if (dx || dy) drag.moved = true; drag.dx = dx; drag.dy = dy; drag.f.classList.toggle('dragging', drag.moved);
  if (drag.resize) drag.f.style.width = Math.max(1, +drag.f.dataset.w + dx) + 'ch'; else { drag.f.style.transform = 'translate(' + dx + 'ch,' + dy + 'em)'; } });
document.addEventListener('mouseup', () => { if (!drag) return; const d = drag, f = d.f; drag = null; f.classList.remove('dragging'); f.style.transform = '';
  const base = { row: +f.dataset.row, col: +f.dataset.col };
  if (!d.moved) vscode.postMessage({ field: f.dataset.field });
  else if (d.resize) vscode.postMessage({ resize: { ...base, dw: d.dx } });
  else vscode.postMessage({ move: { ...base, dx: d.dx, dy: d.dy } }); });
</script></body></html>`;
}

function errorBody(message) { return `<div class="bar">The form does not compile:</div><div class="err">${esc(message)}</div>`; }

/** 0-based line of a field's definition in the .per source (`tag = table.column ...` in ATTRIBUTES), or -1. */
function fieldLine(perText, colName) {
    const lines = perText.split(/\r?\n/);
    let inAttr = false;
    const re = new RegExp('=\\s*(?:[A-Za-z_]\\w*\\.)?' + String(colName).replace(/[^\w]/g, '') + '\\b', 'i');
    for (let i = 0; i < lines.length; i++) {
        if (/^\s*attributes\b/i.test(lines[i])) { inAttr = true; continue; }
        if (/^\s*instructions\b/i.test(lines[i])) inAttr = false;
        if (inAttr && re.test(lines[i])) return i;
    }
    return -1;
}

module.exports = { renderForm, pageHtml, errorBody, fieldLine, esc };
