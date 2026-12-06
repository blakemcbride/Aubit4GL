/*
 * op_lookup.c - resolve the OP_* operator names for the pcode compiler.
 *
 * The pcode compiler ignores every line beginning with '#', so it never sees
 * the OP_* #defines that the 4GL code generator emits into A4GL_pushop().
 * Without them "let i = i + 1" failed to parse, which ruled out essentially
 * every real 4GL program.
 *
 * The values are taken from the header rather than copied, so this cannot
 * drift out of step the way the compiler's predefined BINDING struct did.
 */

#include "a4gl_incl_4glhdr.h"
#include <string.h>

#define A4GL_PCODE_OP(x) { #x, (long) (x) }

static struct
{
  const char *name;
  long value;
} a4gl_pcode_ops[] =
{
  A4GL_PCODE_OP (OP_ADD), A4GL_PCODE_OP (OP_SUB), A4GL_PCODE_OP (OP_MULT),
  A4GL_PCODE_OP (OP_DIV), A4GL_PCODE_OP (OP_MOD), A4GL_PCODE_OP (OP_POWER),
  A4GL_PCODE_OP (OP_CONCAT), A4GL_PCODE_OP (OP_CLIP),
  A4GL_PCODE_OP (OP_USING), A4GL_PCODE_OP (OP_EQUAL),
  A4GL_PCODE_OP (OP_NOT_EQUAL), A4GL_PCODE_OP (OP_LESS_THAN),
  A4GL_PCODE_OP (OP_LESS_THAN_EQ), A4GL_PCODE_OP (OP_GREATER_THAN),
  A4GL_PCODE_OP (OP_GREATER_THAN_EQ), A4GL_PCODE_OP (OP_AND),
  A4GL_PCODE_OP (OP_OR), A4GL_PCODE_OP (OP_NOT), A4GL_PCODE_OP (OP_LIKE),
  A4GL_PCODE_OP (OP_MATCHES), A4GL_PCODE_OP (OP_ISNULL),
  A4GL_PCODE_OP (OP_ISNOTNULL), A4GL_PCODE_OP (OP_IN),
  A4GL_PCODE_OP (OP_NOTIN), A4GL_PCODE_OP (OP_IN_SELECT),
  A4GL_PCODE_OP (OP_NOTIN_SELECT), A4GL_PCODE_OP (OP_EXISTS),
  A4GL_PCODE_OP (OP_NOTEXISTS), A4GL_PCODE_OP (OP_YEAR),
  A4GL_PCODE_OP (OP_MONTH), A4GL_PCODE_OP (OP_DAY), A4GL_PCODE_OP (OP_HOUR),
  A4GL_PCODE_OP (OP_MINUTE), A4GL_PCODE_OP (OP_SECOND),

  /*The REPORT_* codes have the same problem. simple.lex carries a hardcoded
    list of them, which had already drifted - REPORT_NOTHING was missing, so no
    module containing a report could be compiled. Taking the values from the
    header keeps them in step.*/
  A4GL_PCODE_OP (REPORT_START), A4GL_PCODE_OP (REPORT_FINISH),
  A4GL_PCODE_OP (REPORT_DATA), A4GL_PCODE_OP (REPORT_OPS_COMPLETE),
  A4GL_PCODE_OP (REPORT_AFTERDATA), A4GL_PCODE_OP (REPORT_SENDDATA),
  A4GL_PCODE_OP (REPORT_BEFOREDATA), A4GL_PCODE_OP (REPORT_BEFOREGROUP),
  A4GL_PCODE_OP (REPORT_AFTERGROUP), A4GL_PCODE_OP (REPORT_LASTROW),
  A4GL_PCODE_OP (REPORT_PAGEHEADER), A4GL_PCODE_OP (REPORT_FIRSTPAGEHEADER),
  A4GL_PCODE_OP (REPORT_LASTDATA), A4GL_PCODE_OP (REPORT_PAGETRAILER),
  A4GL_PCODE_OP (REPORT_RESTART), A4GL_PCODE_OP (REPORT_CONVERT),
  A4GL_PCODE_OP (REPORT_FREE), A4GL_PCODE_OP (REPORT_NOTHING),
  A4GL_PCODE_OP (REPORT_TERMINATE),
  {
  0, 0}
};

int
a4gl_pcode_lookup_op (const char *name, long *out)
{
  int i;

  for (i = 0; a4gl_pcode_ops[i].name; i++)
    {
      if (strcmp (a4gl_pcode_ops[i].name, name) == 0)
	{
	  *out = a4gl_pcode_ops[i].value;
	  return 1;
	}
    }
  return 0;
}

/* ================================= EOF ============================= */
