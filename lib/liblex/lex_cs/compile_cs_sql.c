/*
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
# $Id: compile_cs_sql.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $
#
*/

#include "a4gl_lib_lex_fgl_int.h"
#include "compile_cs.h"
//void printc (char *fmt, ...);
//void printcomment (char *fmt, ...);
#ifndef lint
	static char const module_id[] =
		"$Id: compile_cs_sql.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $";
#endif


//void print_report_table(char *repname,char type, int c);
//void print_report_table (char *repname, char type, int c,char*asc_desc,struct expr_str_list *funcbind, struct expr_str_list *orderbind);
//void printh (char *fmt, ...);
//void liblex_add_ibind(int dtype,char *var) ;
//void set_nonewlines(void ) ;
//void clr_nonewlines(void ) ;

//static char *trans_quote (char *s);
extern char curr_func[];

//extern int lastlineno;
//extern int obindcnt;
//extern struct binding_comp *obind;
//extern int ibindcnt;
//extern struct binding_comp *ibind;
extern int tmp_ccnt;
int print_bind_definition (char i);


char *replace_bind(char *s,expr_str_list *bind,char dir) ;

#ifdef OLD
/**
 * Print the C implementation of the execution of the SQL statement allready
 * readed.
 *
 * @param The string with the sql statement to be executed.
 */
static void
print_exec_sql (char *s,int converted)
{
 	printc ("%s\n", s);

/*
  char *p;
char *p2;
char *p3;
  char *from;
  char *where;
  p=s;
  p2=strstr(s," FROM ");
  if (p2) {
  	*p2=0;
  	printc_safe_to_split_at_comma ("%s\n", s);
	p2+=5;
	p3=strstr(p2," WHERE ");
	printf("p3=%p\n",p3);
	if (!p3) {
  		printc("FROM ",p2+5);
	} else {
		*p3=0;
		p3+=6;
		printc_safe_to_split_at_comma("%s\n",p2);
		printc("%s",p3);
	}
  }  else {
 	printc ("%s\n", s);
  }
*/
}


/**
 * @todo Desribe
 *
 *
 * @param
 */
static void
print_exec_sql_bound_g (char *s,int converted, expr_str_list *bind )
{
  //int c;
  printc_safe_to_split_at_comma (">>%s<<", replace_bind(s,bind,'r'));
return;
/*
  set_nonewlines();
  printc ("EXECUTE p_%d", lastlineno);
  if (bind->list.list_len) {
	  printc(" USING ");
	  for (c=0;c<bind->list.list_len;c++) {
		  if (c) printc(",");
		  printc("%s",bind->list.list_val[c].varname);
	  }
  }
  clr_nonewlines();
*/
}
#endif

#ifdef OLD
static void
print_close (char type, char *name)
{
  switch (type)
    {
    case 'F':
	if (ui_as_calls()) { 
      		printc ("CALL UILIB_CLOSE_FORM(\"%s\")\n", A4GL_strip_quotes(name));
	} else {
      		printc ("CLOSE FORM %s\n", A4GL_strip_quotes(name));
	}
      break;
    case 'W':
	if (ui_as_calls()) { 
      		printc ("CALL UILIB_CLOSE_WINDOW(\"%s\")\n", A4GL_strip_quotes(name));
	} else {
      		printc ("CLOSE WINDOW %s\n", A4GL_strip_quotes(name));
	}
      break;
    case 'D':
      printc ("SQL.Disconnect();\n");
      break;
    case 'S':
      printc ("A4GLSQL_close_session(%s);\n", name);
      break;
    case 'C':
      printc ("CLOSE %s\n", A4GL_strip_quotes(name));
      break;
    }
}
#endif

#ifdef OBSOL

/**
 * Print the C implementation of the FREE CURSOR 4gl statement.
 *
 * Not used and do not generate any implementation.
 *
 * FIXME: function exists in odbc/sql.c
 *
 * @param c The cursor name.
 */
static void
print_free_cursor (char *s)
{
  printc ("FREE %s\n",A4GL_strip_quotes(s));


}


