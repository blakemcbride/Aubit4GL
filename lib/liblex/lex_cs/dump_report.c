#include "a4gl_lib_lex_fgl_int.h"
#define ONE_NOT_ZERO(x) (x?x:1)
#include "compile_cs.h"
//#define set_nonewlines() set_nonewlines_full(__LINE__)

extern int tmp_ccnt;
static int report_cnt=0;
static int *ordbyfields = 0;
static int ordbyfieldscnt = 0;
extern struct module_definition *curr_module;
void print_make_report_table(char *funcname, char *namespaced_report_name, int cnt,expr_str_list *parameters, struct s_report_orderby_section *report_orderby_section) ;
//char *tr_dot_to_underscore(char *s);
char *return_datatype (int a);

char *generation_get_variable_usage (struct expr_str *var_usage);
//char *generation_get_variable_usage_as_string (struct variable_usage *u);


static int
gen_ord (int n)
{
  int a;

  if (ordbyfieldscnt==0) return n;

  for (a = 0; a < ordbyfieldscnt; a++)
    {
      if (n == ordbyfields[a])
        return a + 1;
    }

  return n;                     /* Fall back - shouldn't happen!!*/
}



static int local_print_agg_defines(char t,int a) {

  if (t == 'C') /* Count */
    {
          	printc ("aggCount _g%d;\n", a);
      return 1;
    }

  if (t == 'P') /* Percent */
    {
      printc ("aggPercent _g%d;\n", a);
      return 2;
    }

  if (t == 'S') /* Sum */
    {
		printc("aggSum _g%d;\n",a);
      return 1;
    }

  if (t == 'N' ) /* Min */
    {
		printc("aggMin _g%d;\n",a);
      return 1;
    }

  if (t == 'X') /* Max */
    {
		printc("aggMax _g%d;\n",a);
      	return 1;
    }

  if (t == 'A')         /* Average */
    {
          	printc ("aggAvg _g%d;\n", a);
      return 2;
    }
return 0;
}


static int local_print_agg_set(char t,int a) {

  if (t == 'C') /* Count */
    {
		printc("_g%d=new aggCount();",a);
      return 1;
    }

  if (t == 'P') /* Percent */
    {
		printc("_g%d=new aggPercent();",a);
      return 2;
    }

  if (t == 'S') /* Sum */
    {
		printc("_g%d=new aggSum();",a);
        //sprintf(usage,"if (_g%dused) A4GL_push_double(_g%d); else A4GL_push_null(1,0);\n",a,a);
      return 1;
    }

  if (t == 'N' ) /* Min */
    {
		printc("_g%d=new aggMin();",a);
      return 1;
    }

  if (t == 'X') /* Max */
    {
		printc("_g%d=new aggMax();",a);
      	return 1;
    }

  if (t == 'A')         /* Average */
    {
		printc("_g%d=new aggAvg();",a);
      return 2;
    }
return 0;
}



/* Aggregate handling... */

static void
pr_nongroup_report_agg_clr (struct expr_str_list *aggregates)
{
  int z;
  int a;
  int t;
  int in_b;
  //char b[255];
  for (z = 0; z < aggregates->list.list_len; z++)
    {
      	struct s_expr_agg *agg;
	A4GL_assertion(aggregates->list.list_val[z]->expr_type!=ET_EXPR_AGGREGATE,"Expecting an aggregate");
	agg=aggregates->list.list_val[z]->expr_str_u.expr_agg;

      a = agg->expr_num;
      t = agg->agg_type;  
      //SPRINTF1(b,"%d",agg->blockid);

      in_b = gen_ord(agg->blockid);

      if (in_b == 0)
        {
              printc ("_g%d.Clear();\n", a);
        }
    }
}


/**
 *  * Prints the generated C code that implements the AFTER GROUP(s) actions
 *   */
