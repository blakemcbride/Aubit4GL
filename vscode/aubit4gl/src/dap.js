'use strict';
/** Debug Adapter Protocol framing: "Content-Length: n\r\n\r\n{json}". */

/** Incremental parser: push(chunk) returns the complete messages received so far. */
class Reader {
    constructor() { this.buf = Buffer.alloc(0); }
    push(chunk) {
        this.buf = Buffer.concat([this.buf, chunk]);
        const out = [];
        for (;;) {
            const i = this.buf.indexOf('\r\n\r\n');
            if (i < 0) break;
            const m = /Content-Length: *(\d+)/i.exec(this.buf.slice(0, i).toString());
            if (!m) { this.buf = this.buf.slice(i + 4); continue; }
            const len = parseInt(m[1], 10);
            if (this.buf.length < i + 4 + len) break;
            try { out.push(JSON.parse(this.buf.slice(i + 4, i + 4 + len).toString('utf8'))); } catch (e) { /* skip a corrupt message */ }
            this.buf = this.buf.slice(i + 4 + len);
        }
        return out;
    }
}

const frame = msg => { const body = JSON.stringify(msg); return `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`; };

module.exports = { Reader, frame };
