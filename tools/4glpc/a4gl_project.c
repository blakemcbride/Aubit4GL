/*
 * a4gl_project - read an aubit4gl.json project file (programs and the modules that make them).
 *
 *   a4gl_project [-f FILE] --list                  the program names, one per line
 *   a4gl_project [-f FILE] --show NAME             main=, module= (main first), form=, output=, cwd=, dbpath=, auto=
 *   a4gl_project [-f FILE] --build NAME [args...]  run 4glpc on the program's modules (what "4glpc -P NAME" does);
 *                                                  extra args go to 4glpc; its -o wins over the file's "output"
 *
 * Without -f the nearest aubit4gl.json in the current directory or above is used. The file format and its rules are those of the
 * VS Code extension (vscode/aubit4gl/src/project.js, which this is kept in step with by test/project_c.test.js):
 *
 *   { "sets": { "common": ["../shared/STAR.4gl"] },
 *     "programs": { "payroll": { "main": "pay/main.4gl", "modules": ["pay/STAR.4gl", "@common", "!pay/old_STAR.4gl"],
 *                                "output": "bin/payroll", "cwd": "pay", "dbpath": ["../globals"] } } }
 *   (STAR is a literal asterisk here - a comment cannot contain a slash followed by an asterisk.)
 *
 * Paths are relative to the file ("..": fine). Globs: one asterisk or ? within a name, two asterisks across directories, {a,b}. "@name" includes a set,
 * "!pattern" removes what the patterns before it matched. No "modules": the program is just its main module - 4glpc cannot find the
 * others from the calls (the extension can), so --build refuses.
 *
 * Plain C, no Aubit libraries: it must work wherever 4glpc does.
 */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <limits.h>
#include <dirent.h>
#include <sys/stat.h>

/* ------------------------------------------------------------------ JSON (the subset the file uses) */
typedef enum { J_NULL, J_BOOL, J_NUM, J_STR, J_ARR, J_OBJ } jtype;
typedef struct jval {
  jtype t;
  char *s;                 /* string value, or the key in the parent object */
  struct jval *kids;       /* array items / object members */
  int n;
} jval;

static const char *jp;
static int jerr;

static void jskip(void) { while (*jp == ' ' || *jp == '\t' || *jp == '\n' || *jp == '\r') jp++; }

static char *jstring(void)
{
  char *out = malloc(strlen(jp) + 1), *o = out;
  jp++;                                                   /* opening quote */
  while (*jp && *jp != '"') {
    if (*jp == '\\') {
      jp++;
      switch (*jp) {
        case 'n': *o++ = '\n'; break;
        case 't': *o++ = '\t'; break;
        case 'r': *o++ = '\r'; break;
        case 'b': *o++ = '\b'; break;
        case 'f': *o++ = '\f'; break;
        case 'u': {                                       /* \uXXXX: only the ASCII range matters in paths */
          unsigned v = 0; int k;
          for (k = 1; k <= 4 && jp[k]; k++) v = v * 16 + (unsigned)((jp[k] <= '9') ? jp[k] - '0' : ((jp[k] | 32) - 'a' + 10));
          *o++ = v < 128 ? (char)v : '?';
          jp += 4; break;
        }
        default: *o++ = *jp;
      }
      if (*jp) jp++;
    } else *o++ = *jp++;
  }
  if (*jp != '"') jerr = 1; else jp++;
  *o = 0;
  return out;
}

static jval jparse(void);
static void jadd(jval *p, jval v) { p->kids = realloc(p->kids, sizeof(jval) * (size_t)(p->n + 1)); p->kids[p->n++] = v; }

