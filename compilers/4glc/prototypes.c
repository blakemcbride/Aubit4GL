#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "commands.h"
#include "a4gl_4glc_int.h"
#include "lint.h"
#include "linearise.h"
#include "expr_munging.h"
static char fglservername[2000]="fglserver";
static char default_url[2000]="http://localhost:9090/";
char *funcprefix="aclfgl_";

#define INTASLONG 0

#define MODE_TRY 0
#define MODE_BUY 1

#define MINIMIZE 1
//static int indent = 0;
char currfunc[2000];
char currmod[2000];
extern int yylineno;
//char *lint_module = 0;
//static void load_boltons (char *fname);
//static int add_calltree_calls (char *s, commands * func_commands, int mode);
//static int find_function (char *s);
int find_function_single_rtype_proto (char *funcname);
//int is_bolton_function (char *funcname);
char *decode_rb (enum report_blocks a);
static void run_calltree (char *s);
static void generate_blacklist (void);
void dump_soap (void);

#define MODE_NORMAL 0
#define MODE_SOAP 1
#define MODE_PERL 2
#define MODE_PYTHON 3
int mode = 0;


//int ignLibFunc=1;

//int inc4GL = 1;                       /* Include 4gl in the output */
//int incProg = 1;

extern module_definition this_module;
//int expr_datatype (struct expr_str *p);


#define PROTO_FUNCTION 		1
#define PROTO_REPORT 		2
#define PROTO_PDF_REPORT 	3


struct rettypes
{
  int nreturns;
  int *returns;
  char **retexprs;
  int lineno;
};

struct function
{
  char *module;
  int module_no;
  int line;
  char *function;
  int nparameters;
  int *parameters;
  char **paramnames;
  s_commands return_commands;
  struct rettypes **return_datatypes;
  int nreturn_datatypes;
  int processed_returns;
  s_call_list *call_list;
  int called;
  int isInLibraryModule;
  int isStatic;
  char *comment;
};



struct function *functions = 0;
int functions_cnt = 0;

FILE *output = 0;
FILE *output_unl = 0;
FILE *output_soap = 0;
FILE *output_js = 0;



//int nboltons = 0;

//expr_str_list *expr_cache = 0;

//int simpleGraph = 1;
//int printAllFuncs = 0;


#define NODE_FUNC_DEFINED "**DEFINED**"


/*
expr_str *
get_cached_expr_datatype (int n)
{
  A4GL_assertion (expr_cache == 0, "No expression cache");
  if (n > expr_cache->list.list_len || n < 0)
    {
      A4GL_assertion (1, "Expression cache subscript out of range");
    }
  return expr_cache->list.list_val[n];
}
*/










static char *get_rval_name(int b, char *valname) {

	static char buff[2000];
	if (strchr(valname,'.') && !strchr(valname,'[') ) {
			strcpy(buff,strrchr(valname,'.')+1);
			return buff;
			
	}
	sprintf(buff,"rval_%d",b);
	return buff;
}

static char *
local_xml_escape (char *s)
{
  static char *buff = 0;
  static int last_len = 0;
  int c;
  int a;
  int l;
  int b;
  c = 0;
  if (strchr (s, '&'))
    c++;
  if (strchr (s, '<'))
    c++;
  if (strchr (s, '>'))
    c++;
  if (strchr (s, '\''))
    c++;

  if (c == 0)
    {
      return s;
    }

  l = strlen (s);
  if (l > last_len)
    {
      buff = realloc (buff, l * 5 + 1);
      last_len = l;
    }

  b = 0;
  for (a = 0; a < l; a++)
    {
      if (s[a] == '\'')
	{
	  buff[b++] = '&';
	  buff[b++] = 'a';
	  buff[b++] = 'p';
	  buff[b++] = 'o';
	  buff[b++] = 's';
	  buff[b++] = ';';
	  continue;
	}
      if (s[a] == '>')
	{
	  buff[b++] = '&';
	  buff[b++] = 'g';
	  buff[b++] = 't';
	  buff[b++] = ';';
	  continue;
	}
      if (s[a] == '<')
	{
	  buff[b++] = '&';
	  buff[b++] = 'l';
	  buff[b++] = 't';
	  buff[b++] = ';';
	  continue;
	}
      if (s[a] == '&')
	{
	  buff[b++] = '&';
	  buff[b++] = 'a';
	  buff[b++] = 'm';
	  buff[b++] = 'p';
	  buff[b++] = ';';
	  continue;
	}
      buff[b++] = s[a];
    }

  buff[b] = 0;
//printf("ESCAPE (%s)=%s\n",s,buff);
  return buff;
}


















static int
system_function_dtype (char *funcname)
{

// Dont return anything
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_add_keymap") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_closeiem") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_dump_screen") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_load_datatype") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_run_gui") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_set_page") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_show_help") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_dump_screen") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_fetchiem") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_get_curr_height") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_get_curr_width") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_get_user") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_libhelp_showhelp") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_openiem") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_random") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_read_pipe") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_set_color") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_setenv") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_scr_size") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_getkey_wait") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_keysetlabel") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddeconnect") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddeexecute") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddefinish") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddefinishall") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddegeterror") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddepeek") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "ddepoke") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "err_print") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "err_quit") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "errorlog") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_dialog_setbuffer") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_dialog_setcurrline") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_dialog_setkeylabel") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_prtscr") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_set_arrline") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_set_scrline") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_setkeylabel") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_strtosend") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_winmessage") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_drawbox") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "set_count") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "showhelp") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "startlog") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_send_to_ui") == 0)
    return -1;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_settitle") == 0)
    return -1;

  if (A4GL_aubit_strcasecmp (funcname, "fgl_winquestion") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_add_to_toolbar") == 0)
    return -1;

// INTs
  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_sendfile_to_ui") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "length") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "weekday") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "year") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "arr_count") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "arr_curr") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "day") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "length") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "month") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_winmessage") == 0)
    return DTYPE_INT;

  if (A4GL_aubit_strcasecmp (funcname, "winexec") == 0)
    return DTYPE_SMINT;


  if (A4GL_aubit_strcasecmp (funcname, "mdy") == 0)
    return DTYPE_DATE;

  if (A4GL_aubit_strcasecmp (funcname, "a4gl_get_info") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_get_page") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "a4gl_get_ui_mode") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "arg_val") == 0)
    return DTYPE_CHAR;



  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_byte_as_str") == 0)
    return DTYPE_CHAR;



  if (A4GL_aubit_strcasecmp (funcname, "ascii") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "date") == 0)
    return DTYPE_DATE;
  if (A4GL_aubit_strcasecmp (funcname, "dbms_dialect") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "downshift") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "err_get") == 0)
    return DTYPE_CHAR;

  if (A4GL_aubit_strcasecmp (funcname, "aclfgl_expand_env_vars_in_cmdline") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_buffertouched") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_compare") == 0)
    return DTYPE_INT;

  if (A4GL_aubit_strcasecmp (funcname, "fgl_dialog_getbuffer") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_dialog_getfieldname") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_getenv") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_getkey") == 0)
    return DTYPE_CHAR;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_keyval") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_lastkey") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "fgl_round") == 0)
    return DTYPE_INT;


  if (A4GL_aubit_strcasecmp (funcname, "ord") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "num_args") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "scr_line") == 0)
    return DTYPE_INT;
  if (A4GL_aubit_strcasecmp (funcname, "upshift") == 0)
    return DTYPE_CHAR;



  if (A4GL_aubit_strcasecmp (funcname, "abs") == 0)
    return DTYPE_FLOAT;
  if (A4GL_aubit_strcasecmp (funcname, "sqrt") == 0)
    return DTYPE_FLOAT;

  return -2;
}




static int
system_function (char *funcname)
{
  if (system_function_dtype (funcname) != -2)
    {
      return 1;
    }

  return 0;
}


char *reports[1000];
int nreports = 0;



static void
add_report_called (char *s)
{
// Just add these to a list - we'll "call" them
// after we've loaded all of the reports/functions
// The 'call_list' doesn't normally contain the reports - so we'll 
// need to do these manually..
  int a;
  for (a = 0; a < nreports; a++)
    {
      if (strcmp (reports[a], s) == 0)
	return;			/* already in the list */
    }
  nreports++;
  reports[nreports - 1] = strdup (s);
}


/* 
 * Run the reports which have been added to make
 * sure they are marked as called
 */
static void
call_report_called (void)
{
  int a;
  for (a = 0; a < nreports; a++)
    {
      run_calltree (reports[a]);
    }
}


