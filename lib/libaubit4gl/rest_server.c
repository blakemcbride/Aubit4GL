#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
/*
 * REST/JSON function server for Aubit4GL (part of libaubit4gl).
 *
 * The functions to serve are compiled into a shared library with "4glpc --as-dll"; an API description
 * (rest_api.json, written by tools/rest/gen-rest.js) names that library and gives each function's
 * parameter and return types. From 4GL:
 *
 *      main
 *          call run_rest_server("rest_api.json")      # loads it, then serves requests on stdin/stdout
 *      end main
 *
 *      call rest_register("rest_api.json") returning n   # just load it; n = number of functions, -1 on error
 *
 * The file is searched for in the current directory, then along DBPATH; the library named in it is
 * looked for next to the JSON file, then by name (LD_LIBRARY_PATH ...), then along DBPATH.
 *
 * Protocol: one JSON object per line on stdin, one JSON object per line on the original stdout.
 *
 *   request : {"id":7,"fn":"add","args":[1,2]}                 positional
 *             {"id":7,"fn":"add","params":{"a":1,"b":2}}        named (the 4GL parameter names)
 *   response: {"id":7,"ok":true,"status":0,"result":[3]}
 *             {"id":7,"ok":false,"error":{"code":"bad_args","message":"..."}}
 *
 * "result" is an array, one entry per RETURNed value, in order. The 4GL program's own output
 * (DISPLAY, ERROR, ...) is redirected to stderr so it can never corrupt the protocol.
 * Calls are atomic: this process handles one request at a time. A gateway (tools/rest/gateway.js)
 * runs several of these processes. CHAR NULL and "" are the same thing in 4GL, so a CHAR NULL comes
 * back as ""; numeric NULLs come back as JSON null.
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <dlfcn.h>
#include <math.h>
#include <unistd.h>
#include "a4gl_libaubit4gl_int.h"
#include "a4gl_rest.h"

typedef struct {
    const char *name;                 /* lower case 4GL function name */
    int (*fn)(int);                   /* aclfgl_<name>(nargs): returns the number of values it RETURNed */
    int nparams;
    const char *const *param_names;   /* parameter names as written in the 4GL source */
    const char *const *param_decl;    /* type text for messages */
    const int *param_types;           /* REST_* */
    int nreturns;
    const int *return_types;          /* REST_* */
} a4gl_rest_function;

static a4gl_rest_function *rest_table = NULL;      /* built from the API file by load_api() */

/* ---------------------------------------------------------------- JSON parsing (small, strict) */
typedef enum { J_NULL, J_BOOL, J_NUM, J_STR, J_ARR, J_OBJ } jtype;
typedef struct jval {
    jtype t;
    double num;            /* J_NUM, J_BOOL (0/1) */
    int is_int;            /* J_NUM written without '.', 'e' */
    char *str;             /* J_STR value */
    char *key;             /* member name when this value is a member of an object */
    struct jval *kids;     /* J_ARR elements / J_OBJ members */
    int nkids;
} jval;

typedef struct { const char *p; const char *err; } jparser;

static void skip_ws(jparser *j) { while (*j->p == ' ' || *j->p == '\t' || *j->p == '\r' || *j->p == '\n') j->p++; }

static int hexval(int c) { return c >= '0' && c <= '9' ? c - '0' : c >= 'a' && c <= 'f' ? c - 'a' + 10 : c >= 'A' && c <= 'F' ? c - 'A' + 10 : -1; }

static void put_utf8(char **o, unsigned cp) {
    if (cp < 0x80) *(*o)++ = (char) cp;
    else if (cp < 0x800) { *(*o)++ = 0xC0 | (cp >> 6); *(*o)++ = 0x80 | (cp & 0x3F); }
    else if (cp < 0x10000) { *(*o)++ = 0xE0 | (cp >> 12); *(*o)++ = 0x80 | ((cp >> 6) & 0x3F); *(*o)++ = 0x80 | (cp & 0x3F); }
    else { *(*o)++ = 0xF0 | (cp >> 18); *(*o)++ = 0x80 | ((cp >> 12) & 0x3F); *(*o)++ = 0x80 | ((cp >> 6) & 0x3F); *(*o)++ = 0x80 | (cp & 0x3F); }
}

