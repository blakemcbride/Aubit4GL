/*
 * LEX backend "NULL": the compiler parses and fully checks the 4GL source (syntax, undefined
 * variables, undefined GLOBALS ...) and reports errors exactly as for any other backend, but
 * writes no output at all - no .c, no .dat, nothing.
 *
 * Use it for check-only compiles, e.g. from an editor:
 *
 *      A4GL_LEXTYPE=NULL aubit 4glc file.4gl        (or: 4glc -t NULL file.4gl)
 *
 * The compile runs in place, so relative GLOBALS paths, DBPATH, forms and include files resolve
 * as in a real build.
 */
#include "a4gl_libaubit4gl.h"
#include "a4gl_API_lex_lib.h"

void
LEXLIB_A4GL_initlex (void)
{
}

int
LEXLIB_A4GL_write_generated_code (struct module_definition *module)
{
  (void) module;
  return 0;			/* nothing to write */
}
