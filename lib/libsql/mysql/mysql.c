// mysql interface file
// Copyright (c) 2006-2012 Aubit Computing Ltd
//

#include <stdio.h>
#include <stdlib.h>
#ifdef __WIN32__
#include <my_global.h>
#endif


#include "mysql_compat.h"

#include "../a4gl_lib_sql_int.h"
#include "a4gl_expr.h"

//dll_export sqlca_struct a4gl_sqlca;
//dll_export int status;
int GetColNo = 0;
char GetColTab[2000];
char warnings[9];
char sqlerrm[80] = "";
int truncated = 0;

#define PHASE_PRE_FETCH 0
#define PHASE_POST_FETCH 1
#define STMT_CANT_PREPARE (void *)-1
#define STMT_DATABASE (void *)-2
static MYSQL *current_conn = NULL;
int isconnected = 0;
static char curr_dbname[256] = "";
char last_err[512] = "";
char curr_conn[512] = "default";
static int has_connect = 0;
// DLM added
static char lob_buffer[100*1024]; // 100K for now

struct expr_str_list *A4GL_add_validation_elements_to_expr (struct
							    expr_str_list
							    *ptr, char *val);
static int A4GL_fill_array_tables (int mx, char *arr1, int szarr1, char *arr2,
				   int szarr2, int mode);
static int A4GL_fill_array_columns (int mx, char *arr1, int szarr1,
				    char *arr2, int szarr2, int mode,
				    char *info);
static void A4GL_AddColumn (char *local_GetColTab, int local_GetColNo,
			    char *s, int d, int sz);
static int A4GL_fill_array_databases (int mx, char *arr1, int szarr1,
				      char *arr2, int szarr2);
static int A4GL_describecolumn (MYSQL_STMT * stmt, int colno, int type);

//void A4GL_decode_datetime (struct A4GLSQL_dtime *d, int *data);
int A4GL_inttoc (void *a1, void *b, int size);

/*****************************************************************************/
// ***********   TRIVIAL IMPLEMENTATIONS   ************************************
/*****************************************************************************/

char *
A4GLSQLLIB_A4GLSQL_dbms_dialect (void)
{
#ifdef MYSQL_EMBEDDED
	return "MYSQLDIRECT";
#else
	return "MYSQLDIRECT";
#endif
}

void set_aubit4gl_error(void) ;

/*****************************************************************************/
char *
A4GLSQLLIB_A4GLSQL_dbms_name (void)
{
#ifdef MYSQL_EMBEDDED
	return "MYSQL";
#else
	return "MYSQL";
#endif
}

/*****************************************************************************/

char *
A4GLSQLLIB_A4GLSQL_syscolval_expr (char *tabname, char *colname, char *typ)
{
  // No syscolval or syscolatt atm
  return 0;
}

/*****************************************************************************/
t_expr_str_list *
A4GLSQLLIB_A4GLSQL_get_validation_expr (char *tabname, char *colname)
{
  char buff[300];
  char val[65];
  struct expr_str_list *ptr = 0;
  char *cptr = 0;
  struct BINDING obind[1] = { {0, 0, 64, 0, 0} };	/* end of binding */
  obind[0].ptr = &val;
  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);


  cptr = acl_getenv ("A4GL_SYSCOL_VAL");
  if (cptr == 0)
    return 0;
  if (strlen (cptr) == 0)
    return 0;
  if (strcmp (cptr, "NONE") == 0)
    return 0;
  SPRINTF3 (buff,
	    "select attrval from %s where attrname='INCLUDE' and tabname='%s' and colname='%s'",
	    cptr, tabname, colname);
  A4GL_add_prepare ("p_get_val", (void *) A4GLSQL_prepare_select_internal (0, 0, 0, 0, buff,
								 "__internal_sql_1",0));
  if (A4GL_get_a4gl_sqlca_sqlcode () != 0)
    return (void *) -1;
  A4GL_declare_cursor (0 + 0, A4GL_find_prepare ("p_get_val"), 0, "c_get_val");
  if (A4GL_get_a4gl_sqlca_sqlcode () != 0)
    return (void *) -1;
  A4GL_open_cursor ("c_get_val", 0, 0);
  if (A4GL_get_a4gl_sqlca_sqlcode () != 0)
    return (void *) -1;


  while (1)
    {
      A4GL_fetch_cursor ("c_get_val", 2, 1, 1, obind);
      if (A4GL_get_a4gl_sqlca_sqlcode () != 0)
	break;
      ptr = A4GL_add_validation_elements_to_expr (ptr, val);
      /* Process it... */
    }
  return ptr;

}

/*****************************************************************************/

int
A4GLSQLLIB_A4GLSQL_init_session_internal (char *sessname, char *dsn,
					  char *usr, char *pwd)
{
  
char *u;
char *p;

  int port=0;

  char *socket=0;

    char uname_acl[256];
    char passwd_acl[256];
  A4GL_debug("sessname=%s dsn=%s usr=%s pwd=%s", sessname,dsn,usr,pwd);

  if (acl_getenv_not_set_as_0("MYSQL_PORT")) {
        port=atol(acl_getenv_not_set_as_0("MYSQL_PORT"));
  }

  if (acl_getenv_not_set_as_0("MYSQL_SOCKET")) {
        socket=acl_getenv_not_set_as_0("MYSQL_SOCKET");
  }

  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);

    if (A4GL_sqlid_from_aclfile (dsn, uname_acl, passwd_acl,NULL))
    {
        A4GL_dbg ("Found in ACL File...");
        u = 0;
        p = 0;
        u = acl_getenv_only ("A4GL_SQLUID");
        p = acl_getenv_only ("A4GL_SQLPWD");
        if (u && strlen (u) == 0) u = NULL;
        if (p && strlen (p) == 0) p = NULL;
        if (!u || !p)
        {
            u = uname_acl;
            p = passwd_acl;
        }
    } else {
        u = acl_getenv_only ("A4GL_SQLUID");
        p = acl_getenv_only ("A4GL_SQLPWD");
        if (u && strlen (u) == 0) u = NULL;
        if (p && strlen (p) == 0) p = NULL;
    }

  if (usr && strlen(usr)) { u=usr; }
  if (pwd && strlen(pwd)) { p=pwd; }


  current_conn = mysql_init(NULL);

  if (current_conn == NULL)
    {

      A4GL_set_errm (dsn);
      A4GL_exitwith_sql ("Could not connect to database");
      return 1;
    }
  A4GL_set_connection_username(u);

  strcpy(curr_conn, sessname);
  A4GL_add_pointer (sessname, SESSCODE, current_conn);

  A4GL_add_pointer (sessname, SESSDB, strdup(dsn));
strcpy(curr_dbname, dsn);

      if (!mysql_real_connect
	  (current_conn, acl_getenv ("MYSQL_SERVER"), u, p, dsn, port,socket, 0))
	{
	  strcpy (last_err, (char *) mysql_error (current_conn));
		A4GL_debug("Error : %s",last_err);
	  A4GL_set_errm (dsn);
	  strcpy (sqlerrm, dsn);
	  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (-1);
	  A4GL_exitwith ("Could not connect to database");
	  has_connect = 0;
	  isconnected = 0;
	  return 1;
	}

  A4GLSQLCV_load_convert ("INFORMIX", A4GLSQLLIB_A4GLSQL_dbms_dialect());

return 0; /* OK */

}

/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_set_conn_internal (char *sessname)
{
  MYSQL *con=0;
  A4GL_debug("Set conn %s", sessname);
  con = (MYSQL *) A4GL_find_pointer (sessname, SESSCODE);

  if (con) {
        current_conn=con;
        strcpy(curr_conn, sessname);
	char *db;
	db=A4GL_find_pointer (sessname, SESSDB);
  	strcpy(curr_dbname, db);

        A4GL_debug("Found it - used it..");
        return 0;
  }
A4GL_debug("Not found");
return 1;

}


/*****************************************************************************/
char *
A4GLSQLLIB_A4GLSQL_get_currdbname (void)
{
  return curr_dbname;
}

/*****************************************************************************/
char *
A4GLSQLLIB_A4GLSQL_get_curr_conn (void)
{
  return curr_conn;
}

/*****************************************************************************/
char *
A4GLSQLLIB_A4GLSQL_get_sqlerrm (void)
{
  return sqlerrm;
}

// *************************************************************************



/*****************************************************************************/

void
A4GL_AddColumn (char *local_GetColTab, int local_GetColNo, char *s, int d,
		int sz)
{
  char buff[256];
  char buff2[256];

  SPRINTF2 (buff, "%s_%d", local_GetColTab, local_GetColNo);

  if (A4GL_has_pointer (buff, CACHE_COLUMN))
    {
      /* Got the column cached ! */
      return;
    }
  SPRINTF3 (buff2, "%s %d %d", s, d, sz);
  A4GL_add_pointer (buff, CACHE_COLUMN, strdup (buff2));
}

/*****************************************************************************/
static void
niy_dtype (int dtype)
{
  PRINTF ("LIKE Datatype (%d) has not been implemented yet...\n", dtype);
}

/*****************************************************************************/
static void
conv_sqldtype (int dt, int len, int prec, int flags, int *fgldtype, int *fglprc)
{
int nd;
int np;
static int isUTF8=-1;

	if (isUTF8==-1) {
		if (A4GL_isyes(acl_getenv("A4GL_MYSQLUTF8CHECK"))) {
		if (strcasecmp("utf8", mysql_character_set_name(current_conn))==0) {
			isUTF8=1;
		} else {
			isUTF8=0;
		} 
		} else {
			isUTF8=0;
		}
	}

  *fgldtype = 0;
  *fglprc = 0;

//printf("Dt=%d\n",dt);
  switch (dt)
    {
    case 246: 			// MYSQL_TYPE_NEWDECIMAL:
		if (prec) {
			nd=len-2;
			np=prec;
		} else {
			nd=len-1;
			np=prec;
			//printf("(%d,%d)", len-1,prec);
		}
      *fgldtype = DTYPE_DECIMAL;
      *fglprc = (nd<<8)+np;
      break;

    case MYSQL_TYPE_DECIMAL:
      *fgldtype = DTYPE_FLOAT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_INT24:
      *fgldtype = DTYPE_INT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_TINY:
      *fgldtype = DTYPE_SMINT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_SHORT:
      *fgldtype = DTYPE_SMINT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_LONG:
      *fgldtype = DTYPE_INT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_FLOAT:
      *fgldtype = DTYPE_SMFLOAT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_DOUBLE:
      *fgldtype = DTYPE_FLOAT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_NULL:
      niy_dtype (dt);
      break;
    case MYSQL_TYPE_TIMESTAMP:
      *fgldtype = DTYPE_DTIME;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_LONGLONG:
	if (IS_PRI_KEY(flags)) {
      		*fgldtype = DTYPE_SERIAL;
	} else {
      		*fgldtype = DTYPE_INT;
	}
      *fglprc = 0;
      break;
    case MYSQL_TYPE_DATE:
      *fgldtype = DTYPE_DATE;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_TIME:
      *fgldtype = DTYPE_DTIME;
      *fglprc = 0x46;
      break;
    case MYSQL_TYPE_DATETIME:
      *fgldtype = DTYPE_DTIME;

	if (A4GLSQLCV_check_requirement("DBDATETIMEASH2S")) {
      		*fglprc = 0x46;
	} else {
		if (A4GLSQLCV_check_requirement("DBDATETIMEASY2S")) {
      			*fglprc = 0x16;
		} else {
      			*fglprc = 0x16;
		}
	}
      break;
    case MYSQL_TYPE_YEAR:
      *fgldtype = DTYPE_SMINT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_NEWDATE:
      *fgldtype = DTYPE_DATE;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_ENUM:
      *fgldtype = DTYPE_INT;
      *fglprc = 0;
      break;
    case MYSQL_TYPE_SET:
      niy_dtype (dt);
      break;
    case MYSQL_TYPE_TINY_BLOB:
      niy_dtype (dt);
      break;
    case MYSQL_TYPE_MEDIUM_BLOB:
      niy_dtype (dt);
      break;
    case MYSQL_TYPE_LONG_BLOB:
      niy_dtype (dt);
      break;
/*
    case MYSQL_TYPE_BLOB:
      niy_dtype (dt);
      break;
*/

    case MYSQL_TYPE_VAR_STRING:
	if (isUTF8) {
      		*fgldtype = DTYPE_NVCHAR;
      		*fglprc = len/3;
	} else {
      		*fgldtype = DTYPE_VCHAR;
      		*fglprc = len;
	}
      break;

    case MYSQL_TYPE_BLOB:
      *fgldtype = DTYPE_BYTE;
      *fglprc = 0;
      break;

    case MYSQL_TYPE_STRING:
	if (isUTF8) {
      		*fgldtype = DTYPE_NCHAR;
      		*fglprc = len/3;
	} else {
      		*fgldtype = DTYPE_CHAR;
      		*fglprc = len;
	}
      break;			// Odd - I get len=30 when length is actually 10....
    case MYSQL_TYPE_GEOMETRY:
      niy_dtype (dt);
      break;
    }
}



