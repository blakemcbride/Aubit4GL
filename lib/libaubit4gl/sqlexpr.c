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
# $Id: sqlexpr.c,v 1.104 2013-10-18 12:57:38 mikeaubury Exp $
#
*/

/**
 * @file expr.c 
 * Compile time expression handling
 * there is a fairly good chance this can be moved to the 4glc/lib4glc sometime...
 *
 * @todo 
 */

/*
=====================================================================
		                    Includes
=====================================================================
*/

#include "a4gl_libaubit4gl_int.h"
#include "a4gl_expr.h"
#include <ctype.h>
#if HAVE_STRINGS_H
#include <strings.h>
#endif


static int nonewline = 0;
char *get_sli_type (enum e_sli type);
char *make_sql_string_and_free (char *first, ...);
char *kw_space = " ";
char *kw_comma = ",";
char *kw_ob = "(";
char *kw_cb = ")";
int place_holder_cnt = 0;
int dont_set_for_single_table = 0;
int set_sql_lineno = 0;
int has_columns_cnt = 0;
static char * local_expr_as_string_when_possible (expr_str * e);
#define ET_EXPR_VARIABLE_USAGE_call local_get_variable_usage_as_string
#define expr_as_string_when_possible  local_expr_as_string_when_possible 


static char *convstrsql (char *s);
//char *get_select_list_item_list(struct s_select *select, struct s_select_list_item_list *i) ;
//char *get_select_list_item(struct s_select *select, struct s_select_list_item *p) ;
static char *get_select_list_item_i (struct s_select *select, struct s_select_list_item *p);
static void make_list_item_list_from_select_list (struct s_select *select, struct s_select_list_item_list *p);
static void make_list_item_list_from_select (struct s_select *select, struct s_select_list_item *p);
char *find_tabname_for_alias (struct s_select *select, char *alias);
//void save_temp_table (char *tabname,int select_into);
//void load_temp_table (void);
void make_list_item_list_from_select_stmt (struct s_select *parent_stmt, struct s_select *select);
void make_list_in_subselect_stmt (struct s_select *orig, struct s_select *next);
static void add_table_conditions_to_select(struct s_select *select, struct s_table *tab) ;
//void preprocess_sql_statement (struct s_select *select);
//struct s_table_list *A4GLSQLPARSE_add_table_to_table_list (struct s_table_list *tl, char *t, char *a);


//#define ADDMAP(x,y) addmap(x,y,0,0,0)

//void addmap (char *t, char *s, char *w, int l, char *m);

void
A4GL_set_sql_lineno (int n)
{
  set_sql_lineno = n;
}


char *get_select_list_item_ob (struct s_select *select, struct s_select_list_item *p);

static struct s_select_list_item *
empty_select_list_item (enum e_sli type)
{
  struct s_select_list_item *p;
  p = acl_malloc2_With_Context (sizeof (struct s_select_list_item));
  p->data.type = type;
  p->alias = 0;
  p->sign = 0;
  return p;
}


struct s_select_list_item_list *
new_select_list_item_list (struct s_select_list_item *i)
{
  struct s_select_list_item_list *p;
  p = acl_malloc2_With_Context (sizeof (struct s_select_list_item_list));
  p->list.list_len = 0;
  p->list.list_val = 0;
  if (i)
    add_select_list_item_list (p, i);
  return p;
}

struct s_select_list_item_list *
add_select_list_item_list (struct s_select_list_item_list *p, struct s_select_list_item *i)
{
  p->list.list_len++;
  p->list.list_val = acl_realloc_With_Context (p->list.list_val, sizeof (struct s_select_list_item *) * p->list.list_len);
  p->list.list_val[p->list.list_len - 1] = i;
  return p;
}


static struct s_select_list_item_list *
add_select_list_item_list_once (struct s_select_list_item_list *p, struct s_select_list_item *i)
{
  int a;
  if (p->list.list_len && p->list.list_val)
    {
      for (a = 0; a < (int)(p->list.list_len); a++)
	{
	  if (p->list.list_val[a] == i)
	    return p;
	}
    }
  return add_select_list_item_list (p, i);
}

struct s_select_list_item *
new_select_list_item_cast (struct s_select_list_item *expr, char *cast)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_CAST_EXPR);
  p->data.s_select_list_item_data_u.casting.expr = expr;
  p->data.s_select_list_item_data_u.casting.datatype = acl_strdup_With_Context (cast);
  return p;

}

struct s_select_list_item *
new_select_list_item_char (char *s)
{
  struct s_select_list_item *p;
  A4GL_assertion (1, "Is this used ?");
  p = empty_select_list_item (E_SLI_CHAR);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}


struct s_select_list_item *
new_select_list_item_replace_var (char *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_VAR_REPLACE);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}

struct s_select_list_item *
new_select_list_item_case (struct s_select_list_item *i)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_CASE);
  p->data.s_select_list_item_data_u.sqlcase.master_condition = 0;
  p->data.s_select_list_item_data_u.sqlcase.elements.elements_len = 0;
  p->data.s_select_list_item_data_u.sqlcase.elements.elements_val = 0;
  return append_select_list_item_case (p, i);
}

struct s_select_list_item *
append_select_list_item_case (struct s_select_list_item *l, struct s_select_list_item *w)
{
  l->data.s_select_list_item_data_u.sqlcase.elements.elements_len++;
  l->data.s_select_list_item_data_u.sqlcase.elements.elements_val =
    acl_realloc_With_Context (l->data.s_select_list_item_data_u.sqlcase.elements.elements_val,
			      sizeof (struct s_sli_case_element *) *
			      l->data.s_select_list_item_data_u.sqlcase.elements.elements_len);
  l->data.s_select_list_item_data_u.sqlcase.elements.elements_val[l->data.s_select_list_item_data_u.sqlcase.elements.elements_len -
								  1] = w;
  return l;
}

struct s_select_list_item *
new_select_list_item_case_element (struct s_select_list_item *w, struct s_select_list_item *e)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_CASE_ELEMENT);

  p->data.s_select_list_item_data_u.sqlcaseelement.condition = w;
  p->data.s_select_list_item_data_u.sqlcaseelement.response = e;
  return p;



}


struct s_select_list_item *
new_select_list_item_variable (char *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_VARIABLE);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}

struct s_select_list_item *
new_select_list_item_variable_usage (struct variable_usage *v)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_VARIABLE_USAGE);
  p->data.s_select_list_item_data_u.var_usage = v;
  return p;
}

struct s_select_list_item *
new_select_list_item_variable_usage_list (struct s_select_list_item_list *vs)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_VARIABLE_USAGE_LIST);
  p->data.s_select_list_item_data_u.var_usage_list = vs;
  return p;
}


struct s_select_list_item *
new_select_list_item_column_from_transform (char *s)
{
  struct s_select_list_item *p;
  if (strcmp (s, "?") == 0 || strcmp (s, "?@@PARAM@@?") == 0)
    {
      p = empty_select_list_item (E_SLI_QUERY_PLACEHOLDER);
      p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
      return p;
    }

  if (strrchr (s, '.'))
    {
      char *b;
      char *ptr;
      struct ilist subscripts;
      b = acl_strdup_With_Context (s);
      ptr = strrchr (b, '.');
      *ptr = 0;
      ptr++;
      subscripts.i0 = 0;
      subscripts.i1 = 0;
      subscripts.i2 = 0;
      subscripts.i3 = 0;
      subscripts.i4 = 0;
      subscripts.i5 = 0;
      return new_select_list_item_col (b, ptr, &subscripts);


    }

  return new_select_list_item_col (0, s, 0);

  /* 
     p=empty_select_list_item(E_SLI_COLUMN_NOT_TRANSFORMED); // @@@ FIXME....
     p->data.s_select_list_item_data_u.expression=acl_strdup_With_Context(s);
   */
  return p;
}


struct s_select_list_item *
new_select_list_item_literal (char *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_LITERAL);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}



struct s_select_list_item *
new_select_list_item_ibind (char *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_IBIND);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}

struct s_select_list_item *
new_select_list_item_datetime (char *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_DATETIME);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}

struct s_select_list_item *
new_select_list_item_extend (struct s_select_list_item *dt_expr, str_list *l) 
{
  struct s_select_list_item *p;
  char *from=NULL; 
  char *to=NULL;
  p = empty_select_list_item (E_SLI_EXTEND);
  if (l) { 
		A4GL_assertion(l->str_list_entry.str_list_entry_len!=2,"Invalid str_list length");
		from=l->str_list_entry.str_list_entry_val[0];
		to=l->str_list_entry.str_list_entry_val[1];
  }
  if (from==NULL) from="YEAR";
  if (to==NULL) to="FRACTION(3)";
  strcpy (p->data.s_select_list_item_data_u.extend.from, from);
  strcpy (p->data.s_select_list_item_data_u.extend.to, to);
  p->data.s_select_list_item_data_u.extend.expr = dt_expr;
  return p;
}


struct s_select_list_item *
new_select_list_item_interval (char *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_INTERVAL);
  p->data.s_select_list_item_data_u.expression = acl_strdup_With_Context (s);
  return p;
}

struct s_select_list_item *
new_select_list_item_col (char *t, char *c, struct ilist *subscripts)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_COLUMN);
  if (A4GL_aubit_strcasecmp (c, "ROWID") == 0)
    {
      c = A4GLSQLCV_get_sqlconst ("ROWID");
    }

  p->data.s_select_list_item_data_u.column.tabname = 0;
  p->data.s_select_list_item_data_u.column.colname = 0;

  if (t)
    {
      p->data.s_select_list_item_data_u.column.tabname = acl_strdup_With_Context (t);
    }
  if (c)
    {
      p->data.s_select_list_item_data_u.column.colname = acl_strdup_With_Context (c);
      A4GL_trim (c);
    }

  p->data.s_select_list_item_data_u.column.subscript.i0 = -1;
  p->data.s_select_list_item_data_u.column.subscript.i1 = -1;
  p->data.s_select_list_item_data_u.column.subscript.i2 = -1;
  p->data.s_select_list_item_data_u.column.subscript.i3 = -1;
  p->data.s_select_list_item_data_u.column.subscript.i4 = -1;
  p->data.s_select_list_item_data_u.column.subscript.i5 = -1;

  if (subscripts)
    {
      p->data.s_select_list_item_data_u.column.subscript.i0 = subscripts->i0;
      p->data.s_select_list_item_data_u.column.subscript.i1 = subscripts->i1;
      p->data.s_select_list_item_data_u.column.subscript.i2 = subscripts->i2;
      p->data.s_select_list_item_data_u.column.subscript.i3 = subscripts->i3;
      p->data.s_select_list_item_data_u.column.subscript.i4 = subscripts->i4;
      p->data.s_select_list_item_data_u.column.subscript.i5 = subscripts->i5;

    }
  return p;
}

struct s_select_list_item *
new_select_list_item_sq (enum sq_expression_type type, struct s_select_list_item *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_SUBQUERY_EXPRESSION);
  p->data.s_select_list_item_data_u.sq_expression.type = type;
  p->data.s_select_list_item_data_u.sq_expression.sq = s;
  return p;
}


struct s_select_list_item *
new_select_list_item_builtin_const (enum e_sli type)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (type);
  return p;
}


struct s_select_list_item *
new_select_list_item_agg1 (enum e_sli type, char *aud, struct s_select_list_item *i)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (type);
  strcpy (p->data.s_select_list_item_data_u.agg_expr.aud, aud);
  p->data.s_select_list_item_data_u.agg_expr.expr = i;
  return p;
}


struct s_select_list_item *
new_select_list_item_op_sli (struct s_select_list_item *left, struct s_select_list_item *right, enum e_sli op)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (op);
  p->data.s_select_list_item_data_u.sli_expr.left = left;
  p->data.s_select_list_item_data_u.sli_expr.right = right;
  return p;
}

struct s_select_list_item *
new_select_list_item_op_slil (struct s_select_list_item *left, struct s_select_list_item_list *right, enum e_sli op)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (op);
  p->data.s_select_list_item_data_u.slil_expr.left = left;
  p->data.s_select_list_item_data_u.slil_expr.right_list = right;
  return p;
}

struct s_select_list_item *
new_select_list_item_op_expr (struct s_select_list_item *left, struct s_select_list_item *right, char *op)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_OP);
  p->data.s_select_list_item_data_u.complex_expr.left = left;
  p->data.s_select_list_item_data_u.complex_expr.right = right;
  strcpy (p->data.s_select_list_item_data_u.complex_expr.op, op);
  return p;
}

struct s_select_list_item *
new_select_list_item_op_between (char *not, struct s_select_list_item *v,
				 struct s_select_list_item *from, struct s_select_list_item *to, int not_between)
{
  struct s_select_list_item *p;
  if (not_between)
    {
      p = empty_select_list_item (E_SLI_NOT_BETWEEN);
    }
  else
    {
      p = empty_select_list_item (E_SLI_BETWEEN);
    }
  p->data.s_select_list_item_data_u.between_expr.val = v;
  p->data.s_select_list_item_data_u.between_expr.from = from;
  p->data.s_select_list_item_data_u.between_expr.to = to;
  return p;
}

