#include <stdlib.h>
#include <stdarg.h>
#include <string.h>
#include <ctype.h>

//#if (defined(__MACH__) && defined(__APPLE__))
//#define EXTERN_YYLVAL
//#endif
#define DEFINE_YYLVAL
/* a4gl_libaubit4gl.h first: simple.h suppresses the prototypes it also
   carries once the real library header has been seen. */
#include "a4gl_libaubit4gl.h"
#include "simple.h"


//void clr_stmt(void) ;
//void add_stmt(struct element *e);
//char * make_sql_string (char *first, ...);
int asql_yylex(void);




struct element *list=0;
int list_cnt=0;

void clr_stmt(void) {
	if (list) free(list);
	list_cnt=0;
	list=0;
}


void add_stmt(struct element *e) {
if (e->type!='W') {
	list=realloc(list,(list_cnt+1)*sizeof(struct element));
	memcpy(&list[list_cnt],e,sizeof(struct element));
	//list[list_cnt].lineno=line;
	list_cnt++;
}
}

char *
make_sql_string (char *first, ...)
{
  va_list ap;
  char *ptr = 0;
  int l;
  char *next;
  int n;

  n = 0;
  va_start (ap, first);
  ptr = strdup (first);
  l = strlen (ptr);

  while (1)
    {
      n++;
      next = va_arg (ap, char *);
      if (next == 0)
        break;
      l += strlen (next);
      l++;                      // Extra space...
      ptr = realloc (ptr, l);
      strcat (ptr, next);
    }
  return ptr;
}