/*****************************************************************************/
int
A4GLSQLLIB_SQL_initlib (void)
{

#ifdef MYSQL_EMBEDDED

	A4GL_debug ("**MySQL embedded**");
	/*
	see 
                * http://dev.mysql.com/doc/refman/5.1/en/libmysqld.html
                * http://dev.mysql.com/doc/refman/5.1/en/mysql-library-init.html
		* http://dev.mysql.com/doc/refman/5.1/en/libmysqld-example.html


	mysql_library_init() must be called before any other mysql functions.


	NOTES:
		- Tested on Linux with MySQL 5.5.27 which was compiled to 
			include the embedded library libmysqld.a using
			WITH_EMBEDDED_SERVER=ON 
		- On windows, 4.1 ALLWAYS reads c:\my.cnf and must find
			enough initialization there under the keys 
			you've specified (ie [server]) to make it happy.
			It will need to find at least the datadir and 
			language dir.
		-The parser for my.cnf requires path names with
			forward slashes even on windows.
		-Any failures in the initialization process cause a silent
			and immediate exit. Great.
		- Contents in the distributed share directory should be copied 
			to basedir for MySQL to find charactersets and etc.

        */



        /*
        The groups argument is an array of strings that indicate the groups in
        option files (my.cnf) from which to read options. Make the final entry
        in the array NULL. For convenience, if the groups argument itself is 
        NULL, the [server] and [embedded] groups are used
        by default. 

        See http://dev.mysql.com/doc/mysql/en/server-options.html or try 
        'mysql --verbose --help' for full list of possible options
	*/
	const char *server_groups[] = { 
			"Aubit-mysql_embedded", 
			"embedded", 
			"server",
			NULL };

	/*
        int mysql_library_init(int argc, char **argv, char **groups)

        When arguments are to be passed (argc is greater than 0), the first
        element of argv is ignored (it typically contains the program name).
        mysql_library_init() makes a copy of the arguments so it is safe to
        destroy argv or groups after the call.
        */
	
	const char *server_options[] = {
			"Aubit-mysql_embedded",  /* this string is not used */
			//"--datadir=/var/lib/mysql/",
			//"--datadir=./data/",
			//"--language=/usr/share/mysql/english",
			//"--skip-innodb",
			// By default, the embedded server doesn't require 
                        // user authentication. However, you could require the
                        // user to authenticate if you'd like:
			//"--with-embedded-privilege-control",
                        // Default options are read from the following files
                        // in the given order: /etc/my.cnf /etc/mysql/my.cnf
                        // /usr/etc/my.cnf ~/.my.cnf
                        // but to ensure the embedded server uses its own 
			// use config file relative to pwd at compile time
                        // and runtime
                        "--defaults-file=./my.cnf"
			};
	
			
			
	/*
        For embedded applications, if you want to connect to an external server
        without starting the embedded server, you have to specify a negative
        value for argc.     
	*/
	int num_elements = sizeof(server_options)/ sizeof(char *);
	
	A4GL_debug ("Calling mysql_library_init()");

	if (mysql_library_init(num_elements, server_options, server_groups)) {	
		A4GL_debug ("mysql_library_init() failed");
		A4GL_exitwith ("Could not start MySQL embedded server");
	}
	
#endif

	A4GL_debug ("Calling mysql_init()");
	current_conn = mysql_init (NULL);
  
#ifdef MYSQL_EMBEDDED
	A4GL_debug ("Setting MySQL embedded options...");
	
	//we can set connection specific options this way:
	
	/*
	use the options in my.cnf under the group heading [libmysqld_client]
	as the default group.
	*/
	//mysql_options(current_conn, MYSQL_READ_DEFAULT_GROUP, "libmysqld_client");
	
	/*
	specify explicitly that the client is to use the embedded server and 
	not a local or remote MySQL server daemon.
	*/
	//mysql_options(current_conn, MYSQL_OPT_USE_EMBEDDED_CONNECTION, NULL);
	
	//MYSQL_OPT_USE_REMOTE_CONNECTION
	//MYSQL_OPT_GUESS_CONNECTION
	//MYSQL_SET_CLIENT_IP

#endif
  
  has_connect = 0;
  isconnected = 0;
  return 1;
}


/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_init_connection_internal (char *dbName)
{
  char dbname[2000];
  char *u;
  char *p;
  char uname_acl[256];
  char passwd_acl[256];
  char empty[10] = "None"; 
  int port=0;
  char *socket=0;

  if (current_conn && isconnected)  {
	A4GLSQLLIB_A4GLSQL_close_session_internal("default");
  }
  isconnected = 0;

  A4GL_add_pointer ("default", SESSDB, strdup(dbName));

  strcpy (dbname, dbName);
  A4GL_trim (dbname);

  if (acl_getenv_not_set_as_0("MYSQL_PORT")) {
	port=atol(acl_getenv_not_set_as_0("MYSQL_PORT"));
  }

  if (acl_getenv_not_set_as_0("MYSQL_SOCKET")) {
	socket=acl_getenv_not_set_as_0("MYSQL_SOCKET");
  }

  if (A4GL_sqlid_from_aclfile (dbname, uname_acl, passwd_acl,NULL))
    {
      A4GL_debug ("Found in ACL File...");
      u = 0;
      p = 0;
      u = acl_getenv_only ("SQLUID");
      p = acl_getenv_only ("SQLPWD");
      if (u && strlen (u) == 0)
	u = 0;
      if (p && strlen (p) == 0)
	p = 0;
      if (!u || !p)
	{
	  u = uname_acl;
	  p = passwd_acl;
	}
    }
  else
    {

      A4GL_debug ("**not** found in ACL File...");
      u = acl_getenv ("SQLUID");


#if ( ! defined(__MINGW32__))
      if (u == 0 || *u == '\0')
	u = getlogin ();
#else
#ifdef DEBUG
      A4GL_debug ("avoided getlogin() call");
#endif
#endif
      if (u == 0 || *u == '\0')
	u = acl_getenv ("LOGNAME");
      if (u == 0)
	u = empty;

      p = acl_getenv ("SQLPWD");
      if ((p == 0 || *p == '\0') && *u > '\0')
	{
	  // ----
	  // maybe prompt for it ? 
	}
      if (p == 0)
	p = empty;
    }

  A4GL_debug ("Connecting : u=%s p=%s dbname=%s", u, p, dbname);


  A4GL_set_connection_username(u);


  if (strcmp (dbname, "DEFAULT") == 0)
    {
      if (!mysql_real_connect
	  (current_conn, acl_getenv ("MYSQL_SERVER"), u, p, NULL, port, socket, 0))
	{
	  strcpy (last_err, (char *) mysql_error (current_conn));
		A4GL_debug("Error : %s",last_err);
	  A4GL_set_errm (dbname);
	  // DLM modified
	  strncpy (sqlerrm, dbname, sizeof(sqlerrm)-1);
	  sqlerrm[strlen(dbname)]='\0';
	  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (-1);
	  A4GL_exitwith ("Could not connect to database");
	  isconnected = 0;
	  return 1;
	}
      has_connect = 1;
      isconnected = 0;

    }
  else
    {
      if (!mysql_real_connect
	  (current_conn, acl_getenv ("MYSQL_SERVER"), u, p, dbname, port,socket, 0))
	{
	  strcpy (last_err, (char *) mysql_error (current_conn));
		A4GL_debug("Error : %s",last_err);
	  A4GL_set_errm (dbname);
	  // DLM modified
	  strncpy (sqlerrm, dbname, sizeof(sqlerrm)-1);
	  sqlerrm[strlen(dbname)]='\0';
	  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (-1);
	  A4GL_exitwith ("Could not connect to database");
	  has_connect = 0;
	  isconnected = 0;
	  return 1;
	}
    }

  has_connect = 1;
  isconnected = 1;
  strcpy (curr_dbname, dbname);

  A4GLSQLCV_load_convert ("INFORMIX", A4GLSQLLIB_A4GLSQL_dbms_dialect());


  return 0;

}

/*****************************************************************************/
static void
report_sql_error (void)
{

  PRINTF ("%d - %s\n", mysql_errno (current_conn), mysql_error (current_conn));
  // DLM added
  set_aubit4gl_error();
  A4GL_exitwith ("SQL Transaction Error");
}

/*****************************************************************************/
void
A4GLSQLLIB_A4GLSQL_commit_rollback (int mode)
{
  if (mode == -1)
    {
      if (mysql_query (current_conn, "BEGIN WORK") != 0)
	{
	  report_sql_error ();
	}
    }
  if (mode == 0)
    {
      if (mysql_query (current_conn, "ROLLBACK") != 0)
	{
	  report_sql_error ();
	}
    }
  if (mode == 1)
    {
      if (mysql_query (current_conn, "COMMIT") != 0)
	{
	  report_sql_error ();
	}
    }
  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
}

/*****************************************************************************/

int
A4GLSQLLIB_A4GLSQL_close_session_internal (char *sessname)
{
  if (strcmp(sessname,"default")==0) {
	if (current_conn) {
		mysql_close(current_conn);
		current_conn=NULL;
		isconnected=0;

                /*
                Should be called after disconnecting from the server.
                For a client program linked against the libmysqlclient library,
                mysql_library_end() performs some memory management to clean up.
                For an embedded server application linked against the libmysqld
                library, it shuts down the embedded server and then cleans up. 
                If you don't call mysql_library_end(), a block of memory
                remains allocated. (This does not increase the amount of
                memory used by the application, but some memory leak 
                detectors will complain about it.) 
                */
                // 'close database' in a running program with embedded server
                //  doesn't like this, such as changing databases in `adbaccess'
#ifndef MYSQL_EMBEDDED
                mysql_library_end();
#endif
		current_conn = mysql_init (NULL);
	}
  } else {
  	void *con = (MYSQL *) A4GL_find_pointer (sessname, SESSCODE);
  	if (con)
    	{
        	mysql_close (con);
        	A4GL_del_pointer (sessname, SESSCODE);
    	}
  }
  return 0;
}