struct s_select_list_item *
new_select_list_item_fcall (char *fname, struct s_select_list_item_list *params)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_FCALL);
  strcpy (p->data.s_select_list_item_data_u.fcall.functionname, fname);
  p->data.s_select_list_item_data_u.fcall.params = params;
  return p;
}



struct s_select_list_item *
new_select_list_item_builtin_fcall (enum e_sli type, struct s_select_list_item_list *params)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (type);
  p->data.s_select_list_item_data_u.builtin_fcall.params = params;
  return p;
}


struct s_select_list_item *
new_select_list_item_simple_expr (enum e_sli type, struct s_select_list_item *expr)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (type);
  p->data.s_select_list_item_data_u.expr = expr;
  return p;
}


struct s_select_list_item *
new_select_list_item_regex (enum e_sli type, struct s_select_list_item *val, struct s_select_list_item *regex, char *escape)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (type);
  p->data.s_select_list_item_data_u.regex.val = val;
  p->data.s_select_list_item_data_u.regex.regex = regex;
  strcpy (p->data.s_select_list_item_data_u.regex.escape, escape);
  return p;
}



struct s_select_list_item *
new_select_list_subquery (struct s_select *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_SUBQUERY);
  p->data.s_select_list_item_data_u.subquery = s;
  return p;
}

struct s_select_list_item *
new_select_list_query (struct s_select *s)
{
  struct s_select_list_item *p;
  p = empty_select_list_item (E_SLI_QUERY);
  p->data.s_select_list_item_data_u.subquery = s;
  return p;
}


struct s_select *
new_empty_select (void)
{
  struct s_select *p;
  p = acl_malloc2_With_Context (sizeof (struct s_select));
  p->modifier = 0;
  p->limit.start = -1;
  p->limit.end = -1;
  p->limit.offset = -1;
  p->bulk_into=0;
  p->ncolumns = 0;
  p->select_list = 0;
  p->first = 0;
  p->table_elements.tables.tables_len = 0;
  p->table_elements.tables.tables_val = 0;
  p->group_by = 0;
  p->having = 0;
  p->extra_statement = 0;
  p->list_of_items.list.list_len = 0;
  p->list_of_items.list.list_val = 0;
  p->where_clause = 0;
  p->next = 0;
  p->sf = 0;
  p->union_op = 0;
  p->into = 0;

  /* p->extra_statement = 0; */

  return p;
}



char *
fix_delete_update_columns (char *table, struct s_select_list_item *i)
{
// This is passed a where clause - so we need to go 
  struct s_select *select;
  char *s;
  //extern char current_upd_table[];
  select = new_empty_select ();
  select->select_list = new_select_list_item_list (new_select_list_item_literal ("1"));
  select->where_clause = i;
  select->first = A4GLSQLPARSE_new_tablename (table, 0);
  s = make_select_stmt_v2 (table, select, "");

  A4GL_free_select_stmt (select);
  s = strstr (s, "WHERE ") + 6;
  return strdup (s);
}



static char *
decode_month (char m1, char m2)
{
  static char buff[20];
  int m1i = -1;
  int m2i = -1;
  SPRINTF2 (buff, "%c%c", m1, m2);
  if (m1 >= '0' && m1 <= '9')
    {
      m1i = m1 - '0';
    }
  if (m2 >= '0' && m2 <= '9')
    {
      m2i = m2 - '0';
    }
  if (m1i >= 0 && m2i >= 0)
    {
      m1i = m1i * 10 + m2i;
      if (m1i < 1 || m1i > 12)
	return buff;		// Well - thats stuffed!
      strcpy (buff, A4GL_find_str_resource_int ("_MON", m1i));
    }
  return buff;
}

char *
get_select_list_item_list_ob (struct s_select *select, struct s_select_list_item_list *i)
{
  char *buff = 0;
  char *buff2;
  int a;
  if (i == 0)
    return strdup ("");
  for (a = 0; a < (int)(i->list.list_len); a++)
    {
      if (a)
	{
	  buff2 = get_select_list_item_ob (select, i->list.list_val[a]);
	  buff = make_sql_string_and_free (buff, acl_strdup_With_Context (","), buff2, NULL);
	}
      else
	{
	  buff = get_select_list_item_ob (select, i->list.list_val[a]);
	}
      if (buff == 0)
	{
	  A4GL_assertion (1, "SHould be set to something");
	}
    }
  return buff;
}



static char *
get_nl (void)
{
  if (nonewline)
    {
      return acl_strdup ("");
    }
  else
    {
      return acl_strdup ("\n");
    }
}


char *
get_select_list_item_list (struct s_select *select, struct s_select_list_item_list *i)
{
  char *buff = 0;
  char *buff2;
  int a;
  if (i == 0)
    return strdup ("");
  for (a = 0; a < (int)(i->list.list_len); a++)
    {
      if (a)
	{
	  buff2 = get_select_list_item (select, i->list.list_val[a]);
	  buff = make_sql_string_and_free (buff, acl_strdup_With_Context (","), buff2, NULL);
	}
      else
	{
	  buff = get_select_list_item (select, i->list.list_val[a]);
	}
      if (buff == 0)
	{
	  A4GL_assertion (1, "SHould be set to something");
	}
    }
  return buff;
}

char *
get_select_list_item_ob (struct s_select *select, struct s_select_list_item *p)
{
  char *s;
  //char *ptr;
  //int a;
  dont_set_for_single_table = 1;
  s = get_select_list_item (select, p);
  dont_set_for_single_table = 0;
  return s;

}

/* 
 * Some RDBMs (like Postgres) fail to LIKE with trailing spaces..
 * This function checks to see if TRIMSQLLIKEVAL is set - and if it is, will
 * remove the trailing spaces from the value so it can be 'LIKE'd like informix
 * 
*/
static char *
like_trim (char *s, int isLeft)
{

      if (A4GLSQLCV_check_requirement ("TRIMSQLLIKEVAR") && strcmp(s,"?")==0)
	{
	  static char buff[20000];
	  SPRINTF1 (buff, "TRIM(%s)", s);
	  return buff;
	}

      if (A4GLSQLCV_check_requirement ("RTRIMSQLLIKEVAR") && strcmp(s,"?")==0)
	{
	  static char buff[20000];
	  SPRINTF1 (buff, "RTRIM(%s)", s);
	  return buff;
	}



  if (isLeft)
    {

      if (A4GLSQLCV_check_requirement ("TRIMSQLLIKEVAL"))
	{
	  static char buff[20000];
	  SPRINTF1 (buff, "TRIM(%s)", s);
	  return buff;
	}

      if (A4GLSQLCV_check_requirement ("RTRIMSQLLIKEVAL"))
	{
	  static char buff[20000];
	  SPRINTF1 (buff, "RTRIM(%s)", s);
	  return buff;
	}
      return s;
    }


return s;

    



}




static char *convert_escape_str(char *ptr) {

	if (ptr==0) return ptr;
	if (strlen(ptr)==0) return ptr;
        if (!A4GLSQLCV_check_requirement ("DOUBLE_TO_SINGLE_QUOTES")) return ptr;


       if (ptr[8] == '\"')
          {
	static char buff[200];
	char *escape_str;
		strcpy(buff,ptr);
		escape_str=&ptr[8];
		buff[8]=0;

                escape_str = convstrsql (escape_str);
		strcat(buff,escape_str);
		ptr=buff;
              }
	return ptr;
}





int m_sli_variable_usage_as_string=0;

void set_sli_variable_usage_as_string(int n) {
	// Allows  a E_SLI_VARIABLE_USAGE to be output as a string
	// This is normally a *bad* thing - but we want to do it when dumping a CREATE PROCEDURE
	//
	// For all other usages - the VARIABLE_USAGE should have been replaced by a placeholder "?" and the
	// expression taken into a 'binding' to be used with the SQL...
	//
	// The argument used to be ignored and this set unconditionally to 1, so
	// clr_in_create_procedure() - which passes 0 - turned the mode ON instead
	// of off. One CREATE PROCEDURE anywhere in a module therefore left every
	// later statement rendering its variables into the SQL text rather than
	// binding them.
	m_sli_variable_usage_as_string=n;
}

static int sli_variable_usage_as_string(void) {
return m_sli_variable_usage_as_string;
}

char *
get_select_list_item (struct s_select *select, struct s_select_list_item *p)
{
  char *rval;
  char *rval2;
  rval = get_select_list_item_i (select, p);
  rval2 = acl_strdup_With_Context (A4GLSQLCV_check_expr (rval));
  acl_free_With_Context (rval);
  rval = rval2;

  if (p->sign == '-')
    {
      rval = make_sql_string_and_free (acl_strdup_With_Context (" -"), rval, NULL);
    }

  if (p->alias && strlen(p->alias ))
    {
      if (A4GLSQLCV_check_runtime_requirement ("COLUMN_ALIAS_AS"))
	{
	  rval = make_sql_string_and_free (rval, acl_strdup_With_Context (" AS "), acl_strdup_With_Context (p->alias), NULL);
	}
      else
	{
	  rval = make_sql_string_and_free (rval, acl_strdup_With_Context (" "), acl_strdup_With_Context (p->alias), NULL);
	}
    }
//printf("get_select_list_item->%s\n", rval);
  return rval;
}


static char *local_get_variable_usage_as_string (struct variable_usage *var_usage) {
        char buff[2000];

        //sprintf(buff, "%s",var_usage->variable_name);
        if (var_usage->subscripts.subscripts_len) {
                int a;
                strcat(buff, "[");
                for (a=0;a<(int)(var_usage->subscripts.subscripts_len);a++) {
                        if(a) strcat(buff, ",");
                        strcat(buff, local_expr_as_string_when_possible(var_usage->subscripts.subscripts_val[a]));
                }
                strcat(buff, "]");
        }
        if (var_usage->substrings_start.substrings_start) {
                strcat(buff, "[");
                strcat(buff, local_expr_as_string_when_possible(var_usage->substrings_start.substrings_start));
                if (var_usage->substrings_end.substrings_end) {
                        strcat(buff, ",");
                        strcat(buff, local_expr_as_string_when_possible(var_usage->substrings_end.substrings_end));
                }
                strcat(buff, "]");
        }
        if (var_usage->next) {
                char *ptr;
                strcat(buff,".");
                ptr=local_get_variable_usage_as_string(var_usage->next);
                strcat(buff, ptr);
                free(ptr);
        }

        return strdup(buff);
}

#define upshift a4gl_upshift
#define downshift A4GL_make_downshift
#include "../../compilers/4glc/expr_as_string_when_possible.c"