static char *jparse_string(jparser *j) {
    char *out = malloc(strlen(j->p) + 1), *o = out;
    j->p++;                                      /* past opening quote */
    while (*j->p && *j->p != '"') {
        if (*j->p == '\\') {
            j->p++;
            switch (*j->p) {
            case 'n': *o++ = '\n'; break; case 't': *o++ = '\t'; break; case 'r': *o++ = '\r'; break;
            case 'b': *o++ = '\b'; break; case 'f': *o++ = '\f'; break;
            case '"': case '\\': case '/': *o++ = *j->p; break;
            case 'u': {
                unsigned cp = 0; int k;
                for (k = 1; k <= 4; k++) { int h = hexval(j->p[k]); if (h < 0) { j->err = "bad \\u escape"; free(out); return NULL; } cp = cp * 16 + h; }
                j->p += 4;
                if (cp >= 0xD800 && cp < 0xDC00 && j->p[1] == '\\' && j->p[2] == 'u') {   /* surrogate pair */
                    unsigned lo = 0;
                    for (k = 3; k <= 6; k++) { int h = hexval(j->p[k]); if (h < 0) break; lo = lo * 16 + h; }
                    if (lo >= 0xDC00 && lo < 0xE000) { cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00); j->p += 6; }
                }
                put_utf8(&o, cp);
                break;
            }
            default: j->err = "bad escape"; free(out); return NULL;
            }
            j->p++;
        } else if ((unsigned char) *j->p < 0x20) { j->err = "control character in string"; free(out); return NULL; }
        else *o++ = *j->p++;
    }
    if (*j->p != '"') { j->err = "unterminated string"; free(out); return NULL; }
    j->p++;
    *o = 0;
    return out;
}

static void jfree(jval *v) {
    int i;
    for (i = 0; i < v->nkids; i++) jfree(&v->kids[i]);
    free(v->kids); free(v->str); free(v->key);
    memset(v, 0, sizeof *v);
}

static int jparse_value(jparser *j, jval *out, int depth) {
    memset(out, 0, sizeof *out);
    if (depth > 32) { j->err = "nested too deep"; return 0; }
    skip_ws(j);
    if (*j->p == '"') { out->t = J_STR; out->str = jparse_string(j); return out->str != NULL; }
    if (*j->p == '{' || *j->p == '[') {
        int obj = *j->p == '{', cap = 0;
        char close = obj ? '}' : ']';
        out->t = obj ? J_OBJ : J_ARR;
        j->p++; skip_ws(j);
        if (*j->p == close) { j->p++; return 1; }
        for (;;) {
            jval kid; char *key = NULL;
            skip_ws(j);
            if (obj) {
                if (*j->p != '"') { j->err = "object key expected"; return 0; }
                key = jparse_string(j); if (!key) return 0;
                skip_ws(j);
                if (*j->p != ':') { free(key); j->err = "':' expected"; return 0; }
                j->p++;
            }
            if (!jparse_value(j, &kid, depth + 1)) { free(key); return 0; }
            kid.key = key;
            if (out->nkids == cap) { cap = cap ? cap * 2 : 8; out->kids = realloc(out->kids, cap * sizeof(jval)); }
            out->kids[out->nkids++] = kid;
            skip_ws(j);
            if (*j->p == ',') { j->p++; continue; }
            if (*j->p == close) { j->p++; return 1; }
            j->err = obj ? "',' or '}' expected" : "',' or ']' expected";
            return 0;
        }
    }
    if (!strncmp(j->p, "true", 4)) { out->t = J_BOOL; out->num = 1; j->p += 4; return 1; }
    if (!strncmp(j->p, "false", 5)) { out->t = J_BOOL; out->num = 0; j->p += 5; return 1; }
    if (!strncmp(j->p, "null", 4)) { out->t = J_NULL; j->p += 4; return 1; }
    if (*j->p == '-' || (*j->p >= '0' && *j->p <= '9')) {
        char *end; const char *q;
        out->t = J_NUM; out->num = strtod(j->p, &end);
        if (end == j->p) { j->err = "bad number"; return 0; }
        out->is_int = 1;
        for (q = j->p; q < end; q++) if (*q == '.' || *q == 'e' || *q == 'E') out->is_int = 0;
        j->p = end;
        return 1;
    }
    j->err = "unexpected character";
    return 0;
}

