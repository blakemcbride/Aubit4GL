/**
 * @file
 *
 * Definition of structures and typedefs necessary
 * for the libaubit4gl library.
 * Definitipns Internal to library (not needed outside of it)
 */

#ifndef _AUBIT_LIB_INCL_INT_
	#define _AUBIT_LIB_INCL_INT_
	
	#include "a4gl_libaubit4gl.h"	/* external one */
	
	#define GETSETNEW 		-1
	#define GETSETRM 		-2
	#define GETSETGET 		1
	#define GETSETSET 		2
	#define GETSETGETPTR 	3
	
	#if HAVE_ERRNO_H
		#include <errno.h>
	#endif
	
	int A4GL_dlclose (void *);
	
	/* Prototypes from funcs_d.c */
	char *a_strchr(char *s,int c);
	
	
	/* Prototypes from compat.c */
	int fgl_getkey(void);
	void popdub (double *s);
	int rgetkey(void);
	void pushdub (double *s);
	void pushflo (float *s);
	void retvchar (char *s);
	int fgl_call (int (*func_ptr) (int), int n);
	void popdate_native (void *x);
	void retdate_native (void *x, short indic);
	int pushlocator (void *x);
	void poplocator (void **x);
	int _locate (void *b, int x, int y, char *z);
	void fgl_end (void);
	int fgl_start (char *s);
	int fgl_exitfm (void);

	/* Prototypes from ns.c */
	long win_htonl (long x);
	long win_ntohl (long x);
	short win_htons (short x);
	short win_ntohs (short x);

	/* Prototypes from helper.c */
	void A4GL_convert_to_pdf_x (void);
	void A4GL_convert_to_pdf_y (void);

	/* Prototypes from sql_common.c */
	int A4GLSQL_close_session (char *sessname);
	int aclfgl_aclfgl_getunlfieldname (int n);

	/* Prototypes from fglwrap.c */
	int aclfgl_aclfgl_get_last_hash (int n);

	/* Prototypes from ui.c */
	int aclfgl_aclfgl_window_is_open (int n);
	int A4GL_apm_str_detect_overflow(char *s1, char *s2,int op,int overflow_dtype);
	char *getTraceFname(void);

	/* Prototypes from builtin.c */
	//int aclfgl_fgl_getkey(int n) ;
	//int aclfgl_fgl_getkey_wait(int n) ;
	//char *A4GL_strcpy(char *d,char *s,char *fname,int l,int sdest);
	
	/* Most of the time sizeof(d) will be 4 (size of a pointer) - */
	/* but sometimes it'll be useful... */
	//#define strcpy(d,s) A4GL_strcpy(d,s,__FILE__,__LINE__,(long)sizeof(d))
	//#define strcat(d,s) A4GL_strcat(d,s,__FILE__,__LINE__,(long)sizeof(d))
void add_base_channel_support(void) ;
void add_python_support(void) ;
void add_ui_interface_support(void) ;
void add_ui_extjs_support(void);

void add_ui_window_support(void) ;
void add_ui_combobox_support(void) ;
void add_ui_gantt_support(void) ;
void add_ui_vdc_support(void) ;
void add_ui_curses_support(void);
void add_ui_browser_support(void);
void add_ui_progress_support(void);
void add_util_regex_support(void);
void add_dyn_support(void) ;


   void add_os_path_support(void);
   void add_dialog_support(void);

char *getSigForTopOfStack(int numberOfObjectsOnStack) ;
struct s_save_binding {
        struct BINDING *b;
        int nbind;
};
struct sObject *new_object(char *type) ;
int getObject(long objectId, struct sObject **o,char *preferredObjectType) ;
int ensureObject(char *type,long objectId, struct sObject **o) ;
void A4GL_push_objectID (long p);
int A4GLSTK_chkObjectExists(long objectID);
void freeOrphanObjects(void);
void A4GL_object_dispose(long objectId);
//void A4GL_add_object_type(char *s);
void A4GL_set_setdtype (int dtype, void *ptr);
void A4GL_clear_current_conversion_rules(void);
void A4GL_trace_log_run(char *runCmd, int exitStatus);

/* Do NOT include a4gl_API_sqlparsecmd.h here. It declares processSQL() as
   returning "command *", a 4glc typedef most users of this header have no
   definition for - which is why the same include is commented out in
   incl/a4gl_libaubit4gl.h. "command" is "struct command", so an incomplete
   struct is enough to prototype the two functions API_sqlparsecmd.c defines. */
struct command;
int A4GLSQLPARSECMD_initlib (void);
struct command *processSQL (char *sqlCmd);

void add_ui_dashboard_support (void);	/* ui_objects/ui_dashboard.c */

#endif /* #ifndef _AUBIT_LIB_INCL_INT_ */


/* ========================== EOF ====================================== */