static char *
get_select_list_item_i (struct s_select *select, struct s_select_list_item *p)
{
  // This is the guts of this code!
  A4GL_assertion (p == 0, "No item...");
  if (p)
    {
#ifdef DEBUG
      A4GL_debug ("%d (%s)\n", p->data.type, get_sli_type (p->data.type));
#endif
    }

  switch (p->data.type)
    {
    case E_SLI_CHAR:
      A4GL_assertion (1, "Not used");
      /* FALLTHRU */

    case E_SLI_IBIND:
      return acl_strdup_With_Context (p->data.s_select_list_item_data_u.expression);

    case E_SLI_VARIABLE:
      return acl_strdup_With_Context (p->data.s_select_list_item_data_u.expression);



    case E_SLI_VARIABLE_USAGE:

	if (sli_variable_usage_as_string()) {
		return acl_strdup_With_Context(local_get_variable_usage_as_string(p->data.s_select_list_item_data_u.var_usage));
	}
      A4GL_assertion (1, "These should all have been removed by now...");
      return "";


    case E_SLI_VARIABLE_USAGE_IN_SELECT_LIST:
      A4GL_assertion (1, "These should all have been removed by now...");
      return "";

    case E_SLI_CAST_EXPR:
      return
	make_sql_string_and_free (kw_ob, get_select_list_item (select, p->data.s_select_list_item_data_u.casting.expr),
				  acl_strdup_With_Context ("::"), p->data.s_select_list_item_data_u.casting.datatype, kw_cb, NULL);

    case E_SLI_DATETIME:
      return acl_strdup_With_Context (p->data.s_select_list_item_data_u.expression);
    case E_SLI_INTERVAL:
      return acl_strdup_With_Context (p->data.s_select_list_item_data_u.expression);

    case E_SLI_COLUMN_NOT_TRANSFORMED:
#ifdef DEBUG
      A4GL_debug ("Not transformed : %s", p->data.s_select_list_item_data_u.expression);
#endif
      return acl_strdup_With_Context (p->data.s_select_list_item_data_u.expression);

    case E_SLI_OP: 
		{
			char *return_str;
			char *left;
			char *right;
			left= get_select_list_item (select, p->data.s_select_list_item_data_u.complex_expr.left);
			right=get_select_list_item (select, p->data.s_select_list_item_data_u.complex_expr.right);
			
      			return_str= make_sql_string_and_free (left, acl_strdup_With_Context (p->data.s_select_list_item_data_u.complex_expr.op), right, get_nl (), NULL);

			if (strcmp(return_str,"(1=1) AND (1=1)\n")==0) {
					acl_free(return_str);
					return acl_strdup_With_Context("(1=1)");
			} else {
				//printf("left='%s' right='%s'\n",left,right);
				return return_str;
			}


		}



    case E_SLI_JOIN:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.complex_expr.left),
				  acl_strdup_With_Context ("="), get_select_list_item (select,
										       p->
										       data.s_select_list_item_data_u.
										       complex_expr.right), get_nl (), NULL);


    case E_SLI_IN_VALUES:
      return make_sql_string_and_free (get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     slil_expr.left),
				       acl_strdup_With_Context (" IN ("),
				       get_select_list_item_list (select,
								  p->data.s_select_list_item_data_u.
								  slil_expr.right_list), acl_strdup_With_Context (")"), NULL);

    case E_SLI_NOT_IN_VALUES:
      return make_sql_string_and_free (get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     slil_expr.left),
				       acl_strdup_With_Context (" NOT IN ("),
				       get_select_list_item_list (select,
								  p->data.s_select_list_item_data_u.
								  slil_expr.right_list), acl_strdup_With_Context (")"), NULL);


    case E_SLI_IN_SELECT:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.complex_expr.left),
				  acl_strdup_With_Context (" IN ("),
				  get_select_list_item (select, p->data.s_select_list_item_data_u.complex_expr.right), kw_cb, NULL);

    case E_SLI_NOT_IN_SELECT:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.complex_expr.left),
				  acl_strdup_With_Context (" NOT IN ("),
				  get_select_list_item (select, p->data.s_select_list_item_data_u.complex_expr.right), kw_cb, NULL);

    case E_SLI_LITERAL:
      {
	char *ptr;
	ptr = p->data.s_select_list_item_data_u.expression;
	if (ptr[0] == '\"')
	  {
	    if (A4GLSQLCV_check_requirement ("DOUBLE_TO_SINGLE_QUOTES"))
	      {
		ptr = convstrsql (ptr);
	      }
	  }

        // 2023-04-18 Chad Lemmen <post@stansoft.org>
        // A generated construct where clause uses '' on an empty value
        // even on integer fields, as does Informix 4GL.
        // Postgres needs this to be keyword null.
	if (A4GLSQLCV_check_runtime_requirement ("EMPTY_QUOTE_TO_NULL"))
	  {
	    if (ptr[0] == '\'')
	      {
                if (ptr[1] == '\'') // It's an empty string
		  {
		    return acl_strdup_With_Context ("null");
		  }
	      }
	  }

	if (A4GLSQLCV_check_runtime_requirement ("DATE_STRING_TO_CAST_DATE"))
	  {
	    if (ptr[0] == '\'')
	      {
		char buff[256];
		if (isdigit (ptr[1]) &&
		    isdigit (ptr[2]) &&
		    ptr[3] == A4GL_get_dbdate_separator() &&
		    isdigit (ptr[4]) &&
		    isdigit (ptr[5]) &&
		    ptr[6] == A4GL_get_dbdate_separator() && isdigit (ptr[7]) && isdigit (ptr[8]) && isdigit (ptr[9]) && isdigit (ptr[10]))
		  {		// Well - it looks like a date..


		    SPRINTF1 (buff, "Cast(%s as DateTime)", ptr);
		    return acl_strdup_With_Context (buff);

		  }
	      }
	  }

	if (A4GLSQLCV_check_runtime_requirement ("DATE_STRING_TO_CAST_DMY"))
	  {
	    if (ptr[0] == '\'')
	      {
		char buff[256];
		if (isdigit (ptr[1]) &&
		    isdigit (ptr[2]) &&
		    ptr[3] == A4GL_get_dbdate_separator() &&
		    isdigit (ptr[4]) &&
		    isdigit (ptr[5]) &&
		    ptr[6] == A4GL_get_dbdate_separator() && isdigit (ptr[7]) && isdigit (ptr[8]) && isdigit (ptr[9]) && isdigit (ptr[10]))
		  {		// Well - it looks like a date..
		    char *dbdate;
		    dbdate = A4GL_get_dbdate ();
		    if (dbdate[0] == 'D' || dbdate[0] == 'd')
		      {
			SPRINTF7 (buff, "Cast('%c%c %s %c%c%c%c' as DateTime)",
				  ptr[1], ptr[2], decode_month (ptr[4], ptr[5]), ptr[7], ptr[8], ptr[9], ptr[10]);
			return acl_strdup_With_Context (buff);
		      }
		    else
		      {
			SPRINTF7 (buff, "Cast('%c%c %s %c%c%c%c' as DateTime)",
				  ptr[4], ptr[5], decode_month (ptr[1], ptr[2]), ptr[7], ptr[8], ptr[9], ptr[10]);
			return acl_strdup_With_Context (buff);
		      }

		  }
	      }
	  }

	if (A4GLSQLCV_check_runtime_requirement ("DATE_STRING_TO_YMD"))
	  {
	    if (ptr[0] == '\'')
	      {
		char buff[256];
		if (isdigit (ptr[1]) &&
		    isdigit (ptr[2]) &&
		    ptr[3] == A4GL_get_dbdate_separator() &&
		    isdigit (ptr[4]) &&
		    isdigit (ptr[5]) &&
		    ptr[6] == A4GL_get_dbdate_separator() && isdigit (ptr[7]) && isdigit (ptr[8]) && isdigit (ptr[9]) && isdigit (ptr[10]))
		  {		// Well - it looks like a date..
		    char *dbdate;
		    dbdate = A4GL_get_dbdate ();
		    if (dbdate[0] == 'D' || dbdate[0] == 'd')
		      {
			SPRINTF8 (buff, "'%c%c%c%c-%c%c-%c%c'", ptr[7], ptr[8], ptr[9], ptr[10], ptr[4], ptr[5], ptr[1], ptr[2]);
			return acl_strdup_With_Context (buff);
		      }
		    else
		      {
			SPRINTF8 (buff, "'%c%c%c%c-%c%c-%c%c'", ptr[7], ptr[8], ptr[9], ptr[10], ptr[1], ptr[2], ptr[4], ptr[5]);
			return acl_strdup_With_Context (buff);
		      }

		  }
	      }
	  }

	return acl_strdup_With_Context (ptr);
      }

    case E_SLI_REGEX_MATCHES:
      {
	char *p1;
	char *p2;
	p1 = get_select_list_item (select, p->data.s_select_list_item_data_u.regex.val);
	//printf("p1=%s\n", p1);
	p2 = get_select_list_item (select, p->data.s_select_list_item_data_u.regex.regex);
	//printf("p2=%s\n", p2);
	return make_sql_string_and_free (acl_strdup_With_Context (p1),
					 acl_strdup_With_Context (A4GLSQLCV_matches_string ("", p2,convert_escape_str(
											    p->data.s_select_list_item_data_u.
											    regex.escape))), NULL);
      }

    case E_SLI_REGEX_NOT_MATCHES:
      {
	char *p1;
	char *p2;
	p1 = get_select_list_item (select, p->data.s_select_list_item_data_u.regex.val);
	p2 = get_select_list_item (select, p->data.s_select_list_item_data_u.regex.regex);
	return make_sql_string_and_free (acl_strdup_With_Context (p1),
					 acl_strdup_With_Context (A4GLSQLCV_matches_string (" NOT ",
											    p2,convert_escape_str(
											    p->data.s_select_list_item_data_u.
											    regex.escape))), NULL);
      }
    case E_SLI_REGEX_LIKE:
      {
	char *p1;
	char *p2;
	p1 = get_select_list_item (select, p->data.s_select_list_item_data_u.regex.val);
	p2 = get_select_list_item (select, p->data.s_select_list_item_data_u.regex.regex);
	if (strlen (p->data.s_select_list_item_data_u.regex.escape))
	  {
	    return make_sql_string_and_free (acl_strdup_With_Context (like_trim (p1,1)), strdup (" LIKE "), strdup (p2),
					     acl_strdup_With_Context (like_trim(convert_escape_str(p->data.s_select_list_item_data_u.regex.escape),0)), NULL);
	  }
	else
	  {
	    return make_sql_string_and_free (acl_strdup_With_Context (like_trim (p1,1)), acl_strdup_With_Context (" LIKE "),
					     acl_strdup_With_Context (like_trim(p2,0)), NULL);
	  }
      }
    case E_SLI_REGEX_NOT_LIKE:
      {
	char *p1;
	char *p2;
	p1 = acl_strdup_With_Context (like_trim (get_select_list_item (select, p->data.s_select_list_item_data_u.regex.val),1));
	p2 = acl_strdup_With_Context (like_trim (get_select_list_item (select, p->data.s_select_list_item_data_u.regex.regex),0));
	if (strlen (p->data.s_select_list_item_data_u.regex.escape))
	  {
	    return make_sql_string_and_free (acl_strdup_With_Context (p1), acl_strdup_With_Context (" NOT LIKE "), p2,
					     acl_strdup_With_Context (convert_escape_str(p->data.s_select_list_item_data_u.regex.escape)), NULL);
	  }
	else
	  {
	    return make_sql_string_and_free (p1, acl_strdup_With_Context (" NOT LIKE "), p2, NULL);
	  }
      }
    case E_SLI_REGEX_ILIKE:
      {
	char *p1;
	char *p2;
	p1 = acl_strdup_With_Context (like_trim (get_select_list_item (select, p->data.s_select_list_item_data_u.regex.val),1));
	p2 = acl_strdup_With_Context (like_trim(get_select_list_item (select, p->data.s_select_list_item_data_u.regex.regex),0));
	if (strlen (p->data.s_select_list_item_data_u.regex.escape))
	  {
	    return make_sql_string_and_free (p1, acl_strdup_With_Context (" ILIKE "), p2,
					     acl_strdup_With_Context (convert_escape_str(p->data.s_select_list_item_data_u.regex.escape)), NULL);
	  }
	else
	  {
	    return make_sql_string_and_free (p1, acl_strdup_With_Context (" ILIKE "), p2, NULL);
	  }
      }
    case E_SLI_REGEX_NOT_ILIKE:
      {
	char *p1;
	char *p2;
	p1 = acl_strdup_With_Context (like_trim (get_select_list_item (select, p->data.s_select_list_item_data_u.regex.val),1));
	p2 = acl_strdup_With_Context (like_trim (get_select_list_item (select, p->data.s_select_list_item_data_u.regex.regex),0));
	if (strlen (p->data.s_select_list_item_data_u.regex.escape))
	  {
	    return make_sql_string_and_free (p1, acl_strdup_With_Context (" NOT ILIKE "), p2,
					     acl_strdup_With_Context (convert_escape_str(p->data.s_select_list_item_data_u.regex.escape)), NULL);
	  }
	else
	  {
	    return make_sql_string_and_free (p1, acl_strdup_With_Context (" NOT ILIKE "), p2, NULL);
	  }
      }

    case E_SLI_ISNULL:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" IS NULL"), NULL);
    case E_SLI_ISNOTNULL:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" IS NOT NULL"), NULL);
    case E_SLI_ASC:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" ASC"), NULL);
    case E_SLI_DESC:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" DESC"), NULL);
    case E_SLI_NOT:
      return make_sql_string_and_free (acl_strdup_With_Context ("NOT("),
				       get_select_list_item (select,
							     p->data.s_select_list_item_data_u.expr),
				       acl_strdup_With_Context (")"), NULL);
    case E_SLI_BRACKET_EXPR:
      {
	char *str;
	nonewline++;
	str = make_sql_string_and_free (acl_strdup_With_Context ("("),
					get_select_list_item (select, p->data.s_select_list_item_data_u.expr),
					acl_strdup_With_Context (")"), NULL);
	nonewline--;
	return str;
      }
    case E_SLI_UNITS_YEAR:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" UNITS YEAR"), NULL);
    case E_SLI_UNITS_MONTH:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" UNITS MONTH"), NULL);
    case E_SLI_UNITS_DAY:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" UNITS DAY"), NULL);
    case E_SLI_UNITS_HOUR:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr), acl_strdup_With_Context (" UNITS HOUR"), NULL);
    case E_SLI_UNITS_MINUTE:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr),
				  acl_strdup_With_Context (" UNITS MINUTE"), NULL);
    case E_SLI_UNITS_SECOND:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.expr),
				  acl_strdup_With_Context (" UNITS SECOND"), NULL);
    case E_SLI_BUILTIN_CONST_TRUE:
      return acl_strdup_With_Context (A4GLSQLCV_get_sqlconst ("TRUE"));
    case E_SLI_BUILTIN_CONST_FALSE:
      return acl_strdup_With_Context (A4GLSQLCV_get_sqlconst ("FALSE"));
    case E_SLI_BUILTIN_CONST_USER:
      return acl_strdup_With_Context (A4GLSQLCV_get_sqlconst ("USER"));
    case E_SLI_BUILTIN_CONST_TODAY:
      return acl_strdup_With_Context (A4GLSQLCV_get_sqlconst ("TODAY"));
    case E_SLI_BUILTIN_CONST_ROWID:
      return acl_strdup_With_Context (A4GLSQLCV_get_sqlconst ("ROWID"));
    case E_SLI_BUILTIN_CONST_TIME:
      return acl_strdup_With_Context (A4GLSQLCV_get_sqlconst ("TIME"));
    case E_SLI_BUILTIN_CONST_STAR:
      return acl_strdup_With_Context ("*");
    case E_SLI_BUILTIN_CONST_COUNT_STAR:
      return acl_strdup_With_Context ("COUNT *");
    case E_SLI_BUILTIN_CONST_CURRENT:
      return acl_strdup_With_Context ("CURRENT ");

    case E_SLI_BUILTIN_FUNC_YEAR:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("YEAR", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_FUNC_MONTH:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("MONTH", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_FUNC_DAY:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("DAY", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_FUNC_DOW:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("DOW", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_FUNC_WEEKDAY:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("WEEKDAY", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_FUNC_MDY:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("MDY", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_FUNC_DATE:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func ("DATE", params));
	acl_free_With_Context (params);
	return rval;
      }
    case E_SLI_BUILTIN_AGG_AVG:
      return make_sql_string_and_free (acl_strdup_With_Context ("AVG("),
				       acl_strdup_With_Context (p->data.s_select_list_item_data_u.agg_expr.aud),
				       get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     agg_expr.expr), acl_strdup_With_Context (")"), NULL);
    case E_SLI_BUILTIN_AGG_MAX:
      return make_sql_string_and_free (acl_strdup_With_Context ("MAX("),
				       acl_strdup_With_Context (p->data.s_select_list_item_data_u.agg_expr.aud),
				       get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     agg_expr.expr), acl_strdup_With_Context (")"), NULL);
    case E_SLI_BUILTIN_AGG_MIN:
      return make_sql_string_and_free (acl_strdup_With_Context ("MIN("),
				       acl_strdup_With_Context (p->data.s_select_list_item_data_u.agg_expr.aud),
				       get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     agg_expr.expr), acl_strdup_With_Context (")"), NULL);
    case E_SLI_BUILTIN_AGG_SUM:
      return make_sql_string_and_free (acl_strdup_With_Context ("SUM("),
				       acl_strdup_With_Context (p->data.s_select_list_item_data_u.agg_expr.aud),
				       get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     agg_expr.expr), acl_strdup_With_Context (")"), NULL);
    case E_SLI_BUILTIN_AGG_COUNT:
      return make_sql_string_and_free (acl_strdup_With_Context ("COUNT("),
				       acl_strdup_With_Context (p->data.s_select_list_item_data_u.agg_expr.aud),
				       get_select_list_item (select,
							     p->data.s_select_list_item_data_u.
							     agg_expr.expr), acl_strdup_With_Context (")"), NULL);

    case E_SLI_BETWEEN:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.between_expr.val),
				  acl_strdup_With_Context (" BETWEEN "),
				  get_select_list_item (select,
							p->data.s_select_list_item_data_u.
							between_expr.from),
				  acl_strdup_With_Context (" AND "),
				  get_select_list_item (select, p->data.s_select_list_item_data_u.between_expr.to), NULL);
    case E_SLI_NOT_BETWEEN:
      return
	make_sql_string_and_free (get_select_list_item
				  (select, p->data.s_select_list_item_data_u.between_expr.val),
				  acl_strdup_With_Context (" NOT BETWEEN "),
				  get_select_list_item (select,
							p->data.s_select_list_item_data_u.
							between_expr.from),
				  acl_strdup_With_Context (" AND "),
				  get_select_list_item (select, p->data.s_select_list_item_data_u.between_expr.to), NULL);


    case E_SLI_FCALL:
      {
	char *params;
	char *rval;
	params = get_select_list_item_list (select, p->data.s_select_list_item_data_u.fcall.params);

	rval = acl_strdup_With_Context (A4GLSQLCV_sql_func (p->data.s_select_list_item_data_u.fcall.functionname, params));
	/* free (params); */
	return rval;
      }