/**
 * Print the C code implementation for sql USING 4gl statements.
 *
 * This statement are not informix 4gl original statements.
 *
 * @param type : The sql statement type.
 *   - S : Select
 *   - D : Delete
 *   - U : Update
 * @param var The 4gl variable name to be used.
 */
int
print_linked_cmd (int type, char *var)
{
A4GL_assertion(1,"Not implemented");
}


/**
 * The parser found the LOCATE 4gl statement for the BLOB variables.
 *
 * Generate the C implementation code in the output file.
 *
 * @param where The place where the variable should be located:
 *   - M : In the memory.
 *   - F : In a file.
 * @param var The variable name to be located somewhere.
 * @param fname The file name where it should be located (if type=F).
 */
static void
print_locate (char where, char *var, char *fname)
{
  switch( where) {
	case 'M' : printc ("LOCATE %s IN MEMORY\n", var); break;
	case 'F' : printc ("LOCATE %s IN FILE %s\n", var, fname); break;
	default: A4GL_assertion(1,"LOCATE NOT HANDLED");
  }
}


/* *************************** REPORT **********************/

static void
print_set_conn (char *conn)
{
  printc ("A4GLSQL_set_conn(%s);\n", conn);
}

#endif


#ifdef OLD

/**
 * The parser found a EXECUTE 4gl statement and generate the C implementation in
 * the output generated file.
 *
 * @param The statement identifier.
 * @param using Flag to indicate if the statement have USING instruction:
 *   - 0 : Does not have USING
 *   - 1 : EXECUTE have USING
 */
void
print_execute_g (char *stmt, int using,expr_str_list* using_bind, expr_str_list* into_bind)
{
  //int ni;
  //int no;
  int a;

	A4GL_assertion(1,"FIXME");

}


/**
 * Generate the C code implementation of connetion to the database opening.
 *
 * Called when the parser found OPEN SESSION or CONNECT TO statement.
 *
 * @param s The connection identifier.
 * @param v The database name.
 * @param user The user name used.
 */
static void
print_open_session (char *s, char *v, char *user)
{
	A4GL_assertion(1,"FIXME");
}


#endif


/*
char *LEXLIB_get_column_transform(char *s) {
return s;
}
*/



#ifdef OLD

void A4GL_add_put_string(char *s) {
static int put_string_no=0;
char buff[80];
if (strcmp(s,"?")==0) return;

A4GL_assertion(1,"NOT YET");
#ifdef NOT_YET
if (s[0]=='\'') {
	char *ptr;
	ptr=strdup(&s[1]);
	ptr[strlen(ptr)-1]=0;
	sprintf(buff,"a4gl_putstr_%d",put_string_no);
	printh("static char %s[]=\"%s\";\n",buff,ptr);
	liblex_add_ibind(0+(strlen(ptr)<<16),buff);
	free(ptr);
	strcpy(s,"?");
}
#endif

}
#endif



void print_exists_subquery(int i, struct s_expr_exists_sq *e) {
	A4GL_assertion(1,"Not implemented");
}

void print_in_subquery(int i, struct s_expr_in_sq *e) {
	A4GL_assertion(1,"Not implemented");
}

#ifdef OLD
static char *
trans_quote (char *s)
{
static char buff[64000];
  int c;
  int a;
  c = 0;
  for (a = 0; a < strlen (s); a++)
    {
      if (s[a] == '"')
        {
          buff[c++] = '\\';
        }
      buff[c++] = s[a];
      buff[c] = 0;
    }
  return buff;
}
#endif


#ifdef OLD
/**
 *  *
 *   * @todo Describe function
 *    */
int
doing_esql (void)
{
	    return 0;
}
#endif

int compile_time_convert(void) {
	        return 0;
}


char *replace_bind(char *s,expr_str_list *bind,char dir) {
	static char buff[20000];
	int a;
	int z=0;
	strcpy(buff,"");
	
	for (a=0;a<strlen(s);a++) {
		if (s[a]=='?') {
			A4GL_assertion(bind->list.list_len<a,"Ran out of bindings...");
			strcat(buff,(char *)decode_varbind(bind->list.list_val[z],dir,z));
			z++;
			strcat(buff," ");
		} else {
			char b2[2];
			b2[0]=s[a];
			b2[1]=0;
			strcat(buff,b2);
		}
	}
	//printf("REPLACE BIND GIVES :%s\n",buff);
	return buff;

}