static void
add_function (int module_no, char *module, int line, char *fname, char forr, void *ptr, int isInLibrary, s_commands * commands,
	      expr_str_list * params, s_call_list * call_list, int isInLibraryModule, int isStatic, char *comment)
{
  struct s_commands *all_cmds;
  int a;
  functions_cnt++;
  functions = realloc (functions, sizeof (struct function) * functions_cnt);
  functions[functions_cnt - 1].module = module;
  functions[functions_cnt - 1].module_no = module_no;
  functions[functions_cnt - 1].line = line;
  functions[functions_cnt - 1].function = fname;

  functions[functions_cnt - 1].nparameters = 0;
  functions[functions_cnt - 1].parameters = NULL;
  functions[functions_cnt - 1].paramnames = NULL;
  functions[functions_cnt - 1].return_datatypes = NULL;
  functions[functions_cnt - 1].nreturn_datatypes = 0;
  functions[functions_cnt - 1].processed_returns = 0;
  functions[functions_cnt - 1].call_list = call_list;
  functions[functions_cnt - 1].called = 0;
  functions[functions_cnt - 1].isStatic = isStatic;
  functions[functions_cnt - 1].isInLibraryModule = isInLibraryModule;
  functions[functions_cnt - 1].comment=comment;

  if (params)
    {
      int z;
      functions[functions_cnt - 1].nparameters = params->list.list_len;

      functions[functions_cnt - 1].parameters = malloc (sizeof (int) * functions[functions_cnt - 1].nparameters);
      functions[functions_cnt - 1].paramnames = malloc (sizeof (char *) * functions[functions_cnt - 1].nparameters);
      for (z = 0; z < functions[functions_cnt - 1].nparameters; z++)
	{

	  functions[functions_cnt - 1].parameters[z] = expr_datatype (module, line, params->list.list_val[z]);
	  if (functions[functions_cnt - 1].parameters[z] == DTYPE_SERIAL)
	    {
	      functions[functions_cnt - 1].parameters[z] = DTYPE_INT;
	    }
	  functions[functions_cnt - 1].paramnames[z] = strdup (expr_as_string_when_possible (params->list.list_val[z]));

	  //params.list.list_val;
	}
    }

  //functions[functions_cnt - 1].f_or_r = forr;

  all_cmds = linearise_commands (0, 0);
  functions[functions_cnt - 1].return_commands.cmds.cmds_len = 0;
  functions[functions_cnt - 1].return_commands.cmds.cmds_val = 0;

  printf ("Adding %s in %s.%d\n", fname, module, line);
  if (commands != NULL)
    {
      linearise_commands (all_cmds, commands);



      for (a = 0; a < (int)(all_cmds->cmds.cmds_len); a++)
	{


	  if (all_cmds->cmds.cmds_val[a]->cmd_data.type == E_CMD_START_CMD)
	    {
	      add_report_called (all_cmds->cmds.cmds_val[a]->cmd_data.command_data_u.start_cmd.repname);
	      continue;
	    }

	  if (all_cmds->cmds.cmds_val[a]->cmd_data.type == E_CMD_FINISH_CMD)
	    {
	      add_report_called (all_cmds->cmds.cmds_val[a]->cmd_data.command_data_u.finish_cmd.repname);
	      continue;
	    }

	  if (all_cmds->cmds.cmds_val[a]->cmd_data.type == E_CMD_OUTPUT_CMD)
	    {
	      add_report_called (all_cmds->cmds.cmds_val[a]->cmd_data.command_data_u.output_cmd.repname);
	      continue;
	    }


#ifdef GENERATE_CALLS_UNL
/* This is used to generate some more prototypes  */
	  if (mode == MODE_NORMAL)
	    {
	      if (all_cmds->cmds.cmds_val[a]->cmd_data.type == E_CMD_CALL_CMD)
		{
		  FILE *p;
		  p = fopen ("calls.unl", "a");
		  if (p)
		    {
		      int b;
		      struct struct_call_cmd *c;
		      c = &all_cmds->cmds.cmds_val[a]->cmd_data.command_data_u.call_cmd;
		      if (c->fcall->expr_type == ET_EXPR_FCALL)
			{
			  struct s_expr_function_call *fcall;
			  fcall = c->fcall->expr_str_u.expr_function_call;
			  fprintf (p, "%s|", fcall->fname);
			  if (fcall->parameters)
			    {
			      for (b = 0; b < fcall->parameters->list.list_len; b++)
				{
				  int d;
				  d =
				    expr_datatype (all_cmds->cmds.cmds_val[a]->module, all_cmds->cmds.cmds_val[a]->lineno,
						   fcall->parameters->list.list_val[b]);
				  if (b)
				    fprintf (p, ",");
				  fprintf (p, "%d", d & DTYPE_MASK);
				}
			    }
			  fprintf (p, "|");
			  if (c->returning)
			    {
			      for (b = 0; b < c->returning->list.list_len; b++)
				{
				  int d;
				  d =
				    expr_datatype (all_cmds->cmds.cmds_val[a]->module, all_cmds->cmds.cmds_val[a]->lineno,
						   c->returning->list.list_val[b]);
				  if (b)
				    fprintf (p, ",");
				  fprintf (p, "%d", d & DTYPE_MASK);
				}
			    }
			  fprintf (p, "|\n");
			}
		    }
		  fclose (p);
		}
	    }
#endif

	  if (all_cmds->cmds.cmds_val[a]->cmd_data.type == E_CMD_RETURN_CMD)
	    {

	      printf ("   Adding Return @ line : %s.%d\n", module, all_cmds->cmds.cmds_val[a]->lineno);

	      functions[functions_cnt - 1].return_commands.cmds.cmds_len =
		functions[functions_cnt - 1].return_commands.cmds.cmds_len + 1;
	      functions[functions_cnt - 1].return_commands.cmds.cmds_val =
		realloc (functions[functions_cnt - 1].return_commands.cmds.cmds_val,
			 sizeof (functions[functions_cnt - 1].return_commands.cmds.cmds_val[0]) * functions[functions_cnt -
													    1].return_commands.cmds.
			 cmds_len);
	      functions[functions_cnt -
			1].return_commands.cmds.cmds_val[functions[functions_cnt - 1].return_commands.cmds.cmds_len - 1] =
		all_cmds->cmds.cmds_val[a];
	    }
	}
    }

}

int callstack_cnt = 0;
char **callstack = 0;


#ifdef OLD
static int
find_function (char *s)
{
  int a;
  for (a = 0; a < functions_cnt; a++)
    {
      if (strcmp (s, functions[a].function) == 0)
	return a;
    }
  return -1;
}


static void
print_indent (void)
{
  int a;
  for (a = 0; a < indent; a++)
    {
      fprintf (output, "   ");
    }
}
#endif



#ifdef OLD
static char *
get_str_list (str_list * list)
{
  static char buff[2000];
  int a;
  strcpy (buff, "");
  for (a = 0; a < list->str_list_entry.str_list_entry_len; a++)
    {
      if (a)
	strcat (buff, ",");
      strcat (buff, list->str_list_entry.str_list_entry_val[a]);
    }
  return buff;
}

static char *
get_field_list (fh_field_list * list)
{
  static char buff[2000];
  int a;
  strcpy (buff, "");
  for (a = 0; a < list->field_list_entries.field_list_entries_len; a++)
    {
      if (a)
	strcat (buff, ",");
      strcat (buff, expr_as_string_when_possible (list->field_list_entries.field_list_entries_val[a].field));
    }
  return buff;
}

static char *
get_var_lit (expr_str * x)
{
  static char buff[256];
  if (x == 0)
    return "";
  switch (x->expr_type)
    {

    case ET_E_V_OR_LIT_NOVALUE:
      return "";
      //case ET_E_V_OR_LIT_VAR: return x->expr_str_u.var->varname;
    case ET_E_V_OR_LIT_INT:
      sprintf (buff, "%d", x->expr_str_u.i);
      return buff;
    case ET_E_V_OR_LIT_STRING:
      return x->expr_str_u.s;
    case ET_E_V_OR_LIT_VAR_AS_STRING:
      return x->expr_str_u.sv;
    case ET_E_V_OR_LIT_IDENT:
      return x->expr_str_u.si;
// case ET_E_V_OR_LIT_NULL: return "";
    default:
      return expr_as_string_when_possible (x);
      A4GL_assertion (1, "Unexpected expression type");

    }
  sprintf (buff, "Bad VAR=%d", x->expr_type);
  return buff;
  return "Blah1";
}

#endif



static int isInt(int dtype) {
switch (dtype) {
	case DTYPE_INT:
	case DTYPE_SERIAL:
		return 1;
}
return 0;
}