/*
      return make_sql_string_and_free (acl_strdup_With_Context (A4GLSQLCV_sql_func(p->data.s_select_list_item_data_u.fcall.fname)),
				       kw_ob,
				       get_select_list_item_list (select,
								  p->data.s_select_list_item_data_u.
								  fcall.
								  params),
				       kw_cb, 0);
				       	*/


    case E_SLI_EXTEND:
      return
	strdup (A4GLSQLCV_make_dtime_extend
		(get_select_list_item (select, p->data.s_select_list_item_data_u.extend.expr),
		 p->data.s_select_list_item_data_u.extend.from, p->data.s_select_list_item_data_u.extend.to, 1));
/*
      return make_sql_string_and_free (acl_strdup_With_Context ("EXTEND ("),
				       get_select_list_item (select, p->data.s_select_list_item_data_u.extend.  expr),
				       acl_strdup_With_Context (","), 
					acl_strdup_With_Context(p->data.s_select_list_item_data_u.extend.from),
				       acl_strdup_With_Context (" TO "),
				       acl_strdup_With_Context (p->data.s_select_list_item_data_u.extend.to), kw_cb,
				       NULL);
*/

    case E_SLI_QUERY_PLACEHOLDER:
      if (A4GL_isyes (acl_getenv ("DOING_CM")))
	{
	  return acl_strdup_With_Context ("?@@PARAM@@?");
	  //      @param_NNNN
	}
      else
	{
	  return acl_strdup_With_Context ("?");
	}

    case E_SLI_COLUMN:
      {
	char *rval;
	char buff[50] = "";

	if (p->data.s_select_list_item_data_u.column.subscript.i0 >= 1)
	  {
	    rval = acl_strdup_With_Context (A4GLSQLCV_make_substr (A4GLSQLCV_check_colname_alias
								   (p->data.s_select_list_item_data_u.column.tabname,
								    find_tabname_for_alias (select,
											    p->data.s_select_list_item_data_u.
											    column.tabname),
								    p->data.s_select_list_item_data_u.column.colname),
								   p->data.s_select_list_item_data_u.column.subscript.i0,
								   p->data.s_select_list_item_data_u.column.subscript.i1,
								   p->data.s_select_list_item_data_u.column.subscript.i2));
#ifdef DEBUG
	    A4GL_debug ("returning %s\n", rval);
#endif
	    //ADDMAP("UseColumn",rval);

	    return rval;
	  }
	A4GL_assertion (p->data.s_select_list_item_data_u.column.colname == 0, "Column name was null pointer");

	if (p->data.s_select_list_item_data_u.column.tabname && strlen(p->data.s_select_list_item_data_u.column.tabname))
	  {
	    char *orig;
	    char *rval;
	    orig = find_tabname_for_alias (select, p->data.s_select_list_item_data_u.column.tabname);
	    rval =
	      acl_strdup_With_Context (A4GLSQLCV_check_colname_alias
				       (p->data.s_select_list_item_data_u.column.tabname, orig,
					p->data.s_select_list_item_data_u.column.colname));
#ifdef DEBUG
	    A4GL_debug ("returning %s\n", rval);
#endif
	    //ADDMAP("UseColumn",rval);
	    return rval;
	  }


	if (select && A4GLSQLCV_check_runtime_requirement("SETTABLEFORCOL"))
	  {
	    if (select->table_elements.tables.tables_len == 1)
	      {

		if (A4GL_has_column
		    (select->table_elements.tables.tables_val[0].tabname, p->data.s_select_list_item_data_u.column.colname))
		  {
		    char *t;
		    if (select->table_elements.tables.tables_val[0].alias && strlen(select->table_elements.tables.tables_val[0].alias))
		      {
			t = select->table_elements.tables.tables_val[0].alias;
		      }
		    else
		      {
			t = select->table_elements.tables.tables_val[0].tabname;
		      }
#ifdef DEBUG
		    A4GL_debug ("t=%s", t);
#endif
		    rval = acl_strdup_With_Context (A4GLSQLCV_check_colname (t, p->data.s_select_list_item_data_u.column.colname));
#ifdef DEBUG
		    A4GL_debug ("returning %s\n", rval);
#endif
		    //ADDMAP("UseColumn",rval);
		    return rval;
		  }
	      }
	  }


	rval =
	  make_sql_string_and_free (acl_strdup_With_Context (p->data.s_select_list_item_data_u.column.colname),
				    acl_strdup_With_Context (buff), NULL);
#ifdef DEBUG
	A4GL_debug ("returning %s\n", rval);
#endif
	//ADDMAP("UseColumn",rval);
	return rval;
      }


    case E_SLI_VAR_REPLACE:
      {
	char buff[256];
	SPRINTF1 (buff, "@@VARIABLE[%s]@@", p->data.s_select_list_item_data_u.expression);
	return strdup (buff);
      }




    case E_SLI_COLUMN_ORDERBY:
      {
	//char buff[50] = "";
	int a;
//A4GL_pause_execution();
	if (p->data.s_select_list_item_data_u.column.subscript.i0 >= 1)
	  {
		char *rval;

	    A4GL_assertion (p->data.s_select_list_item_data_u.column.colname == 0, "Order by subscript not handled");


	    rval = acl_strdup_With_Context (A4GLSQLCV_make_substr (A4GLSQLCV_check_colname_alias
								   (p->data.s_select_list_item_data_u.column.tabname,
								    find_tabname_for_alias (select, p->data.s_select_list_item_data_u.column.tabname),
								    p->data.s_select_list_item_data_u.column.colname),
								   p->data.s_select_list_item_data_u.column.subscript.i0,
								   p->data.s_select_list_item_data_u.column.subscript.i1,
								   p->data.s_select_list_item_data_u.column.subscript.i2));

	return acl_strdup_With_Context(rval);
	  }


	if (p->data.s_select_list_item_data_u.column.tabname && strlen(p->data.s_select_list_item_data_u.column.tabname ))
	  {
	    char *orig;
	    orig = find_tabname_for_alias (select, p->data.s_select_list_item_data_u.column.tabname);
	    return acl_strdup_With_Context (A4GLSQLCV_check_colname_alias (p->data.s_select_list_item_data_u.column.tabname, orig, p->data.s_select_list_item_data_u.column.colname));
	  }
	if (select)
	  {
	    for (a = 0; a < (int)(select->select_list->list.list_len); a++)
	      {
		// Do we match to an alias ?
		if (select->select_list->list.list_val[a]->alias)
		  {
		    if (strcmp
			(select->select_list->list.list_val[a]->alias, p->data.s_select_list_item_data_u.column.colname) == 0)
		      {
			return
			  make_sql_string_and_free (acl_strdup_With_Context
						    (p->data.s_select_list_item_data_u.column.colname), NULL);
		      }
		  }
	      }

		/*
	    if (select->table_elements.tables.tables_len == 1)
	      {
		if (A4GL_has_column
		    (select->table_elements.tables.tables_val[0].tabname, p->data.s_select_list_item_data_u.column.colname))
		  {

		    if (select->table_elements.tables.tables_val[0].alias && strlen(select->table_elements.tables.tables_val[0].alias))
		      {
			return
			  acl_strdup_With_Context (A4GLSQLCV_check_colname_alias
						   (select->table_elements.tables.tables_val[0].alias,
						    select->table_elements.tables.tables_val[0].tabname,
						    p->data.s_select_list_item_data_u.column.colname));
		      }
		    else
		      {
			return
			  acl_strdup_With_Context (A4GLSQLCV_check_colname
						   (select->table_elements.tables.tables_val[0].tabname,
						    p->data.s_select_list_item_data_u.column.colname));
		      }
		  }
	      }
		*/




	  }

	return make_sql_string_and_free (acl_strdup_With_Context (p->data.s_select_list_item_data_u.column.colname), NULL);
      }

    case E_SLI_BUILTIN_CONST_NULL:
      return acl_strdup ("NULL");
      break;

    case E_SLI_CASE:
      return
	make_sql_string_and_free (acl_strdup_With_Context (A4GLSQLCV_make_case
							   (select, &p->data.s_select_list_item_data_u.sqlcase)), NULL);

    case E_SLI_CASE_ELEMENT:
      A4GL_assertion (1, "Elements shouldn't be printed in isolation...");
      return "";

    case E_SLI_SUBQUERY:
      return make_select_stmt_v2 (0, p->data.s_select_list_item_data_u.subquery, "");


    case E_SLI_SUBQUERY_EXPRESSION:
      switch (p->data.s_select_list_item_data_u.sq_expression.type)
	{
	case E_SQE_DONT_CARE:
	  return make_sql_string_and_free (kw_ob,
					   get_select_list_item (select,
								 p->data.s_select_list_item_data_u.sq_expression.sq), kw_cb, NULL);
	case E_SQE_EXISTS:
	  return make_sql_string_and_free (acl_strdup_With_Context ("EXISTS ("),
					   get_select_list_item (select,
								 p->data.s_select_list_item_data_u.sq_expression.sq), kw_cb, NULL);

	case E_SQE_NOT_EXISTS:
	  return make_sql_string_and_free (acl_strdup_With_Context ("NOT EXISTS ("),
					   get_select_list_item (select,
								 p->data.s_select_list_item_data_u.sq_expression.sq), kw_cb, NULL);
	case E_SQE_ALL:
	  return make_sql_string_and_free (acl_strdup_With_Context ("ALL ("),
					   get_select_list_item (select,
								 p->data.s_select_list_item_data_u.sq_expression.sq), kw_cb, NULL);
	case E_SQE_ANY:
	  return make_sql_string_and_free (acl_strdup_With_Context ("ANY ("),
					   get_select_list_item (select,
								 p->data.s_select_list_item_data_u.sq_expression.sq), kw_cb, NULL);
	case E_SQE_SOME:
	  return make_sql_string_and_free (acl_strdup_With_Context ("SOME ("),
					   get_select_list_item (select,
								 p->data.s_select_list_item_data_u.sq_expression.sq), kw_cb, NULL);


	}
      A4GL_assertion (1, "Unhandled subquery expression type");
      break;

    case E_SLI_QUERY:
      A4GL_assertion (1, "Shouldnt use E_SLI_QUERY here");
      break;

    case E_SLI_VARIABLE_USAGE_LIST:
      A4GL_assertion (1,
		      "Should not get E_SLI_VARIABLE_USAGE_LIST - use the 'rationalize_select_list_item_list' function to flatten the list first");
      break;

    }
  A4GL_assertion (1, "Shouldn't happen...");
  return "BADCOL";
}



