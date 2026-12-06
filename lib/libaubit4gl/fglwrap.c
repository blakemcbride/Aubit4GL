/**
# +----------------------------------------------------------------------+
# | Aubit 4gl Language Compiler Version $.0                              |
# +----------------------------------------------------------------------+
# | Copyright (c) 2000-2005 Aubit Development Team (See Credits file)    |
# +----------------------------------------------------------------------+
# | This program is free software; you can redistribute it and/or modify |
# | it under the terms of one of the following licenses:                 |
# |                                                                      |
# |  A) the GNU General Public License as published by the Free Software |
# |     Foundation; either version 2 of the License, or (at your option) |
# |     any later version.                                               |
# |                                                                      |
# |  B) the Aubit License as published by the Aubit Development Team and |
# |     included in the distribution in the file: LICENSE                |
# |                                                                      |
# | This program is distributed in the hope that it will be useful,      |
# | but WITHOUT ANY WARRANTY; without even the implied warranty of       |
# | MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the        |
# | GNU General Public License for more details.                         |
# |                                                                      |
# | You should have received a copy of both licenses referred to here.   |
# | If you did not, or have any questions about Aubit licensing, please  |
# | contact licensing@aubit.com                                           |
# +----------------------------------------------------------------------+
#
# $Id: fglwrap.c,v 1.170 2014-09-29 17:19:08 mikeaubury Exp $
#
*/

/**
 * @file
 * Wrapper functions to call fgl from c, system from fgl and environment
 *
 * @todo Take the prototypes here declared. See if the functions are static
 * or to be externally seen
 * @todo Doxygen comments to add to functions
 */

/*
=====================================================================
                    Constants definitions
=====================================================================
*/

#include <locale.h>
#include <ctype.h>
#define _DEFINE_STATUSVARS_	/* one place we have to DEFINE them, for the
				   rest of source files, they get only DECLARED
				   as extern */

#define _PRELOAD_UI_		/* pre-load UI module */


#ifndef __WIN32__
#include <sys/types.h>
#include <sys/wait.h>
#endif

/*
=====================================================================
		                    Includes
=====================================================================
*/

#include "a4gl_libaubit4gl_int.h"

/*
=====================================================================
                    Variables definitions
=====================================================================
*/

int p_numargs = 0;
int isdebug = 0;
int ui_mode = 0;
static int initsig_child (void);
int A4GL_bname2 (char *str, char *str1, char *str2, char *str3);
/* extern int errno; */
#include <errno.h>

#define MAX_ARGS 1024


static char *p_args[MAX_ARGS];

int fgl_initialised = 0;
int a4gl_lib_status = 0;

/*
=====================================================================
                    Functions prototypes
=====================================================================
*/

void A4GL_nodef_init (void);
void A4GL_generateError (char *str, char *fileName, int lineno);
void A4GL_null_func (void);
int A4GL_ass_hash (char **a, int s, int d, char *str, long size, int rw);
//void A4GL_set_intr (void);
void A4GL_def_int (void);
void A4GL_def_quit (void);
char *A4GL_clob (char *s, char *p);
//int A4GLUI_initlib(void);

char *expand_env_vars_in_cmdline (char *s, int showerr);
static char running_program[256];

/*
=====================================================================
                    Functions definitions
=====================================================================
*/

/**
 * Function called when a 4gl program terminates is execution.
 *
 * If in curses mode exit curses.
 */
/*
int
fgl_callback (int nargs, char *argv[])
{
  // Does nothing - but required...
  return 0;
}
*/


void
A4GL_fgl_end_4gl_0 (void)
{
  A4GL_fgl_end ();
  A4GL_fgl_die (0);
}

void
A4GL_fgl_end_4gl_1 (void)
{
  A4GL_fgl_end ();
  A4GL_fgl_die (1);
}


void
A4GL_fgl_end ()
{
  A4GL_stop_ui (0);

#ifdef DEBUG
  A4GL_debug ("Close db");
#endif
  A4GL_close_database ();

  A4GLSTK_program_end(0);

#ifdef DEBUG
  A4GL_debug ("Close errlog");
#endif
  A4GL_close_errorlog_file ();
  A4GL_cleanup_undeleted_files ();
#ifdef DEBUG
  A4GL_debug ("End of program - exit(0).");
#endif
}


int
A4GL_has_initialized (void)
{
  return fgl_initialised;
}


/**
 * function called on initialization of every Aubit compiled 4gl program:
 *
 * Command line arguments to compiled 4gl program can be:
 *
 * GUIPORT    	- FIXME: what is it?
 * NOCURSES     - FIXME: this is now A4GL_UI=CONSOLE
 *
 * @param nargs The number of arguments.
 * @param argv The arguments values.
 */