/*****************************************************************************/
void
A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (int a)
{
  if (a > 0 && a != 100)
    a = 0 - a;
  A4GL_set_a4gl_status (a);	// a4gl_status = a;
  A4GL_set_a4gl_sqlca_sqlcode (a);
  A4GL_set_status (a, 1);
}



/*****************************************************************************/

char *
A4GLSQLLIB_A4GLSQL_get_errmsg (int a)
{
  if (a == -1)
    return last_err;
  if (mysql_errno (current_conn) == a)
    {
      return (char *) mysql_error (current_conn);
    }

  // probably about right anyway..
  return (char *) mysql_error (current_conn);

}


/**
 *   Describe a column for an existing statement
 *   
 *     @param hstmt The statement handler.
 *     @param colno
 *     @param type The type of the decribing information to return.
 *          - 0: The column type.
 *          - 1: The column name.
 *          - 2: The scale.
 *          - 3: The column length.
 *          - 4: Nullable or not
 *          - 5: No of columns in result
 *          - 6: Number of rows in result
 *     @return The description wanted  or zero if there was an error.
 */

int
A4GL_describecolumn (MYSQL_STMT * stmt, int colno, int type)
{
  MYSQL_RES *prepare_meta_result;
  /* MYSQL_ROW row; */
  int column_count;
  int dtype;
  int prc;
  MYSQL_FIELD *field;
  int rval=0;

  if (colno < 1) {
    A4GL_exitwith ("Column out of range");
    return 0;
  }

  if (type == 6)
    return mysql_stmt_affected_rows (stmt);

  if (type == 5)
    return mysql_stmt_field_count (stmt);

  prepare_meta_result = mysql_stmt_result_metadata (stmt);

  if (!prepare_meta_result)
    {
      printf ("No meta result\n");
      return 0;
    }

  //mysql_store_result(prepare_meta_result);

  column_count = mysql_num_fields (prepare_meta_result);

  if (colno > column_count)
    {
      mysql_free_result (prepare_meta_result);
      A4GL_exitwith ("Column out of range");
      return 0;
    }


  field = mysql_fetch_field_direct (prepare_meta_result, colno - 1);
  // Now - which part of 'field' do we want...
  //
  //
  conv_sqldtype (field->type, field->length, field->decimals, field->flags, &dtype, &prc);
  switch (type)
    {
    case 0:
      rval = dtype;
      break;
    case 1:
      rval = (long) field->name;
      break;
    case 2:
      rval = field->decimals;
      break;
    case 3:
      rval = field->length;
      break;
    case 4:
      rval = 1;
      break;			// Nullable ? 
    }


  mysql_free_result (prepare_meta_result);
  return rval;
}


/*****************************************************************************/

long
A4GLSQLLIB_A4GLSQL_describe_stmt (char *stmt, int colno, int type)
{
  struct s_sid *sid;
  struct s_cid *cid;
  MYSQL_STMT *mstmt;
  int z;
  sid = A4GL_find_prepare (stmt);
  if (sid == 0)
    {
      cid = A4GL_find_cursor (stmt);
      if (cid == 0)
	{
	  A4GL_exitwith ("Could not find statement or cursor specified");
	  return 0;

	}
      mstmt = cid->hstmt;

    }
  else
    {
      mstmt = sid->hstmt;
    }

  if (sid == 0 && cid == 0)
    {
      A4GL_exitwith ("Statement could not be found");
    }
  z = A4GL_describecolumn (mstmt, colno, type);
  return z;
}

static char *
rewriteWhereCurrentOf (char *s)
{

  char *wherecurrentof;
  char *cursorname;
  struct s_cid *cid;
  MYSQL_STMT *stmt;
  MYSQL_RES *columns;
  int i;
  MYSQL_FIELD *field;
  struct BINDING *obind;
  int newquerysize;
  char *newquery;

  /* Find the cursor named in the WHERE CURRENT OF clause and build up a new
   * query, replacing the WHERE CURRENT OF clause of the current query with a
   * plain WHERE clause composed of the columns and fields of the current row
   * of that cursor... */

  /* look for WHERE CURRENT OF clause */
  wherecurrentof = strstr (s, "WHERE CURRENT OF ");
  if (wherecurrentof == 0)
    {
      return NULL;
    }

  /* get the cursor name */
  cursorname = wherecurrentof + 17;

  /* find that cursor */
  cid = A4GL_find_cursor (cursorname);
  if (cid == 0)
    {
      return NULL;
    }

  /* get the stmt */
  stmt = cid->statement->hstmt;
  if (stmt == 0)
    {
      return NULL;
    }

  /* make sure we have column data */
  if (cid->statement->extobind == 0)
    {
      return NULL;
    }

  /* get the column data */
  columns = mysql_stmt_result_metadata (stmt);
  if (columns == 0)
    {
      return NULL;
    }

  /* start building up the new query */
  /* FIXME: is there a max query size? */
  newquerysize=32768;
  newquery=(char *)malloc(newquerysize*sizeof(char));
  strncpy(newquery,s,wherecurrentof-s);
  strcpy(newquery+(wherecurrentof-s),"WHERE ");

  /* run through the columns, adding to the size of the new query */
  for (i=0; i<cid->sql_no; i++) 
    {

      // append "and" if necessary
      if (i>0)
        {
          strcat(newquery," AND ");
        }

      // get the column name
      field = mysql_fetch_field_direct (columns, i);
      strcat(newquery,field->name);

      /* get the field */
      obind=&(cid->statement->extobind[i]);
      if (!obind)
        {
          free(newquery);
          return NULL;
        }

      /* if it's null... */
      if (A4GL_isnull(obind->dtype & DTYPE_MASK,obind->ptr))
        {
          strcat(newquery," IS NULL");
          continue;
        }
      else
        {
          strcat(newquery," = ");
        }


      /* handle it differently based on the type */
      switch (obind->dtype & DTYPE_MASK)
        {
        case DTYPE_VCHAR:
        case DTYPE_CHAR:
        case DTYPE_NVCHAR:
        case DTYPE_NCHAR:
        case DTYPE_INTERVAL:
          strcat(newquery,"'");
          strcat(newquery,(char *)obind->ptr);
          strcat(newquery,"'");
          break;

        case DTYPE_SMINT:
          {
            char buffer[10];
            snprintf(buffer,10,"%d",*((short *)obind->ptr));
            strcat(newquery,buffer);
          }
          break;

        case DTYPE_INT:
        case DTYPE_SERIAL:
          {
            char buffer[22];
            snprintf(buffer,22,"%ld",*((long *)obind->ptr));
            strcat(newquery,buffer);
          }
          break;

        case DTYPE_DECIMAL:
          // DLM added
          {
            char *ptr;
            char *c;
            A4GL_push_dec(obind->ptr,0,obind->size);
            ptr=A4GL_make_using_tostring(obind->ptr,obind->size>>8,obind->size&255);
            A4GL_push_char(ptr);
            A4GL_pushop(OP_USING);
            ptr = A4GL_char_pop();
            // The above will convert a decimal to a string using
            // locale-specific rules, which might use commas for decimal
            // separators.  SQL requires dots.  So fix those here.
            for (c=ptr; *c; c++) {
                if (*c==',') {
                    *c='.';
                }
            }
            for (c=ptr; *c && *c==' '; c++) {}
            strcat(newquery,c);
            free(ptr);
            break;
          }
        case DTYPE_MONEY:
        case DTYPE_FLOAT:
          {
            char buffer[22];
            char *ptr;
            snprintf(buffer,22,"%*.*f",
                        (int)field->length,(int)field->decimals,
                        *((double *)obind->ptr));
            /* In some regions a comma is used rather than a period for the
             * decimal and the i8n settings will cause snprintf to use a comma
             * as the separator.  Databases don't like commas in their numbers.
             * Convert commas to periods here. */
            for (ptr=buffer; *ptr; ptr++)
             {
                if (*ptr==',')
                  {
                    *ptr='.';
                  }
             }
            strcat(newquery,buffer);
          }
          break;

        case DTYPE_SMFLOAT:
          {
            char buffer[22];
            snprintf(buffer,22,"%*.*f",
                        (int)field->length,(int)field->decimals,
                        *((float *)obind->ptr));
            strcat(newquery,buffer);
          }
          break;

        case DTYPE_DATE:
          // DLM updated
          {
            int d, m, y, first, second;
            char buffer[11];
            const char *ddmm;
            A4GL_get_date(*(long *)obind->ptr, &d, &m, &y);
            ddmm = acl_getenv ("SQLR_MYSQL_DATE_DDMM");
            first=m;
            second=d;
            if (ddmm && !strcmp(ddmm,"yes"))
              {
                first=d;
                second=m;
              }
            snprintf(buffer, 11, "%04d-%02d-%02d", y, first, second);
            strcat(newquery,"'");
            strcat(newquery,buffer);
            strcat(newquery,"'");
          }
          break;

        case DTYPE_DTIME:
          {
            int data[22];
            int first, second;
            char buffer[22];
            const char *ddmm;
            A4GL_decode_datetime((struct A4GLSQL_dtime *)obind->ptr, data);
            ddmm = acl_getenv ("SQLR_MYSQL_DATE_DDMM");
            first=data[1];
            second=data[2];
            if (ddmm && !strcmp(ddmm,"yes"))
              {
                first=data[2];
                second=data[1];
              }
            snprintf(buffer, 22, "%04d-%02d-%02d %02d:%02d:%02d",
			data[0], first, second, data[3], data[4], data[5]);
            strcat(newquery,"'");
            strcat(newquery,buffer);
            strcat(newquery,"'");
          }
          break;

        case DTYPE_BYTE:
          strcat(newquery,"'");
          strncat(newquery,(char *)obind->ptr,obind->size);
          strcat(newquery,"'");
          break;
        case DTYPE_TEXT:
          /* not implemented yet */
          break;

        default:
	  break;
        }
    }

  /* clean up */
  /* FIXME: this should be safe to do but it crashes */
  /*mysql_free_result(columns);*/

  return newquery;
}

/*****************************************************************************/