static char *
nm (int n)
{
  switch (n & 15)
    {
    case 0:
      return "CHAR";
    case 1:
      return "SMALLINT";
    case 2:
      return "INTEGER";
    case 3:
      return "FLOAT";
    case 4:
      return "SMALLFLOAT";
    case 5:
      return "DECIMAL";
    case 6:
      return "INTEGER";
    case 7:
      return "DATE";
    case 8:
      if (A4GLSQLCV_check_requirement ("MONEY_AS_DECIMAL"))
        return "DECIMAL";
      else
        return "MONEY";
    case 10:
      return "DATETIME";
    case 11:
      return "BYTE";
    case 12:
      return "TEXT";
    case 13:
      return "VARCHAR";
    case 14:
      return "INTERVAL ";
    }
  return "CHAR";
}







void print_report_table (char *repname, char type, int c,char*asc_desc,struct expr_str_list *funcbind, struct expr_str_list *orderbind) {
  static char iname[256];
  static expr_str *cname=0;
  char buff[10000];
  static char reptab[64]="XXXXXXXXXXXXXXXXXXXXXXXX";
  char tmpbuff[256];
  char ins_str[10000];
  static int rcnt = 0;
  int a;
  int converted = 0;
  int l_dt;
  int l_sz;

  //expr_str_list *inbind;
  //expr_str_list *outbind;

printc("/* PRINT REPORT TABLE %c */",type);
  if (type == 'M')
    {				/* Make the table */
      rcnt++;
   }


  if (A4GLSQLCV_check_requirement ("TEMP_AS_DECLARE_GLOBAL"))
    {
      char b[64];
      SPRINTF2 (reptab, "aclfgl_%d%s", rcnt, repname);
      reptab[18] = 0;		/* Make sure its short enough... */
      SPRINTF1 (b, "session.%s", reptab);
      strcpy (reptab, b);
    }
  else
    {
      SPRINTF2 (reptab, "aclfgl_%d%s", rcnt, repname);
      reptab[18] = 0;		/* Make sure its short enough... */
    }

  if (type == 'R')
    {
	struct expr_str *pname;

      if (1)
	{
	  if (A4GLSQLCV_check_requirement ("TEMP_AS_DECLARE_GLOBAL"))
	    {
	      SPRINTF1 (iname, "acl_p%s", &reptab[8]);
	      iname[18] = 0;
	    }
	  else
	    {
	      SPRINTF1 (iname, "acl_p%s", reptab);
	      iname[18] = 0;
	    }


	  printc("{");
	  print_in_binding (funcbind);
	printf("iname=%s %s\n",iname,reptab);
		pname=A4GL_new_expr_simple_string(iname, ET_EXPR_IDENTIFIER);
          printc ("SQL.ASqlExecute(%sStatement_%s,InBind);",
		  A4GL_cs_module_prefix (),
		  A4GL_strip_quotes (get_ident (pname,1)));
	  printc("}");

	  //print_execute_g (A4GL_new_expr_simple_string(iname, ET_EXPR_IDENTIFIER), 1, funcbind, NULL);
	}
    }

  if (type == 'F')
    {
      struct s_fetch f;
      struct struct_fetch_cmd fetch;
    }



  if (type == 'E')
    {
	struct struct_prepare_cmd prepare_cmd;
	struct expr_str *pname;
	char cname_str[256];
	char pname_str[256];
	char sql[50000];
	int b;
      //char buff[256];
      struct struct_close_sql_cmd cmd_close;
      /* We need to */
      /*    1.  Generate the SQL including our order by */
      /*    2.  declare a cursor for it */
      /*    3.  open that cursor */
      if (A4GLSQLCV_check_requirement ("TEMP_AS_DECLARE_GLOBAL"))
	{
	  SPRINTF1 (cname_str, "acl_c%s", &reptab[8]);
	  cname_str[18] = 0;
	}
      else
	{
	  SPRINTF1 (cname_str, "acl_c%s", reptab);
	  cname_str[18] = 0;
	}

	strcpy(pname_str,cname_str);
	pname_str[4]='S';
	cname=A4GL_new_expr_simple_string(cname_str, ET_EXPR_IDENTIFIER);
	pname=A4GL_new_expr_simple_string(pname_str, ET_EXPR_IDENTIFIER);

      SPRINTF1 (sql, "SELECT * FROM %s ORDER BY ", reptab);

      for (a = 0; a < orderbind->list.list_len; a++)
	{
	  int found = 0;
	  struct variable_usage *vu_orderbind=0;

	  switch (orderbind->list.list_val[a]->expr_type) {
		case ET_EXPR_VARIABLE_USAGE: vu_orderbind=orderbind->list.list_val[a]->expr_str_u.expr_variable_usage; break;
		case ET_EXPR_VARIABLE_USAGE_WITH_ASC_DESC:  vu_orderbind=orderbind->list.list_val[a]->expr_str_u.expr_variable_usage_with_asc_desc->var_usage; break;
		default:
	  		A4GL_assertion(1,"Unable to get variable usage for orderbind");
	  }

	  if (a) strcat (sql, ",");

	  for (b = 0; b < funcbind->list.list_len; b++)
	    {

		struct variable_usage *vu_funcbind;
		A4GL_assertion(funcbind->list.list_val[b]->expr_type!=ET_EXPR_VARIABLE_USAGE, "Expecting a variable usage for funcbind");
		vu_funcbind=funcbind->list.list_val[b]->expr_str_u.expr_variable_usage;
	
	A4GL_debug("COMPARING: %s %s\n",generation_get_variable_usage_as_string(vu_funcbind), generation_get_variable_usage_as_string(vu_orderbind));

	      if (match_variable_usage(vu_funcbind, vu_orderbind)) {
		  char tmpbuff[256];
		  if (asc_desc[a] == 'D')
		    {
		      SPRINTF1 (tmpbuff, "c%d DESC", b);
		    }
		  else
		    {
		      SPRINTF1 (tmpbuff, "c%d", b);
		    }
		  strcat (sql, tmpbuff);
		  found = 1;
		  break;
		}
	    }

	  if (found == 0)
	    {
	      a4gl_yyerror ("Could not find variable for order by in report");
	      return;
	    }
	}


	prepare_cmd.connid=NULL;
	prepare_cmd.stmtid=pname;
	prepare_cmd.sql=A4GL_new_literal_string(sql);

	print_prepare_cmd(& prepare_cmd);
	/* Declare the cursor. Ordinary cursors become class members when their
	 * DECLARE is compiled; this one is invented for the reread and has no
	 * DECLARE, so it was used and never declared. A local suits it. */
	printc("ASqlCursor Cursor_%s;", get_ident(cname,1));
	/* The statement carries the Statement_ prefix print_prepare_cmd gave
	 * it, and the module prefix when this is inside a report. */
	printc("Cursor_%s=SQL.BuildCursor(ASqlCursorType.Cursor,%sStatement_%s);",
	       get_ident(cname,1), A4GL_cs_module_prefix (),
	       A4GL_strip_quotes (get_ident (pname,1)));
	printc("Cursor_%s.Open();",get_ident(cname,1));
	printc("while (true) {");   /* C# needs a bool, not an int */
	//printc("   if (sqlca.sqlcode!=0) break;");
	printc("   ASqlResult RSet=Cursor_%s.Fetch();",get_ident(cname,1));
        tmp_ccnt++;
        printc ("if (RSet!=null) {");
        tmp_ccnt++;
        print_copy_fromRSet (funcbind);
        printc ("RSet.Dispose();");
        tmp_ccnt--;
        printc ("} else {");
        printc ("   break;");
        printc ("}");
        tmp_ccnt--;

	set_nonewlines();
	printc("   SendDataReordered(");
	for (a=0;a<funcbind->list.list_len;a++) {
	                struct variable_usage *vu_funcbind;
                	A4GL_assertion(funcbind->list.list_val[a]->expr_type!=ET_EXPR_VARIABLE_USAGE, "Expecting a variable usage for funcbind");
                	vu_funcbind=funcbind->list.list_val[a]->expr_str_u.expr_variable_usage;
			if (a) printc(",");
			printc("%s", generation_get_variable_usage_as_string(vu_funcbind));
	}
	printc(");");
	clr_nonewlines();
	printc("}");
	printc("Cursor_%s.Close();",get_ident(cname,1));
	printc("SQL.ASqlExecute(\"DROP TABLE %s;\");", reptab);
	//cmd_close.cl_type=E_CT_CURS_OR_PREP;
	//cmd_close.ident=cname;
	//print_close_sql_cmd(&cmd_close,1);
    }


  if (type == 'M')
    {				/* Make the table */
      char *xptr;
	struct struct_prepare_cmd prepare_cmd;


      if (A4GLSQLCV_check_requirement ("TEMP_AS_DECLARE_GLOBAL"))
	{
	  printc ("A4GLSQLCV_add_temp_table(\"%s\");", &reptab[8]);
	  SPRINTF1 (buff, "DECLARE GLOBAL TEMPORARY TABLE %s( \n", reptab);

	}
      else
	{
	  SPRINTF1 (buff, "CREATE TEMP TABLE %s (", reptab);
	}
      SPRINTF1 (ins_str, "INSERT INTO %s VALUES (", reptab);
      for (a = 0; a < c; a++)
	{
	  char dtype_char[256];
	  char dtype_char2[256];
	int dt;
	  if (a)
	    {
	      strcat (buff, ",");
	      strcat (ins_str, ",");
	    }
	  SPRINTF1 (tmpbuff, "c%d ", a);
	  strcat (buff, tmpbuff);
		dt=get_binding_dtype(funcbind->list.list_val[a]);

	  l_dt = dt & DTYPE_MASK;
	  l_sz = DECODE_SIZE (dt);
	  strcpy (dtype_char, nm (l_dt));

	  strcat (dtype_char, (char *) A4GL_dtype_sz (l_dt, l_sz));
	  strcpy (dtype_char2, A4GLSQLCV_dtype_alias (dtype_char));
	  strcat (buff, dtype_char2);
	  strcat (ins_str, "?");
	}

      if (A4GLSQLCV_check_requirement ("TEMP_AS_DECLARE_GLOBAL"))
	{
	  strcat (buff, ") ON COMMIT PRESERVE ROWS WITH NORECOVERY");
	  if (!A4GL_has_pointer (&reptab[8], LOG_TEMP_TABLE))
	    {
	      A4GL_add_pointer (&reptab[8], LOG_TEMP_TABLE, (void *) 1);
	    }

	}
      else
	{
	  strcat (buff, ")");
	}
      strcat (ins_str, ")");

      //start_bind ('i', 0);
      set_suppress_lines ("Y");

      xptr = A4GLSQLCV_check_sql (buff, &converted);
      printc("SQL.ASqlExecute(\"%s\");",xptr);
      //print_exec_sql_bound_g (xptr, converted, inbind);

      clr_suppress_lines ();

      SPRINTF1 (buff, "SQL.ASqlExecute(\"DELETE FROM %s\");", reptab);


      if (A4GLSQLCV_check_requirement ("TEMP_AS_DECLARE_GLOBAL"))
	{
	  SPRINTF1 (iname, "acl_p%s", &reptab[8]);
	  iname[18] = 0;
	}
      else
	{
	  SPRINTF1 (iname, "acl_p%s", reptab);
	  iname[18] = 0;
	}

	prepare_cmd.connid=NULL;

	printf("iname=%s %s\n",iname,reptab);

	prepare_cmd.stmtid=A4GL_new_expr_simple_string(iname, ET_EXPR_IDENTIFIER);
	prepare_cmd.sql=A4GL_new_literal_string(ins_str);
	print_prepare_cmd(&prepare_cmd);

    }

printc("/* END PRINT REPORT TABLE %c */",type);

}


