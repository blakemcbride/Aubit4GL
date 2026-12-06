
#include "a4gl_4glc_int.h"

//#include <stdlib.h>
//#include <stdio.h>
//#include <string.h>

//#include "a4gl_lib_lex_fgl_int.h"
#define ONE_NOT_ZERO(x) (x?x:1)



struct s_function_prototype *fboltons = 0;
int nboltons = 0;
//int is_bolton_function (char *s);

struct s_function_prototype
{
  int proto_type;
  char *pname;
  int nparams;
  int *param_dtypes;
  int nreturns;
  int *return_dtypes;
  char *module;
  int lineno;
};


/**
 * Whether a's return types are wider than b's.
 *
 * "Wider" means every value of the narrower type fits: SMALLINT into INTEGER
 * into DECIMAL into FLOAT, and anything into CHAR. Only the first differing
 * position is considered, which is enough to order the two.
 */
static int
dtype_width (int dtype)
{
  switch (dtype & DTYPE_MASK)
    {
    case DTYPE_SMINT:   return 1;
    case DTYPE_INT:     return 2;
    case DTYPE_SERIAL:  return 2;
    case DTYPE_INT8:    return 3;
    case DTYPE_DECIMAL: return 4;
    case DTYPE_MONEY:   return 4;
    case DTYPE_SMFLOAT: return 5;
    case DTYPE_FLOAT:   return 6;
    case DTYPE_CHAR:    return 7;
    case DTYPE_VCHAR:   return 7;
    }
  return 0;
}

static int
wider_return (struct s_function_prototype *a, struct s_function_prototype *b)
{
  int i;
  for (i = 0; i < a->nreturns && i < b->nreturns; i++)
    {
      int wa = dtype_width (a->return_dtypes[i]);
      int wb = dtype_width (b->return_dtypes[i]);
      if (wa != wb)
	return wa > wb;
    }
  return 0;
}

static void
add_bolton (char *fname, char *vparams, char *vrets)
{
#define MAX_BOLTON_ENTRIES 200
  char *p_params[MAX_BOLTON_ENTRIES];
  char *p_rets[MAX_BOLTON_ENTRIES];
  int pcnt = 0;
  int rcnt = 0;
  int l;
  int a;
  char *params;
  char *rets;
  nboltons++;
  params=strdup(vparams);
  rets=strdup(vrets);

  A4GL_trim(params);
  A4GL_trim(rets);

  fboltons = realloc (fboltons, sizeof (fboltons[0]) * nboltons);

  l = strlen (params);

  if (l == 0)
    {
      pcnt = 0;
    }
  else
    {

      pcnt = 0;
      p_params[0] = params;
      for (a = 0; a <= l; a++)
	{
	  if (params[a] == ',' || params[a] == 0)
	    {
	      params[a] = 0;
	      pcnt++;
	      if (pcnt >= MAX_BOLTON_ENTRIES)
		{
		  printf ("Prototype for %s has more than %d parameters - "
			  "ignoring the rest\n", fname, MAX_BOLTON_ENTRIES - 1);
		  break;
		}
	      p_params[pcnt] = &params[a + 1];
	      continue;
	    }
	}
    }

  l = strlen (rets);
  if (l == 0)
    {
      rcnt = 0;
    }
  else
    {

      rcnt = 0;
      p_rets[0] = rets;
      for (a = 0; a <= l; a++)
	{
	  if (rets[a] == ',' || rets[a] == 0)
	    {
	      rets[a] = 0;
	      rcnt++;
	      if (rcnt >= MAX_BOLTON_ENTRIES)
		{
		  printf ("Prototype for %s has more than %d return values - "
			  "ignoring the rest\n", fname, MAX_BOLTON_ENTRIES - 1);
		  break;
		}
	      p_rets[rcnt] = &rets[a + 1];
	      continue;
	    }
	}
    }



  fboltons[nboltons - 1].pname = strdup (fname);
  fboltons[nboltons - 1].proto_type = 0;
  fboltons[nboltons - 1].nparams = pcnt;
  fboltons[nboltons - 1].module="<loaded>";
  fboltons[nboltons - 1].lineno=-1;

  if (pcnt)
    {
      fboltons[nboltons - 1].param_dtypes = malloc (sizeof (int) * pcnt);
      for (a = 0; a < pcnt; a++)
	{
	  fboltons[nboltons - 1].param_dtypes[a] = atoi (p_params[a]);
	}
    }
  else
    {
      fboltons[nboltons - 1].param_dtypes = 0;
    }


  fboltons[nboltons - 1].nreturns = rcnt;
  if (rcnt)
    {
      fboltons[nboltons - 1].return_dtypes = malloc (sizeof (int) * rcnt);
      for (a = 0; a < rcnt; a++)
	{
	  fboltons[nboltons - 1].return_dtypes[a] = atoi (p_rets[a]);
	}
    }
  else
    {
      fboltons[nboltons - 1].return_dtypes = 0;
    }
	//printf("Added %s with %d returns\n", fboltons[nboltons - 1].pname, fboltons[nboltons - 1].nreturns);

  /* A 4GL function may return different things on different paths, and
   * fglproto emits one prototype per shape. is_bolton_function answers with
   * the first match, so which shape a back end saw depended on the order the
   * prototypes happened to be written - arbitrary, and for a back end with a
   * strict type system it decides whether the program compiles.
   *
   * Prefer the widest: a function returning SMALLINT on one path and DECIMAL
   * on another is a DECIMAL function, and the narrow value converts to it
   * without loss. Where two shapes return different numbers of values, prefer
   * the one that returns more, so no call site loses a result.
   */
  if (nboltons > 1)
    {
      int prev;
      for (prev = 0; prev < nboltons - 1; prev++)
	{
	  if (strcmp (fboltons[prev].pname, fboltons[nboltons - 1].pname) != 0)
	    continue;

	  if (fboltons[nboltons - 1].nreturns > fboltons[prev].nreturns
	      || (fboltons[nboltons - 1].nreturns == fboltons[prev].nreturns
		  && wider_return (&fboltons[nboltons - 1], &fboltons[prev])))
	    {
	      /* The new one is the better description - keep it in the earlier
	       * slot, which is the one that will be found. */
	      struct s_function_prototype tmp = fboltons[prev];
	      fboltons[prev] = fboltons[nboltons - 1];
	      fboltons[nboltons - 1] = tmp;
	    }
	  break;
	}
    }
}


