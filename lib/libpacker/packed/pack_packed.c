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
# $Id: pack_packed.c,v 1.52 2013-07-12 13:00:31 mikeaubury Exp $
#*/

/**
 * @file
 * packed packer
 *
 * NOTE: it seems that on Windows calls originating in plug-in dll will go directly to
 * function called, if it's defined in same plug-in, and bypass the API.
 * On Linux, all calls would go via API regardless...
 *
 * @todo Doxygen comments to add to functions
 */

/*
=====================================================================
		                    Includes
=====================================================================
*/

#include "a4gl_lib_packer_packed_int.h"
#include <errno.h>
/*
=====================================================================
                    Constants definitions
=====================================================================
*/

/*  Do we want the output indented ? */
#define INDENT

#ifdef IGNORE_HTONS_ETC
#define a4gl_htons(x) x
#define a4gl_htonl(x) x
#define a4gl_ntohs(x) x
#define a4gl_ntohl(x) x
#endif

/*
-----------------------------------------------------------------------------
 PORTABLE
   Set if we are going to use network style integers
   Not set if we are going to use native integers
 (On some platforms these may be the same, on others they won't be)
-----------------------------------------------------------------------------
*/
#include <ctype.h>

/*
=====================================================================
                    Variables definitions
=====================================================================
*/


FILE *infile = 0;
FILE *outfile = 0;

char ibuff[20000];		/* Input line buffer */

int attrok = 0;
int contentok = 0;
int is_in_mem = 0;

/*
=====================================================================
                    Functions prototypes
=====================================================================
*/

char *A4GL_find_attr (char *s, char *n);	/* Extract a specified attribute from a string */
char *A4GL_find_contents (char *s);	/* Extract the tag contents from a string */

//int A4GLPacker_input_short (char *name, short *val, int ptr, int isarr);
//int A4GLPacker_A4GLPacker_output_short (char *name, short val, int ptr, int isarr);

/*
=====================================================================
                    Functions definitions
=====================================================================
*/

#ifndef PACKER_EXT
#define PACKED_EXT acl_getenv("A4GL_PACKED_EXT")
#endif



#ifdef _TESTING_
/**
 * Internal helper function
 *
 * @todo Describe function
 */
static void chk (void *x);

static void
chk (void *x)
{
  if ((int) x < 10000)
    {
      printf ("Suspect pointer...\n");
      exit (0);
    }
}
#endif

/*
--------------------------------
--- API Functions
--------------------------------
*/

/*
-------------------------------------------------------------
 File IO routines
-------------------------------------------------------------
*/


char *A4GLPacker_A4GL_get_packer_ext(void) {
	return PACKED_EXT;
}