static void
add_rettypes (int funcno, struct rettypes *rl)
{
#ifdef MINIMIZE
  int a;
  int found = 1;

  for (a = 0; a < functions[funcno].nreturn_datatypes; a++)
    {
      int b;
      found = 1;
      if (rl->nreturns != functions[funcno].return_datatypes[a]->nreturns)
	{
	  found = 0;
	  continue;
	}
      for (b = 0; b < rl->nreturns; b++)
	{
	  if (functions[funcno].return_datatypes[a]->returns[b]==DTYPE_SMINT &&  isInt(rl->returns[b])) {
		functions[funcno].return_datatypes[a]->returns[b]=DTYPE_INT;
	  }

	  if (functions[funcno].return_datatypes[a]->returns[b] != rl->returns[b])
	    {
	      found = 0;
	      break;
	    }
	}
      if (found)
	{
	  return;		// Its a duplicate of something thats already there...
	}
    }
#endif

  // if we get to here - it must be new :-)
  //
  functions[funcno].nreturn_datatypes++;
  functions[funcno].return_datatypes =
    realloc (functions[funcno].return_datatypes,
	     sizeof (functions[funcno].return_datatypes[0]) * functions[funcno].nreturn_datatypes);
  functions[funcno].return_datatypes[functions[funcno].nreturn_datatypes - 1] = rl;

}

static struct rettypes *
prototype_returns (int a, command * c)
{
  struct rettypes *rl;
  int d;
  expr_str_list *retvals;
  retvals = c->cmd_data.command_data_u.return_cmd.retvals;
  rl = malloc (sizeof (struct rettypes));
  if (retvals == 0)
    {
      rl->nreturns = 0;
      rl->returns = 0;
      rl->lineno = 0;
      rl->retexprs = 0;
      return rl;
    }
  rl->nreturns = retvals->list.list_len;
  rl->returns = malloc (sizeof (int) * rl->nreturns);
  rl->retexprs = malloc (sizeof (char *) * rl->nreturns);
  rl->lineno = c->lineno;

  for (d = 0; d < (int)(retvals->list.list_len); d++)
    {
      rl->returns[d] = expr_datatype (functions[a].module, functions[a].line, retvals->list.list_val[d]);
      if ((rl->returns[d] & DTYPE_MASK) == DTYPE_SERIAL)
	{
	  rl->returns[d] = DTYPE_INT;
	}
      rl->retexprs[d] = expr_as_string_when_possible (retvals->list.list_val[d]);

      //if (d) printf(",");
      //printf("%d", rl->returns[d]);

    }
  //printf("\n");
  return rl;
}



static void
process_return_types_for_function (int a)
{
  int b;
  //printf("Process %d - %d\n",a,functions[a].processed_returns);
  if (functions[a].processed_returns)
    {
      return;
    }
  functions[a].processed_returns = 1;
  //printf("%s\n",functions[a].function);

  for (b = 0; b < (int)(functions[a].return_commands.cmds.cmds_len); b++)
    {
      struct command *c;
      c = functions[a].return_commands.cmds.cmds_val[b];

      switch (c->cmd_data.type)
	{

	case E_CMD_RETURN_CMD:
	  {
	    struct rettypes *rl;
	    rl = prototype_returns (a, c);
	    add_rettypes (a, rl);
	  }
	  break;

	default:
	  fprintf (stderr, "Unexpected command type - this is just supposed to be RETURN commands...\n");
	  exit (1);
	}
    }
  functions[a].processed_returns = 2;

}

static void dump_python (char *nmOut)
{

  if (acl_getenv_not_set_as_0("PYNAME")) {
  	strcpy(nmOut,acl_getenv_not_set_as_0("PYNAME"));
  }

  char buff[200];
  sprintf(buff,"%s.py", nmOut);
  output = fopen (buff, "w");

  if (output == 0)
    {
      printf ("Unable to open output file (fglProgram.pl)\n");
      exit (2);
    }

  fprintf (output, "import ctypes;\n");
  fprintf (output, "class %s:\n",nmOut);
  fprintf (output, "   def __init__(self, libname=\"%s.so\"):\n",nmOut);
  fprintf (output,"      self.c_lib=ctypes.CDLL(libname);\n");
  fprintf (output,"      self.c_lib.A4GL_char_pop.restype=ctypes.c_char_p;\n");
  fprintf (output,"      self.c_lib.A4GL_push_char.argtypes=[ctypes.c_char_p];\n");

  fprintf (output,"      self.c_lib.A4GL_pop_double.restype=ctypes.c_double;\n");
  fprintf (output,"      self.c_lib.A4GL_push_double.argtypes=[ctypes.c_double];\n");

  fprintf (output, "\n");
  int a;
  int b;
  for (a = 0; a < functions_cnt; a++)
    {
      fprintf (output, "\n\n   def %s(self", functions[a].function);

      if (functions[a].nparameters)
	{
	  int b;
	  for (b = 0; b < functions[a].nparameters; b++)
	    {
		fprintf(output,",%s", functions[a].paramnames[b]);
	    }
	}
      fprintf(output,"):\n");

	  for (b = 0; b < functions[a].nparameters; b++)
	    {
	      switch (functions[a].parameters[b] & DTYPE_MASK)
		{
		case DTYPE_SMINT:
		case DTYPE_INT:
		  fprintf (output, "      self.c_lib.A4GL_push_long(%s);\n", functions[a].paramnames[b]);
		  break;

		case DTYPE_FLOAT:
		case DTYPE_SMFLOAT:
		case DTYPE_DECIMAL:
		  fprintf (output, "      self.c_lib.A4GL_push_double(ctypes.c_double(%s));\n", functions[a].paramnames[b]);
		  break;

		default:
		  fprintf (output, "      self.c_lib.A4GL_push_char(%s.encode('ascii'));\n", functions[a].paramnames[b]);
		  break;
	    }
	}


      fprintf (output, "      nrvals=self.c_lib.aclfgl_%s(%d);\n", functions[a].function, functions[a].nparameters);
      if(functions[a].return_datatypes) { 
      fprintf (output, "      if nrvals!=%d:\n", functions[a].return_datatypes[0]->nreturns);
      } else {
      fprintf (output, "      if nrvals!=0:\n");
      }
      fprintf (output, "         self.c_lib.A4GL_pop_args(nrvals);\n");
      fprintf (output, "         return;\n");
      fprintf (output, " \n");

      if (functions[a].nreturn_datatypes)
	{
      	  fprintf (output, "      rval=[];\n");
	
	  for (b = functions[a].return_datatypes[0]->nreturns-1; b>=0; b--)
	    {			//  functions[a].return_datatypes[b]->nreturns
	      switch (functions[a].return_datatypes[0]->returns[b] & DTYPE_MASK)
		{

		case DTYPE_SMINT:
		case DTYPE_INT:
		  fprintf (output, "      rval.insert(0,self.c_lib.A4GL_pop_long());\n");
		  break;

		case DTYPE_FLOAT:
		case DTYPE_SMFLOAT:
		case DTYPE_DECIMAL:
		  fprintf (output, "      rval.insert(0,self.c_lib.A4GL_pop_double());\n");
		  break;

		default:
		  fprintf (output, "      rval.insert(0,self.c_lib.A4GL_char_pop());\n");
		  break;
		}
	    }

		  fprintf (output, "      return ");
	  for (b = 0; b<functions[a].return_datatypes[0]->nreturns;b++) {
		if (b) fprintf(output,", ");
		  fprintf (output, "rval[%d]",b);
          }
          fprintf(output,";\n");
	
	
    } else {
	  fprintf (output, " # functions[a].nreturn_datatypes not set\n");
	}
  //fprintf (output, "  <RETURNS NUMRETS=\"%d\">\n", functions[a].nreturn_datatypes);
}
  fclose (output);
}