static jval jparse(void)
{
  jval v = { J_NULL, NULL, NULL, 0 };
  jskip();
  if (*jp == '{') {
    v.t = J_OBJ; jp++; jskip();
    while (*jp && *jp != '}' && !jerr) {
      jskip();
      if (*jp != '"') { jerr = 1; break; }
      char *key = jstring();
      jskip();
      if (*jp != ':') { jerr = 1; free(key); break; }
      jp++;
      jval m = jparse();
      m.s = (m.t == J_STR) ? m.s : NULL;
      /* keep the key beside the value: object members are stored as {key, value} pairs in two parallel entries */
      jval k = { J_STR, key, NULL, 0 };
      jadd(&v, k); jadd(&v, m);
      jskip();
      if (*jp == ',') jp++;
    }
    if (*jp == '}') jp++; else jerr = 1;
  } else if (*jp == '[') {
    v.t = J_ARR; jp++; jskip();
    while (*jp && *jp != ']' && !jerr) {
      jval m = jparse();
      jadd(&v, m);
      jskip();
      if (*jp == ',') jp++;
    }
    if (*jp == ']') jp++; else jerr = 1;
  } else if (*jp == '"') {
    v.t = J_STR; v.s = jstring();
  } else if (!strncmp(jp, "true", 4) || !strncmp(jp, "false", 5)) {
    v.t = J_BOOL; jp += (*jp == 't') ? 4 : 5;
  } else if (!strncmp(jp, "null", 4)) {
    jp += 4;
  } else if ((*jp >= '0' && *jp <= '9') || *jp == '-') {
    v.t = J_NUM;
    while (*jp && strchr("0123456789+-.eE", *jp)) jp++;
  } else jerr = 1;
  return v;
}

/* object member lookup (members are key, value, key, value ...) */
static jval *jget(jval *o, const char *key)
{
  int i;
  if (!o || o->t != J_OBJ) return NULL;
  for (i = 0; i + 1 < o->n; i += 2) if (!strcmp(o->kids[i].s, key)) return &o->kids[i + 1];
  return NULL;
}

/* ------------------------------------------------------------------ paths */
/* an absolute, normalised path: base + rel, with "." and ".." resolved lexically (like node's path.resolve) */
static char *resolve_path(const char *base, const char *rel)
{
  char cwd[PATH_MAX] = "";
  if (rel[0] != '/' && base[0] != '/' && !getcwd(cwd, sizeof cwd)) cwd[0] = 0;          /* a relative base (-f dir/aubit4gl.json) is relative to here */
  char *full = malloc(strlen(cwd) + strlen(base) + strlen(rel) + 3);
  if (rel[0] == '/') strcpy(full, rel); else if (cwd[0]) sprintf(full, "%s/%s/%s", cwd, base, rel); else sprintf(full, "%s/%s", base, rel);
  char *out = malloc(strlen(full) + 2), *o = out;
  char *save = NULL, *seg;
  *o = 0;
  for (seg = strtok_r(full, "/", &save); seg; seg = strtok_r(NULL, "/", &save)) {
    if (!strcmp(seg, ".") || !*seg) continue;
    if (!strcmp(seg, "..")) { while (o > out && *(o - 1) != '/') o--; if (o > out) o--; *o = 0; continue; }
    o += sprintf(o, "/%s", seg);
  }
  if (!*out) strcpy(out, "/");
  free(full);
  return out;
}

static int exists(const char *p) { struct stat st; return stat(p, &st) == 0; }
static const char *base_name(const char *p) { const char *s = strrchr(p, '/'); return s ? s + 1 : p; }
static char *dir_name(const char *p)
{
  char *d = strdup(p), *s = strrchr(d, '/');
  if (s == d) d[1] = 0; else if (s) *s = 0; else strcpy(d, ".");
  return d;
}

/* ------------------------------------------------------------------ globs */
static int has_magic(const char *s) { return strpbrk(s, "*?{") != NULL; }

/* match one glob (no braces) against a path */
static int gmatch(const char *p, const char *s)
{
  for (;;) {
    if (!*p) return !*s;
    if (p[0] == '*' && p[1] == '*') {
      const char *q = p + 2;
      if (*q == '/') {                                    // a double star then a slash: zero or more directories
        q++;
        if (gmatch(q, s)) return 1;
        for (; *s; s++) if (*s == '/' && gmatch(q, s + 1)) return 1;
        return 0;
      }
      for (;; s++) { if (gmatch(q, s)) return 1; if (!*s) return 0; }
    }
    if (*p == '*') {
      const char *q = p + 1;
      for (;; s++) { if (gmatch(q, s)) return 1; if (!*s || *s == '/') return 0; }
    }
    if (*p == '?') { if (!*s || *s == '/') return 0; p++; s++; continue; }
    if (*p != *s) return 0;
    p++; s++;
  }
}