int
A4GL_fgl_start (int nargs, char *argv[])
{
  int a, result;
  int b = 0;
  void *ptr;
  char *p;
  int compiled_with_version = 0;
  if (fgl_initialised == 0)
    {
      fgl_initialised++;
    }
  else
    {
      A4GL_assertion (1, "Already initialized");
    }

  if (argv)
    {
      strcpy (running_program, argv[0]);
    }
  else
    {
      strcpy (running_program, "unknown");
    }


  if (!A4GL_isyes (acl_getenv ("IGNORELOCALE"))) {
	char *rstr;
    rstr=setlocale (LC_ALL, "");
	if (!rstr) {
		/* The environment names a locale that is not installed here. That
		 * is a misconfigured account, not a reason to refuse to run: fall
		 * back to the portable locale and carry on in single byte mode
		 * rather than aborting the program at startup. */
		rstr = setlocale (LC_ALL, "C");
#ifdef DEBUG
		A4GL_debug ("Locale from the environment is unavailable - falling back to C");
#endif
	}
   }

  A4GL_init_default_formats ();

  A4GL_build_user_resources (nargs,argv);

  /* 
     This does nothing - but we NEED IT!
     If builtin is not in the executable then we get link errors
     todo: find out why is this needed
   */
  A4GL_include_builtin_in_exe ();

  /* Initialise external datatypes module */
  A4GL_init_datatypes ();

  p = acl_getenv ("A4GL_UI");

  if (A4GL_aubit_strcasecmp (p, "CONSOLE") == 0)
    ui_mode = 0;
  if (A4GL_aubit_strcasecmp (p, "TEXT") == 0)
    ui_mode = 0;
  if (A4GL_aubit_strcasecmp (p, "CURSES") == 0)
    ui_mode = 0;
  if (A4GL_aubit_strcasecmp (p, "GTK") == 0)
    ui_mode = 1;
  if (A4GL_aubit_strcasecmp (p, "GUI") == 0)
    ui_mode = 1;
  if (A4GL_aubit_strcasecmp (p, "XML") == 0)
    ui_mode = 1;

  p_numargs = nargs;

// Can we not : 

#ifdef DEBUG
  A4GL_debug ("isprint(pound)=%d\n", isprint (0xa3));
  A4GL_debug ("isprint(umlaut)=%d\n", isprint (220));
  A4GL_debug ("Starting 4gl program - %d arguments argv=%p", nargs, argv);
#endif

  /* FIXME: we already printed something to stdout at this point... */

  b = 0;
  for (a = 0; a < MAX_ARGS; a++)
    {
      if (a < nargs)
	{
	  if (strcmp (argv[a], acl_getenv ("COMPILEARGC")) == 0)
	    {
	      compiled_with_version = 1;
	    }
	  p_args[b++] = acl_strdup (argv[a]);
	}
      else
	{
	  p_args[b++] = 0;
	}
    }

#ifdef DEBUG
  A4GL_debug ("Copied Arguments\n");
#endif

#ifdef _PRELOAD_REPORT_
  //A4GLREPORT_initlib ();
#endif
#ifdef USE_MONITOR
  A4GL_start_monitor ();
#endif
#if (! defined(WIN32) && ! defined(__MINGW32__))
  //Mike, are you sure this is not going to work on MinGW, or where you just guessing,
  //since it's on Windows?
  A4GL_set_core_dump ();
  result = initsig_child ();
#endif
  /* signal (SIGINT, fgl_end); */
  A4GL_nodef_init ();
#ifdef DEBUG
  A4GL_debug ("Init");
#endif


  //fgl_callback (nargs, argv);


  /* Initialize the UI library (ie load the dll) */
#ifdef DEBUG
  A4GL_debug ("PRELOADING UI - %s\n", acl_getenv ("A4GL_UI"));
#endif
  if (!A4GLUI_initlib ())
    {
      PRINTF ("4gllib: Error opening UI library (A4GL_UI=%s)\n", acl_getenv ("A4GL_UI"));
      A4GL_fgl_die (1);
    }

  /* Do any startup required by the library */
  if (!A4GLUI_ui_init (nargs, argv))
    {
      PRINTF ("Error opening UI library (A4GL_UI=%s)\n", acl_getenv ("A4GL_UI"));
      A4GL_fgl_die (1);
    }

  /*
     FIXME: programs should make connection call only when they
     encounter DATABSE, CONNECT, etc
   */

#ifdef DEBUG
  A4GL_debug ("Allocating rack loads of space.... saves time later");
#endif

  if (A4GL_isyes (acl_getenv ("START_ALLOC")))
    {
      ptr = malloc (1024 * 1024 * 10);
      free (ptr);
    }

  /*endwin(); *//* switch straight back to terminal mode */
#if (defined(WIN32) && ! defined(__CYGWIN__) && ! defined (__MINGW32__) && ! defined(MSVC))
  rpc_nt_init ();
#endif

#ifdef DEBUG
  A4GL_debug ("fgl_start done");
#endif
  return compiled_with_version;
}

/**
 * Execute a system calling another program.
 *
 * The system command is popped from the stack.
 *
 * @param a The mode :
 *   - 1 Receive and push the exit value of command executed to stack.
 *   - 2 In background mode.
 *
 */
void
A4GL_system_run (int a)
{
  char *s;
  int ret;
  int rf = 0;
  int oval;
  static int runcnt=0;
  enum
  {
    MODE_NORMAL,
    MODE_LINE,
    MODE_FORM
  } ui_mode;
  ;


  ui_mode = MODE_NORMAL;

  A4GL_set_status (0, 0);



/* did they specify a mode on the RUN .. line ? */
  if (a > 255)
    {
      if ((a & 0xff00) == 0x100)
	ui_mode = MODE_LINE;
      if ((a & 0xff00) == 0x200)
	ui_mode = MODE_FORM;
      a = a & 0xff;
    }



  if (ui_mode == MODE_NORMAL)
    {
      /* need to check the OPTIONS.. here */
      oval = A4GL_get_option_value ('r');
      if (oval == 0)
	{
	  /* Nothing specified */
	}
      else
	{
	  if (oval == 1)
	    ui_mode = MODE_LINE;
	  if (oval == 2)
	    ui_mode = MODE_FORM;
	}
    }



/* If its not changed - just use the default... */
  if (ui_mode == MODE_NORMAL)
    {
      ui_mode = MODE_LINE;
    }


  if (a != 2)
    {
      if (A4GL_isscrmode ())
	{
	  if (ui_mode != MODE_FORM)
	    {
	      A4GL_gotolinemode ();
	      rf = 1;
	    }
	}
    }

  s = A4GL_char_pop ();
  if (a == 2)
    {
      char *s2;
      s2 = acl_malloc2 (strlen (s) + 10);
      strcpy (s2, s);
      strcat (s2, " &");
      free (s);
      s = s2;
    }
  runcnt++;

  A4GL_ui_run_info(a, s,runcnt,1);
  A4GL_trace_log_run(s,0);
  ret = system (s);
  A4GL_ui_run_info(a, s,runcnt,0);

  if (A4GL_env_option_set ("FIXSYSTEM"))
    ret = ret >> 8;

  A4GL_trace_log_run(NULL,ret);

#ifdef DEBUG
  A4GL_debug (">>returns %x", ret);
#endif
  if (a == 1)
    {
      A4GL_push_int (ret);
    }
  acl_free (s);
  if (a != 2)
    {
      if (rf)
	{
	  if (A4GL_screen_mode (-1))
	    {
	      if (!A4GL_isyes (acl_getenv ("NO_REFRESH_AFTER_SYSTEM")))
		{
		  A4GL_zrefresh ();
		}
	    }
	}
    }
}