static jval *jget(jval *obj, const char *key) {
    int i;
    if (obj->t != J_OBJ) return NULL;
    for (i = 0; i < obj->nkids; i++) if (obj->kids[i].key && !strcmp(obj->kids[i].key, key)) return &obj->kids[i];
    return NULL;
}

/* ---------------------------------------------------------------- JSON output */
typedef struct { char *buf; size_t len, cap; } sbuf;

static void sb_put(sbuf *b, const char *s, size_t n) {
    if (b->len + n + 1 > b->cap) { b->cap = (b->len + n + 1) * 2; b->buf = realloc(b->buf, b->cap); }
    memcpy(b->buf + b->len, s, n); b->len += n; b->buf[b->len] = 0;
}
static void sb_str(sbuf *b, const char *s) { sb_put(b, s, strlen(s)); }
static void sb_json_string(sbuf *b, const char *s) {
    sb_put(b, "\"", 1);
    for (; *s; s++) {
        unsigned char c = (unsigned char) *s;
        char tmp[8];
        if (c == '"') sb_str(b, "\\\""); else if (c == '\\') sb_str(b, "\\\\");
        else if (c == '\n') sb_str(b, "\\n"); else if (c == '\r') sb_str(b, "\\r"); else if (c == '\t') sb_str(b, "\\t");
        else if (c < 0x20) { snprintf(tmp, sizeof tmp, "\\u%04x", c); sb_str(b, tmp); }
        else sb_put(b, (const char *) &c, 1);
    }
    sb_put(b, "\"", 1);
}
static void sb_number(sbuf *b, double d) {
    char tmp[64];
    if (!isfinite(d)) { sb_str(b, "null"); return; }
    snprintf(tmp, sizeof tmp, "%.15g", d);
    sb_str(b, tmp);
}

/* ---------------------------------------------------------------- dispatch */
static const a4gl_rest_function *find_function(const char *name) {
    const a4gl_rest_function *f;
    if (!rest_table) return NULL;
    for (f = rest_table; f->name; f++) if (!strcasecmp(f->name, name)) return f;
    return NULL;
}

static void fail(sbuf *out, const char *idtxt, const char *code, const char *msg) {
    sb_str(out, "{\"id\":"); sb_str(out, idtxt); sb_str(out, ",\"ok\":false,\"error\":{\"code\":");
    sb_json_string(out, code); sb_str(out, ",\"message\":"); sb_json_string(out, msg); sb_str(out, "}}");
}

/* Push one JSON value as the declared 4GL type. Returns an error message or NULL. */
static const char *push_arg(const a4gl_rest_function *f, int i, jval *v, char *errbuf, size_t errlen) {
    int type = f->param_types[i];
    if (v->t == J_NULL) {
        A4GL_push_null(type == REST_STRING ? DTYPE_CHAR : type == REST_SHORT ? DTYPE_SMINT : type == REST_INT ? DTYPE_INT : DTYPE_FLOAT, type == REST_STRING ? 1 : 0);
        return NULL;
    }
    switch (type) {
    case REST_STRING:
        if (v->t == J_STR) { A4GL_push_char(v->str); return NULL; }
        if (v->t == J_NUM || v->t == J_BOOL) { char tmp[64]; snprintf(tmp, sizeof tmp, "%.15g", v->num); A4GL_push_char(tmp); return NULL; }
        break;
    case REST_INT: case REST_SHORT:
        if (v->t == J_NUM && v->is_int && fabs(v->num) < 2147483648.0) {
            if (type == REST_SHORT && (v->num > 32767 || v->num < -32768)) { snprintf(errbuf, errlen, "parameter '%s' is out of range for SMALLINT", f->param_names[i]); return errbuf; }
            if (type == REST_SHORT) A4GL_push_int((short) v->num); else A4GL_push_long((long) v->num);
            return NULL;
        }
        break;
    case REST_DOUBLE:
        if (v->t == J_NUM) { A4GL_push_double(v->num); return NULL; }
        break;
    }
    snprintf(errbuf, errlen, "parameter '%s' (%s) has the wrong JSON type", f->param_names[i], f->param_decl[i]);
    return errbuf;
}

