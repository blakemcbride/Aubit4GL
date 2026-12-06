#ifdef CRAP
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
# $Id: binding.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $
*/

/**
 * @file
 * 
 * Please describe me here
 */


#include "a4gl_lib_lex_fgl_int.h"
#ifndef lint
	static char const module_id[] =
		"$Id: binding.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $";
#endif

//extern int ibindcnt;
//extern int obindcnt;
#ifndef dll_import
#define dll_import
#endif

//dll_import struct binding_comp *ibind; //[NUMBINDINGS];
//dll_import struct binding_comp *obind; //[NUMBINDINGS];

/* these two store the string for converting the data
 * back and forth from our temporary DECLARE SECTION variables
 * and the real deal.
 * We need the temporary variables because we may well store the
 * data differently from the target database (take datetime for example)
 * We also need to be able to handle the differences betwen vendors 
 * ESQL/C types...
 *
*/
char buff_in[100000];
char buff_out[100000];

#define ONE_NOT_ZERO(x) (x?x:1)

void print_conversions (char i);
void make_sql_bind (char *sql, char *type);
char *
make_sql_bind_expr (char *sql, char *type);
//static char *get_sql_type (int a, char ioro);
void printc (char *fmt, ...);
void printh (char *fmt, ...);
int esql_type (void);
void liblex_add_ibind(int dtype,char *var) ;
//static char* get_sql_type_infx (int a, char ioro);
//static char *get_sql_type_postgres (int a, char ioro);
//static char *get_sql_type_sap (int a, char ioro);
//static char *get_sql_type_ingres (int a, char ioro);
//char * A4GL_dtype_sz (int d, int s);
//struct binding_comp *ensure_bind(long *a_bindp,long need, struct binding_comp *b) ;




void
print_conversions (char i)
{
  if (i == 'i')
    {
      printc ("%s /* buff_in */\n", buff_in);
    }
  if (i == 'o')
    {
      printc ("{if (A4GL_get_a4gl_status()==0) { %s } }/* buff_out */\n", buff_out);
    }
  if (i == 'I')
    {
      printh ("%s /* buff_in */\n", buff_in);
    }
  if (i == 'O')
    {
      printh ("{ if (A4GL_get_a4gl_status()==0) { %s } }/* buff_out */\n", buff_out);
    }
  if (i=='0') {
	strcpy(buff_in,"");
	strcpy(buff_out,"");
  }

}
/* Everything above was disabled wholesale behind #ifdef CRAP, which also
   disabled A4GL_dtype_sz - a function compile_cs_sql.c calls, so report
   modules failed to generate with an undefined symbol at dlopen time.
   Close the guard here: the dtparts table, decode_datetime and
   A4GL_dtype_sz below are live and are all that is needed. */
#endif /* CRAP */

#include <stdio.h>
#include <string.h>










char *dtparts[]={
		"YEAR",
		"MONTH",
		"DAY",
		"HOUR",
		"MINUTE",
		"SECOND",
		"FRACTION"
};


static char *decode_datetime(int a) {
	int pt1;
	int pt2;
	int fr;
	char ps1[200];
	char ps2[200];
	static char buff[200];

	//printf("Decode : %x\n",a);
	if (((a/16)%16)<=10)  {
		pt1=(((a/16)%16)-1);
	} else {
		pt1=6;
	}
	//printf("pt1=%d\n",pt1);
	strcpy(ps1,dtparts[pt1]);
	
	if ((a%16)<=6) {
		pt2=(a%16)-1;
		//pt2=pt2/2;
		strcpy(ps2,dtparts[pt2]);
	} else {

		pt2=6;
		fr=(a % 16)-6;
		//printf("pt2=%d x2\n",pt2);
		sprintf(ps2,"%s(%d)",dtparts[pt2],fr);
	}
	sprintf(buff," %s TO %s",ps1,ps2);
	//printf("%d to %d\n",pt1,pt2);
	return buff;
}



char *
A4GL_dtype_sz (int d, int s)
{
  static char buff[256];
  switch (d & 15)
    {
    case 1:
    case 2:
    case 3:
    case 4:
    case 7:
    case 6:
    case 11:
    case 12:
      return "";

    case 10:
	strcpy(buff, decode_datetime(s));
	return buff;

    case 8:
    case 5:                     /* decimal */
      return "(32,16)";

    case 0:
    case 13:
      snprintf (buff, sizeof (buff), "(%d)", s);
      return buff;

    case 14:
      snprintf (buff, sizeof (buff), " year to second(5)");
      return buff;
    }
  return "";
}

