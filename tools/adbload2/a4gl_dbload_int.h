//char *A4GL_strip_quotes(char *s);

struct s_pos_list {
	int start;
	int end;
	int sz;
};

struct s_nposlist {
	int npos;
	struct s_pos_list **list_of_character_positions;
	int memsz;
};

struct s_field_pos {
	char *name;
	char *null;
	struct s_nposlist *pos_list;
};

struct s_field_pos_list { 
	struct s_field_pos **pos;
	int npos;
};

struct filedef {
	int type;
	char *fname;
	char *delim;
	int nfields;
	struct s_field_pos_list *field_pos_list;
	
};


struct insert {
	char *tabname;
	char *colexpr;
};

struct s_dbloadline {
	struct filedef *f;
	struct insert *i;
};

#ifndef A4GL_debug
#define A4GL_debug A4GL_set_line(__FILE__,__LINE__);A4GL_debug_full
#endif
int is_column_name(char *s);
char *conv_dbl(char *s);
int process_entry (struct s_dbloadline *dbload);
void a4gl_dbload_yyerror(char *s);
/* bison and flex emit their own declarations of these into the parser
   translation unit (adbload2_parse.y #includes lex.yy.c), so that unit
   suppresses ours to avoid -Wredundant-decls.  Every other file still
   gets them from here. */
#ifndef _NO_YYPARSE_PROTO_
int a4gl_dbload_yyparse(void);
#endif
#ifndef _NO_YYWRAP_PROTO_
int yywrap(void);
#endif
#ifndef _NO_YYLEX_PROTO_
int a4gl_dbload_yylex (void);
#endif
int parse(char *lv_cmd_file);

/* Defined further down process.ec than their first use */
int cleanup (struct s_dbloadline *dbload);
int process_line (char *s, struct s_dbloadline *dbload);
int prepare_it (struct s_dbloadline *dbload);
int do_begin_work (void);
int do_rollback_work (void);
int load_err (int n, char *s);

/* Runtime entry points from libaubit4gl, for the translation units that do not
   pull in a4gl_libaubit4gl.h - process.ec cannot, because that header makes
   A4GL_assertion a two argument macro and jtypes.c calls it with parenthesised
   arguments the preprocessor then miscounts. Where the header IS included it
   supplies these itself, so skip them to avoid redundant declarations.
   Signatures match incl/a4gl_libaubit4gl.h. */
#ifndef _AUBIT_LIB_INCL_EXT_
void A4GL_assertion (int a, char *s);
void A4GL_debug_full (char *fmt, ...);
int A4GL_isyes (char *s);
short A4GL_pop_int (void);
void A4GL_push_char (char *p);
int A4GL_set_line (char *s, long l);
char *acl_getenv (const char *);
void trim (char *s);
#endif

/* 4gl functions from adbload2.4gl */
int aclfgl_lock_table (int _nargs);
int aclfgl_unlock_table (int _nargs);