static void pop_result(sbuf *b, int type) {
    switch (type) {
    case REST_STRING: {
        char *s = A4GL_char_pop();
        size_t n;
        if (!s) { sb_str(b, "\"\""); break; }
        n = strlen(s);
        while (n > 0 && s[n - 1] == ' ') s[--n] = 0;          /* CHAR is blank padded */
        sb_json_string(b, s);
        free(s);
        break;
    }
    case REST_SHORT: { short v = 0; A4GL_pop_param(&v, DTYPE_SMINT, 2); if (A4GL_isnull(DTYPE_SMINT, (char *) &v)) sb_str(b, "null"); else sb_number(b, v); break; }
    case REST_INT: { int v = 0; A4GL_pop_param(&v, DTYPE_INT, 4); if (A4GL_isnull(DTYPE_INT, (char *) &v)) sb_str(b, "null"); else sb_number(b, v); break; }
    default: { double v = 0; A4GL_pop_param(&v, DTYPE_FLOAT, 8); if (A4GL_isnull(DTYPE_FLOAT, (char *) &v)) sb_str(b, "null"); else sb_number(b, v); break; }
    }
}

static void handle_request(const char *line, sbuf *out) {
    jparser jp = { line, NULL };
    jval req, *id, *fn, *args, *params;
    char idtxt[64] = "null", errbuf[256];
    const a4gl_rest_function *f;
    int i, n, nret;
    jval **argv;
    sbuf results[REST_MAX_RETURNS];

    if (!jparse_value(&jp, &req, 0) || req.t != J_OBJ) {
        fail(out, idtxt, "bad_request", jp.err ? jp.err : "request must be a JSON object");
        if (req.t != J_NULL) jfree(&req);
        return;
    }
    id = jget(&req, "id");
    if (id && id->t == J_NUM) snprintf(idtxt, sizeof idtxt, "%.0f", id->num);
    else if (id && id->t == J_STR && strlen(id->str) < 40) { sbuf t = { 0 }; sb_json_string(&t, id->str); snprintf(idtxt, sizeof idtxt, "%s", t.buf); free(t.buf); }

    fn = jget(&req, "fn");
    if (!fn || fn->t != J_STR) { fail(out, idtxt, "bad_request", "\"fn\" (function name) is required"); jfree(&req); return; }
    f = find_function(fn->str);
    if (!f) { snprintf(errbuf, sizeof errbuf, "no exported function named '%s'", fn->str); fail(out, idtxt, "unknown_function", errbuf); jfree(&req); return; }

    argv = calloc(f->nparams ? f->nparams : 1, sizeof(jval *));
    args = jget(&req, "args"); params = jget(&req, "params");
    if (args && args->t == J_ARR) {
        if (args->nkids != f->nparams) {
            snprintf(errbuf, sizeof errbuf, "%s takes %d argument(s), got %d", f->name, f->nparams, args->nkids);
            fail(out, idtxt, "bad_args", errbuf); free(argv); jfree(&req); return;
        }
        for (i = 0; i < f->nparams; i++) argv[i] = &args->kids[i];
    } else if (params && params->t == J_OBJ) {
        for (i = 0; i < f->nparams; i++) {
            argv[i] = jget(params, f->param_names[i]);
            if (!argv[i]) { snprintf(errbuf, sizeof errbuf, "missing parameter '%s'", f->param_names[i]); fail(out, idtxt, "bad_args", errbuf); free(argv); jfree(&req); return; }
        }
        for (i = 0; i < params->nkids; i++) {
            int k, known = 0;
            for (k = 0; k < f->nparams; k++) if (!strcmp(params->kids[i].key, f->param_names[k])) known = 1;
            if (!known) { snprintf(errbuf, sizeof errbuf, "unknown parameter '%s'", params->kids[i].key); fail(out, idtxt, "bad_args", errbuf); free(argv); jfree(&req); return; }
        }
    } else if (f->nparams == 0) {
        /* no arguments needed */
    } else {
        fail(out, idtxt, "bad_args", "give \"args\" (array) or \"params\" (object)"); free(argv); jfree(&req); return;
    }

    /* validate all arguments BEFORE touching the 4GL stack, so a bad request leaves it clean */
    for (i = 0; i < f->nparams; i++) {
        jval *v = argv[i];
        int ok = v->t == J_NULL ||
            (f->param_types[i] == REST_STRING && (v->t == J_STR || v->t == J_NUM || v->t == J_BOOL)) ||
            ((f->param_types[i] == REST_INT || f->param_types[i] == REST_SHORT) && v->t == J_NUM && v->is_int && fabs(v->num) < 2147483648.0) ||
            (f->param_types[i] == REST_DOUBLE && v->t == J_NUM);
        if (!ok) { snprintf(errbuf, sizeof errbuf, "parameter '%s' (%s) has the wrong JSON type", f->param_names[i], f->param_decl[i]); fail(out, idtxt, "bad_args", errbuf); free(argv); jfree(&req); return; }
        if (f->param_types[i] == REST_SHORT && v->t == J_NUM && (v->num > 32767 || v->num < -32768)) { snprintf(errbuf, sizeof errbuf, "parameter '%s' is out of range for SMALLINT", f->param_names[i]); fail(out, idtxt, "bad_args", errbuf); free(argv); jfree(&req); return; }
    }

    for (i = 0; i < f->nparams; i++) push_arg(f, i, argv[i], errbuf, sizeof errbuf);
    a4gl_status = 0;
    n = f->fn(f->nparams);
    nret = f->nreturns;
    if (n != nret) {
        A4GL_pop_args(n);
        snprintf(errbuf, sizeof errbuf, "%s returned %d value(s), expected %d", f->name, n, nret);
        fail(out, idtxt, "bad_return", errbuf);
        free(argv); jfree(&req); return;
    }
    /* values come off the stack last-RETURNed first */
    memset(results, 0, sizeof results);
    for (i = nret - 1; i >= 0; i--) pop_result(&results[i], f->return_types[i]);
    sb_str(out, "{\"id\":"); sb_str(out, idtxt);
    snprintf(errbuf, sizeof errbuf, ",\"ok\":true,\"status\":%ld,\"result\":[", a4gl_status);
    sb_str(out, errbuf);
    for (i = 0; i < nret; i++) { if (i) sb_str(out, ","); sb_str(out, results[i].buf ? results[i].buf : "null"); free(results[i].buf); }
    sb_str(out, "]}");
    aclfgli_clr_err_flg();
    free(argv);
    jfree(&req);
}