int A4GL_system_run_waiting (char *rstr, char *msg, int sleep_sec,int repeat_sec, int use_error) {
int exit_status=0;
#ifdef __WIN32__
		A4GL_exitwith("Not available in windows build");
#else
	pid_t cpid;
	cpid = fork();

	// CPID should be 0 (child) or >0 (parent)
	A4GL_assertion(cpid<0,"Failed to start child process");
	
	if (cpid==0) {
		// We are the child process...
		// close all the open handles - we dont want to confuse anything
		fclose(stdin);
		fclose(stdout);
		fclose(stderr);

		// We are the child process - run the program...
		exit(system(rstr));
	} else {
		// We are the parent process..
		long starttime;
		long timesince;
		long lastmsg=0;
		starttime=time(NULL);

		while (1) {
			pid_t wpid;
			timesince=time(NULL);
			if (timesince-starttime > sleep_sec) {
				// We've waited too long..
				break;
			}

			if (lastmsg==0 || (repeat_sec>0 && timesince>=lastmsg+repeat_sec) ) {
			   	A4GL_push_char_not_null(msg);
				if (repeat_sec>0) {
					char buff[200];
					// We want to update every few seconds on the progress..
					sprintf(buff," (%ld/%ld)",(long) timesince-starttime,(long)sleep_sec);
					A4GL_push_char(buff);
					A4GL_pushop(OP_CONCAT);
				}
				// Need to do the message..
				if (use_error) {
					// Use an ERROR 
   					A4GL_display_error(-1,0);
				} else {
					// Use a MESSAGE
   					aclfgli_pr_message(-1,0,1);
				}
				lastmsg=timesince;
			}

			wpid=waitpid(cpid, &exit_status, WNOHANG);
			if (wpid==cpid) {
				// Yeah ! all don
			}
			usleep(100000);
		}
	}
#endif
	
	return exit_status;
}

/**
 * Checks if the string have some sort of no (n,N,0,)false.
 *
 * @param s The string to be checked
 * @return - 1 : Is no
 *         - 0 : Otherwise
 */
int
A4GL_isno (char *s)
{
  if (s == 0)
    {
      return 0;
    }
  //debug("isyes called with %s\n",s);
  if (s[0] == 0)
    {
      return 0;
    }
  if (s[0] == 'n' || s[0] == 'N' || s[0] == '0' || A4GL_aubit_strcasecmp (s, "false") == 0)
    {
      return 1;
    }
  return 0;
}


/**
 * Create an error in a string.
 *
 * @para str A pointer to the place where the error string will be generated.
 * @param fileName A string with the source name.
 * @param lineno The line in the source where the error ocurred.
 */
void
A4GL_generateError (char *str, char *fileName, int lineno)
{
  char *rprog;
  rprog = A4GL_get_running_program ();
  if (rprog == 0)
    rprog = "Unknown";
  if (fileName == 0)
    fileName = "Unknown";
  if (A4GL_get_err_txt ())
    {
      SPRINTF6 (str, "Program %s stopped at '%s', line number %d.\nError status number %d.\n[%s]\n%s.\n", rprog,
		fileName, lineno, (int) a4gl_status, A4GL_get_err_txt (), A4GL_err_print (a4gl_status, a4gl_sqlca.sqlerrm));
    }
  else
    {
      SPRINTF5 (str, "Program %s stopped at '%s', line number %d.\nError status number %d.\n%s.\n", rprog,
		fileName, lineno, (int) a4gl_status, A4GL_err_print (a4gl_status, a4gl_sqlca.sqlerrm));
    }
  if (A4GLSTK_isStackInfo ())
    SPRINTF2 (str, "%s\n%s", str, A4GLSTK_getStackTrace ());
}

/**
 * Create an error in a string.
 *
 * @para str A pointer to the place where the error string will be generated.
 * @param fileName A string with the source name.
 * @param lineno The line in the source where the error ocurred.
 */
static void
A4GL_generateErrorSkipped (char *str, char *fileName, int lineno)
{
  char *rprog;
  rprog = A4GL_get_running_program ();
  if (rprog == 0)
    rprog = "Unknown";
  SPRINTF5 (str,
	    "Program %s CONTINUEd after error at '%s', line number %d.\nError status number %d.\n%s.\n", rprog,
	    fileName, lineno, (int) a4gl_status, A4GL_err_print (a4gl_status, a4gl_sqlca.sqlerrm));
  if (A4GLSTK_isStackInfo ())
    SPRINTF2 (str, "%s\n%s", str, A4GLSTK_getStackTrace ());
}


int
aclfgl_aclfgl_get_stack_trace (int n)
{
  if (A4GLSTK_isStackInfo ())
    {
      A4GL_push_char (A4GLSTK_getStackTrace ());
    }
  else
    {
      A4GL_push_char ("Not available");
    }
  return 1;
}


/**
 * Check if have ocurred some error. - similar to A4GL_err_continue_log
 * This check is made with the value of global variable status.
 *
 * @param lineno The source line number where the error ocurred.
 * @param fname The source 4gl file number where the error ocurred.
 */
