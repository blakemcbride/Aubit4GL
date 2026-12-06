#include "a4gl_libaubit4gl_int.h"



struct s_table_join
{
  char *table;
  char *alias;
};


//static struct s_select_list_item *joins[10][10];



//static int ntables=0;
//static struct s_table_join tables[200];




/*
for  (a=0;a<select->table_elements.ntables;a++) {
	tables[a].table=select->table_elements.tables[a].tabname;
	tables[a].alias=select->table_elements.tables[a].alias;
}
*/




static int
can_outer (struct s_select *select, struct s_table *t, char *fill, struct s_table_list *tl)
{
  int has_outer = 0;


  while (t)
    {
      /* A tablename of '@' is a placeholder for an outer - so we don't need
       * to print it...
       * */

      if (strcmp (t->tabname, "@") != 0)
	{
	  t = t->next;
	  continue;
	}

      if (t->outer_next)
	{
	  struct s_table *t2;
	  //char *main_table;
	  //char *outer_table;
	  //char alias_buff[255];
	  //int b;
	  has_outer++;

	  t2 = t->outer_next;
	  if (t2->next == 0 && t2->outer_next == 0);
	  else
	    {
	      return 0;
	    }

	}

      t = t->next;

    }
  return has_outer;

}

int
A4GLSQLPARSE_from_clause_join (struct s_select *select, struct s_table *t, char *fill, struct s_table_list *tl)
{
  char buff[2000];
  struct s_table *last_t = 0;
  int a = 0;
  char ob[2] = "(";		// Open bracket
  char cb[2] = ")";		// close bracket
  strcpy (buff, "");

/*(
  if (!can_outer (select, t, fill, tl)) {
    return 0;
  }
*/


  // Some SQLS dont like the brackets following the outers - so allow then to be removed...
  if (A4GLSQLCV_check_requirement ("OUTER_JOINS_NB"))
    {
      ob[0] = ' ';
      cb[0] = ' ';
    }




  while (t)
    {
      /* A tablename of '@' is a placeholder for an outer - so we don't need
       * to print it...
       * */

      if (strcmp (t->tabname, "@") != 0)
	{
	  if (a)
	    strcat (buff, ",");
	  strcat (buff, A4GLSQLCV_make_tablename (t->tabname, t->alias));
	  a++;
	  last_t = t;
	}




      if (t->outer_next)
	{
	  struct s_table *t2;
	  char *main_table;
	  char *outer_table;
	  char alias_buff[255] = "";
	  int b;
	  int anyfound = 0;


	  t2 = t->outer_next;


	  main_table = last_t->alias;
	  if (!main_table)
	    main_table = last_t->tabname;
	  outer_table = t2->alias;
	  if (t2->next == 0 && t2->outer_next == 0)
	    {
	      if (!outer_table)
		{
		  outer_table = t2->tabname;
		  SPRINTF1 (alias_buff, "%s ", t2->tabname);
		}
	      else
		{
		  SPRINTF2 (alias_buff, "%s As %s", t2->tabname, t2->alias);
		}
	    }
	  else
	    {
	      char outer[2000];
	      outer_table = t2->tabname;
	      if (A4GLSQLPARSE_from_clause_join (select, t2, outer, tl) == 0)
		return 0;
	      SPRINTF1 (alias_buff, " (%s)", outer);
	      //printf("Got %s\n",outer);
	    }





	  switch (t->outer_type)
	    {
	    case E_OUTER_LEFT_OUTER:
	      {
		char buff2[2000];
		SPRINTF2 (buff2, " LEFT OUTER JOIN %s ON ( %s )", alias_buff,
			  get_select_list_item (select, t->outer_join_condition));
		strcat (buff, buff2);
	      }
	      break;

	    case E_OUTER_RIGHT_OUTER:
	      {
		char buff2[2000];
		SPRINTF2 (buff2, " RIGHT OUTER JOIN %s ON ( %s )", alias_buff,
			  get_select_list_item (select, t->outer_join_condition));
		strcat (buff, buff2);
	      }
	      break;

	    case E_INNER:
	      {
		char buff2[2000];
		SPRINTF2 (buff2, " INNER JOIN %s ON ( %s )", alias_buff, get_select_list_item (select, t->outer_join_condition));
		strcat (buff, buff2);
	      }
	      break;

	    case E_OUTER_NONE:
	    case E_OUTER_NORMAL:


	      for (b = 0; b < (int)(select->list_of_items.list.list_len); b++)
		{
		  struct s_select_list_item *p=NULL;
		  struct s_select_list_item *l=NULL;
		  struct s_select_list_item *r=NULL;
		  char *lt=NULL;
		  char *rt=NULL;
		  char *lc=NULL;
		  char *rc=NULL;


		  if (select->list_of_items.list.list_val[b]->data.type==E_SLI_OP) {
				int matches=0;
				int can_replace=0;
				p=select->list_of_items.list.list_val[b];
				l=p->data.s_select_list_item_data_u.complex_expr.left;
				r=p->data.s_select_list_item_data_u.complex_expr.right;
				if (l->data.type==E_SLI_COLUMN) {
					lt= l->data.s_select_list_item_data_u.column.tabname;
				}
				if (r->data.type==E_SLI_COLUMN) {
					rt= r->data.s_select_list_item_data_u.column.tabname;
				}
				if (lt) {
					if (strcmp(lt,outer_table)==0) { matches+=1; }
				}

				if (rt) {
					if (strcmp(rt,outer_table)==0) { matches+=2; }
				}
				if (matches==3) {
					can_replace=1;
				}


				if (matches==1 || matches==2) {
					can_replace=0;
					// lets check for any *simple* filter conditions...
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," < ")==0) {
						can_replace=1;
					}
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," > ")==0) {
						can_replace=1;
					}
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," = ")==0) {
						can_replace=1;
					}
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," != ")==0) {
						can_replace=1;
					}
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," <> ")==0) {
						can_replace=1;
					}
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," <= ")==0) {
						can_replace=1;
					}
					if (strcmp(select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.op," >= ")==0) {
						can_replace=1;
					}

					if (can_replace) {
						if (matches==1) {	
								if (select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.right) {
									if (select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.right->data.type!=E_SLI_LITERAL) {			
										can_replace=0;
									}
								}
						}
						if (matches==2) {	
								if (select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.left) {
									if (select->list_of_items.list.list_val[b]->data .s_select_list_item_data_u.complex_expr.left->data.type!=E_SLI_LITERAL) {			
										can_replace=0;
									}
								}
						}

					}
				}
		
				if (can_replace) {
			  		char buff2[256];
			      		SPRINTF1 (buff2, " AND %s", get_select_list_item (select, select->list_of_items.list.list_val[b]));
			  		select->list_of_items.list.list_val[b]->data.type = E_SLI_LITERAL;
			  		p->data.s_select_list_item_data_u.expression = acl_strdup ("(1=1)");
			  		strcat (buff, buff2);
				}

		  }

		  if (select->list_of_items.list.list_val[b]->data.type == E_SLI_JOIN)
		    {
		      //int tnl;
		      //int tnr;
		      int found = 0;
		      p = select->list_of_items.list.list_val[b];
		      l = p->data.s_select_list_item_data_u.complex_expr.left;
		      r = p->data.s_select_list_item_data_u.complex_expr.right;
		      lt = l->data.s_select_list_item_data_u.column.tabname;
		      rt = r->data.s_select_list_item_data_u.column.tabname;
		      lc = l->data.s_select_list_item_data_u.column.colname;
		      rc = r->data.s_select_list_item_data_u.column.colname;

		      if (lt == 0 || rt == 0)
			continue;
		      if (strcmp (lt, main_table) == 0 && strcmp (rt, outer_table) == 0)
			found = 1;
		      if (strcmp (rt, main_table) == 0 && strcmp (lt, outer_table) == 0)
			found = 1;

		      if (found)
			{
			  char buff2[256];
			  if (anyfound == 0)
			    {
			      SPRINTF2 (buff2, " LEFT OUTER JOIN %s ON ( %s", alias_buff,
					get_select_list_item (select, select->list_of_items.list.list_val[b]));
			      anyfound++;
			    }
			  else
			    {
			      SPRINTF1 (buff2, " AND %s", get_select_list_item (select, select->list_of_items.list.list_val[b]));
			    }
			  select->list_of_items.list.list_val[b]->data.type = E_SLI_LITERAL;
			  p->data.s_select_list_item_data_u.expression = acl_strdup ("(1=1)");
			  strcat (buff, buff2);
			}
		    }
		}

	      if (anyfound)
		{
		  strcat (buff, ")");
		  anyfound = 0;
		}
	      else
		{
		  char buff2[256];
		  SPRINTF1 (buff2, ", OUTER %s", alias_buff);
		  strcat (buff, buff2);
		}
	    }
	}

      t = t->next;
    }
  strcpy (fill, buff);
  return 1;
}


#ifdef OBSOLETE
static void
dump_joins (void)
{
  int a;
  int b;
  A4GL_debug ("---------------------------\n");
  for (a = 0; a < 10; a++)
    {
      if (tables[a].table == 0)
	continue;
      A4GL_debug ("%-20s ", tables[a].table);
      for (b = 0; b < a; b++)
	{
	  if (joins[a][b])
	    {
	      A4GL_debug ("1 ");
	    }
	  else
	    {
	      A4GL_debug ("0 ");
	    }
	}
      A4GL_debug ("\n");
    }
  A4GL_debug ("---------------------------\n");

}
#endif



/* =============================== EOF ============================== */