/* ---------------------------------------------------------------- API file and function library */
static int type_from_decl(const char *d) {
    if (!d) return 0;
    if (!strcmp(d, "string")) return REST_STRING;
    if (!strcmp(d, "short")) return REST_SHORT;
    if (!strcmp(d, "int")) return REST_INT;
    if (!strcmp(d, "double") || !strcmp(d, "float")) return REST_DOUBLE;
    return 0;
}

static char *read_whole_file(const char *path) {
    FILE *fp = fopen(path, "rb");
    char *buf; long n;
    if (!fp) return NULL;
    fseek(fp, 0, SEEK_END); n = ftell(fp); fseek(fp, 0, SEEK_SET);
    buf = malloc(n + 1);
    if (buf && fread(buf, 1, n, fp) != (size_t) n) { free(buf); buf = NULL; }
    if (buf) buf[n] = 0;
    fclose(fp);
    return buf;
}

/* Fill a4gl_rest_function entries from the JSON. Returns the number of functions, or -1 with err set. */
static int load_api(const char *name, char *err, size_t errlen)
{
    char *found, path[1024], dir[1024], *text, *slash;
    jparser jp; jval root, *dll, *funcs;
    void *lib = NULL;
    char tried[3000] = "";
    int i, n, missing = 0;
    char missing_list[1000] = "";
    a4gl_rest_function *table;

    snprintf(path, sizeof path, "%s", name);
    if (!(text = read_whole_file(path))) {
        found = A4GL_fullpath_dbpath((char *) name);          /* current directory, then DBPATH */
        if (found) { snprintf(path, sizeof path, "%s", found); text = read_whole_file(path); }
    }
    if (!text) { snprintf(err, errlen, "cannot read API file '%s' (looked in the current directory and DBPATH)", name); return -1; }

    jp.p = text; jp.err = NULL;
    if (!jparse_value(&jp, &root, 0) || root.t != J_OBJ) {
        snprintf(err, errlen, "API file '%s' is not valid JSON: %s", path, jp.err ? jp.err : "an object was expected");
        free(text); return -1;
    }
    free(text);
    dll = jget(&root, "dll"); funcs = jget(&root, "functions");
    if (!dll || dll->t != J_STR || !funcs || funcs->t != J_OBJ) {
        snprintf(err, errlen, "API file '%s' needs a \"dll\" name and a \"functions\" object (generate it with tools/rest/gen-rest.js)", path);
        jfree(&root); return -1;
    }

    /* the library: next to the API file, then as named (LD_LIBRARY_PATH etc.), then along DBPATH */
    snprintf(dir, sizeof dir, "%s", path);
    slash = strrchr(dir, '/');
    if (slash) *slash = 0; else strcpy(dir, ".");
    {
        char cand[1100]; char *viadb;
        snprintf(cand, sizeof cand, "%s/%s", dir, dll->str);
        lib = dlopen(cand, RTLD_NOW | RTLD_GLOBAL);
        snprintf(tried + strlen(tried), sizeof tried - strlen(tried), "%s%s", tried[0] ? "; " : "", cand);
        if (!lib) { lib = dlopen(dll->str, RTLD_NOW | RTLD_GLOBAL); snprintf(tried + strlen(tried), sizeof tried - strlen(tried), "; %s", dll->str); }
        if (!lib && (viadb = A4GL_fullpath_dbpath(dll->str))) { lib = dlopen(viadb, RTLD_NOW | RTLD_GLOBAL); snprintf(tried + strlen(tried), sizeof tried - strlen(tried), "; %s", viadb); }
        if (!lib) {
            const char *why = dlerror();
            snprintf(err, errlen, "cannot load function library '%s' (tried: %s)%s%s", dll->str, tried, why ? ": " : "", why ? why : "");
            jfree(&root); return -1;
        }
    }

    n = funcs->nkids;
    table = calloc(n + 1, sizeof *table);
    for (i = 0; i < n; i++) {
        jval *f = &funcs->kids[i], *params = jget(f, "params"), *rets = jget(f, "returns");
        a4gl_rest_function *e = &table[i];
        char sym[300];
        int k;
        char **pn, **pd; int *pt, *rt;
        if (!params || params->t != J_ARR || !rets || rets->t != J_ARR) { snprintf(err, errlen, "function '%s' in the API file needs \"params\" and \"returns\" arrays", f->key); jfree(&root); return -1; }
        if (rets->nkids > REST_MAX_RETURNS) { snprintf(err, errlen, "function '%s' returns too many values (%d, max %d)", f->key, rets->nkids, REST_MAX_RETURNS); jfree(&root); return -1; }
        pn = calloc(params->nkids + 1, sizeof(char *)); pd = calloc(params->nkids + 1, sizeof(char *));
        pt = calloc(params->nkids + 1, sizeof(int)); rt = calloc(rets->nkids + 1, sizeof(int));
        for (k = 0; k < params->nkids; k++) {
            jval *nm = jget(&params->kids[k], "name"), *dc = jget(&params->kids[k], "decl");
            if (!nm || nm->t != J_STR || !dc || dc->t != J_STR || !(pt[k] = type_from_decl(dc->str))) {
                snprintf(err, errlen, "function '%s': parameter %d has no usable name/decl (supported: string, short, int, double)", f->key, k + 1);
                jfree(&root); return -1;
            }
            pn[k] = strdup(nm->str); pd[k] = strdup(dc->str);
        }
        for (k = 0; k < rets->nkids; k++) {
            jval *dc = jget(&rets->kids[k], "decl");
            /* a return's "type" is the JSON type; "decl" (when present) is the exact kind */
            jval *ty = jget(&rets->kids[k], "type");
            const char *d = dc && dc->t == J_STR ? dc->str : (ty && ty->t == J_STR ? (!strcmp(ty->str, "integer") ? "int" : !strcmp(ty->str, "number") ? "double" : ty->str) : NULL);
            if (!(rt[k] = type_from_decl(d))) { snprintf(err, errlen, "function '%s': return value %d has an unsupported type", f->key, k + 1); jfree(&root); return -1; }
        }
        e->name = strdup(f->key);
        { char *c; for (c = (char *) e->name; *c; c++) if (*c >= 'A' && *c <= 'Z') *c += 32; }
        snprintf(sym, sizeof sym, "aclfgl_%s", e->name);
        e->fn = (int (*)(int)) dlsym(lib, sym);
        if (!e->fn) { missing++; snprintf(missing_list + strlen(missing_list), sizeof missing_list - strlen(missing_list), "%s%s", missing_list[0] ? ", " : "", e->name); }
        e->nparams = params->nkids; e->param_names = (const char *const *) pn; e->param_decl = (const char *const *) pd; e->param_types = pt;
        e->nreturns = rets->nkids; e->return_types = rt;
    }
    if (missing) {
        snprintf(err, errlen, "function library '%s' does not contain: %s (rebuild it with 4glpc --as-dll; LOCAL functions are not exported)", dll->str, missing_list);
        jfree(&root); return -1;
    }
    jfree(&root);
    rest_table = table;
    return n;
}

