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
# $Id: errfile.c,v 1.30 2009-05-27 12:57:19 mikeaubury Exp $
#
*/

/**
 * @file
 * File error writing
 *
 * @todo Add Doxygen comments to file
 * @todo Take the prototypes here declared. See if the functions are static
 * or to be externally seen
 * @todo Doxygen comments to add to functions
 */

/*
=====================================================================
		                    Includes
=====================================================================
*/

//change this tp HAVE_SHARE_H
//#ifdef __NATIVE_WINDOWS__
#if HAVE_SHARE_H
#include <share.h>
#endif

#include "a4gl_libaubit4gl_int.h"


/*
=====================================================================
                    Variables definitions
=====================================================================
*/

static char buff[2048];
static FILE *fout = 0;

/*
 * Open the compiler's error report. Normally <module>.err. If A4GL_ERRFILE is set the report goes
 * there instead, and "-" means standard output - so an editor can read the diagnostics from a
 * check-only compile (A4GL_LEXTYPE=NULL) without anything being written to disk.
 */
static FILE *
open_errreport (char *fname, const char *mode)
{
  char *redirect = acl_getenv ("A4GL_ERRFILE");
  if (redirect && *redirect)
    {
      if (strcmp (redirect, "-") == 0)
	return stdout;
      fname = redirect;
    }
  return A4GL_mja_fopen (fname, (char *) mode);
}

static void
close_errreport (FILE * f)
{
  if (f == stdout)
    {
      fflush (stdout);
      return;
    }
  fclose (f);
}
static long le;
static int errline;
static char crlf[20]="\n";
/*
=====================================================================
                    Functions prototypes
=====================================================================
*/

void A4GL_find_nl (FILE * f, long fp, long *s, long *e);
void A4GL_prerrmark (FILE * f, int a);
//void A4GL_write_errfile_many_errors(char *errfile,FILE *fin,struct s_module_error *e,int cnt);

/*
=====================================================================
                    Functions definitions
=====================================================================
*/

/**
 * Write to error file.
 *
 * The error file is a copy of the source file with an error on it.
 * Used by the compiler.
 *
 * @param f A pointer to the source file name.
 * @param fname The error file name.
 * @param as Position in the file
 * @param lineno Line number on the source file.
 */
FILE *
A4GL_write_errfile (FILE * f, char *fname, long as, int lineno)
{
  int a;
  long s2, e;
  long s;
  int b;
  //int errorno;

#ifdef __WIN32__
  fout = open_errreport (fname, "wb");
#else
  fout = open_errreport (fname, "w");
#endif
  if (fout == 0)
    {
      PRINTF ("Unable to open %s\n", fname);
      A4GL_fgl_die (2);
    }
  //errorno = ferror (f);



  /* find the nearest NL */
  A4GL_find_nl (f, as, &s2, &e);
  if ((as - s2) <= 0)
    {
      as -= 2;
      A4GL_find_nl (f, as, &s2, &e);
    }
#ifdef DEBUG
  A4GL_debug ("s2=%ld e=%ld", s2, e);
#endif
  s = e + 1;
  errline = lineno;
  rewind (f);
  a = 2048;
  while (s > 0)
    {
      if (a > s)
	{
	  a = s;
	}

      b = fread (buff, 1, (size_t) a, f);
      fwrite (buff, (size_t) b, 1, fout);
      s -= a;
    }
  le = as - s2;
  if (strstr(buff,"\r\n")) {
	strcpy(crlf,"\r\n");
  } else {
	strcpy(crlf,"\n");
  }

  A4GL_prerrmark (fout, (int) (as - s2));
  return fout;
}

/**
 * Copy the rest of the bytes in the input file to the output file.
 *
 * @param f A pointer to the input source file.
 */
void
A4GL_write_cont (FILE * f)
{
  int a, s = 1;
  a = 2048;
  FPRINTF (fout, "%s",crlf);
  while (s > 0)
    {
      /* if (feof(f)) break; */
      s = fread (buff, (size_t) 1, a, f);
      fwrite (buff, (size_t) s, 1, fout);
    }
  close_errreport (fout);
}


/**
 * Find the new lines nearest to a position in a file.
 *
 * @param f The pointer to the opened file.
 * @param fp The file position where to find the new line.
 * @param s A pointer to the place where to return the position of the new line
 *   before.
 * @param e A pointer to the place where to return the position of the new line
 *   after.
 */
void
A4GL_find_nl (FILE * f, long fp, long *s, long *e)
{
  char buff[10];
  while (fp > 0)
    {
      fseek (f, fp, SEEK_SET);
      fread (buff, (size_t) 1, 1, f);
      if (buff[0] == '\n')
	break;
      fp--;
    }
  *s = fp + 1;
  buff[0] = 0;
  for (fp = *s + 1; buff[0] != '\n'; fp++)
    {
      fseek (f, fp, SEEK_SET);
      fread (buff, (size_t) 1, 1, f);
      if (feof (f))
	break;
    }
  *e = fp - 1;
}

/**
 *
 * @todo Describe function
 */
void
A4GL_prerrmark (FILE * f, int a)
{
  int b;
  FPRINTF (f, "|");
  for (b = 1; b < a - 1; b++)
    {
      FPRINTF (f, "_");
    }
  FPRINTF (f, "^%s",crlf);
  FPRINTF (f, "| Error at line %d, character %d%s", errline, (int) le,crlf);

}



/**
 * Open a file
 *
 * @param name The file name.
 * @param mode The mode for passing directy to mode.
 * @return The pointer to the opened file.
 */
FILE *
A4GL_mja_fopen (char *name, char *mode)
{
  return fopen (name, mode);
}



void
A4GL_write_errfile_many_errors (char *errfile, FILE * fin, struct s_module_error *e, int cnt)
{
  FILE *fout;
  int a;
  char lnbuff[20000];
  int ln;
  int maxed = 0;
  fout = open_errreport (errfile, "w");
  if (fout == 0)
    {
      PRINTF ("Unable to open %s\n", errfile);
      A4GL_fgl_die (2);
    }
  rewind (fin);
  ln = 0;
  if (cnt > 21)
    {
      cnt = 21;
      maxed = 1;
    }

  while (fgets (lnbuff, sizeof (lnbuff), fin))
    {
      ln++;
      FPRINTF (fout, "%s", lnbuff);
      for (a = 0; a < cnt; a++)
	{
	  if (e[a].lineno == ln)
	    {
	      FPRINTF (fout, "|%s",crlf);
	      FPRINTF (fout, "|%s%s", e[a].err_str,crlf);
	      if (a == 20 && maxed)
		{
		  FPRINTF (fout, "| ****  Too many errors - further errors ignored ****%s",crlf);
		}
	    }
	}
    }
  close_errreport (fout);
}

/* ================================== EOF ============================= */
