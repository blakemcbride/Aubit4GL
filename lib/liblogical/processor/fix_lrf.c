/*
 * fix_lrf - repair .lrf files broken by the uninitialised rb/entry bug
 *           in LR_save_file (csv/layout, json/layout).
 *
 * Symptom: header cells (fixed_text set) carry garbage rb/entry values like
 *          rb=32694 entry=1867157736, so start_block/end_block in the CSV
 *          processor never load or print them.
 *
 * Fix:     for any cell with non-empty fixed_text, set rb = rbx[block].rb
 *          (the rb of the layout block the cell lives in) and entry = 0.
 *          process_block ignores fixed_text cells when matching incoming
 *          data, so the entry value is harmless.
 *
 * Usage:   fix_lrf input.lrf report.l output.lrf
 *
 * The .lrf format is: three ASCII header lines followed by the binary
 * block/cell data written by csv_io.c::write_csv (same layout for json_io.c).
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../common/a4gl_lle.h"

struct cell {
    int x;
    int y;
    int rb;
    int entry;
    char *fixed_text;  /* may be NULL */
};

struct block {
    int nrows;
    int ncols;
    int ncells;
    int cap;
    struct cell *cells;
};

static int read_int(FILE *f, int *out) {
    return fread(out, sizeof(int), 1, f) == 1;
}

static char *read_string(FILE *f) {
    int len;
    char *buf;
    if (!read_int(f, &len)) return NULL;
    if (len == -1) return NULL;
    buf = malloc(len + 1);
    if (len > 0) {
        if (fread(buf, len, 1, f) != 1) { free(buf); return NULL; }
    }
    buf[len] = 0;
    return buf;
}

static void write_int(FILE *f, int v) {
    fwrite(&v, sizeof(int), 1, f);
}

static void write_string(FILE *f, const char *s) {
    int len;
    if (s == NULL) { write_int(f, -1); return; }
    len = (int) strlen(s);
    write_int(f, len);
    if (len) fwrite(s, len, 1, f);
}

int main(int argc, char *argv[]) {
    FILE *fin, *fout;
    char hdr1[512], hdr2[512], hdr3[512];
    int nblocks, a, i;
    struct block *blocks;
    struct r_report *report;
    struct s_rbx *rbx;
    int rbs;
    int fixed_count = 0;

    if (argc != 4) {
        fprintf(stderr, "Usage: %s input.lrf report.l output.lrf\n", argv[0]);
        return 2;
    }

    /* 1. Load the report and derive rbx so we know each block's real rb. */
    report = read_report_output(argv[2]);
    if (!report) {
        fprintf(stderr, "Cannot read report file: %s\n", argv[2]);
        return 2;
    }
    obtain_rbs_rbx(report, &rbs, &rbx);

    /* 2. Open the input .lrf and read its 3-line ASCII header. */
    fin = fopen(argv[1], "r");
    if (!fin) {
        fprintf(stderr, "Cannot open input lrf: %s\n", argv[1]);
        return 2;
    }
    if (!fgets(hdr1, sizeof(hdr1), fin) ||
        !fgets(hdr2, sizeof(hdr2), fin) ||
        !fgets(hdr3, sizeof(hdr3), fin)) {
        fprintf(stderr, "lrf header truncated\n");
        return 2;
    }

    /* 3. Read the binary block/cell data. */
    if (!read_int(fin, &nblocks)) {
        fprintf(stderr, "lrf body truncated (nblocks)\n");
        return 2;
    }
    if (nblocks != rbs) {
        fprintf(stderr, "Warning: lrf has %d blocks, report has %d. "
                        "Headers in extra blocks will be left untouched.\n",
                nblocks, rbs);
    }

    blocks = calloc(nblocks, sizeof(struct block));
    for (a = 0; a < nblocks; a++) {
        if (!read_int(fin, &blocks[a].nrows) ||
            !read_int(fin, &blocks[a].ncols)) {
            fprintf(stderr, "Truncated at block %d header\n", a);
            return 2;
        }
        if (blocks[a].nrows == 0) continue;
        blocks[a].cap = 16;
        blocks[a].cells = malloc(blocks[a].cap * sizeof(struct cell));
        for (;;) {
            int x, y;
            struct cell c;
            if (!read_int(fin, &x) || !read_int(fin, &y)) {
                fprintf(stderr, "Truncated mid-cell in block %d\n", a);
                return 2;
            }
            if (x == -1 && y == -1) break;
            if (!read_int(fin, &c.rb) || !read_int(fin, &c.entry)) {
                fprintf(stderr, "Truncated mid-cell in block %d\n", a);
                return 2;
            }
            c.fixed_text = read_string(fin);
            c.x = x;
            c.y = y;
            if (blocks[a].ncells == blocks[a].cap) {
                blocks[a].cap *= 2;
                blocks[a].cells = realloc(blocks[a].cells,
                                          blocks[a].cap * sizeof(struct cell));
            }
            blocks[a].cells[blocks[a].ncells++] = c;
        }
    }
    fclose(fin);

    /* 4. Repair: any cell with non-empty fixed_text gets rb = rbx[a].rb,
     *    entry = 0 -- but only if rb/entry currently look bogus. A cell
     *    that already has sane values is left alone. */
    for (a = 0; a < nblocks && a < rbs; a++) {
        for (i = 0; i < blocks[a].ncells; i++) {
            struct cell *c = &blocks[a].cells[i];
            if (c->fixed_text && c->fixed_text[0]) {
                int sane = 0;
                int b;
                for (b = 0; b < rbs; b++) {
                    if (c->rb == rbx[b].rb) { sane = 1; break; }
                }
                if (!sane) {
                    c->rb = rbx[a].rb;
                    c->entry = 0;
                    fixed_count++;
                }
            }
        }
    }

    /* 5. Write the output: same ASCII header, repaired binary body. */
    fout = fopen(argv[3], "w");
    if (!fout) {
        fprintf(stderr, "Cannot write output: %s\n", argv[3]);
        return 2;
    }
    fputs(hdr1, fout);
    fputs(hdr2, fout);
    fputs(hdr3, fout);
    write_int(fout, nblocks);
    for (a = 0; a < nblocks; a++) {
        write_int(fout, blocks[a].nrows);
        write_int(fout, blocks[a].ncols);
        for (i = 0; i < blocks[a].ncells; i++) {
            struct cell *c = &blocks[a].cells[i];
            if (c->rb < 0) continue;  /* same gate as write_csv */
            write_int(fout, c->x);
            write_int(fout, c->y);
            write_int(fout, c->rb);
            write_int(fout, c->entry);
            write_string(fout, c->fixed_text);
        }
        write_int(fout, -1);
        write_int(fout, -1);
    }
    fclose(fout);

    printf("Fixed %d header cell(s). Wrote %s\n", fixed_count, argv[3]);
    return 0;
}