/* call rest_register("rest_api.json") returning n    - n functions loaded, -1 on error (message on stderr) */
int aclfgl_rest_register(int nargs)
{
    char err[2000];
    char *name = nargs >= 1 ? A4GL_char_pop() : NULL;
    int n;
    if (nargs > 1) A4GL_pop_args(nargs - 1);
    n = load_api(name && *name ? name : "rest_api.json", err, sizeof err);
    if (n < 0) fprintf(stderr, "rest_register: %s\n", err);
    free(name);
    A4GL_push_long(n);
    return 1;
}

int aclfgl_run_rest_server(int nargs)
{
    FILE *resp;
    char *line = NULL;
    size_t cap = 0;
    ssize_t got;
    int outfd;
    char err[2000];
    char *name = nargs >= 1 ? A4GL_char_pop() : NULL;
    if (nargs > 1) A4GL_pop_args(nargs - 1);
    if (name || !rest_table) {                          /* an explicit file name, or nothing registered yet */
        if (load_api(name && *name ? name : "rest_api.json", err, sizeof err) < 0) {
            fprintf(stderr, "run_rest_server: %s\n", err);
            exit(2);
        }
    }
    free(name);
    /* The protocol owns the ORIGINAL stdout; anything the 4GL program DISPLAYs goes to stderr. */
    outfd = dup(1);
    dup2(2, 1);
    resp = fdopen(outfd, "w");
    setvbuf(resp, NULL, _IOLBF, 0);

    while ((got = getline(&line, &cap, stdin)) != -1) {
        sbuf out = { 0 };
        while (got > 0 && (line[got - 1] == '\n' || line[got - 1] == '\r')) line[--got] = 0;
        if (got == 0) continue;
        handle_request(line, &out);
        fputs(out.buf ? out.buf : "{\"ok\":false}", resp);
        fputc('\n', resp);
        fflush(resp);
        free(out.buf);
    }
    free(line);
    return 0;
}