static void dump_perl (char *nmOut)
{

  if (acl_getenv_not_set_as_0("PMNAME")) {
  	strcpy(nmOut,acl_getenv_not_set_as_0("PMNAME"));
  }

  char buff[200];
  sprintf(buff,"%s.pm", nmOut);
  output = fopen (buff, "w");

  if (output == 0)
    {
      printf ("Unable to open output file (fglProgram.pl)\n");
      exit (2);
    }

  fprintf (output, "package %s;\n",nmOut);
  fprintf(output,"use FFI::Platypus;\nuse FFI::CheckLib;\n");

  fprintf (output, "use strict;\n");
  fprintf (output, "use warnings;\n");
  fprintf (output, "sub new{\n");
  fprintf (output, "  #the package name 'fglProgram' is in the default array @_\n");
  fprintf (output, "  #shift will take package name 'student' and assign it to variable 'class'\n");
  fprintf (output, "  my $class = shift;\n");
  fprintf (output, "  \n");
  fprintf (output, "  #object\n");

  fprintf (output, "  my $self = {\n");
  fprintf (output, "    dll => shift,\n");
  fprintf (output, "    ffi => FFI::Platypus->new( api => 1 )\n");
  fprintf (output, "  };\n");
  fprintf (output, "  #blessing self to be object in class\n");
  fprintf (output, "  bless $self, $class;\n");
  fprintf (output, "   $self->{'ffi'}->lib(find_lib_or_die lib => $self->{'dll'});\n");
  fprintf (output, "  \n");
  fprintf (output, "  \n");
  fprintf (output, "  #returning object from constructor\n");
  fprintf (output, "  return $self;\n");
  fprintf (output, "}\n");
  int a;
  int b;
  for (a = 0; a < functions_cnt; a++)
    {


      fprintf (output, "\n\nsub %s {\n", functions[a].function);	// , functions[a].module, functions[a].line);
      fprintf (output, "my $self=shift;\n");	// , functions[a].module, functions[a].line);
      if (functions[a].nparameters)
	{
	  int b;
	  for (b = 0; b < functions[a].nparameters; b++)
	    {

	      //fprintf (output, " // #%d DATATYPE=\"%d\" LENGTH=\"%d\" NAME=\"%s\"\n", b, functions[a].parameters[b] & DTYPE_MASK, functions[a].parameters[b] >> 16, functions[a].paramnames[b]);
	      switch (functions[a].parameters[b] & DTYPE_MASK)
		{
		case DTYPE_SMINT:
		case DTYPE_INT:
		  fprintf (output, " $self->{'ffi'}->function( A4GL_push_long => ['long'] => 'void' )->call($_[%d]);\n", b);
		  break;

		case DTYPE_FLOAT:
		case DTYPE_SMFLOAT:
		  fprintf (output, " $self->{'ffi'}->function( A4GL_push_double => ['double'] => 'void' )->call($_[%d]);\n", b);
		  break;

		default:
		  fprintf (output, " $self->{'ffi'}->function( A4GL_push_char => ['string'] => 'void' )->call($_[%d]);\n", b);
		  break;
		}
	    }
	}

      fprintf (output, " my $nrvals=$self->{'ffi'}->function( aclfgl_%s  => ['int'] => 'int' )->call(%d);\n", functions[a].function,
	       functions[a].nparameters);
      if(functions[a].return_datatypes) { 
      fprintf (output, " if ($nrvals!=%d) {\n", functions[a].return_datatypes[0]->nreturns);
      } else {
      fprintf (output, " if ($nrvals!=0) {\n");
      }
      fprintf (output, "   $self->{'ffi'}->function( A4GL_pop_args => ['int'] => 'void' )->call($nrvals);\n");
      fprintf (output, "   return;\n");
      fprintf (output, " }\n");

      if (functions[a].nreturn_datatypes)
	{
	if (functions[a].return_datatypes[0]->nreturns>0) { 
      fprintf (output, " my @rval;\n");
      fprintf (output, " my $ptr;\n");
	}
	  for (b = functions[a].return_datatypes[0]->nreturns-1; b>=0; b--)
	    {			//  functions[a].return_datatypes[b]->nreturns
	      switch (functions[a].return_datatypes[0]->returns[b] & DTYPE_MASK)
		{

		case DTYPE_SMINT:
		case DTYPE_INT:
		  fprintf (output, " @rval[%d]=$self->{'ffi'}->function( A4GL_pop_long => ['void'] => 'long' )->call($_[%d]);\n", b,
			   b);
		  break;

		case DTYPE_FLOAT:
		case DTYPE_SMFLOAT:
		  fprintf (output, " @rval[%d]=$self->{'ffi'}->function( A4GL_pop_double => ['void'] => 'double' )->call($_[%d]);\n",
			   b, b);
		  break;

		default:
		  fprintf (output, " $ptr=$self->{'ffi'}->function( A4GL_char_pop => ['void'] => 'opaque' )->call($_[%d]);\n", b);
		  fprintf (output, " @rval[%d] = $self->{'ffi'}->cast( 'opaque' => 'string', $ptr );\n", b);
		  fprintf (output,
			   " $self->{'ffi'}->function( acl_free_full => ['opaque','string','long'] => 'void' )->call($ptr,\" \",0);\n");
		  break;
		}
	    }
	
      // If its a single value - return it..
      // otherwise - return an array..
      if (functions[a].return_datatypes[0]->nreturns == 1)
	{
	  fprintf (output, " return $rval[0];\n");
	}
      else
	{
      	if (functions[a].return_datatypes[0]->nreturns > 1) {
	  fprintf (output, " return @rval;\n");
		}
	}
    } else {
	  fprintf (output, " // functions[a].nreturn_datatypes not set\n");
	}
  //fprintf (output, "  <RETURNS NUMRETS=\"%d\">\n", functions[a].nreturn_datatypes);
  fprintf (output, "}\n");
}
fprintf(output,"1;\n");
  fclose (output);
}