char *
make_table_expression (struct s_select *select)
{
  char buff[20000];
  char buff_from[20000];
  //char into_temp[256];
  //char **select_cols;
  //int a;
  strcpy (buff, "");

  A4GLSQLPARSE_from_clause_collect_tables (select, select->first, &select->table_elements);
  preprocess_sql_statement (select);
  A4GLSQLPARSE_from_clause (select, select->first, buff_from, &select->table_elements);


  strcat (buff, buff_from);
  if (select->modifier)
    {
      if (strlen (select->modifier))
	A4GL_assertion (1, "Not expecting a modifier");
    }

  A4GL_assertion (select->having != 0, "Not expecting a HAVING");
  A4GL_assertion (select->group_by != 0, "Not expecting a GROUP BY");
  A4GL_assertion (select->sf != 0, "Not expecting and INTO TEMP or ORDER BY");
  A4GL_assertion (select->next != 0, "Not expecting a UNION");

  if (select->where_clause)
    {
      char *ptr;
      ptr = get_select_list_item (select, select->where_clause);
      strcat (buff, " WHERE ");
      strcat (buff, ptr);
      acl_free_With_Context (ptr);
    }

  return acl_strdup_With_Context (buff);
}


void
make_list_in_subselect_stmt (struct s_select *orig, struct s_select *next)
{
  int a;
  for (a = 0; a < (int)(orig->table_elements.tables.tables_len); a++)
    {
      A4GLSQLPARSE_add_table_to_table_list (&next->table_elements,
					    orig->table_elements.tables.tables_val[a].
					    tabname, orig->table_elements.tables.tables_val[a].alias);
    }
  make_list_item_list_from_select_stmt (orig, next);
}





char *
find_table (struct s_select *select, struct s_select_list_item *i)
{
  int a;
  //char *colname;
  A4GL_assertion (i->data.type != E_SLI_COLUMN, "Expecting a column...");


  if (i->data.s_select_list_item_data_u.column.tabname == 0)
    {
      // Need to look into the database to see what tables contain this column
      // from our list of candidate tables....
    }


  if (i->data.s_select_list_item_data_u.column.tabname != 0)
    {
      for (a = 0; a < (int)(select->table_elements.tables.tables_len); a++)
	{
	  if (select->table_elements.tables.tables_val[a].alias && strlen(select->table_elements.tables.tables_val[a].alias))
	    {
	      A4GL_assertion (i->data.s_select_list_item_data_u.column.tabname == 0, "tabname shouldn't be null");

	      if (A4GL_aubit_strcasecmp
		  (select->table_elements.tables.tables_val[a].alias, i->data.s_select_list_item_data_u.column.tabname) == 0)
		{
		  return select->table_elements.tables.tables_val[a].tabname;
		}
	    }
	  if (A4GL_aubit_strcasecmp
	      (select->table_elements.tables.tables_val[a].tabname, i->data.s_select_list_item_data_u.column.tabname) == 0)
	    {
	      return select->table_elements.tables.tables_val[a].tabname;
	    }
	  else
	    {
	      char *tabptr;
	      tabptr = index (select->table_elements.tables.tables_val[a].tabname, '.');
	      if (tabptr && A4GL_aubit_strcasecmp (tabptr + 1, i->data.s_select_list_item_data_u.column.tabname) == 0)
		{
		  return select->table_elements.tables.tables_val[a].tabname;
// ?                return tabptr+1;
		}
	    }
	}

      if (A4GL_isyes (acl_getenv ("SHOW_WARNING")))
	{
	  if (set_sql_lineno > 0)
	    {
	      FPRINTF (stderr, "Can't find table %s in FROM clause @ line %d\n", i->data.s_select_list_item_data_u.column.tabname,
		       set_sql_lineno);
	    }
	  else
	    {
	      FPRINTF (stderr, "Can't find table %s in FROM clause\n", i->data.s_select_list_item_data_u.column.tabname);
	    }
	}
      return i->data.s_select_list_item_data_u.column.tabname;
    }
  return "";
}



void
make_list_item_list_from_select_stmt (struct s_select *parent_stmt, struct s_select *select)
{
  int a;

  if (select == NULL)
    return;
  if (select->select_list == 0)
    return;

  for (a = 0; a < (int)(select->select_list->list.list_len); a++)
    {
      make_list_item_list_from_select (select, select->select_list->list.list_val[a]);
    }

  make_list_item_list_from_select (select, select->where_clause);

  add_table_conditions_to_select(select,select->first) ;

  make_list_item_list_from_select_list (select, select->group_by);
  make_list_item_list_from_select (select, select->having);
  if (select->next)
    {
      make_list_item_list_from_select_stmt (select, select->next);
    }

  if (select->list_of_items.list.list_len && parent_stmt)
    {
      for (a = 0; a < (int)(select->list_of_items.list.list_len); a++)
	{
	  add_select_list_item_list_once (&parent_stmt->list_of_items, select->list_of_items.list.list_val[a]);
	}
    }
}



/* Flatten a select_list_item_list - if it contains any lists itself */
s_select_list_item_list *
rationalize_select_list_item_list (s_select_list_item_list * old)
{
  struct s_select_list_item_list *n;
  int a;
  n = new_select_list_item_list (NULL);
  for (a = 0; a < (int)(old->list.list_len); a++)
    {
      if (old->list.list_val[a]->data.type != E_SLI_VARIABLE_USAGE_LIST)
	{
	  add_select_list_item_list (n, old->list.list_val[a]);
	}
      else
	{
	  int b;
	  struct s_select_list_item_list *newlist;
	  newlist = rationalize_select_list_item_list (old->list.list_val[a]->data.s_select_list_item_data_u.var_usage_list);
	  for (b = 0; b < (int)(newlist->list.list_len); b++)
	    {
	      add_select_list_item_list (n, newlist->list.list_val[b]);
	    }
	}
    }
  return n;
}



static char *guess_table(struct s_select * select, struct s_select_list_item *col) {
int a;
char *colname;
	colname=get_select_list_item(select, col);
//printf("Guessing for %s\n",colname);
	      if (select->table_elements.tables.tables_len == 1)
		{
		  return select->table_elements.tables.tables_val[0].tabname;
		}

	for (a=0;a< (int)(select->table_elements.tables.tables_len);a++) {
		//printf("Looking in %s for %s\n", select->table_elements.tables.tables_val[a].tabname,colname);
		if (A4GL_has_column( select->table_elements.tables.tables_val[a].tabname, colname)) return  select->table_elements.tables.tables_val[a].tabname;
	}

if (acl_getenv_not_set_as_0("SYSCOLFILE")) {
	FILE *f;
	f=fopen(acl_getenv_not_set_as_0("SYSCOLFILE"),"r");
	if (f)  {
		static char buff[300];

		while (1) {
			char *ptr;
			if (feof(f)) break;
			fgets(buff,200,f);
			ptr=strchr(buff,'|');

			if (ptr) {
				char *p2;
				*ptr=0;
				ptr++;
				p2=strchr(ptr,'|');
				if (p2) *p2=0;
				if (strcmp(ptr,colname)==0) {
			printf("--->%s\n",buff);
					fclose(f);
					return buff;
				}
			}
		}

		fclose(f);
	}
}
return "";
}