void
A4GL_chk_err (int lineno, char *fname)
{
  char s[2048];
  char *errhook = 0;
  static int dying = 0;


#ifdef DEBUG
  {
    A4GL_debug ("Checking exit status %d %s", lineno, fname);
  }
#endif
  if (dying)
    return;
  dying = 1;

  if (a4gl_status >= 0)
    return;

  if (lineno <= 0)
    {
      static char *buff;
      A4GLSTK_getCurrentLine (&buff, &lineno);
      fname = buff;
    }

  A4GL_generateError (s, fname, lineno);


  errhook = acl_getenv_not_set_as_0 ("A4GL_ERRHOOK");
  if (!errhook) {
		// Use the old name....
  	errhook = acl_getenv_not_set_as_0 ("CALLERRHOOK");
  }
  if (errhook)
    {
      	A4GL_push_long (lineno);
      	A4GL_push_char (fname);
      	A4GL_push_long (a4gl_status);
      	A4GL_push_char (s);
      	A4GL_call_4gl_dll (errhook, "errlog", 4);
    }



  if (A4GL_isscrmode ())
    A4GL_gotolinemode ();

#ifdef DEBUG
  A4GL_debug ("Error...");
#endif
#ifdef DEBUG
  A4GL_debug ("Write error to screen...");
#endif

  if (fname == 0)
    fname = "Unknown";

  if (strcmp (fname, "Unknown") != 0 && A4GL_has_errorlog ())
    {
      A4GL_push_char (s);
      A4GL_errorlog (fname, lineno, 1);
    }

#ifdef DEBUG
  A4GL_debug ("%s", s);
#endif
  FPRINTF (A4GL_get_stderr (), "Err:%s", s);

  if (atoi (acl_getenv ("RUNNING_TEST")))
    {
      char buff[256];
      FILE *f;
      char *ptr;
      ptr = acl_getenv ("LOG_TEXT");

      if (ptr && strlen (ptr))
	{
	  SPRINTF3 (buff, "%s/test_fail/%s/%s.err", acl_getenv ("AUBITDIR"), ptr, acl_getenv ("RUNNING_TEST"));
	}
      else
	{
	  SPRINTF2 (buff, "%s/test_fail/%s.err", acl_getenv ("AUBITDIR"), acl_getenv ("RUNNING_TEST"));
	}
      f = fopen (buff, "w");

      if (f)
	{
	  FPRINTF (f, "%s\n", s);
	  fclose (f);
	}

    }


  A4GLSTK_program_end(s);

#ifdef DEBUG
  A4GL_debug ("Close errlog");
#endif
  A4GL_close_errorlog_file ();
  A4GL_cleanup_undeleted_files ();


  A4GL_fgl_die (1);
}

/**
 * Check if have ocurred some error  - similar to A4GL_chk_err
 *
 * This special version can be turned on to log errors
 * that have been skipped because WHENEVER ERROR CONTINUE has been set.
 *
 * This check is made with the value of global variable status.
 *
 * @param lineno The source line number where the error ocurred.
 * @param fname The source 4gl file number where the error ocurred.
 */
void
A4GL_err_continue_log (int lineno, char *fname)
{
  static int log_continue_errs = -1;
  char s[2048];

  if (log_continue_errs == -1)
    {
      //@ENV ERRLOG_CONTINUE_ERRORS Log errors generated but skipped because WHENEVER ERROR CONTINUE is set
      if (A4GL_isyes (acl_getenv ("ERRLOG_CONTINUE_ERRORS")))
	{
	  log_continue_errs = 1;
	}
      else
	{
	  log_continue_errs = 0;
	}
    }
  if (a4gl_status >= 0 || log_continue_errs == 0 || !A4GL_has_errorlog ())
    return;

  A4GL_generateErrorSkipped (s, fname, lineno);

  if (strcmp (fname, "Unknown") != 0)
    {
      A4GL_push_char (s);
      A4GL_errorlog (fname, lineno, 1);
    }
}

/**
 * Assigns the sqlca.sqlerrm error message.
 *
 * @param s The error message
 */
void
A4GL_set_errm (const char *s)
{
  A4GL_strmaxcpy (a4gl_sqlca.sqlerrm, s, sizeof (a4gl_sqlca.sqlerrm) - 1);
}


/**
 * Push the 4gl number of executing arguments to the stack
 *
 * @param n Not used
 * @return allways 1
 */
int
aclfgl_num_args (int n)
{
  A4GL_push_int (p_numargs - 1);
  return 1;
}

/**
 *
 * @param n
 * @return allways 1
 */
int
aclfgl_arg_val (int n)
{
  int k;

  k = A4GL_pop_int ();
  if (k < 0)
    {
      A4GL_push_char (" ");	// Was N/A
      return 1;
    }
  if (k==0) {
	if (A4GL_isyes(acl_getenv("BASENAMEARGV0"))) {
		char s[2000];
		char *ptr;
		char dirsep='/';
		char *dot;
		strcpy(s,p_args[0]);
		ptr=s;
		if (strchr(ptr,'\\')) {dirsep='\\';}
		if (strchr(ptr,'/')) {dirsep='/';}
		while (strchr(ptr,dirsep)) {
			ptr=strchr(ptr,dirsep)+1;
		}
		dot=strchr(ptr,'.');
		if (dot) {
			*dot=0;
		}
		A4GL_push_char_not_null(ptr);
		return 1;
	}
  }


  if (k < p_numargs)
    {
      A4GL_push_char_not_null (p_args[k]);
    }
  else
    {
	if (A4GL_isyes(acl_getenv("A4GL_NULLBADARGVAL"))) {
		A4GL_push_null(DTYPE_CHAR,1);
	} else {
      		A4GL_push_char (" ");
	}
    }
  return 1;
}


char *A4GL_get_args_string(void ) {
int a;
	static char argbuff[30000];
	strcpy(argbuff,"");

	for (a=1;a<p_numargs;a++) {
		if (strlen(argbuff)) strcat(argbuff,",");
		strcat(argbuff,p_args[a]);
	}
	return argbuff;
}



/**
 * Dont do nothing
 */
void
A4GL_null_func (void)
{
}

/**
 * Clear the memory of an associative array.
 *
 * @param a The pointer to the pointer that points to the memory allocated.
 * @param sz The size to be allocated for the associative array.
 */
static void
ass_clrmem (char **a, int sz)
{
  memset (a, 0, sz);
}


char *lasthashindex=0;
int A4GL_get_hash_index(char **a, int sz, int idx) {
	lasthashindex=a[idx];
 	return idx;
}