int isneed_fname(int a) {
static int need_fname=0;
if (a==-1) return   need_fname;
need_fname=a;
return a;


}
int my_pretend_yyparse(void) {
int line=1;
//int in_stmt=0;
char *ptr=0;
char *ptr_new=0;
struct element *elem=0;
int a;
int into_temp=0;
int need_fname=0;
int need_delim=0;
int need_tabname=0;

	while (1) {
		isneed_fname(need_fname);
		a=asql_yylex();
		if (a==0) break;
		/* Eat up comments */

		if (need_fname) {
			if (a==KW_SPACE||a==KW_NL) continue;

			if (a==KW_IDENTIFIER||a==KW_STRING_LITERAL||a==KW_CONSTANT || a==KW_FILENAME) {
				char buff[512];
				strcpy(buff,yylval.str);
				strcpy(buff,A4GL_strip_quotes(buff));
				elem->fname=strdup(buff);
				// We also need to remove the UNLOAD ... bit...
				free(ptr); ptr=0;
				need_fname=0;
				continue;
			}
			A4GL_debug("Unknown 'a' when looking for filename %d\n",a);
			//A4GL_assertion(1,"Bad filename");
			return 0;
		}


		if (a==KW_CREATE_PROCEDURE) {
			static char buff[512*1024];
			struct element *elem_crp=0;
			strcpy(buff,yylval.str);
			while (1) {
				a=asql_yylex();
				if (a==0) break;
				strcat(buff,yylval.str);
				if (a==KW_NL) {
					line++;
				}
				if (a==KW_END_PROCEDURE) {
					break;
				}
			}
			elem_crp=acl_malloc2(sizeof(struct element));
			elem_crp->type='?';
			elem_crp->delim=0;
			elem_crp->fname=0;
			elem_crp->stmt=strdup(buff);
			add_stmt(elem_crp);
			free(elem_crp);
			continue;
		}

                if (need_delim&&(a==KW_IDENTIFIER||a==KW_STRING_LITERAL||a==KW_CONSTANT)) {
			if ((a==KW_STRING_LITERAL||a==KW_CONSTANT) &&(yylval.str[0]=='"'||yylval.str[0]=='\'')) {
                        	elem->delim=strdup(&yylval.str[1]);
                        	elem->delim[strlen(elem->delim)-1]=0;
			} else {
                        	elem->delim=strdup(yylval.str);
			}
                        free(ptr); ptr=0;
                        need_delim=0;
			continue;
                }

		if (need_tabname) {
			if (a==KW_IDENTIFIER) {
				elem->fname=strdup(yylval.str);
                        	free(ptr);ptr=0;
				need_tabname=0;
				continue;
			}
		}


		if (a==KW_OBRACE) {
			int l=strlen(yylval.str);
			if (l>1&&yylval.str[l-1]=='}') { /* complete {comment} in one token */
				char *c;
				for (c=yylval.str;*c;c++) if (*c=='\n') line++;
				continue;
			}
			while (a&&a!=KW_CBRACE) {
				a=asql_yylex();
			}
			continue;
		}

		if (a==KW_WHERE) {
			elem->type=tolower(elem->type);
		}

		if (a==KW_DELIMITER) {
			need_delim=1;
			continue;
		}

		if (a==KW_WITHOUT_HEADINGS) {
			elem->with_headings=0;
			continue;
		}

		if (into_temp==1) {
			A4GL_debug("Got into_temp - a=%d",a);
			if (a==KW_TEMP||a==KW_SPACE||a==KW_NL) ;
			else into_temp=0;
		}

		if (a==KW_INTO&&into_temp==0) into_temp++;

		if (a==KW_TEMP&&into_temp==1) {
				A4GL_debug("TEMP TABLE ? e->type was %c",elem->type);
				if (elem->type=='S'||elem->type=='s') elem->type='T';
				A4GL_debug("TEMP TABLE ? e->type now %c",elem->type);

		}

		if (a==KW_MINUS_MINUS) {
			continue; /* lexer already consumed the rest of the line; the newline follows as KW_NL */
		}

		if (a==KW_NL) {
			line++;
		}

		if ((a==KW_NL||a==KW_SPACE)&&elem==0) {
			continue;
		}


		if (a==KW_SEMI) { 
			if (ptr) {
				elem->stmt=ptr; 
				add_stmt(elem); 
				free(elem); 
			} else {
				if (elem ) {
				        elem->stmt=ptr;
        				add_stmt(elem);
        				free(elem);
        				elem=0;
				}
			}
			elem=0; ptr=0;continue;
		}

		if (elem==0) {
			elem=acl_malloc2(sizeof(struct element));
			elem->type='?';
			elem->delim=0;
			elem->fname=0;
			elem->with_headings=1;
		}


		A4GL_assertion(elem==0,"No element");

		if (elem->type=='?') {
			if (a==KW_LOAD)   {elem->type='L';need_fname=1;}
			if (a==KW_UNLOAD) {elem->type='C';need_fname=1;}

			if (a==KW_OUTPUT_TO) {elem->type='X';need_fname=1;}
			if (a==KW_OUTPUT_TO_PIPE) {elem->type='Y';need_fname=1;}

			if (a==KW_UPDATE) elem->type='U';
			if (a==KW_INSERT) elem->type='I';
			if (a==KW_DELETE) elem->type='D';
			if (a==KW_SELECT) elem->type='S';
			if (a==KW_EXPLAIN) elem->type='E';

			if (a==KW_INFO_COL) {elem->type='1';need_tabname=1;}
			if (a==KW_INFO_STAT) {elem->type='2';need_tabname=1;}
			if (a==KW_INFO_TABLES) elem->type='3';
			if (a==KW_INFO_PRIV) {elem->type='4';need_tabname=1;}
			if (a==KW_INFO_IDX) {elem->type='5';need_tabname=1;}

			if (elem->type=='?') {
				if (A4GL_aubit_strcasecmp(yylval.str,"SHOW")==0) {
					elem->type='S';
				} else {
					elem->type='O';
				}
			}

			elem->lineno=line;
			into_temp=0;
		}

		if (ptr==0) ptr_new=strdup(yylval.str);
		else        ptr_new=make_sql_string(ptr,yylval.str,0);

		if (ptr) {
			free(ptr); ptr=0;
		}
		ptr=ptr_new;
		

		
	}

if (elem) {
	elem->stmt=ptr;
	add_stmt(elem);
	free(elem);
	elem=0;
}
return 1;

}