static void load_default_boltons(void) {
 if (A4GL_isyes(acl_getenv("IGNORE_ERRLOG"))) ;
  else {
      add_bolton ("startlog","0", "");
      add_bolton ("errorlog","0", "");
}
      add_bolton ("set_count","2", "");
      add_bolton ("arr_count","", "2");
      add_bolton ("arr_curr","", "2");
      add_bolton ("scr_line","", "2");
      add_bolton ("fgl_settitle","0", "");
      add_bolton ("fgl_fglgui","", "2");
      add_bolton ("length","0", "2");
      add_bolton ("showhelp","2", "");
      add_bolton ("fgl_winquestion","0,0,0,0,0,2", "0");
      add_bolton ("aclfgl_add_to_toolbar","0,0,0,0,0,2", "");
      add_bolton ("fgl_drawbox","2,2,2,2", "");
      add_bolton ("err_get","2", "0");
}

static void
load_boltons (char *fname)
{
  FILE *f;
  int lineno = 0;
//char *funcname;
//int nparam;
//int nret;
//char *params;
//char *rets;
  int printed;
  char buff[2560];
  if (fname == 0)
    return;
  if (strlen (fname) == 0)
    return;
  f = fopen (fname, "r");
  if (f == 0) {
	printf("Unable to open prototypes file : %s\n",fname);
	exit(2);
    return;
	}

  while (1)
    {
      char *p[4];
      memset(buff,0,sizeof(buff));
      fgets (buff, 2550, f);
      lineno++;
      if (feof (f))
	break;
      A4GL_trim (buff);
      printed = 0;

      p[0] = buff;
      p[1] = strchr (buff, '|');
      if (p[1])
	{
	  *p[1] = 0;
	  p[1]++;
	  p[2] = strchr (p[1], '|');
	  if (p[2])
	    {
	      *p[2] = 0;
	      p[2]++;
		p[3]=strchr(p[2],'|');
		if (p[3]) {
			*p[3]=0;
		}
	      //printf("Loading : %s:%s:%s\n",p[0],p[1],p[2]);
	      printed++;
	      add_bolton (p[0], p[1], p[2]);
	    }
	}

      if (!printed)
	{
	  printf ("Bad line : %s @ %d\n", buff, lineno);
	  continue;
	}
    }
}


int
is_bolton_function (char *s)
{
  int a;
  for (a = 0; a < nboltons; a++)
    {
      if (strcmp (s, fboltons[a].pname) == 0)
        {
          return a;
        }
    }
  return -1;
}




void load_protos(void) {
  char *fname;
  load_default_boltons();
  fname = acl_getenv_not_set_as_0 ("CFUNCSFILE");
  if (fname)
    {
      	load_boltons (fname);
    } else {
		//printf("CFUNCSFILE is not set\n");
		//exit(2);
	}
}


int get_bolton_nrets(int a) {
	if (a<0 || a>=nboltons) { A4GL_assertion(1,"Bolton funcno out of range"); }
	return fboltons[a].nreturns;
}

int get_bolton_rtype(int a,int rval) {
	if (a<0 || a>=nboltons) { A4GL_assertion(1,"Bolton funcno out of range"); }
	if (fboltons[a].return_dtypes[rval]==DTYPE_SERIAL) return DTYPE_INT;
	return fboltons[a].return_dtypes[rval];
}

int get_bolton_nparam(int a) {
	if (a<0 || a>=nboltons) { A4GL_assertion(1,"Bolton funcno out of range"); }
	return fboltons[a].nparams;
}

int get_bolton_param(int a,int param) {
	if (a<0 || a>=nboltons) { A4GL_assertion(1,"Bolton funcno out of range"); }
	if (fboltons[a].param_dtypes[param]==DTYPE_SERIAL) return DTYPE_INT;
	return fboltons[a].param_dtypes[param];
}