int aclfgl_aclfgl_get_last_hash(int n) {
	if (lasthashindex) {
		A4GL_push_char(lasthashindex);
	} else {
		A4GL_push_null(0,0);
	}
return 1;
}

/**
 * Associative array (hash) implementation.
 *
 * Executed in run-time by the generated C code.
 *
 * @param a key
 * @param s - size of string (+1 for null already added)
 * @param d - size of key array
 * @param str key
 * @param size The number of elements of the associative array.
 * @param rw
 *   - 0 : Reading from hash
 *   - Otherwise :
 */
int
A4GL_ass_hash (char **a, int s, int d, char *str, long size, int rw)
{
  char buff[256];
  int p;
  int t;
  int start;

  s--;

#ifdef DEBUG
  A4GL_debug ("In A4GL_ass_hash a= %p", a);
#endif

  t = 0;
#ifdef DEBUG
  A4GL_debug ("Look for '%s'\n", str);
#endif

  if (strlen (str) == 0)
    {
#ifdef DEBUG
      A4GL_debug ("Empty string\n");
#endif
      return 0;
    }

#ifdef DEBUG
  A4GL_debug ("Chk for need clean");
#endif

  if (a[0] == (char *) -1)
    {
#ifdef DEBUG
      A4GL_debug ("clean it");
#endif
      ass_clrmem (a, size);
      for (t = 0; t < d; t++)
	{
	  a[t] = 0;
	}
      t = 0;
    }

#ifdef DEBUG
  A4GL_debug ("clear buff");
#endif
  memset (buff, 0, 255);
#ifdef DEBUG
  A4GL_debug ("set buff");
#endif

  strcpy (buff, str);
#ifdef DEBUG
  A4GL_debug ("copied - marking end at %d", s);
#endif

  buff[s] = 0;
  A4GL_trim (buff);

#ifdef DEBUG
  A4GL_debug ("copied : %s", buff);
#endif

  for (p = 0; p < s; p++)
    {
      t = t + buff[p] * (p + 1);
    }

#ifdef DEBUG
  A4GL_debug ("hash code = %d", t);
#endif
  t = t % d;
  if (t == 0)
    t++;
  start = t;

#ifdef DEBUG
  A4GL_debug ("Test");
  A4GL_debug ("B hash code = %d", t);
  A4GL_debug ("addr1= %p", a);
  A4GL_debug ("addr2= %p", a[t]);
#endif

  while ((a[t] != 0))
    {
#ifdef DEBUG
      A4GL_debug (" checking = %d a[t]=%p", t, a[t]);
#endif
      if (strcmp ((char *) a[t], buff) == 0)
	{
#ifdef DEBUG
	  A4GL_debug ("Found it -> t=%d\n", t);
#endif
	  return t;
	}

      t++;
      t = t % d;

#ifdef DEBUG
      A4GL_debug (" C hash code = %d a[t]=%s", t, a[t]);
#endif

      if (t == 0)
	{
	  t++;
	}

      if (t == start)
	{
#ifdef DEBUG
	  A4GL_debug ("Out of hash spaces\n");
#endif
	  A4GL_assertion (1, "Out of hash spaces");
	  A4GL_fgl_die (0);
	}
    }

#ifdef DEBUG
  A4GL_debug ("t=%d\n", t);
#endif
  if (rw == 0)
    {
      a[t] = realloc (a[t], strlen (buff) + 1);
      strcpy ((char *) a[t], buff);
#ifdef DEBUG
      A4GL_debug (" returning %d", t);
#endif
      return t;
    }
  else
    {
#ifdef DEBUG
      A4GL_debug ("Not found on a read from hash table");
#endif
      return 0;
    }
}

/**
 *
 * @todo Describe function
 */
void
A4GL_set_intr (void)
{
#ifdef DEBUG
  A4GL_debug ("-------------INTERRUPT----------------");
#endif
  int_flag = TRUE;
  errno = -1;
  /* CHECKME
     ungetch(A4GLKEY_CANCEL);
   */
  A4GL_set_abort (1);
  if (A4GL_get_option_value('S')) {
  	A4GLSQL_cancel();
  }
  /* Reset signal */
  A4GL_def_int ();
  A4GLUI_set_intr ();
}




#if (defined(WIN32) && ! defined(__CYGWIN__))
/**
 * Initilaizes the signals in windows systems.
 *
 * @param type
 * @return
 */
BOOL __stdcall
set_intr_win32 (DWORD type)
{
  if (type == CTRL_C_EVENT || type == CTRL_BREAK_EVENT)
    {
#ifdef DEBUG
      A4GL_debug ("-------------INTERRUPT----------------");
#endif
      int_flag = TRUE;
      errno = -1;
      ungetch (A4GLKEY_CANCEL);
      A4GL_set_abort (1);
    }
  return TRUE;
}
#endif

// ######################################################################
#if (defined(WIN32) && ! defined(__CYGWIN__))
// ######################################################################
//This conditional will happen ONLY when compiling with native Windows 
// compilers, like MinGW


// implicit declaration of function `rpc_nt_init'
// implicit declaration of function `sleep' -- should be in <unistd.h>
// implicit declaration of function `ungetch' -- <curses.h>

#if ! defined (__MINGW32__)
typedef unsigned long sigset_t;
#endif

/**
 * Struct for signal handling in windows systems
 */
struct sigaction
{
  void (*sa_handler) (int);
  sigset_t sa_mask;
  int sa_flags;
};

/**
 * Stop the defer interrupt in windows systems
 */
void
A4GL_nodef_init (void)
{
#ifdef DEBUG
  A4GL_debug ("No defer interrupt");
#endif
  SetConsoleCtrlHandler (set_intr_win32, 0);
}


/**
 * Start the DEFER INTERRUPT in windows systems
 */
void
A4GL_def_int (void)
{
#ifdef DEBUG
  A4GL_debug ("Setting interrupt mode");
#endif
  SetConsoleCtrlHandler (set_intr_win32, 1);
}


// ######################################################################
#else //#if (defined(WIN32) && ! defined(__CYGWIN__))
#ifdef DOING_CM
#else
// ######################################################################
// This conditional will happen ONLY when NOT compiling on Windows, or when 
// compiling on Windows
// with CygWin compiler


