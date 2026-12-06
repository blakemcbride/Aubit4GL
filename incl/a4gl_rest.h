/*
 * Public interface of the REST/JSON function server in libaubit4gl (lib/libaubit4gl/rest_server.c).
 *
 * Applications do not need this header: they call run_rest_server() from 4GL. The functions to serve
 * are described by a JSON file (tools/rest/gen-rest.js) and loaded from a shared library built with
 * "4glpc --as-dll". See docs/rest_services.txt.
 */
#ifndef A4GL_REST_H
#define A4GL_REST_H

/* parameter / return value kinds */
#define REST_STRING 1
#define REST_SHORT  2
#define REST_INT    3
#define REST_DOUBLE 4

/* most values one function may RETURN */
#define REST_MAX_RETURNS 64

/* The 4GL-callable functions (declared here for C callers; from 4GL just CALL them):
 *
 *   call run_rest_server("rest_api.json")     load the API file and serve JSON requests on stdin/stdout
 *   call run_rest_server()                    same, file name defaults to rest_api.json
 *   call rest_register("rest_api.json") returning n    load only; n functions, -1 on error
 */
int aclfgl_run_rest_server (int nargs);
int aclfgl_rest_register (int nargs);

#endif