void
preprocess_sql_statement (struct s_select *select)
{
  int a;
  struct s_select_list_item *p;
  struct s_select_list_item *pnew;
  struct s_select_list_item_list *n;
  int expand_many;
int setTableNamesIfMissing=0;
//
// Lets collect all our expressions in one place....
//
//
  if (select->table_elements.tables.tables_len == 0 && select->table_elements.tables.tables_val == 0)
    {
      A4GLSQLPARSE_from_clause_collect_tables (select, select->first, &select->table_elements);
    }

  if (A4GLSQLCV_check_runtime_requirement("SETTABLEFORCOL")) { //@ENV SETTABLEFORCOL - set the table for a column where possible
		setTableNamesIfMissing=1;
	}


  if (A4GLSQLCV_check_runtime_requirement ("EXPAND_COLUMNS") || A4GL_isyes(acl_getenv("EXPAND_COLUMNS")) || A4GL_isyes (acl_getenv ("MAP4GL")))
    {
      expand_many = 0;
		
      for (a = 0; a < (int)(select->select_list->list.list_len); a++)
	{
	  p = select->select_list->list.list_val[a];
	  if (select->select_list->list.list_val[a]->data.type == E_SLI_BUILTIN_CONST_STAR)
	    {
	      char *tname;
	      if (select->table_elements.tables.tables_len == 1)
		{
		  tname = select->table_elements.tables.tables_val[0].tabname;
		  select->select_list->list.list_val[a] = new_select_list_item_col (acl_strdup_With_Context (tname), "*", 0);
		}
	      else
		{
		  expand_many = 1;
		}
	    }
	}


      if (expand_many)
	{
	  n = new_select_list_item_list (0);

	  for (a = 0; a < (int)(select->select_list->list.list_len); a++)
	    {

	      p = select->select_list->list.list_val[a];

	      if (select->select_list->list.list_val[a]->data.type == E_SLI_BUILTIN_CONST_STAR)
		{
		  char *tname;
		  int b;
		  for (b = 0; b < (int)(select->table_elements.tables.tables_len); b++)
		    {
		      if (select->table_elements.tables.tables_val[b].alias && strlen(select->table_elements.tables.tables_val[b].alias))
			{
			  tname = select->table_elements.tables.tables_val[b].alias;
			}
		      else
			{
			  tname = select->table_elements.tables.tables_val[b].tabname;
			}
		      A4GL_assertion (tname == 0, "No tablename?");
		      p = new_select_list_item_col (tname, "*", 0);
		      add_select_list_item_list (n, p);
		    }
		}
	      else
		{
		  add_select_list_item_list (n, p);
		  continue;
		}
	    }
	  select->select_list = n;
	}


      n = new_select_list_item_list (0);


      for (a = 0; a < (int)(select->select_list->list.list_len); a++)
	{
	  p = select->select_list->list.list_val[a];

	  if (p->data.type == E_SLI_COLUMN)
	    {
	      if (strcmp (p->data.s_select_list_item_data_u.column.colname, "*") != 0)
		{
		  add_select_list_item_list (n, p);
		  continue;
		}
	      else
		{
		  int isize = 0;
		  int idtype = 0;
		  char colname[256] = "";
		  int rval;
		  char *ccol = 0;
		  char *tname;
		  int need_end_columns = 0;

		  if (strcmp (p->data.s_select_list_item_data_u.column.tabname, "") == 0)
		    {
		      if (A4GL_isyes (acl_getenv ("SHOW_WARNING")))
			{
			  PRINTF ("No tabname - got %d tables...\n", select->table_elements.tables.tables_len);
			}
		      if (select->table_elements.tables.tables_len == 1 && !dont_set_for_single_table)	// A
			{
			  if (setTableNamesIfMissing) {
			  	p->data.s_select_list_item_data_u.column.tabname = select->table_elements.tables.tables_val[0].tabname;
			 }
			}
		    }

		  if (strcmp (p->data.s_select_list_item_data_u.column.tabname, "") == 0)
		    {
		      if (A4GL_isyes (acl_getenv ("SHOW_WARNING")))
			{
			  PRINTF ("WARNING: No table specified for expansion - column expansion not possible\n");
			}
		      add_select_list_item_list (n, p);
		      continue;
		    }

		  tname = find_tabname_for_alias (select, p->data.s_select_list_item_data_u.column.tabname);

		  rval = A4GLSQL_get_columns (tname, colname, &idtype, &isize);

		  if (rval == 0)
		    {		//
		      if (A4GL_isyes (acl_getenv ("SHOW_WARNING")))
			{
			  FPRINTF (stderr, "WARNING: Unable to locate %s in the database - column expansion not possible\n", tname);
			}
//                      A4GL_set_status(0,0);

		      add_select_list_item_list (n, p);
		      continue;
		    }
		  need_end_columns = 1;

		  while (1)
		    {
		      colname[0] = 0;
		      ccol = 0;
		      rval = A4GLSQL_next_column (&ccol, &idtype, &isize);
		      if (rval == 0)
			{
			  break;
			}
		      A4GL_trim (ccol);
		      if (is_fake_rowid_column (ccol))
			{
			  continue;
			}

		      pnew = new_select_list_item_col (p->data.s_select_list_item_data_u.column.tabname, ccol, 0);
		      add_select_list_item_list (n, pnew);
		    }
		  if (need_end_columns)
		    A4GLSQL_end_get_columns ();
		  continue;
		}
	    }

	  if (p->data.type == E_SLI_COLUMN_NOT_TRANSFORMED)
	    {
	      add_select_list_item_list (n, p);
	      continue;
	    }

	  add_select_list_item_list (n, p);
	}
      select->select_list = n;
    }

  make_list_item_list_from_select_stmt (0, select);

/*
  for (a = 0; a < select->select_list->list.list_len; a++)
    {
      make_list_item_list_from_select (select, select->select_list->list.list_val[a]);
    }
  make_list_item_list_from_select (select, select->where_clause);
  make_list_item_list_from_select_list (select, select->group_by);
  make_list_item_list_from_select (select, select->having);
*/

// 
#ifdef DEBUG
  A4GL_debug ("That appears to have %d elements", select->list_of_items.list.list_len);
#endif
  for (a = 0; a < (int)(select->list_of_items.list.list_len); a++)
    {
      p = select->list_of_items.list.list_val[a];
#ifdef DEBUG
      A4GL_debug ("%d %d - %s\n", a, p->data.type, get_sli_type (p->data.type));
#endif
      if (p->data.type == E_SLI_COLUMN)
	{
	  int b;
	  if (p->data.s_select_list_item_data_u.column.tabname == 0 && setTableNamesIfMissing)
	    {
	      int nelements;
	      char *t = 0;
	      int matches = 0;
	      nelements = select->table_elements.tables.tables_len;
#ifdef DEBUG
	      A4GL_debug ("No tabname for column : %s %d\n",
			  p->data.s_select_list_item_data_u.column.colname, select->table_elements.tables.tables_len);
#endif
	      for (b = nelements - 1; b >= 0; b--)
		{
#ifdef DEBUG
		  A4GL_debug ("Looking in %s\n", select->table_elements.tables.tables_val[b].tabname);
#endif
		  if (A4GLSQLCV_check_requirement ("NEVER_CONVERT"))
		    {
		      // Do nothing...
		    }
		  else
		    {
		      if (A4GL_has_column
			  (select->table_elements.tables.tables_val[b].tabname, p->data.s_select_list_item_data_u.column.colname))
			{
#ifdef DEBUG
			  A4GL_debug ("select->table_elements.tables.tables_val[b].tabname=%s has columns %s",
				      select->table_elements.tables.tables_val[b].tabname,
				      p->data.s_select_list_item_data_u.column.colname);
#endif
			  matches++;
			  if (matches == 1)
			    {

			      t = select->table_elements.tables.tables_val[b].alias;
				if (t) { if (strlen(select->table_elements.tables.tables_val[b].alias)==0) t=0; }
			      if (!t)
				{

				  t = select->table_elements.tables.tables_val[b].tabname;
				}
#ifdef DEBUG
			      A4GL_debug ("table set to %s", t);
#endif
			    }
			  else
			    {
			      t = 0;
			    }
			}
		      else
			{
			  if (has_columns_cnt == 0)
			    {	// Table didn't exist - maybe its a temp table
			      // if it is - it could have any columns - so we'll assume it can match..
			      matches = 99999;	// Lots and lots...
			    }

			}

		    }
		}

	      if (matches == 1)
		{
#ifdef DEBUG
		  A4GL_debug ("Setting to %s\n", t);
#endif
		if (setTableNamesIfMissing) {
		  p->data.s_select_list_item_data_u.column.tabname = acl_strdup_With_Context (t);
		}
		  break;
		}
	      else
		{
#ifdef DEBUG
		  A4GL_debug ("No table for column %s\n", p->data.s_select_list_item_data_u.column.colname);
#endif
		  p->data.s_select_list_item_data_u.column.tabname = 0;
		}
	    }

	  if (p->data.s_select_list_item_data_u.column.tabname == 0 && 0)
	    {
#ifdef DEBUG
	      A4GL_debug ("Unknown column : %s\n", p->data.s_select_list_item_data_u.column.colname);
#endif

	      if (select->table_elements.tables.tables_len == 1)
		{
		  char *t = "Unknown";
		  t = select->table_elements.tables.tables_val[0].alias;
				if (t) { if (strlen(select->table_elements.tables.tables_val[0].alias)==0) t=0; }
		  if (t == 0)
		    {
		      t = select->table_elements.tables.tables_val[0].tabname;
		    }

		  p->data.s_select_list_item_data_u.column.tabname = acl_strdup_With_Context (t);
#ifdef DEBUG
		  A4GL_debug ("   But as we only have one table - guessing its %s\n", t);
#endif
		}


	    }
	  else
	    {
#ifdef DEBUG
	if (p->data.s_select_list_item_data_u.column.tabname!=0) {
	      A4GL_debug ("<%s>.<%s>", p->data.s_select_list_item_data_u.column.tabname,
			  p->data.s_select_list_item_data_u.column.colname);
	} else {
	      A4GL_debug ("<NULL>.<%s>", p->data.s_select_list_item_data_u.column.colname);
	}
#endif
	    }
	}



      if (p->data.type == E_SLI_COLUMN_NOT_TRANSFORMED)
	{
#ifdef DEBUG
	  A4GL_debug ("    Untransformed : %s\n", p->data.s_select_list_item_data_u.expression);
#endif
	}
      if (p->data.type == E_SLI_OP)
	{
#ifdef DEBUG
	  A4GL_debug ("    OP=%s\n", p->data.s_select_list_item_data_u.complex_expr.op);
#endif
	}
    }

#ifdef DEBUG
  A4GL_debug ("Done1");
#endif

  for (a = 0; a < (int)(select->list_of_items.list.list_len); a++)
    {
      p = select->list_of_items.list.list_val[a];
      if (p->data.type == E_SLI_OP)
	{
	  if (strcmp (p->data.s_select_list_item_data_u.complex_expr.op, "=") == 0)
	    {			// Possible join...
	      if (p->data.s_select_list_item_data_u.complex_expr.left->data.type == E_SLI_COLUMN
		  && p->data.s_select_list_item_data_u.complex_expr.right->data.type == E_SLI_COLUMN)
		{
		  char *lt;
		  char *rt;
		  struct s_select_list_item *l;
		  struct s_select_list_item *r;
		  l = p->data.s_select_list_item_data_u.complex_expr.left;
		  r = p->data.s_select_list_item_data_u.complex_expr.right;
		  // Looks like a join....
		  p->data.type = E_SLI_JOIN;


		  lt = find_table (select, l);
		  rt = find_table (select, r);
		if (A4GL_isyes(acl_getenv("LOGJOINS"))) {
		if (strlen(lt)==0) {
			lt=guess_table(select,l);
			if (strlen(lt)==0) { lt="unknown"; }
		}
		if (strlen(rt)==0) {
			rt=guess_table(select,r);
			if (strlen(rt)==0) { rt="unknown"; }
		}

A4GL_pause_execution();
		if (strlen(lt) && strlen(rt)) {
			FILE *f;
			f=fopen("/tmp/joins","a");
			if (f) {
			char *lc;
			char *rc;
			rc=get_select_list_item (select, p->data.s_select_list_item_data_u.complex_expr.right);
			lc=get_select_list_item (select, p->data.s_select_list_item_data_u.complex_expr.left);

			if (strcmp(lt,rt)) {
				if (strchr(rc,'.')) {
					rc=strchr(rc,'.')+1;
				}
					fprintf(f,"%s|%s|", rt, rc);

				if (strchr(lc,'.')) { 
					lc=strchr(lc,'.')+1;
				}
				fprintf(f,"%s|%s\n", lt, lc);
			
			} else {
				if (strchr(rc,'.')) { rc=strchr(rc,'.')+1; }
				if (strchr(lc,'.')) { rc=strchr(lc,'.')+1; }
				fprintf(f,"%s|%s|", lt, lc);
				fprintf(f,"%s|%s\n", rt, rc);
			}
			fclose(f);
			}
		}

		}
		}
	    }
	}
    }
}



char *
find_tabname_for_alias (struct s_select *select, char *alias)
{
  int a;

  if (alias == 0)
    return 0;

  if (!select)
    return alias;

  if (select->table_elements.tables.tables_len == 1)
    {
      if (select->table_elements.tables.tables_val[0].alias && strlen(select->table_elements.tables.tables_val[0].alias))
	{
	  if (A4GL_aubit_strcasecmp (alias, select->table_elements.tables.tables_val[0].alias) == 0)
	    {
	      return select->table_elements.tables.tables_val[0].tabname;
	    }
	}
      return alias;
    }
  for (a = 0; a < (int)(select->table_elements.tables.tables_len); a++)
    {
      if (select->table_elements.tables.tables_val[a].alias && strlen(select->table_elements.tables.tables_val[a].alias))
	{
	  if (A4GL_aubit_strcasecmp (alias, select->table_elements.tables.tables_val[a].alias) == 0)
	    {
	      return select->table_elements.tables.tables_val[a].tabname;
	    }
	}
    }
  return alias;
}