void *
A4GLSQLLIB_A4GLSQL_prepare_select_internal (void *ibind, int ni, void *obind,
					    int no, char *s, char *uniqid, int singleton)
{
  MYSQL_STMT *stmt;
  /* DLM modified a bit in this function */
  char *new_s;
  int prep_result;
  struct s_sid *sid;

  sid = acl_malloc2 (sizeof (struct s_sid));
  new_s = rewriteWhereCurrentOf (s);
  sid->select = (new_s)?new_s:strdup (s);

  sid->hstmt=NULL;

  sid->ibind = malloc (sizeof (struct BINDING) * ni);
  memcpy (sid->ibind, ibind, sizeof (struct BINDING) * ni);

  sid->obind = malloc (sizeof (struct BINDING) * no);
  memcpy (sid->obind, obind, sizeof (struct BINDING) * no);

  sid->ni = ni;
  sid->no = no;

  sid->extobind = NULL;
  sid->neo = 0;

  if (strncmp(sid->select,"DATABASE ",9)==0 || strncmp(sid->select,"database ",9)==0)  {
      		sid->hstmt = (void *) STMT_DATABASE;
		return sid;
  } 
  else {
  

  if (strlen (curr_dbname) == 0)
    {
      A4GL_exitwith ("No database connection");
      return 0;
    }
  }


  if (strlen (sid->select) == 0)
    {
      sid->hstmt = (void *) STMT_CANT_PREPARE;
      return sid;
    }

  stmt = mysql_stmt_init (current_conn);
  prep_result = mysql_stmt_prepare (stmt, sid->select, strlen (sid->select));
  if (prep_result != 0)
    {
      // Some error...
      A4GL_debug ("Err : %s (%p)\n", mysql_stmt_error (stmt), stmt);	
	A4GL_set_errm( (char *)mysql_stmt_error (stmt));

      //A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (mysql_errno (current_conn));
	set_aubit4gl_error();
      if (mysql_errno (current_conn) == 1295)
	{			// Can't prepare it...
	  sid->hstmt = (void *) STMT_CANT_PREPARE;
	  return sid;
	}
      sid->hstmt = 0;
      return sid;
    }
  sid->hstmt = stmt;
  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
  return sid;
}



/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_get_columns (char *tabname, char *colname, int *dtype,
				int *size)
{
  MYSQL_RES *result;
  MYSQL_FIELD *field;
  int cnt;
  char buff[256];


A4GL_debug("get_column");
  if (strlen (curr_dbname) == 0)
    {
      return 0;
    }

  strcpy (GetColTab, tabname);
  SPRINTF1 (buff, "%s_1", tabname);

  if (A4GL_has_pointer (buff, CACHE_COLUMN))
    {
      GetColNo = 0;
      return 1;
    }


  result = mysql_list_fields (current_conn, tabname, NULL);

  if (!result)
    {
      return 0;
    }

  cnt = 0;
  while ((field = mysql_fetch_field (result)))
    {
      //int r;
      int dtype;
      int prc;
      char cn[256];
      strcpy (cn, field->name);
      A4GL_convlower (cn);
      cnt++;
      conv_sqldtype (field->type, field->length, field->decimals, field->flags, &dtype, &prc);
      A4GL_AddColumn (GetColTab, cnt, cn, dtype, prc);

    }

  GetColNo = 0;

  mysql_free_result (result);
  return 1;
}



/*****************************************************************************/

int
A4GLSQLLIB_A4GLSQL_next_column (char **colname, int *dtype, int *size)
{
  char buff[200];
  GetColNo++;
A4GL_debug("next_column");

  SPRINTF2 (buff, "%s_%d", GetColTab, GetColNo);
  if (A4GL_has_pointer (buff, CACHE_COLUMN))
    {
      static char buffx[2000];
      char *ptr;

      ptr = A4GL_find_pointer (buff, CACHE_COLUMN);

      if (ptr)
	{
	  sscanf (ptr, "%s %d %d", buffx, dtype, size);
	  *colname = buffx;
	  return 1;
	}
      else
	{
	  A4GL_assertion (1, "Shouldn't happen");
	}
    }
  return 0;

}

/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_end_get_columns (void)
{
  // Nothing to do..
  return 0;
}










/*****************************************************************************/

int
A4GL_fill_array_databases (int mx, char *arr1, int szarr1, char *arr2,
			   int szarr2)
{
  MYSQL_RES *res;
  MYSQL_ROW row;
  //int column_count;
  int n;
  int cnt = 0;

  if (current_conn == 0 || !has_connect)
    {
      A4GLSQLLIB_A4GLSQL_init_connection_internal ("DEFAULT");
    }


  if (current_conn == 0)
    return 0;

  res = mysql_list_dbs (current_conn, NULL);

  if (res == 0)
    {
      return 0;
    }


  n = mysql_num_rows (res);

  if (n > mx)
    n = mx;


  mysql_num_fields (res);

  while ((row = mysql_fetch_row (res)) != NULL)
    {
      //int a;
      if (arr1 != 0)
	{
	  strncpy (&arr1[cnt * (szarr1 + 1)], row[0], szarr1);
	}
      cnt++;
      if (cnt >= n)
	break;
    }

  return cnt;

}

/*****************************************************************************/
int
A4GL_fill_array_tables (int mx, char *arr1, int szarr1, char *arr2,
			int szarr2, int mode)
{
  MYSQL_RES *res;
  MYSQL_ROW row;
  int column_count;
  int n;
  int cnt = 0;

  if (isconnected == 0)
    return 0;

  res = mysql_list_tables (current_conn, NULL);

  if (res == 0)
    return 0;


  n = mysql_num_rows (res);

  if (n > mx)
    n = mx;


  column_count = mysql_num_fields (res);
  A4GL_debug("column_count=%d", column_count);
  while ((row = mysql_fetch_row (res)) != NULL)
    {
      if (arr1 != 0)
	{
	  strncpy (&arr1[cnt * (szarr1 + 1)], row[0], szarr1);
	}
      cnt++;
      if (cnt >= n)
	break;
    }

  return cnt;


}

/*****************************************************************************/
int
A4GL_fill_array_columns (int mx, char *arr1, int szarr1, char *arr2,
			 int szarr2, int mode, char *info)
{
  int cnt = 0;
  MYSQL_RES *result;
  MYSQL_FIELD *field;
  char buff_info[2000];

  strcpy(buff_info,info);
A4GL_debug("Get columns for %s", buff_info);


  result = mysql_list_fields (current_conn, buff_info, NULL);
  if (result==0) {
  	A4GL_convlower(buff_info);
  	result = mysql_list_fields (current_conn, buff_info, NULL);
  	if (result==0) {
		return 0;
	}
  }

  while ((field = mysql_fetch_field (result)))
    {

      //int r;
      int dtype;
      int prc;
      char cn[256];
      strcpy (cn, field->name);
      A4GL_convlower (cn);
      conv_sqldtype (field->type, field->length, field->decimals, field->flags, &dtype, &prc);
      if (arr1 != 0)
	{
	  strncpy (&arr1[cnt * (szarr1 + 1)], cn, szarr1);
	}
      if (arr2 != 0)
	{
	  switch (mode)
	    {
	    case 0:
	      SPRINTF1 (&arr2[cnt * (szarr2 + 1)], "%d", field->length);
	      break;
	    case 1:
	      SPRINTF1 (&arr2[cnt * (szarr2 + 1)], "%d", dtype);
	      break;

	    case 2:
		{
	
		 
  		MYSQL_RES *r2;
		char buff[2999];
		sprintf(buff,"SHOW COLUMNS FROM %s LIKE '%s';", buff_info, cn);
		mysql_query(current_conn,buff);
	      		//SPRINTF2 (&arr2[cnt * (szarr2 + 1)], "%s", mysql_);
  		r2=mysql_store_result(current_conn);
		if (r2) {
			MYSQL_ROW r;
			r=mysql_fetch_row(r2);
	      		SPRINTF1 (&arr2[cnt * (szarr2 + 1)], "%s", r[1]);
  			mysql_free_result (r2);
		} else {
	      		SPRINTF2 (&arr2[cnt * (szarr2 + 1)], "%d(%d)", dtype, prc);
		}

		}
	      break;

	    default:
	      strncpy (&arr2[cnt * (szarr2 + 1)], cn, szarr2);
	      break;
	    }
	}

      cnt++;
    }
  // DLM added
  mysql_free_result (result);
  return cnt;
}

/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_fill_array (int mx, char *arr1, int szarr1, char *arr2,
			       int szarr2, char *service, int mode,
			       char *info)
{
#ifdef DEBUG
  A4GL_debug ("Fill array.... mode = %d", mode);
#endif

  if (strcmp (service, "DATABASES") == 0)
    {
#ifdef DEBUG
      A4GL_debug ("Get Databases");
#endif
      return A4GL_fill_array_databases (mx, arr1, szarr1, arr2, szarr2);
    }

  if (strcmp (service, "TABLES") == 0)
    {
#ifdef DEBUG
      A4GL_debug ("Get Tables");
#endif
      return A4GL_fill_array_tables (mx, arr1, szarr1, arr2, szarr2, mode);
    }

  if (strcmp (service, "COLUMNS") == 0)
    {
      int rval;
#ifdef DEBUG
      A4GL_debug ("Get columns");
#endif
      rval =
	A4GL_fill_array_columns (mx, arr1, szarr1, arr2, szarr2, mode, info);
/*
      if (rval <= 0)
	{
	  // Try again a different way...
	  rval =
	    A4GL_fill_array_columns_mk2 (mx, arr1, szarr1, arr2, szarr2, mode,
					 info);
	}
*/
      A4GL_debug ("Got %d\n", rval);
      return rval;
    }
#ifdef DEBUG
  A4GL_debug ("****** ERROR unknown service :%s", service);
#endif
  return (0);
}


/*****************************************************************************/


