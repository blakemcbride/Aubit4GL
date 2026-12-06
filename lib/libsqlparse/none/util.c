/* Null conversion - does nothing */
#include "a4gl_API_sqlparse_lib.h"

char * A4GLPARSE_A4GLSQLCV_convert_sql_ml (char *target_dialect, char *sql,char *fname, int module) {
	return sql;
}


char * A4GLPARSE_A4GLSQLCV_convert_file (char *target_dialect, char *sql) {
        return 0;
}