#ifndef CSCC


	/**
	 * Stop the DEFER INTERRUPT in unix systems.
	 */
void
A4GL_nodef_init ()
{
  struct sigaction sa;
  int ret;

#ifdef OTHER_UNIX
  sa.sa_sigaction = (void *) A4GL_fgl_end_4gl_1;
#else
  sa.sa_handler = (void *) A4GL_fgl_end_4gl_1;
#endif
  sigemptyset (&sa.sa_mask);
  sa.sa_flags = 0;
  ret = sigaction (SIGINT, &sa, 0);
  if (ret)
    {
      A4GL_exitwith ("Could not defer interrupt");
    }
}


	/**
	 *
	 * Please describe this function
	 *
	 */
void
A4GL_core_dump (void)
{
  static int core_dumping = 0;
char *errhook;
  core_dumping++;
  if (core_dumping == 1)
    {
      if (A4GL_isscrmode ())
	{
#ifdef DEBUG
	  A4GL_debug ("In screen mode - ending curses - caught a core dump");
#endif
	  A4GL_gotolinemode ();
	}

      PRINTF ("Internal Error - segmentation fault\n");
      PRINTF ("Please note all circumstances and log with the Aubit4GL team\n");
      PRINTF ("If possible - reproduce the error with the environment variable DEBUG\n");
      PRINTF ("set to ALL :\n\n");
      PRINTF ("$ export DEBUG=ALL\n\n");
      PRINTF ("And enclose the last 100 lines from the resultant debug.out file\n");
      PRINTF ("with your bug log.\n");
      PRINTF ("\n");
      PRINTF ("%s\n", A4GLSTK_lastSeenLine());
      PRINTF ("%s\n", A4GLSTK_getStackTrace ());


      if (A4GL_isscrmode ())
	{
#ifdef DEBUG
	  A4GL_debug ("In screen mode - ending curses...");
#endif
	  A4GL_gotolinemode ();
	}

      if (A4GL_isyes (acl_getenv ("GDB_ATTACH")))
	{
	  char buff[256];
	int a;
	  SPRINTF3 (buff, "%s %s %d", acl_getenv ("GDB_EXE"), running_program, getpid ());
	  a=system (buff);
	}

      if (A4GL_isyes (acl_getenv ("WAIT_FOR_GDB_ATTACH")))
	{
	  PRINTF ("Waiting for a debugger to come online\n");
	  while (1)
	    {
	      sleep (300);
	    }
	}

      A4GL_close_database ();
      A4GL_close_errorlog_file ();

  		errhook = acl_getenv_not_set_as_0 ("A4GL_ERRHOOK");
		if (!errhook) {
			// Use the old name....
  			errhook = acl_getenv_not_set_as_0 ("CALLERRHOOK");
		}
  		if (errhook)
    		{
			char *fname;
			int lineno;
			A4GLSTK_getCurrentLine (&fname, &lineno);

      		A4GL_push_long (lineno);
      		A4GL_push_char (fname);
      		A4GL_push_long (a4gl_status);
      		A4GL_push_char ("CORE DUMP");
      		A4GL_call_4gl_dll (errhook, "errlog", 4);
    		}

      A4GL_fgl_die (99);
    }
  else
    {
      A4GL_fgl_die (99);
    }

}

	/**
	 *
	 * Please describe this function
	 *
	 */
void
A4GL_set_core_dump (void)
{
  struct sigaction sa;
  int ret;

  // A4GL_DUMP_CORE = YES 
  //          Dumps core rather than attach a signal handler to the segmentation
  //          fault...
  if (A4GL_isyes (acl_getenv ("DUMP_CORE")))
    {
      return;
    }

#ifdef OTHER_UNIX
  sa.sa_sigaction = (void *) A4GL_core_dump;
#else
  sa.sa_handler = (void *) A4GL_core_dump;
#endif
  sigemptyset (&sa.sa_mask);
  sa.sa_flags = 0;
  ret = sigaction (SIGSEGV, &sa, 0);
  if (ret)
    {
      A4GL_exitwith ("Could not attach SegFault Handler");
    }
}



	/**
	 * Start the defer interrupt in unix systems.
	 */
void
A4GL_def_int (void)
{
  struct sigaction sa;
  int ret;

#ifdef OTHER_UNIX
  sa.sa_sigaction = (void *) A4GL_set_intr;
#else
  sa.sa_handler = (void *) A4GL_set_intr;
#endif
  sigemptyset (&sa.sa_mask);
  sa.sa_flags = 0;
  ret = sigaction (SIGINT, &sa, 0);
  if (ret)
    {
      A4GL_exitwith ("Could not defer interrupt");
    }
}
#endif //CSCC
#endif
// ######################################################################
#endif //#if (defined(WIN32) && ! defined(__CYGWIN__))
// ######################################################################


/**
 * Trim the blank spaces in a string
 *
 * @param s The string to be trimmed
 * @return A new static string to be trimmed
 */
static char *
ftrim (char *s)
{
  static char f[256];
  int a;
  strcpy (f, s);
  for (a = strlen (s) - 1; a >= 0; a--)
    {
      if (f[a] == ' ')
	f[a] = 0;
      else
	break;
    }
  return f;
}

/**
 * @param s
 * @param p
 * @return 
 */
char *
A4GL_clob (char *s, char *p)
{
  static char clobber[256];
  SPRINTF2 (clobber, "%s:%s", s, ftrim (p));
  return clobber;
}


/**
 * Yes it is... used (?)
 */
int
aclfgl_a4gl_get_ui_mode (int n)
{
  A4GL_push_int (ui_mode);
  return 1;
}