static void
copy_in_single_mysql_bind (MYSQL_STMT * stmt, void *associated_to,
			   struct BINDING *ibind, MYSQL_BIND * mibind,
			   bool * ind)
{
  MYSQL_TIME *mytime;
  //char *mystr;
  double d;
  double *dptr;
  unsigned long *len;
  int dtype;
  A4GL_debug("Binding type 0x%x", ibind->dtype);

  if (A4GL_isnull (ibind->dtype, ibind->ptr))
    {
      *ind = 1;
    }
  else
    {
      *ind = 0;
    }

  switch (ibind->dtype & DTYPE_MASK)
    {
    case DTYPE_VCHAR:
    case DTYPE_CHAR:
    case DTYPE_NVCHAR:
    case DTYPE_NCHAR:
      mibind->buffer_type = MYSQL_TYPE_STRING;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      len = A4GL_alloc_associated_mem (associated_to, sizeof (long));
      *len = strlen (ibind->ptr);
      mibind->length = len;
      break;

    case DTYPE_SMINT:
      mibind->buffer_type = MYSQL_TYPE_SHORT;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;

    case DTYPE_INT:
      mibind->buffer_type = MYSQL_TYPE_LONG;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;

    case DTYPE_FLOAT:
      mibind->buffer_type = MYSQL_TYPE_DOUBLE;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;

    case DTYPE_SMFLOAT:
      mibind->buffer_type = MYSQL_TYPE_FLOAT;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;


    case DTYPE_SERIAL:
      mibind->buffer_type = MYSQL_TYPE_LONG;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;



    case DTYPE_DATE:
      {
	int d, m, y;
	mytime =
	  A4GL_alloc_associated_mem (associated_to, sizeof (MYSQL_TIME));
	A4GL_get_date (*(long *) ibind->ptr, &d, &m, &y);

	mytime->year = y;
	mytime->month = m;
	mytime->day = d;
	mytime->hour = 0;
	mytime->minute = 0;
	mytime->second = 0;
	mytime->neg = 0;
	mytime->second_part = 0;


	mibind->buffer_type = MYSQL_TYPE_DATE;
	mibind->buffer = mytime;
	mibind->is_null = ind;
	mibind->length = 0;
      }
      break;


    case DTYPE_DECIMAL:
      // We'll just treat it as a double for now...
      dtype = ibind->dtype + ENCODE_SIZE (ibind->size);

      A4GL_push_variable (ibind->ptr, dtype);
      d = A4GL_pop_double ();
      dptr = A4GL_alloc_associated_mem (associated_to, sizeof (double));
      *dptr = d;
      mibind->buffer_type = MYSQL_TYPE_DOUBLE;
      mibind->buffer = dptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;

    case DTYPE_MONEY:
      // We'll just treat it as a double for now...
      dtype = ibind->dtype + ENCODE_SIZE (ibind->size);
      A4GL_push_variable (ibind->ptr, dtype);
      d = A4GL_pop_double ();
      dptr = A4GL_alloc_associated_mem (associated_to, sizeof (double));
      *dptr = d;
      mibind->buffer_type = MYSQL_TYPE_DOUBLE;
      mibind->buffer = dptr;
      mibind->is_null = ind;
      mibind->length = 0;
	  mibind->is_unsigned = 0;
      break;






    case DTYPE_DTIME:
      {
	//char *ptr;
	int data[10];
	MYSQL_TIME *mytime;
	mytime =
	  A4GL_alloc_associated_mem (associated_to, sizeof (MYSQL_TIME));
	A4GL_decode_datetime ((struct A4GLSQL_dtime *) ibind->ptr, data);
	mibind->buffer_type = MYSQL_TYPE_DATETIME;
	mytime->year = data[0];
	mytime->month = data[1];
	mytime->day = data[2];
	mytime->hour = data[3];
	mytime->minute = data[4];
	mytime->second = data[5];
	mytime->neg = 0;
	mytime->second_part = 0;
	mibind->buffer = mytime;
	mibind->is_null = ind;
	mibind->length = 0;
      }
      break;


    case DTYPE_INTERVAL:
      {
	char *ptr;
	mibind->buffer_type = MYSQL_TYPE_STRING;
	mibind->buffer = ibind->ptr;
	mibind->is_null = ind;
	ptr = A4GL_alloc_associated_mem (associated_to, 30);
	len = A4GL_alloc_associated_mem (associated_to, sizeof (long));
	A4GL_inttoc (ibind->ptr, ptr, 30);
	*len = strlen (ptr);
	mibind->length = len;
      }
      break;


    case DTYPE_BYTE:
      // DLM modified
      /*A4GL_assertion (1, "Not implemented yet (byte)");
      mibind->buffer_type = MYSQL_TYPE_LONG;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;*/
      {
      long sizetoread;
      struct fgl_int_loc	*filptr = (struct fgl_int_loc *)ibind->ptr;
      filptr->f = fopen(filptr->filename,"r");
      fseek(filptr->f,0,SEEK_END);
      filptr->memsize = ftell(filptr->f);
      if (filptr->memsize>sizeof(lob_buffer)) {
      	filptr->memsize=sizeof(lob_buffer);
      }
      fseek(filptr->f,0,SEEK_SET);
      filptr->ptr = lob_buffer;
      sizetoread=filptr->memsize;
      if (sizetoread>sizeof(lob_buffer)) {
        sizetoread=sizeof(lob_buffer);
      }
      fread(filptr->ptr,sizetoread,1,filptr->f);
      filptr->isnull = 0;
      fclose(filptr->f);

      mibind->buffer_type = MYSQL_TYPE_BLOB;
      mibind->buffer = filptr->ptr;
      MY_BOOL_ASSIGN(mibind->is_null , &filptr->isnull);
      MYSQL_LENGTH_ASSIGN(mibind->length , filptr->memsize);
      }
      break;

    case DTYPE_TEXT:
      A4GL_assertion (1, "Not implemented yet (text)");
      mibind->buffer_type = MYSQL_TYPE_LONG;
      mibind->buffer = ibind->ptr;
      mibind->is_null = ind;
      mibind->length = 0;
      break;

   default:
	A4GL_assertion(1,"Unhandled data type");
	break;
    }
}

/*****************************************************************************/
static MYSQL_BIND *
copy_from_aubit_to_mysql (MYSQL_STMT * stmt, void *associated_to,
			  struct BINDING *ibind, int ni)
{
  MYSQL_BIND *mysql_ibind;
  int a;
  bool *indicators;


  mysql_ibind = A4GL_alloc_associated_mem (associated_to, sizeof (MYSQL_BIND) * (ni));
  indicators = A4GL_alloc_associated_mem (associated_to, sizeof (bool) * (ni));

  memset(mysql_ibind,0, sizeof(MYSQL_BIND)*(ni)); 
  //memset(indicators,0, sizeof(bool)*(ni)); 

  for (a = 0; a < ni; a++)
    {
	A4GL_debug("Binding @ position %d of %d", a,ni);
      copy_in_single_mysql_bind (stmt, associated_to, &ibind[a], &mysql_ibind[a], &indicators[a]);
    }
  return mysql_ibind;
}


/*****************************************************************************/

static void
copy_out_single_mysql_bind (MYSQL_STMT * stmt, void *associated_to,
			    struct BINDING *obind, MYSQL_BIND * mobind,
			    bool * ind, int phase)
{
  MYSQL_TIME *mytime;
  //char *mystr;
  double d;
  double *dptr;
  unsigned long *len;
  int dtype;

  if (ind && phase == PHASE_POST_FETCH)
    {
      if (*ind)
	{
	  A4GL_setnull (obind->dtype, (char *) obind->ptr, obind->size);
	  return;
	}
    }

  switch (obind->dtype & DTYPE_MASK)
    {
    case DTYPE_VCHAR:
    case DTYPE_CHAR:
    case DTYPE_NVCHAR:
    case DTYPE_NCHAR:
      if (phase == PHASE_PRE_FETCH)
	{
	  mobind->buffer_type = MYSQL_TYPE_STRING;
	  mobind->buffer = obind->ptr;
	  mobind->is_null = ind;
	  len = malloc ( sizeof (long)); // 1
	  mobind->buffer_length = obind->size;
	  mobind->length = len;
	  //((char*)mobind->buffer)[0]=0;
	}

      if (phase == PHASE_POST_FETCH)
	{

	  	if (*(long *) mobind->length > obind->size)
	    	{
	      	truncated++;
	    	}

	  	if ((obind->dtype & DTYPE_MASK) == DTYPE_CHAR) { A4GL_pad_string (obind->ptr, obind->size); }
	  	if ((obind->dtype & DTYPE_MASK) == DTYPE_NCHAR) { A4GL_pad_nstring (obind->ptr, obind->size); }

	free(mobind->length);
		}
      break;

    case DTYPE_SMINT:
      if (phase == PHASE_PRE_FETCH)
	{
	  mobind->buffer_type = MYSQL_TYPE_SHORT;
	  mobind->buffer = obind->ptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;

	}
      break;

    case DTYPE_INT:
      if (phase == PHASE_PRE_FETCH)
	{

	if (sizeof(long)==8) {
	  mobind->buffer_type =MYSQL_TYPE_LONGLONG;
	} else {
	  mobind->buffer_type = MYSQL_TYPE_LONG;
	}
	  mobind->buffer = obind->ptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;
	}
      break;

    case DTYPE_FLOAT:
      if (phase == PHASE_PRE_FETCH)
	{
	  mobind->buffer_type = MYSQL_TYPE_DOUBLE;
	  mobind->buffer = obind->ptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;
	}
      break;

    case DTYPE_SMFLOAT:
      if (phase == PHASE_PRE_FETCH)
	{
	  mobind->buffer_type = MYSQL_TYPE_FLOAT;
	  mobind->buffer = obind->ptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;
	}
      break;


    case DTYPE_SERIAL:
      if (phase == PHASE_PRE_FETCH)
	{
	  mobind->buffer_type = MYSQL_TYPE_LONG;
	  mobind->buffer = obind->ptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;
	}
      break;



    case DTYPE_DATE:
      if (phase == PHASE_PRE_FETCH)
	{
	  mytime = malloc ( sizeof (MYSQL_TIME)); // 1
	  mobind->buffer_type = MYSQL_TYPE_DATE;
	  mobind->buffer = mytime;
	  mobind->is_null = ind;
	  mobind->length = 0;
	}

      if (phase == PHASE_POST_FETCH)
	{
	  int i_date;
	  mytime = mobind->buffer;
	  i_date = A4GL_gen_dateno (mytime->day, mytime->month, mytime->year);
	  *(long *) obind->ptr = i_date;
	free(mobind->buffer);
	}
      break;


    case DTYPE_DECIMAL:
      if (phase == PHASE_PRE_FETCH)
	{
	  dptr = malloc ( sizeof (double)); // 1
	  mobind->buffer_type = MYSQL_TYPE_DOUBLE;
	  mobind->buffer = dptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;
	}

      if (phase == PHASE_POST_FETCH)
	{
	  // We'll just treat it as a double for now...
	  dtype = obind->dtype + ENCODE_SIZE (obind->size);
	  d = *(double *) mobind->buffer;
	  A4GL_push_double (d);
	  A4GL_pop_var2 (obind->ptr, dtype, obind->size);
	free(mobind->buffer);
	}
      break;

    case DTYPE_MONEY:
      if (phase == PHASE_PRE_FETCH)
	{
	  dptr = malloc ( sizeof (double)); // 1
	  mobind->buffer_type = MYSQL_TYPE_DOUBLE;
	  mobind->buffer = dptr;
	  mobind->is_null = ind;
	  mobind->length = 0;
	  mobind->is_unsigned = 0;
	}

      if (phase == PHASE_POST_FETCH)
	{
	  // We'll just treat it as a double for now...
	  dtype = obind->dtype + ENCODE_SIZE (obind->size);
	  d = *(double *) mobind->buffer;
	  A4GL_push_double (d);
	  A4GL_pop_var2 (obind->ptr, dtype, obind->size);
free(mobind->buffer);
	}
      break;



    case DTYPE_DTIME:
      if (phase == PHASE_PRE_FETCH)
	{
	  mytime = malloc ( sizeof (MYSQL_TIME)); // 1
	  mobind->buffer_type = MYSQL_TYPE_DATETIME;
	  mobind->buffer = mytime;
	  mobind->is_null = ind;
	  mobind->length = 0;
	}

      if (phase == PHASE_POST_FETCH)
	{
	  //int i_date;
	  char buff[256];
	  mytime = mobind->buffer;
	  SPRINTF6 (buff, "%04d-%02d-%02d %02d:%02d:%02d", mytime->year, mytime->month, mytime->day, mytime->hour, mytime->minute, mytime->second);
	  A4GL_ctodt (buff, obind->ptr, obind->size);
		free(mobind->buffer);
	}
      break;

    case DTYPE_BYTE:

      if (phase == PHASE_PRE_FETCH)
	{
          // DLM modified
	  fglbyte *x;
	  x=obind->ptr;
	  x->where='M';
	  x->memsize=sizeof(lob_buffer);
	  x->ptr=lob_buffer;

	  mobind->buffer_type = MYSQL_TYPE_BLOB;
	  mobind->buffer = x->ptr;
	  mobind->is_null = ind;
	  mobind->buffer_length = x->memsize;
	  len = malloc ( sizeof (long)); // 1
	  mobind->length = len;
	}

      if (phase == PHASE_POST_FETCH)
	{
		/*
		fglbyte *x;
		x=obind->ptr;

		if (x->where=='M') {
                	x->memsize=mobind->buffer_length ;
                        x->ptr=mobind->buffer;
		}
		*/

		// DLM added
		fglbyte *x;
		x=obind->ptr;
		x->memsize=*(mobind->length);
		x->isnull=(*(mobind->is_null))?'Y':'N';
		free(mobind->length);
	}
      break;


    case DTYPE_TEXT:
      A4GL_assertion (1, "Not implemented yet (text2)");
      break;

    case DTYPE_INTERVAL:
      A4GL_assertion (1, "Not implemented yet (interval2)");
      break;

    }
}