static int
proto_program (module_definition * mods, int nmodules, char *nm)
{
  int a;
  int b;
  //char *fname;
  //int mid;

  for (a = 0; a < nmodules; a++)
    {

      //init_whenever ();

      printf ("Module : %s.4gl\n", mods[a].module_name);
      for (b = 0; b < (int)(mods[a].module_entries.module_entries_len); b++)
	{
	  switch (mods[a].module_entries.module_entries_val[b]->met_type)
	    {

	    case E_MET_MAIN_DEFINITION:
	      mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.parameters =
		expand_parameters (&mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.variables,
				   mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.parameters);

	      add_function (a, mods[a].module_name,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.lineno,
			    "MAIN", 'F', &mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition,
			    mods[a].moduleIsInLibrary,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.func_commands,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.parameters,
			    &mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.call_list,
			    mods[a].moduleIsInLibrary, 1, mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.comment);

	      break;

	    case E_MET_FUNCTION_DEFINITION:
	      mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.parameters =
		expand_parameters (&mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.variables,
				   mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.parameters);


	      add_function (a, mods[a].module_name,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.lineno,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.funcname,
			    'F', &mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition,
			    mods[a].moduleIsInLibrary,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.func_commands,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.parameters,
			    &mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.call_list,
			    mods[a].moduleIsInLibrary,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.function_type==E_FTYPE_STATIC, mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.comment);
	      break;

	    case E_MET_REPORT_DEFINITION:
	      mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.parameters =
		expand_parameters (&mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.variables,
				   mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.parameters);
	      add_function (a, mods[a].module_name,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.lineno,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.funcname,
			    'R', &mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition,
			    mods[a].moduleIsInLibrary, NULL,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.parameters,
			    &mods[a].module_entries.module_entries_val[b]->module_entry_u.report_definition.call_list,
			    mods[a].moduleIsInLibrary, 1, mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.comment);
	      break;

	    case E_MET_PDF_REPORT_DEFINITION:
	      mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.parameters =
		expand_parameters (&mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.variables,
				   mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.parameters);

	      add_function (a, mods[a].module_name,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.lineno,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.funcname,
			    'P', &mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition,
			    mods[a].moduleIsInLibrary, NULL,
			    mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.parameters,
			    &mods[a].module_entries.module_entries_val[b]->module_entry_u.pdf_report_definition.call_list,
			    mods[a].moduleIsInLibrary, 1, mods[a].module_entries.module_entries_val[b]->module_entry_u.function_definition.comment);

	      break;

	    case E_MET_CMD:
	      {
		struct command *c;
		c = mods[a].module_entries.module_entries_val[b]->module_entry_u.cmd;
		if (c->cmd_data.type == E_CMD_WHENEVER_CMD)
		  {
		  }
	      }
	      break;

	    default:
	      // Ignore...
	      break;
	    }
	}

    }




// Now scan for any WHENEVER ERRORs outside of functions - as these wont be in the call_list...
  for (a = 0; a < nmodules; a++)
    {

      for (b = 0; b < (int)(mods[a].module_entries.module_entries_len); b++)
	{
	  switch (mods[a].module_entries.module_entries_val[b]->met_type)
	    {
	    case E_MET_CMD:
	      {
		struct command *c;
		c = mods[a].module_entries.module_entries_val[b]->module_entry_u.cmd;
		if (c->cmd_data.type == E_CMD_WHENEVER_CMD)
		  {
		    if (c->cmd_data.command_data_u.whenever_cmd.whencode & WHEN_CALL)
		      {

		      }
		  }
	      }
	      break;

	    default:
	      // Ignore...
	      break;
	    }
	}
    }


  printf ("Total # functions %d\n", functions_cnt);

  // see whats actually used...
  run_calltree ("MAIN");

  // Now call all the reports that were called
  // these wont be in the normal 'function' called...

  call_report_called ();

  generate_blacklist ();

  // Now - we should have loaded all our function definitions
  // go and process the RETURN commands - which should resolve to 
  // real functions now - even if they are in different 4gl modules
  for (a = 0; a < functions_cnt; a++)
    {
      process_return_types_for_function (a);
    }

  if (mode == MODE_NORMAL)
    {
      output = fopen ("calltree.xml", "w");

      if (output == 0)
	{
	  printf ("Unable to open output file (calltree.xml)\n");
	  exit (2);
	}

      output_unl = fopen ("prototypes.unl", "w");



      fprintf (output, "<?xml version=\"1.0\" ?>\n");
      fprintf (output, "<PROGRAM>\n");
      for (a = 0; a < functions_cnt; a++)
	{
	  char buff_proto[20000];
	  //sprintf(buff_proto,"%s|%s|%d|", functions[a].module,functions[a].function,  functions[a].line);
	  sprintf (buff_proto, "%s|", functions[a].function);


	  fprintf (output, " <FUNCTION NAME=\"%s\" MODULE=\"%s\" LINE=\"%d\">\n", functions[a].function, functions[a].module,
		   functions[a].line);
	  fprintf (output, "  <PARAMETERS>\n");
	  if (functions[a].nparameters)
	    {
	      char tmp[200];
	      int b;
	      for (b = 0; b < functions[a].nparameters; b++)
		{
		  int printed = 0;


		  fprintf (output, "   <EXPR NO=\"%d\" DATATYPE=\"%d\" LENGTH=\"%d\" NAME=\"%s\"/>\n",
			   b, functions[a].parameters[b] & DTYPE_MASK, functions[a].parameters[b] >> 16,
			   functions[a].paramnames[b]);
		  if (b)
		    {
		      strcat (buff_proto, ",");
		    }
		  //sprintf(tmp,"%d",  functions[a].parameters[b]&DTYPE_MASK);
		  if ((functions[a].parameters[b] & DTYPE_MASK) == DTYPE_INTERVAL)
		    {
		      sprintf (tmp, "%d", functions[a].parameters[b]);
		      printed++;
		    }
		  if ((functions[a].parameters[b] & DTYPE_MASK) == DTYPE_SMINT)
		    {
		      if (A4GL_strstartswith (functions[a].paramnames[b], "lb_") && A4GL_isyes (acl_getenv ("USE_LB_AS_BOOL")))
			{
			  sprintf (tmp, "%d", 90);
			  printed++;
			}
		      if (A4GL_strstartswith (functions[a].paramnames[b], "mb_") && A4GL_isyes (acl_getenv ("USE_LB_AS_BOOL")))
			{
			  sprintf (tmp, "%d", 90);
			  printed++;
			}
		      if (A4GL_strstartswith (functions[a].paramnames[b], "gb_") && A4GL_isyes (acl_getenv ("USE_LB_AS_BOOL")))
			{
			  sprintf (tmp, "%d", 90);
			  printed++;
			}
		    }

		  if (!printed)
		    {
		      sprintf (tmp, "%d", functions[a].parameters[b] & DTYPE_MASK);
		    }

		  strcat (buff_proto, tmp);
		}
	    }
	  fprintf (output, "  </PARAMETERS>\n");
	  fprintf (output, "  <RETURNS NUMRETS=\"%d\">\n", functions[a].nreturn_datatypes);

	  if (functions[a].return_datatypes)
	    {
	      for (b = 0; b < functions[a].nreturn_datatypes; b++)
		{
		  int c;
		  fprintf (output_unl, "%s|", buff_proto);

		  fprintf (output, "   <RETURN LINENO=\"%d\">\n", functions[a].return_datatypes[b]->lineno);
		  for (c = 0; c < functions[a].return_datatypes[b]->nreturns; c++)
		    {
		      fprintf (output, "    <EXPR NO=\"%d\" DATATYPE=\"%d\" LENGTH=\"%d\">%s</EXPR>\n",
			       c,
			       functions[a].return_datatypes[b]->returns[c] & DTYPE_MASK,
			       functions[a].return_datatypes[b]->returns[c] >> 16,
			       local_xml_escape (functions[a].return_datatypes[b]->retexprs[c]));
		      if (c)
			{
			  fprintf (output_unl, ",");
			}
		      //fprintf(output_unl,"%d", functions[a].return_datatypes[b]->returns[c]&DTYPE_MASK);
		      if ((functions[a].return_datatypes[b]->returns[c] & DTYPE_MASK) != DTYPE_INTERVAL)
			{
			  fprintf (output_unl, "%d", functions[a].return_datatypes[b]->returns[c] & DTYPE_MASK);
			}
		      else
			{
			  fprintf (output_unl, "%d", functions[a].return_datatypes[b]->returns[c]);
			}
		    }
		  fprintf (output_unl, "|\n");
		  fprintf (output, "   </RETURN>\n");
		}
	    }
	  else
	    {
	      fprintf (output_unl, "%s| |\n", buff_proto);
	    }
	  fprintf (output, "  </RETURNS>\n");

	  fprintf (output, " </FUNCTION>\n");
	}
      fprintf (output, "</PROGRAM>\n");
      fclose (output);
      fclose (output_unl);
    }


  if (mode == MODE_SOAP)
    {
      dump_soap ();
    }


  if (mode == MODE_PERL)
    {
      dump_perl (nm);
    }

  if (mode == MODE_PYTHON)
    {
      dump_python (nm);
    }

  return 1;
}



int yylineno;
//FILE *lintfile;

module_definition this_module;


int
main (int argc, char *argv[])
{
  module_definition *m;
  char nm[20000]="fglProgram";
  char buff[3000];
  int a;
  int z;
  //int b;

  if (argc < 2)
    {
      printf ("Usage : %s infile infile...\n", argv[0]);
      printf ("\n     Soap mode:\n");
      printf ("        %s [-w|-iw] [-url url] [-nm name] [-pl] [-py] infile infile...\n", argv[0]);
      printf (" Use -nm for the name for python or Perl generation\n");
      exit (2);
    }

  A4GL_build_user_resources (argc,argv);

  m = malloc (sizeof (struct module_definition) * (argc - 1));

  a = 0;
  for (z = 1; z < argc; z++)
    {
      if (strcmp (argv[z], "-w") == 0)
	{
	  mode = MODE_SOAP;
	  continue;
	}

      if (strcmp (argv[z], "-nm") == 0)
      {
		z++;
		strcpy(nm,argv[z]);
		continue;
      }

      if (strcmp (argv[z], "-pl") == 0)
	{
	  mode = MODE_PERL;
	  continue;
	}

      if (strcmp (argv[z], "-py") == 0)
	{
	  mode = MODE_PYTHON;
	  continue;
	}

      if (strcmp (argv[z], "-iw") == 0)
	{
	  mode = MODE_SOAP;
	  funcprefix=""; // aclfgl_
	  continue;
	}

      if (strcmp (argv[z], "-url") == 0)
	{
		z++;
		strcpy(default_url,argv[z]);
	  	continue;
	}

      a++;
      sprintf (buff, "%s", argv[z]);
      if (strstr (buff, ".dat") != 0)
	{
	  char *p;
	  p = strstr (buff, ".dat");
	  *p = 0;
	}
      printf ("Loading %s : ", buff);
      fflush (stdout);

      if (A4GL_read_data_from_file ("module_definition", &m[a - 1], buff))
	{
	  printf ("OK...\n");
	}
      else
	{
	  printf ("- Failed to load\n");
	  exit (1);
	}
    }

  proto_program (m, a,nm);
  return 0;
}


void
open_db (char *s)
{
  // Nope..
}

void
set_yytext (char *s)
{
}



int
current_is_report ()
{				// just used for lineno/pageno ..
  return 0;
}


int
find_function_single_rtype_proto (char *funcname)
{
  int a;
  if (system_function (funcname))
    {
      return system_function_dtype (funcname);
    }


  if (is_bolton_function (funcname) != -1)
    {
      return get_bolton_rtype (is_bolton_function (funcname), 0);
    }

  for (a = 0; a < functions_cnt; a++)
    {
      if (strcmp (functions[a].function, funcname) == 0)
	{
	  int b;

	  if (!functions[a].processed_returns)
	    {
	      process_return_types_for_function (a);
	    }


	  if (functions[a].nreturn_datatypes == 1)
	    {			// A single return
	      if (functions[a].return_datatypes[0]->nreturns == 1)
		{		// OF a single value..
		  return functions[a].return_datatypes[0]->returns[0];
		}
	    }
	  else
	    {
	      // more than one return...
	      for (b = 0; b < functions[a].nreturn_datatypes; b++)
		{
		  if (functions[a].return_datatypes[b]->nreturns == 1)
		    {		// Does it have 1 value ? 
		      if (functions[a].return_datatypes[b]->returns[0] != -1)
			{	// Is it sensible ? 
			  return functions[a].return_datatypes[b]->returns[0];	// Use it...
			}
		    }
		}
	    }

	  if (functions[a].processed_returns == 1)
	    return -1;
	  printf ("Found function - but can't use it %d returns\n", functions[a].nreturn_datatypes);
	  for (b = 0; b < functions[a].nreturn_datatypes; b++)
	    {
	      int c;
	      printf ("Returns %d values:", functions[a].return_datatypes[b]->nreturns);
	      for (c = 0; c < functions[a].return_datatypes[b]->nreturns; c++)
		{
		  if (c)
		    printf (",");
		  printf ("%d", functions[a].return_datatypes[b]->returns[c]);
		}
	      printf ("\n");

	    }
	  exit (2);

	}
    }

  return -1;
}


