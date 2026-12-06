

#define _NO_FORM_X_H_
#include "a4gl_lib_packer_int.h"
#include <zlib.h>
#define fwrite(a,b,c,d) gzwrite((gzFile)(d), a, (b)*(c))
#define fread(a,b,c,d)  gzread((gzFile)(d), a, (b)*(c))
#define fopen(a,b)      (FILE *)gzopen(a, b)
#define fclose(a)       gzclose((gzFile)(a))
/* The handle is a gzFile that fopen above hands back cast to FILE *, so each
 * of these has to cast it back - as fwrite, fread and fclose already do. The
 * three below did not, which gcc 14 rejects outright: passing a FILE * where
 * a gzFile is expected is an error now rather than a warning. */
#define ftell(a) gztell((gzFile)(a))
#define fseek(a,b,c) gzseek((gzFile)(a),b,c)
#define rewind(a) gzrewind((gzFile)(a))

FILE *A4GL_gz_open_file_dbpath (char *fname);