/* match with {a,b} alternatives (one level) */
static int gmatch_braces(const char *pat, const char *s)
{
  const char *lb = strchr(pat, '{'), *rb = lb ? strchr(lb, '}') : NULL;
  if (!lb || !rb) return gmatch(pat, s);
  size_t pre = (size_t)(lb - pat), post = strlen(rb + 1);
  const char *a = lb + 1;
  while (a <= rb) {
    const char *c = a; while (c < rb && *c != ',') c++;
    char *alt = malloc(pre + (size_t)(c - a) + post + 1);
    memcpy(alt, pat, pre); memcpy(alt + pre, a, (size_t)(c - a)); strcpy(alt + pre + (c - a), rb + 1);
    int ok = gmatch_braces(alt, s);
    free(alt);
    if (ok) return 1;
    a = c + 1;
  }
  return 0;
}

/* ------------------------------------------------------------------ file lists */
typedef struct { char **v; int n; } slist;
static void sadd(slist *l, const char *s) { l->v = realloc(l->v, sizeof(char *) * (size_t)(l->n + 1)); l->v[l->n++] = strdup(s); }
static int sfind(const slist *l, const char *s) { int i; for (i = 0; i < l->n; i++) if (!strcmp(l->v[i], s)) return i; return -1; }
static int cmp(const void *a, const void *b) { return strcmp(*(char *const *)a, *(char *const *)b); }

static const char *walk_ext = ".4gl";        /* ".c" also finds ".o" */
static void walk(const char *dir, slist *out)
{
  DIR *d = opendir(dir);
  struct dirent *e;
  if (!d) return;
  while ((e = readdir(d))) {
    char *p = malloc(strlen(dir) + strlen(e->d_name) + 2);
    struct stat st;
    sprintf(p, "%s/%s", dir, e->d_name);
    if (e->d_name[0] != '.' && strcmp(e->d_name, "node_modules") && stat(p, &st) == 0 && S_ISDIR(st.st_mode)) walk(p, out);
    else if (e->d_name[0] != '.' && stat(p, &st) == 0 && S_ISREG(st.st_mode)) {
      size_t n = strlen(e->d_name);
      size_t xl = strlen(walk_ext);
      if (n > xl && !strcasecmp(e->d_name + n - xl, walk_ext)) sadd(out, p);
      else if (n > 2 && !strcmp(walk_ext, ".c") && !strcasecmp(e->d_name + n - 2, ".o")) sadd(out, p);
    }
    free(p);
  }
  closedir(d);
}

typedef struct { const char *name; slist pats; } set_t;
static set_t *sets; static int nsets;
static slist missing_sets;

static void expand(const slist *pats, const char *base, slist *acc, const char **seen, int nseen)
{
  int i;
  for (i = 0; i < pats->n; i++) {
    const char *pat = pats->v[i];
    if (pat[0] == '@') {
      int k, cyc = 0, found = -1;
      for (k = 0; k < nseen; k++) if (!strcmp(seen[k], pat + 1)) cyc = 1;
      if (cyc) continue;
      for (k = 0; k < nsets; k++) if (!strcmp(sets[k].name, pat + 1)) found = k;
      if (found < 0) { sadd(&missing_sets, pat + 1); continue; }
      const char **seen2 = malloc(sizeof(char *) * (size_t)(nseen + 1));
      memcpy(seen2, seen, sizeof(char *) * (size_t)nseen);
      seen2[nseen] = pat + 1;
      expand(&sets[found].pats, base, acc, seen2, nseen + 1);
      free(seen2);
    } else if (pat[0] == '!') {
      char *abs = resolve_path(base, pat + 1);
      int j, w = 0;
      for (j = 0; j < acc->n; j++) { if (gmatch_braces(abs, acc->v[j])) free(acc->v[j]); else acc->v[w++] = acc->v[j]; }
      acc->n = w;
      free(abs);
    } else if (!has_magic(pat)) {
      char *abs = resolve_path(base, pat);
      if (sfind(acc, abs) < 0) sadd(acc, abs);
      free(abs);
    } else {
      char *abs = resolve_path(base, pat);
      /* the directory part before the first segment holding a wildcard is where to start walking */
      char *root = strdup(abs), *seg = root + 1, *cut = root;
      while (*seg) {
        char *slash = strchr(seg, '/');
        size_t len = slash ? (size_t)(slash - seg) : strlen(seg);
        char save = seg[len];
        seg[len] = 0;
        int magic = has_magic(seg);
        seg[len] = save;
        if (magic) break;
        cut = seg + len;
        if (!slash) break;
        seg = slash + 1;
      }
      if (cut == root) cut = root + 1;
      *cut = 0;
      slist found = { NULL, 0 };
      walk(*root ? root : "/", &found);
      qsort(found.v, (size_t)found.n, sizeof(char *), cmp);
      int j;
      for (j = 0; j < found.n; j++) if (gmatch_braces(abs, found.v[j]) && sfind(acc, found.v[j]) < 0) sadd(acc, found.v[j]);
      free(root); free(abs);
    }
  }
}