static void
run_calltree_for (s_call_list * call_list)
{
  int a;
  struct s_expr_function_call *fcall;
  for (a = 0; a < (int)(call_list->calls_by_expr.calls_by_expr_len); a++)
    {
      switch (call_list->calls_by_expr.calls_by_expr_val[a]->expr_type)
	{
	case ET_EXPR_FCALL:
	  fcall = call_list->calls_by_expr.calls_by_expr_val[a]->expr_str_u.expr_function_call;
	  run_calltree (fcall->functionname);
	  break;
	default:
	  break;
	}
    }
}


// Go through and generate the whitelist of all functions
// which are actually called...
static void
run_calltree (char *s)
{
  int a;
  if (system_function (s))
    {
      return;
    }
  for (a = 0; a < functions_cnt; a++)
    {
      if (strcmp (functions[a].function, s) == 0)
	{
	  if (functions[a].called == 0)
	    {
	      functions[a].called = 1;
	      run_calltree_for (functions[a].call_list);
	    }
	  return;
	}
    }

  printf ("Warning : function not found (%s) whilst generating whitelist\n", s);
}



char **whitelist = 0;
int nwhitelist = 0;



static void
add_to_whitelist (char *s)
{
  nwhitelist++;
  whitelist = realloc (whitelist, sizeof (char *) * nwhitelist);
  whitelist[nwhitelist - 1] = strdup (s);
}


static int
is_on_whitelist (char *s)
{
  int a;
  if (whitelist == NULL)
    return 0;
  for (a = 0; a < nwhitelist; a++)
    {
      if (A4GL_aubit_strcasecmp (s, whitelist[a]) == 0)
	return 1;
    }

  return 0;
}



static void
load_whitelist (void)
{
  FILE *f;
  char buff[2000];
  f = fopen ("whitelist", "r");
  if (f == NULL)
    return;
  while (1)
    {
      memset (buff, 0, sizeof (buff));
      fgets (buff, 256, f);
      if (strlen (buff))
	{
	  A4GL_trim_nl (buff);
	  add_to_whitelist (buff);
	}
      if (feof (f))
	break;
    }
}


//
// generates a file (blacklist) with all of the functions
// which do not appear to be called 
// The file will *not* contain any functions which are not called
// but are in modules which have been compiled with the isInLibraryModule flag set
//
static void
generate_blacklist (void)
{
  FILE *fout;
  int a;
  int blacklisted = 0;
  load_whitelist ();
  fout = fopen ("blacklist", "w");
  if (fout == 0)
    {
      printf ("Unable to open blacklist for writing\n");
      return;
    }
  for (a = 0; a < functions_cnt; a++)
    {
      if (functions[a].called == 0)
	{
	  if (A4GL_isyes (acl_getenv ("BLACKLISTLIBFUNCSALSO")));
	  else
	    {
	      if (functions[a].isInLibraryModule)
		{
		  continue;
		}
	    }

	  if (is_on_whitelist (functions[a].function))
	    {
	      continue;
	    }

	  fprintf (fout, "%s\n", functions[a].function);
	  blacklisted++;
	}
    }
  fclose (fout);
  printf ("%d blacklisted functions\n", blacklisted);

}

#define ET_EXPR_VARIABLE_USAGE_call lint_get_variable_usage_as_string

#include "expr_as_string_when_possible.c"


static int js_emitted=0;
static char *replaceUnderScoreWithDash(char *s) {
static char buff[2000];
int a;
for (a=0;a<(int)(strlen(s));a++) {
buff[a]=s[a];
if (buff[a]=='_') buff[a]='-';
}
buff[a]=0;	/* terminate - the buffer is static, stale text from a longer previous name leaked into this one */
return buff;
}


void
dump_soap (void)
{
  int a;
  char return_string[1000][200];
  char return_string_client[1000][200];
FILE *output_functionmapping;
//char fbuff[200];
//char freebuff[20000]="";
  output_functionmapping=fopen("prototypes_map.h","w");
  output_soap = fopen ("prototypes.h", "w");
  output_js = fopen ("prototypes.js", "w");

  js_emitted=0;
  fprintf(output_js,"var exportedFunctions_fglservername={\n");

  fprintf (output_soap, "//gsoap ns service name: %s\n",fglservername);
  fprintf (output_soap, "//gsoap ns service port: %s\n",default_url);
  fprintf (output_soap, "//gsoap ns service namespace: %s/%s.wsdl\n",default_url, fglservername);
  fprintf (output_soap, "/* %d functions in total */\n", functions_cnt);

  for (a = 0; a < functions_cnt; a++)
    {
      int printed_soap = 0;
      int nrets = 0;
      if (A4GL_aubit_strcasecmp (functions[a].function, "main") == 0)
	{
	  continue;
	}
      if (functions[a].isStatic)
	{
	  continue;
	}
      if (js_emitted++) {	/* not "if (a)": main / static functions are skipped, which left a leading comma */
      fprintf(output_js,",\n");
      }
      fprintf(output_js,"   %s: { \n", functions[a].function);
      fprintf (output_soap, "/* gsoap ns service documentation:  %s from %s %d */\n", functions[a].function, functions[a].module,
	       functions[a].line); // Header

	if (functions[a].comment && strlen(functions[a].comment)) { 
      		fprintf (output_soap, "/* gsoap ns service method: %s */\n",  functions[a].comment);
	}
 

      nrets = 0;
      fprintf(output_js,"      returns: [ \n");
      if (functions[a].return_datatypes)
	{
	  int b;
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
	  	fprintf (output_soap, "struct ns__s_ret_%s {\n", functions[a].function);
	  }
	  // We'll assume the first RETURN is the same as the rest of them
	  // if its not - it'll cause problems - but we can put that in as a check after (maybe)
	  nrets = functions[a].return_datatypes[0]->nreturns;
	  for (b = 0; b < functions[a].return_datatypes[0]->nreturns; b++)
	    {
	      int dtype = functions[a].return_datatypes[0]->returns[b] & DTYPE_MASK;

  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
	      fprintf (output_soap, "   ");
		}
		if (b) { fprintf (output_js, ",\n"); }
	       fprintf (output_js, "         { type:");

	      switch (dtype)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
		  fprintf (output_soap, "char *");
		}
		  fprintf (output_js, "'string'");
		  break;
		case DTYPE_SMINT:
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
		  fprintf (output_soap, "short ");
		}
		  fprintf (output_js, "'short'");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
		  fprintf (output_js, "'int'");
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
#if INTASLONG
		  fprintf (output_soap, "long ");
#else
		  fprintf (output_soap, "int ");
