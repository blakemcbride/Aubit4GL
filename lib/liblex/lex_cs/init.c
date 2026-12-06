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
# $Id: init.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $
*/

#include "a4gl_lib_lex_fgl_int.h"
#ifndef lint
	static char const module_id[] =
		"$Id: init.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $";
#endif
void printc (char *fmt, ...);

void print_function_variable_init (void);
int A4GL_doing_pcode (void);

#define PRINT_CONSTANTS

/*
void
print_module_variable_init (void)
{
	// Does nothing...
}
*/
void
print_function_variable_init (void)
{
	/*
if (!A4GL_doing_pcode()) {
  printc ("init_module_variables();");
  print_nullify ('F');
}
*/
}

#ifdef X
void print_Constant(int type, char *vv) {
#ifdef PRINT_CONSTANTS
	if (type==1) {
		printc("char *%s;",vv);
	}
	if (type==2) {
		printc("int %s;",vv);
	}
#endif
}
#endif