/*****************************************************************************/

static int
fetch_from_mysql_to_aubit (MYSQL_STMT * stmt, void *associated_to,
			   struct BINDING *obind, int no)
{
  static MYSQL_BIND *mysql_obind=0;
  int a;
  int x;
static int lastno=0;
  static bool *indicators=0;
if (no==0) return 1;


  // All of this ntrb stuff allows the bind buffer list to be "NULL-terminated"
  // and ultimately makes it safe to bind fewer buffers than there are columns
  // in the result set.
  const char *ntrb;
  int ntrbextra;
  ntrb = acl_getenv ("SQLR_MYSQL_NULL_TERMINATED_RESULT_BINDS");
  ntrbextra=1;
  if (no && ntrb && !strcasecmp(ntrb,"yes")) {
    ntrbextra=1;
  }

  //mysql_obind = A4GL_alloc_associated_mem (associated_to, sizeof (MYSQL_BIND) * (no + ntrbextra));
  if (no>lastno) { 
    mysql_obind = realloc ( mysql_obind, sizeof (MYSQL_BIND) * (no + ntrbextra));
    indicators = realloc (indicators,  sizeof (bool) * no);
    lastno=no;
  }

  memset(mysql_obind,0, sizeof(MYSQL_BIND) * (no + ntrbextra)); 

  if (ntrbextra) {
  	memset(&mysql_obind[no],0, sizeof(MYSQL_BIND)); 
  }

  for (a = 0; a < no; a++)
    {
      /* Bind... */
  	/* memset(&mysql_obind[a],0, sizeof(MYSQL_BIND)); */

	mysql_obind[a].length=0;
	mysql_obind[a].is_null=0;
	mysql_obind[a].buffer=NULL;
	mysql_obind[a].buffer_length=0;
	mysql_obind[a].buffer_type=0;

#if MYSQL_VERSION_ID > 50000
 	mysql_obind[a].error = 0;
#endif

/*
 mysql_obind[a].buffer_type = 0;;
 mysql_obind[a].buffer_length = 0;
 mysql_obind[a].row_ptr = 0x0;
 mysql_obind[a].offset = 0;
 mysql_obind[a].length_value = 0;
 mysql_obind[a].param_number = 0;
 mysql_obind[a].pack_length = 0;
*/
/*
 mysql_obind[a].error_value = 0;
 mysql_obind[a].is_unsigned = 0;
 mysql_obind[a].long_data_used =0;
 mysql_obind[a].is_null_value = 0;
 mysql_obind[a].store_param_func = 0;
 mysql_obind[a].fetch_result = 0;
 mysql_obind[a].skip_result =0;
*/

      copy_out_single_mysql_bind (stmt, associated_to, &obind[a], &mysql_obind[a], &indicators[a], PHASE_PRE_FETCH);
      indicators[a] = 0;
    }
  if (mysql_obind) {
  	mysql_stmt_bind_result (stmt, mysql_obind);
	}
  x = mysql_stmt_fetch (stmt);

  if (x == MYSQL_NO_DATA)
    {
      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (100);
      return 0;
    }

  if (x == 1)
    {
      //A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (mysql_errno (current_conn));
	set_aubit4gl_error();
      return 0;
    }

  for (a = 0; a < no; a++)
    {
      /* Use Bind... */
      copy_out_single_mysql_bind (stmt, associated_to, &obind[a],
				  &mysql_obind[a], &indicators[a],
				  PHASE_POST_FETCH);
    }
  return 1;

}

/*****************************************************************************/

int static
execute_sql (MYSQL_STMT * stmt, char *sql, struct BINDING *ibind, int ni,
	     struct BINDING *obind, int no)
{
  MYSQL_BIND *mysql_ibind;
  int param_count;
  int id;
  int no_warnings;

  /* DLM Added */
  const char *ignoretoomanybinds;
  ignoretoomanybinds = acl_getenv ("MYSQL_IGNORE_TOO_MANY_BINDS");




  if (strlen (sql) == 0)
    {
      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);	// Nothing to do...
      return 1;
    }
  if ((void *) stmt == (void *) STMT_DATABASE) {
		char *dbname;
			dbname=&sql[9];
			A4GLSQLLIB_A4GLSQL_init_connection_internal (dbname);
			return (isconnected);
			
  }

  if ((void *) stmt == (void *) STMT_CANT_PREPARE)
    {
      if (mysql_query (current_conn, sql) == 0)
	{
	  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
	  return 1;		// OK
	}
      else
	{
	  A4GL_debug ("Error : %s\n", mysql_error (current_conn));
	  A4GL_set_errm ((char *) mysql_error (current_conn));
          // DLM modified
	  strncpy (sqlerrm, (char *) mysql_error (current_conn), sizeof(sqlerrm)-1);
          sqlerrm[strlen((char *)mysql_error(current_conn))]='\0';
	set_aubit4gl_error();
	  //A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (mysql_errno (current_conn));
	  return 0;		// Failed
	}
    }

  if (stmt==0) {
      A4GL_exitwith ("No statement");
	return 0;
	}
  mysql_stmt_reset(stmt);
  param_count = mysql_stmt_param_count (stmt);	// Number of paramters...
  if (ni>param_count && !strcasecmp(ignoretoomanybinds,"yes")) {
      ni = param_count;
  }
  if (ni != param_count)
    {
      A4GL_debug ("Got %d params - expecting %d\n", ni, param_count);
      A4GL_exitwith ("Too many or too few host variables");
      return 0;
    }
  if (ni)
    {
      mysql_ibind = copy_from_aubit_to_mysql (stmt, (void *) stmt, ibind, ni);
    }
  else
    {
      mysql_ibind = 0;
    }

  if (mysql_ibind)
    {
      mysql_stmt_bind_param (stmt, mysql_ibind);
    }


  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);

  if (mysql_stmt_execute (stmt))
    {
      // Some error ? 
      A4GL_debug ("Error : %s (%p)\n", mysql_stmt_error (stmt), stmt);
      A4GL_set_errm ((char *) mysql_stmt_error (stmt));
      // DLM modified
      strncpy (sqlerrm, (char *) mysql_stmt_error (stmt), sizeof(sqlerrm)-1);
      sqlerrm[strlen((char *)mysql_error (current_conn))]='\0';
      if (mysql_warning_count (current_conn))
	{
	  warnings[0] = 'W';
	  A4GL_copy_sqlca_sqlawarn_string8 (warnings);
	}
      //A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (mysql_errno (current_conn));
	set_aubit4gl_error();
      return 0;
    }
  //printf ("stmt=%d\n", mysql_stmt_affected_rows (stmt));

  no_warnings = mysql_warning_count (current_conn);



  A4GL_set_a4gl_sqlca_errd (2, mysql_stmt_affected_rows (stmt));
  A4GL_set_a4gl_sqlca_errd (0, mysql_stmt_affected_rows (stmt));

  A4GL_set_a4gl_sqlca_errd (1, 0);
  id = mysql_stmt_insert_id (stmt);
  if (id == 0)
    {
      A4GL_set_a4gl_sqlca_errd (1, mysql_stmt_affected_rows (stmt));
	//printf("%d affected\n",  mysql_stmt_affected_rows (stmt));
      //a4gl_sqlca.sqlerrd[1] = mysql_stmt_affected_rows (stmt);
    }
  else
    {
      A4GL_set_a4gl_sqlca_errd (1, id);
      //a4gl_sqlca.sqlerrd[1] = id;
    }

  if (no_warnings)
    {
      warnings[0] = 'W';
      A4GL_copy_sqlca_sqlawarn_string8 (warnings);
    }

  A4GL_set_a4gl_sqlca_sqlstate ((char *) mysql_stmt_sqlstate (stmt));
  return 1;
}

/*****************************************************************************/

int
A4GLSQLLIB_A4GLSQL_execute_implicit_select (void *vsid, int singleton)
{
  struct s_sid *sid;
  int nibind = 0;
  struct BINDING *ibind = 0;

  sid = vsid;

  if (sid == 0)
    {
#ifdef DEBUG
      A4GL_debug ("A4GLSQL_execute_implicit_select: internal error sid=0");
#endif
      return 0;
    }
#ifdef DEBUG
  A4GL_debug ("A4GLSQL_execute_implicit_select: no=%d ni=%d sql=%s", sid->no,
	      sid->ni, sid->select);
#endif


  //A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);


  nibind = sid->ni;
  ibind = sid->ibind;

  A4GL_debug ("Execute : %s\n", sid->select);

  strcpy (warnings, "       ");
  A4GL_copy_sqlca_sqlawarn_string8 (warnings);


  truncated = 0;
  if (execute_sql (sid->hstmt, sid->select, ibind, nibind, 0, 0))
    {
      int nresultcols=0;
      int copy_out_n=0;
      int nrows;

      // Get all the details in one go - lets us get our rowcount ;-)
      mysql_stmt_store_result (sid->hstmt);
      nrows = mysql_stmt_num_rows (sid->hstmt);
      nresultcols = mysql_stmt_field_count (sid->hstmt);
      A4GL_set_a4gl_sqlca_errd (0, 1);

      //mysql_store_result (sid->hstmt);

      if (nrows == 0)
	{
	  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (100);

	  // DLM added
	  mysql_stmt_close (sid->hstmt);
	  sid->hstmt=0;

	  return 0;
	}
      else
	{
	  if (nrows > 1)
	    {
	      A4GL_set_a4gl_sqlca_errd (0, nrows);
	      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (-284);

	      // DLM added
	      mysql_stmt_close (sid->hstmt);
	      sid->hstmt=0;

	      return 0;
	    }
	}

      if (nresultcols && nresultcols != sid->no)
	{
	  warnings[0] = 'W';
	  warnings[3] = 'W';
	  A4GL_copy_sqlca_sqlawarn_string8 (warnings);
	}


      if (nrows == 1)
	{
	  // we don't want to be copying out more than we got in...
	  copy_out_n = nresultcols;
	  if (copy_out_n > sid->no)
	    {
	      copy_out_n = sid->no;
	    }
	  fetch_from_mysql_to_aubit (sid->hstmt, sid->hstmt, sid->obind, copy_out_n);
	}

      A4GL_free_associated_mem (sid->hstmt);


      if (singleton)
	{
	
	  mysql_stmt_close (sid->hstmt);
	  sid->hstmt=0;
	}


      if (truncated)
	{
	  warnings[0] = 'W';
	  A4GL_copy_sqlca_sqlawarn_string8 (warnings);
	}
      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
    }

  return 0;
}

/*****************************************************************************/

