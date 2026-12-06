
//void set_suppress_lines(void);
//void clr_suppress_lines(void);


#ifdef __GNUC__
void __attribute__ ((format(printf, 1, 2) )) printc(char *fmt, ...);
void __attribute__ ((format(printf, 1, 2) )) printh(char *fmt, ...);
void __attribute__ ((format(printf, 1, 2) )) printc_safe_to_split_at_comma(char *fmt, ...);
#else
void printc_safe_to_split_at_comma(char *fmt, ...);
void printc(char *fmt, ...);
void printh(char *fmt, ...);
#endif


#ifdef COMPILE_CS_STATICS_TOO
static char *A4GL_field_name_as_char(char *fname, char *sub);
static char *decode_current1(int n);
static char *decode_current2(int n);
static char *decode_dt(int a, int b);
static char *decode_extend(int n);
static char *decode_ival_define1(int n);
static char *decode_ival_define2(int n);
//static char *get_reset_state_after_call(void);
static char *map_fname(char *s);
//static int A4GL_doing_pcode(void);
//static int doing_cs(void);
static int internal_var(char *s);
static int local_is_system_variable (char *s);
static int print_let_manyvars_g(t_expr_str_list *expr_list, expr_str_list *varlist);
//static int ui_as_calls(void);
static int uses_exit_case (struct s_commands *cmds);
//static struct expr_str_list *A4GL_rationalize_list_concat(struct expr_str_list *l);
static void A4GL_internal_lex_printc(char *fmt, va_list *ap);
//static void A4GL_internal_lex_printcomment(char *fmt, va_list *ap);
static void A4GL_internal_lex_printh(char *fmt, va_list *ap);
static void add_function_to_header(char *identifier, int params, char *is_static);
static void print_Constant_1(char *name, struct constant_data *c);
static void print_cmd_start(void);
//static void print_continue_loop(int n, char *cmd_type);
static void print_declare_associate_1(char *variable, char *size, char *n);
static void print_define(char *varstring, int isstatic_extern, int lvl, int vno,char*arrbuff);
static void print_define_char(char *var, int size, int isstatic_extern, int lvl, int vno,char *def,char*arrbuff);
static void print_end_record (char *vname, struct variable *v, int level);
//static void print_exit_loop(int type, int n, char *cmdtype);
//static void print_expr(void *ptr);
//static void print_reset_state_after_call(void);
static void print_start_record(int isstatic_extern, char *varname, char *arrsize, int level,char *defsrc);
//static void printcomment(char *fmt, ...);
static void tmp_ccntminus(void);
static int dump_cmd (struct command *r, struct command *parent);
static int print_insert_cmd (struct_insert_cmd * cmd_data);

#endif
void clr_nonewlines(void);
void set_nonewlines(void);
char *decode_varbind(struct expr_str *t, char read_or_write,int pos);
void print_variable_new (struct variable *v, char scope, int level, int vno);

char * tr_dot_to_underscore (char *s);
void real_print_expr (struct expr_str *ptr);
char *get_override_char(char *s) ;
void dump_comments (int n);
int dump_cmds (struct s_commands *c, struct command *parent);

#include "../../../compilers/4glc/expr_munging.h"

/* The C# spelling of a 4GL identifier, escaped when it is a keyword. */
char *LEXLIB_A4GL_cs_identifier (const char *s);

/* The C# spelling of a "type name" declaration, escaping the name. */
char *LEXLIB_A4GL_cs_declaration (const char *s);