int A4GLPacker_A4GL_pack_remove_file(char *fname) {
	char buff[512];
      	sprintf (buff, "%s%s",fname,PACKED_EXT);
	return A4GL_delete_file(buff);
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_A4GL_open_packer (char *basename, char dir,char *packname,char *version)
{
  char buff[256];
  is_in_mem = 0;

  if (toupper (dir) == 'O')  {
	char *override;
	override=acl_getenv_not_set_as_0 ("OVERRIDE_PACKER_OUTPUT");
	if (override==NULL) {
                if (A4GL_isyes(acl_getenv("A4GL_LOCALOUTPUT"))) {
                        char *b;
                        b=strrchr(basename,'/');
                        if (b) basename=b+1;
                }

      		sprintf (buff, "%s%s", basename,PACKED_EXT);
	} else {		
		strcpy(buff, override);
	}
      outfile = fopen (buff, "wb"); 

    if (outfile) {
		  A4GL_set_last_outfile (buff);
		  return 1;
	}
    return 0;
  }

  if (toupper (dir) == 'I')
    {
        if (!A4GL_strendswith(basename,PACKED_EXT)) {
                sprintf (buff, "%s%s", basename, PACKED_EXT);
        } else {
                sprintf (buff, "%s", basename);
        }

      infile = A4GL_open_file_dbpath (buff);
      if (infile) {
#ifdef DEBUG
		A4GL_debug("Got infile : %p\n",infile);
#endif
	return 1;
	}
      return 0;
    }





  return 0;

}

/**
 *
 * @todo Describe function
 */
void
A4GLPacker_A4GL_close_packer (char dir)
{
  if (toupper (dir) == 'O') {
    if (outfile) {
	    fclose (outfile);
    } else {
	    // funny - nothing opened...
#ifdef DEBUG
	    A4GL_debug("Couldn't close packer - it wasn't open");
#endif
    }
  }

  if (toupper (dir) == 'I') {
	  if (infile) {
    		fclose (infile);
	  } else {
	    // funny - nothing opened...
#ifdef DEBUG
	    A4GL_debug("Couldn't close packer - it wasn't open");
#endif
	  }
  }
}

/*
----------------------------------------------------------------------------
 Output routines
----------------------------------------------------------------------------
*/

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_start_array (char *s, int type, int len)
{
int a;
  a=A4GLPacker_output_long (s, len, 0, -1);
  return a;
  /* return fwrite(&len,1,sizeof(len),outfile); */
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_end_array (char *s, int type, int len)
{
  return 1;
}


/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_short (char *name, short val, int ptr, int isarr)
{
#ifdef DEBUG
  A4GL_debug ("Outputing SHORT %s : 0x%x", name, val);
#endif
  val = a4gl_htons (val);
  return fwrite (&val, 1, sizeof (val), outfile);
}

int
A4GLPacker_output_char (char *name, char val, int ptr, int isarr)
{
#ifdef DEBUG
  A4GL_debug ("Outputing CHAR %s : 0x%x", name, val);
#endif
  return fwrite (&val, 1, sizeof (char), outfile);
}


/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_int (char *name, int val, int ptr, int isarr)
{
  if (sizeof (int) != sizeof (short))
    {
      return A4GLPacker_output_long (name, val, ptr, isarr);
    }
  else
    {
      return A4GLPacker_output_short (name, val, ptr, isarr);
    }
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_long (char *name, long val, int ptr, int isarr)
{
  int a;
#ifdef DEBUG
  A4GL_debug ("Outputing LONG %s - 0x%lx (%lx)\n", name, val,a4gl_htonl (val));
#endif
  val = a4gl_htonl (val);
  a = fwrite (&val, 1, sizeof (val), outfile);
#ifdef DEBUG
  A4GL_debug ("a=%d\n", a);
#endif
  return a;
}


/**
 *
 * @todo Describe function
 */
int
//A4GLPacker_output_bool (char *name, short val, int ptr, int isarr)
A4GLPacker_output_bool (char *name, int val, int ptr, int isarr)
{
  return A4GLPacker_output_short (name, val, ptr, isarr);
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_string (char *name, char *val, int ptr, int isarr)
{
  int a;
  if (val==0) val="";

  //printf ("Output string - %s length first (%d) pos=%ld\n", val,strlen (val), ftell (outfile));
	//fflush(stdout);
	
#ifdef DEBUG
  A4GL_debug ("Output string - length first (%zu)", strlen (val));
  A4GL_debug ("Output string -  pos=%ld", ftell (outfile));
#endif
  A4GLPacker_output_long (name, strlen (val), ptr, isarr);
#ifdef DEBUG
  A4GL_debug ("outputing string itself (%s)", val);
#endif
  a = fwrite (val, 1, strlen (val), outfile);

  if (strlen (val) == 0)
    a = 1;
#ifdef DEBUG
  A4GL_debug ("pos now = %ld", ftell (outfile));
#endif

  //printf("Written\n");fflush(stdout);

  return a;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_double (char *name, double val, int ptr, int isarr)
{
/*  FIX PORTABILITY.... */
  return fwrite (&val, 1, sizeof (val), outfile);
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_start_struct (char *s, char *n, int ptr, int isarr)
{
#ifdef DEBUG
  A4GL_debug ("Starting struct %s\n", s);
#endif
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_end_struct (char *s, char *n)
{
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_start_union (char *s, char *en, int e,char *n, int ptr, int isarr, void* enumcallback)
{
if (!output_int(en,e,ptr,isarr)) return 0;
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_nullptr (char *s,char *sname, int isunion)
{
  char n = 0;
  return fwrite (&n, 1, sizeof (n), outfile);
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_okptr (char *s)
{
  char n = 1;
  return fwrite (&n, 1, sizeof (n), outfile);
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_end_union (char *s, char *en, int e,char *n)
{
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_output_enum (char *rn, char *name, char *s, int d,int arr)
{
  return A4GLPacker_output_int (name, d, 0, -1);
}


/*
------------------------------------------------------------------------------
 Input Routines
------------------------------------------------------------------------------
*/


/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_start_array (char *s, int type, int *len)
{
  int a;
  a = A4GLPacker_input_int (s, len, 0, -1);
#ifdef DEBUG
  if (!a) { A4GL_debug("Failed to read array %s",s); }
  A4GL_debug ("ARRAY %s - Length of array=%d", s, *len);

#endif
  return a;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_end_array (char *s, int type)
{
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_short (char *name, short *val, int ptr, int isarr)
{
  int a;
  a = fread (val, 1, sizeof (short), infile);
  *val = a4gl_ntohs (*val);
  if (!a) { 
#ifdef DEBUG
A4GL_debug("Failed to read short %s",name); 
#endif
}
  return a;

}



/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_int (char *name, int *val, int ptr, int isarr)
{
int a;

  *val=0;

  //if (sizeof (int) != sizeof (short)) // 32 or 64 Bit ?
  if (sizeof (int) != sizeof (short)) // 32 or 64 Bit ?
    {
      long z=0;
      a=A4GLPacker_input_long (name, &z, ptr, isarr);
#ifdef DEBUG
	A4GL_debug("Read : %ld",  z);
#endif
	*val=z;
    }
  else
    {
      a=A4GLPacker_input_short (name, (short *) val, ptr, isarr);
#ifdef DEBUG
	A4GL_debug("Read : %d", * (int *) val);
#endif
    }
  if (!a) { 
#ifdef DEBUG
A4GL_debug("Failed to read int %s",name); 
#endif
}
return a;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_long (char *name, long *val, int ptr, int isarr)
{
  int a;
  /* long n; */
  a = fread (val, 1, sizeof (long), infile);
  //if (ferror(infile)) { printf("ferr too %d\n",errno); }
#ifdef DEBUG
  A4GL_debug("LONG Got %s %lx %lx",name,*val, a4gl_ntohl (*val));
#endif
  *val = a4gl_ntohl (*val);
  if (!a) { 
#ifdef DEBUG
A4GL_debug("Failed to read long %s",name); 
#endif
}
  return a;
}


int
A4GLPacker_input_char (char *name, char *val, int ptr, int isarr)
{
  int a;
  /* long n; */
  a = fread (val, 1, sizeof (char), infile);
  if (!a) { 
#ifdef DEBUG
A4GL_debug("Failed to read char %s",name); 
#endif
}
  return a;
}


/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_bool (char *name, int *val, int ptr, int isarr)
{
  return A4GLPacker_input_short (name, (short *) val, ptr, isarr);
}


/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_string (char *name, char **val, int ptr, int isarr)
{
long l;
int a;
char *xptr;

#ifdef DEBUG
  A4GL_debug ("Inputing string '%s'", name);
#endif
//  A4GL_debug ("xxxxxxxxxxxx calling A4GLPacker_input_long()");

  if (!A4GLPacker_input_long (name, &l, 0, -1)) {
#ifdef DEBUG
	  A4GL_debug ("wwwwwwwwwwwwwww ZERO!");
#endif
	return 0;
  }
  A4GL_assertion(l<0||l>64000,"Dubious length of string") ;
#ifdef DEBUG
  A4GL_debug ("Got length as 0x%ld", l);
#endif
	xptr=acl_malloc2_With_Context (l+1);	/* Extra 1 for the \0 */
 A4GL_assertion(xptr==0,"Failed to allocate memory");
  *val = xptr;
  memset(xptr,0,l+1);
  a = fread (xptr, 1, l, infile);
  
  if (a == 0 && l == 0)
    return 1;
#ifdef DEBUG
A4GL_debug("Got string : %s",*val);
#endif
  return a;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_double (char *name, double *val, int ptr, int isarr)
{
  return fread ((char *)val, 1, sizeof (*val), infile);
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_start_struct (char *s, char *n, int ptr, int isarr)
{
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_end_struct (char *s, char *n)
{
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_start_union (char *s, char *en, int *e,char *n, int ptr, int isarr)
{
int a;
  a=A4GLPacker_input_int (en, e, 0, -1);
  if (!a) { 
#ifdef DEBUG
A4GL_debug("Failed to read %s %s %s",s,en,n); 
#endif
}
  return a;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_ptr_ok ()
{
  char n;
  fread (&n, 1, sizeof (n), infile);
  if (n)
    return 1;
  else
    return 0;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_end_union (char *s, char *en, int e,char *n)
{
  return 1;
}

/**
 *
 * @todo Describe function
 */
int
A4GLPacker_input_enum (char *rn, char *name, int *d)
{
  int a;
  a=A4GLPacker_input_int (name, d, 0, -1);
  if (!a) { 
#ifdef DEBUG
A4GL_debug("Failed to read %s %s",rn,name); 
#endif
}
  return a;
}

/**
 *
 * @todo Describe function
 */
int
//can_pack_all(void)
A4GLPacker_A4GL_can_pack_all (char *name)
{
  return 0;
}

int A4GLPacker_A4GL_unpack_all(char* name,void* ptr,char* fname) {
return 0;
}

int A4GLPacker_A4GL_pack_all(char* name,void* ptr,char* fname) {
	return 0;
}


int A4GLPacker_PACKER_initlib() {
	return 1;
}




void A4GLPacker_A4GL_output_common_header(char* module,char* version) {
char buff[200];
sprintf(buff,"A4GL FILE : %s %s\n",module,version);
fwrite (buff, 1, strlen(buff), outfile);
}

int A4GLPacker_A4GL_valid_common_header(char* module,char* version) {
	char buff[200];
	char buff_r[200];

	sprintf(buff,"A4GL FILE : %s %s\n",module,version);
	fread (buff_r, 1, strlen(buff), infile);

	if (memcmp(buff,buff_r,strlen(buff))!=0) {
		if (A4GL_isyes(acl_getenv("IGNOREVERSIONS")))  { // Dont set this unless you're sure nothing serious has changed...
			return 1;
			// Ignore it - 
		}
		else {
			A4GL_set_errm("bad file header, try recompiling...)");
                	A4GL_exitwith("Invalid file (%s)");
		}
		return 0;
	}
	return 1;
}


/* ====================================== EOF ============================ */