#endif
	}
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_js, "'double'");
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
		  fprintf (output_soap, "double ");
	}
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_js, "'float'");
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
		  fprintf (output_soap, "float ");
	}
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_js, "'byte'");
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
		  fprintf (output_soap, " byte ");	// <- wont compile for now
	}
		  break;

		default:
		  fprintf (output_js, "'other'");
		  A4GL_assertion (1, "Unhandled datatype");
		}
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
	      fprintf (output_soap, "%s;\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
	}
	      fprintf (output_js, ", nm:'%s'}", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
	      //fprintf (output_soap, "rval_%d; /* %s */\n", b, functions[a].return_datatypes[0]->retexprs[b]);
	    }
  	  if (functions[a].return_datatypes[0]->nreturns > 1) { 
	  fprintf (output_soap, "};\n");
	}
	}
        
      fprintf(output_js,"\n      ],\n");
      fprintf(output_js,"      parameters:[\n");

      fprintf (output_soap, "int ns__%s( ", functions[a].function);

      if (functions[a].nparameters)
	{
	  int b;
	  for (b = 0; b < functions[a].nparameters; b++)
	    {
		if (b) {
      			fprintf(output_js,",\n");
		}

	      if (printed_soap)
		{
		  fprintf (output_soap, ",");
		}
	      else
		{
		  printed_soap++;
		}

      		fprintf(output_js,"         {type:");

	      switch (functions[a].parameters[b] & DTYPE_MASK)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_js, "'string'");
		  fprintf (output_soap, "char *");
		  break;
		case DTYPE_SMINT:
		  fprintf (output_js, "'short'");
		  fprintf (output_soap, "short ");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
		  fprintf (output_js, "'int'");
#if INTASLONG
		  fprintf (output_soap, "long ");
#else
		  fprintf (output_soap, "int ");
#endif
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_js, "'double'");
		  fprintf (output_soap, "double ");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_js, "'float'");
		  fprintf (output_soap, "float ");
		  break;

		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_js, "'byte'");
		  fprintf (output_soap, " byte ");	// <- wont compile for now
		  break;

		default:
		  fprintf (output_js, "'other'");
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, "p_%s", functions[a].paramnames[b]);
	    fprintf (output_js, ", nm:'p-%s', origName:'%s'}", replaceUnderScoreWithDash(functions[a].paramnames[b]), functions[a].paramnames[b]);
	    }
	}
	  fprintf (output_js, "\n");




      nrets = 0;
      if (functions[a].return_datatypes)
	{
	  //int b;
	  // We'll assume the first RETURN is the same as the rest of them
	  // if its not - it'll cause problems - but we can put that in as a check after (maybe)
	  nrets = functions[a].return_datatypes[0]->nreturns;

	  if (nrets == 1)
	    {
	      int dtype = functions[a].return_datatypes[0]->returns[0] & DTYPE_MASK;
	      if (printed_soap)
		{
		  fprintf (output_soap, ",");
		}
	      else
		{
		  printed_soap++;
		}
	      switch (dtype)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "char **");
		  sprintf (return_string[a], "char **ret");
		  sprintf (return_string_client[a], "char *ret");
		  break;
		case 90:
		case DTYPE_SMINT:
		  fprintf (output_soap, "short *");
		  sprintf (return_string[a], "short *ret");
		  sprintf (return_string_client[a], "short ret");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
#if INTASLONG
		  fprintf (output_soap, "long *");
		  sprintf (return_string[a], "long *ret");
		  sprintf (return_string_client[a], "long ret");
#else
		  fprintf (output_soap, "int *");
		  sprintf (return_string[a], "int *ret");
		  sprintf (return_string_client[a], "int ret");
#endif
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "double *");
		  sprintf (return_string[a], "double *ret");
		  sprintf (return_string_client[a], "double ret");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "float *");
		  sprintf (return_string[a], "float *ret");
		  sprintf (return_string_client[a], "float ret");
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, " byte ");	// <- wont compile for now
		  break;

		break;
		default:
		printf("%d\n",dtype);
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, "ret");
	    }
	  else
	    {
	      if (printed_soap)
		{
		  fprintf (output_soap, ",");
		}
	      else
		{
		  printed_soap++;
		}

	      sprintf (return_string[a], "struct ns__s_ret_%s  *ret", functions[a].function);
	      sprintf (return_string_client[a], "struct ns__s_ret_%s  ret", functions[a].function);
	      fprintf (output_soap, "  struct ns__s_ret_%s  *ret", functions[a].function);

	    }
	}
      else
	{
	  if (printed_soap)
	    {
	      fprintf (output_soap, ",");
	    }
#if INTASLONG
	  fprintf (output_soap, " long *ret");
#else
	  fprintf (output_soap, " int *ret");
#endif
	}
      fprintf(output_js,"      ]\n");
      fprintf (output_soap, ");\n");
      fprintf(output_js,"   }\n");
    }
  fclose (output_soap);
  fprintf(output_js,"};\n");
  fclose (output_js);

/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/

  output_soap = fopen ("prototypes_server.c", "w");
  if (output_soap==0) {
  	fprintf(stderr,"Unable to open prototypes_server.c\n");
		exit(2);
  }
  fprintf (output_soap, "#include \"soapH.h\"\n");
  fprintf (output_soap, "#include \"a4gl_incl_4glhdr.h\"\n");
  fprintf (output_soap, "extern long a4gl_status;\n");
  fprintf (output_soap, "/*\n");
  fprintf (output_soap, "//GSOAP marshalling code\n");
  fprintf (output_soap, "//This code was automatically generated\n");
  fprintf (output_soap, "*/\n");


  for (a = 0; a < functions_cnt; a++)
    {
      int nrets = 0;
      if (A4GL_aubit_strcasecmp (functions[a].function, "main") == 0)
	{
	  continue;
	}
      if (functions[a].isStatic)
	{
	  continue;
	}
      fprintf (output_soap, "/* gsoap ns service documentation:  %s from %s %d */\n", functions[a].function, functions[a].module,
	       functions[a].line);
      fprintf (output_soap, "int ns__%s( struct soap *soap ", functions[a].function);

      if (functions[a].nparameters)
	{
	  int b;
	  for (b = 0; b < functions[a].nparameters; b++)
	    {

	      fprintf (output_soap, ",");

	      switch (functions[a].parameters[b] & DTYPE_MASK)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "char *");
		  break;
		case DTYPE_SMINT:
		  fprintf (output_soap, "short ");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
#if INTASLONG
		  fprintf (output_soap, "long ");
#else
		  fprintf (output_soap, "int ");
#endif
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "double ");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "float ");
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, " byte ");	// <- wont compile for now
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, "p_%s", functions[a].paramnames[b]);
	    }
	}


      if (functions[a].return_datatypes)
	{
	  //int b;
	  nrets = functions[a].return_datatypes[0]->nreturns;
	  fprintf (output_soap, ",%s", return_string[a]);
	}
      else
	{
#if INTASLONG
	  fprintf (output_soap, ",long *ret /* dummy */");
#else
	  fprintf (output_soap, ",int *ret /* dummy */");
#endif

	}


      fprintf (output_soap, ") {\n");
      fprintf (output_soap, "int n;\n");
      if (functions[a].nparameters)
	{
	  int b;
	  //for (b = functions[a].nparameters - 1; b >= 0; b--)
	  for (b = 0;b<functions[a].nparameters ;b++) 
	    {
	      int dtype;
	      fprintf (output_soap, "   ");
	      dtype = functions[a].parameters[b] & DTYPE_MASK;

	      switch (dtype)
		{
		case DTYPE_CHAR:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "A4GL_push_char(");
		  break;
		case DTYPE_DATE:
		  fprintf (output_soap, "A4GL_push_date_in_char(");
		  break;
		case DTYPE_DTIME:
		  fprintf (output_soap, "A4GL_push_datetime_in_char(");
		  break;

		case DTYPE_SMINT:
		case DTYPE_SERIAL:
		case DTYPE_INT:
		  fprintf (output_soap, "A4GL_push_long(");
		  break;


		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "A4GL_push_double(");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "A4GL_push_float( ");
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, "A4GL_push_soap_byte(");	// <- wont compile for now
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, "p_%s);\n", functions[a].paramnames[b]);
	    }

	}

      fprintf (output_soap, "   a4gl_status=0;\n");
      fprintf (output_soap, "   n=%s%s(%d);\n", funcprefix, functions[a].function, functions[a].nparameters);
      fprintf (output_soap,
	       "   if (n!=%d) {\n      A4GL_pop_args(n); return  soap_sender_fault(soap,\"%s\",\"Wrong number of values returned from function\");\n   }\n",
	       nrets, functions[a].function);

      fprintf (output_soap, "   a4gl_status=0;\n");
      fprintf (output_soap, "   aclfgli_clr_err_flg();\n");

      //strcpy(freebuff,"");

      if (functions[a].return_datatypes == 0)
	{
	  fprintf (output_soap, "   *ret=0; /* DUMMY value - just so we're returning *something* */\n");
	}
      else
	{
	  int b;
	  // We'll assume the first RETURN is the same as the rest of them
	  // if its not - it'll cause problems - but we can put that in as a check after (maybe)
	  for (b = functions[a].return_datatypes[0]->nreturns - 1; b >= 0; b--)
	    {
	      int dtype = functions[a].return_datatypes[0]->returns[b] & DTYPE_MASK;
	      if (functions[a].return_datatypes[0]->nreturns == 1)
		{
		  fprintf (output_soap, "   *ret=");
		}
	      else
		{
		  fprintf (output_soap, "   ret->%s=", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		}
	      switch (dtype)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "A4GL_char_pop();");
		  //sprintf(fbuff,"free(rval_%d);"); strcat(freebuff,fbuff);
		  break;
		case DTYPE_SMINT:
		  fprintf (output_soap, "A4GL_pop_int();");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
		  fprintf (output_soap, "A4GL_pop_long();");
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "A4GL_pop_double();");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "A4GL_pop_float();");
		  break;

		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, "A4GL_pop_soap_byte();");	// <- wont compile for now
		  break;

		case 90:
		  fprintf (output_soap, "A4GL_pop_int();");
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, "\n");
	    }
	}

      fprintf (output_soap,
	       "   if (a4gl_status!=0) {\n      return soap_sender_fault(soap,\"%s\",\"Datatype conversion error\");\n   }\n",
	       functions[a].function);
      fprintf (output_soap, "   return SOAP_OK;\n}\n");
    }