/**

The DEFER statement prevents 4GL from terminating program execution when
the user presses the Interrupt key or the Quit key.

DEFER is a method of intercepting asynchronous signals from outside the program.

Unless it includes the DEFER statement, the 4GL application terminates
whenever the user presses the Interrupt key or the Quit key. The Interrupt
key is CONTROL-C, and the Quit key is CONTROL-\. (Here the Quit key
emulates the effect of the Quit key on UNIX systems.)

The DEFER statement tells 4GL to set a built-in global variable to a
non-zero value, rather than terminate, when the user presses one of these keys:

If the user presses the Interrupt key when DEFER INTERRUPT has been
specified, 4GL sets the built-in global variable int_flag to TRUE.

If the user presses the Quit key when DEFER QUIT has been specified,
4GL sets the built-in global variable quit_flag to TRUE.

The DEFER INTERRUPT and DEFER QUIT statements can appear only in the
MAIN program block, and only once there in any program. Once executed,
the DEFER statement remains in effect for the duration of the program;
you cannot restore the original function of the Interrupt key or the Quit key.

4GL programs can include code to check whether int_flag or quit_flag
is TRUE, and if so, to take appropriate action. Be sure also to reset
int_flag or quit_flag to FALSE (that is, to zero) so that subsequent
tests are valid.

 * Dummy function for DEFER QUIT
 */
void
A4GL_def_quit (void)
{
#ifdef DEBUG
  A4GL_debug ("FIXME: DEFER QUIT NOT IMPLEMENTED - Setting quit mode");
#endif
}

int abort_pressed=0;

/**
 *
 * @todo Describe function
 */
void
A4GL_set_abort (int a)
{
#ifdef DEBUG
  A4GL_debug ("set_abort called with %d", a);
#endif
  abort_pressed = a;
}


/*Param (char *str)    : String to A4GL_strip                         */
/*Description          : Strips trailing \n from a string        */
/**
 *
 * @todo Describe function
 */
void
A4GL_stripnl (char *str)
{
  int a;
  int l;
  l = strlen (str);
  for (a = 0; a < l; a++)
    {
      if (str[a] == '\n' || str[a] == '\r')
	{
	  str[a] = 0;
	  break;
	}
    }
}

/**
 *
 * @todo Describe function
 */
int
A4GL_fgl_error (int a, char *s, int err, int stat)
{
  A4GL_gotolinemode ();
#ifdef DEBUG
  A4GL_debug ("\n\n\nError at line %d in file %s\n", a, s);
  A4GL_debug ("Error number %d - Error level %d\n\n", err, stat);
#endif
  PRINTF ("\n\n\nError at line %d in file %s\n", a, s);
  PRINTF ("Error number %d - Error level %d\n\n", err, stat);
  A4GL_fgl_die (0);
  return 0;
}




/**
 *
 * @todo Describe function
 */
static int
initsig_child ()
{
#ifndef DOING_CM
  struct sigaction ServerSig;
#endif

  if (A4GL_isyes (acl_getenv ("NEED_SIGCHLD")))
    {

#if (HAS_SIGACTION_SA_HANDLER)
#ifdef DOING_CM
#else
      A4GL_debug ("Adding SIGCLD handler to stop defunct processes with informix..");
      memset (&ServerSig, 0, sizeof (struct sigaction));
      ServerSig.sa_handler = SIG_IGN;
      ServerSig.sa_flags = SA_NOCLDWAIT;

      if (sigaction (SIGCLD, &ServerSig, NULL))
	{
	  A4GL_exitwith ("Unable to attach SIGCLD handler");
	  return 0;
	}

#endif
#else
#ifdef DEBUG
      A4GL_debug ("SA_NOCLDWAIT on Windows? FIXME!");
#endif

#endif
    }

  if (A4GL_isyes (acl_getenv ("NEED_SIGPIPE")) || 1)
    {

#if (defined(WIN32) || defined(__CYGWIN__) || defined (__MINGW32__))
      /*
         fglwrap.c:1144: `SA_NOCLDWAIT' undeclared (first use in this function)
         fglwrap.c:1146: `SIGCLD' undeclared (first use in this function)
       */
#ifdef DEBUG
      A4GL_debug ("SA_NOCLDWAIT on Windows? FIXME!");
#endif
#else
#ifdef DEBUG
      A4GL_debug ("Adding SIGPIPE handler to stop defunct processes with informix..");
#endif
#ifndef DOING_CM
      memset (&ServerSig, 0, sizeof (struct sigaction));
      ServerSig.sa_handler = SIG_IGN;
      ServerSig.sa_flags = SA_NOCLDWAIT;

      if (sigaction (SIGPIPE, &ServerSig, NULL))
	{
	  A4GL_exitwith ("Unable to attach SIGPIPE handler");
	  return 0;
	}
#endif
#endif
    }



  return 1;
}




char *
A4GL_get_running_program (void)
{
  return running_program;	// Argv[0]
}

/**
 * Check and show the aubit compiler ID
 *
 * @param program A string identifiing the program name
 * @param arg1 The first argument of the program argv[1]
 */
void
A4GL_check_and_show_id (char *program, char *arg1)
{
  char mod[32];
  char id[132];
  int a;

  if (strcmp (arg1, "-v") == 0)
    {
      PRINTF ("(c) 1997-2023 Aubit project\n%s\n\n", program);
      PRINTF ("Version       %s\nBuild Level   %d\n", A4GL_internal_version (), A4GL_internal_build ());
      A4GL_fgl_die (0);
    }

  if (strcmp (arg1, "-vfull") == 0)
    {
      PRINTF ("(c) 1997-2023 Aubit project\n%s\n\n", program);
      PRINTF ("Version       %s\nBuild Level   %d\n", A4GL_internal_version (), A4GL_internal_build ());
      for (a = 0;; a++)
	{
	  A4GL_set_version (a, mod, id);
	  if (strlen (mod) == 0)
	    {
	      break;
	    }
	  PRINTF ("%s:\n  %s\n", mod, id);
	}
      A4GL_fgl_die (0);
    }

  if (strcmp (arg1, "") == 0)
    {
      PRINTF ("%s (c) 1997-2023 Aubit project - ", program);
      PRINTF ("Version %s.%d\n", A4GL_internal_version (), A4GL_internal_build ());

    }

}