/* ------------------------------------------------------------------ program resolution */
typedef struct {
  char *name, *main, *output, *cwd;
  slist modules, forms, cfiles, embed, libs, dbpath, problems;
  int auto_;
} prog_t;

static slist str_list(jval *a)
{
  slist l = { NULL, 0 };
  int i;
  if (a && a->t == J_ARR) for (i = 0; i < a->n; i++) if (a->kids[i].t == J_STR) sadd(&l, a->kids[i].s);
  return l;
}

/* expand patterns of one kind of file (ext ".per", ".c" ...) into `out`, noting missing or wrong files in `problems`; `what` names them */
static void collect(const slist *pats, const char *base, const char *ext, slist *out, slist *problems, const char *what)
{
  slist acc = { NULL, 0 };
  int i;
  missing_sets.n = 0;
  walk_ext = ext;
  expand(pats, base, &acc, NULL, 0);
  walk_ext = ".4gl";
  for (i = 0; i < missing_sets.n; i++) { char b[256]; snprintf(b, sizeof b, "set @%s is not defined", missing_sets.v[i]); sadd(problems, b); }
  for (i = 0; i < acc.n; i++) {
    const char *f = acc.v[i];
    size_t n = strlen(f);
    sadd(out, f);
    if (!strcmp(ext, ".per") && (n < 4 || strcasecmp(f + n - 4, ".per"))) { char b[PATH_MAX + 64]; snprintf(b, sizeof b, "%s is not a .per form", f); sadd(problems, b); }
    else if (!exists(f)) { char b[PATH_MAX + 64]; snprintf(b, sizeof b, "%s %s does not exist", what, f); sadd(problems, b); }
  }
}