/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/
/* *********************************************************************************/

  output_soap = fopen ("prototypes_client.c", "w");
  fprintf (output_soap, "#include \"soapH.h\"\n");
  fprintf (output_soap, "#include \"a4gl_incl_4glhdr.h\"\n");
  fprintf (output_soap, "#include \"%s.nsmap\"\n",fglservername);
  fprintf (output_soap, "//GSOAP marshalling code\n");
  fprintf (output_soap, "//This code was automatically generated\n");

  for (a = 0; a < functions_cnt; a++)
    {
      int nrets = 0;
      if (A4GL_aubit_strcasecmp (functions[a].function, "main") == 0)
	{
	  continue;
	}
      if (functions[a].isStatic)
	{
	  continue;
	}
	fprintf(output_functionmapping,"#define %s%s %s\n",funcprefix, functions[a].function,functions[a].function);
      fprintf (output_soap, "int %s%s(int nparam) {\n", funcprefix,functions[a].function);
      fprintf (output_soap, "char *url=NULL;\n");

      if (functions[a].nparameters)
	{
	  int b;
	  for (b = 0; b < functions[a].nparameters; b++)
	    {

	      switch (functions[a].parameters[b] & DTYPE_MASK)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "char *");
		  break;
		case DTYPE_SMINT:
		case 90:
		  fprintf (output_soap, "short ");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
#if INTASLONG
		  fprintf (output_soap, "long ");
#else
		  fprintf (output_soap, "int ");
#endif
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "double ");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "float ");
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, " byte ");	// <- wont compile for now
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, "p_%d; // %s\n", b, functions[a].paramnames[b]);
	    }
	}

#ifdef OLD

      if (functions[a].return_datatypes)
	{
	  int b;
	  nrets = functions[a].return_datatypes[0]->nreturns;

	  for (b = 0; b < nrets; b++)
	    {

	      switch (functions[a].return_datatypes[0]->returns[b] & DTYPE_MASK)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "char *r_%d=\"\";\n", b);
		  break;
		case DTYPE_SMINT:
		case 90:
		  fprintf (output_soap, "short r_%d=0;\n", b);
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
#if INTASLONG
		  fprintf (output_soap, "long r_%d=0;\n", b);
#else
		  fprintf (output_soap, "int r_%d=0;\n", b);
#endif
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "double r_%d=0;\n", b);
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "float r_%d=0;\n", b);
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, " byte r_%d=0;\n", b);	// <- wont compile for now
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      //fprintf (output_soap, "r_%d;\n", b);
	    }
	}
#endif
	if (functions[a].return_datatypes && functions[a].return_datatypes[0]->nreturns) {
      		fprintf (output_soap, "%s; // MJA\n", return_string_client[a]);
	} else {
#if INTASLONG
      		fprintf (output_soap, "long ret; // MJA\n");
#else
      		fprintf (output_soap, "int ret; // MJA\n");
#endif
	}
      fprintf (output_soap, "struct soap *soap = soap_new();\n");
      fprintf (output_soap, "   if (nparam!=%d && nparam!=%d) {\n", functions[a].nparameters, functions[a].nparameters + 1);
      fprintf (output_soap, "       A4GL_pop_args(nparam); A4GL_set_status(-3002,0); return 0;\n");
      fprintf (output_soap, "   }\n");

      if (functions[a].nparameters)
	{
	  int b;
	  for (b = 0; b < functions[a].nparameters; b++)
	    {
	      int dtype = functions[a].parameters[b] & DTYPE_MASK;

	      fprintf (output_soap, "   p_%d=", b);
	      switch (dtype)
		{
		case DTYPE_CHAR:
		case DTYPE_DATE:
		case DTYPE_DTIME:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "A4GL_char_pop();");
		  //sprintf(fbuff,"free(rval_%d);"); strcat(freebuff,fbuff);
		  break;
		case DTYPE_SMINT:
		case 90:
		  fprintf (output_soap, "A4GL_pop_int();");
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
		  fprintf (output_soap, "A4GL_pop_long();");
		  break;

		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "A4GL_pop_double();");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "A4GL_pop_float();");
		  break;

		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, "A4GL_pop_soap_byte();");	// <- wont compile for now
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}
	      fprintf (output_soap, " // %s\n", functions[a].paramnames[b]);
	    }
	}
      fprintf (output_soap, "   if (nparam==%d) {\n", functions[a].nparameters + 1);
      fprintf (output_soap, "      url=A4GL_char_pop();\n");
      fprintf (output_soap, "   }\n");

      if (functions[a].return_datatypes)
	{
	  //int b;
	  nrets = functions[a].return_datatypes[0]->nreturns;
	}
      else
	{
	  nrets = 0;
	}

      fprintf (output_soap, "   if (soap_call_ns__%s(soap, url , \"%s\"", functions[a].function, functions[a].function);

      if (functions[a].nparameters)
	{
	  int b;
	  fprintf (output_soap, "\n               ");
	  for (b = 0; b < functions[a].nparameters; b++)
	    {
	      fprintf (output_soap, ",p_%d", b);
	    }
	}

      //"syscolumns", &id)
      fprintf (output_soap, "\n        ,&ret) == SOAP_OK) {\n");
      fprintf (output_soap, "   } else  { // an error occurred\n");
      fprintf (output_soap, "      soap_print_fault(soap, stderr); // display the SOAP fault on the stderr stream\n");
      fprintf (output_soap, "      return 0;\n");
      fprintf (output_soap, "   }\n");




      if (functions[a].return_datatypes)
	{
	  int b;

	  if (functions[a].return_datatypes[0]->nreturns == 1)
	    {
	      int dtype;
		fprintf(output_soap,"   ");
	      dtype = functions[a].return_datatypes[0]->returns[0] & DTYPE_MASK;
	      switch (dtype)
		{
		case DTYPE_CHAR:
		case DTYPE_VCHAR:
		case DTYPE_INTERVAL:
		case DTYPE_NCHAR:
		case DTYPE_NVCHAR:
		  fprintf (output_soap, "A4GL_push_char(ret); free(ret);\n");
		  break;
		case DTYPE_DATE:
		  fprintf (output_soap, "A4GL_push_date_in_char(ret);\n");
		  break;
		case DTYPE_DTIME:
		  fprintf (output_soap, "A4GL_push_datetime_in_char(ret);\n");
		  break;

		case DTYPE_SMINT:
		case DTYPE_SERIAL:
		case DTYPE_INT:
		case 90:
		  fprintf (output_soap, "A4GL_push_long(ret);\n");
		  break;


		case DTYPE_FLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  fprintf (output_soap, "A4GL_push_double(ret);\n");
		  break;

		case DTYPE_SMFLOAT:
		  fprintf (output_soap, "A4GL_push_float(ret);\n");
		  break;
		case DTYPE_TEXT:
		case DTYPE_BYTE:
		  fprintf (output_soap, "A4GL_push_soap_byte(ret);\n");	// <- wont compile for now
		  break;

		default:
		  A4GL_assertion (1, "Unhandled datatype");
		}

	    }
	  else
	    {

	      for (b = 0; b < functions[a].return_datatypes[0]->nreturns; b++)
		{
		  int dtype;
		  fprintf (output_soap, "   ");
		  dtype = functions[a].return_datatypes[0]->returns[b] & DTYPE_MASK;

		  switch (dtype)
		    {
		    case DTYPE_CHAR:
		    case DTYPE_VCHAR:
		    case DTYPE_INTERVAL:
		    case DTYPE_NCHAR:
		    case DTYPE_NVCHAR:
		      fprintf (output_soap, "A4GL_push_char(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		      break;
		    case DTYPE_DATE:
		      fprintf (output_soap, "A4GL_push_date_in_char(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		      break;
		    case DTYPE_DTIME:
		      fprintf (output_soap, "A4GL_push_datetime_in_char(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		      break;

		    case DTYPE_SMINT:
		    case DTYPE_SERIAL:
		    case DTYPE_INT:
		    case 90:
		      fprintf (output_soap, "A4GL_push_long(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		      break;


		    case DTYPE_FLOAT:
		    case DTYPE_DECIMAL:
		    case DTYPE_MONEY:
		      fprintf (output_soap, "A4GL_push_double(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		      break;

		    case DTYPE_SMFLOAT:
		      fprintf (output_soap, "A4GL_push_float(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));
		      break;
		    case DTYPE_TEXT:
		    case DTYPE_BYTE:
		      fprintf (output_soap, "A4GL_push_soap_byte(ret.%s);\n", get_rval_name(b, functions[a].return_datatypes[0]->retexprs[b]));	// <- wont compile for now
		      break;

		    default:
		      A4GL_assertion (1, "Unhandled datatype");
		    }
		}
	    }
	}


      fprintf (output_soap, "   if (url) free(url);\n");
      fprintf (output_soap, "   return %d;\n", nrets);
      fprintf (output_soap, "}\n\n\n");


    }



  fclose (output_soap);
  fclose(output_functionmapping);

}