int
A4GLSQLLIB_A4GLSQL_execute_implicit_sql (void *vsid, int singleton,int ni,void *binding)
{
  struct s_sid *sid;
  int nibind = 0;
  struct BINDING *ibind = 0;


  sid = vsid;
  if (sid == 0)
    {
#ifdef DEBUG
      A4GL_debug ("A4GLSQL_execute_implicit_sql: internal error sid=0");
#endif
      return 0;
    }
#ifdef DEBUG
  A4GL_debug ("A4GLSQL_execute_implicit_sql: no=%d ni=%d sql=%s", sid->no,
	      sid->ni, sid->select);
#endif

  if (ni) { 
  	nibind = ni;
  	ibind = binding;
  } else {
	nibind=sid->ni;
	ibind=sid->ibind;
  }


  A4GL_debug ("Execute : %s with %d parameters\n", sid->select, nibind);

  if (sid->hstmt == 0)
    {
      return 0;
    }

  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
  strcpy (warnings, "       ");
  A4GL_copy_sqlca_sqlawarn_string8 (warnings);

  truncated = 0;
  if (execute_sql (sid->hstmt, sid->select, ibind, nibind, 0, 0))
    {
      if (singleton)
	{
	  A4GL_free_associated_mem (sid->hstmt);
	  if (sid->hstmt != (void *) STMT_CANT_PREPARE)
	    {
	      mysql_stmt_close (sid->hstmt);
	  	sid->hstmt=0;
	    }
	}
      if (truncated)
	{
	  warnings[0] = 'W';
	  A4GL_copy_sqlca_sqlawarn_string8 (warnings);
	}
    }
  return 1;
}

/*****************************************************************************/
void *
A4GLSQLLIB_A4GLSQL_declare_cursor_internal (int upd_hold, void *vsid, int scroll,
				   char *cursname)
{
  /* struct s_sid *nsid; */
  struct s_cid *cid;
  struct s_sid *sid;
  sid = vsid;

  if (sid == NULL)
    {
      A4GL_exitwith ("Can't declare cursor for non-prepared statement");
      return 0;
    }

  if (sid->hstmt==NULL )  {
      A4GL_exitwith ("Can't declare cursor for non-prepared statement");
      return 0;
  }


  cid = acl_malloc2 (sizeof (struct s_cid));

  cid->statement = sid;
  cid->hstmt = 0;
  cid->mode = upd_hold + (scroll * 256);
  cid->o_ibind = 0;
  cid->o_obind = 0;
  cid->o_ni = 0;
  cid->o_no = 0;

  //A4GL_add_pointer (cursname, CURCODE, cid);


  return cid;
}

/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_open_cursor_internal (char *s, int ni, void *vibind)
{
  struct s_cid *cid;
  struct BINDING *ibind;
  int nresultcols;
  //char *ptr;
  //char *ptr2=0;

  // Here - we'll bind the inputs
  // and then execute the statement...
  ibind = vibind;
  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
  cid = A4GL_find_cursor (s);

#ifdef DEBUG
      A4GL_debug ("A4GLSQLLIB_A4GLSQL_open_cursor_internal");
#endif

  if (cid == 0)
    {
      A4GL_exitwith ("Can't open cursor that hasn't been defined");
      return 1;
    }

  /* If the statement is NULL but the query is non-NULL then the cursor must
   * have already been declared, opened, closed and now opened again.  In
   * that case, the statement needs to be re-initialized and re-prepared. */
  if (cid->statement && !cid->statement->hstmt && cid->statement->select)
    {

      MYSQL_STMT *stmt;
      stmt=mysql_stmt_init(current_conn);
      if (mysql_stmt_prepare(stmt,cid->statement->select,
				strlen(cid->statement->select))) {
          A4GL_debug("Err : %s (%p)\n",mysql_stmt_error(stmt),stmt);	
          A4GL_set_errm((char *)mysql_stmt_error(stmt));
          set_aubit4gl_error();
          return 1;
      }
      cid->statement->hstmt=stmt;
      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode(0);
    }

  cid->currpos = 0;

  if (ni != 0)
    {
      cid->o_ibind = ibind;
      cid->o_ni = ni;
    }
  else
    {
      ibind = cid->statement->ibind;
      ni = cid->statement->ni;
    }

  strcpy (warnings, "       ");
  A4GL_copy_sqlca_sqlawarn_string8 (warnings);
  /*ptr = strdup (cid->statement->select);
  ptr2 = ptr;
  while (*ptr == ' ' || *ptr == '\t')
    {
      ptr++;
    }

  A4GL_convupper (ptr);

  if (strncmp (ptr, "INSERT ", 7) == 0)
    {
      // Looks like an insert cursor...
      free (ptr2);
      return 0;
    }
  free (ptr2);*/

  truncated = 0;
  if (!execute_sql (cid->statement->hstmt, cid->statement->select, ibind, ni, 0, 0))
    {
      return 1;
    }

  if (truncated)
    {
      warnings[0] = 'W';
      A4GL_copy_sqlca_sqlawarn_string8 (warnings);
    }
  /* DLM added STMT_CANT_PREPARE check */
  if (cid->mode & 256 && cid->statement->hstmt!=STMT_CANT_PREPARE)
    {				// Scroll cursor...
      mysql_stmt_store_result (cid->statement->hstmt);
      cid->nrows = mysql_stmt_num_rows (cid->statement->hstmt);
    }
  else if (cid->statement->hstmt!=STMT_CANT_PREPARE)
    {
      // This effectively makes all cursors scroll cursors
      // but if we don't do it - we get "Commands out of sequence" errors....
      mysql_stmt_store_result (cid->statement->hstmt);
      cid->nrows = -1;
    }
  else
    {
      // This effectively makes all cursors scroll cursors
      // but if we don't do it - we get "Commands out of sequence" errors....
      mysql_stmt_store_result (cid->statement->hstmt);
      cid->nrows = 0;
    }

  /* DLM added STMT_CANT_PREPARE check */
  if (cid->statement->hstmt!=STMT_CANT_PREPARE)
    {
      nresultcols = mysql_stmt_field_count (cid->statement->hstmt);
    }
  else
    {
      nresultcols = 0;
    }

  cid->sql_no = nresultcols;

  return 0;
}

/*****************************************************************************/
int
A4GLSQLLIB_A4GLSQL_fetch_cursor_internal (char *cursor_name, int fetch_mode,
				 int fetch_when, int nobind, void *vobind)
{
  struct BINDING *obind;
  struct s_cid *cid;
  int v_for_ptr;
  int nresultcols;
  int copy_out_n;

  obind = vobind;

  cid = A4GL_find_cursor (cursor_name);
  if (cid == 0)
    {
	A4GL_set_errm(cursor_name);
      A4GL_exitwith_sql ("Cursor not found (%s)");
      return 0;
    }

  if (cid->statement==0) {
	A4GL_set_errm(cursor_name);
      	A4GL_exitwith_sql ("Cursor not found (%s)");
	return 0;
  }
  
  if (cid->statement->hstmt==0) {
	A4GL_set_errm(cursor_name);
      	A4GL_exitwith_sql ("Cursor not found (%s)");
	return 0;
  }

  /* DLM added STMT_CANT_PREPARE check */
  if (cid->statement->hstmt!=STMT_CANT_PREPARE)
    {
      nresultcols = mysql_stmt_field_count (cid->statement->hstmt);
    }
  else
    {
      nresultcols = 0;
    }
  copy_out_n = nresultcols;

  if (nobind == 0)
    {
      if (cid->o_obind)
	{
	  obind = cid->o_obind;
	  nobind = cid->o_no;
	}
      else
	{
	  obind = cid->statement->obind;
	  nobind = cid->statement->no;
	}
    }

  if (copy_out_n > nobind)
    {
      copy_out_n = nobind;
    }

  if (cid->nrows == -1
      && (fetch_mode == FETCH_ABSOLUTE
	  || (fetch_mode == FETCH_RELATIVE && fetch_when != 1)))
    {
      // declared as a normal cursor - but they want to scroll ? 
      A4GL_exitwith ("Fetch Relative or Absolute on a non-scroll cursor");
      return 0;
    }


  /* DLM added */
  if (cid->statement->hstmt==STMT_CANT_PREPARE)
    {
      A4GL_set_a4gl_sqlca_errd (2, 0);
      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (100);
      return 0;
    }


  switch (fetch_mode)
    {
    case FETCH_ABSOLUTE:
      if (fetch_when == -1)
	{
	  //int last;
	  cid->currpos = cid->nrows;
	  mysql_stmt_data_seek (cid->statement->hstmt, cid->currpos - 1);
	}
      else
	{
	  cid->currpos = fetch_when;
	  mysql_stmt_data_seek (cid->statement->hstmt, cid->currpos - 1);
	}
      break;

    case FETCH_RELATIVE:
	if (fetch_when==1 && cid->currpos==cid->nrows) {
		// Fetch next on last row...
	      	A4GL_set_a4gl_sqlca_errd (2, 0);
	      	A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (100);
		return 0;
	}
	if (fetch_when==-1 && cid->currpos==1) {
	      	// Fetch prev on first row...
	      	A4GL_set_a4gl_sqlca_errd (2, 0);
	      	A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (100);
		return 0;
	}


      if (fetch_when != 1)
	{

	  cid->currpos += fetch_when;
	  mysql_stmt_data_seek (cid->statement->hstmt, cid->currpos - 1);
	  if (cid->currpos > cid->nrows || cid->currpos < 0)
	    {
	      A4GL_set_a4gl_sqlca_errd (2, 0);
	      A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (100);
	      return 0;
	    }
	}
      else
	{
	  cid->currpos++;
	}
      break;
    }

 A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);

  fetch_from_mysql_to_aubit (cid->statement->hstmt, &v_for_ptr, obind, copy_out_n);

  A4GL_set_a4gl_sqlca_errd (2, 1);
  A4GL_free_associated_mem (&v_for_ptr);

  /* DLM added */

  /* now that the column data has been fetched into the obind's, back up and
   * fetch it again into the "extra" output binds that we'll use if the
   * select happened to be "for update" */

  /* allocate the array and initialize it */
  if (!cid->statement->extobind)
    {

      /* allocate the array, zero-it and set the count */
      cid->statement->extobind = malloc (sizeof(struct BINDING) * cid->sql_no);
      memset(cid->statement->extobind, 0, sizeof(struct BINDING) * cid->sql_no);
      cid->statement->neo = cid->sql_no;

      /* run through the columns of the query... */
      int i;
      MYSQL_RES *columns;
      columns = mysql_stmt_result_metadata (cid->statement->hstmt);
      for (i=0; i<cid->sql_no; i++)
        {

          /* set up the extra output binds based on the column data */
	  MYSQL_FIELD *field;
          int prc;
          int size;
          field = mysql_fetch_field_direct (columns, i);
	  conv_sqldtype (field->type, field->length, field->decimals, field->flags, &(cid->statement->extobind[i].dtype), &prc);
          switch (cid->statement->extobind[i].dtype)
            {
		case DTYPE_NCHAR:
		case DTYPE_CHAR:
		case DTYPE_NVCHAR:
		case DTYPE_VCHAR:
                  size = field->length;
                  break;
                case DTYPE_DECIMAL:
                  size = prc;
                  break;
                default:
                  /* it has to be big enough to store whatever
                   * other types we might want to put in there
                   * ideally, it could be smaller */
                  size = 1024;
                  break;
            }
          cid->statement->extobind[i].size = size;
          /* I wouldn't expect to have to add the +1 here but it crashes
           * copying out strings if I don't */
          cid->statement->extobind[i].ptr = malloc (sizeof(char) * (size + 1));
        }

      /* FIXME: this should be safe to do but it crashes */
      /*mysql_free_result(columns);*/
    }

    /* back up */
    mysql_stmt_data_seek (cid->statement->hstmt, cid->currpos - 1);

    /* fetch the data into the extra output bind variables */
    fetch_from_mysql_to_aubit (cid->statement->hstmt, cid->statement->hstmt, cid->statement->extobind, cid->sql_no);

  return 1;
}