static int resolve_program(jval *progs, int idx, const char *base, prog_t *p)
{
  jval *o = &progs->kids[idx * 2 + 1];
  jval *m = jget(o, "main"), *mods = jget(o, "modules"), *out = jget(o, "output"), *cwd = jget(o, "cwd"), *frm = jget(o, "forms"), *cf = jget(o, "c"), *emb = jget(o, "embedForms"), *lb = jget(o, "libs"), *dbp = jget(o, "dbpath");
  int i;
  memset(p, 0, sizeof *p);
  p->name = progs->kids[idx * 2].s;
  if (!m || m->t != J_STR || !m->s[0]) { fprintf(stderr, "a4gl_project: program \"%s\" needs \"main\"\n", p->name); return -1; }
  p->main = resolve_path(base, m->s);
  if (!exists(p->main)) { char b[PATH_MAX + 64]; snprintf(b, sizeof b, "main module %s does not exist", m->s); sadd(&p->problems, b); }
  p->auto_ = !(mods && mods->t == J_ARR);
  sadd(&p->modules, p->main);
  if (!p->auto_) {
    slist pats = str_list(mods), acc = { NULL, 0 };
    missing_sets.n = 0;
    expand(&pats, base, &acc, NULL, 0);
    for (i = 0; i < missing_sets.n; i++) { char b[256]; snprintf(b, sizeof b, "set @%s is not defined", missing_sets.v[i]); sadd(&p->problems, b); }
    for (i = 0; i < acc.n; i++) if (strcmp(acc.v[i], p->main)) sadd(&p->modules, acc.v[i]);
  }
  for (i = 0; i < p->modules.n; i++) {
    int k;
    const char *mod = p->modules.v[i];
    size_t n = strlen(mod);
    for (k = 0; k < i; k++) if (!strcmp(base_name(p->modules.v[k]), base_name(mod))) { char b[2 * PATH_MAX]; snprintf(b, sizeof b, "two modules are called %s", base_name(mod)); sadd(&p->problems, b); }
    if (n < 4 || strcasecmp(mod + n - 4, ".4gl")) { char b[PATH_MAX + 64]; snprintf(b, sizeof b, "%s is not a .4gl file", mod); sadd(&p->problems, b); }
    else if (i > 0 && !exists(mod)) { char b[PATH_MAX + 64]; snprintf(b, sizeof b, "module %s does not exist", mod); sadd(&p->problems, b); }
  }
  if (frm && frm->t == J_ARR) { slist t = str_list(frm); collect(&t, base, ".per", &p->forms, &p->problems, "form"); }
  if (cf && cf->t == J_ARR) { slist t = str_list(cf); collect(&t, base, ".c", &p->cfiles, &p->problems, "C file"); }
  if (emb && emb->t == J_ARR) { slist t = str_list(emb); collect(&t, base, ".per", &p->embed, &p->problems, "form"); }
  if (lb && lb->t == J_ARR) {
    slist l = str_list(lb);
    for (i = 0; i < l.n; i++) {
      const char *v = l.v[i];
      size_t n = strlen(v);
      int file = strchr(v, '/') || (n > 2 && (!strcmp(v + n - 2, ".a") || !strcmp(v + n - 2, ".o"))) || (n > 3 && (!strcmp(v + n - 3, ".so") || !strcmp(v + n - 3, ".sl"))) ||
                 (n > 4 && (!strcasecmp(v + n - 4, ".dll") || !strcasecmp(v + n - 4, ".lib"))) || (n > 6 && !strcmp(v + n - 6, ".dylib"));
      if (v[0] == '-') sadd(&p->libs, v);                                   /* -lfoo, -L../lib, -Wl,...: as written */
      else if (file) { char *a = resolve_path(base, v); sadd(&p->libs, a); if (!exists(a)) { char b[PATH_MAX + 64]; snprintf(b, sizeof b, "library %s does not exist", v); sadd(&p->problems, b); } free(a); }
      else { char b[512]; snprintf(b, sizeof b, "-l%s", v); sadd(&p->libs, b); }
    }
  }
  p->output = (out && out->t == J_STR && out->s[0]) ? resolve_path(base, out->s) : NULL;
  p->cwd = (cwd && cwd->t == J_STR && cwd->s[0]) ? resolve_path(base, cwd->s) : dir_name(p->main);
  { slist d = str_list(dbp); for (i = 0; i < d.n; i++) { char *a = resolve_path(base, d.v[i]); sadd(&p->dbpath, a); free(a); } }
  return 0;
}

/* ------------------------------------------------------------------ main */
static char *find_project(void)
{
  char cwd[PATH_MAX];
  if (!getcwd(cwd, sizeof cwd)) return NULL;
  char *dir = strdup(cwd);
  for (;;) {
    char *f = malloc(strlen(dir) + 20);
    sprintf(f, "%s/aubit4gl.json", strcmp(dir, "/") ? dir : "");
    if (exists(f)) { free(dir); return f; }
    free(f);
    if (!strcmp(dir, "/")) { free(dir); return NULL; }
    char *up = dir_name(dir);
    free(dir); dir = up;
  }
}

static char *slurp(const char *file)
{
  FILE *f = fopen(file, "rb");
  long n; char *b;
  if (!f) return NULL;
  fseek(f, 0, SEEK_END); n = ftell(f); fseek(f, 0, SEEK_SET);
  b = malloc((size_t)n + 1);
  if (fread(b, 1, (size_t)n, f) != (size_t)n) { fclose(f); free(b); return NULL; }
  b[n] = 0; fclose(f);
  return b;
}

/* mkdir -p */
static void make_dirs(const char *dir)
{
  char *d = strdup(dir), *p;
  for (p = d + 1; *p; p++) if (*p == '/') { *p = 0; mkdir(d, 0777); *p = '/'; }
  mkdir(d, 0777);
  free(d);
}

/* where 4glpc is: next to this program, else on the PATH */
static char *find_4glpc(void)
{
  const char *env = getenv("A4GL_4GLPC");
  if (env && *env) return strdup(env);
  char self[PATH_MAX];
  ssize_t n = readlink("/proc/self/exe", self, sizeof self - 1);
  if (n > 0) {
    self[n] = 0;
    char *d = dir_name(self), *c = malloc(strlen(d) + 8);
    sprintf(c, "%s/4glpc", d);
    free(d);
    if (exists(c)) return c;
    free(c);
  }
  return strdup("4glpc");
}