int
aclfgl_aclfgl_expand_env_vars_in_cmdline (int n)
{
  char *s;
  char *s2;
  if (n != 1)
    {
      return 0;
    }
  s = A4GL_char_pop ();

  s2 = expand_env_vars_in_cmdline (s, 0);
  free (s);
  A4GL_trim (s2);
  A4GL_push_char (s2);
  return 1;
}




char *
expand_env_vars_in_cmdline (char *s, int showerrs)
{
  static char buff[100000];
  char varname[200];
  int a;
  int start_var;
  int len;
  int b = 0;
  int l;
  l = strlen (s);
  for (a = 0; a < l; a++)
    {
      if (s[a] != '$')
	{
	  buff[b++] = s[a];
	  buff[b] = 0;
	  continue;
	}


      //Eg
      //   $VAR 
      // 0123456
      // a=2

      start_var = a + 1;

      // start_var=3
      while (1)
	{
	  a++;
	
	  if (s[a] >= 'A' && s[a] <= 'Z')
	    continue;
	  if (s[a] >= 'a' && s[a] <= 'z')
	    continue;
	  if (s[a] >= '0' && s[a] <= '9')
	    continue;
	  if (s[a] == '_')
	    continue;
	  break;
	}
      // a=6
      //
      // len=6-3 = 3
      len = a - start_var;
      a--;
      // a=5
      strncpy (varname, &s[start_var], len);
      varname[len] = 0;
      buff[b] = 0;
      if (acl_getenv_not_set_as_0 (varname))
	{
	  char *ptr;
	  ptr = acl_getenv (varname);

	  if (A4GL_isyes (acl_getenv ("WARNCYGDRIVE")) || strcpy (acl_getenv ("TARGET_OS"), "mingw") == 0)
	    {
	      if (strstr (ptr, "cygdrive"))
		{
		  PRINTF ("ERROR: variable %s contains non-native windows path mangling\n", varname);
		}
	    }

	  strcat (buff, ptr);
	   A4GL_assertion(strlen(buff)>sizeof(buff),"Buffer overrun detected");
	}
      else
	{
	  strcat (buff, "$");
	  strcat (buff, varname);
	   A4GL_assertion(strlen(buff)>sizeof(buff),"Buffer overrun detected");

	  if (showerrs)
	    {
	      PRINTF ("ERROR: environment variable %s\n", varname);
	      PRINTF ("ERROR: specified in 4glpc configuration file is undefined\n");
	      PRINTF ("ERROR: in current environment.\n");
	    }

	}
      b = strlen (buff);
    }
	   A4GL_assertion(strlen(buff)>sizeof(buff),"Buffer overrun detected");
  return buff;
}


int
A4GL_check_version (char *module, char *version, int build)
{
  int ok = 1;
  if (A4GL_isyes (acl_getenv ("IGNORE_VERSION_CHECK")))
    {
      return 1;
    }
  if (strcmp (version, A4GL_internal_version ()) != 0)
    ok = 0;
  if (build != A4GL_internal_build ())
    {
      ok = 0;
    }
  if (!ok)
    {
      char buff[512];
      SPRINTF5 (buff, "Module/Library versions do not match\nLibrary : %s.%d\nModule (%s):%s.%d\n", A4GL_internal_version (),
		A4GL_internal_build (), module, version, build);
      A4GL_fgl_die_with_msg (44, buff);
      return 0;
    }
  return 1;
}




// PLEASE MAKE SURE THIS IS THE LAST FUNCTION :
#ifdef A4GL_debug
#undef A4GL_debug
void A4GL_debug (char *s);
void
A4GL_debug (char *s)
{
  A4GL_debug_full ("ERROR  - A4GL_debug called in full with %s", s);
}
#endif


int
A4GL_aubit_strcasestr (char *h, char *n)
{
  char *s1;
  char *s2;
  int rval;
  int l1;
  int l2;
  int a;

  s1 = strdup (h);
  s2 = strdup (n);
  l1 = strlen (s1);
  l2 = strlen (s2);
  for (a = 0; a < l1; a++)
    {
      s1[a] = toupper (h[a]);
    }
  for (a = 0; a < l2; a++)
    {
      s2[a] = toupper (n[a]);
    }
  if (strstr (s1, s2))
    rval = 1;
  else
    rval = 0;

  free (s1);
  free (s2);
  return rval;
}



// Check the checksums for dependant tables to see if they've changed...
//
void
A4GL_check_dependant_tables (char *module_name, const char *CompileTimeSQLType, const struct sDependantTable *dependantTables)
{
  int failed = 0;
  int a;
  if (A4GL_isyes (acl_getenv ("CHECKTABLEVERSIONS")))
    {
      if (strcmp (acl_getenv ("A4GL_SQLTYPE"), CompileTimeSQLType) != 0)
	{
	  // Can't compare - different sql types..
	  return;
	}
      for (a = 0; dependantTables[a].tabname; a++)
	{

	  if (strcmp (dependantTables[a].checksuminfo, A4GLSQL_get_table_checksum (dependantTables[a].tabname)) != 0)
	    {
	      if (!failed)
		{
		  A4GL_gotolinemode ();
		}
	      failed++;
	      fprintf (stderr, "Table %s appears to have changed since compilation\n", dependantTables[a].tabname);
	    }
	}
      if (failed)
	exit (3);
    }

}




int aclfgl_acl_copy(int n) {
int d1;
int s1;
struct s_pass_reference *snew;
struct s_pass_reference *sorig;

A4GL_get_top_of_stack (1, &d1, &s1, (void **) &sorig);
A4GL_get_top_of_stack (2, &d1, &s1, (void **) &snew);

if (sorig->nbytes!=snew->nbytes) {
	A4GL_exitwith("Cannot copy to a record/array of a different size");
	A4GL_push_int(1);
	A4GL_drop_param();
	A4GL_drop_param();
	return 1;
}
//printf("Copying %d bytes",sorig->nbytes);
memcpy(sorig->bytes,snew->bytes,sorig->nbytes);
	A4GL_drop_param();
	A4GL_drop_param();

return 0;
}
/* ================================= EOF ============================= */