/*****************************************************************************/

int
A4GLSQLLIB_A4GLSQL_close_cursor_internal (char *currname,int explicit)
{
  struct s_cid *ptr;
  A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (0);
  ptr=A4GL_find_cursor(currname);
  //ptr = A4GL_find_pointer_val (currname, CURCODE);

  if (ptr == 0)
    {
      A4GL_exitwith ("Can't close cursor that hasn't been defined");
      return -1;
    }

  // DLM modified
  if (ptr->statement &&
	ptr->statement->hstmt &&
	ptr->statement->hstmt!=STMT_CANT_PREPARE &&
	ptr->statement->hstmt!=STMT_DATABASE)
    {
      mysql_stmt_close (ptr->statement->hstmt);
      A4GL_free_associated_mem (ptr->statement->hstmt);
      ptr->statement->hstmt=0;
    }


  ptr->hstmt = 0;
  return 1;
}

/*****************************************************************************/
void
A4GLSQLLIB_A4GLSQL_free_cursor_internal (char *currname)
{
  struct s_cid *ptr;

  // DLM modified this whole function
  A4GLSQLLIB_A4GLSQL_close_cursor_internal (currname,1);
  
  ptr=A4GL_find_cursor(currname);
  if (ptr == 0)
    {
  	ptr = A4GL_find_prepare (currname);
  	if (ptr == 0)
    	{
		// Informix doesn't flag this as an error..
		// so why should we ? 
      		A4GL_debug ("Can't free cursor that hasn't been defined");
	}
    }
}


/*****************************************************************************/

void
A4GLSQLLIB_A4GLSQL_put_insert_internal (char *cursorName, void *vibind, int n)
{
  struct BINDING *ibind;
  struct s_cid *cid;
  int ni;
  struct s_sid *sid;

  cid = A4GL_find_cursor (cursorName);


  if (cid == 0)
    return;

  A4GL_debug ("Which Bind ? %p %d, %p %d", vibind, n, cid->statement->ibind,
	      cid->statement->ni);
  if (n)
    {
      ibind = vibind;
      ni = n;
    }
  else
    {
      ni = cid->statement->ni;
      ibind = cid->statement->ibind;
    }
  sid = cid->statement;
  truncated = 0;
  execute_sql (sid->hstmt, sid->select, ibind, ni, 0, 0);
  if (truncated)
    {
      warnings[0] = 'W';
      A4GL_copy_sqlca_sqlawarn_string8 (warnings);
    }
}


void
A4GLSQLLIB_A4GLSQL_flush_cursor_internal (char *cursor)
{
  // Does nothing...
}

void
A4GLSQLLIB_A4GLSQL_unload_data_internal (char *fname, char *delims, void *filterFunc,
					 char *sql1, int nbind, void *ibind)
{

  FILE *f;
  MYSQL_STMT *stmt;
  stmt = mysql_stmt_init (current_conn);

  f = fopen (fname, "w");

#ifdef DEBUG
      A4GL_debug ("A4GLSQLLIB_A4GLSQL_unload_data_internal");
#endif

  if (f == 0)
    {
      A4GL_exitwith ("Can't open file for unload");
      return;
    }


  if (mysql_stmt_prepare (stmt, sql1, strlen (sql1)))
    {
	set_aubit4gl_error();
      //A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (mysql_errno (current_conn));
      return;
    }

  truncated = 0;
  if (execute_sql (stmt, sql1, ibind, nbind, 0, 0))
    {
      int nresultcols;
      //int copy_out_n;
      int nrows;
      MYSQL_BIND *b;
      void **buffs;


      // Get all the details in one go - lets us get our rowcount ;-)
      mysql_stmt_store_result (stmt);
      nrows = mysql_stmt_num_rows (stmt);
      nresultcols = mysql_stmt_field_count (stmt);

      if (nrows == 0)
	{
	  return;		// nothing to do...
	}


      if (nresultcols && nrows)
	{
	  int a;
	  MYSQL_RES *prepare_meta_result;
	  //MYSQL_ROW row;
	  int dtype;
	  int prc;
	  int sz=0;
	  bool *ind;
	  unsigned long *longs;
	  int *dtypes;
	  int *sizes;

	  // Lets set up some space to store everything....
	  //
	  prepare_meta_result = mysql_stmt_result_metadata (stmt);
	  b = malloc (sizeof (MYSQL_BIND) * nresultcols);
	  buffs = malloc (sizeof (void *) * nresultcols);
	  ind = malloc (sizeof (bool) * nresultcols);
	  longs = malloc (sizeof (unsigned long) * nresultcols);
	  sizes = malloc (sizeof (int) * nresultcols);
	  dtypes = malloc (sizeof (int) * nresultcols);

	  memset (b, 0, sizeof (MYSQL_BIND) * nresultcols);
	  for (a = 0; a < nresultcols; a++)
	    {
	      int isset = 0;
	      MYSQL_FIELD *field;
	      field = mysql_fetch_field_direct (prepare_meta_result, a);
	      conv_sqldtype (field->type, field->length, field->decimals, field->flags, &dtype, &prc);


	      dtypes[a] = dtype;
	      sizes[a] = prc;

	      buffs[a] = 0;

	      switch (dtype & DTYPE_MASK)
		{
		case DTYPE_NCHAR:
		case DTYPE_CHAR:
		  sz = field->length + 1;
		  buffs[a] = malloc (field->length + 1);
		  dtypes[a] = 0;
		  break;
		case DTYPE_NVCHAR:
		case DTYPE_VCHAR:
		  sz = field->length + 1;
		  buffs[a] = malloc (field->length + 1);
		  dtypes[a] = 0;
		  break;
		case DTYPE_SMINT:
		  sz = 10;
		  buffs[a] = malloc (10);
		  dtypes[a] = 0;
		  break;

		case DTYPE_SERIAL:
		case DTYPE_INT:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_FLOAT:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_SMFLOAT:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_DECIMAL:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_DATE:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_MONEY:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_DTIME:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		case DTYPE_BYTE:
		  A4GL_assertion (1, "Not implemented (byte3)");
		  break;
		case DTYPE_TEXT:
		  A4GL_assertion (1, "Not implemented (byte3)");
		  break;
		case DTYPE_INTERVAL:
		  sz = 20;
		  buffs[a] = malloc (20);
		  dtypes[a] = 0;
		  break;
		}

	      if (!isset)
		{
		  b[a].buffer_type = MYSQL_TYPE_STRING;
		  b[a].buffer = buffs[a];
		  b[a].is_null = &ind[a];
		  b[a].buffer_length = sz * 3;
		  b[a].length = &longs[a];
		}

	    }
	  // 'b' should point to our bindings...

	  mysql_stmt_bind_result (stmt, b);

	  while (1)
	    {

	      if (mysql_stmt_fetch (stmt))
		break;

	      for (a = 0; a < nresultcols; a++)
		{
		  if (dtypes[a] == 0)
		    {
		      if (!ind[a])
			{
			  FPRINTF (f, "%s", (char *) buffs[a]);
			}
		    }
		  FPRINTF (f, "%s", delims);
		}
	      FPRINTF (f, "\n");
	    }

	}
    }
  if (truncated)
    {
      warnings[0] = 'W';
      A4GL_copy_sqlca_sqlawarn_string8 (warnings);
    }
  fclose (f);
}


struct expr_str_list *
A4GL_add_validation_elements_to_expr (struct expr_str_list *ptr, char *val)
{
  char *ptr2;
  char *ptrn;
  A4GL_trim (val);
  ptr2 = val;
  while (1)
    {
      ptrn = strtok (ptr2, ",");
      if (ptrn == 0)
	break;
      if (ptr2)
	{
	  ptr2 = 0;
	}

      if (ptr == 0)
	{
	  ptr = A4GL_new_ptr_list (A4GL_new_literal_string (ptrn));
	}
      else
	{
	  ptr =
	    A4GL_new_append_ptr_list (ptr, A4GL_new_literal_string (ptrn));
	}

    }
  return ptr;
}


char *
A4GLSQLLIB_A4GLSQL_get_table_checksum (char *s)
{
  char sqlstmt[200];
  MYSQL_STMT *stmt;
  static char cmtime[100];
  static char version[100];
  static char buff[2000];
  struct BINDING mysql_obind[] = {
    {&cmtime, 0, 100, 0, 0, 0},
    {&version, 0, 100, 0, 0, 0},
  };

  if (current_conn)
    {
      stmt = mysql_stmt_init (current_conn);
      sprintf (sqlstmt, "select CREATE_TIME, VERSION FROM INFORMATION_SCHEMA.TABLES WHERE table_name='%s'", s);
      if (mysql_stmt_prepare (stmt, sqlstmt, strlen (sqlstmt))) { // Some error...
	      	mysql_stmt_close (stmt);
		return s;
      }


      A4GL_debug("%s\n", sqlstmt);

      if (mysql_stmt_execute (stmt)) {
	      		mysql_stmt_close (stmt);
		return s;
	}
	  //mysql_stmt_bind_result (stmt, mysql_obind);
	  fetch_from_mysql_to_aubit (stmt, stmt, mysql_obind, 2);
	  A4GL_trim (cmtime);
	  A4GL_trim (version);
	sprintf(buff,"%s- version %s",cmtime,version);
	      	mysql_stmt_close (stmt);
	  return buff;
    }
    return s;			// Oh well - we tried...
}


void A4GLSQLLIB_A4GLSQL_free_prepare_internal (void* vsid ) {
struct s_sid *sid;
	sid=vsid;
	acl_free(sid->select);
	if (sid->ibind) {
		acl_free(sid->ibind);
	}
	if (sid->obind) {
		acl_free(sid->obind);
	}

        /* DLM added */
	if (sid->extobind) {
		int i;
		for (i=0; i<sid->neo; i++) {
			free(sid->extobind[i].ptr);
		}
		free(sid->extobind);
	}


	// DLM modified
	if (sid->hstmt &&
		sid->hstmt!=STMT_CANT_PREPARE &&
		sid->hstmt!=STMT_DATABASE) {

		mysql_stmt_close(sid->hstmt) ;
		A4GL_free_associated_mem(sid->hstmt);
		sid->hstmt=NULL;
	}
 }



void set_aubit4gl_error(void) {
	int n;
	n=mysql_errno (current_conn);
	n=A4GL_remap_nativeerror(n,NULL);
	A4GLSQLLIB_A4GLSQL_set_sqlca_sqlcode (n);
}

int A4GLSQLLIB_A4GLSQL_cancel ()
{
    return 1;
}
char *A4GLSQLLIB_A4GLSQL_fixup_descriptor(char *s) {
        return s;
}