/* another Aubit tool: A4GL_<NAME> in the environment, else beside 4glpc, else on the PATH */
static const char *find_tool(const char *name, const char *beside)
{
  static char buf[PATH_MAX];
  char var[64];
  const char *e;
  size_t i;
  snprintf(var, sizeof var, "A4GL_%s", name);
  for (i = 0; var[i]; i++) if (var[i] >= 'a' && var[i] <= 'z') var[i] -= 32;
  if ((e = getenv(var)) && *e) return e;
  if (strchr(beside, '/')) {
    char *d = dir_name(beside);
    snprintf(buf, sizeof buf, "%s/%s", d, name);
    free(d);
    if (exists(buf)) return buf;
  }
  return name;
}

int main(int argc, char **argv)
{
  const char *file = NULL, *cmd = NULL, *name = NULL;
  int i, rest = argc;
  for (i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "-f") && i + 1 < argc) file = argv[++i];
    else if (!strcmp(argv[i], "--list")) cmd = "list";
    else if (!strcmp(argv[i], "--show") && i + 1 < argc) { cmd = "show"; name = argv[++i]; }
    else if (!strcmp(argv[i], "--build") && i + 1 < argc) { cmd = "build"; name = argv[++i]; rest = i + 1; break; }
    else { fprintf(stderr, "usage: a4gl_project [-f aubit4gl.json] --list | --show NAME | --build NAME [4glpc options]\n"); return 2; }
  }
  if (!cmd) { fprintf(stderr, "usage: a4gl_project [-f aubit4gl.json] --list | --show NAME | --build NAME [4glpc options]\n"); return 2; }

  char *pf = file ? strdup(file) : find_project();
  if (!pf) { fprintf(stderr, "a4gl_project: no aubit4gl.json in this directory or above (use -f)\n"); return 1; }
  char *text = slurp(pf);
  if (!text) { fprintf(stderr, "a4gl_project: cannot read %s\n", pf); return 1; }
  jp = text;
  jval root = jparse();
  jskip();
  if (jerr || *jp || root.t != J_OBJ) { fprintf(stderr, "a4gl_project: %s is not valid JSON\n", pf); return 1; }
  jval *progs = jget(&root, "programs"), *js = jget(&root, "sets");
  if (!progs || progs->t != J_OBJ) { fprintf(stderr, "a4gl_project: %s has no \"programs\" object\n", pf); return 1; }
  if (js && js->t == J_OBJ) {
    for (i = 0; i + 1 < js->n; i += 2) {
      sets = realloc(sets, sizeof(set_t) * (size_t)(nsets + 1));
      sets[nsets].name = js->kids[i].s; sets[nsets].pats = str_list(&js->kids[i + 1]); nsets++;
    }
  }
  char *abspf = resolve_path(".", pf);
  char *base = dir_name(abspf);

  if (!strcmp(cmd, "list")) {
    for (i = 0; i + 1 < progs->n; i += 2) puts(progs->kids[i].s);
    return 0;
  }
  int idx = -1;
  for (i = 0; i + 1 < progs->n; i += 2) if (!strcmp(progs->kids[i].s, name)) idx = i / 2;
  if (idx < 0) {
    fprintf(stderr, "a4gl_project: no program \"%s\" in %s; it has:", name, pf);
    for (i = 0; i + 1 < progs->n; i += 2) fprintf(stderr, " %s", progs->kids[i].s);
    fputc('\n', stderr);
    return 1;
  }
  prog_t p;
  if (resolve_program(progs, idx, base, &p)) return 1;

  if (!strcmp(cmd, "show")) {
    printf("main=%s\n", p.main);
    for (i = 0; i < p.modules.n; i++) printf("module=%s\n", p.modules.v[i]);
    for (i = 0; i < p.forms.n; i++) printf("form=%s\n", p.forms.v[i]);
    for (i = 0; i < p.cfiles.n; i++) printf("c=%s\n", p.cfiles.v[i]);
    for (i = 0; i < p.embed.n; i++) printf("embed=%s\n", p.embed.v[i]);
    for (i = 0; i < p.libs.n; i++) printf("lib=%s\n", p.libs.v[i]);
    if (p.output) printf("output=%s\n", p.output);
    printf("cwd=%s\ndbpath=", p.cwd);
    for (i = 0; i < p.dbpath.n; i++) printf("%s%s", i ? ":" : "", p.dbpath.v[i]);
    printf("\nauto=%d\n", p.auto_);
    for (i = 0; i < p.problems.n; i++) printf("problem=%s\n", p.problems.v[i]);
    return 0;
  }

  /* --build */
  int fatal = 0;
  for (i = 0; i < p.problems.n; i++) {
    fprintf(stderr, "a4gl_project: program %s: %s\n", p.name, p.problems.v[i]);
    if (!strncmp(p.problems.v[i], "main module", 11) || !strncmp(p.problems.v[i], "two modules", 11) || !strncmp(p.problems.v[i], "module ", 7) || !strncmp(p.problems.v[i], "form ", 5) || !strncmp(p.problems.v[i], "C file ", 7) || !strncmp(p.problems.v[i], "library ", 8)) fatal = 1;
  }
  if (fatal) return 1;
  if (p.auto_) {
    fprintf(stderr, "a4gl_project: program %s has no \"modules\" list in %s; 4glpc cannot find the modules from the calls - list them\n", p.name, pf);
    return 1;
  }
  int has_o = 0;
  for (i = rest; i < argc; i++) if (!strcmp(argv[i], "-o") || !strcmp(argv[i], "--output")) has_o = 1;
  char **args = malloc(sizeof(char *) * (size_t)(argc + p.modules.n + p.forms.n + p.cfiles.n + p.embed.n + p.libs.n + 8));
  int na = 0;
  char *cpc = find_4glpc();
  args[na++] = cpc;
  for (i = 0; i < p.modules.n; i++) args[na++] = p.modules.v[i];
  for (i = 0; i < p.forms.n; i++) args[na++] = p.forms.v[i];            /* 4glpc compiles a .per with fcompile */
  for (i = 0; i < p.cfiles.n; i++) args[na++] = p.cfiles.v[i];          /* .c are compiled, .o linked */
  for (i = 0; i < p.embed.n; i++) {                                     /* forms built into the program: fcompile -c, then the C */
    char cmd[2 * PATH_MAX + 64], *per = p.embed.v[i], *obj = malloc(strlen(per) + 8);
    size_t n = strlen(per);
    snprintf(obj, strlen(per) + 8, "%.*s.afr.o", (int)(n - 4), per);
    snprintf(cmd, sizeof cmd, "'%s' -c '%s' >/dev/null && '%s' -t C -c -o '%s' '%.*s.afr.c'", find_tool("fcompile", cpc), per, cpc, obj, (int)(n - 4), per);
    if (system(cmd)) { fprintf(stderr, "a4gl_project: could not compile form %s into an object\n", per); return 1; }
    args[na++] = obj;
  }
  for (i = 0; i < p.libs.n; i++) args[na++] = p.libs.v[i];              /* after the objects that need them */
  if (!has_o) {
    char *out = p.output;
    if (!out) { char *d = dir_name(p.main); out = malloc(strlen(d) + strlen(p.name) + 8); sprintf(out, "%s/%s.4ae", d, p.name); }
    args[na++] = "-o"; args[na++] = out;
    { char *od = dir_name(out); make_dirs(od); free(od); }          // "output": "bin/prog" - the directory may not exist yet
  }
  for (i = rest; i < argc; i++) args[na++] = argv[i];
  args[na] = NULL;
  if (p.dbpath.n) {                                       /* shared GLOBALS directories for the compile */
    const char *old = getenv("DBPATH");
    size_t len = (old ? strlen(old) : 0) + 2;
    for (i = 0; i < p.dbpath.n; i++) len += strlen(p.dbpath.v[i]) + 1;
    char *v = calloc(len, 1);
    for (i = 0; i < p.dbpath.n; i++) { strcat(v, p.dbpath.v[i]); strcat(v, ":"); }
    if (old) strcat(v, old); else v[strlen(v) - 1] = 0;
    setenv("DBPATH", v, 1);
  }
  execvp(cpc, args);
  perror(cpc);
  return 1;
}