static void
pr_report_agg (struct expr_str_list *aggregates)
{
  int z;
  int a;
  int t;
/*
 *   char s1[5024];
 *     char s2[5024];
 *     */


  for (z = 0; z < aggregates->list.list_len; z++)
    {
      	struct s_expr_agg *agg;
	A4GL_assertion(aggregates->list.list_val[z]->expr_type!=ET_EXPR_AGGREGATE,"Expecting an aggregate");
	agg=aggregates->list.list_val[z]->expr_str_u.expr_agg;

      a = agg->expr_num;
      t = agg->agg_type;  

      if (t == 'C') /* Count */
        { 
	  if (agg->expr_where) {
		set_nonewlines();
		printc("if (");
          	real_print_expr (agg->expr_where);
		printc(") {");
          	printc (" _g%d.Increment();\n", a);
		printc("}");
		clr_nonewlines();
	  } else {
          	printc ("_g%d.Increment();\n", a);
	  }
        }

      if (t == 'P') /* Percent */
        {
          printc ("_gpc%d++;", a );
	  
	  if (agg->expr_where) {
		set_nonewlines();
		printc("if (");
          	real_print_expr (agg->expr_where);
		printc(") {");
          	printc ("  _g%d.Increment(true); \n", a);
		printc("} else {");
          	printc ("  _g%d.Increment(false); \n", a);
		printc("}");
		clr_nonewlines();
          } else {
          	printc ("_g%d.Increment(true);; \n", a);
	  }
        }

      if (t == 'S') /* SUM */
        {
	  if (agg->expr_where) {
		set_nonewlines();
          	printc ("if (");
          		real_print_expr (agg->expr_where);
			printc(") {");
          		printc ("_g%d.sumAdd(",a);
          		real_print_expr (agg->agg_expr);
			printc(");");
          	printc("}");
		clr_nonewlines();
	  } else {
		set_nonewlines();
        	printc ("_g%d.sumAdd(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
		clr_nonewlines();
	 }
        }

      if (t == 'A') /* Average */
        {
	  if (agg->expr_where) {
		set_nonewlines();
          	printc ("if (");
          	real_print_expr (agg->expr_where);
		printc(") {");
        	printc ("_g%d.avgAdd(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
		printc("}");
		clr_nonewlines();
	  } else {
		set_nonewlines();
        	printc ("_g%d.avgAdd(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
		clr_nonewlines();
	  }
        }

      if (t == 'N') /* Min */
        {
	  if (agg->expr_where) {
		set_nonewlines();
          	printc ("if (");
          	real_print_expr (agg->expr_where);
		printc(") {");
          	printc ("_g%d.chkValue(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
          	printc("}");
		clr_nonewlines();
          } else {
		set_nonewlines();
          	printc ("_g%d.chkValue(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
		clr_nonewlines();
	  }
        }

      if (t == 'X') /* Max */
        {
	  if (agg->expr_where) {
		set_nonewlines();
          	printc ("if (");
          	real_print_expr (agg->expr_where);
		printc(") {");
          	printc ("_g%d.chkValue(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
          	printc("}");
		clr_nonewlines();
          } else {
		set_nonewlines();
          	printc ("_g%d.chkValue(",a);
          	real_print_expr (agg->agg_expr);
		printc(");");
		clr_nonewlines();
	  }
        }

    }
}


#ifdef NOTANYMORE

/**
 *  * Generate the C code to clear the report agregate conditions.
 *   */
static void
pr_report_agg_clr (struct expr_str_list *aggregates)
{
  int z;
  int a;
  int t;
  int in_b;
  //char b[255];
  for (z = 0; z < aggregates->list.list_len; z++)

    {
      	struct s_expr_agg *agg;
	A4GL_assertion(aggregates->list.list_val[z]->expr_type!=ET_EXPR_AGGREGATE,"Expecting an aggregate");
	agg=aggregates->list.list_val[z]->expr_str_u.expr_agg;
      a = agg->expr_num;
      t = agg->agg_type;  
      //SPRINTF1(b,"%d",agg->blockid);


      in_b = gen_ord (agg->blockid);
      if (in_b > 0)

        {
          printc ("if (_nargs==-%d&&acl_ctrl==REPORT_AFTERGROUP) {\n", in_b);
                  printc ("_g%d=0;\n", a);
		

          if (t == 'C' || t == 'N' || t == 'X' || t == 'S')

            {
              if (t == 'C')
                {
                } else {
                  printc ("A4GL_init_agg(&_g%d,_gt_%d);\n", a, a);
                }
            }

          if (t == 'N' || t == 'X' || t == 'S')

            {
              printc ("_g%dused=false;\n", a);
            }

          if (t == 'P')
            {
              printc ("_gpc%d=0;", a);
              printc ("_g%d=0;\n", a);
            }

          if (t == 'A')
            {
              printc ("A4GL_init_agg(&_g%d,_gt_%d);\n", a, a);
              printc ("_gavg%d=0;", a );
            }

          printc ("}\n");
        }
    }
}


         //U pr_report_agg
         //U pr_report_agg_clr


/* 
If the report doesn't specify an explicit order by, there
may be an implicit one in the order that BEFORE GROUP/AFTER GROUPs were
added in the format section

We're going to use the fact that the _ordbind will contain all the variables,
and we have the variable numbers from the before and after groups.

If we copy the ordbind, then reassemble the ordbind using these - we should be ok again
*/

static void order_by_report_stack (int report_cnt, int rord_type, struct report_format_section *rf, struct s_report_orderby_section *report_orderby_section)
{
  //int a;
  static int fiddle = 0;


 if (rord_type!=REPORT_ORDERBY_IMPLICIT) return;



/* At this point we'll know if they used before/after groups */

/* We only want to do this if we haven't done it before... */
  printc ("if (Driver.acl_rep_ordcnt==-1) {");

  if (report_orderby_section->variables==0 || (report_orderby_section->variables && report_orderby_section->variables->list.list_len == 0))
    {
      printc ("Driver.acl_rep_ordcnt=0;");	/* Nothing to do - there isn't any...*/
    }
  else
    {
      /* Because of where this needs to go - we're going to shove a function
         into the header file we can call 
       */

      /* C File */
      printc ("Driver.acl_rep_ordcnt=%d; /* 1 */", report_orderby_section->variables->list.list_len);
      /* And assign the values*/
      fiddle++;
    }
  printc ("}");

}


#endif


/**
 * Print the C implementation of the current report control block
 */
static void
print_report_ctrl (int report_cnt, int rord_type, char *curr_rep_name,int rep_type, struct report_format_section *rf, struct s_report_orderby_section *report_orderby_section, struct expr_str_list *aggregates)
{
  //int a;
  //int printed_every;

return ;

  A4GL_debug
    ("/* ********************************************************** */\n");
  A4GL_debug
    ("/*                 Report Control Block                       */\n");
  A4GL_debug
    ("/* ********************************************************** */\n");
  printc ("void report_ctrl() {\n");


  //order_by_report_stack (report_cnt, rord_type, rf, report_orderby_section);



  printc ("if (acl_ctrl==REPORT_FINISH && !Driver.isStarted) {");
  printc ("    A4GL_exitwith(\"You cannot FINISH REPORT - because the report has not been started\");");
  printc ("    return;\n");
  printc ("    }\n");
  printc ("if (acl_ctrl==REPORT_FINISH && Driver.isStarted) {%s(0,REPORT_LASTDATA);return;}\n", curr_rep_name);

  if (rep_type == REP_TYPE_NORMAL)
    {
      printc ("if (acl_ctrl==REPORT_LASTDATA) {");
      printc ("  if (Driver.usedData || A4GL_always_output_report(&_rep)) {");
      printc ("   %s(0,REPORT_LASTROW);", curr_rep_name );
      printc ("   if (_rep.pageNo<=1&&_rep.page_length>1 &&_rep.header ) {A4GL_rep_print(&_rep,0,1,0,-1);A4GL_rep_print(&_rep,0,0,0,-1);}");	/* MJA 13092003*/
      printc ("   _rep.finishing=1;");
      printc ("   A4GL_skip_top_of_page(&_rep,999);");
      printc ("}");
      printc ("  Driver.isStarted=false;");
      printc ("  if (_rep.output) {A4GL_close_report_file(&_rep);}");
      printc ("  return;");
      printc ("}\n");

    }
  else
    {
      printc
	("if (acl_ctrl==REPORT_LASTDATA) {if (Driver.usedData) %s(0,REPORT_LASTROW);Driver.isStarted=false;A4GL_pdf_rep_close(&_rep);return;}\n",
	 curr_rep_name);

    }




}




static void print_output_rep_pdf(struct pdf_startrep *rep, int report_cnt,char *namespaced_rep_name) {

A4GL_assertion(1,"Not implemented");
}



/**
 * Called by print_report_2() generate the C code taht implements the 
 * assignments that should be done when an output to report is executed.
 *
 * This implementation is specific for text only reports.
 *
 * @param rep The report control structure.
 */
/**
 * Emit "Driver.<field>=<expr>;" as a single line.
 */
static void print_margin_assign (const char *field, struct expr_str *e)
{
  set_nonewlines ();
  printc ("Driver.%s=", field);
  real_print_expr (e);
  printc (";");
  clr_nonewlines ();
}

static void print_output_rep_normal (struct startrep *rep, int report_cnt,char *namespaced_rep_name)
{
struct startrep rep_default;


	
  printc ("Driver.linesInHeader=-1;\n");
  printc ("Driver.linesInTrailer=-1;\n");
  printc ("Driver.linesInFirstHeader=-1;\n");
  printc ("Driver.printSection=0;\n");

  if (rep==0) {  

        rep_default.towhat='F';
        rep_default.s1=A4GL_new_literal_string("stdout");
        rep_default.page_length_e=A4GL_new_literal_long_long(66);
        rep_default.left_margin_e=A4GL_new_literal_long_long(5);
        rep_default.right_margin_e=A4GL_new_literal_long_long(132);
        rep_default.top_margin_e=A4GL_new_literal_long_long(3);
        rep_default.bottom_margin_e=A4GL_new_literal_long_long(3);
        rep_default.top_of_page=0;
	rep=&rep_default;
  }


  /* Each of these is one statement: the expression has to be emitted with
   * newlines suppressed, or printc() puts the value on a line of its own
   * and the assignment never gets terminated. */
  print_margin_assign ("topMargin", rep->top_margin_e);
  print_margin_assign ("bottomMargin", rep->bottom_margin_e);
  print_margin_assign ("leftMargin", rep->left_margin_e);
  print_margin_assign ("rightMargin", rep->right_margin_e);
  print_margin_assign ("pageLength", rep->page_length_e);

  if (rep->top_of_page &&strlen(rep->top_of_page)) {
	  printc ("Driver.topOfPage= %s;", rep->top_of_page); 
  } else {
	  printc ("Driver.topOfPage=\"\";"); 
  }

  printc ("Driver.header=new List<string>();\n");
  printc ("Driver.finishing=0;\n");
  printc ("Driver.nblocks=0;\n");
  printc ("Driver.blocks=0;\n");
  printc ("Driver.repName=\"%s\";\n",namespaced_rep_name);
  printc ("Driver.modName=\"%s\";\n",curr_module->module_name);
  printc ("Driver.pageNo=0;\n");
  printc ("Driver.printedPageNo=0;\n");
  printc ("Driver.lineNo=0;\n");
  printc ("Driver.colNo=0;\n");

  if (rep->s1) {
	set_nonewlines();
  	printc ("Driver.outputLoc=\n");
  	real_print_expr(rep->s1);
	printc(";");
	clr_nonewlines();
  } else {
  	printc ("Driver.outputLoc=\"stdout\";\n");
  }

  if ( rep->towhat=='-') rep->towhat='F';
  printc ("Driver.outputMode=\"%c\";\n", rep->towhat);
}





static char decode_whytype(report_block_data rb_block) {
switch (rb_block.rb) {
	case RB_FIRST_PAGE_HEADER:      return 'P';
        case RB_PAGE_HEADER:            return 'p';
        case RB_PAGE_TRAILER:           return 'T';
        case RB_ON_EVERY_ROW:           return 'E';
        case RB_ON_LAST_ROW:            return 'L';
        case RB_BEFORE_GROUP_OF:        return 'B';
        case RB_AFTER_GROUP_OF:         return 'A';
        case RB_FORMAT_EVERY_ROW:       return 'E';

}
A4GL_assertion(1,"Invalid");
return '-';
}

static char *decode_why(report_block_data rb_block,int varno) {
static char buff[256];
switch (rb_block.rb) {
	case RB_FIRST_PAGE_HEADER:      return "FIRST";
        case RB_PAGE_HEADER:            return "HEADER";
        case RB_PAGE_TRAILER:           return "TRAILER";
        case RB_ON_EVERY_ROW:           return "EVERY";
        case RB_ON_LAST_ROW:            return "LAST";
        case RB_FORMAT_EVERY_ROW:       return "EVERY";

        case RB_BEFORE_GROUP_OF:        
			sprintf(buff,"%d", varno+1);
			return buff;
        case RB_AFTER_GROUP_OF:         
			sprintf(buff,"%d", varno+1);
			return buff;

}

A4GL_assertion(1,"Invalid");
return "";

}

/**
 *  * The parser found the ON EVERY ROW instruction from reports.
 *   *
 *    * Generate the C implementation to the output file.
 *     */
static void
print_format_every_row (expr_str_list* bind,char *ispdf_str)
{

  if( bind==0) return;
  if(bind->list.list_len==0) return;
  printc ("{int _rr;for (_rr=0;_rr<%d;_rr++) {", bind->list.list_len);
  printc ("A4GL_push_char(_rbindvarname[_rr]);\n");
  printc ("A4GL_%srep_print(&_rep,1,1,0,-1); A4GL_push_long(19); A4GL_set_column(&_rep);A4GL_%srep_print(&_rep,1,1,0,-1); \n",ispdf_str,ispdf_str);
  printc ("A4GL_push_variable(_rbind[_rr].ptr,_rbind[_rr].dtype);");
  printc ("A4GL_%srep_print(&_rep,1,1,0,-1); A4GL_%srep_print(&_rep,0,0,0,-1);\n",ispdf_str,ispdf_str);
  printc ("}");
  printc ("A4GL_push_char(\" \");");
  printc ("A4GL_%srep_print(&_rep,1,1,0,-1); A4GL_%srep_print(&_rep,0,0,0,-1);",ispdf_str,ispdf_str);
  printc ("}");

}









static void
print_format_section (struct report_format_section * report_format_section, int report_cnt, int rep_type,expr_str_list *parameters, struct expr_str_list *aggregates)
{
  int a;
  char *ispdf_str;
  int has_first_page_header=0;

  int hasPageHeader=0;
  int hasOnEveryRow=0;
  int hasOnLastRow=0;
  int hasPageTrailer=0;

  if (rep_type == REP_TYPE_NORMAL)
    {
      ispdf_str = "";
    }
  else
    {
      ispdf_str = "pdf_";
    }

  for (a = 0; a < report_format_section->entries.entries_len; a++)
    {
	
      dump_comments (report_format_section->entries.entries_val[a]->lineno);
      printc ("#");
	if (report_format_section->entries.entries_val[a]->rb_block.rb==RB_FORMAT_EVERY_ROW) continue;

	switch (report_format_section->entries.entries_val[a]->rb_block.rb) {
		case RB_FIRST_PAGE_HEADER:      printc ("internal void firstPageHeader() {"); has_first_page_header++; break;
        	case RB_PAGE_HEADER:            printc ("internal void pageHeader() {"); hasPageHeader++; break;
        	case RB_PAGE_TRAILER:           printc ("internal void pageTrailer() {"); hasPageTrailer++; break;
        	case RB_ON_EVERY_ROW:           printc ("internal void onEveryRow() {"); hasOnEveryRow++; break;
        	case RB_ON_LAST_ROW:            printc ("internal void lastRow() {"); hasOnLastRow++; break;
        	case RB_BEFORE_GROUP_OF:        printc ("private void rep_ctrl_%d() { /* BEFORE GROUP OF ... */\n", a); break;
        	case RB_AFTER_GROUP_OF:         printc ("private void rep_ctrl_%d() { /* AFTER GROUP OF ... */\n", a); break;

        	case RB_FORMAT_EVERY_ROW: 
			A4GL_assertion(1,"FORMAT EVERY ROW not implemented yet");
			break;
	}


      //clr_rep_print_entry ();
      tmp_ccnt++;
      printc ("Driver.pushReportSection(%d,'%c',\"%s\",%d);", 
	      report_format_section->entries.entries_val[a]->lineno,
	      decode_whytype (report_format_section->entries.entries_val[a]->rb_block),
	      decode_why (report_format_section->entries.entries_val[a]->rb_block,
			  report_format_section->entries.entries_val[a]->orderby_var_no), a);



	if (report_format_section->entries.entries_val[a]->rb_block.rb==RB_FORMAT_EVERY_ROW) {
		printc("/* FORMAT EVERY ROW */");

		print_format_every_row(parameters, ispdf_str);

        } else {
      		dump_cmds (report_format_section->entries.entries_val[a]->rep_sec_commands, NULL);
	}

      printc ("Driver.popReportSection(%d);",  a);

      if (aggregates && report_format_section->entries.entries_val[a]->rb_block.rb==RB_AFTER_GROUP_OF) {
	    int in_b;
		int z;
  	    for (z = 0; z < aggregates->list.list_len; z++) {
		        struct s_expr_agg *agg;
			
        		A4GL_assertion(aggregates->list.list_val[z]->expr_type!=ET_EXPR_AGGREGATE,"Expecting an aggregate");
        		agg=aggregates->list.list_val[z]->expr_str_u.expr_agg;

      		    in_b = gen_ord (agg->blockid);

		    if (report_format_section->entries.entries_val[a]->orderby_var_no==in_b) {
			printc("_g%d.Clear();",z);
		    }
    	    }
      }
      tmp_ccnt--;
      printc ("}");
    }
      printc ("#");

    if (!has_first_page_header) {
		printc("internal void firstPageHeader() { /* No specific first page header - use standard first page header */");
		printc("    pageHeader();");
		printc("}");
      	printc ("#");
    }

    if (!hasPageHeader) {
		printc("internal void pageHeader() { /* No specific page header */");
		printc("}");
    }

    if (!hasPageTrailer) { printc("internal void pageTrailer() { /*not used in this report */ } "); }
    if (!hasOnEveryRow) { printc("internal void onEveryRow() { /*not used in this report */ } "); }
    if (!hasOnLastRow) { printc("internal void lastRow() { /*not used in this report */ } "); }


    printc("internal void BeforeGroup(int n) {");
	printc("   switch(n) {");

  for (a = 0; a < report_format_section->entries.entries_len; a++)
    {
	switch (report_format_section->entries.entries_val[a]->rb_block.rb) {
        	case RB_BEFORE_GROUP_OF:        printc ("      case %d:  rep_ctrl_%d() ; break; ", report_format_section->entries.entries_val  [a]->orderby_var_no, a); break;
		default: break;
	}
    }
	printc("      default: throw new ApplicationException(\"Invalid Before Group Of numeric\");");
	printc("   }");
	printc("}");
      printc ("#");
    printc("internal void AfterGroup(int n) {");
	printc("   switch(n) {");
  for (a = 0; a < report_format_section->entries.entries_len; a++)
    {
	switch (report_format_section->entries.entries_val[a]->rb_block.rb) {
        	case RB_AFTER_GROUP_OF:        printc ("      case %d:  rep_ctrl_%d() ; break;", report_format_section->entries.entries_val  [a]->orderby_var_no,a); break;
		default: break;
	}
    }
	printc("      default: throw new ApplicationException(\"Invalid After Group Of numeric\");");
	printc("   }");
	printc("}");
      printc ("#");

}



static int dump_report_generic (char *namespace,char *funcname, int isstatic,int rep_type, 
expr_str_list *parameters,
struct variable_list *variables,
struct s_report_orderby_section *report_orderby_section, void *report_output_section , struct report_format_section *report_format_section, struct expr_str_list *aggregates

) {
int a;
int cnt;
int order_by_type;
char namespaced_report_name[256];




report_cnt++;

  //clr_rep_print_entry();
  sprintf(namespaced_report_name,"%s",  funcname);
  printc("// REPORT HANDING FOR REPORT : %s", namespaced_report_name);
  printc ("internal  _%s %s;", namespaced_report_name,namespaced_report_name);
//=new %s(this);", namespaced_report_name,namespaced_report_name, namespaced_report_name); 
  printc ("public class _%s {", namespaced_report_name);
  tmp_ccnt++;
 char *thisClass;
thisClass = acl_getenv_not_set_as_0 ("THISCLASS");
if (thisClass==0) thisClass="Simple";
	printc("%s thisApp;",thisClass);
  /* A report is a nested class, so the module's own members are not in scope
   * by their bare names. The report body refers to SQL and to the error hook
   * exactly as module code does, and there are too many emission sites to
   * qualify each one - so the report forwards them to the module instead. A
   * nested class may reach its enclosing type's protected members, which is
   * what makes this legal. */
  printc ("ASql SQL => thisApp.SQL;");
  printc ("void ASqlSetError(ASqlException e) { thisApp.ASqlSetError(e); }");
  printc ("BaseFGLReport Driver; // **************************************");

  if (aggregates) {
  	int z;
  	for (z = 0; z < aggregates->list.list_len; z++) {
        	struct s_expr_agg *agg;
		char t;
		int a;
        	A4GL_assertion(aggregates->list.list_val[z]->expr_type!=ET_EXPR_AGGREGATE,"Expecting an aggregate");
        	agg=aggregates->list.list_val[z]->expr_str_u.expr_agg;
      		a = agg->expr_num;
      		t = agg->agg_type;
		local_print_agg_defines(t,a);
  	}
}


// print local variables...
//
printc("/// LOCAL VARIABLES");
      if (variables->variables.variables_len)
        {
          for (a = 0; a < variables->variables.variables_len; a++)
            {
              print_variable_new (variables->variables.variables_val[a], 'L', 0,0);
            }
        }
      printc ("#");
printc("/// END OF LOCAL VARIABLES");


   printc("#");
  switch ( report_orderby_section->rord_type ) {
        case REPORT_ORDERBY_IMPLICIT: 	
					order_by_type=2; break;
        case REPORT_ORDERBY_EXTERNAL: 	
					order_by_type=2; break;
        case REPORT_ORDERBY: 		
					order_by_type=1; break;
  }
  
	printc("public _%s(%s App) {",namespaced_report_name,  thisClass );
	printc("  thisApp=App;");
	printc("  Driver=new BaseFGLReport();");
	printc("  Driver.OnPageHeader+=pageHeader;");
	printc("  Driver.OnFirstPageHeader+=firstPageHeader;");
	printc("  Driver.OnPageTrailer+=pageTrailer;");
	printc("  Driver.OnLastRow+=lastRow;");
	printc("  Driver.OnAfterGroup+=AfterGroup;");
	printc("  Driver.OnBeforeGroup+=BeforeGroup;");
	printc("}");

	/* START REPORT ... WITH PAGE LENGTH / MARGINS lowers to setter calls on
	 * the report object, so the report has to offer them. They were never
	 * emitted, which left every WITH clause referring to a method that did
	 * not exist. A setter takes effect only before the first page is laid
	 * out, which is where START REPORT runs. */
	/* START REPORT emits a call for every WITH option whether or not the
	 * source gave one, passing -1 where it did not - so a setter has to
	 * ignore -1 rather than take it, or a report that set its margins in an
	 * OUTPUT section would have them wiped the moment it started. None of
	 * these has a meaningful negative value anyway. */
	printc("public void setPageLength(int? n) { if (n>=0) Driver.pageLength=n.Value; }");
	printc("public void setLeftMargin(int? n) { if (n>=0) Driver.leftMargin=n.Value; }");
	printc("public void setRightMargin(int? n) { if (n>=0) Driver.rightMargin=n.Value; }");
	printc("public void setTopMargin(int? n) { if (n>=0) Driver.topMargin=n.Value; }");
	printc("public void setBottomMargin(int? n) { if (n>=0) Driver.bottomMargin=n.Value; }");
	printc("public void setTopOfPage(string s) { if (s!=null) Driver.topOfPage=s; }");

  if (order_by_type==1) {
	/* The ordered path calls startReportOrdered and finishReportReordered,
	 * which had no definitions at all - so a report with an ORDER BY could
	 * not be compiled. They are defined here.
	 *
	 * The ordering itself is not done: print_report_table's "make the
	 * table" phase emits nothing, so there is no temp table to collect
	 * rows into and re-read in order. Rather than quietly produce a report
	 * in the wrong order, the start says so once and the report then runs
	 * unordered - which is visible, and leaves the rows themselves right. */
	printc("private bool _orderedWarned=false;");
	printc("private void startReportOrdered() {");
	printc("   if (!_orderedWarned) {");
	printc("      _orderedWarned=true;");
	printc("      Console.Error.WriteLine(\"This report has an ORDER BY that is not applied: \"");
	printc("         + \"the ordered report path is not implemented, so its rows come out \"");
	printc("         + \"in the order they were fed to it.\");");
	printc("   }");
	printc("   startReport();");
	printc("}");
	printc("private void finishReportReordered() { finishReport(); }");
   	printc("private void startReportReordered(string lvOutfile,string toWhat) {");
  } else {
   	printc("public void startReport(string lvOutfile,string toWhat) {");
  }
   printc("   Driver.outputLoc=lvOutfile.Trim();\n");
   printc("   Driver.outputMode=toWhat;\n");
  if (order_by_type==1) {
   printc("   startReportOrdered();");
  } else {
   printc("   startReport();");
  }
   printc("}");
   printc("#");

  if (order_by_type==1) {
   printc("private void startReportReordered() {");
  } else {
   printc("public void startReport() {");
  }
   tmp_ccnt++;
  printc ("if (Driver.linesInHeader      ==-1)  Driver.linesInHeader=%d;", report_format_section->lines_in_header);
  printc ("if (Driver.linesInFirstHeader==-1)   Driver.linesInFirstHeader=%d;", report_format_section->lines_in_first_header);
  printc ("if (Driver.linesInTrailer     ==-1)  Driver.linesInTrailer=%d;", report_format_section->lines_in_trailer);
  printc("makeAggregates();");




  A4GL_assertion(report_orderby_section==0, "No order by section (not even implicit)");
  if (report_orderby_section->variables) {
  	a=report_orderby_section->variables->list.list_len;
  	//print_bind_dir_definition_g(report_orderby_section->variables,1,'O');
  } else {
	//printc("_ordbind=NULL;");
	a=0;
  }


  switch ( report_orderby_section->rord_type ) {
        case REPORT_ORDERBY_IMPLICIT: 	
  					printc ("Driver.acl_rep_ordcnt=%d; // 1\n",a); 	break;
        case REPORT_ORDERBY_EXTERNAL: 	
  					printc ("Driver.acl_rep_ordcnt=%d; // 2\n",a); 	break;
        case REPORT_ORDERBY: 		
  					printc ("Driver.acl_rep_ordcnt=%d; // 3\n",a); 	break;
  }
  


#ifdef OBSOLETE
  if (order_by_type==1) {
                printc ("Driver.fgl_rep_orderby=1; /* ORDER BY */\n");
        } else {
                printc ("Driver.fgl_rep_orderby=2; /* ORDER EXTERNAL BY */\n"); // external - no further ordering required
  }
#endif


  printc ("Driver.isStarted=false;\n");
  //printc ("_assigned_ordbind=0;\n");

  pr_nongroup_report_agg_clr(aggregates);

  //cnt=print_param_g ('r',"report",parameters);
  cnt=0;
  if (parameters) {
  cnt=parameters->list.list_len;
	}

/*
  if (report_orderby_section->variables) {
  	print_bind_set_value_g(report_orderby_section->variables,'O'); 
  }
*/



  printc ("Driver.usedData=false;\n");
  printc ("Driver.isStarted=true;\n");






  if (rep_type == REP_TYPE_NORMAL) {
   	print_output_rep_normal (report_output_section, report_cnt, namespaced_report_name);
  } else {
    	print_output_rep_pdf (report_output_section, report_cnt, namespaced_report_name);
  }



  tmp_ccnt--;
  printc("}");


#ifdef NDEF

;printc("#");
  set_nonewlines();
  printc("public void outputToReport(");
      if (parameters)
        {
          for (a = 0; a < parameters->list.list_len; a++)
            {
              if (a)
                printc (",");
compile_cs.c:char *return_datatype (int a);
compile_cs.c:			    		printc ("%s %s=false;", return_datatype (dtype_val), vname);
compile_cs.c:			    		printc ("%s %s=null;", return_datatype (dtype_val), vname);
compile_cs.c:		printc("%s _step_%d,_end_%d;", return_datatype(expr_datatype(0,0,r->cmd_data.command_data_u.for_cmd.var)),  
compile_cs.c:		printc ("%s fake_rval=false; /* FGLCHECK: - the function needs to return a value but there is a 4gl RETURN without any values.... */", return_datatype (dtypes[0]));
compile_cs.c:		printc ("%s fake_rval=null; /* FGLCHECK: - the function needs to return a value but there is a 4gl RETURN without any values.... */", return_datatype (dtypes[0]));
compile_cs.c:return_datatype (int a)
compile_cs.c:		  printc ("out %s OutVar_%d", return_datatype (dtypes[a]), a);
compile_cs.c:	      printc ("out %s OutVar_%d", return_datatype (dtypes[a]), a);
compile_cs.c:	  printc ("%s InVar_%s", return_datatype (get_binding_dtype (parameters->list.list_val[a])),
compile_cs.c:				return_datatype (dtypes[0]), nreturns, dtypes);
compile_cs.c:	      printc ("public %s %s %s ( ", get_override_char(function_definition->funcname),return_datatype (dtypes[0]), function_definition->funcname, nreturns);
compile_cs.c:	      printc ("%s InVar_%s", return_datatype (get_binding_dtype (function_parameters->list.list_val[a])),
compile_cs.c:	      printc ("out %s OutVar_%d", return_datatype (dtypes[a]), a);
dump_report.c:              printc ("%s InVar_%s", return_datatype (get_binding_dtype (parameters->list.list_val[a])),
dump_report.c:              printc ("%s InVar_%s", return_datatype (get_binding_dtype (parameters->list.list_val[a])),
dump_report.c:              printc ("%s InVar_%s", return_datatype (get_binding_dtype (parameters->list.list_val[a])),
dump_report.c:		printc("%s %s;", return_datatype (get_binding_dtype (parameters->list.list_val[a])), tr_dot_to_underscore (generation_get_variable_usage (parameters->list.list_val[a]))
                      tr_dot_to_underscore (generation_get_variable_usage (parameters->list.list_val[a])));
            }
        }

  printc(") { ");
  clr_nonewlines();
  if (order_by_type==1) {
	printc("/* SAVE DATA FOR NOW */");
	
  }



  printc("}");
#endif


	printc("#");
  	if (order_by_type==1) {
		printc("private void finishReportOrdered() {");
	} else {
		printc("public void finishReport() {");
	}
	tmp_ccnt++;
        printc("if (!Driver.isStarted) {");
	printc("   throw new ApplicationException(\"You cannot FINISH REPORT - because the report has not been started\");");
	printc("}");
	printc("Driver.finishUp();");
	tmp_ccnt--;
	printc("}");
	printc("#");


	if (order_by_type==1) {
		print_make_report_table(funcname, namespaced_report_name, cnt,parameters, report_orderby_section) ;
  		set_nonewlines();
  		printc("private void SendDataReordered(");
	} else {
  		set_nonewlines();
  		printc("public void SendData(");
	}
      if (parameters)
        {
          for (a = 0; a < parameters->list.list_len; a++)
            {
              if (a)
                printc (",");
              printc ("%s InVar_%s", return_datatype (get_binding_dtype (parameters->list.list_val[a])),
                      tr_dot_to_underscore (generation_get_variable_usage (parameters->list.list_val[a])));
            }
        }

  printc(") { ");
  clr_nonewlines();


  printc ("   int _p;\n");
  printc("#");
  printc ("   if (!Driver.isStarted) {");
  printc ("       throw new ApplicationException(\"A report cannot accept data as it has not been started\");");
  printc ("   }\n");


  /* ordGroup is declared whatever the report looks like, because the code
   * below uses it unconditionally. It used to be declared inside this "if
   * (cnt)" - so a report with no ORDER BY emitted the uses and not the
   * declaration, and the generated method would not compile. */
  printc("   /* Are we in a different 'group' ? Trigger any AFTER GROUP OF ...  */");
  printc("   int ordGroup=-1;");

  if (cnt) {
	int ord_iter;
	printc("   if (Driver.usedData) {");
        if (report_orderby_section->variables) {
	for (ord_iter=0;ord_iter<report_orderby_section->variables->list.list_len;ord_iter++) {
		char *s1;
		char *s2;
		s1=(generation_get_variable_usage_as_string (report_orderby_section->variables->list.list_val[ord_iter]->expr_str_u.expr_variable_usage_with_asc_desc->var_usage));
		s2=tr_dot_to_underscore (generation_get_variable_usage_as_string (report_orderby_section->variables->list.list_val[ord_iter]->expr_str_u.expr_variable_usage_with_asc_desc->var_usage));
  		printc ("   if (ordGroup==-1 && !%s.Equals(InVar_%s)) ordGroup=%d;", s1,s2,ord_iter+1);
	}
	}
	printc("}");
  }

  printc ("   if (ordGroup>0) {");
  printc ("         for (_p=Driver.acl_rep_ordcnt;_p>=ordGroup;_p--) {AfterGroup(_p);}\n   }\n");
  //
      if (parameters)
        {
          for (a = 0; a < parameters->list.list_len; a++)
            {
              printc ("   %s=InVar_%s;",  (generation_get_variable_usage (parameters->list.list_val[a])), tr_dot_to_underscore (generation_get_variable_usage (parameters->list.list_val[a])));
            }
        }
  //
  tmp_ccnt++;
  pr_report_agg(aggregates);
  tmp_ccnt--;
  //printc ("   AfterData(0);", namespaced_report_name);

  printc("   /* Now trigger any before group of ... */");
  printc ("   if (Driver.usedData==false) {ordGroup=1;}\n");
  printc ("   if (ordGroup>0) {");

  //if (rep_type == REP_TYPE_NORMAL) {
  //printc ("        print(0,1,0,-1);\n"); 
  //}
  printc ("        Driver.usedData=true;");
  printc ("        for (_p=ordGroup;_p<=Driver.acl_rep_ordcnt;_p++) {");
  printc ("               BeforeGroup(_p);");
  printc ("        }");
  printc ("   }");
  printc ("   Driver.usedData=true;\n");
/* Dont know if this should be before or after the ON EVERY ROW */
  printc ("   onEveryRow();\n");
  printc ("}");



  print_format_section(report_format_section,report_cnt,rep_type, parameters, aggregates);
  printc("private void makeAggregates() {");
  tmp_ccnt++;
  if (aggregates) {
  	int z;
  	for (z = 0; z < aggregates->list.list_len; z++) {
        	struct s_expr_agg *agg;
		char t;
		int a;
        	A4GL_assertion(aggregates->list.list_val[z]->expr_type!=ET_EXPR_AGGREGATE,"Expecting an aggregate");
        	agg=aggregates->list.list_val[z]->expr_str_u.expr_agg;
      		a = agg->expr_num;
      		t = agg->agg_type;
		local_print_agg_set(t,a);
  	}
 tmp_ccnt--;
 printc("}" );
}


  print_report_ctrl (report_cnt, report_orderby_section->rord_type, namespaced_report_name,rep_type, report_format_section, report_orderby_section, aggregates);

  tmp_ccnt--;
  printc ("\n} /* end of report */\n");
  return 1;
}







int dump_report (struct s_report_definition *report_definition) {
//int a;
//int cnt;
//int order_by_type;
//char *asc_desc;
expr_str_list *parameters;
//char namespaced_report_name[256];

parameters=expand_parameters(&report_definition->variables, report_definition->parameters);

return dump_report_generic (report_definition->n_namespace,report_definition->funcname, report_definition->function_type==E_FTYPE_STATIC, REP_TYPE_NORMAL,
parameters,
 &report_definition->variables,
report_definition->report_orderby_section, report_definition->report_output_section , report_definition->reportFormatSection, &report_definition->aggregates

);


}



int dump_pdf_report (struct s_pdf_report_definition *report_definition) {
expr_str_list *parameters;
parameters=expand_parameters(&report_definition->variables, report_definition->parameters);
return dump_report_generic (
			report_definition->n_namespace,report_definition->funcname, report_definition->function_type==E_FTYPE_STATIC, REP_TYPE_PDF,
			parameters, &report_definition->variables,
			report_definition->report_orderby_section, 
			report_definition->report_output_section , report_definition->reportFormatSection, &report_definition->aggregates

);

}









void print_make_report_table(char *funcname, char *namespaced_report_name, int cnt,expr_str_list *parameters, struct s_report_orderby_section *report_orderby_section) {
int a;
char *asc_desc;
	asc_desc=malloc(report_orderby_section->variables->list.list_len+1);
	for (a=0;a<report_orderby_section->variables->list.list_len;a++) {
		asc_desc[a]=report_orderby_section->variables->list.list_val[a]->expr_str_u.expr_variable_usage_with_asc_desc->asc_desc;
	}
	asc_desc[a]=0;


	printc("public void startReport(string lvOutfile,string toWhat) { ");
	printc("   Driver.outputLoc=lvOutfile.Trim(); Driver.outputMode=toWhat;");
	printc("   startReport();");
	printc("}");
	printc("#");
	printc("public void startReport() {");
	tmp_ccnt++;
        print_report_table (funcname , 'M', cnt,asc_desc,parameters,report_orderby_section->variables);
	tmp_ccnt--;
        //print_report_table (funcname , 'I', cnt,asc_desc,parameters,report_orderby_section->variables);
	printc("}");
	printc("#");

	set_nonewlines();
        printc("public void SendData(  ");
      if (parameters)
        {
          for (a = 0; a < parameters->list.list_len; a++)
            {
              if (a)
                printc (",");
              printc ("%s InVar_%s", return_datatype (get_binding_dtype (parameters->list.list_val[a])),
                      tr_dot_to_underscore (generation_get_variable_usage (parameters->list.list_val[a])));
            }
        }
	printc(") { ");
	clr_nonewlines();

	tmp_ccnt++;
        print_report_table (funcname , 'R', cnt,asc_desc,parameters,report_orderby_section->variables);
	tmp_ccnt--;
	printc("}");
	printc("#");


      printc("public void finishReport() {");
	tmp_ccnt++;


      if (report_orderby_section->variables)
        {
	printc("/* We'll have our own local copy of the variables... */");
	printc("/* So we can fetch them without splatting the originals. */");
	printc("/* so - although these have the same name - dont confuse them with the class level ones */");
          for (a = 0; a < parameters->list.list_len; a++)
            {
		printc("%s %s;", return_datatype (get_binding_dtype (parameters->list.list_val[a])), tr_dot_to_underscore (generation_get_variable_usage (parameters->list.list_val[a]))
);
            }
        }
      printc ("#");
      printc("   startReportReordered();");
        print_report_table (funcname , 'E', cnt,asc_desc,parameters,report_orderby_section->variables);
	printc("finishReportReordered();");
	tmp_ccnt--;
      printc ("}\n");
	printc("#");

}