char *
make_select_stmt_v2 (char *c_upd_or_del, struct s_select *select, char *into_portion)
{
  char buff[40000];
  char buff_from[20000];
  char into_temp[25600];
  int a;

  A4GLSQLPARSE_from_clause_collect_tables (select, select->first, &select->table_elements);
  if (c_upd_or_del)
    {
      if (strlen (c_upd_or_del))
	{
	  A4GLSQLPARSE_add_table_to_table_list (&select->table_elements, c_upd_or_del, 0);
	}
    }
  preprocess_sql_statement (select);
  A4GLSQLPARSE_from_clause (select, select->first, buff_from, &select->table_elements);


#ifdef DEBUG
  A4GL_debug ("Has %d tables :\n", select->table_elements.tables.tables_len);
#endif
  for (a = 0; a < (int)(select->table_elements.tables.tables_len); a++)
    {
      char *tabname;
      char *alias;
      tabname = select->table_elements.tables.tables_val[a].tabname;
      alias = select->table_elements.tables.tables_val[a].alias;
      if (alias == 0)
	alias = "";
#ifdef DEBUG
      A4GL_debug ("   %-20s %s\n", tabname, alias);
#endif
    }
#ifdef DEBUG
  A4GL_debug ("\n");
#endif

  strcpy (buff, "");
  if (select->sf)
    {
      if (select->sf->insert_into && strlen(select->sf->insert_into))
	{
	  if (!A4GLSQLCV_check_runtime_requirement ("INSERT_INTO_AS_SELECT_INTO"))
	    {
	      SPRINTF1 (buff, "INSERT INTO %s SELECT ", select->sf->insert_into);
	    }
	}
    }


  if (strlen (buff) == 0)
    {
      strcpy (buff, "SELECT ");
    }
#ifdef DEBUG
  A4GL_debug ("buff=%s", buff);
#endif


  if (select->limit.start != -1)
    {
      char smbuff[2000];
      if (select->limit.start != 1)
	{
	  A4GL_assertion (1, "START offset must be 1 - nothing else implemented yet");
	}
      if (!A4GLSQLCV_check_runtime_requirement ("FIRSTASLIMIT"))
	{
	  SPRINTF1 (smbuff, "FIRST %d ", select->limit.end);
	  strcat (buff, smbuff);
	}
    }


  if (select->modifier)
    {
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      if (strlen (select->modifier))
	{
	  strcat (buff, select->modifier);
#ifdef DEBUG
	  A4GL_debug ("buff=%s", buff);
#endif
	  strcat (buff, " ");
#ifdef DEBUG
	  A4GL_debug ("buff=%s", buff);
#endif
	}
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
    }


#ifdef DEBUG
  A4GL_debug ("buff=%s", buff);
#endif


  for (a = 0; a < (int)(select->select_list->list.list_len); a++)
    {
      char *ptr;
      ptr = get_select_list_item (select, select->select_list->list.list_val[a]);
      if (a)
	strcat (buff, ",\n   ");
      strcat (buff, ptr);
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      acl_free_With_Context (ptr);


    }

  strcat (buff, " ");



  strcat (buff, into_portion);

/*
#ifdef DEBUG
  A4GL_debug ("buff=%s", buff);
#endif
  if (select->into)
    {
      if (strlen (select->into))
	{
	  strcat (buff, select->into);
	  strcat (buff, " ");
	}
    }

*/


  if (select->sf)
    {
      if (select->sf->insert_into && strlen(select->sf->insert_into))
	{
	  if (A4GLSQLCV_check_runtime_requirement ("INSERT_INTO_AS_SELECT_INTO"))
	    {
	      SPRINTF1 (into_temp, "\n INTO %s ", select->sf->insert_into);
	      strcat (buff, into_temp);
	    }
	}
      if (select->sf->into_temp && strlen(select->sf->into_temp))
	{
	  if (A4GLSQLCV_check_runtime_requirement ("SELECT_INTO_TEMP_INTO_TEMP_HASH"))
	    {
	      save_temp_table (select->sf->into_temp, 1);
	      strcpy (into_temp, " INTO TEMP #");
	      strcat (into_temp, select->sf->into_temp);
	      strcat (buff, into_temp);
	      strcat (buff, " ");
	    }
	  if (A4GLSQLCV_check_runtime_requirement ("SELECT_INTO_TEMP_INTO_HASH"))
	    {
	      save_temp_table (select->sf->into_temp, 1);
	      strcpy (into_temp, " INTO #");
	      strcat (into_temp, select->sf->into_temp);
	      strcat (buff, into_temp);
	      strcat (buff, " ");
	    }
	}
    }



  if (select->table_elements.tables.tables_len)
    {
      strcat (buff, "\n FROM ");
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      strcat (buff, buff_from);

#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      if (select->where_clause)
	{
	  char *ptr;
	  ptr = get_select_list_item (select, select->where_clause);
	  strcat (buff, "\n WHERE ");
	  strcat (buff, ptr);
	  acl_free_With_Context (ptr);
	}

#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      if (select->group_by)
	{
	  char *ptr;
	  strcat (buff, "\n GROUP BY ");
	  ptr = get_select_list_item_list (select, select->group_by);
	  strcat (buff, ptr);
	}
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif

      if (select->having)
	{
	  char *ptr;
	  strcat (buff, "\n HAVING ");
	  ptr = get_select_list_item (select, select->having);
	  strcat (buff, ptr);
	}

    }
  else
    {
      if (A4GLSQLCV_check_runtime_requirement ("FAKETABLELESS"))
	{
	  strcat (buff, " FROM systables WHERE tabid=1");
	}
    }

#ifdef DEBUG
  A4GL_debug ("buff=%s", buff);
#endif

  if (select->next)
    {
      char *ptr;
      ptr = make_select_stmt_v2 (0, select->next, "");
#ifdef DEBUG
      A4GL_debug ("ptr=%s", ptr);
#endif
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      strcat (buff, "\n UNION\n");
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      if (select->next->union_op && strlen (select->next->union_op))
	{
	  strcat (buff, select->next->union_op);
#ifdef DEBUG
	  A4GL_debug ("buff=%s", buff);
#endif
	  strcat (buff, " ");
#ifdef DEBUG
	  A4GL_debug ("buff=%s", buff);
#endif
	}
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      strcat (buff, ptr);
#ifdef DEBUG
      A4GL_debug ("buff=%s", buff);
#endif
      acl_free_With_Context (ptr);
    }


  if (select->sf)
    {
      strcpy (into_temp, "");
      if (select->sf->into_temp && strlen(select->sf->into_temp ))
	{
	  char *ptr;

	  if (select->sf->order_by)
	    {
	      if (!A4GLSQLCV_check_runtime_requirement ("STRIP_ORDER_BY_INTO_TEMP"))
		{
		  strcat (into_temp, "\n ORDER BY ");
		  strcat (into_temp, get_select_list_item_list_ob (select, select->sf->order_by));
		}
	    }

	  if (!A4GLSQLCV_check_runtime_requirement ("SELECT_INTO_TEMP_INTO_TEMP_HASH")
	      && !A4GLSQLCV_check_runtime_requirement ("SELECT_INTO_TEMP_INTO_HASH"))
	    {



	      save_temp_table (select->sf->into_temp, 1);




	      strcpy (into_temp, " INTO TEMP ");



	      //printf("INTO TEMP : %s %s\n", into_temp,select->sf->into_temp);

	      strcat (into_temp, select->sf->into_temp);
	    }

	  if (select->sf->nolog)
	    {
	      if (!A4GLSQLCV_check_runtime_requirement ("OMIT_NO_LOG"))
		{
		  strcat (into_temp, " WITH NO LOG");
		}
	    }
	  ptr = A4GLSQLCV_select_into_temp (buff, into_temp, select->sf->into_temp);

	  if (A4GLSQLCV_check_runtime_requirement ("SELECT_INTO_TEMP_AS_DECLARE_INSERT"))
	    {
	      select->extra_statement = acl_malloc2_With_Context (strlen (buff) + 200);
	      SPRINTF2 (select->extra_statement,
			"DECLARE GLOBAL TEMPORARY TABLE SESSION.%s AS ( %s ) "
			"DEFINITION ONLY ON COMMIT PRESERVE ROWS", select->sf->into_temp, buff);
	    }

	  strcpy (buff, ptr);
	  acl_free_With_Context (ptr);

	}
      else
	{
	  if (select->sf->order_by)
	    {
	      strcat (into_temp, "\n ORDER BY ");
	      strcat (into_temp, get_select_list_item_list_ob (select, select->sf->order_by));
	    }

	  strcat (buff, into_temp);
	}

    }

  if (select->limit.start != -1)
    {
      char smbuff[2000];
      if (select->limit.start != 1)
	{
	  A4GL_assertion (1, "START offset must be 1 - nothing else implemented yet");
	}
      if (A4GLSQLCV_check_runtime_requirement ("FIRSTASLIMIT"))
	{
	  SPRINTF1 (smbuff, " LIMIT %d", select->limit.end);
	  strcat (buff, smbuff);
	}
    }

#ifdef DEBUG
  A4GL_debug ("buff=%s", buff);
#endif

  if (select->table_elements.tables.tables_val) {
  		free(select->table_elements.tables.tables_val) ;
		select->table_elements.tables.tables_val=NULL;
		select->table_elements.tables.tables_len=0;
  }

#ifdef DEBUG
  A4GL_debug ("--->%s\n", buff);
#endif
  return acl_strdup_With_Context (buff);

}





char *
get_sli_type (enum e_sli type)
{
  switch (type)
    {
    case E_SLI_CHAR:
      return "E_SLI_CHAR";
      break;
    case E_SLI_COLUMN:
      return "E_SLI_COLUMN";
      break;
    case E_SLI_SUBQUERY_EXPRESSION:
      return "E_SLI_SUBQUERY_EXPRESSION";
      break;
    case E_SLI_BUILTIN_CONST_TRUE:
      return "E_SLI_BUILTIN_CONST_TRUE";
      break;
    case E_SLI_BUILTIN_CONST_FALSE:
      return "E_SLI_BUILTIN_CONST_FALSE";
      break;
    case E_SLI_BUILTIN_CONST_USER:
      return "E_SLI_BUILTIN_CONST_USER";
      break;
    case E_SLI_BUILTIN_CONST_TODAY:
      return "E_SLI_BUILTIN_CONST_TODAY";
      break;
    case E_SLI_BUILTIN_CONST_ROWID:
      return "E_SLI_BUILTIN_CONST_ROWID";
      break;
    case E_SLI_BUILTIN_CONST_TIME:
      return "E_SLI_BUILTIN_CONST_TIME";
      break;
    case E_SLI_BUILTIN_CONST_STAR:
      return "E_SLI_BUILTIN_CONST_STAR";
      break;
    case E_SLI_BUILTIN_CONST_COUNT_STAR:
      return "E_SLI_BUILTIN_CONST_COUNT_STAR";
      break;
    case E_SLI_BUILTIN_CONST_CURRENT:
      return "E_SLI_BUILTIN_CONST_CURRENT";
      break;
    case E_SLI_BUILTIN_FUNC_YEAR:
      return "E_SLI_BUILTIN_FUNC_YEAR";
      break;
    case E_SLI_BUILTIN_FUNC_MONTH:
      return "E_SLI_BUILTIN_FUNC_MONTH";
      break;
    case E_SLI_BUILTIN_FUNC_DAY:
      return "E_SLI_BUILTIN_FUNC_DAY";
      break;
    case E_SLI_BUILTIN_FUNC_MDY:
      return "E_SLI_BUILTIN_FUNC_MDY";
      break;
    case E_SLI_BUILTIN_FUNC_WEEKDAY:
      return "E_SLI_BUILTIN_FUNC_WEEKDAY";
      break;
    case E_SLI_BUILTIN_FUNC_DOW:
      return "E_SLI_BUILTIN_FUNC_DOW";
      break;
    case E_SLI_BUILTIN_FUNC_DATE:
      return "E_SLI_BUILTIN_FUNC_DATE";
      break;
    case E_SLI_BUILTIN_AGG_AVG:
      return "E_SLI_BUILTIN_AGG_AVG";
      break;
    case E_SLI_BUILTIN_AGG_MAX:
      return "E_SLI_BUILTIN_AGG_MAX";
      break;
    case E_SLI_BUILTIN_AGG_MIN:
      return "E_SLI_BUILTIN_AGG_MIN";
      break;
    case E_SLI_BUILTIN_AGG_SUM:
      return "E_SLI_BUILTIN_AGG_SUM";
      break;
    case E_SLI_BUILTIN_AGG_COUNT:
      return "E_SLI_BUILTIN_AGG_COUNT";
      break;
    case E_SLI_BRACKET_EXPR:
      return "E_SLI_BRACKET_EXPR";
      break;
    case E_SLI_UNITS_YEAR:
      return "E_SLI_UNITS_YEAR";
      break;
    case E_SLI_UNITS_MONTH:
      return "E_SLI_UNITS_MONTH";
      break;
    case E_SLI_UNITS_DAY:
      return "E_SLI_UNITS_DAY";
      break;
    case E_SLI_UNITS_HOUR:
      return "E_SLI_UNITS_HOUR";
      break;
    case E_SLI_UNITS_MINUTE:
      return "E_SLI_UNITS_MINUTE";
      break;
    case E_SLI_UNITS_SECOND:
      return "E_SLI_UNITS_SECOND";
      break;
    case E_SLI_OP:
      return "E_SLI_OP";
      break;
    case E_SLI_BETWEEN:
      return "E_SLI_BETWEEN";
      break;
    case E_SLI_NOT_BETWEEN:
      return "E_SLI_NOT_BETWEEN";
      break;
    case E_SLI_DATETIME:
      return "E_SLI_DATETIME";
      break;
    case E_SLI_INTERVAL:
      return "E_SLI_INTERVAL";
      break;
    case E_SLI_EXTEND:
      return "E_SLI_EXTEND";
      break;
    case E_SLI_LITERAL:
      return "E_SLI_LITERAL";
      break;
      //case E_SLI_EXISTS:                    return "E_SLI_EXISTS"; break;
      //case E_SLI_NOT_EXISTS:                        return "E_SLI_NOT_EXISTS"; break;
    case E_SLI_IN_VALUES:
      return "E_SLI_IN_VALUES";
      break;
    case E_SLI_IN_SELECT:
      return "E_SLI_IN_SELECT";
      break;
    case E_SLI_NOT_IN_SELECT:
      return "E_SLI_NOT_IN_SELECT";
      break;
    case E_SLI_NOT_IN_VALUES:
      return "E_SLI_NOT_IN_VALUES";
      break;
    case E_SLI_ISNULL:
      return "E_SLI_ISNULL";
      break;
    case E_SLI_ISNOTNULL:
      return "E_SLI_ISNOTNULL";
      break;
    case E_SLI_NOT:
      return "E_SLI_NOT";
      break;
      //case E_SLI_CHECK:                     return "E_SLI_CHECK"; break;
    case E_SLI_REGEX_LIKE:
      return "E_SLI_REGEX_LIKE";
      break;
    case E_SLI_REGEX_NOT_LIKE:
      return "E_SLI_REGEX_NOT_LIKE";
      break;
    case E_SLI_REGEX_MATCHES:
      return "E_SLI_REGEX_MATCHES";
      break;
    case E_SLI_REGEX_NOT_MATCHES:
      return "E_SLI_REGEX_NOT_MATCHES";
      break;
    case E_SLI_REGEX_ILIKE:
      return "E_SLI_REGEX_ILIKE";
      break;
    case E_SLI_REGEX_NOT_ILIKE:
      return "E_SLI_REGEX_NOT_ILIKE";
      break;
    case E_SLI_FCALL:
      return "E_SLI_FCALL";
      break;
    case E_SLI_ASC:
      return "E_SLI_ASC";
      break;
    case E_SLI_DESC:
      return "E_SLI_DESC";
      break;
    case E_SLI_IBIND:
      return "E_SLI_IBIND";
      break;
    case E_SLI_VARIABLE:
      return "E_SLI_VARIABLE";
      break;
    case E_SLI_SUBQUERY:
      return "E_SLI_SUBQUERY";
      break;


    case E_SLI_COLUMN_NOT_TRANSFORMED:
      return "E_SLI_COLUMN_NOT_TRANSFORMED";
      break;
    case E_SLI_JOIN:
      return "E_SLI_JOIN";
      break;
    case E_SLI_QUERY_PLACEHOLDER:
      return "E_SLI_QUERY_PLACEHOLDER";
    case E_SLI_CASE:
      return "E_SLI_CASE";
    case E_SLI_CASE_ELEMENT:
      return "E_SLI_CASE_ELEMENT";
    case E_SLI_COLUMN_ORDERBY:
      return "E_SLI_COLUMN_ORDERBY";
    case E_SLI_VAR_REPLACE:
      return "E_SLI_VAR_REPLACE";
    case E_SLI_VARIABLE_USAGE:
      return "E_SLI_VARIABLE_USAGE";
    case E_SLI_VARIABLE_USAGE_IN_SELECT_LIST:
      return "E_SLI_VARIABLE_USAGE_IN_SELECT_LIST";


    case E_SLI_BUILTIN_CONST_NULL:
      return "E_SLI_BUILTIN_CONST_NULL";
    case E_SLI_QUERY:
      return "E_SLI_QUERY";
    case E_SLI_VARIABLE_USAGE_LIST:
      return "E_SLI_VARIABLE_USAGE_LIST";
    case E_SLI_CAST_EXPR:
      return "E_SLI_CAST_EXPR";
    }
  return "Unknown";
}



char *
make_sql_string_and_free (char *first, ...)
{
  va_list ap;
  char *ptr = 0;
  int l;
  char *next;
  int n;


  n = 0;
  va_start (ap, first);
  ptr = acl_strdup_With_Context (first);

#ifdef DEBUG
  A4GL_debug ("First=%s", first);
#endif

  if (first != kw_comma && first != kw_space && first != kw_ob && first != kw_cb)
    {
#ifdef DEBUG
      A4GL_debug ("FREE %p (%s)\n", first, first);
#endif
      if (A4GL_isyes (acl_getenv ("FREE_SQL_MEM")))
	{
	  acl_free_With_Context (first);
	}
      first = 0;
    }
  l = strlen (ptr);

  while (1)
    {
      n++;
      next = va_arg (ap, char *);
#ifdef DEBUG
      A4GL_debug ("Next=%p comma=%p space=%p ob=%p cb=%p\n", next, kw_comma, kw_space, kw_ob, kw_cb);
#endif
      if (next == 0)
	break;
      l += strlen (next);
      l++;			/* Extra space... */
      ptr = acl_realloc_With_Context (ptr, l);
      strcat (ptr, next);
      if (next != kw_comma && next != kw_space && next != kw_ob && next != kw_cb)
	{
#ifdef DEBUG
	  A4GL_debug ("FREE %p (%s)\n", next, next);
#endif
	  if (A4GL_isyes (acl_getenv ("FREE_SQL_MEM")))
	    {
	      //PRINTF("Freeing : %s",next);
	      acl_free_With_Context (next);
	    }
	}
    }
#ifdef DEBUG
  A4GL_debug ("Generated : %s\n", ptr);
#endif
  return ptr;
}

static void
make_list_item_list_from_select_list (struct s_select *select, struct s_select_list_item_list *p)
{
  int a;
  if (p == 0)
    return;
  for (a = 0; a < (int)(p->list.list_len); a++)
    {
      make_list_item_list_from_select (select, p->list.list_val[a]);
    }
}


// Add any conditions in the outer joins to out master list...
static void add_table_conditions_to_select(struct s_select *select, struct s_table *tab) {

	// If we're processing a 'faked' select - from chk_ibind_select for example
	// then we dont want to bother - as we're only expanding the select list anyway
	if (select->modifier && strcmp(select->modifier,"<FAKE>")==0) {
		return;
	}
	if (tab==NULL) return;

	if (tab->outer_join_condition!=NULL) {
      		make_list_item_list_from_select (select, tab->outer_join_condition);
	}
	if (tab->next) {
		add_table_conditions_to_select(select,tab->next);
	}
	if (tab->outer_next) {
		add_table_conditions_to_select(select,tab->outer_next);
	}
}

// In this function - we want to walk through all of the expressions ins our select list, where clause etc
// and construct a single list of all of these so we can go through the list for easy processing...
// 
static void
make_list_item_list_from_select (struct s_select *select, struct s_select_list_item *p)
{
  if (p == 0)
    return;

   add_select_list_item_list_once (&select->list_of_items, p);



  switch (p->data.type)
    {

    case E_SLI_NOT_IN_SELECT:
    case E_SLI_IN_SELECT:
      /* Both sides, not just the left. The right is the subquery, and it is
       * the E_SLI_SUBQUERY case below that preprocesses it and pulls its items
       * up into this statement's list. Walking only the left meant a variable
       * used inside "col IN (SELECT ... WHERE x = var)" was never collected,
       * so nothing replaced it with a placeholder, and writing the statement
       * out later stopped on "These should all have been removed by now". */
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.complex_expr.left);
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.complex_expr.right);
	break;

    case E_SLI_OP:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.complex_expr.left),
	make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.complex_expr.right);
      break;

    case E_SLI_NOT_IN_VALUES:
    case E_SLI_IN_VALUES:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.slil_expr.left);
      make_list_item_list_from_select_list (select, p->data.s_select_list_item_data_u.slil_expr.right_list);
      break;






    case E_SLI_REGEX_MATCHES:
    case E_SLI_REGEX_NOT_MATCHES:
    case E_SLI_REGEX_LIKE:
    case E_SLI_REGEX_NOT_LIKE:
    case E_SLI_REGEX_ILIKE:
    case E_SLI_REGEX_NOT_ILIKE:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.regex.val);
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.regex.regex);
      break;

    case E_SLI_ISNULL:
    case E_SLI_ISNOTNULL:
    case E_SLI_ASC:
    case E_SLI_DESC:
    case E_SLI_NOT:
    case E_SLI_BRACKET_EXPR:
    case E_SLI_UNITS_YEAR:
    case E_SLI_UNITS_MONTH:
    case E_SLI_UNITS_DAY:
    case E_SLI_UNITS_HOUR:
    case E_SLI_UNITS_MINUTE:
    case E_SLI_UNITS_SECOND:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.expr);
      break;

    case E_SLI_BUILTIN_FUNC_YEAR:
    case E_SLI_BUILTIN_FUNC_MONTH:
    case E_SLI_BUILTIN_FUNC_DAY:
    case E_SLI_BUILTIN_FUNC_DOW:
    case E_SLI_BUILTIN_FUNC_WEEKDAY:
    case E_SLI_BUILTIN_FUNC_MDY:
    case E_SLI_BUILTIN_FUNC_DATE:
      make_list_item_list_from_select_list (select, p->data.s_select_list_item_data_u.builtin_fcall.params);
      break;



    case E_SLI_BUILTIN_AGG_AVG:
    case E_SLI_BUILTIN_AGG_MAX:
    case E_SLI_BUILTIN_AGG_MIN:
    case E_SLI_BUILTIN_AGG_SUM:
    case E_SLI_BUILTIN_AGG_COUNT:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.agg_expr.expr);
      break;

    case E_SLI_NOT_BETWEEN:
    case E_SLI_BETWEEN:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.between_expr.val);
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.between_expr.from);
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.between_expr.to);
      break;


    case E_SLI_FCALL:
      make_list_item_list_from_select_list (select, p->data.s_select_list_item_data_u.fcall.params);
      break;


    case E_SLI_EXTEND:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.extend.expr);
      break;

    case E_SLI_SUBQUERY:
      preprocess_sql_statement (p->data.s_select_list_item_data_u.subquery);
      make_list_in_subselect_stmt (select, p->data.s_select_list_item_data_u.subquery);
      break;

    case E_SLI_SUBQUERY_EXPRESSION:
      make_list_item_list_from_select (select, p->data.s_select_list_item_data_u.sq_expression.sq);
      break;
    default:;			// We don't care about doing any more with the others - as they don't have any embedded expressions...
    }

}

void
//save_temp_table (char *tabname,int select_into)
save_temp_table (char *tabname, long select_into)
{
  char *ptr;
  char buff[256];
  static int loaded = 0;
  FILE *f = 0;
  ptr = acl_getenv_not_set_as_0 ("WRITE_TEMP_TABLES");
  if (ptr == 0)
    return;

  if (!loaded)
    {
      loaded = 1;
      f = fopen (ptr, "r");
      if (f != 0)
	{
	  while (fgets (buff, sizeof (buff), f))
	    {
	      char *ptr;
	      //int s_into=1;
	      long s_into = 1;
	      ptr = strchr (buff, ' ');
	      if (ptr)
		{
		  *ptr = 0;
		  ptr++;
		  s_into = atoi (ptr) + 2;
		}
	      A4GL_trim_nl (buff);
	      A4GL_add_pointer (buff, LOG_TEMP_TABLE, (void *) s_into);
	    }
	}
    }


  if (!A4GL_has_pointer (tabname, LOG_TEMP_TABLE))
    {
      f = fopen (ptr, "a");
      A4GL_add_pointer (tabname, LOG_TEMP_TABLE, (void *) (select_into + 2));
      if (f)
	{
	  FPRINTF (f, "%s %d\n", tabname, (int) select_into);
	  fclose (f);
	}
    }
}

void
load_temp_table (void)
{
  char *ptr;
  char buff[256];
  static int loaded = 0;
  FILE *f = 0;

  ptr = acl_getenv_not_set_as_0 ("READ_TEMP_TABLES");
  if (ptr == 0)
    return;

  if (!loaded)
    {
      loaded = 1;
      f = fopen (ptr, "r");
      if (f != 0)
	{
	  while (fgets (buff, sizeof (buff), f))
	    {
	      char *ptr;
	      //int select_into=0;
	      long select_into = 0;
	      ptr = strchr (buff, ' ');
	      if (ptr)
		{
		  *ptr = 0;
		  ptr++;
		  select_into = atoi (ptr) + 2;
		}
	      A4GL_trim_nl (buff);
	      A4GL_add_pointer (buff, LOG_TEMP_TABLE, (void *) select_into);
	    }
	}
    }


}


int
A4GL_has_column (char *t, char *c)
{
  //char colname[256];
  int rc;
  char *cptr;
  int dtype;
  int size;
  int opened = 0;
  int found = 0;
  int sold;

  has_columns_cnt = 0;
/*
  if (strcmp (acl_getenv ("SQLTYPE"), "nosql") == 0)
    {
      return 0;
    }

  if (A4GLSQLCV_check_requirement ("NEVER_CONVERT"))
    {
      return 0;
    }

  if (A4GLSQLCV_check_requirement ("NEVER_CONVERT_COLUMN"))
    {
      return 0;
    }
*/
//printf("Looking...\n");

//printf("Looking...\n");

  sold = A4GL_get_a4gl_sqlca_sqlcode ();
  rc = A4GLSQL_get_columns (t, "", &dtype, &size);
  if (A4GL_get_a4gl_sqlca_sqlcode () != sold)
    {
      A4GL_set_a4gl_sqlca_sqlcode (sold);
    }
  while (rc)
    {
      char *s = 0;
      opened++;
      rc = A4GLSQL_next_column (&cptr, &dtype, &size);
      if (!rc)
	break;

      has_columns_cnt = 1;
      s = acl_strdup_With_Context (cptr);
      A4GL_trim (s);
//printf("---->%s\n",s);
      if (A4GL_aubit_strcasecmp (s, c) == 0)
	{
	  acl_free_With_Context (s);
	  found = 1;
	  break;
	}
      acl_free_With_Context (s);
    }

  if (opened)
    A4GLSQL_end_get_columns ();
//                      A4GL_set_status(0,0);
  return found;
}




/**
 *  *  *
 *   *   *
 *    *    * @param
 *     *     */
char *
convstrsql (char *s)
{
  static char buff[64000];
  int a;
  int b = 0;
#ifdef DEBUG
  A4GL_debug ("Convstrsql ... %s", s);
#endif
  for (a = 0; a <= (int)(strlen (s)); a++)
    {
      if (s[a] == '"')
	{
	  if (a == 0 || (s[0] == '"' && a == (int) strlen (s) - 1))
	    {
	      buff[b++] = '\'';
	    }
	  else
	    {
	      if (s[a - 1] != '\\')
		{
		  buff[b++] = '\'';
		}
	      else
		{
		  buff[b++] = '"';
		}
	    }
	  continue;
	}
      if (s[a] == '\'')
	{
	  buff[b++] = '\'';
	  buff[b++] = '\'';
	  continue;
	}
      buff[b++] = s[a];

    }
#ifdef DEBUG
  A4GL_debug ("Convstrsql ... %s => %s", s, buff);
#endif
  return buff;
}
