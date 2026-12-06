/* A Bison parser, made by GNU Bison 3.3.  */

/* Bison implementation for Yacc-like parsers in C

   Copyright (C) 1984, 1989-1990, 2000-2015, 2018-2019 Free Software Foundation,
   Inc.

   This program is free software: you can redistribute it and/or modify
   it under the terms of the GNU General Public License as published by
   the Free Software Foundation, either version 3 of the License, or
   (at your option) any later version.

   This program is distributed in the hope that it will be useful,
   but WITHOUT ANY WARRANTY; without even the implied warranty of
   MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
   GNU General Public License for more details.

   You should have received a copy of the GNU General Public License
   along with this program.  If not, see <http://www.gnu.org/licenses/>.  */

/* As a special exception, you may create a larger work that contains
   part or all of the Bison parser skeleton and distribute that work
   under terms of your choice, so long as that work isn't itself a
   parser generator using the skeleton or a modified version thereof
   as a parser skeleton.  Alternatively, if you modify or redistribute
   the parser skeleton itself, you may (at your option) remove this
   special exception, which will cause the skeleton and the resulting
   Bison output files to be licensed under the GNU General Public
   License without this special exception.

   This special exception was added by the Free Software Foundation in
   version 2.2 of Bison.  */

/* C LALR(1) parser skeleton written by Richard Stallman, by
   simplifying the original so-called "semantic" parser.  */

/* All symbols defined below should begin with yy or YY, to avoid
   infringing on user name space.  This should be done even for local
   variables, as they might otherwise be expanded by user macros.
   There are some unavoidable exceptions within include files to
   define necessary library symbols; they are noted "INFRINGES ON
   USER NAME SPACE" below.  */

/* Undocumented macros, especially those whose name start with YY_,
   are private implementation details.  Do not rely on them.  */

/* Identify Bison output.  */
#define YYBISON 1

/* Bison version.  */
#define YYBISON_VERSION "3.3"

/* Skeleton name.  */
#define YYSKELETON_NAME "yacc.c"

/* Pure parsers.  */
#define YYPURE 0

/* Push parsers.  */
#define YYPUSH 0

/* Pull parsers.  */
#define YYPULL 1


/* Substitute the variable and function names.  */
#define yyparse         sqlparse_yyparse
#define yylex           sqlparse_yylex
#define yyerror         sqlparse_yyerror
#define yydebug         sqlparse_yydebug
#define yynerrs         sqlparse_yynerrs

#define yylval          sqlparse_yylval
#define yychar          sqlparse_yychar

/* First part of user prologue.  */
#line 1 "sql.yacc" /* yacc.c:337  */

#define YYLEX_PARAM yystate
#define YY_DECL int yylex(int yystate)
int sqlparse_yylex(int yystate);
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "a4gl_libaubit4gl.h"
#include "dataio/fgl.xs.h"
#include "a4gl_expr.h"
#include "alias.h"
//#include "sqlcompiler.h"

#define SQL_SET_EXPLAIN_OFF 1
#define SQL_SET_LOCK_MODE_WAIT_N 2
#define SQL_SET_LOCK_MODE_NOT_WAIT 3
#define SQL_SET_ISOLATION_DIRTY_READ 4
#define SQL_SET_ISOLATION_REPEATABLE_READ 5
#define SQL_SET_ISOLATION_CURSOR_STABILITY 6 
#define SQL_SET_ISOLATION_COMMITTED_READ 7


#define A4GL_add_feature sqlc_A4GL_add_feature
#define A4GL_cursor_current sqlc_A4GL_cursor_current
#define A4GL_warn sqlc_A4GL_warn
#define add_feature sqlc_A4GL_add_feature
#define add_sql_function sqlc_add_sql_function
#define expand_slil sqlc_expand_slil
#define expand_slil sqlc_expand_slil
#define generate_update_column_list_for sqlc_generate_update_column_list_for
#define generate_update_column_list_for sqlc_generate_update_column_list_for
#define local_add_select_list_item_list sqlc_local_add_select_list_item_list
#define local_add_select_list_item_list sqlc_local_add_select_list_item_list
#define set_ignore_indicators sqlc_set_ignore_indicators
#define clr_ignore_indicators sqlc_clr_ignore_indicators
#define local_new_select_list_item_list sqlc_local_new_select_list_item_list
#define addmap sqlc_addmap
#define map_select_stmt sqlc_map_select_stmt
#define map_create_temp sqlc_map_create_temp
#define A4GL_db_used sqlc_A4GL_db_used
#define map_delete_update sqlc_map_delete_update

void add_sql_function(char *s);
void map_select_stmt (char *main_statement_type, struct s_select *select);
void map_create_temp(char *tab, char *src);

void A4GL_add_feature (char *feature);


int A4GL_cursor_current(expr_str *s);
struct s_select_list_item_list *expand_slil(struct s_select_list_item_list *l);
char *get_insert_cmd (struct struct_insert_cmd *insertCmd,int *converted);
char *get_update_cmd(struct struct_update_cmd *updateCmd, int *converted) ;
char * get_delete_cmd (struct struct_delete_cmd *deleteCmd, int *converted) ;

str_list *generate_update_column_list_for(char *tabname,struct s_select_list_item_list *valuelist);
extern int place_holder_cnt;
void A4GL_warn(char *s);

extern char *kw_space;
extern char *kw_comma;
extern char *kw_ob;
extern char *kw_cb;

#define insql c_sql_insql
int c_sql_insql=0;
static char *make_sql_string_and_free(char *,...);
char last_tmp_name[256];
#define ADDMAP(x,y) addmap_runtime(x,y)
#define ADDMAP_MODULE(x,y) addmap_runtime(x,y)

int yylineno;
//int table_cnt=0;
//char* curr_func="";
//char *infilename="";
static int doing_declare=0;
#define YY_NEVER_INTERACTIVE 1

char current_upd_table[256];
char current_del_table[256];
#define DEFINED_INS_TABLE
char current_ins_table[256];

#define a4gl_yyerror sqlparse_yyerror


static void print_sql_commit (int n) ;
static void print_exec_sql (char *s) ;
static void print_exec_select (char *s)    ;
static void conn_db (char *s) ;
static void print_unable_to_parse(void) ;
static int A4GLSQLCV_process(void);
static int sqlparse_yyerror(char *s) ;
int A4GL_4glc_push_gen_expand(int n,char *v);



static void ansi_violation(char *s,int n);
static void addmap_runtime (char *s,char *f);

#include <stdio.h>
#include <string.h>
#include <stdarg.h>
#include <stdlib.h>
#ifdef SIMPLIFIED
#include "y_tab.h"
#else
#include "y.tab.h"
#endif
struct s_select_list_item_list * local_new_select_list_item_list(  struct s_select_list_item *i) ;
struct s_select_list_item_list * local_add_select_list_item_list( struct s_select_list_item_list *p, struct s_select_list_item *i);

#define GEN_STACK_HERE
#include "a4gl_gen_stack.h"

int sql_string_cnt=0;
int this_sql_start=0;
char *Sql=0;
FILE *Sql_file;
int input_from_file=0;
extern char* yytext;

extern FILE *yyin;
extern int sqlparse_yydebug;
int process(void) ;
char *sql_string;
int sql_type;
int was_ok=0;
/*
struct sql_stmt {
        int type;
        char *val;
};

struct sql_stmt *stmts=0;
*/

int db_used=0;
//char *acl_getenv(char *s);


#line 220 "y.tab.c" /* yacc.c:337  */
# ifndef YY_NULLPTR
#  if defined __cplusplus
#   if 201103L <= __cplusplus
#    define YY_NULLPTR nullptr
#   else
#    define YY_NULLPTR 0
#   endif
#  else
#   define YY_NULLPTR ((void*)0)
#  endif
# endif

/* Enabling verbose error messages.  */
#ifdef YYERROR_VERBOSE
# undef YYERROR_VERBOSE
# define YYERROR_VERBOSE 1
#else
# define YYERROR_VERBOSE 0
#endif

/* In a future release of Bison, this section will be replaced
   by #include "y.tab.h".  */
#ifndef YY_SQLPARSE_YY_Y_TAB_H_INCLUDED
# define YY_SQLPARSE_YY_Y_TAB_H_INCLUDED
/* Debug traces.  */
#ifndef YYDEBUG
# define YYDEBUG 1
#endif
#if YYDEBUG
extern int sqlparse_yydebug;
#endif

/* Token type.  */
#ifndef YYTOKENTYPE
# define YYTOKENTYPE
  enum yytokentype
  {
    INT_VALUE = 2299,
    NAMED = 2300,
    NAMED_GEN = 2301,
    CHAR_VALUE = 2302,
    NOT_USED_1 = 2303,
    NOT_USED_2 = 2304,
    NOT_USED_3 = 2305,
    NOT_USED_4 = 2306,
    NOT_USED_5 = 2307,
    NOT_USED_6 = 2308,
    NOT_USED_7 = 2309,
    NOT_USED_8 = 2310,
    NUMBER_VALUE = 2311,
    SEMICOLON = 2312,
    QUESTION_MARK = 2313,
    CLINE = 2314,
    CH = 2315,
    MARK_VAR = 2316,
    END_MARK_VAR = 2317,
    END_DIALOG = 1000,
    KW_TYPE_AS = 1001,
    ACCEPT_DIALOG = 1002,
    EXIT_DIALOG = 1003,
    CONTINUE_DIALOG = 1004,
    AFTER_DIALOG = 1005,
    BEFORE_DIALOG = 1006,
    BEFORE_PROMPT = 1007,
    COUNT_OB = 1009,
    SUM_OB = 1010,
    XMAX_OB = 1011,
    XMIN_OB = 1012,
    AVG_OB = 1013,
    PERCENT_OB = 1014,
    WITH_LISTING_IN = 1015,
    BACKQUOTE = 1016,
    SET_UNDERLINE_ON = 1017,
    SET_UNDERLINE_OFF = 1018,
    SET_POSTGRESQL_SEARCH_PATH = 1019,
    SET_CONSTRAINTS_ALL_DEFERRED = 1020,
    KW_LIMIT = 1021,
    DOCUMENT = 1022,
    ON_EXCEPTION = 1024,
    SET_DEBUG_FILE_TO = 1025,
    CREATE_DBA_PROCEDURE = 1030,
    CREATE_FUNCTION = 1031,
    CREATE_DBA_FUNCTION = 1032,
    USE_SESSION = 1034,
    KW_RUN_CLIENT = 1035,
    LEFT_JOIN = 1037,
    IGNORE_ERRORS = 1040,
    SQLERRMESSAGE = 1041,
    DISPLAY_NULL_TO = 1042,
    UNBUFFERED = 1043,
    KW_PICTURE = 1044,
    ON_CHANGE = 1045,
    INNER_JOIN = 1046,
    UI_INTERFACE_DOT_FRONTCALL = 1049,
    UICOMBOBOX = 1053,
    UIBROWSER = 1054,
    UIPROGRESS = 1055,
    UIGANTT = 1056,
    UIFORM = 1059,
    USING_BTREE = 1075,
    USING_RTREE = 1076,
    RESUME_PAGE = 1087,
    FOR_EVERY_PAGE = 1088,
    SET_BUFFERED_LOG = 1097,
    SET_LOG = 1100,
    MDY = 1102,
    WEEKDAY = 1103,
    MODE_ANSI = 1106,
    START_DATABASE = 1107,
    WITH_LOG_IN = 1108,
    SET_CONSTRAINTS_ALL_IMMEDIATE = 1109,
    AS_JSON = 1117,
    KW_ASSIGN_JSON = 1118,
    DATETIME_VALUE = 1124,
    INTERVAL_VALUE = 1125,
    RECOVER_TABLE = 1126,
    ROLLFORWARD_DATABASE = 1127,
    CONCAT_PIPES = 1141,
    DROP_TRIGGER = 1143,
    DROP_AUDIT_FOR = 1144,
    CREATE_AUDIT_FOR = 1145,
    EXECUTE_PROCEDURE = 1149,
    APPEND_ROW_EQUAL_FALSE = 1154,
    APPEND_ROW_EQUAL_TRUE = 1155,
    AUTO_APPEND_EQUAL_FALSE = 1156,
    AUTO_APPEND_EQUAL_TRUE = 1157,
    CURRENT_FIELD_DISPLAY_EQUAL = 1158,
    CURRENT_FIELD_DISPLAY = 1159,
    CURRENT_ROW_DISPLAY = 1160,
    ALTER_TABLE = 1163,
    ALTER_INDEX = 1164,
    NEXT_SIZE = 1165,
    KW_WHENEVER_SIGNAL = 1202,
    KW_SIGNAL_TOKEN = 1203,
    XSET_MULTIPLY_EQUAL_OPEN_BRACKET = 1204,
    XSET_ident_DOT_MULTIPLY_EQUAL_OPEN_BRACKET = 1205,
    XSET_ident_DOT_MULTIPLY_EQUAL = 1206,
    XSET_MULTIPLY_EQUAL = 1207,
    XSET_OPEN_BRACKET = 1208,
    CREATE_DATABASE = 1211,
    DROP_DATABASE = 1212,
    ADD_CONSTRAINT = 1214,
    DROP_CONSTRAINT = 1215,
    DROP_SYNONYM = 1216,
    CONSTRAINT = 1217,
    NOT_FIELD_TOUCHED_CURRENT = 1220,
    FIELD_TOUCHED_CURRENT = 1221,
    OBJECT_FUNCTION = 1223,
    DOUBLE_PRECISION = 1229,
    COUNT_MULTIPLY = 1230,
    KW_ASCII_OPEN_BRACKET = 1239,
    MODIFY_NEXT_SIZE = 1251,
    LOCK_MODE_PAGE = 1252,
    LOCK_MODE_ROW = 1253,
    TO_UI = 1258,
    UNITS_YEAR = 1261,
    UNITS_MONTH = 1262,
    UNITS_DAY = 1263,
    UNITS_HOUR = 1264,
    UNITS_MINUTE = 1265,
    UNITS_SECOND = 1266,
    TO_CLUSTER = 1271,
    TO_NOT_CLUSTER = 1272,
    CREATE_UC_IDX = 1274,
    CREATE_U_IDX = 1275,
    CREATE_C_IDX = 1276,
    CREATE_IDX = 1277,
    DOUBLE_COLON = 1287,
    SQLSICS = 1293,
    CREATE_SCHEMA = 1294,
    SQLSIRR = 1295,
    UPDATESTATS_T = 1296,
    SQLSICR = 1297,
    SQLSIDR = 1308,
    CREATE_TEMP_TABLE = 1309,
    WITH_CHECK_OPTION = 1317,
    WITH_GRANT_OPTION = 1318,
    SQLSLMNW = 1319,
    WHERE_CURRENT_OF = 1325,
    NOT_NULL_UNIQUE = 1333,
    SQLSLMW = 1340,
    ALL_PRIVILEGES = 1342,
    CREATE_SYNONYM = 1346,
    DROP_TABLE = 1347,
    INEXCLUSIVE = 1349,
    REPORT_TO_FILE = 1350,
    REPORT_TO_UI = 1351,
    UPDATESTATS = 1356,
    CREATE_TABLE = 1382,
    DEFAULT_NULL = 1383,
    DEFAULT_TODAY = 1384,
    DEFAULT_USER = 1385,
    EXIT_TODO = 1392,
    CONTINUE_TODO = 1393,
    UNLOCK_TABLE = 1400,
    ROLLBACK_W = 1408,
    SQLSEON = 1410,
    SQLSEOFF = 1411,
    CREATE_VIEW = 1415,
    DELETE_FROM = 1416,
    EXTENT_SIZE = 1423,
    FOREIGN_KEY = 1424,
    INSERT_INTO = 1427,
    IS_NOT_NULL = 1429,
    NOT_MATCHES = 1432,
    PRIMARY_KEY = 1438,
    WITH_NO_LOG = 1445,
    INSHARE = 1448,
    BEGIN_WORK = 1454,
    DROP_INDEX = 1459,
    FOR_UPDATE_OF = 1465,
    FOR_UPDATE = 1466,
    LOCK_TABLE = 1471,
    NOT_EXISTS = 1473,
    REFERENCES = 1475,
    RENCOL = 1476,
    SMALLFLOAT = 1478,
    COMMIT_W = 1489,
    RENTAB = 1496,
    KW_CHAR = 1499,
    NCHAR = 1500,
    NVARCHAR = 1501,
    LVARCHAR = 1502,
    DELIMITER = 1504,
    DROP_VIEW = 1506,
    EXCLUSIVE = 1509,
    GREATER_THAN_EQ = 1513,
    INTO_TEMP = 1515,
    DATABASE = 1539,
    DATETIME = 1540,
    DISTINCT = 1542,
    FRACTION = 1549,
    GROUP_BY = 1551,
    INTERVAL = 1552,
    NOT_LIKE = 1554,
    NOT_ILIKE = 1555,
    NOT_NULL = 1556,
    RESOURCE = 1562,
    SMALLINT = 1563,
    IS_NULL = 1569,
    LESS_THAN_EQ = 1570,
    BETWEEN = 1572,
    CLOSE_BRACKET = 1575,
    CONNECT = 1578,
    KW_CURRENT = 1579,
    KW_DECIMAL = 1581,
    KW_DEFAULT = 1583,
    FGL_SYNCFIELDS = 1591,
    INTEGER = 1592,
    INTEGER8 = 1593,
    SERIAL8 = 1594,
    MATCHES = 1597,
    VARCHAR = 1610,
    CLOSE_SQUARE = 1613,
    GREATER_THAN = 1614,
    KW_FALSE = 1615,
    NOT_IN = 1616,
    OPEN_BRACKET_SELECT = 1618,
    OPEN_BRACKET = 1619,
    KW_DELETE = 1627,
    KW_ESCAPE = 1630,
    EXISTS = 1631,
    EXTEND = 1632,
    HAVING = 1636,
    KW_INSERT = 1638,
    MINUTE = 1642,
    MODIFY = 1643,
    EQUAL = 1645,
    NOT_EQUAL = 1646,
    OPEN_SQUARE = 1648,
    PUBLIC = 1652,
    KW_RETURN_KEY = 1655,
    REVOKE = 1657,
    SECOND = 1661,
    KW_SELECT = 1665,
    SERIAL = 1666,
    UNIQUE = 1669,
    KW_UPDATE = 1671,
    VALUES = 1672,
    KW_NULL = 1675,
    KW_TRUE = 1676,
    ALTER = 1678,
    CHECK = 1684,
    KW_FIRST = 1692,
    KW_FLOAT = 1693,
    GRANT = 1696,
    INDEX = 1699,
    LESS_THAN = 1702,
    MONEY = 1704,
    MONTH = 1705,
    KW_MULTIPLY = 1707,
    ORDER = 1708,
    OUTER = 1709,
    UNION = 1718,
    WHERE = 1721,
    KW_BYTE = 1728,
    CASE = 1730,
    KW_DATE = 1732,
    DESC = 1733,
    KW_DIVIDE = 1734,
    KW_SHTAB = 1737,
    DROP = 1738,
    ELSE = 1739,
    FROM = 1743,
    HOUR = 1749,
    INTO = 1750,
    LIKE = 1753,
    REAL = 1762,
    SOME = 1767,
    KW_TEXT = 1771,
    KW_THEN = 1772,
    USER = 1773,
    WHEN = 1775,
    YEAR = 1778,
    KW_DOW = 1779,
    XSET = 1781,
    ADD = 1782,
    ALL = 1783,
    KW_AND = 1784,
    ANY = 1785,
    ASC = 1786,
    AVG = 1787,
    COLON = 1788,
    ESCAPEDSQLCOLON = 1789,
    ESCAPEDSQLDOLLAR = 1790,
    KW_COMMA = 1791,
    DAY = 1792,
    DBA = 1793,
    KW_FOR = 1797,
    XMAX = 1802,
    XMIN = 1803,
    KW_MINUS = 1804,
    KW_MOD = 1805,
    KW_NOT = 1806,
    KW_SUM = 1813,
    ATSIGN = 1816,
    KW_PLUS = 1817,
    KW_AS = 1823,
    KW_BY = 1825,
    KW_DOT = 1826,
    KW_IN = 1829,
    KW_ON = 1831,
    KW_OR = 1832,
    KW_TO = 1833,
    BEFORE = 1871,
    END = 1875,
    TILDE = 1882,
    ILIKE = 1883,
    FILLFACTOR = 1886,
    TIME = 1891,
    KW_TODAY = 1898,
    KW_ROWID = 1899,
    TIMESTAMP = 2247,
    KWPIPE = 2277,
    COUNT = 2290,
    DIALOG = 2291,
    SUBDIALOG = 2292,
    PDF_XY = 2293,
    SET_VALUE = 2294,
    KW_EMBEDDED = 2295,
    KW_BOOLEAN = 2296,
    WITHOUT_SCROLL = 2297
  };
#endif
/* Tokens.  */
#define INT_VALUE 2299
#define NAMED 2300
#define NAMED_GEN 2301
#define CHAR_VALUE 2302
#define NOT_USED_1 2303
#define NOT_USED_2 2304
#define NOT_USED_3 2305
#define NOT_USED_4 2306
#define NOT_USED_5 2307
#define NOT_USED_6 2308
#define NOT_USED_7 2309
#define NOT_USED_8 2310
#define NUMBER_VALUE 2311
#define SEMICOLON 2312
#define QUESTION_MARK 2313
#define CLINE 2314
#define CH 2315
#define MARK_VAR 2316
#define END_MARK_VAR 2317
#define END_DIALOG 1000
#define KW_TYPE_AS 1001
#define ACCEPT_DIALOG 1002
#define EXIT_DIALOG 1003
#define CONTINUE_DIALOG 1004
#define AFTER_DIALOG 1005
#define BEFORE_DIALOG 1006
#define BEFORE_PROMPT 1007
#define COUNT_OB 1009
#define SUM_OB 1010
#define XMAX_OB 1011
#define XMIN_OB 1012
#define AVG_OB 1013
#define PERCENT_OB 1014
#define WITH_LISTING_IN 1015
#define BACKQUOTE 1016
#define SET_UNDERLINE_ON 1017
#define SET_UNDERLINE_OFF 1018
#define SET_POSTGRESQL_SEARCH_PATH 1019
#define SET_CONSTRAINTS_ALL_DEFERRED 1020
#define KW_LIMIT 1021
#define DOCUMENT 1022
#define ON_EXCEPTION 1024
#define SET_DEBUG_FILE_TO 1025
#define CREATE_DBA_PROCEDURE 1030
#define CREATE_FUNCTION 1031
#define CREATE_DBA_FUNCTION 1032
#define USE_SESSION 1034
#define KW_RUN_CLIENT 1035
#define LEFT_JOIN 1037
#define IGNORE_ERRORS 1040
#define SQLERRMESSAGE 1041
#define DISPLAY_NULL_TO 1042
#define UNBUFFERED 1043
#define KW_PICTURE 1044
#define ON_CHANGE 1045
#define INNER_JOIN 1046
#define UI_INTERFACE_DOT_FRONTCALL 1049
#define UICOMBOBOX 1053
#define UIBROWSER 1054
#define UIPROGRESS 1055
#define UIGANTT 1056
#define UIFORM 1059
#define USING_BTREE 1075
#define USING_RTREE 1076
#define RESUME_PAGE 1087
#define FOR_EVERY_PAGE 1088
#define SET_BUFFERED_LOG 1097
#define SET_LOG 1100
#define MDY 1102
#define WEEKDAY 1103
#define MODE_ANSI 1106
#define START_DATABASE 1107
#define WITH_LOG_IN 1108
#define SET_CONSTRAINTS_ALL_IMMEDIATE 1109
#define AS_JSON 1117
#define KW_ASSIGN_JSON 1118
#define DATETIME_VALUE 1124
#define INTERVAL_VALUE 1125
#define RECOVER_TABLE 1126
#define ROLLFORWARD_DATABASE 1127
#define CONCAT_PIPES 1141
#define DROP_TRIGGER 1143
#define DROP_AUDIT_FOR 1144
#define CREATE_AUDIT_FOR 1145
#define EXECUTE_PROCEDURE 1149
#define APPEND_ROW_EQUAL_FALSE 1154
#define APPEND_ROW_EQUAL_TRUE 1155
#define AUTO_APPEND_EQUAL_FALSE 1156
#define AUTO_APPEND_EQUAL_TRUE 1157
#define CURRENT_FIELD_DISPLAY_EQUAL 1158
#define CURRENT_FIELD_DISPLAY 1159
#define CURRENT_ROW_DISPLAY 1160
#define ALTER_TABLE 1163
#define ALTER_INDEX 1164
#define NEXT_SIZE 1165
#define KW_WHENEVER_SIGNAL 1202
#define KW_SIGNAL_TOKEN 1203
#define XSET_MULTIPLY_EQUAL_OPEN_BRACKET 1204
#define XSET_ident_DOT_MULTIPLY_EQUAL_OPEN_BRACKET 1205
#define XSET_ident_DOT_MULTIPLY_EQUAL 1206
#define XSET_MULTIPLY_EQUAL 1207
#define XSET_OPEN_BRACKET 1208
#define CREATE_DATABASE 1211
#define DROP_DATABASE 1212
#define ADD_CONSTRAINT 1214
#define DROP_CONSTRAINT 1215
#define DROP_SYNONYM 1216
#define CONSTRAINT 1217
#define NOT_FIELD_TOUCHED_CURRENT 1220
#define FIELD_TOUCHED_CURRENT 1221
#define OBJECT_FUNCTION 1223
#define DOUBLE_PRECISION 1229
#define COUNT_MULTIPLY 1230
#define KW_ASCII_OPEN_BRACKET 1239
#define MODIFY_NEXT_SIZE 1251
#define LOCK_MODE_PAGE 1252
#define LOCK_MODE_ROW 1253
#define TO_UI 1258
#define UNITS_YEAR 1261
#define UNITS_MONTH 1262
#define UNITS_DAY 1263
#define UNITS_HOUR 1264
#define UNITS_MINUTE 1265
#define UNITS_SECOND 1266
#define TO_CLUSTER 1271
#define TO_NOT_CLUSTER 1272
#define CREATE_UC_IDX 1274
#define CREATE_U_IDX 1275
#define CREATE_C_IDX 1276
#define CREATE_IDX 1277
#define DOUBLE_COLON 1287
#define SQLSICS 1293
#define CREATE_SCHEMA 1294
#define SQLSIRR 1295
#define UPDATESTATS_T 1296
#define SQLSICR 1297
#define SQLSIDR 1308
#define CREATE_TEMP_TABLE 1309
#define WITH_CHECK_OPTION 1317
#define WITH_GRANT_OPTION 1318
#define SQLSLMNW 1319
#define WHERE_CURRENT_OF 1325
#define NOT_NULL_UNIQUE 1333
#define SQLSLMW 1340
#define ALL_PRIVILEGES 1342
#define CREATE_SYNONYM 1346
#define DROP_TABLE 1347
#define INEXCLUSIVE 1349
#define REPORT_TO_FILE 1350
#define REPORT_TO_UI 1351
#define UPDATESTATS 1356
#define CREATE_TABLE 1382
#define DEFAULT_NULL 1383
#define DEFAULT_TODAY 1384
#define DEFAULT_USER 1385
#define EXIT_TODO 1392
#define CONTINUE_TODO 1393
#define UNLOCK_TABLE 1400
#define ROLLBACK_W 1408
#define SQLSEON 1410
#define SQLSEOFF 1411
#define CREATE_VIEW 1415
#define DELETE_FROM 1416
#define EXTENT_SIZE 1423
#define FOREIGN_KEY 1424
#define INSERT_INTO 1427
#define IS_NOT_NULL 1429
#define NOT_MATCHES 1432
#define PRIMARY_KEY 1438
#define WITH_NO_LOG 1445
#define INSHARE 1448
#define BEGIN_WORK 1454
#define DROP_INDEX 1459
#define FOR_UPDATE_OF 1465
#define FOR_UPDATE 1466
#define LOCK_TABLE 1471
#define NOT_EXISTS 1473
#define REFERENCES 1475
#define RENCOL 1476
#define SMALLFLOAT 1478
#define COMMIT_W 1489
#define RENTAB 1496
#define KW_CHAR 1499
#define NCHAR 1500
#define NVARCHAR 1501
#define LVARCHAR 1502
#define DELIMITER 1504
#define DROP_VIEW 1506
#define EXCLUSIVE 1509
#define GREATER_THAN_EQ 1513
#define INTO_TEMP 1515
#define DATABASE 1539
#define DATETIME 1540
#define DISTINCT 1542
#define FRACTION 1549
#define GROUP_BY 1551
#define INTERVAL 1552
#define NOT_LIKE 1554
#define NOT_ILIKE 1555
#define NOT_NULL 1556
#define RESOURCE 1562
#define SMALLINT 1563
#define IS_NULL 1569
#define LESS_THAN_EQ 1570
#define BETWEEN 1572
#define CLOSE_BRACKET 1575
#define CONNECT 1578
#define KW_CURRENT 1579
#define KW_DECIMAL 1581
#define KW_DEFAULT 1583
#define FGL_SYNCFIELDS 1591
#define INTEGER 1592
#define INTEGER8 1593
#define SERIAL8 1594
#define MATCHES 1597
#define VARCHAR 1610
#define CLOSE_SQUARE 1613
#define GREATER_THAN 1614
#define KW_FALSE 1615
#define NOT_IN 1616
#define OPEN_BRACKET_SELECT 1618
#define OPEN_BRACKET 1619
#define KW_DELETE 1627
#define KW_ESCAPE 1630
#define EXISTS 1631
#define EXTEND 1632
#define HAVING 1636
#define KW_INSERT 1638
#define MINUTE 1642
#define MODIFY 1643
#define EQUAL 1645
#define NOT_EQUAL 1646
#define OPEN_SQUARE 1648
#define PUBLIC 1652
#define KW_RETURN_KEY 1655
#define REVOKE 1657
#define SECOND 1661
#define KW_SELECT 1665
#define SERIAL 1666
#define UNIQUE 1669
#define KW_UPDATE 1671
#define VALUES 1672
#define KW_NULL 1675
#define KW_TRUE 1676
#define ALTER 1678
#define CHECK 1684
#define KW_FIRST 1692
#define KW_FLOAT 1693
#define GRANT 1696
#define INDEX 1699
#define LESS_THAN 1702
#define MONEY 1704
#define MONTH 1705
#define KW_MULTIPLY 1707
#define ORDER 1708
#define OUTER 1709
#define UNION 1718
#define WHERE 1721
#define KW_BYTE 1728
#define CASE 1730
#define KW_DATE 1732
#define DESC 1733
#define KW_DIVIDE 1734
#define KW_SHTAB 1737
#define DROP 1738
#define ELSE 1739
#define FROM 1743
#define HOUR 1749
#define INTO 1750
#define LIKE 1753
#define REAL 1762
#define SOME 1767
#define KW_TEXT 1771
#define KW_THEN 1772
#define USER 1773
#define WHEN 1775
#define YEAR 1778
#define KW_DOW 1779
#define XSET 1781
#define ADD 1782
#define ALL 1783
#define KW_AND 1784
#define ANY 1785
#define ASC 1786
#define AVG 1787
#define COLON 1788
#define ESCAPEDSQLCOLON 1789
#define ESCAPEDSQLDOLLAR 1790
#define KW_COMMA 1791
#define DAY 1792
#define DBA 1793
#define KW_FOR 1797
#define XMAX 1802
#define XMIN 1803
#define KW_MINUS 1804
#define KW_MOD 1805
#define KW_NOT 1806
#define KW_SUM 1813
#define ATSIGN 1816
#define KW_PLUS 1817
#define KW_AS 1823
#define KW_BY 1825
#define KW_DOT 1826
#define KW_IN 1829
#define KW_ON 1831
#define KW_OR 1832
#define KW_TO 1833
#define BEFORE 1871
#define END 1875
#define TILDE 1882
#define ILIKE 1883
#define FILLFACTOR 1886
#define TIME 1891
#define KW_TODAY 1898
#define KW_ROWID 1899
#define TIMESTAMP 2247
#define KWPIPE 2277
#define COUNT 2290
#define DIALOG 2291
#define SUBDIALOG 2292
#define PDF_XY 2293
#define SET_VALUE 2294
#define KW_EMBEDDED 2295
#define KW_BOOLEAN 2296
#define WITHOUT_SCROLL 2297

/* Value type.  */
#if ! defined YYSTYPE && ! defined YYSTYPE_IS_DECLARED

union YYSTYPE
{
#line 145 "sql.yacc" /* yacc.c:352  */

        char    str[8192];
   char *sql_string;
	struct  ilist int_list;
	struct s_table *u_table;
	struct s_select_finish *s_select_finish;
        struct s_select_list_item_list *s_select_list_item_list;
        struct s_select_list_item *s_select_list_item;
        struct s_select *s_select;
        int     integer_val;
        float   float_val;
	enum e_boolean e_boolean;
	 struct expr_str_list *ptr_list;
	        struct struct_update_cmd *update_cmd;
        struct struct_insert_cmd *insert_cmd;
        struct struct_delete_cmd *delete_cmd;
        struct s_update_pair *upd_pair;
        struct expr_str *ptr;
        struct str_list *str_list;



#line 940 "y.tab.c" /* yacc.c:352  */
};

typedef union YYSTYPE YYSTYPE;
# define YYSTYPE_IS_TRIVIAL 1
# define YYSTYPE_IS_DECLARED 1
#endif


extern YYSTYPE sqlparse_yylval;

int sqlparse_yyparse (void);

#endif /* !YY_SQLPARSE_YY_Y_TAB_H_INCLUDED  */



#ifdef short
# undef short
#endif

#ifdef YYTYPE_UINT8
typedef YYTYPE_UINT8 yytype_uint8;
#else
typedef unsigned char yytype_uint8;
#endif

#ifdef YYTYPE_INT8
typedef YYTYPE_INT8 yytype_int8;
#else
typedef signed char yytype_int8;
#endif

#ifdef YYTYPE_UINT16
typedef YYTYPE_UINT16 yytype_uint16;
#else
typedef unsigned short yytype_uint16;
#endif

#ifdef YYTYPE_INT16
typedef YYTYPE_INT16 yytype_int16;
#else
typedef short yytype_int16;
#endif

#ifndef YYSIZE_T
# ifdef __SIZE_TYPE__
#  define YYSIZE_T __SIZE_TYPE__
# elif defined size_t
#  define YYSIZE_T size_t
# elif ! defined YYSIZE_T
#  include <stddef.h> /* INFRINGES ON USER NAME SPACE */
#  define YYSIZE_T size_t
# else
#  define YYSIZE_T unsigned
# endif
#endif

#define YYSIZE_MAXIMUM ((YYSIZE_T) -1)

#ifndef YY_
# if defined YYENABLE_NLS && YYENABLE_NLS
#  if ENABLE_NLS
#   include <libintl.h> /* INFRINGES ON USER NAME SPACE */
#   define YY_(Msgid) dgettext ("bison-runtime", Msgid)
#  endif
# endif
# ifndef YY_
#  define YY_(Msgid) Msgid
# endif
#endif

#ifndef YY_ATTRIBUTE
# if (defined __GNUC__                                               \
      && (2 < __GNUC__ || (__GNUC__ == 2 && 96 <= __GNUC_MINOR__)))  \
     || defined __SUNPRO_C && 0x5110 <= __SUNPRO_C
#  define YY_ATTRIBUTE(Spec) __attribute__(Spec)
# else
#  define YY_ATTRIBUTE(Spec) /* empty */
# endif
#endif

#ifndef YY_ATTRIBUTE_PURE
# define YY_ATTRIBUTE_PURE   YY_ATTRIBUTE ((__pure__))
#endif

#ifndef YY_ATTRIBUTE_UNUSED
# define YY_ATTRIBUTE_UNUSED YY_ATTRIBUTE ((__unused__))
#endif

/* Suppress unused-variable warnings by "using" E.  */
#if ! defined lint || defined __GNUC__
# define YYUSE(E) ((void) (E))
#else
# define YYUSE(E) /* empty */
#endif

#if defined __GNUC__ && ! defined __ICC && 407 <= __GNUC__ * 100 + __GNUC_MINOR__
/* Suppress an incorrect diagnostic about yylval being uninitialized.  */
# define YY_IGNORE_MAYBE_UNINITIALIZED_BEGIN \
    _Pragma ("GCC diagnostic push") \
    _Pragma ("GCC diagnostic ignored \"-Wuninitialized\"")\
    _Pragma ("GCC diagnostic ignored \"-Wmaybe-uninitialized\"")
# define YY_IGNORE_MAYBE_UNINITIALIZED_END \
    _Pragma ("GCC diagnostic pop")
#else
# define YY_INITIAL_VALUE(Value) Value
#endif
#ifndef YY_IGNORE_MAYBE_UNINITIALIZED_BEGIN
# define YY_IGNORE_MAYBE_UNINITIALIZED_BEGIN
# define YY_IGNORE_MAYBE_UNINITIALIZED_END
#endif
#ifndef YY_INITIAL_VALUE
# define YY_INITIAL_VALUE(Value) /* Nothing. */
#endif


#if ! defined yyoverflow || YYERROR_VERBOSE

/* The parser invokes alloca or malloc; define the necessary symbols.  */

# ifdef YYSTACK_USE_ALLOCA
#  if YYSTACK_USE_ALLOCA
#   ifdef __GNUC__
#    define YYSTACK_ALLOC __builtin_alloca
#   elif defined __BUILTIN_VA_ARG_INCR
#    include <alloca.h> /* INFRINGES ON USER NAME SPACE */
#   elif defined _AIX
#    define YYSTACK_ALLOC __alloca
#   elif defined _MSC_VER
#    include <malloc.h> /* INFRINGES ON USER NAME SPACE */
#    define alloca _alloca
#   else
#    define YYSTACK_ALLOC alloca
#    if ! defined _ALLOCA_H && ! defined EXIT_SUCCESS
#     include <stdlib.h> /* INFRINGES ON USER NAME SPACE */
      /* Use EXIT_SUCCESS as a witness for stdlib.h.  */
#     ifndef EXIT_SUCCESS
#      define EXIT_SUCCESS 0
#     endif
#    endif
#   endif
#  endif
# endif

# ifdef YYSTACK_ALLOC
   /* Pacify GCC's 'empty if-body' warning.  */
#  define YYSTACK_FREE(Ptr) do { /* empty */; } while (0)
#  ifndef YYSTACK_ALLOC_MAXIMUM
    /* The OS might guarantee only one guard page at the bottom of the stack,
       and a page size can be as small as 4096 bytes.  So we cannot safely
       invoke alloca (N) if N exceeds 4096.  Use a slightly smaller number
       to allow for a few compiler-allocated temporary stack slots.  */
#   define YYSTACK_ALLOC_MAXIMUM 4032 /* reasonable circa 2006 */
#  endif
# else
#  define YYSTACK_ALLOC YYMALLOC
#  define YYSTACK_FREE YYFREE
#  ifndef YYSTACK_ALLOC_MAXIMUM
#   define YYSTACK_ALLOC_MAXIMUM YYSIZE_MAXIMUM
#  endif
#  if (defined __cplusplus && ! defined EXIT_SUCCESS \
       && ! ((defined YYMALLOC || defined malloc) \
             && (defined YYFREE || defined free)))
#   include <stdlib.h> /* INFRINGES ON USER NAME SPACE */
#   ifndef EXIT_SUCCESS
#    define EXIT_SUCCESS 0
#   endif
#  endif
#  ifndef YYMALLOC
#   define YYMALLOC malloc
#   if ! defined malloc && ! defined EXIT_SUCCESS
void *malloc (YYSIZE_T); /* INFRINGES ON USER NAME SPACE */
#   endif
#  endif
#  ifndef YYFREE
#   define YYFREE free
#   if ! defined free && ! defined EXIT_SUCCESS
void free (void *); /* INFRINGES ON USER NAME SPACE */
#   endif
#  endif
# endif
#endif /* ! defined yyoverflow || YYERROR_VERBOSE */


#if (! defined yyoverflow \
     && (! defined __cplusplus \
         || (defined YYSTYPE_IS_TRIVIAL && YYSTYPE_IS_TRIVIAL)))

/* A type that is properly aligned for any stack member.  */
union yyalloc
{
  yytype_int16 yyss_alloc;
  YYSTYPE yyvs_alloc;
};

/* The size of the maximum gap between one aligned stack and the next.  */
# define YYSTACK_GAP_MAXIMUM (sizeof (union yyalloc) - 1)

/* The size of an array large to enough to hold all stacks, each with
   N elements.  */
# define YYSTACK_BYTES(N) \
     ((N) * (sizeof (yytype_int16) + sizeof (YYSTYPE)) \
      + YYSTACK_GAP_MAXIMUM)

# define YYCOPY_NEEDED 1

/* Relocate STACK from its old location to the new one.  The
   local variables YYSIZE and YYSTACKSIZE give the old and new number of
   elements in the stack, and YYPTR gives the new location of the
   stack.  Advance YYPTR to a properly aligned location for the next
   stack.  */
# define YYSTACK_RELOCATE(Stack_alloc, Stack)                           \
    do                                                                  \
      {                                                                 \
        YYSIZE_T yynewbytes;                                            \
        YYCOPY (&yyptr->Stack_alloc, Stack, yysize);                    \
        Stack = &yyptr->Stack_alloc;                                    \
        yynewbytes = yystacksize * sizeof (*Stack) + YYSTACK_GAP_MAXIMUM; \
        yyptr += yynewbytes / sizeof (*yyptr);                          \
      }                                                                 \
    while (0)

#endif

#if defined YYCOPY_NEEDED && YYCOPY_NEEDED
/* Copy COUNT objects from SRC to DST.  The source and destination do
   not overlap.  */
# ifndef YYCOPY
#  if defined __GNUC__ && 1 < __GNUC__
#   define YYCOPY(Dst, Src, Count) \
      __builtin_memcpy (Dst, Src, (Count) * sizeof (*(Src)))
#  else
#   define YYCOPY(Dst, Src, Count)              \
      do                                        \
        {                                       \
          YYSIZE_T yyi;                         \
          for (yyi = 0; yyi < (Count); yyi++)   \
            (Dst)[yyi] = (Src)[yyi];            \
        }                                       \
      while (0)
#  endif
# endif
#endif /* !YYCOPY_NEEDED */

/* YYFINAL -- State number of the termination state.  */
#define YYFINAL  155
/* YYLAST -- Last index in YYTABLE.  */
#define YYLAST   2262

/* YYNTOKENS -- Number of terminals.  */
#define YYNTOKENS  328
/* YYNNTS -- Number of nonterminals.  */
#define YYNNTS  229
/* YYNRULES -- Number of rules.  */
#define YYNRULES  636
/* YYNSTATES -- Number of states.  */
#define YYNSTATES  1126

#define YYUNDEFTOK  2
#define YYMAXUTOK   2317

/* YYTRANSLATE(TOKEN-NUM) -- Symbol number corresponding to TOKEN-NUM
   as returned by yylex, with out-of-bounds checking.  */
#define YYTRANSLATE(YYX)                                                \
  ((unsigned) (YYX) <= YYMAXUTOK ? yytranslate[YYX] : YYUNDEFTOK)

/* YYTRANSLATE[TOKEN-NUM] -- Symbol number corresponding to TOKEN-NUM
   as returned by yylex.  */
static const yytype_uint16 yytranslate[] =
{
       0,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     1,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
      22,    23,    24,    25,    26,    27,    28,    29,     2,    30,
      31,    32,    33,    34,    35,    36,    37,    38,    39,    40,
      41,    42,    43,     2,    44,    45,     2,     2,     2,     2,
      46,    47,    48,     2,    49,    50,     2,    51,     2,     2,
      52,    53,    54,    55,    56,    57,    58,     2,     2,    59,
       2,     2,     2,    60,    61,    62,    63,     2,     2,    64,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,    65,    66,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,    67,    68,     2,
       2,     2,     2,     2,     2,     2,     2,    69,     2,     2,
      70,     2,    71,    72,     2,     2,    73,    74,    75,    76,
       2,     2,     2,     2,     2,     2,     2,    77,    78,     2,
       2,     2,     2,     2,    79,    80,    81,    82,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,    83,     2,    84,    85,    86,     2,     2,     2,    87,
       2,     2,     2,     2,    88,    89,    90,    91,    92,    93,
      94,     2,     2,    95,    96,    97,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,    98,    99,   100,   101,   102,   103,   104,     2,
       2,   105,   106,     2,   107,   108,   109,   110,     2,     2,
     111,   112,     2,   113,     2,     2,     2,     2,     2,   114,
     115,     2,     2,     2,     2,     2,     2,     2,     2,   116,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,   117,   118,   119,     2,     2,     2,     2,   120,     2,
       2,   121,   122,   123,   124,   125,   126,     2,     2,     2,
       2,   127,   128,     2,   129,   130,   131,   132,     2,     2,
       2,     2,     2,     2,     2,     2,     2,   133,     2,     2,
       2,     2,     2,   134,   135,   136,   137,   138,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,   139,   140,
       2,     2,     2,     2,     2,     2,     2,   141,   142,   143,
       2,     2,     2,     2,     2,   144,     2,     2,     2,     2,
       2,     2,     2,   145,     2,     2,     2,     2,     2,     2,
     146,     2,   147,     2,     2,     2,   148,   149,     2,   150,
     151,   152,     2,     2,     2,     2,   153,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,   154,   155,   156,   157,     2,     2,     2,     2,
       2,     2,   158,   159,     2,     2,     2,     2,     2,     2,
     160,     2,     2,     2,     2,     2,     2,     2,   161,     2,
     162,   163,     2,     2,     2,   164,   165,     2,     2,     2,
       2,     2,     2,   166,   167,     2,     2,   168,     2,   169,
       2,     2,   170,     2,     2,     2,     2,     2,   171,     2,
       2,     2,     2,     2,     2,   172,     2,     2,   173,     2,
       2,     2,     2,     2,   174,     2,     2,     2,     2,   175,
       2,     2,     2,     2,     2,   176,   177,     2,     2,     2,
       2,   178,     2,   179,     2,   180,   181,     2,   182,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,   183,
       2,     2,     2,     2,     2,     2,   184,     2,     2,   185,
     186,   187,   188,     2,   189,     2,   190,     2,     2,   191,
       2,     2,     2,   192,     2,   193,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,   194,
     195,     2,   196,     2,     2,     2,     2,     2,     2,   197,
       2,   198,   199,     2,   200,   201,   202,     2,     2,     2,
       2,     2,   203,   204,     2,     2,     2,     2,     2,   205,
     206,     2,   207,     2,     2,   208,     2,     2,   209,   210,
       2,   211,     2,   212,     2,     2,     2,     2,     2,     2,
       2,   213,   214,   215,   216,     2,     2,   217,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
     218,     2,     2,   219,   220,   221,   222,     2,   223,   224,
       2,     2,     2,     2,     2,     2,     2,   225,     2,     2,
     226,   227,   228,     2,     2,     2,   229,     2,   230,     2,
       2,     2,   231,   232,     2,   233,   234,     2,   235,     2,
       2,     2,   236,     2,     2,   237,     2,   238,     2,     2,
       2,   239,     2,     2,     2,   240,   241,     2,     2,   242,
       2,   243,   244,     2,     2,   245,   246,     2,   247,     2,
       2,     2,     2,     2,   248,     2,     2,     2,     2,     2,
       2,     2,   249,   250,     2,     2,   251,     2,     2,   252,
       2,     2,   253,     2,   254,   255,     2,   256,   257,   258,
       2,     2,     2,     2,     2,     2,     2,     2,   259,     2,
       2,   260,     2,     2,     2,     2,     2,     2,   261,     2,
     262,     2,   263,   264,   265,     2,     2,   266,   267,   268,
       2,     2,     2,   269,     2,     2,     2,     2,     2,   270,
     271,     2,     2,   272,     2,     2,     2,     2,     2,     2,
       2,     2,   273,     2,     2,     2,     2,   274,     2,     2,
       2,   275,   276,   277,     2,   278,     2,     2,   279,   280,
       2,   281,   282,   283,   284,   285,   286,   287,   288,   289,
     290,   291,   292,   293,     2,     2,     2,   294,     2,     2,
       2,     2,   295,   296,   297,   298,   299,     2,     2,     2,
       2,     2,     2,   300,     2,     2,   301,   302,     2,     2,
       2,     2,     2,   303,     2,   304,   305,     2,     2,   306,
       2,   307,   308,   309,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,   310,     2,     2,     2,   311,     2,     2,     2,     2,
       2,     2,   312,   313,     2,     2,   314,     2,     2,     2,
       2,   315,     2,     2,     2,     2,     2,     2,   316,   317,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,   318,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
       2,     2,     2,     2,     2,     2,     2,   319,     2,     2,
       2,     2,     2,     2,     2,     2,     2,     2,     2,     2,
     320,   321,   322,   323,   324,   325,   326,   327,     2,     3,
       4,     5,     6,     7,     8,     9,    10,    11,    12,    13,
      14,    15,    16,    17,    18,    19,    20,    21
};

#if YYDEBUG
  /* YYRLINE[YYN] -- Source line where rule number YYN was defined.  */
static const yytype_uint16 yyrline[] =
{
       0,   503,   503,   532,   535,   552,   557,   560,   577,   583,
     592,   601,   610,   617,   632,   687,   694,   705,   708,   713,
     720,   737,   754,   775,   784,   787,   795,   798,   806,   807,
     814,   817,   825,   828,   832,   838,   839,   843,   853,   867,
     868,   872,   873,   878,   886,   894,   902,   910,   920,   922,
     922,   925,   926,   930,   937,   944,   951,   960,   964,   971,
     983,   994,  1000,  1004,  1008,  1013,  1017,  1020,  1024,  1027,
    1034,  1035,  1045,  1046,  1050,  1051,  1055,  1064,  1073,  1080,
    1083,  1089,  1092,  1103,  1107,  1112,  1119,  1122,  1131,  1134,
    1138,  1142,  1146,  1150,  1154,  1162,  1166,  1174,  1177,  1184,
    1187,  1194,  1197,  1204,  1205,  1210,  1214,  1217,  1223,  1226,
    1232,  1239,  1240,  1244,  1250,  1254,  1261,  1263,  1268,  1269,
    1273,  1275,  1281,  1282,  1285,  1296,  1302,  1302,  1311,  1311,
    1320,  1345,  1348,  1356,  1359,  1366,  1369,  1377,  1378,  1384,
    1385,  1393,  1415,  1419,  1424,  1425,  1435,  1444,  1448,  1452,
    1457,  1461,  1465,  1468,  1475,  1481,  1486,  1494,  1495,  1496,
    1497,  1498,  1499,  1500,  1508,  1509,  1510,  1511,  1516,  1517,
    1518,  1521,  1522,  1523,  1527,  1528,  1529,  1533,  1534,  1538,
    1545,  1546,  1547,  1554,  1555,  1558,  1559,  1564,  1565,  1570,
    1571,  1576,  1577,  1582,  1589,  1590,  1595,  1596,  1600,  1601,
    1608,  1616,  1623,  1630,  1634,  1635,  1640,  1641,  1647,  1651,
    1656,  1663,  1664,  1670,  1673,  1676,  1683,  1684,  1685,  1686,
    1692,  1715,  1716,  1719,  1721,  1728,  1731,  1737,  1745,  1750,
    1756,  1761,  1767,  1770,  1775,  1783,  1792,  1797,  1801,  1802,
    1808,  1811,  1822,  1831,  1838,  1844,  1845,  1848,  1853,  1864,
    1868,  1875,  1876,  1880,  1884,  1888,  1895,  1900,  1908,  1911,
    1917,  1920,  1925,  1930,  1943,  1946,  1952,  1955,  1961,  1964,
    1970,  1973,  1980,  1984,  1995,  1995,  1996,  1996,  1997,  1997,
    2000,  2005,  2010,  2011,  2016,  2025,  2033,  2036,  2039,  2043,
    2050,  2053,  2057,  2060,  2063,  2066,  2072,  2079,  2082,  2085,
    2088,  2089,  2094,  2097,  2100,  2103,  2110,  2111,  2112,  2116,
    2123,  2124,  2125,  2129,  2143,  2150,  2151,  2152,  2156,  2157,
    2162,  2163,  2172,  2174,  2183,  2186,  2194,  2204,  2212,  2214,
    2215,  2216,  2217,  2218,  2219,  2220,  2221,  2229,  2230,  2231,
    2239,  2240,  2241,  2242,  2243,  2244,  2245,  2246,  2247,  2248,
    2249,  2259,  2260,  2266,  2268,  2269,  2270,  2271,  2275,  2279,
    2283,  2290,  2291,  2296,  2297,  2301,  2309,  2312,  2319,  2322,
    2332,  2335,  2338,  2341,  2348,  2355,  2363,  2372,  2379,  2383,
    2388,  2389,  2390,  2395,  2396,  2405,  2405,  2405,  2405,  2405,
    2405,  2405,  2406,  2406,  2406,  2406,  2406,  2406,  2406,  2406,
    2451,  2452,  2453,  2458,  2459,  2462,  2463,  2467,  2474,  2485,
    2486,  2499,  2500,  2504,  2508,  2509,  2512,  2518,  2522,  2545,
    2555,  2558,  2564,  2573,  2577,  2584,  2585,  2587,  2592,  2598,
    2601,  2607,  2608,  2615,  2628,  2638,  2645,  2662,  2669,  2694,
    2696,  2694,  2718,  2762,  2763,  2777,  2780,  2787,  2797,  2809,
    2815,  2828,  2843,  2845,  2851,  2852,  2853,  2854,  2864,  2871,
    2874,  2880,  2883,  2888,  2897,  2900,  2904,  2911,  2914,  2917,
    2920,  2923,  2926,  2929,  2930,  2931,  2932,  2933,  2934,  2935,
    2936,  2937,  2939,  2943,  2947,  2951,  2955,  2959,  2963,  2967,
    2970,  2973,  2976,  2979,  2982,  2985,  2988,  2991,  2995,  2999,
    3003,  3006,  3015,  3018,  3027,  3033,  3040,  3043,  3067,  3068,
    3069,  3072,  3073,  3076,  3082,  3083,  3084,  3085,  3086,  3087,
    3092,  3096,  3100,  3104,  3111,  3114,  3119,  3120,  3121,  3123,
    3129,  3144,  3148,  3152,  3156,  3160,  3164,  3168,  3176,  3186,
    3191,  3195,  3199,  3203,  3207,  3212,  3216,  3220,  3228,  3231,
    3236,  3237,  3238,  3243,  3244,  3245,  3253,  3256,  3261,  3262,
    3266,  3267,  3272,  3297,  3314,  3315,  3319,  3326,  3332,  3342,
    3344,  3347,  3348,  3349,  3350,  3352,  3355,  3359,  3364,  3368,
    3374,  3375,  3378,  3383,  3384,  3387,  3388,  3389,  3399,  3400,
    3401,  3402,  3403,  3404,  3405,  3406,  3410,  3416,  3418,  3437,
    3445,  3452,  3453,  3454,  3455,  3460,  3461,  3462,  3463,  3464,
    3469,  3470,  3486,  3487,  3488,  3489,  3490,  3491,  3492,  3493,
    3494,  3495,  3497,  3498,  3499,  3500,  3505,  3508,  3517,  3518,
    3519,  3520,  3521,  3522,  3526,  3527,  3541
};
#endif

#if YYDEBUG || YYERROR_VERBOSE || 0
/* YYTNAME[SYMBOL-NUM] -- String name of the symbol SYMBOL-NUM.
   First, the terminals, then, starting at YYNTOKENS, nonterminals.  */
static const char *const yytname[] =
{
  "$end", "error", "$undefined", "INT_VALUE", "NAMED", "NAMED_GEN",
  "CHAR_VALUE", "NOT_USED_1", "NOT_USED_2", "NOT_USED_3", "NOT_USED_4",
  "NOT_USED_5", "NOT_USED_6", "NOT_USED_7", "NOT_USED_8", "NUMBER_VALUE",
  "SEMICOLON", "QUESTION_MARK", "CLINE", "CH", "MARK_VAR", "END_MARK_VAR",
  "END_DIALOG", "KW_TYPE_AS", "ACCEPT_DIALOG", "EXIT_DIALOG",
  "CONTINUE_DIALOG", "AFTER_DIALOG", "BEFORE_DIALOG", "BEFORE_PROMPT",
  "COUNT_OB", "SUM_OB", "XMAX_OB", "XMIN_OB", "AVG_OB", "PERCENT_OB",
  "WITH_LISTING_IN", "BACKQUOTE", "SET_UNDERLINE_ON", "SET_UNDERLINE_OFF",
  "SET_POSTGRESQL_SEARCH_PATH", "SET_CONSTRAINTS_ALL_DEFERRED", "KW_LIMIT",
  "DOCUMENT", "ON_EXCEPTION", "SET_DEBUG_FILE_TO", "CREATE_DBA_PROCEDURE",
  "CREATE_FUNCTION", "CREATE_DBA_FUNCTION", "USE_SESSION", "KW_RUN_CLIENT",
  "LEFT_JOIN", "IGNORE_ERRORS", "SQLERRMESSAGE", "DISPLAY_NULL_TO",
  "UNBUFFERED", "KW_PICTURE", "ON_CHANGE", "INNER_JOIN",
  "UI_INTERFACE_DOT_FRONTCALL", "UICOMBOBOX", "UIBROWSER", "UIPROGRESS",
  "UIGANTT", "UIFORM", "USING_BTREE", "USING_RTREE", "RESUME_PAGE",
  "FOR_EVERY_PAGE", "SET_BUFFERED_LOG", "SET_LOG", "MDY", "WEEKDAY",
  "MODE_ANSI", "START_DATABASE", "WITH_LOG_IN",
  "SET_CONSTRAINTS_ALL_IMMEDIATE", "AS_JSON", "KW_ASSIGN_JSON",
  "DATETIME_VALUE", "INTERVAL_VALUE", "RECOVER_TABLE",
  "ROLLFORWARD_DATABASE", "CONCAT_PIPES", "DROP_TRIGGER", "DROP_AUDIT_FOR",
  "CREATE_AUDIT_FOR", "EXECUTE_PROCEDURE", "APPEND_ROW_EQUAL_FALSE",
  "APPEND_ROW_EQUAL_TRUE", "AUTO_APPEND_EQUAL_FALSE",
  "AUTO_APPEND_EQUAL_TRUE", "CURRENT_FIELD_DISPLAY_EQUAL",
  "CURRENT_FIELD_DISPLAY", "CURRENT_ROW_DISPLAY", "ALTER_TABLE",
  "ALTER_INDEX", "NEXT_SIZE", "KW_WHENEVER_SIGNAL", "KW_SIGNAL_TOKEN",
  "XSET_MULTIPLY_EQUAL_OPEN_BRACKET",
  "XSET_ident_DOT_MULTIPLY_EQUAL_OPEN_BRACKET",
  "XSET_ident_DOT_MULTIPLY_EQUAL", "XSET_MULTIPLY_EQUAL",
  "XSET_OPEN_BRACKET", "CREATE_DATABASE", "DROP_DATABASE",
  "ADD_CONSTRAINT", "DROP_CONSTRAINT", "DROP_SYNONYM", "CONSTRAINT",
  "NOT_FIELD_TOUCHED_CURRENT", "FIELD_TOUCHED_CURRENT", "OBJECT_FUNCTION",
  "DOUBLE_PRECISION", "COUNT_MULTIPLY", "KW_ASCII_OPEN_BRACKET",
  "MODIFY_NEXT_SIZE", "LOCK_MODE_PAGE", "LOCK_MODE_ROW", "TO_UI",
  "UNITS_YEAR", "UNITS_MONTH", "UNITS_DAY", "UNITS_HOUR", "UNITS_MINUTE",
  "UNITS_SECOND", "TO_CLUSTER", "TO_NOT_CLUSTER", "CREATE_UC_IDX",
  "CREATE_U_IDX", "CREATE_C_IDX", "CREATE_IDX", "DOUBLE_COLON", "SQLSICS",
  "CREATE_SCHEMA", "SQLSIRR", "UPDATESTATS_T", "SQLSICR", "SQLSIDR",
  "CREATE_TEMP_TABLE", "WITH_CHECK_OPTION", "WITH_GRANT_OPTION",
  "SQLSLMNW", "WHERE_CURRENT_OF", "NOT_NULL_UNIQUE", "SQLSLMW",
  "ALL_PRIVILEGES", "CREATE_SYNONYM", "DROP_TABLE", "INEXCLUSIVE",
  "REPORT_TO_FILE", "REPORT_TO_UI", "UPDATESTATS", "CREATE_TABLE",
  "DEFAULT_NULL", "DEFAULT_TODAY", "DEFAULT_USER", "EXIT_TODO",
  "CONTINUE_TODO", "UNLOCK_TABLE", "ROLLBACK_W", "SQLSEON", "SQLSEOFF",
  "CREATE_VIEW", "DELETE_FROM", "EXTENT_SIZE", "FOREIGN_KEY",
  "INSERT_INTO", "IS_NOT_NULL", "NOT_MATCHES", "PRIMARY_KEY",
  "WITH_NO_LOG", "INSHARE", "BEGIN_WORK", "DROP_INDEX", "FOR_UPDATE_OF",
  "FOR_UPDATE", "LOCK_TABLE", "NOT_EXISTS", "REFERENCES", "RENCOL",
  "SMALLFLOAT", "COMMIT_W", "RENTAB", "KW_CHAR", "NCHAR", "NVARCHAR",
  "LVARCHAR", "DELIMITER", "DROP_VIEW", "EXCLUSIVE", "GREATER_THAN_EQ",
  "INTO_TEMP", "DATABASE", "DATETIME", "DISTINCT", "FRACTION", "GROUP_BY",
  "INTERVAL", "NOT_LIKE", "NOT_ILIKE", "NOT_NULL", "RESOURCE", "SMALLINT",
  "IS_NULL", "LESS_THAN_EQ", "BETWEEN", "CLOSE_BRACKET", "CONNECT",
  "KW_CURRENT", "KW_DECIMAL", "KW_DEFAULT", "FGL_SYNCFIELDS", "INTEGER",
  "INTEGER8", "SERIAL8", "MATCHES", "VARCHAR", "CLOSE_SQUARE",
  "GREATER_THAN", "KW_FALSE", "NOT_IN", "OPEN_BRACKET_SELECT",
  "OPEN_BRACKET", "KW_DELETE", "KW_ESCAPE", "EXISTS", "EXTEND", "HAVING",
  "KW_INSERT", "MINUTE", "MODIFY", "EQUAL", "NOT_EQUAL", "OPEN_SQUARE",
  "PUBLIC", "KW_RETURN_KEY", "REVOKE", "SECOND", "KW_SELECT", "SERIAL",
  "UNIQUE", "KW_UPDATE", "VALUES", "KW_NULL", "KW_TRUE", "ALTER", "CHECK",
  "KW_FIRST", "KW_FLOAT", "GRANT", "INDEX", "LESS_THAN", "MONEY", "MONTH",
  "KW_MULTIPLY", "ORDER", "OUTER", "UNION", "WHERE", "KW_BYTE", "CASE",
  "KW_DATE", "DESC", "KW_DIVIDE", "KW_SHTAB", "DROP", "ELSE", "FROM",
  "HOUR", "INTO", "LIKE", "REAL", "SOME", "KW_TEXT", "KW_THEN", "USER",
  "WHEN", "YEAR", "KW_DOW", "XSET", "ADD", "ALL", "KW_AND", "ANY", "ASC",
  "AVG", "COLON", "ESCAPEDSQLCOLON", "ESCAPEDSQLDOLLAR", "KW_COMMA", "DAY",
  "DBA", "KW_FOR", "XMAX", "XMIN", "KW_MINUS", "KW_MOD", "KW_NOT",
  "KW_SUM", "ATSIGN", "KW_PLUS", "KW_AS", "KW_BY", "KW_DOT", "KW_IN",
  "KW_ON", "KW_OR", "KW_TO", "BEFORE", "END", "TILDE", "ILIKE",
  "FILLFACTOR", "TIME", "KW_TODAY", "KW_ROWID", "TIMESTAMP", "KWPIPE",
  "COUNT", "DIALOG", "SUBDIALOG", "PDF_XY", "SET_VALUE", "KW_EMBEDDED",
  "KW_BOOLEAN", "WITHOUT_SCROLL", "$accept", "update_statement_c",
  "where_upd_p", "where_del_p", "set_clause_list_uc", "upd_columns_uc",
  "upd_column_name", "upd_column_name_specific", "col_1_up",
  "upd_col_list_sl", "upd_val_list_slil", "upd_val_sli", "drops_statement",
  "drops_c", "create_statement_ss", "create_c_2_ss", "opt_cr_table_extra",
  "cr_table_extra", "cr_table_extra_entry", "space_name",
  "op_cr_index_extra", "cr_index_extra", "cr_index_extra_entry",
  "cr_table_name", "create_c_1", "op_no_log", "op_no_log_i",
  "idx_column_list", "idx_column", "table_element_list_ss",
  "table_element_ss", "alter_statement_ss", "alter_clauses_ss",
  "alter_clause_ss", "alter_add_clause_ss", "add_column_clause_ss",
  "add_column_clauses_ss", "alter_drop_clause", "drop_column_list",
  "drop_column", "alter_modify_clause_ss", "modify_column_clauses_ss",
  "modify_column_clause_ss", "alter_lock_mode", "alter_modify_next",
  "alter_add_constraint_clause", "table_constraint_definition_list_ss",
  "opt_constraint_name", "alter_drop_constraint_clause",
  "constraint_names", "constraint_name", "rollback_statement",
  "insert_statement_c", "$@1", "ins_2_ic", "$@2",
  "op_insert_column_list_sl", "insert_column_list_sl", "ins_column_name",
  "insert_value_list_slil", "insert_value_sli", "delete_statement_c",
  "begin_statement", "commit_statement", "op_db_exclusive",
  "misc_infx_stmt", "misc_infx_stmt_str", "sql_transact_commands",
  "sql_commands", "privilege_definition", "db_priv",
  "op_with_grant_option", "privileges", "action_list", "action",
  "op_grant_column_list", "grant_column_list", "grantee_list", "grantee",
  "view_definition_ss", "op_view_column_list", "view_column_list",
  "op_with_check_option", "check_constraint_definition_ss",
  "referential_constraint_definition", "references_specification",
  "references_columns", "referenced_table_and_columns",
  "references_column_list", "unique_constraint_definition",
  "unique_column_list", "table_constraint_definition_ss", "default_clause",
  "ct_column_definiton_ss", "op_default_clause",
  "op_column_constraint_list_ss", "column_constraint_list_ss",
  "column_constraint_ss", "column_constraint_ss_1", "schema_ss",
  "schema_authorization_clause", "schema_authorization_identifier",
  "schema_element_list_ss", "schema_element_ss", "having_clause_sli",
  "where_clause_sli", "from_clause_ts", "table_reference_list",
  "op_bracket_table_reference_list", "tname", "table_expression_2_select",
  "op_where_clause_2_select", "op_group_by_clause_2_select",
  "search_condition_sli", "boolean_term_sli", "boolean_factor_sli",
  "boolean_primary_sli", "exists_predicate_sli", "op_matches_escape",
  "op_ilike_escape", "op_like_escape", "pattern_sli", "escape_character",
  "op_not", "comparison_predicate_sli", "comp_op", "predicate_sli",
  "op_all", "op_u_all", "data_type", "data_type_i", "char_string_type",
  "exact_numeric_type", "op_scale", "approx_numeric_type", "length",
  "precision", "scale", "authorization_identifier", "op_col_arr",
  "column_name", "column_name_sli", "column_name_sli_specific",
  "column_name_specific", "correlation_name", "literal", "cur_part",
  "s_curr", "e_curr", "misc_sql", "rename_stmt", "rentabname",
  "rencolname", "unlock_stmt", "lock_stmt", "share_or_exclusive",
  "datetime_value_qualified", "datetime_value", "interval_value_qualified",
  "interval_value", "curr_clause", "order_by_clause_slil",
  "sort_specification_list_slil", "sort_specification_sli",
  "sort_spec_sli", "op_asc_desc", "group_by_clause_slil",
  "gr_column_specification_list_slil", "gr_column_specification_sli",
  "search_condition_sli_as_string", "query_specification_ss_converted",
  "sql_time_dtypes", "select_statement_ss_select", "$@3", "$@4",
  "union_select_statement2_ss", "sel_p2_select", "sel_finish_sf",
  "tmp_tabname", "query_specification_select", "subquery_sli", "op_first",
  "op_ad", "select_list_slil", "unexpanded_select_list_slil",
  "value_expression_pls_sli", "value_expression_sli",
  "value_expression_complex_sli", "sql_case_stmt", "sql_case_stmt_element",
  "value_expr_list_slil", "op_extend_from_to", "extend_qual_sli",
  "units_qual_i", "in_predicate_sli", "in_value_list_slil",
  "in_value_specification_sli", "table_name", "table_name_i",
  "table_name_not_for_column_prefix", "table_name_not_for_column_prefix_i",
  "idx_name", "identifier", "fetch_cursor_name_p", "real_number",
  "var_ident_qchar", "opt_into_sel", "var_ident", "sql_statement",
  "sql_bound_commands", "individual_sql_statement",
  "select_statement_ss_str_cfu", "var_ident_vl",
  "select_statement_ss_str_converted", "curs_forupdate", "cur_update_list",
  "colident", "set_cmd", "var_ident_ibind_sli", "set_database_cmd",
  "replace_with_variable", "arr_expr", "arr_next_math", "arr_int_sign",
  "column_name_x", "value_expression_initial_sli",
  "value_expression_initial_sli_nocast", "op_fgl_expr", "atline", YY_NULLPTR
};
#endif

# ifdef YYPRINT
/* YYTOKNUM[NUM] -- (External) token number corresponding to the
   (internal) symbol number NUM (which must be that of a token).  */
static const yytype_uint16 yytoknum[] =
{
       0,   256,  2298,  2299,  2300,  2301,  2302,  2303,  2304,  2305,
    2306,  2307,  2308,  2309,  2310,  2311,  2312,  2313,  2314,  2315,
    2316,  2317,  1000,  1001,  1002,  1003,  1004,  1005,  1006,  1007,
    1009,  1010,  1011,  1012,  1013,  1014,  1015,  1016,  1017,  1018,
    1019,  1020,  1021,  1022,  1024,  1025,  1030,  1031,  1032,  1034,
    1035,  1037,  1040,  1041,  1042,  1043,  1044,  1045,  1046,  1049,
    1053,  1054,  1055,  1056,  1059,  1075,  1076,  1087,  1088,  1097,
    1100,  1102,  1103,  1106,  1107,  1108,  1109,  1117,  1118,  1124,
    1125,  1126,  1127,  1141,  1143,  1144,  1145,  1149,  1154,  1155,
    1156,  1157,  1158,  1159,  1160,  1163,  1164,  1165,  1202,  1203,
    1204,  1205,  1206,  1207,  1208,  1211,  1212,  1214,  1215,  1216,
    1217,  1220,  1221,  1223,  1229,  1230,  1239,  1251,  1252,  1253,
    1258,  1261,  1262,  1263,  1264,  1265,  1266,  1271,  1272,  1274,
    1275,  1276,  1277,  1287,  1293,  1294,  1295,  1296,  1297,  1308,
    1309,  1317,  1318,  1319,  1325,  1333,  1340,  1342,  1346,  1347,
    1349,  1350,  1351,  1356,  1382,  1383,  1384,  1385,  1392,  1393,
    1400,  1408,  1410,  1411,  1415,  1416,  1423,  1424,  1427,  1429,
    1432,  1438,  1445,  1448,  1454,  1459,  1465,  1466,  1471,  1473,
    1475,  1476,  1478,  1489,  1496,  1499,  1500,  1501,  1502,  1504,
    1506,  1509,  1513,  1515,  1539,  1540,  1542,  1549,  1551,  1552,
    1554,  1555,  1556,  1562,  1563,  1569,  1570,  1572,  1575,  1578,
    1579,  1581,  1583,  1591,  1592,  1593,  1594,  1597,  1610,  1613,
    1614,  1615,  1616,  1618,  1619,  1627,  1630,  1631,  1632,  1636,
    1638,  1642,  1643,  1645,  1646,  1648,  1652,  1655,  1657,  1661,
    1665,  1666,  1669,  1671,  1672,  1675,  1676,  1678,  1684,  1692,
    1693,  1696,  1699,  1702,  1704,  1705,  1707,  1708,  1709,  1718,
    1721,  1728,  1730,  1732,  1733,  1734,  1737,  1738,  1739,  1743,
    1749,  1750,  1753,  1762,  1767,  1771,  1772,  1773,  1775,  1778,
    1779,  1781,  1782,  1783,  1784,  1785,  1786,  1787,  1788,  1789,
    1790,  1791,  1792,  1793,  1797,  1802,  1803,  1804,  1805,  1806,
    1813,  1816,  1817,  1823,  1825,  1826,  1829,  1831,  1832,  1833,
    1871,  1875,  1882,  1883,  1886,  1891,  1898,  1899,  2247,  2277,
    2290,  2291,  2292,  2293,  2294,  2295,  2296,  2297
};
# endif

#define YYPACT_NINF -939

#define yypact_value_is_default(Yystate) \
  (!!((Yystate) == (-939)))

#define YYTABLE_NINF -570

#define yytable_value_is_error(Yytable_value) \
  0

  /* YYPACT[STATE-NUM] -- Index in YYTABLE of the portion describing
     STATE-NUM.  */
static const yytype_int16 yypact[] =
{
    1953,  -939,  -939,  -939,    99,  -939,   445,    99,    99,   445,
     445,    99,   533,    99,    99,   445,   533,   533,   533,   533,
    -939,   586,  -939,    99,  -939,  -939,   445,  -939,   153,   445,
     445,  -939,   445,   445,  -939,  -939,  -939,   445,  -939,  -939,
    -939,   533,   445,   594,  -939,    99,   445,   648,   385,   -79,
     445,   385,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,  -939,  -939,  -939,  -939,  -939,   387,  -939,  -939,
    -939,    92,  -939,  -939,  -939,   122,   -28,  -939,  -939,   357,
    -939,  -939,  -939,   -12,   337,   -18,   561,    -6,  -939,  -939,
    -939,  -939,  -939,   -33,    22,    34,    86,  -939,   -63,  -939,
    -939,  -939,  -939,   137,  -939,  -939,    11,  -939,   198,  -939,
     213,   445,   445,  -939,   100,    -8,   108,  -939,    14,   182,
    -939,  -939,  -939,  -939,   375,  -939,  -939,  -939,  -939,  -939,
     353,   353,  -939,  -939,  -939,  -939,   313,   310,   391,  -939,
     637,   -61,  -939,   348,   369,  -939,  1953,   699,  -939,  -939,
     659,    99,   734,    99,    99,   679,   641,   102,   727,  -939,
    -939,    56,   135,   275,   446,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,  -939,    99,  -939,  -939,   760,    99,   445,   445,
     445,   445,   -63,  -939,   286,   445,   286,    84,   457,   -42,
     523,  -939,  -939,  -939,    99,    99,   771,    99,    99,  -939,
    -939,    84,  -939,  -939,   148,   445,   644,  -939,  -939,  -939,
    -939,  -939,   405,   148,   445,  -939,   450,   458,   476,  -939,
     713,  -939,   488,  -939,   506,  -939,  -939,   576,   582,   590,
     413,   595,   596,  -939,  -939,  -939,   715,    99,   537,  -939,
    -939,  -939,   286,  -939,  -939,  -939,  -939,   716,    99,  -939,
    -939,   286,   521,  -939,   337,  -939,   531,  -939,   556,   622,
    -939,   624,   625,   632,  -939,   -36,  -939,  -939,   -35,   594,
     -31,  -939,  -939,   553,   298,   619,   857,   873,  -939,    99,
     218,  -939,   554,  -939,   562,  -939,   578,  -939,   -19,  -939,
    -939,   587,  -939,  -939,   611,  -939,  1598,  1134,  1134,  1134,
    1134,    74,    74,   -21,   587,   573,    99,    99,   699,  -939,
      99,   809,    84,    84,    84,   -13,   715,    84,   873,    99,
    -939,   -10,    99,     5,  -939,  -939,  -939,   661,   662,   668,
     673,   452,   452,  -939,   676,  -939,  -939,   683,   684,   685,
     688,   689,  -939,  -939,  -939,  -939,   690,   700,   542,  -939,
    -939,  -939,  -939,  -939,    36,  -939,  -939,   116,    99,  -939,
      99,   820,    99,    99,    99,    99,   751,   286,   144,  -939,
    -939,    84,    66,   923,    99,  -939,   -79,   788,  -939,  -939,
    -939,  -939,   711,   631,  -939,  -939,   931,   714,   718,  -939,
    -939,  -939,   717,   452,  -939,   -79,   873,   717,   724,  -939,
     725,  -939,   555,   726,   717,  -939,   730,   736,   717,   717,
     739,   744,   749,   750,  1716,   997,   752,  1716,   948,  -939,
    -939,  -939,   754,   667,   696,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,   452,  -939,   452,  -939,  -939,  1741,  -939,  -939,
      29,  -939,  -939,  -939,  -939,   351,   848,   194,  -939,   677,
    -939,  -939,  -939,    99,    99,   835,  -939,    84,   148,   148,
    1598,   692,  -939,  -939,    27,  -939,   196,  -939,  -939,   206,
     693,   693,    99,  -939,  -939,   212,    58,   694,   753,  -939,
     857,   873,  -939,   148,   682,  -939,  -939,  -939,   687,  -939,
     782,   702,  -939,   220,  -939,   222,  -939,   413,  -939,   224,
     667,   789,  -939,  -939,  -939,  -939,   286,   993,   993,   995,
     996,  -939,  -939,  -939,  -939,  -939,  -939,  -939,   695,  -113,
     999,  1002,  1003,  1004,   999,   999,  1005,  1006,  -939,  -939,
    -939,    81,  -939,   349,  -939,    99,  -939,   286,  -939,  -939,
     706,  -939,   227,  -939,   293,   230,   244,   258,  -939,   144,
    -939,  1010,  -939,  -939,  1012,  1014,  -939,   144,  -939,  -939,
    -939,   781,   -85,   719,   -61,  -939,  -939,  1252,    99,   998,
    1598,  1598,  -939,  -939,   712,   -61,   -78,  1949,  -939,  1598,
    1598,  1598,   873,   403,    -2,  -939,  1598,  -939,  1598,  1598,
    -939,  -939,     3,  1598,     3,     3,   351,  -939,     3,   351,
    -939,     3,   873,   873,   721,   -93,  1716,  -939,  1716,  1716,
    -939,  1716,  -939,   470,  1366,  -939,  -939,  1716,  -939,   502,
    -939,  1716,   552,  1598,    79,    55,  1598,  -939,  -939,  -939,
    -939,  -939,  -939,  1598,  1598,  1598,  1598,  -939,   716,  -939,
      99,    99,   796,  -939,  -939,   720,  -939,  -939,  -939,   587,
     814,  1598,  -939,    99,  -939,  -939,  1134,  -939,  -939,   790,
      74,    77,  -939,    74,  1134,  -939,   667,   -32,    99,    99,
     852,    84,   715,    84,   715,   715,   715,  -939,  -939,  -939,
     827,   828,   259,   261,   453,  1034,   453,  -939,   747,   831,
     271,   832,   833,   747,   834,   836,  -939,  -939,  -939,  -939,
     445,  -939,  -939,  -939,   819,  -939,  -939,   349,  -939,   715,
    -939,  -939,    99,    42,    99,  -939,  -939,    42,    42,    42,
     751,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  1042,    99,
    1598,  -939,  -939,   280,   741,  -939,   282,   285,   453,  1598,
    -939,  -939,   350,   839,   425,   292,  -939,  -161,   333,  -939,
    -939,   294,   302,   311,  -939,  -939,  -939,  1598,   322,  1598,
    1598,  1598,  1598,   696,  -939,   453,  1047,   453,   825,   351,
     830,   838,   825,   121,  -939,  -939,  -939,   830,   121,  -939,
     838,  -939,  -939,  1598,  -939,  -939,    79,  -939,  -939,   471,
    1050,  -939,  -939,   301,  -939,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,  1484,    99,  -939,   785,  -939,  -939,   837,  -939,
    -939,   319,  -939,  -939,  -939,   586,  -939,  -939,  -939,  -939,
    -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  1054,
    -939,  1055,   841,  -939,  -939,  -939,  -939,  -939,  -939,  -939,
     851,  -939,  1057,   854,  -939,  -939,  1063,  -939,  -939,   862,
    -939,  -939,  -939,   849,   873,  -939,  -939,  -939,  -939,  -939,
    1014,  1071,  -939,    42,  -939,  -939,  -939,  -939,  -939,  -939,
     856,   781,   277,  -939,  1598,    99,  -939,  -939,  -939,   277,
     452,   772,  -939,  -939,  -939,  -939,  1598,  -939,  -939,  -939,
    -939,   872,  -939,   874,   876,   877,   878,  -939,   881,  -939,
      81,  -939,    81,  -939,    81,  -939,  -939,    52,  -939,   323,
    -939,  -939,  -939,   330,  -939,   806,   -14,  -939,  -939,  -939,
      79,  -939,  -939,  -939,    79,  -939,    79,    99,  -939,   332,
    -939,  -939,  -939,   445,   358,   840,  1134,    99,  -939,  -939,
     883,   884,  1090,   786,  -939,  -939,  -939,   890,  -939,    84,
     894,  -939,  -939,  -939,  -939,  -939,  -939,  -939,   868,   896,
     797,   453,  -939,  -939,  -939,  -939,  -939,  -939,   798,  -939,
    -939,  -939,  -939,  -939,  -939,  -939,   121,  -939,  1598,  -939,
     444,   431,   483,   870,  -939,  1484,    46,  -939,    47,    88,
     873,   873,  -939,   -55,  -939,  -939,   879,    57,    44,   345,
     781,  -939,  -939,   901,   453,  -939,   352,  -939,    79,  -939,
     453,  -939,   453,  -939,  -939,  -939,  -939,    79,    79,  -939,
     115,   115,    94,    99,  -939,  -939,  -939,    73,  -939,  -939,
    -939,   822,  -939,   810,   307,   667,   667,  -939,  -939,  -939,
    -939,  -939,   871,    99,   812,   921,  -939,  -939,  -939,  -939,
    -939,  -939,   493,  -939,  -939,   454,   505,   445,    46,   811,
     813,   136,  -939,  -939,  -939,    88,    82,  -939,   -79,  -939,
     945,  -939,   110,    99,  -939,    79,  -939,  -939,    79,   157,
     873,   873,   445,  -939,  -939,  -939,   781,   -61,  -939,  -939,
    -939,  -939,   842,  -939,   374,   945,   597,   608,  -939,   667,
     667,   189,  -939,  1598,   110,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,   277,  -939,   840,  -939
};

  /* YYDEFACT[STATE-NUM] -- Default reduction number in state STATE-NUM.
     Performed when YYTABLE does not specify something else to do.  Zero
     means the default is an error.  */
static const yytype_uint16 yydefact[] =
{
       0,   576,   150,   151,     0,   149,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,     0,     0,
     594,     0,   593,     0,   595,   592,     0,   591,   634,     0,
       0,   153,     0,     0,   125,   589,   588,     0,   636,   126,
     142,     0,     0,     0,   143,     0,     0,     0,     0,   452,
       0,     0,   567,   161,    30,   162,    36,    35,   163,   156,
     566,   568,   155,   154,   157,   146,   575,   571,   241,   240,
     158,   159,   160,   402,   401,   400,   579,     0,   574,   564,
     572,   580,   573,   570,   556,     0,   541,    68,   538,   542,
      69,    34,    66,     0,     0,   549,     0,   550,   563,   578,
      62,    63,    67,     0,     0,     0,     0,   362,     0,   236,
     237,   361,   152,     0,   635,   590,     0,    31,     0,   407,
     194,     0,     0,    33,     0,     0,     0,   530,   532,     0,
     405,    32,   560,   561,   144,   174,   169,   168,   181,   180,
     185,   185,   183,   184,   175,   170,     0,     0,   176,   177,
       0,   454,   636,     0,     0,     1,     0,     0,   581,   577,
       0,     0,     0,     0,     0,     0,     0,     0,     0,   111,
     112,     0,     0,     0,    83,    86,    88,    89,    90,    94,
      93,    91,    92,     0,    84,    85,     0,     0,     0,     0,
       0,     0,   235,   238,     0,     0,     0,     0,     0,     6,
     131,   410,   409,   408,     0,     0,     0,     0,     0,   145,
     599,     0,   179,   182,     0,     0,     0,   453,   456,   457,
     455,   439,     0,     0,     0,   565,     0,   585,   582,   583,
     148,   539,     0,   543,   545,   540,    65,     0,     0,     0,
       0,     0,     0,   215,   214,   213,   118,     0,   120,   122,
     124,   113,     0,   110,   106,    82,    81,     0,     0,   101,
     105,     0,    97,    95,     0,   548,     0,   551,   553,     0,
      57,     0,     0,     0,   239,     0,    79,    64,     0,     0,
       0,   196,   366,     0,   363,     0,     0,     0,   141,     0,
       0,   531,     0,   406,     0,   533,   535,   403,     0,   187,
     191,   167,   189,   192,     0,   178,     0,     0,     0,     0,
       0,     0,     0,     3,   166,     0,     0,     0,     0,   147,
       0,     0,     0,     0,     0,     0,   118,     0,     0,     0,
     114,     0,     0,     0,   108,   357,   355,   318,   332,   334,
     337,   341,   344,   331,   324,   329,   330,   322,   348,   320,
     356,   327,   347,   328,   354,   346,   435,   437,   221,   314,
     315,   316,   317,   343,     0,   103,    99,     0,     0,    87,
       0,     0,     0,     0,     0,     0,    70,     0,    39,   367,
     195,     0,     0,     0,     0,   374,   452,   198,   434,   557,
       7,   381,   556,   379,   558,   597,     0,     0,     0,   413,
     417,   481,     0,   383,   475,   452,     0,     0,     0,   474,
       0,   480,     0,     0,     0,   476,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,     0,   479,
     477,   478,     0,     8,   264,   266,   268,   304,   302,   270,
     473,   498,   411,   499,   414,   382,   630,   305,   628,   303,
     612,   380,   629,   598,   596,   464,   626,     0,   133,   135,
     128,   127,   130,     0,     0,     0,   186,     0,     0,     0,
       0,   440,   458,   459,   461,    29,     0,    26,    28,     0,
      14,    13,     0,    24,    17,     0,   363,    12,     0,    15,
       0,     0,     2,     0,     0,   586,   584,   544,     0,   546,
       0,   203,   206,     0,   211,     0,   115,     0,   116,     0,
     433,     0,   119,   121,   123,   107,     0,     0,     0,     0,
       0,   391,   389,   390,   386,   388,   385,   387,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,   219,   218,
     217,     0,   222,   223,   102,     0,    96,     0,    98,   552,
       0,   554,     0,    74,    78,     0,     0,     0,    71,    39,
      80,     0,    46,    47,     0,     0,    37,    40,    41,   197,
     377,   363,     0,     0,   454,   199,   193,     0,     0,     0,
       0,     0,   273,   418,     0,   454,     0,   282,   272,   511,
       0,     0,     0,     0,     0,   502,     0,   633,     0,     0,
     631,   632,   306,     0,   306,   306,   465,   269,   306,   466,
     559,   306,     0,     0,     0,     0,     0,   301,     0,     0,
     300,     0,   298,     0,     0,   296,   297,     0,   283,     0,
     299,     0,     0,     0,     0,     0,     0,   514,   515,   516,
     517,   518,   519,     0,     0,     0,     0,   468,     0,   132,
       0,     0,     0,   404,   534,     0,   536,   188,   190,   165,
       0,     0,   562,     0,   462,    10,     0,    11,    18,     0,
       0,     0,    19,     0,     0,     4,     5,   171,     0,     0,
       0,     0,   118,     0,   118,   118,   118,   200,   109,   358,
       0,     0,     0,     0,     0,     0,     0,   359,   351,     0,
       0,     0,     0,   351,     0,     0,   379,   216,   229,   234,
       0,   231,   228,   230,     0,   232,   220,   224,   225,   118,
     104,   100,     0,    49,     0,    77,    76,    49,    49,    49,
      70,    45,    44,    48,    43,    42,   375,   364,     0,     0,
       0,   487,   506,     0,     0,   600,     0,     0,     0,     0,
     271,   496,   508,     0,   629,     0,   505,     0,     0,   500,
     503,     0,     0,     0,   308,   309,   307,     0,     0,     0,
       0,     0,     0,   265,   267,     0,     0,     0,   274,   280,
     278,   276,   274,     0,   523,   288,   287,   278,     0,   521,
     276,   285,   284,     0,   286,   603,     0,   611,   610,     0,
       0,   613,   614,   615,   472,   469,   467,   471,   470,   627,
     134,   136,     0,     0,   460,   256,   463,    27,     0,    25,
      22,   363,    16,    23,   172,     0,   164,   587,   547,   201,
     207,   210,   212,   209,   117,   208,   319,   333,   335,     0,
     338,     0,   398,   396,   397,   393,   395,   392,   394,   340,
       0,   342,     0,     0,   323,   349,     0,   321,   353,     0,
     436,   438,   202,   204,     0,   226,   227,   555,    55,    56,
       0,     0,    59,    50,    51,    75,    58,    60,    61,    38,
       0,   363,   256,   488,     0,     0,   492,   493,   384,   256,
       0,     0,   513,   497,   512,   490,     0,   501,   495,   489,
     494,     0,   491,     0,     0,     0,     0,   412,     0,   416,
       0,   295,     0,   291,     0,   293,   294,     0,   527,     0,
     524,   526,   290,     0,   292,     0,     0,   618,   607,   608,
       0,   606,   609,   605,     0,   604,     0,     0,   140,     0,
     137,   139,   537,     0,   260,   443,     0,     0,    20,   173,
       0,     0,     0,     0,   360,   352,   325,     0,   326,     0,
       0,    53,    54,    52,   365,   376,   450,   507,   617,     0,
       0,     0,   504,   482,   483,   484,   485,   486,     0,   275,
     281,   279,   277,   528,   529,   522,     0,   520,     0,   601,
       0,   602,     0,   616,   129,     0,   244,   245,   253,     0,
       0,     0,   263,   260,   257,   258,   261,   310,   445,     0,
     363,   336,   339,     0,     0,   350,     0,   233,     0,   451,
       0,   510,     0,   525,   289,   622,   619,     0,     0,   138,
       0,     0,     0,     0,   254,   378,   432,     0,   373,   431,
     368,   428,   429,     0,   363,   242,   243,   259,   262,   312,
     313,   311,     0,     0,     0,   446,   441,     9,    21,   399,
     345,   205,     0,   509,   415,     0,     0,     0,   251,     0,
       0,     0,   246,   255,   369,     0,     0,   370,   452,   444,
      72,   449,     0,     0,   621,     0,   623,   620,     0,     0,
       0,     0,     0,   247,   430,   372,   363,   454,    73,   448,
     423,   424,   419,   420,   425,    72,     0,     0,   252,   249,
     250,     0,   371,     0,     0,   427,   426,   422,   447,   625,
     624,   248,   256,   421,   443,   442
};

  /* YYPGOTO[NTERM-NUM].  */
static const yytype_int16 yypgoto[] =
{
    -939,  -939,  -939,  -939,  -939,  -939,  -287,   639,   449,  -939,
    -274,  -529,  -939,  -939,  -939,  -939,   564,  -939,   557,   255,
    -164,  -939,   253,   598,  -939,   397,    25,   424,   407,   936,
    -128,  -939,  -939,   875,  -939,  -205,  -939,  -939,  -939,  -163,
    -939,  -939,  -195,  -939,  -939,  -939,  -939,  -276,  -939,   887,
     816,  -939,  -939,  -939,  -939,  -939,  -939,  -939,   491,  -939,
     147,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,  -939,
    1092,  -939,  1093,  -939,   929,  1016,  -939,   -57,   678,  -939,
    -939,  -939,  -939,  -939,  -939,   475,  -939,  -939,   200,  -939,
    -178,  -112,  -939,  -939,  -939,  -939,  -939,   447,  -939,  -939,
    -939,  -939,  -939,    54,   155,  -939,  -939,  -831,   131,  -900,
    -760,  -939,   160,  -286,   559,   566,   742,  -939,   384,   390,
     394,   340,   -69,  -939,  -939,  -939,  -939,   317,  -939,   526,
    -939,  -939,  -939,   474,  -939,   664,   237,  -939,    -3,  -466,
    -167,  -938,   146,   905,   152,  -518,  -939,  -294,  -597,  -939,
    -939,   978,   728,  -939,  -939,  -939,  -939,  -939,  -939,  -939,
    -939,  -939,  -939,    78,  -939,  -939,  -939,  -939,   112,   331,
    -939,  -939,  -939,  -939,  -939,  -939,    70,  -939,   113,   907,
    -190,  -365,  -542,  -666,  -939,   538,  -245,  -939,   605,  -523,
     366,   448,  -939,  -939,  -939,   412,   215,   -27,  -939,    43,
    -939,   900,    -4,   722,   287,  -939,  -939,  -939,  -939,  -939,
    1052,  -939,  1189,  -939,  -939,  -939,   891,  -939,  -562,  -939,
    -939,  -587,  -939,  -939,  -939,  -135,  -939,  -939,  1058
};

  /* YYDEFGOTO[NTERM-NUM].  */
static const yytype_int16 yydefgoto[] =
{
      -1,    52,   492,   288,   313,   487,   488,   484,   489,   485,
     476,   477,    53,    54,    55,    56,   566,   567,   568,   734,
     872,   873,   874,   269,    57,   559,  1099,   552,   553,   275,
     253,    58,   174,   175,   176,   263,   367,   177,   364,   259,
     178,   333,   254,   179,   180,   181,   325,   330,   182,   248,
     249,    59,    60,   122,   461,   652,   290,   457,   458,   939,
     940,    61,    62,    63,   210,    64,    65,    66,    67,    68,
     146,   826,   147,   148,   149,   212,   298,   301,   302,    69,
     198,   280,   576,   243,   244,   715,   500,   862,   501,   245,
     503,   255,   542,   256,   543,   716,   717,   718,   719,    70,
     108,   109,   192,    71,  1002,  1003,   944,  1068,  1069,   997,
     945,  1004,  1005,   510,   434,   435,   436,   437,   911,   915,
     913,   778,   979,   632,   438,   633,   439,   767,  1052,   358,
     359,   360,   361,   853,   362,   690,   698,   955,   303,   385,
     504,  1039,  1040,   282,  1034,   440,   583,   891,   849,    72,
      73,   129,   292,    74,    75,   203,   441,   442,   443,   444,
     445,  1055,  1102,  1103,  1104,  1117,  1006,  1041,  1042,   511,
     387,   363,    76,   306,   662,  1079,  1008,  1056,  1080,   388,
     446,   151,   221,   471,   472,   473,   447,   448,   594,   595,
     743,   892,   753,   647,   449,   919,   920,   283,   127,   998,
      88,    96,   450,   390,   451,   134,   815,    99,    77,    78,
      79,    80,   100,    81,   159,   228,   229,    82,   452,    83,
     453,   799,   934,   800,   454,   455,   456,   115,   121
};

  /* YYTABLE[YYPACT[STATE-NUM]] -- What to do in state STATE-NUM.  If
     positive, shift that token.  If negative, reduce the rule whose
     number is the opposite.  If YYTABLE_NINF, syntax error.  */
static const yytype_int16 yytable[] =
{
      85,   433,    89,    90,    91,    89,    89,    94,    97,    98,
      98,    89,    97,    97,    97,    97,   126,   111,   110,   112,
     672,   574,    89,   707,   483,    89,    89,   754,    89,    89,
     281,    84,   740,    89,   479,   480,   481,    97,    89,   128,
     585,   130,    89,   749,   299,   262,    89,   528,   529,    87,
     508,    84,    92,    93,   246,   983,   366,   334,   102,    84,
      84,   474,   478,   478,   478,   478,   276,   394,   276,   113,
      84,   760,   116,   117,   882,   118,   119,    84,    84,   125,
     120,    84,   795,   889,   391,   124,    84,   706,    84,   131,
     125,  1036,    84,   152,   125,   365,   394,  1030,    84,   851,
      86,    37,   286,    84,  1031,   736,    84,   868,   869,   584,
     824,   695,   996,  1100,    84,   896,   125,    89,    89,    84,
     586,    86,   966,   490,   391,    84,   593,   393,   326,   969,
     750,   776,  1072,   262,   737,   218,   394,   817,   395,    84,
      84,   396,    86,   999,  1101,   823,   505,   612,   614,   509,
     615,   888,    84,   227,   107,   502,   114,   231,   233,   234,
     235,   587,   193,   250,   199,   200,   314,   257,   260,   257,
     150,  1093,   376,   378,  1000,    48,  1101,   380,   907,   265,
     909,   219,   267,   268,    89,    89,    89,    89,    51,   466,
     257,    89,   257,   284,   989,   506,   696,   160,   513,   764,
     291,   293,   295,   296,   130,   676,   738,   284,  1030,   926,
     111,    89,   582,   515,   569,  1031,   777,   588,   287,   111,
      89,   921,   220,   237,   597,   660,   921,   238,   600,   601,
     612,   270,   270,   270,   270,   760,  1089,  1053,   277,   491,
    1030,   561,   928,   250,   544,   765,   274,  1031,   257,   560,
     201,   929,   239,  1049,   260,   377,   377,   257,   304,   468,
     381,  1111,   562,   563,   634,   918,   591,   315,   157,   158,
     918,   825,   467,   202,   188,   284,   592,   161,   507,    84,
     252,   332,   186,   931,   932,   459,   766,   183,   933,   606,
      84,   403,   609,   383,   165,   187,   516,   204,   241,  1050,
     657,  1054,   206,   796,   242,   195,   757,   486,   486,   759,
     564,   801,   494,   495,   227,   207,   497,   499,   284,   284,
     284,   688,   570,   284,   546,   512,   247,   545,   250,   189,
     663,   403,   742,   820,   635,   742,   742,  1032,  1095,  1067,
    1051,   190,   721,   990,   752,   742,   756,   991,   870,   992,
    1033,   742,  1071,   742,   742,   948,   871,   428,   742,   258,
    1092,   194,  1124,   671,   548,  1108,   549,   551,   554,   554,
     554,   554,   802,   257,  1021,   482,   797,   284,   571,   786,
     573,   798,   720,   819,   300,   279,   428,   155,   794,  1037,
    1038,   804,   980,   191,   980,   685,   980,  1121,   805,   806,
     807,   808,   649,   156,   665,  1038,   831,   547,   833,   834,
     835,  1037,   659,   205,   667,   965,   474,  1060,   917,   262,
     669,   478,   196,  1063,   921,  1064,   428,  1038,   682,   478,
     684,  1062,   686,   784,   636,   723,   677,   197,   727,   789,
    1065,  1066,   237,   866,   166,   167,   238,  1122,  1032,    84,
     565,    86,   728,   237,   168,   169,   170,   238,   386,   293,
     654,   656,   460,   284,   111,   111,   729,   838,   918,   840,
     664,   239,   637,   638,   639,   640,   641,   642,   486,   855,
    1032,   779,   239,   779,   779,   650,   779,   666,   883,   111,
     886,   208,   779,   887,   708,   474,   779,   666,  1106,   261,
     895,  1107,   898,   670,   474,   307,   308,   309,   310,   311,
     899,   683,   257,   683,   830,   683,   832,   241,   724,   900,
     709,   724,   901,   242,   903,   904,   905,   906,   241,   710,
     902,   985,   135,   383,   242,   724,   936,    84,   987,    95,
     994,   260,   383,   257,  1058,   711,   943,   521,   925,   724,
     839,   712,   841,  1057,   383,  1113,   999,   725,   391,   392,
    1061,   393,   856,   876,   877,   878,   209,   941,   661,   171,
     394,   884,   395,   884,   744,   396,   884,   211,  1077,   726,
     237,   522,   214,   884,   238,   884,   206,  1000,   136,   523,
      84,   713,   107,   884,   137,   206,   970,   714,    84,   207,
     125,   591,   884,   384,   172,   524,   937,   643,   207,   239,
     138,   592,  -532,   884,   986,   139,   644,   215,  1001,   173,
     525,   986,   521,   995,   947,   140,   397,   398,   141,   526,
    1112,   803,   142,  -508,   399,   400,   666,   143,  1115,   967,
     217,   890,   527,   681,   897,   162,   459,   811,   645,   521,
     842,   972,   132,   646,   133,   241,   522,   223,   163,   816,
    1116,   242,   164,  1025,   523,   230,   486,   821,   144,   486,
     401,   591,  1009,  1086,   827,   828,   224,   284,   145,   284,
     524,   592,   216,   522,   843,   236,   312,   928,   184,   185,
     927,   523,   844,   405,   783,   525,   929,   538,   539,   540,
     928,   478,  1026,    84,   526,   226,    89,   524,   845,   929,
     928,   612,  1084,  1097,  1045,  1046,   890,   527,   867,   929,
     554,   791,   525,   846,  1087,   405,   788,   928,   931,   932,
     251,   526,   847,   933,   402,   881,   929,   264,    84,   928,
     232,   931,   932,  1024,   527,   848,   933,   289,   929,   928,
     941,   931,   932,   863,   541,   316,   933,   792,   929,   793,
     285,   928,   930,   317,    84,   403,   266,   318,   931,   932,
     929,   702,   703,   933,  1027,    84,   404,   294,   405,   406,
     931,   932,   407,   408,  1085,   933,   319,   271,   272,   273,
     931,   932,   502,   320,   321,   933,  1088,   555,   556,   557,
     322,   409,   931,   932,  1109,  1110,   323,   933,   237,   942,
     410,   411,   238,    84,   324,   498,  1119,   412,   413,   327,
     328,   111,   949,   591,    84,   329,   550,  1120,   332,   414,
     335,   368,   415,   592,   416,   417,   370,   239,   418,    84,
     419,   655,   420,   981,   371,   982,   372,   421,   373,   374,
     422,   423,   424,   928,   425,   426,   375,   427,   382,   386,
     428,   389,   929,   463,   928,   240,   465,   464,   474,   138,
     429,   430,   431,   929,   139,   432,   391,   392,   468,   393,
     469,   968,   493,   241,   140,   517,   518,   141,   394,   242,
     395,   142,   519,   396,   931,   932,   143,   520,   336,   933,
     530,   337,   338,   339,   340,   931,   932,   531,   532,   533,
     933,   341,   534,   535,   536,   342,   103,   104,   105,   106,
     343,   769,   770,   558,   537,   771,   572,   344,   772,   575,
     345,   346,   347,   993,   348,   577,   578,   579,   580,    89,
     405,   123,   581,  1010,   397,   398,   746,   747,   589,   590,
     596,   610,   399,   400,   598,   284,   755,   349,   780,   781,
     599,   782,   761,   602,   762,   763,   350,   787,   603,   768,
     351,   790,  1043,   604,   605,   612,   608,   352,   611,   353,
     613,   648,   651,   661,   666,   673,   674,   678,   401,   354,
     680,   355,   679,   681,  1035,  1044,   689,   687,   692,   693,
     391,   392,   697,   393,   694,   699,   700,   701,   704,   705,
    1043,   722,   394,   731,   395,   732,   383,   396,   733,   745,
     812,   748,   751,   818,   739,   813,    89,    89,    89,  1035,
     775,   356,   710,  1044,   357,   836,   837,   850,   852,   854,
     857,   858,   860,   864,   861,   880,   885,   893,  1043,  1081,
     908,   910,   402,   935,   943,  1043,   912,   950,   951,   953,
     954,   946,   956,    89,   914,   952,   957,    89,   397,   398,
     958,  1044,  1096,   959,   962,   964,   399,   400,  1044,  1081,
     973,   971,   974,   403,   975,   976,   977,  1043,    89,   978,
     988,  1011,  1012,  1013,   404,  1014,   405,   406,  1015,  1007,
     407,   408,  1017,  1018,  1019,  1028,  1020,  1022,  1000,  1059,
    1044,  1078,   401,  1075,  1083,  1076,  1082,  1098,  1090,   409,
    1091,   668,   822,   730,   735,   961,   963,   879,   410,   411,
    1118,   875,   278,  1114,   331,   412,   413,   391,   392,   369,
     393,   810,  1029,   153,   154,   305,   658,   414,   514,   394,
     415,   395,   416,   417,   396,   829,   418,   213,   419,  1016,
     420,  1048,  1070,  1047,   865,   421,   916,   607,   422,   423,
     424,   773,   425,   426,   809,   427,   402,   859,   428,   774,
     924,   922,   691,  1074,   379,  1073,   297,  1094,   429,   430,
     431,   653,  1123,   432,  1125,   960,  1105,   462,   758,   814,
     923,  1023,   894,   101,   984,   397,   398,   403,   225,   496,
     222,     0,   675,   399,   400,     0,     0,     0,   404,     0,
     405,   406,     0,     0,   407,   408,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,     0,     0,
       0,     0,     0,   409,     0,     0,     0,     0,     0,   401,
       0,     0,   410,   411,     0,   391,   392,     0,   393,   412,
     413,     0,     0,     0,     0,     0,     0,   394,     0,   395,
       0,   414,   396,     0,   415,     0,   416,   417,     0,     0,
     418,     0,   419,     0,   420,     0,     0,     0,     0,   421,
       0,     0,   422,   423,   424,     0,     0,   426,     0,   427,
       0,     0,   428,     0,     0,     0,     0,     0,     0,     0,
       0,     0,   429,   430,   431,     0,     0,   432,     0,     0,
       0,     0,     0,   397,   398,     0,     0,     0,     0,     0,
       0,   399,   400,     0,     0,     0,     0,     0,     0,     0,
       0,     0,     0,     0,   403,     0,     0,     0,     0,     0,
       0,     0,     0,     0,     0,   404,     0,   405,   470,     0,
       0,     0,   408,     0,     0,     0,     0,   401,     0,   391,
     392,     0,   393,     0,     0,     0,     0,     0,     0,   475,
     409,   394,     0,   395,     0,     0,   396,     0,     0,   410,
     411,     0,     0,     0,     0,     0,   412,   413,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,   414,     0,
       0,   415,     0,   416,   417,     0,     0,   418,     0,   419,
       0,   420,     0,     0,     0,     0,   421,     0,     0,   422,
     423,   424,     0,     0,   426,     0,   427,   397,   398,   428,
       0,     0,     0,     0,     0,   399,   400,     0,     0,   429,
     430,   431,     0,     0,   432,     0,     0,     0,     0,     0,
     741,     0,   403,     0,     0,     0,     0,     0,     0,     0,
       0,     0,     0,   404,     0,   405,   470,     0,     0,     0,
     408,   401,     0,     0,     0,     0,     0,   391,   392,     0,
     393,     0,     0,     0,     0,     0,     0,     0,   409,   394,
       0,   395,     0,     0,   396,     0,     0,   410,   411,     0,
       0,     0,     0,     0,   412,   413,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,   414,     0,     0,   415,
       0,   416,   417,     0,     0,   418,     0,   419,     0,   420,
       0,     0,     0,     0,   421,     0,     0,   422,   423,   424,
       0,     0,   426,     0,   427,   397,   398,   428,     0,     0,
       0,     0,     0,   399,   400,     0,     0,   429,   430,   431,
       0,     0,   432,     0,     0,     0,   403,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,   404,     0,   405,
     470,     0,     0,     0,   408,     0,     0,     0,     0,   401,
       0,   391,   392,     0,   393,     0,     0,     0,     0,     0,
       0,   785,   409,   394,     0,   395,     0,     0,   396,     0,
       0,   410,   411,     0,     0,     0,     0,     0,   412,   413,
       0,     0,     0,     0,     0,     0,     0,     0,     0,     0,
     414,     0,     0,   415,     0,   416,   417,     0,     0,   418,
       0,   419,     0,   420,     0,     0,     0,     0,   421,     0,
       0,   422,   423,   424,     0,     0,   426,     0,   427,   397,
     398,   428,     0,     0,     0,     0,     0,   399,   400,     0,
       0,   429,   430,   431,     0,     0,   432,     0,     0,     0,
       0,     0,     0,     0,   403,     0,     0,     0,     0,     0,
       0,     0,     0,     0,     0,   404,     0,   405,   470,     0,
       0,     0,   408,   401,     0,     0,     0,     0,     0,   391,
     392,     0,   393,     0,     0,     0,     0,     0,     0,   938,
     409,   394,     0,   395,     0,     0,   396,     0,     0,   410,
     411,     0,     0,     0,     0,     0,   412,   413,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,   414,     0,
       0,   415,     0,   416,   417,     0,     0,   418,     0,   419,
       0,   420,     0,     0,     0,     0,   421,     0,     0,   422,
     423,   424,     0,     0,   426,     0,   427,   397,   398,   428,
       0,     0,     0,     0,     0,   399,   400,     0,     0,   429,
     430,   431,     0,     0,   432,     0,     0,     0,   403,     0,
       0,     0,     0,     0,     0,     0,     0,     0,     0,   404,
       0,   405,   470,     0,     0,     0,   408,     0,     0,     0,
       0,   401,     0,     0,     0,     0,     0,     0,     0,     0,
       0,     0,     0,     0,   409,     0,     0,     0,     0,     0,
       0,     0,     0,   410,   411,     0,     0,     0,     0,     0,
     412,   413,     0,     0,     0,     0,     0,     0,     0,     0,
       0,     0,   414,     0,     0,   415,     0,   416,   417,     0,
       0,   418,     0,   419,     0,   420,     0,     0,     0,     0,
     421,     0,     0,   422,   423,   424,     0,     0,   426,     0,
     427,     0,     0,   428,     0,     0,     0,     0,     0,     0,
    -282,   616,     0,   429,   430,   431,     0,     0,   432,     0,
       0,     0,     0,     0,     0,     0,   403,     0,     0,     0,
       0,     0,     0,   617,     0,     0,     0,   404,     0,   405,
     470,   618,   619,     0,   408,     0,  -282,   620,  -282,     0,
       0,     0,     0,  -569,     1,     0,     0,     0,   621,     0,
       0,   622,   409,   623,     0,     0,     0,     0,     0,  -569,
       0,   410,   411,     0,   624,   625,     0,     0,   412,   413,
       0,     0,     0,     0,     0,     0,     0,     0,     0,     0,
     414,     0,     0,   415,   626,   416,   417,     0,     0,   418,
       0,   419,     0,   420,     0,     0,     0,     0,   421,     0,
       0,   422,   423,   627,     0,     0,   426,     0,     0,     0,
       0,   428,     2,     3,     0,     0,     0,     4,     0,     5,
       0,   429,   430,   431,     6,     7,   432,     8,     9,    10,
     628,     0,     0,     0,     0,     0,     0,   629,    11,    12,
       0,     0,     0,   630,   631,     0,     0,     0,    13,    14,
       0,     0,    15,     0,     0,     0,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,     0,     0,
       0,     0,    16,    17,    18,    19,     0,    20,    21,    22,
      23,    24,    25,    26,     0,     0,    27,     0,     0,    28,
       0,    29,    30,     0,     0,     0,    31,    32,     0,     0,
       0,     0,     0,    33,    34,    35,    36,    37,    38,   616,
       0,    39,     0,     0,     0,     0,     0,    40,    41,     0,
       0,    42,     0,     0,    43,     0,    44,    45,     0,     0,
       0,   617,     0,    46,     0,     0,     0,    47,     0,   618,
     619,     0,     0,     0,     0,   620,     0,   751,     0,     0,
       0,     0,     0,     0,     0,     0,   621,     0,     0,   622,
       0,   623,     0,     0,     0,     0,     0,     0,     0,     0,
       0,     0,   624,   625,     0,     0,     0,     0,     0,     0,
       0,    48,     0,    49,     0,     0,    50,     0,     0,     0,
       0,     0,   626,     0,    51,     0,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,     0,     0,
       0,   627,     0,     0,     0,     0,     0,     0,     0,     0,
       0,     0,     0,  -305,     0,     0,     0,     0,     0,     0,
       0,     0,     0,     0,     0,     0,     0,     0,   628,     0,
       0,     0,     0,     0,     0,   629,     0,  -305,     0,     0,
       0,   630,   631
};

static const yytype_int16 yycheck[] =
{
       4,   287,     6,     7,     8,     9,    10,    11,    12,    13,
      14,    15,    16,    17,    18,    19,    43,    21,    21,    23,
     486,   386,    26,   541,   311,    29,    30,   589,    32,    33,
     197,     4,   574,    37,   308,   309,   310,    41,    42,    43,
     405,    45,    46,   585,   211,   173,    50,   341,   342,     6,
     326,     4,     9,    10,   166,     3,   261,   252,    15,     4,
       4,   306,   307,   308,   309,   310,   194,    15,   196,    26,
       4,   594,    29,    30,   740,    32,    33,     4,     4,     6,
      37,     4,     3,   749,     3,    42,     4,     6,     4,    46,
       6,     3,     4,    50,     6,   258,    15,    51,     4,   696,
       6,   164,   144,     4,    58,   571,     4,    65,    66,   403,
     142,   224,   943,     3,     4,   276,     6,   121,   122,     4,
     406,     6,   882,   144,     3,     4,   412,     6,   240,   889,
     208,   224,  1032,   261,   219,   196,    15,   666,    17,     4,
       4,    20,     6,   198,  1082,   674,   324,   308,   442,   327,
     444,   748,     4,   157,     6,   322,     3,   161,   162,   163,
     164,   406,   108,   167,   121,   122,   223,   171,   172,   173,
     249,  1071,   208,   208,   229,   238,  1114,   208,   775,   183,
     777,   242,   186,   187,   188,   189,   190,   191,   251,   208,
     194,   195,   196,   197,   208,   208,   309,    75,   208,   196,
     204,   205,   206,   207,   208,   491,   291,   211,    51,   796,
     214,   215,   402,   208,   381,    58,   309,   407,   260,   223,
     224,   783,   283,   167,   414,   470,   788,   171,   418,   419,
     308,   188,   189,   190,   191,   758,  1067,   193,   195,   260,
      51,    97,   256,   247,   208,   242,   192,    58,   252,   377,
     150,   265,   196,   196,   258,   291,   291,   261,   215,   291,
     291,  1092,   118,   119,   235,   783,   268,   224,   176,   177,
     788,   303,   291,   173,   307,   279,   278,   305,   291,     4,
     224,   291,   288,   297,   298,   289,   283,   305,   302,   424,
       4,   210,   427,   235,   306,   301,   291,   305,   242,   242,
     467,   257,   288,   224,   248,   294,   592,   311,   312,   311,
     166,   256,   316,   317,   318,   301,   320,   321,   322,   323,
     324,   516,   256,   327,   208,   329,   224,   291,   332,   307,
     303,   210,   577,   256,   305,   580,   581,   291,   256,   224,
     283,   307,   547,   930,   589,   590,   591,   934,   306,   936,
     303,   596,   258,   598,   599,   821,   314,   305,   603,   224,
     224,   224,  1122,   305,   368,   208,   370,   371,   372,   373,
     374,   375,   317,   377,   971,   301,   297,   381,   382,   624,
     384,   302,   545,   670,   236,   301,   305,     0,   633,   301,
     317,   636,   910,   307,   912,   507,   914,   208,   643,   644,
     645,   646,   208,    16,   208,   317,   682,   291,   684,   685,
     686,   301,   469,   305,   208,   881,   661,  1014,   297,   547,
     208,   666,   224,  1020,   986,  1022,   305,   317,   208,   674,
     208,  1018,   208,   623,    83,   208,   493,   224,   208,   629,
    1027,  1028,   167,   719,   107,   108,   171,  1113,   291,     4,
     306,     6,   208,   167,   117,   118,   119,   171,   240,   463,
     464,   465,   244,   467,   468,   469,   208,   208,   986,   208,
     474,   196,   121,   122,   123,   124,   125,   126,   482,   208,
     291,   616,   196,   618,   619,   291,   621,   291,   208,   493,
     208,   309,   627,   208,   145,   740,   631,   291,  1085,   224,
     208,  1088,   208,   291,   749,   100,   101,   102,   103,   104,
     208,   291,   516,   291,   681,   291,   683,   242,   291,   208,
     171,   291,   767,   248,   769,   770,   771,   772,   242,   180,
     208,   208,   147,   235,   248,   291,   235,     4,   208,     6,
     208,   545,   235,   547,  1010,   196,   269,   197,   793,   291,
     291,   202,   291,   208,   235,  1097,   198,   264,     3,     4,
     208,     6,   291,   727,   728,   729,   191,   812,   291,   232,
      15,   291,    17,   291,   578,    20,   291,   224,  1044,   286,
     167,   231,   269,   291,   171,   291,   288,   229,   203,   239,
       4,   242,     6,   291,   209,   288,   890,   248,     4,   301,
       6,   268,   291,   305,   267,   255,   305,   256,   301,   196,
     225,   278,   305,   291,   291,   230,   265,   307,   260,   282,
     270,   291,   197,   291,   305,   240,    71,    72,   243,   279,
    1096,   635,   247,   208,    79,    80,   291,   252,   264,   884,
       3,   291,   292,   291,   311,   288,   650,   651,   297,   197,
     197,   896,     4,   302,     6,   242,   231,   309,   301,   663,
     286,   248,   305,   219,   239,     6,   670,   671,   283,   673,
     115,   268,   946,   219,   678,   679,   307,   681,   293,   683,
     255,   278,   291,   231,   231,     6,   281,   256,   127,   128,
     219,   239,   239,   223,   224,   270,   265,   155,   156,   157,
     256,   946,   219,     4,   279,     6,   710,   255,   255,   265,
     256,   308,   219,  1078,  1000,  1001,   291,   292,   722,   265,
     724,   169,   270,   270,   219,   223,   224,   256,   297,   298,
       3,   279,   279,   302,   179,   739,   265,   291,     4,   256,
       6,   297,   298,   988,   292,   292,   302,   224,   265,   256,
     995,   297,   298,   710,   212,   305,   302,   205,   265,   207,
     303,   256,   291,   305,     4,   210,     6,   291,   297,   298,
     265,   534,   535,   302,   291,     4,   221,     6,   223,   224,
     297,   298,   227,   228,   291,   302,    73,   189,   190,   191,
     297,   298,   959,   305,   288,   302,   291,   373,   374,   375,
     224,   246,   297,   298,  1090,  1091,   224,   302,   167,   813,
     255,   256,   171,     4,   224,     6,   219,   262,   263,   224,
     224,   825,   825,   268,     4,   110,     6,   219,   291,   274,
     114,   310,   277,   278,   279,   280,   305,   196,   283,     4,
     285,     6,   287,   912,   288,   914,   224,   292,   224,   224,
     295,   296,   297,   256,   299,   300,   224,   302,   305,   240,
     305,     4,   265,   309,   256,   224,   288,   305,  1113,   225,
     315,   316,   317,   265,   230,   320,     3,     4,   291,     6,
     269,   885,   309,   242,   240,   224,   224,   243,    15,   248,
      17,   247,   224,    20,   297,   298,   252,   224,   182,   302,
     224,   185,   186,   187,   188,   297,   298,   224,   224,   224,
     302,   195,   224,   224,   224,   199,    16,    17,    18,    19,
     204,   604,   605,   172,   224,   608,     3,   211,   611,   141,
     214,   215,   216,   937,   218,   224,   305,     6,   224,   943,
     223,    41,   224,   947,    71,    72,   580,   581,   224,   224,
     224,     3,    79,    80,   224,   959,   590,   241,   618,   619,
     224,   621,   596,   224,   598,   599,   250,   627,   224,   603,
     254,   631,   999,   224,   224,   308,   224,   261,   224,   263,
     284,   133,   305,   291,   291,   291,   233,   305,   115,   273,
     208,   275,   305,   291,   998,   999,     3,   208,     3,     3,
       3,     4,     3,     6,   309,     3,     3,     3,     3,     3,
    1037,   305,    15,     3,    17,     3,   235,    20,     4,    21,
     224,   309,   208,   233,   305,   305,  1030,  1031,  1032,  1033,
     309,   315,   180,  1037,   318,   208,   208,     3,   291,   208,
     208,   208,   208,   224,   208,     3,   305,   208,  1075,  1053,
       3,   226,   179,     3,   269,  1082,   226,     3,     3,   208,
       3,   224,   208,  1067,   226,   224,     3,  1071,    71,    72,
     208,  1075,  1076,   224,     3,   219,    79,    80,  1082,  1083,
     208,   309,   208,   210,   208,   208,   208,  1114,  1092,   208,
     284,   208,   208,     3,   221,   309,   223,   224,   208,   259,
     227,   228,   208,   235,   208,   235,   309,   309,   229,   208,
    1114,   240,   115,   291,   193,   305,   304,   172,   307,   246,
     307,   482,   673,   559,   567,   870,   873,   730,   255,   256,
    1105,   724,   196,   291,   247,   262,   263,     3,     4,   264,
       6,   650,   995,    51,    51,   216,   468,   274,   332,    15,
     277,    17,   279,   280,    20,   680,   283,   141,   285,   959,
     287,  1006,  1031,  1003,   717,   292,   782,   425,   295,   296,
     297,   612,   299,   300,   648,   302,   179,   703,   305,   613,
     790,   787,   518,  1037,   279,  1033,   208,  1075,   315,   316,
     317,   463,  1114,   320,  1124,   864,  1083,   290,   593,   661,
     788,   986,   754,    14,   917,    71,    72,   210,   156,   318,
     152,    -1,   490,    79,    80,    -1,    -1,    -1,   221,    -1,
     223,   224,    -1,    -1,   227,   228,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,   246,    -1,    -1,    -1,    -1,    -1,   115,
      -1,    -1,   255,   256,    -1,     3,     4,    -1,     6,   262,
     263,    -1,    -1,    -1,    -1,    -1,    -1,    15,    -1,    17,
      -1,   274,    20,    -1,   277,    -1,   279,   280,    -1,    -1,
     283,    -1,   285,    -1,   287,    -1,    -1,    -1,    -1,   292,
      -1,    -1,   295,   296,   297,    -1,    -1,   300,    -1,   302,
      -1,    -1,   305,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,   315,   316,   317,    -1,    -1,   320,    -1,    -1,
      -1,    -1,    -1,    71,    72,    -1,    -1,    -1,    -1,    -1,
      -1,    79,    80,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,   210,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,   221,    -1,   223,   224,    -1,
      -1,    -1,   228,    -1,    -1,    -1,    -1,   115,    -1,     3,
       4,    -1,     6,    -1,    -1,    -1,    -1,    -1,    -1,   245,
     246,    15,    -1,    17,    -1,    -1,    20,    -1,    -1,   255,
     256,    -1,    -1,    -1,    -1,    -1,   262,   263,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,   274,    -1,
      -1,   277,    -1,   279,   280,    -1,    -1,   283,    -1,   285,
      -1,   287,    -1,    -1,    -1,    -1,   292,    -1,    -1,   295,
     296,   297,    -1,    -1,   300,    -1,   302,    71,    72,   305,
      -1,    -1,    -1,    -1,    -1,    79,    80,    -1,    -1,   315,
     316,   317,    -1,    -1,   320,    -1,    -1,    -1,    -1,    -1,
     208,    -1,   210,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,   221,    -1,   223,   224,    -1,    -1,    -1,
     228,   115,    -1,    -1,    -1,    -1,    -1,     3,     4,    -1,
       6,    -1,    -1,    -1,    -1,    -1,    -1,    -1,   246,    15,
      -1,    17,    -1,    -1,    20,    -1,    -1,   255,   256,    -1,
      -1,    -1,    -1,    -1,   262,   263,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,   274,    -1,    -1,   277,
      -1,   279,   280,    -1,    -1,   283,    -1,   285,    -1,   287,
      -1,    -1,    -1,    -1,   292,    -1,    -1,   295,   296,   297,
      -1,    -1,   300,    -1,   302,    71,    72,   305,    -1,    -1,
      -1,    -1,    -1,    79,    80,    -1,    -1,   315,   316,   317,
      -1,    -1,   320,    -1,    -1,    -1,   210,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,   221,    -1,   223,
     224,    -1,    -1,    -1,   228,    -1,    -1,    -1,    -1,   115,
      -1,     3,     4,    -1,     6,    -1,    -1,    -1,    -1,    -1,
      -1,   245,   246,    15,    -1,    17,    -1,    -1,    20,    -1,
      -1,   255,   256,    -1,    -1,    -1,    -1,    -1,   262,   263,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
     274,    -1,    -1,   277,    -1,   279,   280,    -1,    -1,   283,
      -1,   285,    -1,   287,    -1,    -1,    -1,    -1,   292,    -1,
      -1,   295,   296,   297,    -1,    -1,   300,    -1,   302,    71,
      72,   305,    -1,    -1,    -1,    -1,    -1,    79,    80,    -1,
      -1,   315,   316,   317,    -1,    -1,   320,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,   210,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,   221,    -1,   223,   224,    -1,
      -1,    -1,   228,   115,    -1,    -1,    -1,    -1,    -1,     3,
       4,    -1,     6,    -1,    -1,    -1,    -1,    -1,    -1,   245,
     246,    15,    -1,    17,    -1,    -1,    20,    -1,    -1,   255,
     256,    -1,    -1,    -1,    -1,    -1,   262,   263,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,   274,    -1,
      -1,   277,    -1,   279,   280,    -1,    -1,   283,    -1,   285,
      -1,   287,    -1,    -1,    -1,    -1,   292,    -1,    -1,   295,
     296,   297,    -1,    -1,   300,    -1,   302,    71,    72,   305,
      -1,    -1,    -1,    -1,    -1,    79,    80,    -1,    -1,   315,
     316,   317,    -1,    -1,   320,    -1,    -1,    -1,   210,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,   221,
      -1,   223,   224,    -1,    -1,    -1,   228,    -1,    -1,    -1,
      -1,   115,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,   246,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,   255,   256,    -1,    -1,    -1,    -1,    -1,
     262,   263,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,   274,    -1,    -1,   277,    -1,   279,   280,    -1,
      -1,   283,    -1,   285,    -1,   287,    -1,    -1,    -1,    -1,
     292,    -1,    -1,   295,   296,   297,    -1,    -1,   300,    -1,
     302,    -1,    -1,   305,    -1,    -1,    -1,    -1,    -1,    -1,
     169,   170,    -1,   315,   316,   317,    -1,    -1,   320,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,   210,    -1,    -1,    -1,
      -1,    -1,    -1,   192,    -1,    -1,    -1,   221,    -1,   223,
     224,   200,   201,    -1,   228,    -1,   205,   206,   207,    -1,
      -1,    -1,    -1,     0,     1,    -1,    -1,    -1,   217,    -1,
      -1,   220,   246,   222,    -1,    -1,    -1,    -1,    -1,    16,
      -1,   255,   256,    -1,   233,   234,    -1,    -1,   262,   263,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
     274,    -1,    -1,   277,   253,   279,   280,    -1,    -1,   283,
      -1,   285,    -1,   287,    -1,    -1,    -1,    -1,   292,    -1,
      -1,   295,   296,   272,    -1,    -1,   300,    -1,    -1,    -1,
      -1,   305,    69,    70,    -1,    -1,    -1,    74,    -1,    76,
      -1,   315,   316,   317,    81,    82,   320,    84,    85,    86,
     299,    -1,    -1,    -1,    -1,    -1,    -1,   306,    95,    96,
      -1,    -1,    -1,   312,   313,    -1,    -1,    -1,   105,   106,
      -1,    -1,   109,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,   129,   130,   131,   132,    -1,   134,   135,   136,
     137,   138,   139,   140,    -1,    -1,   143,    -1,    -1,   146,
      -1,   148,   149,    -1,    -1,    -1,   153,   154,    -1,    -1,
      -1,    -1,    -1,   160,   161,   162,   163,   164,   165,   170,
      -1,   168,    -1,    -1,    -1,    -1,    -1,   174,   175,    -1,
      -1,   178,    -1,    -1,   181,    -1,   183,   184,    -1,    -1,
      -1,   192,    -1,   190,    -1,    -1,    -1,   194,    -1,   200,
     201,    -1,    -1,    -1,    -1,   206,    -1,   208,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,   217,    -1,    -1,   220,
      -1,   222,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,   233,   234,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,   238,    -1,   240,    -1,    -1,   243,    -1,    -1,    -1,
      -1,    -1,   253,    -1,   251,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,   272,    -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,   284,    -1,    -1,    -1,    -1,    -1,    -1,
      -1,    -1,    -1,    -1,    -1,    -1,    -1,    -1,   299,    -1,
      -1,    -1,    -1,    -1,    -1,   306,    -1,   308,    -1,    -1,
      -1,   312,   313
};

  /* YYSTOS[STATE-NUM] -- The (internal number of the) accessing
     symbol of state STATE-NUM.  */
static const yytype_uint16 yystos[] =
{
       0,     1,    69,    70,    74,    76,    81,    82,    84,    85,
      86,    95,    96,   105,   106,   109,   129,   130,   131,   132,
     134,   135,   136,   137,   138,   139,   140,   143,   146,   148,
     149,   153,   154,   160,   161,   162,   163,   164,   165,   168,
     174,   175,   178,   181,   183,   184,   190,   194,   238,   240,
     243,   251,   329,   340,   341,   342,   343,   352,   359,   379,
     380,   389,   390,   391,   393,   394,   395,   396,   397,   407,
     427,   431,   477,   478,   481,   482,   500,   536,   537,   538,
     539,   541,   545,   547,     4,   530,     6,   527,   528,   530,
     530,   530,   527,   527,   530,     6,   529,   530,   530,   535,
     540,   540,   527,   529,   529,   529,   529,     6,   428,   429,
     466,   530,   530,   527,     3,   555,   527,   527,   527,   527,
     527,   556,   381,   529,   527,     6,   525,   526,   530,   479,
     530,   527,     4,     6,   533,   147,   203,   209,   225,   230,
     240,   243,   247,   252,   283,   293,   398,   400,   401,   402,
     249,   509,   527,   398,   400,     0,    16,   176,   177,   542,
      75,   305,   288,   301,   305,   306,   107,   108,   117,   118,
     119,   232,   267,   282,   360,   361,   362,   365,   368,   371,
     372,   373,   376,   305,   127,   128,   288,   301,   307,   307,
     307,   307,   430,   431,   224,   294,   224,   224,   408,   527,
     527,   150,   173,   483,   305,   305,   288,   301,   309,   191,
     392,   224,   403,   403,   269,   307,   291,     3,   196,   242,
     283,   510,   556,   309,   307,   538,     6,   530,   543,   544,
       6,   530,     6,   530,   530,   530,     6,   167,   171,   196,
     224,   242,   248,   411,   412,   417,   419,   224,   377,   378,
     530,     3,   224,   358,   370,   419,   421,   530,   224,   367,
     530,   224,   358,   363,   291,   530,     6,   530,   530,   351,
     527,   351,   351,   351,   431,   357,   358,   527,   357,   301,
     409,   468,   471,   525,   530,   303,   144,   260,   331,   224,
     384,   530,   480,   530,     6,   530,   530,   479,   404,   468,
     236,   405,   406,   466,   527,   402,   501,   100,   101,   102,
     103,   104,   281,   332,   405,   527,   305,   305,   291,    73,
     305,   288,   224,   224,   224,   374,   419,   224,   224,   110,
     375,   377,   291,   369,   370,   114,   182,   185,   186,   187,
     188,   195,   199,   204,   211,   214,   215,   216,   218,   241,
     250,   254,   261,   263,   273,   275,   315,   318,   457,   458,
     459,   460,   462,   499,   366,   367,   363,   364,   310,   361,
     305,   288,   224,   224,   224,   224,   208,   291,   208,   471,
     208,   291,   305,   235,   305,   467,   240,   498,   507,     4,
     531,     3,     4,     6,    15,    17,    20,    71,    72,    79,
      80,   115,   179,   210,   221,   223,   224,   227,   228,   246,
     255,   256,   262,   263,   274,   277,   279,   280,   283,   285,
     287,   292,   295,   296,   297,   299,   300,   302,   305,   315,
     316,   317,   320,   441,   442,   443,   444,   445,   452,   454,
     473,   484,   485,   486,   487,   488,   508,   514,   515,   522,
     530,   532,   546,   548,   552,   553,   554,   385,   386,   530,
     244,   382,   507,   309,   305,   288,   208,   291,   291,   269,
     224,   511,   512,   513,   514,   245,   338,   339,   514,   338,
     338,   338,   301,   334,   335,   337,   530,   333,   334,   336,
     144,   260,   330,   309,   530,   530,   544,   530,     6,   530,
     414,   416,   468,   418,   468,   418,   208,   291,   375,   418,
     441,   497,   530,   208,   378,   208,   291,   224,   224,   224,
     224,   197,   231,   239,   255,   270,   279,   292,   475,   475,
     224,   224,   224,   224,   224,   224,   224,   224,   155,   156,
     157,   212,   420,   422,   208,   291,   208,   291,   530,   530,
       6,   530,   355,   356,   530,   355,   355,   355,   172,   353,
     358,    97,   118,   119,   166,   306,   344,   345,   346,   468,
     256,   530,     3,   530,   509,   141,   410,   224,   305,     6,
     224,   224,   508,   474,   475,   509,   441,   514,   508,   224,
     224,   268,   278,   441,   516,   517,   224,   508,   224,   224,
     508,   508,   224,   224,   224,   224,   553,   444,   224,   553,
       3,   224,   308,   284,   475,   475,   170,   192,   200,   201,
     206,   217,   220,   222,   233,   234,   253,   272,   299,   306,
     312,   313,   451,   453,   235,   305,    83,   121,   122,   123,
     124,   125,   126,   256,   265,   297,   302,   521,   133,   208,
     291,   305,   383,   480,   530,     6,   530,   468,   406,   405,
     514,   291,   502,   303,   530,   208,   291,   208,   335,   208,
     291,   305,   467,   291,   233,   531,   441,   405,   305,   305,
     208,   291,   208,   291,   208,   419,   208,   208,   370,     3,
     463,   463,     3,     3,   309,   224,   309,     3,   464,     3,
       3,     3,   464,   464,     3,     3,     6,   473,   145,   171,
     180,   196,   202,   242,   248,   413,   423,   424,   425,   426,
     367,   363,   305,   208,   291,   264,   286,   208,   208,   208,
     344,     3,     3,     4,   347,   346,   467,   219,   291,   305,
     510,   208,   514,   518,   530,    21,   518,   518,   309,   510,
     208,   208,   514,   520,   546,   518,   514,   441,   516,   311,
     517,   518,   518,   518,   196,   242,   283,   455,   518,   455,
     455,   455,   455,   442,   443,   309,   224,   309,   449,   553,
     449,   449,   449,   224,   508,   245,   514,   449,   224,   508,
     449,   169,   205,   207,   514,     3,   224,   297,   302,   549,
     551,   256,   317,   530,   514,   514,   514,   514,   514,   457,
     386,   530,   224,   305,   513,   534,   530,   339,   233,   334,
     256,   530,   336,   339,   142,   303,   399,   530,   530,   413,
     468,   375,   468,   375,   375,   375,   208,   208,   208,   291,
     208,   291,   197,   231,   239,   255,   270,   279,   292,   476,
       3,   476,   291,   461,   208,   208,   291,   208,   208,   461,
     208,   208,   415,   527,   224,   425,   375,   530,    65,    66,
     306,   314,   348,   349,   350,   356,   348,   348,   348,   353,
       3,   530,   511,   208,   291,   305,   208,   208,   476,   511,
     291,   475,   519,   208,   519,   208,   276,   311,   208,   208,
     208,   514,   208,   514,   514,   514,   514,   476,     3,   476,
     226,   446,   226,   448,   226,   447,   446,   297,   473,   523,
     524,   546,   448,   523,   447,   514,   549,   219,   256,   265,
     291,   297,   298,   302,   550,     3,   235,   305,   245,   387,
     388,   514,   530,   269,   434,   438,   224,   305,   467,   466,
       3,     3,   224,   208,     3,   465,   208,     3,   208,   224,
     497,   347,     3,   350,   219,   467,   438,   514,   530,   438,
     475,   309,   514,   208,   208,   208,   208,   208,   208,   450,
     473,   450,   450,     3,   532,   208,   291,   208,   284,   208,
     549,   549,   549,   530,   208,   291,   435,   437,   527,   198,
     229,   260,   432,   433,   439,   440,   494,   259,   504,   338,
     530,   208,   208,     3,   309,   208,   416,   208,   235,   208,
     309,   476,   309,   524,   514,   219,   219,   291,   235,   388,
      51,    58,   291,   303,   472,   530,     3,   301,   317,   469,
     470,   495,   496,   525,   530,   441,   441,   440,   432,   196,
     242,   283,   456,   193,   257,   489,   505,   208,   467,   208,
     476,   208,   549,   476,   476,   549,   549,   224,   435,   436,
     436,   258,   437,   472,   470,   291,   305,   467,   240,   503,
     506,   530,   304,   193,   219,   291,   219,   219,   291,   435,
     307,   307,   224,   437,   496,   256,   530,   509,   172,   354,
       3,   469,   490,   491,   492,   506,   549,   549,   208,   441,
     441,   435,   467,   510,   291,   264,   286,   493,   354,   219,
     219,   208,   511,   491,   438,   504
};

  /* YYR1[YYN] -- Symbol number of symbol that rule YYN derives.  */
static const yytype_uint16 yyr1[] =
{
       0,   328,   329,   330,   330,   330,   331,   331,   331,   332,
     332,   332,   332,   332,   332,   333,   333,   334,   334,   335,
     335,   335,   335,   336,   337,   337,   338,   338,   339,   339,
     340,   341,   341,   341,   341,   342,   342,   343,   343,   344,
     344,   345,   345,   346,   346,   346,   346,   346,   347,   348,
     348,   349,   349,   350,   350,   350,   350,   351,   352,   352,
     352,   352,   352,   352,   352,   352,   352,   352,   352,   352,
     353,   353,   354,   354,   355,   355,   356,   356,   356,   357,
     357,   358,   358,   359,   359,   359,   360,   360,   361,   361,
     361,   361,   361,   361,   361,   362,   362,   363,   363,   364,
     364,   365,   365,   366,   366,   367,   368,   368,   369,   369,
     370,   371,   371,   372,   373,   373,   374,   374,   375,   375,
     376,   376,   377,   377,   378,   379,   381,   380,   383,   382,
     382,   384,   384,   385,   385,   386,   386,   387,   387,   388,
     388,   389,   390,   391,   392,   392,   393,   394,   394,   394,
     394,   394,   394,   394,   395,   395,   395,   396,   396,   396,
     396,   396,   396,   396,   397,   397,   397,   397,   398,   398,
     398,   399,   399,   399,   400,   400,   400,   401,   401,   402,
     402,   402,   402,   402,   402,   403,   403,   404,   404,   405,
     405,   406,   406,   407,   408,   408,   409,   409,   410,   410,
     411,   412,   413,   414,   415,   415,   416,   416,   417,   417,
     417,   418,   418,   419,   419,   419,   420,   420,   420,   420,
     421,   422,   422,   423,   423,   424,   424,   425,   426,   426,
     426,   426,   426,   426,   426,   427,   428,   429,   430,   430,
     431,   431,   432,   433,   434,   435,   435,   435,   435,   435,
     435,   436,   436,   437,   437,   437,   438,   438,   439,   439,
     440,   440,   440,   440,   441,   441,   442,   442,   443,   443,
     444,   444,   445,   445,   446,   446,   447,   447,   448,   448,
     449,   450,   451,   451,   452,   452,   452,   452,   452,   452,
     452,   452,   452,   452,   452,   452,   453,   453,   453,   453,
     453,   453,   454,   454,   454,   454,   455,   455,   455,   455,
     456,   456,   456,   456,   457,   458,   458,   458,   459,   459,
     460,   460,   460,   460,   460,   460,   460,   460,   460,   460,
     460,   460,   460,   460,   460,   460,   460,   460,   460,   460,
     460,   460,   460,   460,   460,   460,   460,   460,   460,   460,
     460,   461,   461,   462,   462,   462,   462,   462,   463,   464,
     465,   466,   466,   467,   467,   467,   468,   468,   469,   469,
     470,   470,   470,   470,   471,   471,   471,   471,   472,   473,
     473,   473,   473,   474,   474,   475,   475,   475,   475,   475,
     475,   475,   476,   476,   476,   476,   476,   476,   476,   476,
     477,   477,   477,   478,   478,   479,   480,   481,   482,   483,
     483,   484,   484,   485,   486,   486,   486,   487,   488,   489,
     490,   490,   491,   492,   492,   493,   493,   493,   494,   495,
     495,   496,   496,   497,   498,   499,   499,   499,   499,   501,
     502,   500,   503,   504,   504,   505,   505,   505,   505,   506,
     507,   508,   509,   509,   510,   510,   510,   510,   511,   512,
     512,   513,   513,   513,   514,   514,   514,   515,   515,   515,
     515,   515,   515,   515,   515,   515,   515,   515,   515,   515,
     515,   515,   515,   515,   515,   515,   515,   515,   515,   515,
     515,   515,   515,   515,   515,   515,   515,   515,   515,   515,
     515,   515,   516,   516,   517,   517,   518,   518,   519,   519,
     519,   520,   520,   520,   521,   521,   521,   521,   521,   521,
     522,   522,   522,   522,   523,   523,   524,   524,   524,   524,
     525,   526,   526,   526,   526,   526,   526,   526,   527,   528,
     528,   528,   528,   528,   528,   528,   528,   528,   529,   529,
     529,   529,   529,   529,   529,   529,   530,   531,   532,   532,
     533,   533,   534,   535,   536,   536,   537,   537,   537,   538,
     538,   538,   538,   538,   538,   538,   538,   539,   540,   541,
     542,   542,   542,   543,   543,   544,   544,   544,   545,   545,
     545,   545,   545,   545,   545,   545,   546,   546,   546,   547,
     548,   549,   549,   549,   549,   550,   550,   550,   550,   550,
     551,   551,   552,   552,   552,   552,   552,   552,   552,   552,
     552,   552,   552,   552,   552,   552,   553,   553,   554,   554,
     554,   554,   554,   554,   555,   555,   556
};

  /* YYR2[YYN] -- Number of symbols on the right hand side of rule YYN.  */
static const yytype_uint8 yyr2[] =
{
       0,     2,     5,     0,     2,     2,     0,     2,     2,     7,
       3,     3,     2,     2,     2,     1,     3,     1,     2,     2,
       4,     6,     3,     3,     1,     3,     1,     3,     1,     1,
       1,     2,     2,     2,     2,     1,     1,     6,     8,     0,
       1,     1,     2,     2,     2,     2,     1,     1,     1,     0,
       1,     1,     2,     2,     2,     1,     1,     1,     8,     8,
       8,     8,     2,     2,     4,     4,     2,     2,     2,     2,
       0,     1,     0,     1,     1,     3,     2,     2,     1,     1,
       3,     1,     1,     3,     3,     3,     1,     3,     1,     1,
       1,     1,     1,     1,     1,     2,     4,     1,     3,     1,
       3,     2,     4,     1,     3,     1,     2,     4,     1,     3,
       1,     1,     1,     2,     3,     4,     2,     4,     0,     2,
       2,     4,     1,     3,     1,     1,     0,     5,     0,     5,
       1,     0,     3,     1,     3,     1,     3,     1,     3,     1,
       1,     4,     1,     1,     0,     1,     1,     5,     4,     1,
       1,     1,     2,     1,     1,     1,     1,     1,     1,     1,
       1,     1,     1,     1,     7,     6,     4,     4,     1,     1,
       1,     0,     1,     2,     1,     1,     1,     1,     3,     2,
       1,     1,     2,     1,     1,     0,     3,     1,     3,     1,
       3,     1,     1,     6,     0,     3,     1,     3,     0,     1,
       4,     5,     2,     1,     1,     4,     1,     3,     5,     5,
       5,     1,     3,     1,     1,     1,     2,     1,     1,     1,
       4,     0,     1,     0,     1,     1,     2,     2,     1,     1,
       1,     1,     1,     4,     1,     3,     1,     1,     1,     2,
       1,     1,     2,     2,     2,     1,     3,     4,     6,     5,
       5,     1,     3,     1,     2,     3,     0,     2,     1,     2,
       0,     1,     2,     1,     1,     3,     1,     3,     1,     2,
       1,     3,     2,     2,     0,     2,     0,     2,     0,     2,
       1,     1,     0,     1,     3,     3,     3,     3,     3,     6,
       4,     4,     4,     4,     4,     4,     1,     1,     1,     1,
       1,     1,     1,     1,     1,     1,     0,     1,     1,     1,
       0,     1,     1,     1,     1,     1,     1,     1,     1,     4,
       1,     4,     1,     4,     1,     5,     5,     1,     1,     1,
       1,     1,     1,     4,     1,     4,     6,     1,     4,     6,
       4,     1,     4,     1,     1,     7,     1,     1,     1,     4,
       6,     0,     2,     4,     1,     1,     1,     1,     1,     1,
       1,     1,     1,     0,     3,     5,     1,     2,     1,     2,
       2,     4,     3,     1,     2,     4,     6,     3,     1,     1,
       1,     1,     1,     0,     3,     1,     1,     1,     1,     1,
       1,     1,     1,     1,     1,     1,     1,     1,     1,     4,
       1,     1,     1,     4,     6,     1,     1,     2,     3,     1,
       1,     1,     4,     1,     1,     7,     4,     1,     2,     3,
       1,     3,     2,     1,     1,     0,     1,     1,     2,     1,
       3,     1,     1,     1,     1,     1,     4,     1,     4,     0,
       0,    10,     6,     0,     3,     0,     1,     4,     3,     1,
       5,     6,     0,     2,     0,     1,     1,     1,     1,     1,
       3,     1,     2,     3,     1,     2,     2,     3,     2,     3,
       3,     3,     3,     1,     1,     1,     1,     1,     1,     1,
       1,     1,     5,     5,     5,     5,     5,     3,     4,     4,
       4,     4,     4,     4,     4,     4,     3,     4,     1,     1,
       3,     4,     1,     2,     4,     2,     1,     3,     0,     4,
       3,     0,     2,     2,     1,     1,     1,     1,     1,     1,
       5,     3,     5,     3,     1,     3,     1,     1,     2,     2,
       1,     3,     1,     3,     5,     3,     5,     7,     1,     3,
       3,     1,     1,     3,     5,     3,     5,     7,     3,     1,
       1,     3,     5,     3,     5,     7,     1,     1,     1,     2,
       1,     1,     0,     1,     1,     3,     1,     1,     1,     0,
       1,     1,     1,     1,     1,     1,     1,     2,     1,     1,
       0,     1,     2,     1,     3,     1,     3,     5,     1,     1,
       2,     1,     1,     1,     1,     1,     1,     1,     1,     3,
       3,     3,     3,     1,     2,     1,     1,     1,     1,     1,
       1,     1,     1,     3,     3,     3,     5,     5,     4,     6,
       8,     8,     6,     8,    10,    10,     1,     3,     1,     1,
       1,     2,     2,     2,     0,     1,     0
};


#define yyerrok         (yyerrstatus = 0)
#define yyclearin       (yychar = YYEMPTY)
#define YYEMPTY         (-2)
#define YYEOF           0

#define YYACCEPT        goto yyacceptlab
#define YYABORT         goto yyabortlab
#define YYERROR         goto yyerrorlab


#define YYRECOVERING()  (!!yyerrstatus)

#define YYBACKUP(Token, Value)                                    \
  do                                                              \
    if (yychar == YYEMPTY)                                        \
      {                                                           \
        yychar = (Token);                                         \
        yylval = (Value);                                         \
        YYPOPSTACK (yylen);                                       \
        yystate = *yyssp;                                         \
        goto yybackup;                                            \
      }                                                           \
    else                                                          \
      {                                                           \
        yyerror (YY_("syntax error: cannot back up")); \
        YYERROR;                                                  \
      }                                                           \
  while (0)

/* Error token number */
#define YYTERROR        1
#define YYERRCODE       256



/* Enable debugging if requested.  */
#if YYDEBUG

# ifndef YYFPRINTF
#  include <stdio.h> /* INFRINGES ON USER NAME SPACE */
#  define YYFPRINTF fprintf
# endif

# define YYDPRINTF(Args)                        \
do {                                            \
  if (yydebug)                                  \
    YYFPRINTF Args;                             \
} while (0)

/* This macro is provided for backward compatibility. */
#ifndef YY_LOCATION_PRINT
# define YY_LOCATION_PRINT(File, Loc) ((void) 0)
#endif


# define YY_SYMBOL_PRINT(Title, Type, Value, Location)                    \
do {                                                                      \
  if (yydebug)                                                            \
    {                                                                     \
      YYFPRINTF (stderr, "%s ", Title);                                   \
      yy_symbol_print (stderr,                                            \
                  Type, Value); \
      YYFPRINTF (stderr, "\n");                                           \
    }                                                                     \
} while (0)


/*-----------------------------------.
| Print this symbol's value on YYO.  |
`-----------------------------------*/

static void
yy_symbol_value_print (FILE *yyo, int yytype, YYSTYPE const * const yyvaluep)
{
  FILE *yyoutput = yyo;
  YYUSE (yyoutput);
  if (!yyvaluep)
    return;
# ifdef YYPRINT
  if (yytype < YYNTOKENS)
    YYPRINT (yyo, yytoknum[yytype], *yyvaluep);
# endif
  YYUSE (yytype);
}


/*---------------------------.
| Print this symbol on YYO.  |
`---------------------------*/

static void
yy_symbol_print (FILE *yyo, int yytype, YYSTYPE const * const yyvaluep)
{
  YYFPRINTF (yyo, "%s %s (",
             yytype < YYNTOKENS ? "token" : "nterm", yytname[yytype]);

  yy_symbol_value_print (yyo, yytype, yyvaluep);
  YYFPRINTF (yyo, ")");
}

/*------------------------------------------------------------------.
| yy_stack_print -- Print the state stack from its BOTTOM up to its |
| TOP (included).                                                   |
`------------------------------------------------------------------*/

static void
yy_stack_print (yytype_int16 *yybottom, yytype_int16 *yytop)
{
  YYFPRINTF (stderr, "Stack now");
  for (; yybottom <= yytop; yybottom++)
    {
      int yybot = *yybottom;
      YYFPRINTF (stderr, " %d", yybot);
    }
  YYFPRINTF (stderr, "\n");
}

# define YY_STACK_PRINT(Bottom, Top)                            \
do {                                                            \
  if (yydebug)                                                  \
    yy_stack_print ((Bottom), (Top));                           \
} while (0)


/*------------------------------------------------.
| Report that the YYRULE is going to be reduced.  |
`------------------------------------------------*/

static void
yy_reduce_print (yytype_int16 *yyssp, YYSTYPE *yyvsp, int yyrule)
{
  unsigned long yylno = yyrline[yyrule];
  int yynrhs = yyr2[yyrule];
  int yyi;
  YYFPRINTF (stderr, "Reducing stack by rule %d (line %lu):\n",
             yyrule - 1, yylno);
  /* The symbols being reduced.  */
  for (yyi = 0; yyi < yynrhs; yyi++)
    {
      YYFPRINTF (stderr, "   $%d = ", yyi + 1);
      yy_symbol_print (stderr,
                       yystos[yyssp[yyi + 1 - yynrhs]],
                       &yyvsp[(yyi + 1) - (yynrhs)]
                                              );
      YYFPRINTF (stderr, "\n");
    }
}

# define YY_REDUCE_PRINT(Rule)          \
do {                                    \
  if (yydebug)                          \
    yy_reduce_print (yyssp, yyvsp, Rule); \
} while (0)

/* Nonzero means print parse trace.  It is left uninitialized so that
   multiple parsers can coexist.  */
int yydebug;
#else /* !YYDEBUG */
# define YYDPRINTF(Args)
# define YY_SYMBOL_PRINT(Title, Type, Value, Location)
# define YY_STACK_PRINT(Bottom, Top)
# define YY_REDUCE_PRINT(Rule)
#endif /* !YYDEBUG */


/* YYINITDEPTH -- initial size of the parser's stacks.  */
#ifndef YYINITDEPTH
# define YYINITDEPTH 200
#endif

/* YYMAXDEPTH -- maximum size the stacks can grow to (effective only
   if the built-in stack extension method is used).

   Do not make this value too large; the results are undefined if
   YYSTACK_ALLOC_MAXIMUM < YYSTACK_BYTES (YYMAXDEPTH)
   evaluated with infinite-precision integer arithmetic.  */

#ifndef YYMAXDEPTH
# define YYMAXDEPTH 10000
#endif


#if YYERROR_VERBOSE

# ifndef yystrlen
#  if defined __GLIBC__ && defined _STRING_H
#   define yystrlen strlen
#  else
/* Return the length of YYSTR.  */
static YYSIZE_T
yystrlen (const char *yystr)
{
  YYSIZE_T yylen;
  for (yylen = 0; yystr[yylen]; yylen++)
    continue;
  return yylen;
}
#  endif
# endif

# ifndef yystpcpy
#  if defined __GLIBC__ && defined _STRING_H && defined _GNU_SOURCE
#   define yystpcpy stpcpy
#  else
/* Copy YYSRC to YYDEST, returning the address of the terminating '\0' in
   YYDEST.  */
static char *
yystpcpy (char *yydest, const char *yysrc)
{
  char *yyd = yydest;
  const char *yys = yysrc;

  while ((*yyd++ = *yys++) != '\0')
    continue;

  return yyd - 1;
}
#  endif
# endif

# ifndef yytnamerr
/* Copy to YYRES the contents of YYSTR after stripping away unnecessary
   quotes and backslashes, so that it's suitable for yyerror.  The
   heuristic is that double-quoting is unnecessary unless the string
   contains an apostrophe, a comma, or backslash (other than
   backslash-backslash).  YYSTR is taken from yytname.  If YYRES is
   null, do not copy; instead, return the length of what the result
   would have been.  */
static YYSIZE_T
yytnamerr (char *yyres, const char *yystr)
{
  if (*yystr == '"')
    {
      YYSIZE_T yyn = 0;
      char const *yyp = yystr;

      for (;;)
        switch (*++yyp)
          {
          case '\'':
          case ',':
            goto do_not_strip_quotes;

          case '\\':
            if (*++yyp != '\\')
              goto do_not_strip_quotes;
            else
              goto append;

          append:
          default:
            if (yyres)
              yyres[yyn] = *yyp;
            yyn++;
            break;

          case '"':
            if (yyres)
              yyres[yyn] = '\0';
            return yyn;
          }
    do_not_strip_quotes: ;
    }

  if (! yyres)
    return yystrlen (yystr);

  return (YYSIZE_T) (yystpcpy (yyres, yystr) - yyres);
}
# endif

/* Copy into *YYMSG, which is of size *YYMSG_ALLOC, an error message
   about the unexpected token YYTOKEN for the state stack whose top is
   YYSSP.

   Return 0 if *YYMSG was successfully written.  Return 1 if *YYMSG is
   not large enough to hold the message.  In that case, also set
   *YYMSG_ALLOC to the required number of bytes.  Return 2 if the
   required number of bytes is too large to store.  */
static int
yysyntax_error (YYSIZE_T *yymsg_alloc, char **yymsg,
                yytype_int16 *yyssp, int yytoken)
{
  YYSIZE_T yysize0 = yytnamerr (YY_NULLPTR, yytname[yytoken]);
  YYSIZE_T yysize = yysize0;
  enum { YYERROR_VERBOSE_ARGS_MAXIMUM = 5 };
  /* Internationalized format string. */
  const char *yyformat = YY_NULLPTR;
  /* Arguments of yyformat. */
  char const *yyarg[YYERROR_VERBOSE_ARGS_MAXIMUM];
  /* Number of reported tokens (one for the "unexpected", one per
     "expected"). */
  int yycount = 0;

  /* There are many possibilities here to consider:
     - If this state is a consistent state with a default action, then
       the only way this function was invoked is if the default action
       is an error action.  In that case, don't check for expected
       tokens because there are none.
     - The only way there can be no lookahead present (in yychar) is if
       this state is a consistent state with a default action.  Thus,
       detecting the absence of a lookahead is sufficient to determine
       that there is no unexpected or expected token to report.  In that
       case, just report a simple "syntax error".
     - Don't assume there isn't a lookahead just because this state is a
       consistent state with a default action.  There might have been a
       previous inconsistent state, consistent state with a non-default
       action, or user semantic action that manipulated yychar.
     - Of course, the expected token list depends on states to have
       correct lookahead information, and it depends on the parser not
       to perform extra reductions after fetching a lookahead from the
       scanner and before detecting a syntax error.  Thus, state merging
       (from LALR or IELR) and default reductions corrupt the expected
       token list.  However, the list is correct for canonical LR with
       one exception: it will still contain any token that will not be
       accepted due to an error action in a later state.
  */
  if (yytoken != YYEMPTY)
    {
      int yyn = yypact[*yyssp];
      yyarg[yycount++] = yytname[yytoken];
      if (!yypact_value_is_default (yyn))
        {
          /* Start YYX at -YYN if negative to avoid negative indexes in
             YYCHECK.  In other words, skip the first -YYN actions for
             this state because they are default actions.  */
          int yyxbegin = yyn < 0 ? -yyn : 0;
          /* Stay within bounds of both yycheck and yytname.  */
          int yychecklim = YYLAST - yyn + 1;
          int yyxend = yychecklim < YYNTOKENS ? yychecklim : YYNTOKENS;
          int yyx;

          for (yyx = yyxbegin; yyx < yyxend; ++yyx)
            if (yycheck[yyx + yyn] == yyx && yyx != YYTERROR
                && !yytable_value_is_error (yytable[yyx + yyn]))
              {
                if (yycount == YYERROR_VERBOSE_ARGS_MAXIMUM)
                  {
                    yycount = 1;
                    yysize = yysize0;
                    break;
                  }
                yyarg[yycount++] = yytname[yyx];
                {
                  YYSIZE_T yysize1 = yysize + yytnamerr (YY_NULLPTR, yytname[yyx]);
                  if (yysize <= yysize1 && yysize1 <= YYSTACK_ALLOC_MAXIMUM)
                    yysize = yysize1;
                  else
                    return 2;
                }
              }
        }
    }

  switch (yycount)
    {
# define YYCASE_(N, S)                      \
      case N:                               \
        yyformat = S;                       \
      break
    default: /* Avoid compiler warnings. */
      YYCASE_(0, YY_("syntax error"));
      YYCASE_(1, YY_("syntax error, unexpected %s"));
      YYCASE_(2, YY_("syntax error, unexpected %s, expecting %s"));
      YYCASE_(3, YY_("syntax error, unexpected %s, expecting %s or %s"));
      YYCASE_(4, YY_("syntax error, unexpected %s, expecting %s or %s or %s"));
      YYCASE_(5, YY_("syntax error, unexpected %s, expecting %s or %s or %s or %s"));
# undef YYCASE_
    }

  {
    YYSIZE_T yysize1 = yysize + yystrlen (yyformat);
    if (yysize <= yysize1 && yysize1 <= YYSTACK_ALLOC_MAXIMUM)
      yysize = yysize1;
    else
      return 2;
  }

  if (*yymsg_alloc < yysize)
    {
      *yymsg_alloc = 2 * yysize;
      if (! (yysize <= *yymsg_alloc
             && *yymsg_alloc <= YYSTACK_ALLOC_MAXIMUM))
        *yymsg_alloc = YYSTACK_ALLOC_MAXIMUM;
      return 1;
    }

  /* Avoid sprintf, as that infringes on the user's name space.
     Don't have undefined behavior even if the translation
     produced a string with the wrong number of "%s"s.  */
  {
    char *yyp = *yymsg;
    int yyi = 0;
    while ((*yyp = *yyformat) != '\0')
      if (*yyp == '%' && yyformat[1] == 's' && yyi < yycount)
        {
          yyp += yytnamerr (yyp, yyarg[yyi++]);
          yyformat += 2;
        }
      else
        {
          yyp++;
          yyformat++;
        }
  }
  return 0;
}
#endif /* YYERROR_VERBOSE */

/*-----------------------------------------------.
| Release the memory associated to this symbol.  |
`-----------------------------------------------*/

static void
yydestruct (const char *yymsg, int yytype, YYSTYPE *yyvaluep)
{
  YYUSE (yyvaluep);
  if (!yymsg)
    yymsg = "Deleting";
  YY_SYMBOL_PRINT (yymsg, yytype, yyvaluep, yylocationp);

  YY_IGNORE_MAYBE_UNINITIALIZED_BEGIN
  YYUSE (yytype);
  YY_IGNORE_MAYBE_UNINITIALIZED_END
}




/* The lookahead symbol.  */
int yychar;

/* The semantic value of the lookahead symbol.  */
YYSTYPE yylval;
/* Number of syntax errors so far.  */
int yynerrs;


/*----------.
| yyparse.  |
`----------*/

int
yyparse (void)
{
    int yystate;
    /* Number of tokens to shift before error messages enabled.  */
    int yyerrstatus;

    /* The stacks and their tools:
       'yyss': related to states.
       'yyvs': related to semantic values.

       Refer to the stacks through separate pointers, to allow yyoverflow
       to reallocate them elsewhere.  */

    /* The state stack.  */
    yytype_int16 yyssa[YYINITDEPTH];
    yytype_int16 *yyss;
    yytype_int16 *yyssp;

    /* The semantic value stack.  */
    YYSTYPE yyvsa[YYINITDEPTH];
    YYSTYPE *yyvs;
    YYSTYPE *yyvsp;

    YYSIZE_T yystacksize;

  int yyn;
  int yyresult;
  /* Lookahead token as an internal (translated) token number.  */
  int yytoken = 0;
  /* The variables used to return semantic value and location from the
     action routines.  */
  YYSTYPE yyval;

#if YYERROR_VERBOSE
  /* Buffer for error messages, and its allocated size.  */
  char yymsgbuf[128];
  char *yymsg = yymsgbuf;
  YYSIZE_T yymsg_alloc = sizeof yymsgbuf;
#endif

#define YYPOPSTACK(N)   (yyvsp -= (N), yyssp -= (N))

  /* The number of symbols on the RHS of the reduced rule.
     Keep to zero when no symbol should be popped.  */
  int yylen = 0;

  yyssp = yyss = yyssa;
  yyvsp = yyvs = yyvsa;
  yystacksize = YYINITDEPTH;

  YYDPRINTF ((stderr, "Starting parse\n"));

  yystate = 0;
  yyerrstatus = 0;
  yynerrs = 0;
  yychar = YYEMPTY; /* Cause a token to be read.  */
  goto yysetstate;


/*------------------------------------------------------------.
| yynewstate -- push a new state, which is found in yystate.  |
`------------------------------------------------------------*/
yynewstate:
  /* In all cases, when you get here, the value and location stacks
     have just been pushed.  So pushing a state here evens the stacks.  */
  yyssp++;


/*--------------------------------------------------------------------.
| yynewstate -- set current state (the top of the stack) to yystate.  |
`--------------------------------------------------------------------*/
yysetstate:
  *yyssp = (yytype_int16) yystate;

  if (yyss + yystacksize - 1 <= yyssp)
#if !defined yyoverflow && !defined YYSTACK_RELOCATE
    goto yyexhaustedlab;
#else
    {
      /* Get the current used size of the three stacks, in elements.  */
      YYSIZE_T yysize = (YYSIZE_T) (yyssp - yyss + 1);

# if defined yyoverflow
      {
        /* Give user a chance to reallocate the stack.  Use copies of
           these so that the &'s don't force the real ones into
           memory.  */
        YYSTYPE *yyvs1 = yyvs;
        yytype_int16 *yyss1 = yyss;

        /* Each stack pointer address is followed by the size of the
           data in use in that stack, in bytes.  This used to be a
           conditional around just the two extra args, but that might
           be undefined if yyoverflow is a macro.  */
        yyoverflow (YY_("memory exhausted"),
                    &yyss1, yysize * sizeof (*yyssp),
                    &yyvs1, yysize * sizeof (*yyvsp),
                    &yystacksize);
        yyss = yyss1;
        yyvs = yyvs1;
      }
# else /* defined YYSTACK_RELOCATE */
      /* Extend the stack our own way.  */
      if (YYMAXDEPTH <= yystacksize)
        goto yyexhaustedlab;
      yystacksize *= 2;
      if (YYMAXDEPTH < yystacksize)
        yystacksize = YYMAXDEPTH;

      {
        yytype_int16 *yyss1 = yyss;
        union yyalloc *yyptr =
          (union yyalloc *) YYSTACK_ALLOC (YYSTACK_BYTES (yystacksize));
        if (! yyptr)
          goto yyexhaustedlab;
        YYSTACK_RELOCATE (yyss_alloc, yyss);
        YYSTACK_RELOCATE (yyvs_alloc, yyvs);
# undef YYSTACK_RELOCATE
        if (yyss1 != yyssa)
          YYSTACK_FREE (yyss1);
      }
# endif

      yyssp = yyss + yysize - 1;
      yyvsp = yyvs + yysize - 1;

      YYDPRINTF ((stderr, "Stack size increased to %lu\n",
                  (unsigned long) yystacksize));

      if (yyss + yystacksize - 1 <= yyssp)
        YYABORT;
    }
#endif /* !defined yyoverflow && !defined YYSTACK_RELOCATE */

  YYDPRINTF ((stderr, "Entering state %d\n", yystate));

  if (yystate == YYFINAL)
    YYACCEPT;

  goto yybackup;


/*-----------.
| yybackup.  |
`-----------*/
yybackup:
  /* Do appropriate processing given the current state.  Read a
     lookahead token if we need one and don't already have one.  */

  /* First try to decide what to do without reference to lookahead token.  */
  yyn = yypact[yystate];
  if (yypact_value_is_default (yyn))
    goto yydefault;

  /* Not known => get a lookahead token if don't already have one.  */

  /* YYCHAR is either YYEMPTY or YYEOF or a valid lookahead symbol.  */
  if (yychar == YYEMPTY)
    {
      YYDPRINTF ((stderr, "Reading a token: "));
      yychar = yylex (yystate);
    }

  if (yychar <= YYEOF)
    {
      yychar = yytoken = YYEOF;
      YYDPRINTF ((stderr, "Now at end of input.\n"));
    }
  else
    {
      yytoken = YYTRANSLATE (yychar);
      YY_SYMBOL_PRINT ("Next token is", yytoken, &yylval, &yylloc);
    }

  /* If the proper action on seeing token YYTOKEN is to reduce or to
     detect an error, take that action.  */
  yyn += yytoken;
  if (yyn < 0 || YYLAST < yyn || yycheck[yyn] != yytoken)
    goto yydefault;
  yyn = yytable[yyn];
  if (yyn <= 0)
    {
      if (yytable_value_is_error (yyn))
        goto yyerrlab;
      yyn = -yyn;
      goto yyreduce;
    }

  /* Count tokens shifted since error; after three, turn off error
     status.  */
  if (yyerrstatus)
    yyerrstatus--;

  /* Shift the lookahead token.  */
  YY_SYMBOL_PRINT ("Shifting", yytoken, &yylval, &yylloc);

  /* Discard the shifted token.  */
  yychar = YYEMPTY;

  yystate = yyn;
  YY_IGNORE_MAYBE_UNINITIALIZED_BEGIN
  *++yyvsp = yylval;
  YY_IGNORE_MAYBE_UNINITIALIZED_END

  goto yynewstate;


/*-----------------------------------------------------------.
| yydefault -- do the default action for the current state.  |
`-----------------------------------------------------------*/
yydefault:
  yyn = yydefact[yystate];
  if (yyn == 0)
    goto yyerrlab;
  goto yyreduce;


/*-----------------------------.
| yyreduce -- do a reduction.  |
`-----------------------------*/
yyreduce:
  /* yyn is the number of a rule to reduce with.  */
  yylen = yyr2[yyn];

  /* If YYLEN is nonzero, implement the default value of the action:
     '$$ = $1'.

     Otherwise, the following line sets YYVAL to garbage.
     This behavior is undocumented and Bison
     users should not rely upon it.  Assigning to YYVAL
     unconditionally makes the parser a bit smaller, and it avoids a
     GCC warning that YYVAL may be used uninitialized.  */
  yyval = yyvsp[1-yylen];


  YY_REDUCE_PRINT (yyn);
  switch (yyn)
    {
        case 2:
#line 503 "sql.yacc" /* yacc.c:1652  */
    {
		if ((yyvsp[0].ptr)==0 && (yyvsp[-3].integer_val)>=0) {
   				if (A4GL_isyes(acl_getenv("A4GL_ERR_UPDNOWHERE"))) {
                                        yylineno=(yyvsp[-2].integer_val);
                                        a4gl_yyerror("UPDATE with no WHERE clause");
                                } else {
		 			A4GL_warn("UPDATE with no WHERE clause"); 
				}
		}
		(yyval.update_cmd)=(yyvsp[-1].update_cmd);
		(yyval.update_cmd)->table=strdup((yyvsp[-3].str));
		(yyval.update_cmd)->where_clause=(yyvsp[0].ptr);
		(yyval.update_cmd)->value_list=expand_slil((yyval.update_cmd)->value_list);

		if ((yyval.update_cmd)->column_list==0) {
			char colname[200];
			int idtype;
			int isize;
			int rval;
			rval = A4GLSQL_get_columns ((yyvsp[-3].str), colname, &idtype, &isize);
			if (rval) {
				(yyval.update_cmd)->column_list=generate_update_column_list_for((yyvsp[-3].str),  (yyval.update_cmd)->value_list);
			}
		}
	}
#line 3446 "y.tab.c" /* yacc.c:1652  */
    break;

  case 3:
#line 532 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.ptr)=0;
	}
#line 3454 "y.tab.c" /* yacc.c:1652  */
    break;

  case 4:
#line 535 "sql.yacc" /* yacc.c:1652  */
    { 
		if (A4GLSQLCV_check_requirement("NO_FOR_UPDATE"))  {
			a4gl_yyerror("Your database cannot seem to handle FOR UPDATE");
		} else {

		//rm_quotes($<str>2);
		// THIS IS HIGHLY DANGEROUS - NEVER SET DROP_WHERE_CURRENT_OF 
		// UNLESS YOU REALLY KNOW WHAT YOU ARE DOING!!!!
		if (A4GL_isyes(acl_getenv("DROP_WHERE_CURRENT_OF"))) {
			(yyval.ptr)=0;
		} else {
			(yyval.ptr)=A4GL_new_expr_simple_expr((yyvsp[0].ptr), ET_EXPR_WHERE_CURRENT_OF);
			A4GL_cursor_current((yyvsp[0].ptr));
		}
		add_feature("UPDATE_WHERE_CURRENT_OF");
		}
	}
#line 3476 "y.tab.c" /* yacc.c:1652  */
    break;

  case 5:
#line 552 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.ptr)=A4GL_new_select_list_item_expr((yyvsp[0].s_select_list_item));
	}
#line 3484 "y.tab.c" /* yacc.c:1652  */
    break;

  case 6:
#line 557 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.ptr)=0;
	}
#line 3492 "y.tab.c" /* yacc.c:1652  */
    break;

  case 7:
#line 560 "sql.yacc" /* yacc.c:1652  */
    { 
		if (A4GLSQLCV_check_requirement("NO_FOR_UPDATE"))  {
			a4gl_yyerror("Your database cannot seem to handle FOR UPDATE");
		} else {

		//rm_quotes($<str>2);
		// THIS IS HIGHLY DANGEROUS - NEVER SET DROP_WHERE_CURRENT_OF 
		// UNLESS YOU REALLY KNOW WHAT YOU ARE DOING!!!!
		if (A4GL_isyes(acl_getenv("DROP_WHERE_CURRENT_OF"))) {
				(yyval.ptr)=0;
		} else {
			(yyval.ptr)=A4GL_new_expr_simple_expr((yyvsp[0].ptr), ET_EXPR_WHERE_CURRENT_OF);
                        A4GL_cursor_current((yyvsp[0].ptr));
		}
		add_feature("DELETE_WHERE_CURRENT_OF");
		}
	}
#line 3514 "y.tab.c" /* yacc.c:1652  */
    break;

  case 8:
#line 577 "sql.yacc" /* yacc.c:1652  */
    {
		 (yyval.ptr)=A4GL_new_select_list_item_expr((yyvsp[0].s_select_list_item));
	}
#line 3522 "y.tab.c" /* yacc.c:1652  */
    break;

  case 9:
#line 583 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("UPDATE_COLUMNLIST_EQ_VALUELIST");
		(yyval.update_cmd)=malloc(sizeof(struct struct_update_cmd));
		(yyval.update_cmd)->connid=0;
		(yyval.update_cmd)->table=0;
		(yyval.update_cmd)->column_list=(yyvsp[-5].str_list);
		(yyval.update_cmd)->value_list=(yyvsp[-1].s_select_list_item_list);
		(yyval.update_cmd)->where_clause=0;
    }
#line 3536 "y.tab.c" /* yacc.c:1652  */
    break;

  case 10:
#line 592 "sql.yacc" /* yacc.c:1652  */
    {	
		(yyval.update_cmd)=malloc(sizeof(struct struct_update_cmd));
		(yyval.update_cmd)->connid=0;
		(yyval.update_cmd)->table=0;
		(yyval.update_cmd)->column_list=0; 		/* A column list of 0 means .* */
		(yyval.update_cmd)->value_list=(yyvsp[-1].s_select_list_item_list);
		(yyval.update_cmd)->where_clause=0;
		add_feature("UPDATE_SET_STAR");
    }
#line 3550 "y.tab.c" /* yacc.c:1652  */
    break;

  case 11:
#line 601 "sql.yacc" /* yacc.c:1652  */
    {	
		(yyval.update_cmd)=malloc(sizeof(struct struct_update_cmd));
		(yyval.update_cmd)->connid=0;
		(yyval.update_cmd)->table=0;
		(yyval.update_cmd)->column_list=0; 		/* A column list of 0 means .* */
		(yyval.update_cmd)->value_list=(yyvsp[-1].s_select_list_item_list);
		(yyval.update_cmd)->where_clause=0;
		 add_feature("UPDATE_SET_STAR");
    }
#line 3564 "y.tab.c" /* yacc.c:1652  */
    break;

  case 12:
#line 610 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.update_cmd)=(yyvsp[0].update_cmd);
		add_feature("UPDATE_COLUMN_EQ_VALUE_LIST");
    }
#line 3573 "y.tab.c" /* yacc.c:1652  */
    break;

  case 13:
#line 617 "sql.yacc" /* yacc.c:1652  */
    {
		char buff[200];
		SPRINTF1(buff,"%s.*", (yyvsp[0].str));
#ifdef SQLCOMPILER
		(yyval.sql_string)=strdup("IMPOSSIBLE") ;
#else
		(yyval.update_cmd)=malloc(sizeof(struct struct_update_cmd));
		(yyval.update_cmd)->connid=0;
		(yyval.update_cmd)->table=0;
		(yyval.update_cmd)->column_list=0; 		//* A column list of 0 means .* 
		(yyval.update_cmd)->value_list=(yyvsp[0].s_select_list_item_list);
		(yyval.update_cmd)->where_clause=0;

#endif
	}
#line 3593 "y.tab.c" /* yacc.c:1652  */
    break;

  case 14:
#line 632 "sql.yacc" /* yacc.c:1652  */
    {
		char buff[200];
		SPRINTF1(buff,"%s.*", (yyvsp[0].str));
#ifdef SQLCOMPILER
		(yyval.sql_string)=strdup("IMPOSSIBLE") ;
#else
		(yyval.update_cmd)=malloc(sizeof(struct struct_update_cmd));
		(yyval.update_cmd)->connid=0;
		(yyval.update_cmd)->table=0;
		(yyval.update_cmd)->column_list=0; 		//* A column list of 0 means .*
		(yyval.update_cmd)->value_list=(yyvsp[0].s_select_list_item_list);
		//$<update_cmd>$->value_list=make_select_list_item_list_from_variable_record(buff); 
		(yyval.update_cmd)->where_clause=0;
#endif
	}
#line 3613 "y.tab.c" /* yacc.c:1652  */
    break;

  case 15:
#line 687 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.update_cmd)=malloc(sizeof(struct_update_cmd));
		(yyval.update_cmd)->column_list=new_str_list((yyvsp[0].upd_pair)->column_name);
		(yyval.update_cmd)->value_list=0;
		(yyval.update_cmd)->where_clause=0;
		(yyval.update_cmd)->value_list=local_new_select_list_item_list((yyvsp[0].upd_pair)->value);
	}
#line 3625 "y.tab.c" /* yacc.c:1652  */
    break;

  case 16:
#line 694 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.update_cmd)=(yyvsp[-2].update_cmd);
		add_str_list((yyval.update_cmd)->column_list, (yyvsp[0].upd_pair)->column_name);
		local_add_select_list_item_list((yyval.update_cmd)->value_list, (yyvsp[0].upd_pair)->value);
	}
#line 3635 "y.tab.c" /* yacc.c:1652  */
    break;

  case 17:
#line 705 "sql.yacc" /* yacc.c:1652  */
    {
                strcpy((yyval.str),(yyvsp[0].str));
        }
#line 3643 "y.tab.c" /* yacc.c:1652  */
    break;

  case 18:
#line 708 "sql.yacc" /* yacc.c:1652  */
    {
                strcpy((yyval.str),(yyvsp[0].str));
        }
#line 3651 "y.tab.c" /* yacc.c:1652  */
    break;

  case 19:
#line 713 "sql.yacc" /* yacc.c:1652  */
    {
                struct ilist *i;
                i=&(yyvsp[0].int_list);
                if (strcmp((yyvsp[-1].str),"rowid")==0) { add_feature("ROWID"); }
                ADDMAP("Use Column",(yyvsp[-1].str));
                strcpy((yyval.str),A4GLSQLCV_make_substr(A4GL_confirm_colname(current_upd_table,(yyvsp[-1].str)), i->i0,i->i1,i->i2));
        }
#line 3663 "y.tab.c" /* yacc.c:1652  */
    break;

  case 20:
#line 720 "sql.yacc" /* yacc.c:1652  */
    {
                struct ilist *i;
                if (strcmp((yyvsp[-1].str),"rowid")==0) { add_feature("ROWID"); }
                if (A4GLSQLCV_check_requirement("NO_UPDATE_TABLE")) {
                        strcpy((yyval.str),(yyvsp[-1].str));
                } else {
                        if (A4GLSQLCV_check_requirement("OMIT_UPDATE_TABLE")) {
                                SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(current_upd_table,(yyvsp[-1].str)));
                        } else {
                                SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(A4GLSQLCV_ownerize_tablename(NULL,(yyvsp[-3].str)),(yyvsp[-1].str)));
                        }
                }

                ADDMAP("Use Column",(yyval.str));
                i=&(yyvsp[0].int_list);
                strcpy((yyval.str),A4GLSQLCV_make_substr((yyval.str),i->i0,i->i1,i->i2));
        }
#line 3685 "y.tab.c" /* yacc.c:1652  */
    break;

  case 21:
#line 737 "sql.yacc" /* yacc.c:1652  */
    {
                struct ilist *i;
                if (strcmp((yyvsp[-1].str),"rowid")==0) { add_feature("ROWID"); }
                if (A4GLSQLCV_check_requirement("NO_UPDATE_TABLE")) {
                        strcpy((yyval.str),(yyvsp[-1].str));
                } else {
                        if (A4GLSQLCV_check_requirement("OMIT_UPDATE_TABLE")) {
                                SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(current_upd_table,(yyvsp[-1].str)));
                        } else {
                                SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(A4GLSQLCV_ownerize_tablename((yyvsp[-5].str),(yyvsp[-3].str)),(yyvsp[-1].str)));
                        }
                }

                ADDMAP("Use Column",(yyval.str));
                i=&(yyvsp[0].int_list);
                strcpy((yyval.str),A4GLSQLCV_make_substr((yyval.str),i->i0,i->i1,i->i2));
        }
#line 3707 "y.tab.c" /* yacc.c:1652  */
    break;

  case 22:
#line 754 "sql.yacc" /* yacc.c:1652  */
    {
                if (A4GLSQLCV_check_requirement("NO_UPDATE_TABLE")) {
                        strcpy((yyval.str),"*");
                } else {
                if (A4GLSQLCV_check_requirement("OMIT_UPDATE_TABLE")) {
                        SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(current_upd_table,"*"));
                } else {
                        SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(A4GLSQLCV_ownerize_tablename(NULL,(yyvsp[-2].str)),"*"));
                }
                }

                ADDMAP("Use Column",(yyval.str));
        }
#line 3725 "y.tab.c" /* yacc.c:1652  */
    break;

  case 23:
#line 775 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.upd_pair)=malloc(sizeof(struct s_update_pair));
		(yyval.upd_pair)->column_name=acl_strdup((yyvsp[-2].str));
		(yyval.upd_pair)->value=(yyvsp[0].s_select_list_item);
	}
#line 3735 "y.tab.c" /* yacc.c:1652  */
    break;

  case 24:
#line 784 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.str_list)=new_str_list((yyvsp[0].str));
		}
#line 3743 "y.tab.c" /* yacc.c:1652  */
    break;

  case 25:
#line 787 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.str_list)=add_str_list((yyvsp[-2].str_list), (yyvsp[0].str));
		}
#line 3751 "y.tab.c" /* yacc.c:1652  */
    break;

  case 26:
#line 795 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));
	}
#line 3759 "y.tab.c" /* yacc.c:1652  */
    break;

  case 27:
#line 798 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 3767 "y.tab.c" /* yacc.c:1652  */
    break;

  case 28:
#line 806 "sql.yacc" /* yacc.c:1652  */
    {(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);}
#line 3773 "y.tab.c" /* yacc.c:1652  */
    break;

  case 29:
#line 807 "sql.yacc" /* yacc.c:1652  */
    {(yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_NULL); }
#line 3779 "y.tab.c" /* yacc.c:1652  */
    break;

  case 30:
#line 814 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[0].str)), NULL);}
#line 3785 "y.tab.c" /* yacc.c:1652  */
    break;

  case 31:
#line 817 "sql.yacc" /* yacc.c:1652  */
    {
			if (A4GLSQLCV_check_requirement("ADD_CASCADE")) {
				SPRINTF2((yyval.str), "%s %s CASCADE",(yyvsp[-1].str), (yyvsp[0].str));
			} else {
				SPRINTF2((yyval.str), "%s %s",(yyvsp[-1].str), (yyvsp[0].str));
			}
			add_feature("DROP_TABLE");
		}
#line 3798 "y.tab.c" /* yacc.c:1652  */
    break;

  case 32:
#line 825 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s %s ",(yyvsp[-1].str),(yyvsp[0].str));
			add_feature("DROP_VIEW");
}
#line 3806 "y.tab.c" /* yacc.c:1652  */
    break;

  case 33:
#line 828 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s %s",(yyvsp[-1].str),(yyvsp[0].str));
		if (strchr((yyvsp[0].str),'@') || strchr((yyvsp[0].str),':')) add_feature("DROP_INDEX_QUALIFIED_PATH");
			add_feature("DROP_INDEX");
}
#line 3815 "y.tab.c" /* yacc.c:1652  */
    break;

  case 34:
#line 832 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s %s",(yyvsp[-1].str),(yyvsp[0].str));
			add_feature("DROP_TRIGGER");
}
#line 3823 "y.tab.c" /* yacc.c:1652  */
    break;

  case 35:
#line 838 "sql.yacc" /* yacc.c:1652  */
    {(yyval.sql_string)=acl_strdup((yyvsp[0].str));}
#line 3829 "y.tab.c" /* yacc.c:1652  */
    break;

  case 36:
#line 839 "sql.yacc" /* yacc.c:1652  */
    {(yyval.sql_string)=(yyvsp[0].sql_string);}
#line 3835 "y.tab.c" /* yacc.c:1652  */
    break;

  case 37:
#line 843 "sql.yacc" /* yacc.c:1652  */
    {
                if (A4GLSQLCV_check_requirement ("ADD_WITH_OIDS")) {
                        (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[-5].str)),kw_space,acl_strdup((yyvsp[-4].str)),kw_space,kw_ob,(yyvsp[-2].sql_string),kw_cb,acl_strdup(" WITH OIDS "),acl_strdup((yyvsp[0].str)),NULL);
                } else {
                        (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[-5].str)),kw_space,acl_strdup((yyvsp[-4].str)),kw_space,kw_ob,(yyvsp[-2].sql_string),kw_cb,acl_strdup((yyvsp[0].str)),NULL);
                }

		add_feature("CREATE_TABLE");
	}
#line 3849 "y.tab.c" /* yacc.c:1652  */
    break;

  case 38:
#line 853 "sql.yacc" /* yacc.c:1652  */
    {
		char *tstr;
		tstr="";
		if (strlen((yyvsp[-2].str))) tstr=(yyvsp[-2].str);
		if (strlen((yyvsp[0].str))) tstr=(yyvsp[0].str);
		map_create_temp((yyvsp[-6].str),(yyvsp[-4].sql_string));
		(yyval.sql_string)=A4GLSQLCV_create_temp_table((yyvsp[-6].str),(yyvsp[-4].sql_string),tstr,(yyvsp[-1].str));
		add_feature("CREATE_TEMP_TABLE");
		acl_free((yyvsp[-4].sql_string));
	}
#line 3864 "y.tab.c" /* yacc.c:1652  */
    break;

  case 39:
#line 867 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 3870 "y.tab.c" /* yacc.c:1652  */
    break;

  case 40:
#line 868 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str));}
#line 3876 "y.tab.c" /* yacc.c:1652  */
    break;

  case 42:
#line 873 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s%s",(yyvsp[-1].str),(yyvsp[0].str)); }
#line 3882 "y.tab.c" /* yacc.c:1652  */
    break;

  case 43:
#line 878 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("CREATE_TABLE_IN");
                        if (A4GLSQLCV_check_requirement("OMIT_TABLE_IN")) {
                                strcpy((yyval.str),"");
			} else {
				SPRINTF1((yyval.str)," IN %s",(yyvsp[0].str));
			}
		}
#line 3895 "y.tab.c" /* yacc.c:1652  */
    break;

  case 44:
#line 886 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("CREATE_TABLE_WITH_EXTENT_SIZE");
                        if (A4GLSQLCV_check_requirement("OMIT_TABLE_EXTENTS")) {
                                strcpy((yyval.str),"");
			} else {
				SPRINTF1((yyval.str)," EXTENT SIZE %s",(yyvsp[0].str)); 
			}
	}
#line 3908 "y.tab.c" /* yacc.c:1652  */
    break;

  case 45:
#line 894 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("CREATE_TABLE_WITH_NEXT_EXTENT_SIZE");
                        if (A4GLSQLCV_check_requirement("OMIT_TABLE_EXTENTS")) {
                                strcpy((yyval.str),"");
			} else {
				SPRINTF1((yyval.str)," NEXT SIZE %s",(yyvsp[0].str)); 
			}
	}
#line 3921 "y.tab.c" /* yacc.c:1652  */
    break;

  case 46:
#line 902 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("CREATE_TABLE_LOCK_MODE"); 
                        if (A4GLSQLCV_check_requirement("OMIT_LOCK_MODE")) {
                                strcpy((yyval.str),"");
			} else {
				SPRINTF0((yyval.str)," LOCK MODE PAGE"); 
			}
	}
#line 3934 "y.tab.c" /* yacc.c:1652  */
    break;

  case 47:
#line 910 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("CREATE_TABLE_LOCK_MODE");
                        if (A4GLSQLCV_check_requirement("OMIT_LOCK_MODE")) {
                                strcpy((yyval.str),"");
			} else {
				SPRINTF0((yyval.str)," LOCK MODE ROW"); 
			}
	}
#line 3947 "y.tab.c" /* yacc.c:1652  */
    break;

  case 49:
#line 922 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 3953 "y.tab.c" /* yacc.c:1652  */
    break;

  case 50:
#line 922 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str));}
#line 3959 "y.tab.c" /* yacc.c:1652  */
    break;

  case 52:
#line 926 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s%s",(yyvsp[-1].str),(yyvsp[0].str));}
#line 3965 "y.tab.c" /* yacc.c:1652  */
    break;

  case 53:
#line 930 "sql.yacc" /* yacc.c:1652  */
    {
                        if (A4GLSQLCV_check_requirement("OMIT_INDEX_IN")) {
                                strcpy((yyval.str),"");
                        } else {
                                SPRINTF1((yyval.str)," IN %s",(yyvsp[0].str)); add_feature("INDEX_IN");
                        }
        }
#line 3977 "y.tab.c" /* yacc.c:1652  */
    break;

  case 54:
#line 937 "sql.yacc" /* yacc.c:1652  */
    {
                        if (A4GLSQLCV_check_requirement("OMIT_INDEX_FILLFACTOR")) {
                                strcpy((yyval.str),"");
                        } else {
                                SPRINTF1((yyval.str),"FILLFACTOR %s",(yyvsp[0].str)); add_feature("INDEX_FILLFACTOR");
                        }
        }
#line 3989 "y.tab.c" /* yacc.c:1652  */
    break;

  case 55:
#line 944 "sql.yacc" /* yacc.c:1652  */
    {
                        if (A4GLSQLCV_check_requirement("OMIT_INDEX_USING")) {
                                strcpy((yyval.str),"");
                        } else {
                                strcpy((yyval.str),"USING BTREE"); add_feature("INDEX_BTREE");
                        }
        }
#line 4001 "y.tab.c" /* yacc.c:1652  */
    break;

  case 56:
#line 951 "sql.yacc" /* yacc.c:1652  */
    {
                        if (A4GLSQLCV_check_requirement("OMIT_INDEX_USING")) {
                                strcpy((yyval.str),"");
                        } else {
                                strcpy((yyval.str),"USING RTREE"); add_feature("INDEX_RTREE");
                        }
        }
#line 4013 "y.tab.c" /* yacc.c:1652  */
    break;

  case 57:
#line 960 "sql.yacc" /* yacc.c:1652  */
    { strcpy(last_tmp_name,(yyvsp[0].str)); }
#line 4019 "y.tab.c" /* yacc.c:1652  */
    break;

  case 58:
#line 964 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF7((yyval.str),"CREATE UNIQUE INDEX %s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
		add_feature("CREATE_INDEX");
		add_feature("CREATE_INDEX_UNIQUE");
		if (strchr((yyvsp[-6].str),'@') || strchr((yyvsp[-6].str),':')) add_feature("CREATE_INDEX_QUALIFIED_PATH");
		if (strchr((yyvsp[-2].str),',')) { add_feature("CREATE_INDEX_COMPOSITE"); }
	
}
#line 4031 "y.tab.c" /* yacc.c:1652  */
    break;

  case 59:
#line 971 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_INDEX");
		add_feature("CREATE_INDEX_UNIQUE");
		add_feature("CLUSTER_INDEX");
		if (strchr((yyvsp[-6].str),'@') || strchr((yyvsp[-6].str),':')) add_feature("CREATE_INDEX_QUALIFIED_PATH");
		if (strchr((yyvsp[-2].str),',')) { add_feature("CREATE_INDEX_COMPOSITE"); }
		if (A4GLSQLCV_check_requirement("OMIT_INDEX_CLUSTER")) {
		SPRINTF7((yyval.str),"CREATE UNIQUE INDEX %s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
		} else {
		SPRINTF7((yyval.str),"CREATE UNIQUE CLUSTER INDEX %s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
		}
	}
#line 4048 "y.tab.c" /* yacc.c:1652  */
    break;

  case 60:
#line 983 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_INDEX");
		add_feature("CLUSTER_INDEX");
		if (strchr((yyvsp[-6].str),'@') || strchr((yyvsp[-6].str),':')) add_feature("CREATE_INDEX_QUALIFIED_PATH");
		if (strchr((yyvsp[-2].str),',')) { add_feature("CREATE_INDEX_COMPOSITE"); }
		if (A4GLSQLCV_check_requirement("OMIT_INDEX_CLUSTER")) {
			SPRINTF7((yyval.str),"CREATE INDEX %s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
		} else {
			SPRINTF7((yyval.str),"CREATE CLUSTER INDEX %s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
		}
	}
#line 4064 "y.tab.c" /* yacc.c:1652  */
    break;

  case 61:
#line 994 "sql.yacc" /* yacc.c:1652  */
    {
		if (strchr((yyvsp[-6].str),'@') || strchr((yyvsp[-6].str),':')) add_feature("CREATE_INDEX_QUALIFIED_PATH");
		if (strchr((yyvsp[-2].str),',')) { add_feature("CREATE_INDEX_COMPOSITE"); }
			add_feature("CREATE_INDEX");
			SPRINTF7((yyval.str)," CREATE INDEX %s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
	}
#line 4075 "y.tab.c" /* yacc.c:1652  */
    break;

  case 62:
#line 1000 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_DATABASE");
		a4gl_yyerror("You cannot create a database from within Aubit4gl - if the target database allows - prepare and execute it manually");
	}
#line 4084 "y.tab.c" /* yacc.c:1652  */
    break;

  case 63:
#line 1004 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("DROP_DATABASE");
		a4gl_yyerror("You cannot drop a database from within Aubit4gl - if the target database allows - prepare and execute it manually");
	}
#line 4093 "y.tab.c" /* yacc.c:1652  */
    break;

  case 64:
#line 1008 "sql.yacc" /* yacc.c:1652  */
    { 
		if (strchr((yyvsp[-2].str),'@') || strchr((yyvsp[-2].str),':')) add_feature("CREATE_SYNONYM_QUALIFIED_PATH");
			add_feature("CREATE_SYNONYM");
			SPRINTF3((yyval.str),"%s %s FOR %s",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[0].str)); 
	}
#line 4103 "y.tab.c" /* yacc.c:1652  */
    break;

  case 65:
#line 1013 "sql.yacc" /* yacc.c:1652  */
    { 
		add_feature("CREATE_AUDIT");
		SPRINTF2((yyval.str),"CREATE AUDIT FOR %s IN '%s'",(yyvsp[-2].str),A4GL_strip_quotes((yyvsp[0].str))); 
	}
#line 4112 "y.tab.c" /* yacc.c:1652  */
    break;

  case 66:
#line 1017 "sql.yacc" /* yacc.c:1652  */
    { 
		add_feature("DROP_AUDIT");
		SPRINTF1((yyval.str),"DROP AUDIT FOR %s",(yyvsp[0].str)); }
#line 4120 "y.tab.c" /* yacc.c:1652  */
    break;

  case 67:
#line 1020 "sql.yacc" /* yacc.c:1652  */
    { 
		if (strchr((yyvsp[0].str),'@') || strchr((yyvsp[0].str),':')) add_feature("DROP_SYNONYM_QUALIFIED_PATH");
		add_feature("DROP_SYNONYM");
		SPRINTF2((yyval.str),"%s %s",(yyvsp[-1].str),(yyvsp[0].str)); }
#line 4129 "y.tab.c" /* yacc.c:1652  */
    break;

  case 68:
#line 1024 "sql.yacc" /* yacc.c:1652  */
    { 
		add_feature("RECOVER_TABLE");
		SPRINTF1((yyval.str),"RECOVER TABLE %s",(yyvsp[0].str)); }
#line 4137 "y.tab.c" /* yacc.c:1652  */
    break;

  case 69:
#line 1027 "sql.yacc" /* yacc.c:1652  */
    { 
		add_feature("ROLLFORWARD_DATABASE");
		SPRINTF1((yyval.str),"ROLLFORWARD DATABASE %s",(yyvsp[0].str)); }
#line 4145 "y.tab.c" /* yacc.c:1652  */
    break;

  case 70:
#line 1034 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 4151 "y.tab.c" /* yacc.c:1652  */
    break;

  case 71:
#line 1035 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("SELECT_INTO_TEMP_WITH_NO_LOG");
		if (A4GLSQLCV_check_requirement("OMIT_NO_LOG")) {
			strcpy((yyval.str),"");
		} else {
			SPRINTF1((yyval.str)," %s ",(yyvsp[0].str));
		}
	}
#line 4164 "y.tab.c" /* yacc.c:1652  */
    break;

  case 72:
#line 1045 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=0;}
#line 4170 "y.tab.c" /* yacc.c:1652  */
    break;

  case 73:
#line 1046 "sql.yacc" /* yacc.c:1652  */
    { (yyval.integer_val)=1;}
#line 4176 "y.tab.c" /* yacc.c:1652  */
    break;

  case 75:
#line 1051 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s,%s",(yyvsp[-2].str),(yyvsp[0].str));}
#line 4182 "y.tab.c" /* yacc.c:1652  */
    break;

  case 76:
#line 1055 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_INDEX_ASC");
		strcpy((yyval.str),A4GL_confirm_colname(last_tmp_name,(yyvsp[-1].str)));
		if (A4GLSQLCV_check_requirement("OMIT_INDEX_ORDER")) {
			SPRINTF1((yyval.str),"%s",(yyvsp[-1].str));
		} else {
			SPRINTF1((yyval.str),"%s ASC",(yyvsp[-1].str));
		}
}
#line 4196 "y.tab.c" /* yacc.c:1652  */
    break;

  case 77:
#line 1064 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_INDEX_DESC");
		strcpy((yyval.str),A4GL_confirm_colname(last_tmp_name,(yyvsp[-1].str)));
		if (A4GLSQLCV_check_requirement("OMIT_INDEX_ORDER")) {
			SPRINTF1((yyval.str),"%s",(yyvsp[-1].str));
		} else {
			SPRINTF1((yyval.str),"%s DESC",(yyvsp[-1].str));
		}
}
#line 4210 "y.tab.c" /* yacc.c:1652  */
    break;

  case 78:
#line 1073 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str),A4GL_confirm_colname(last_tmp_name,(yyvsp[0].str)));
}
#line 4218 "y.tab.c" /* yacc.c:1652  */
    break;

  case 79:
#line 1080 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4226 "y.tab.c" /* yacc.c:1652  */
    break;

  case 80:
#line 1083 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-2].sql_string),kw_comma,strdup("\n"),(yyvsp[0].sql_string),NULL);
	}
#line 4234 "y.tab.c" /* yacc.c:1652  */
    break;

  case 81:
#line 1089 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(strdup("   "),(yyvsp[0].sql_string),NULL);
	}
#line 4242 "y.tab.c" /* yacc.c:1652  */
    break;

  case 82:
#line 1092 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(strdup("   "),(yyvsp[0].sql_string),NULL);
	}
#line 4250 "y.tab.c" /* yacc.c:1652  */
    break;

  case 83:
#line 1103 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE");
	(yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[-2].str)),kw_space,acl_strdup((yyvsp[-1].str)),kw_space,(yyvsp[0].sql_string),NULL);
	}
#line 4259 "y.tab.c" /* yacc.c:1652  */
    break;

  case 84:
#line 1107 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CLUSTER_INDEX");
		add_feature("ALTER_INDEX_CLUSTER");
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("ALTER INDEX "),acl_strdup((yyvsp[-1].str)),acl_strdup(" TO CLUSTER"),NULL);
		}
#line 4269 "y.tab.c" /* yacc.c:1652  */
    break;

  case 85:
#line 1112 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_INDEX_NOT_CLUSTER");
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("ALTER INDEX "),acl_strdup((yyvsp[-1].str)),acl_strdup(" TO NOT CLUSTER"),NULL);
		}
#line 4278 "y.tab.c" /* yacc.c:1652  */
    break;

  case 86:
#line 1119 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4286 "y.tab.c" /* yacc.c:1652  */
    break;

  case 87:
#line 1122 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-2].sql_string),kw_comma,(yyvsp[0].sql_string),NULL);
	}
#line 4294 "y.tab.c" /* yacc.c:1652  */
    break;

  case 88:
#line 1131 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4302 "y.tab.c" /* yacc.c:1652  */
    break;

  case 89:
#line 1134 "sql.yacc" /* yacc.c:1652  */
    {
	add_feature("ALTER_TABLE_DROP");
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 4311 "y.tab.c" /* yacc.c:1652  */
    break;

  case 90:
#line 1138 "sql.yacc" /* yacc.c:1652  */
    {
	add_feature("ALTER_TABLE_MODIFY");
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4320 "y.tab.c" /* yacc.c:1652  */
    break;

  case 91:
#line 1142 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_ADD_CONSTRAINT");
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 4329 "y.tab.c" /* yacc.c:1652  */
    break;

  case 92:
#line 1146 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_DROP_CONSTRAINT");
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 4338 "y.tab.c" /* yacc.c:1652  */
    break;

  case 93:
#line 1150 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_MODIFY_NEXT");
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 4347 "y.tab.c" /* yacc.c:1652  */
    break;

  case 94:
#line 1154 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_LOCK_MODE");
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 4356 "y.tab.c" /* yacc.c:1652  */
    break;

  case 95:
#line 1162 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_ADD");
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("ADD "),(yyvsp[0].sql_string),NULL);
	}
#line 4365 "y.tab.c" /* yacc.c:1652  */
    break;

  case 96:
#line 1166 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_ADD");
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("ADD "),kw_ob,(yyvsp[-1].sql_string),kw_cb,NULL);
	}
#line 4374 "y.tab.c" /* yacc.c:1652  */
    break;

  case 97:
#line 1174 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4382 "y.tab.c" /* yacc.c:1652  */
    break;

  case 98:
#line 1177 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ALTER_TABLE_ADD_BEFORE");
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-2].sql_string),acl_strdup(" BEFORE "),acl_strdup((yyvsp[0].str)),NULL);
	}
#line 4391 "y.tab.c" /* yacc.c:1652  */
    break;

  case 99:
#line 1184 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4399 "y.tab.c" /* yacc.c:1652  */
    break;

  case 100:
#line 1187 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-2].sql_string),kw_comma,(yyvsp[0].sql_string),NULL);
	}
#line 4407 "y.tab.c" /* yacc.c:1652  */
    break;

  case 101:
#line 1194 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF1((yyval.str),"DROP %s",(yyvsp[0].str));
	}
#line 4415 "y.tab.c" /* yacc.c:1652  */
    break;

  case 102:
#line 1197 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF1((yyval.str),"DROP (%s)",(yyvsp[-1].str));
	}
#line 4423 "y.tab.c" /* yacc.c:1652  */
    break;

  case 104:
#line 1205 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF2((yyval.str),"%s,%s",(yyvsp[-2].str),(yyvsp[0].str));
	}
#line 4431 "y.tab.c" /* yacc.c:1652  */
    break;

  case 106:
#line 1214 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("MODIFY "),(yyvsp[0].sql_string),NULL);
	}
#line 4439 "y.tab.c" /* yacc.c:1652  */
    break;

  case 107:
#line 1217 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("MODIFY "),kw_ob,(yyvsp[-1].sql_string),kw_cb,NULL);
	}
#line 4447 "y.tab.c" /* yacc.c:1652  */
    break;

  case 108:
#line 1223 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4455 "y.tab.c" /* yacc.c:1652  */
    break;

  case 109:
#line 1226 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-2].sql_string),kw_comma,(yyvsp[0].sql_string),NULL);
	}
#line 4463 "y.tab.c" /* yacc.c:1652  */
    break;

  case 110:
#line 1232 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 4471 "y.tab.c" /* yacc.c:1652  */
    break;

  case 111:
#line 1239 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"LOCK MODE (PAGE)");}
#line 4477 "y.tab.c" /* yacc.c:1652  */
    break;

  case 112:
#line 1240 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"LOCK MODE (ROW)");}
#line 4483 "y.tab.c" /* yacc.c:1652  */
    break;

  case 113:
#line 1244 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("DDL_NEXT_SIZE");
		SPRINTF1((yyval.str),"MODIFY NEXT SIZE %d",atoi((yyvsp[0].str)));
	}
#line 4492 "y.tab.c" /* yacc.c:1652  */
    break;

  case 114:
#line 1250 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("DDL_CONSTRAINT");
		SPRINTF2((yyval.str),"ADD CONSTRAINT %s%s",(yyvsp[-1].sql_string),(yyvsp[0].str));
	}
#line 4501 "y.tab.c" /* yacc.c:1652  */
    break;

  case 115:
#line 1254 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("ADD_CONSTRAINT");
		SPRINTF1((yyval.str),"ADD CONSTRAINT (%s)",(yyvsp[-1].sql_string));
	}
#line 4510 "y.tab.c" /* yacc.c:1652  */
    break;

  case 116:
#line 1261 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-1].sql_string),acl_strdup((yyvsp[0].str)),NULL);
}
#line 4518 "y.tab.c" /* yacc.c:1652  */
    break;

  case 117:
#line 1263 "sql.yacc" /* yacc.c:1652  */
    {
	(yyval.sql_string)=make_sql_string_and_free((yyvsp[-3].sql_string),kw_comma,(yyvsp[-1].sql_string),acl_strdup((yyvsp[0].str)), NULL);
}
#line 4526 "y.tab.c" /* yacc.c:1652  */
    break;

  case 118:
#line 1268 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");  }
#line 4532 "y.tab.c" /* yacc.c:1652  */
    break;

  case 119:
#line 1269 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str)," %s %s",(yyvsp[-1].str),(yyvsp[0].str)); add_feature("DDL_CONSTRAINT");  }
#line 4538 "y.tab.c" /* yacc.c:1652  */
    break;

  case 120:
#line 1274 "sql.yacc" /* yacc.c:1652  */
    { SPRINTF1((yyval.str),"DROP CONSTRAINT %s",(yyvsp[0].str)); add_feature("DROP_CONSTRAINT"); }
#line 4544 "y.tab.c" /* yacc.c:1652  */
    break;

  case 121:
#line 1275 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DROP_CONSTRAINT");
		SPRINTF1((yyval.str),"DROP CONSTRAINT (%s)",(yyvsp[-1].str));
	}
#line 4552 "y.tab.c" /* yacc.c:1652  */
    break;

  case 122:
#line 1281 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str));}
#line 4558 "y.tab.c" /* yacc.c:1652  */
    break;

  case 123:
#line 1282 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"%s,%s",(yyvsp[-2].str),(yyvsp[0].str));}
#line 4564 "y.tab.c" /* yacc.c:1652  */
    break;

  case 125:
#line 1296 "sql.yacc" /* yacc.c:1652  */
    {  add_feature("ROLLBACK_WORK"); }
#line 4570 "y.tab.c" /* yacc.c:1652  */
    break;

  case 126:
#line 1302 "sql.yacc" /* yacc.c:1652  */
    { insql=1;}
#line 4576 "y.tab.c" /* yacc.c:1652  */
    break;

  case 127:
#line 1302 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.insert_cmd)=(yyvsp[0].insert_cmd);
		(yyval.insert_cmd)->connid=0;
		(yyval.insert_cmd)->table=acl_strdup((yyvsp[-2].str));
		A4GL_set_associated_mem((yyval.insert_cmd), (yyval.insert_cmd)->table);
		(yyval.insert_cmd)->column_list=(yyvsp[-1].str_list);
	}
#line 4588 "y.tab.c" /* yacc.c:1652  */
    break;

  case 128:
#line 1311 "sql.yacc" /* yacc.c:1652  */
    {insql=1;}
#line 4594 "y.tab.c" /* yacc.c:1652  */
    break;

  case 129:
#line 1311 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.insert_cmd)=malloc(sizeof(struct_insert_cmd));
		(yyval.insert_cmd)->connid=0;
		(yyval.insert_cmd)->column_list=0;
		(yyval.insert_cmd)->table=0;
		(yyval.insert_cmd)->value_list=0;
		(yyval.insert_cmd)->subselect=0;
		(yyval.insert_cmd)->value_list= expand_slil((yyvsp[-1].s_select_list_item_list));
	}
#line 4608 "y.tab.c" /* yacc.c:1652  */
    break;

  case 130:
#line 1320 "sql.yacc" /* yacc.c:1652  */
    {
				if ((yyvsp[0].s_select)->sf==0) {
				        (yyvsp[0].s_select)->sf=acl_malloc2(sizeof(struct s_select_finish));
					(yyvsp[0].s_select)->sf->order_by=0;
					(yyvsp[0].s_select)->sf->into_temp=0;
					(yyvsp[0].s_select)->sf->nolog=0;
					(yyvsp[0].s_select)->sf->insert_into=0;
					A4GL_set_associated_mem((yyvsp[0].s_select), (yyvsp[0].s_select)->sf);
				}
				(yyvsp[0].s_select)->sf->insert_into=0;
		
        			map_select_stmt("SELECT",(yyvsp[0].s_select));
				add_feature("INSERT_INTO_SELECT_FROM");
	        (yyval.insert_cmd)=malloc(sizeof(struct_insert_cmd));
                (yyval.insert_cmd)->connid=0;
                (yyval.insert_cmd)->column_list=0;
                (yyval.insert_cmd)->table=0;
                (yyval.insert_cmd)->value_list=0;
                (yyval.insert_cmd)->subselect=(yyvsp[0].s_select);
	}
#line 4633 "y.tab.c" /* yacc.c:1652  */
    break;

  case 131:
#line 1345 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.str_list)=0;
	}
#line 4641 "y.tab.c" /* yacc.c:1652  */
    break;

  case 132:
#line 1348 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.str_list)=(yyvsp[-1].str_list);
			 add_feature("INSERT_COLUMNLIST_EQ_VALUELIST");
	}
#line 4650 "y.tab.c" /* yacc.c:1652  */
    break;

  case 133:
#line 1356 "sql.yacc" /* yacc.c:1652  */
    {
                        (yyval.str_list)=new_str_list((yyvsp[0].str));
	}
#line 4658 "y.tab.c" /* yacc.c:1652  */
    break;

  case 134:
#line 1359 "sql.yacc" /* yacc.c:1652  */
    {
                        (yyval.str_list)=add_str_list((yyvsp[-2].str_list), (yyvsp[0].str));
	}
#line 4666 "y.tab.c" /* yacc.c:1652  */
    break;

  case 135:
#line 1366 "sql.yacc" /* yacc.c:1652  */
    {	
			strcpy((yyval.str),(yyvsp[0].str));
	}
#line 4674 "y.tab.c" /* yacc.c:1652  */
    break;

  case 136:
#line 1369 "sql.yacc" /* yacc.c:1652  */
    { 
			/* with a table prefix - on an insert ? We'll just silently drop it... */
			strcpy((yyval.str),(yyvsp[0].str));
			A4GL_warn("Dropped table prefix from INSERT column name");
	}
#line 4684 "y.tab.c" /* yacc.c:1652  */
    break;

  case 137:
#line 1377 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));}
#line 4690 "y.tab.c" /* yacc.c:1652  */
    break;

  case 138:
#line 1378 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 4698 "y.tab.c" /* yacc.c:1652  */
    break;

  case 139:
#line 1384 "sql.yacc" /* yacc.c:1652  */
    {(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);}
#line 4704 "y.tab.c" /* yacc.c:1652  */
    break;

  case 140:
#line 1385 "sql.yacc" /* yacc.c:1652  */
    {(yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_NULL); }
#line 4710 "y.tab.c" /* yacc.c:1652  */
    break;

  case 141:
#line 1393 "sql.yacc" /* yacc.c:1652  */
    {

			if ((yyvsp[0].ptr)==0 && (yyvsp[-2].integer_val)>=0) { 
				if (A4GL_isyes(acl_getenv("A4GL_ERR_DELNOWHERE"))) {
					yylineno=(yyvsp[-2].integer_val);
					a4gl_yyerror("DELETE with no WHERE clause"); 
				} else {
					A4GL_warn("DELETE with no WHERE clause"); 
				}
			}
			add_feature("ANSI_DELETE");

			(yyval.delete_cmd)=malloc(sizeof(struct struct_delete_cmd));
			(yyval.delete_cmd)->connid=NULL;
			(yyval.delete_cmd)->table=acl_strdup((yyvsp[-1].str));
			(yyval.delete_cmd)->where_clause=(yyvsp[0].ptr);	
			A4GL_set_associated_mem((yyval.delete_cmd), (yyval.delete_cmd)->table);
			
		}
#line 4734 "y.tab.c" /* yacc.c:1652  */
    break;

  case 142:
#line 1415 "sql.yacc" /* yacc.c:1652  */
    { add_feature("BEGIN_WORK"); }
#line 4740 "y.tab.c" /* yacc.c:1652  */
    break;

  case 143:
#line 1419 "sql.yacc" /* yacc.c:1652  */
    { add_feature("COMMIT_WORK"); }
#line 4746 "y.tab.c" /* yacc.c:1652  */
    break;

  case 144:
#line 1424 "sql.yacc" /* yacc.c:1652  */
    {(yyval.e_boolean)=EB_FALSE;}
#line 4752 "y.tab.c" /* yacc.c:1652  */
    break;

  case 145:
#line 1425 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("DATABASE_EXCLUSIVE");
		{(yyval.e_boolean)=EB_TRUE;}
	}
#line 4761 "y.tab.c" /* yacc.c:1652  */
    break;

  case 146:
#line 1435 "sql.yacc" /* yacc.c:1652  */
    {
	char buff[256];
	(yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[0].str)),NULL);
	SPRINTF1(buff,"Warning: Informix specific SQL @ line %d\n",yylineno);
	ansi_violation(buff,1);
	}
#line 4772 "y.tab.c" /* yacc.c:1652  */
    break;

  case 147:
#line 1444 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("START_DATABASE_WITH_LOG_MODE_ANSI");
			sprintf((yyval.str),"START DATABASE %s WITH LOG IN %s MODE ANSI", (yyvsp[-3].str),(yyvsp[-1].str));
	}
#line 4781 "y.tab.c" /* yacc.c:1652  */
    break;

  case 148:
#line 1448 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("START_DATABASE_WITH_LOG");
			sprintf((yyval.str),"START DATABASE %s WITH LOG IN %s", (yyvsp[-2].str),(yyvsp[0].str));
	}
#line 4790 "y.tab.c" /* yacc.c:1652  */
    break;

  case 149:
#line 1453 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("SET_CONSTRAINTS_ALL_IMMEDIATE");
			SPRINTF1((yyval.str),"%s",(yyvsp[0].str)); 
	}
#line 4799 "y.tab.c" /* yacc.c:1652  */
    break;

  case 150:
#line 1457 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("SET_BUFFERED_LOG");
			SPRINTF1((yyval.str),"%s",(yyvsp[0].str)); 
	}
#line 4808 "y.tab.c" /* yacc.c:1652  */
    break;

  case 151:
#line 1461 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("SET_LOG");
			SPRINTF1((yyval.str),"%s",(yyvsp[0].str)); 
	}
#line 4817 "y.tab.c" /* yacc.c:1652  */
    break;

  case 152:
#line 1465 "sql.yacc" /* yacc.c:1652  */
    {
			SPRINTF2((yyval.str),"%s %s",(yyvsp[-1].str),(yyvsp[0].str)); add_feature("UPDATE_STATISTICS_TABLE");
	}
#line 4825 "y.tab.c" /* yacc.c:1652  */
    break;

  case 153:
#line 1468 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("UPDATE_STATISTICS");
			SPRINTF1((yyval.str),"%s",(yyvsp[0].str)); 
	}
#line 4834 "y.tab.c" /* yacc.c:1652  */
    break;

  case 154:
#line 1475 "sql.yacc" /* yacc.c:1652  */
    { (yyval.integer_val)=1; 
#ifndef  SQLCOMPILER
				set_cmdlineno(token_read_on_line);
#endif

}
#line 4845 "y.tab.c" /* yacc.c:1652  */
    break;

  case 155:
#line 1481 "sql.yacc" /* yacc.c:1652  */
    { (yyval.integer_val)=-1; 
#ifndef  SQLCOMPILER
set_cmdlineno(token_read_on_line);
#endif
}
#line 4855 "y.tab.c" /* yacc.c:1652  */
    break;

  case 156:
#line 1486 "sql.yacc" /* yacc.c:1652  */
    { (yyval.integer_val)=0; 
#ifndef  SQLCOMPILER
set_cmdlineno(token_read_on_line);
#endif
}
#line 4865 "y.tab.c" /* yacc.c:1652  */
    break;

  case 157:
#line 1494 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4871 "y.tab.c" /* yacc.c:1652  */
    break;

  case 158:
#line 1495 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4877 "y.tab.c" /* yacc.c:1652  */
    break;

  case 159:
#line 1496 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4883 "y.tab.c" /* yacc.c:1652  */
    break;

  case 160:
#line 1497 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4889 "y.tab.c" /* yacc.c:1652  */
    break;

  case 161:
#line 1498 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4895 "y.tab.c" /* yacc.c:1652  */
    break;

  case 162:
#line 1499 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4901 "y.tab.c" /* yacc.c:1652  */
    break;

  case 163:
#line 1500 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=(yyvsp[0].sql_string); }
#line 4907 "y.tab.c" /* yacc.c:1652  */
    break;

  case 164:
#line 1508 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF7((yyval.str),"%s %s %s %s %s %s %s",(yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));  add_feature("GRANT"); }
#line 4913 "y.tab.c" /* yacc.c:1652  */
    break;

  case 165:
#line 1509 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF6((yyval.str),"%s %s %s %s %s %s",(yyvsp[-5].str),(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));  add_feature("REVOKE"); }
#line 4919 "y.tab.c" /* yacc.c:1652  */
    break;

  case 166:
#line 1510 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF4((yyval.str),"%s %s %s %s ",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str)); add_feature("GRANT"); }
#line 4925 "y.tab.c" /* yacc.c:1652  */
    break;

  case 167:
#line 1511 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF4((yyval.str),"%s %s %s %s ",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));  add_feature("REVOKE"); }
#line 4931 "y.tab.c" /* yacc.c:1652  */
    break;

  case 171:
#line 1521 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 4937 "y.tab.c" /* yacc.c:1652  */
    break;

  case 172:
#line 1522 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," %s ",(yyvsp[0].str));}
#line 4943 "y.tab.c" /* yacc.c:1652  */
    break;

  case 173:
#line 1523 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str)," %s %s",(yyvsp[-1].str),(yyvsp[0].str));}
#line 4949 "y.tab.c" /* yacc.c:1652  */
    break;

  case 174:
#line 1527 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," %s ",(yyvsp[0].str));}
#line 4955 "y.tab.c" /* yacc.c:1652  */
    break;

  case 175:
#line 1528 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," %s ",(yyvsp[0].str));}
#line 4961 "y.tab.c" /* yacc.c:1652  */
    break;

  case 178:
#line 1535 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 4967 "y.tab.c" /* yacc.c:1652  */
    break;

  case 179:
#line 1538 "sql.yacc" /* yacc.c:1652  */
    {
		if (A4GLSQLCV_check_requirement("SIMPLE_GRANT_SELECT"))  {
			SPRINTF0((yyval.str)," SELECT");
		} else {
			SPRINTF2((yyval.str)," %s %s",(yyvsp[-1].str),(yyvsp[0].str));
		}
	}
#line 4979 "y.tab.c" /* yacc.c:1652  */
    break;

  case 182:
#line 1547 "sql.yacc" /* yacc.c:1652  */
    {
		if (A4GLSQLCV_check_requirement("SIMPLE_GRANT_UPDATE"))  {
			SPRINTF0((yyval.str)," UPDATE");
		} else {
			SPRINTF2((yyval.str)," %s %s",(yyvsp[-1].str),(yyvsp[0].str));
		}
	}
#line 4991 "y.tab.c" /* yacc.c:1652  */
    break;

  case 185:
#line 1558 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 4997 "y.tab.c" /* yacc.c:1652  */
    break;

  case 186:
#line 1560 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5003 "y.tab.c" /* yacc.c:1652  */
    break;

  case 188:
#line 1566 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5009 "y.tab.c" /* yacc.c:1652  */
    break;

  case 190:
#line 1572 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5015 "y.tab.c" /* yacc.c:1652  */
    break;

  case 193:
#line 1582 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_VIEW_AS_SELECT");
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[-5].str)),kw_space,acl_strdup((yyvsp[-4].str)),kw_space,acl_strdup((yyvsp[-3].str)),kw_space,acl_strdup((yyvsp[-2].str)),kw_space,(yyvsp[-1].sql_string),kw_space,acl_strdup((yyvsp[0].str)),NULL);
	
}
#line 5025 "y.tab.c" /* yacc.c:1652  */
    break;

  case 194:
#line 1589 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5031 "y.tab.c" /* yacc.c:1652  */
    break;

  case 195:
#line 1591 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5037 "y.tab.c" /* yacc.c:1652  */
    break;

  case 197:
#line 1597 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5043 "y.tab.c" /* yacc.c:1652  */
    break;

  case 198:
#line 1600 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5049 "y.tab.c" /* yacc.c:1652  */
    break;

  case 199:
#line 1601 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_VIEW_SELECT_WITH_CHECK");
	}
#line 5057 "y.tab.c" /* yacc.c:1652  */
    break;

  case 200:
#line 1608 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(strdup("CHECK ("),(yyvsp[-1].sql_string),kw_cb,NULL);
		add_feature("DDL_CHECK");
	}
#line 5066 "y.tab.c" /* yacc.c:1652  */
    break;

  case 201:
#line 1617 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF5((yyval.str)," %s %s %s %s %s",(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
	add_feature("DDL_FOREIGN_KEY");
}
#line 5074 "y.tab.c" /* yacc.c:1652  */
    break;

  case 202:
#line 1624 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str)," %s %s",(yyvsp[-1].str),(yyvsp[0].str));
add_feature("DDL_REFERENCES");
}
#line 5082 "y.tab.c" /* yacc.c:1652  */
    break;

  case 205:
#line 1636 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF4((yyval.str)," %s %s %s %s",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5088 "y.tab.c" /* yacc.c:1652  */
    break;

  case 207:
#line 1642 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5094 "y.tab.c" /* yacc.c:1652  */
    break;

  case 208:
#line 1647 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF4((yyval.str)," UNIQUE %s %s %s %s",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
add_feature("DDL_UNIQUE");
	}
#line 5103 "y.tab.c" /* yacc.c:1652  */
    break;

  case 209:
#line 1651 "sql.yacc" /* yacc.c:1652  */
    {
		ansi_violation("Use UNIQUE not DISTINCT",0);
		SPRINTF4((yyval.str)," UNIQUE %s %s %s %s",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
add_feature("DDL_DISTINCT");
	}
#line 5113 "y.tab.c" /* yacc.c:1652  */
    break;

  case 210:
#line 1657 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF5((yyval.str)," %s %s %s %s %s",(yyvsp[-4].str),(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));
add_feature("DDL_PRIMARY_KEY");
}
#line 5121 "y.tab.c" /* yacc.c:1652  */
    break;

  case 212:
#line 1665 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str)," %s %s %s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5127 "y.tab.c" /* yacc.c:1652  */
    break;

  case 213:
#line 1670 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 5135 "y.tab.c" /* yacc.c:1652  */
    break;

  case 214:
#line 1673 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 5143 "y.tab.c" /* yacc.c:1652  */
    break;

  case 215:
#line 1676 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 5151 "y.tab.c" /* yacc.c:1652  */
    break;

  case 216:
#line 1683 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str)," %s %s",(yyvsp[-1].str),(yyvsp[0].str)); add_feature("DDL_DEFAULT_VALUE"); }
#line 5157 "y.tab.c" /* yacc.c:1652  */
    break;

  case 217:
#line 1684 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," DEFAULT %s", A4GLSQLCV_get_sqlconst("USER")); add_feature("DDL_DEFAULT_VALUE"); }
#line 5163 "y.tab.c" /* yacc.c:1652  */
    break;

  case 218:
#line 1685 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," DEFAULT %s", A4GLSQLCV_get_sqlconst("TODAY")); add_feature("DDL_DEFAULT_VALUE"); }
#line 5169 "y.tab.c" /* yacc.c:1652  */
    break;

  case 219:
#line 1686 "sql.yacc" /* yacc.c:1652  */
    { SPRINTF1((yyval.str)," %s",(yyvsp[0].str)); add_feature("DDL_DEFAULT_VALUE"); }
#line 5175 "y.tab.c" /* yacc.c:1652  */
    break;

  case 220:
#line 1692 "sql.yacc" /* yacc.c:1652  */
    {

#ifdef DEBUG
			A4GL_debug("Str1:%s",(yyvsp[-3].str));
			A4GL_debug("Str2:%s",(yyvsp[-2].str));
			A4GL_debug("Str3:%s",(yyvsp[-1].str));
			A4GL_debug("Str4:%s",(yyvsp[0].sql_string));
#endif

                (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[-3].str)),kw_space,acl_strdup((yyvsp[-2].str)),NULL);
                if (strlen((yyvsp[-1].str))) {
                        (yyval.sql_string)=make_sql_string_and_free((yyval.sql_string), kw_space,acl_strdup((yyvsp[-1].str)),NULL);
                }
                if (strlen((yyvsp[0].sql_string))) {
                        (yyval.sql_string)=make_sql_string_and_free((yyval.sql_string), kw_space,acl_strdup((yyvsp[0].sql_string)),NULL);
                } else {
			free((yyvsp[0].sql_string));
		}


	}
#line 5201 "y.tab.c" /* yacc.c:1652  */
    break;

  case 221:
#line 1715 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5207 "y.tab.c" /* yacc.c:1652  */
    break;

  case 223:
#line 1719 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=acl_strdup("");
	}
#line 5215 "y.tab.c" /* yacc.c:1652  */
    break;

  case 224:
#line 1721 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 5223 "y.tab.c" /* yacc.c:1652  */
    break;

  case 225:
#line 1728 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 5231 "y.tab.c" /* yacc.c:1652  */
    break;

  case 226:
#line 1731 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-1].sql_string),kw_space,(yyvsp[0].sql_string),NULL);
	}
#line 5239 "y.tab.c" /* yacc.c:1652  */
    break;

  case 227:
#line 1737 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-1].sql_string),acl_strdup((yyvsp[0].str)),NULL);
	}
#line 5247 "y.tab.c" /* yacc.c:1652  */
    break;

  case 228:
#line 1745 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF1((yyval.str)," %s ",(yyvsp[0].str));
		(yyval.sql_string)=acl_strdup((yyval.str));
		add_feature("DDL_NOT_NULL");
	}
#line 5257 "y.tab.c" /* yacc.c:1652  */
    break;

  case 229:
#line 1750 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF0((yyval.str)," NOT NULL UNIQUE ");
		(yyval.sql_string)=acl_strdup((yyval.str));
		add_feature("DDL_NOT_NULL");
		add_feature("DDL_UNIQUE");
	}
#line 5268 "y.tab.c" /* yacc.c:1652  */
    break;

  case 230:
#line 1756 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF0((yyval.str)," UNIQUE ");
		(yyval.sql_string)=acl_strdup((yyval.str));
		add_feature("DDL_UNIQUE");
	}
#line 5278 "y.tab.c" /* yacc.c:1652  */
    break;

  case 231:
#line 1761 "sql.yacc" /* yacc.c:1652  */
    {
		ansi_violation("Use UNIQUE not DISTINCT",0);
		SPRINTF0((yyval.str)," UNIQUE ");
		(yyval.sql_string)=acl_strdup((yyval.str));
		add_feature("DDL_DISTINCT");
	}
#line 5289 "y.tab.c" /* yacc.c:1652  */
    break;

  case 232:
#line 1767 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 5297 "y.tab.c" /* yacc.c:1652  */
    break;

  case 233:
#line 1770 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup("CHECK ("),(yyvsp[-1].sql_string),kw_cb,NULL);
		add_feature("DDL_CHECK");
		
	}
#line 5307 "y.tab.c" /* yacc.c:1652  */
    break;

  case 234:
#line 1775 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free(acl_strdup(" PRIMARY KEY "),NULL);
		add_feature("DDL_PRIMARY_KEY");
	}
#line 5316 "y.tab.c" /* yacc.c:1652  */
    break;

  case 235:
#line 1784 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("CREATE_SCHEMA");

(yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[-2].str)),kw_space,acl_strdup((yyvsp[-1].str)),kw_space,acl_strdup((yyvsp[0].str)),NULL);
}
#line 5326 "y.tab.c" /* yacc.c:1652  */
    break;

  case 236:
#line 1793 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," %s",(yyvsp[0].str));}
#line 5332 "y.tab.c" /* yacc.c:1652  */
    break;

  case 239:
#line 1802 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=make_sql_string_and_free((yyvsp[-1].sql_string),kw_space,(yyvsp[0].sql_string),NULL);
	}
#line 5340 "y.tab.c" /* yacc.c:1652  */
    break;

  case 240:
#line 1808 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=(yyvsp[0].sql_string);
	}
#line 5348 "y.tab.c" /* yacc.c:1652  */
    break;

  case 241:
#line 1811 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=acl_strdup((yyvsp[0].str));
	}
#line 5356 "y.tab.c" /* yacc.c:1652  */
    break;

  case 242:
#line 1822 "sql.yacc" /* yacc.c:1652  */
    {
		 add_feature("HAVING"); 
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5365 "y.tab.c" /* yacc.c:1652  */
    break;

  case 243:
#line 1831 "sql.yacc" /* yacc.c:1652  */
    {
		 (yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5373 "y.tab.c" /* yacc.c:1652  */
    break;

  case 244:
#line 1838 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.u_table)=(yyvsp[0].u_table);
	}
#line 5381 "y.tab.c" /* yacc.c:1652  */
    break;

  case 245:
#line 1844 "sql.yacc" /* yacc.c:1652  */
    {(yyval.u_table)=(yyvsp[0].u_table);}
#line 5387 "y.tab.c" /* yacc.c:1652  */
    break;

  case 246:
#line 1845 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.u_table)=A4GLSQLPARSE_append_tablename((yyvsp[-2].u_table),(yyvsp[0].u_table),E_OUTER_NONE,NULL);
	}
#line 5395 "y.tab.c" /* yacc.c:1652  */
    break;

  case 247:
#line 1848 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.u_table)=A4GLSQLPARSE_append_tablename((yyvsp[-3].u_table),(yyvsp[0].u_table),E_OUTER_NORMAL,NULL);
		A4GL_warn("OUTER join *may* not be portable to non-informix database");
		add_feature("SELECT_OUTER");
	}
#line 5405 "y.tab.c" /* yacc.c:1652  */
    break;

  case 248:
#line 1853 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.u_table)=A4GLSQLPARSE_append_tablename((yyvsp[-5].u_table),(yyvsp[-1].u_table),E_OUTER_NORMAL,NULL);
		A4GL_warn("OUTER join *may* not be portable to non-informix database");
		add_feature("SELECT_OUTER");
	}
#line 5415 "y.tab.c" /* yacc.c:1652  */
    break;

  case 249:
#line 1864 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.u_table)=A4GLSQLPARSE_append_tablename((yyvsp[-4].u_table),(yyvsp[-2].u_table),E_OUTER_LEFT_OUTER, (yyvsp[0].s_select_list_item));
		add_feature("SELECT_OUTER");
	}
#line 5424 "y.tab.c" /* yacc.c:1652  */
    break;

  case 250:
#line 1868 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.u_table)=A4GLSQLPARSE_append_tablename((yyvsp[-4].u_table),(yyvsp[-2].u_table),E_INNER, (yyvsp[0].s_select_list_item));
		add_feature("SELECT_INNER");
	}
#line 5433 "y.tab.c" /* yacc.c:1652  */
    break;

  case 252:
#line 1876 "sql.yacc" /* yacc.c:1652  */
    {(yyval.u_table)=(yyvsp[-1].u_table);}
#line 5439 "y.tab.c" /* yacc.c:1652  */
    break;

  case 253:
#line 1880 "sql.yacc" /* yacc.c:1652  */
    { 
			//A4GL_add_crud("SELECT",$<str>1);
			(yyval.u_table)=A4GLSQLPARSE_new_tablename((yyvsp[0].str),NULL);
	}
#line 5448 "y.tab.c" /* yacc.c:1652  */
    break;

  case 254:
#line 1884 "sql.yacc" /* yacc.c:1652  */
    { 
			//A4GL_add_crud("SELECT",$<str>1);
			(yyval.u_table)=A4GLSQLPARSE_new_tablename((yyvsp[-1].str),(yyvsp[0].str));
	}
#line 5457 "y.tab.c" /* yacc.c:1652  */
    break;

  case 255:
#line 1888 "sql.yacc" /* yacc.c:1652  */
    { 
			//A4GL_add_crud("SELECT",$<str>1);
			(yyval.u_table)=A4GLSQLPARSE_new_tablename((yyvsp[-2].str),(yyvsp[0].str));
	}
#line 5466 "y.tab.c" /* yacc.c:1652  */
    break;

  case 256:
#line 1895 "sql.yacc" /* yacc.c:1652  */
    {
			/* No from or where etc.. */
			/* eg.. select user ; */
			(yyval.s_select)=new_empty_select();
		}
#line 5476 "y.tab.c" /* yacc.c:1652  */
    break;

  case 257:
#line 1900 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=(yyvsp[0].s_select);
		(yyval.s_select)->first=(yyvsp[-1].u_table);
			A4GL_set_associated_mem( (yyval.s_select), (yyval.s_select)->first);
}
#line 5486 "y.tab.c" /* yacc.c:1652  */
    break;

  case 258:
#line 1908 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=(yyvsp[0].s_select);
	}
#line 5494 "y.tab.c" /* yacc.c:1652  */
    break;

  case 259:
#line 1911 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=(yyvsp[0].s_select);
		(yyval.s_select)->where_clause=(yyvsp[-1].s_select_list_item);
	}
#line 5503 "y.tab.c" /* yacc.c:1652  */
    break;

  case 260:
#line 1917 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=new_empty_select();
	}
#line 5511 "y.tab.c" /* yacc.c:1652  */
    break;

  case 261:
#line 1920 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=new_empty_select();
		(yyval.s_select)->group_by=(yyvsp[0].s_select_list_item_list);
		(yyval.s_select)->having=0;
	}
#line 5521 "y.tab.c" /* yacc.c:1652  */
    break;

  case 262:
#line 1925 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=new_empty_select();
		(yyval.s_select)->group_by=(yyvsp[-1].s_select_list_item_list);
		(yyval.s_select)->having=(yyvsp[0].s_select_list_item);
	}
#line 5531 "y.tab.c" /* yacc.c:1652  */
    break;

  case 263:
#line 1930 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=new_empty_select();
		(yyval.s_select)->group_by=0;
		(yyval.s_select)->having=(yyvsp[0].s_select_list_item);

	}
#line 5542 "y.tab.c" /* yacc.c:1652  */
    break;

  case 264:
#line 1943 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5550 "y.tab.c" /* yacc.c:1652  */
    break;

  case 265:
#line 1946 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_op_expr((yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item)," OR ");
	}
#line 5558 "y.tab.c" /* yacc.c:1652  */
    break;

  case 266:
#line 1952 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5566 "y.tab.c" /* yacc.c:1652  */
    break;

  case 267:
#line 1955 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_op_expr((yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item)," AND ");
	}
#line 5574 "y.tab.c" /* yacc.c:1652  */
    break;

  case 268:
#line 1961 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5582 "y.tab.c" /* yacc.c:1652  */
    break;

  case 269:
#line 1964 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_NOT,(yyvsp[0].s_select_list_item));
	}
#line 5590 "y.tab.c" /* yacc.c:1652  */
    break;

  case 270:
#line 1970 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5598 "y.tab.c" /* yacc.c:1652  */
    break;

  case 271:
#line 1973 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_BRACKET_EXPR,(yyvsp[-1].s_select_list_item));
	}
#line 5606 "y.tab.c" /* yacc.c:1652  */
    break;

  case 272:
#line 1980 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_sq(E_SQE_EXISTS, (yyvsp[0].s_select_list_item));
		add_feature("WHERE_EXISTS");
	}
#line 5615 "y.tab.c" /* yacc.c:1652  */
    break;

  case 273:
#line 1984 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_sq(E_SQE_NOT_EXISTS, (yyvsp[0].s_select_list_item));
		add_feature("WHERE_EXISTS");
	}
#line 5624 "y.tab.c" /* yacc.c:1652  */
    break;

  case 274:
#line 1995 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5630 "y.tab.c" /* yacc.c:1652  */
    break;

  case 275:
#line 1995 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," ESCAPE %s",(yyvsp[0].str));add_feature("WHERE_MATCHES_ESCAPE");}
#line 5636 "y.tab.c" /* yacc.c:1652  */
    break;

  case 276:
#line 1996 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5642 "y.tab.c" /* yacc.c:1652  */
    break;

  case 277:
#line 1996 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," ESCAPE %s",(yyvsp[0].str));add_feature("WHERE_ILIKE_ESCAPE");}
#line 5648 "y.tab.c" /* yacc.c:1652  */
    break;

  case 278:
#line 1997 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5654 "y.tab.c" /* yacc.c:1652  */
    break;

  case 279:
#line 1997 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str)," ESCAPE %s",(yyvsp[0].str));add_feature("WHERE_LIKE_ESCAPE");}
#line 5660 "y.tab.c" /* yacc.c:1652  */
    break;

  case 280:
#line 2000 "sql.yacc" /* yacc.c:1652  */
    {
		 (yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5668 "y.tab.c" /* yacc.c:1652  */
    break;

  case 282:
#line 2010 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5674 "y.tab.c" /* yacc.c:1652  */
    break;

  case 283:
#line 2011 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str)," NOT ");}
#line 5680 "y.tab.c" /* yacc.c:1652  */
    break;

  case 284:
#line 2016 "sql.yacc" /* yacc.c:1652  */
    { 
		if (strlen((yyvsp[-1].str))==0) {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_ISNULL,(yyvsp[-2].s_select_list_item));
		} else {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_ISNOTNULL,(yyvsp[-2].s_select_list_item));
		}

		add_feature("WHERE_NULL");
	}
#line 5694 "y.tab.c" /* yacc.c:1652  */
    break;

  case 285:
#line 2025 "sql.yacc" /* yacc.c:1652  */
    { 
		if (strlen((yyvsp[-1].str))==0) {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_ISNOTNULL,(yyvsp[-2].s_select_list_item));
		} else {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_ISNULL,(yyvsp[-2].s_select_list_item));
		}
		add_feature("WHERE_NULL");
	}
#line 5707 "y.tab.c" /* yacc.c:1652  */
    break;

  case 286:
#line 2033 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_op_expr((yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item),(yyvsp[-1].str));
	}
#line 5715 "y.tab.c" /* yacc.c:1652  */
    break;

  case 287:
#line 2036 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_op_expr((yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item),"=");
	}
#line 5723 "y.tab.c" /* yacc.c:1652  */
    break;

  case 288:
#line 2039 "sql.yacc" /* yacc.c:1652  */
    { 
			FPRINTF(stderr,"Warning: Corrected =NULL to IS NULL line %d\n",yylineno);
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_ISNULL,(yyvsp[-2].s_select_list_item));
	}
#line 5732 "y.tab.c" /* yacc.c:1652  */
    break;

  case 289:
#line 2043 "sql.yacc" /* yacc.c:1652  */
    { 
		if (strlen((yyvsp[-4].str))) {
			(yyval.s_select_list_item)=new_select_list_item_op_between((yyvsp[-4].str),(yyvsp[-5].s_select_list_item),(yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item),1);
		} else {
			(yyval.s_select_list_item)=new_select_list_item_op_between((yyvsp[-4].str),(yyvsp[-5].s_select_list_item),(yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item),0);
		}
	}
#line 5744 "y.tab.c" /* yacc.c:1652  */
    break;

  case 290:
#line 2050 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_regex(E_SLI_REGEX_LIKE,(yyvsp[-3].s_select_list_item),(yyvsp[-1].s_select_list_item),(yyvsp[0].str));
	}
#line 5752 "y.tab.c" /* yacc.c:1652  */
    break;

  case 291:
#line 2053 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_regex(E_SLI_REGEX_NOT_LIKE,(yyvsp[-3].s_select_list_item),(yyvsp[-1].s_select_list_item),(yyvsp[0].str));

	}
#line 5761 "y.tab.c" /* yacc.c:1652  */
    break;

  case 292:
#line 2057 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_regex(E_SLI_REGEX_ILIKE,(yyvsp[-3].s_select_list_item),(yyvsp[-1].s_select_list_item),(yyvsp[0].str));
	}
#line 5769 "y.tab.c" /* yacc.c:1652  */
    break;

  case 293:
#line 2060 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_regex(E_SLI_REGEX_NOT_ILIKE,(yyvsp[-3].s_select_list_item),(yyvsp[-1].s_select_list_item),(yyvsp[0].str));
	}
#line 5777 "y.tab.c" /* yacc.c:1652  */
    break;

  case 294:
#line 2063 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_regex(E_SLI_REGEX_MATCHES,(yyvsp[-3].s_select_list_item),(yyvsp[-1].s_select_list_item),(yyvsp[0].str));
	}
#line 5785 "y.tab.c" /* yacc.c:1652  */
    break;

  case 295:
#line 2066 "sql.yacc" /* yacc.c:1652  */
    { 
			(yyval.s_select_list_item)=new_select_list_item_regex(E_SLI_REGEX_NOT_MATCHES,(yyvsp[-3].s_select_list_item),(yyvsp[-1].s_select_list_item),(yyvsp[0].str));
	}
#line 5793 "y.tab.c" /* yacc.c:1652  */
    break;

  case 296:
#line 2072 "sql.yacc" /* yacc.c:1652  */
    {
			if (A4GLSQLCV_check_requirement("NOT_EQUAL_AS_LESS_GREATER_THAN"))  {
				strcpy((yyval.str)," <> ");
			} else {
				strcpy((yyval.str)," != ");
			}
	}
#line 5805 "y.tab.c" /* yacc.c:1652  */
    break;

  case 297:
#line 2079 "sql.yacc" /* yacc.c:1652  */
    {
			strcpy((yyval.str)," < ");
	}
#line 5813 "y.tab.c" /* yacc.c:1652  */
    break;

  case 298:
#line 2082 "sql.yacc" /* yacc.c:1652  */
    {
			strcpy((yyval.str)," > ");
	}
#line 5821 "y.tab.c" /* yacc.c:1652  */
    break;

  case 299:
#line 2085 "sql.yacc" /* yacc.c:1652  */
    {
			strcpy((yyval.str)," ~ ");
	}
#line 5829 "y.tab.c" /* yacc.c:1652  */
    break;

  case 300:
#line 2088 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str)," <= ");}
#line 5835 "y.tab.c" /* yacc.c:1652  */
    break;

  case 301:
#line 2089 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str)," >= ");}
#line 5841 "y.tab.c" /* yacc.c:1652  */
    break;

  case 302:
#line 2094 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5849 "y.tab.c" /* yacc.c:1652  */
    break;

  case 303:
#line 2097 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5857 "y.tab.c" /* yacc.c:1652  */
    break;

  case 304:
#line 2100 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 5865 "y.tab.c" /* yacc.c:1652  */
    break;

  case 305:
#line 2103 "sql.yacc" /* yacc.c:1652  */
    {
                 (yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
        }
#line 5873 "y.tab.c" /* yacc.c:1652  */
    break;

  case 306:
#line 2110 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5879 "y.tab.c" /* yacc.c:1652  */
    break;

  case 307:
#line 2111 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str)," ALL "); add_feature("AGG_ALL");}
#line 5885 "y.tab.c" /* yacc.c:1652  */
    break;

  case 308:
#line 2112 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str)," DISTINCT ");
		add_feature("AGG_DISTINCT");
	}
#line 5894 "y.tab.c" /* yacc.c:1652  */
    break;

  case 309:
#line 2116 "sql.yacc" /* yacc.c:1652  */
    {
		ansi_violation("Use DISTINCT not UNIQUE",0);
		strcpy((yyval.str)," DISTINCT ");
		add_feature("AGG_DISTINCT");
	}
#line 5904 "y.tab.c" /* yacc.c:1652  */
    break;

  case 310:
#line 2123 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 5910 "y.tab.c" /* yacc.c:1652  */
    break;

  case 311:
#line 2124 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str)," ALL "); add_feature("UNION_ALL");}
#line 5916 "y.tab.c" /* yacc.c:1652  */
    break;

  case 312:
#line 2125 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str)," DISTINCT ");
		add_feature("UNION_DISTINCT");
	}
#line 5925 "y.tab.c" /* yacc.c:1652  */
    break;

  case 313:
#line 2129 "sql.yacc" /* yacc.c:1652  */
    {
		ansi_violation("Use DISTINCT not UNIQUE",0);
		add_feature("UNION_DISTINCT");
		strcpy((yyval.str)," DISTINCT ");
	}
#line 5935 "y.tab.c" /* yacc.c:1652  */
    break;

  case 314:
#line 2143 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str),A4GLSQLCV_dtype_alias((yyvsp[0].str)));
	}
#line 5943 "y.tab.c" /* yacc.c:1652  */
    break;

  case 319:
#line 2158 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF4((yyval.str)," %s %s%s%s",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 5949 "y.tab.c" /* yacc.c:1652  */
    break;

  case 320:
#line 2162 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"SERIAL"); add_feature("DDL_SERIAL"); }
#line 5955 "y.tab.c" /* yacc.c:1652  */
    break;

  case 321:
#line 2163 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("DDL_SERIAL");
			if (A4GLSQLCV_check_requirement("NO_SERIAL_START_VALUE"))  {
				SPRINTF0((yyval.str),"SERIAL");
			} else {
				SPRINTF1((yyval.str),"SERIAL(%s)",(yyvsp[-1].str));
			}
	}
#line 5968 "y.tab.c" /* yacc.c:1652  */
    break;

  case 322:
#line 2172 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"SERIAL8"); add_feature("DDL_SERIAL8"); }
#line 5974 "y.tab.c" /* yacc.c:1652  */
    break;

  case 323:
#line 2174 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("DDL_SERIAL8");
			if (A4GLSQLCV_check_requirement("NO_SERIAL_START_VALUE"))  {
				SPRINTF0((yyval.str),"SERIAL8");
			} else {
				SPRINTF1((yyval.str),"SERIAL8(%s)",(yyvsp[-1].str));
			}
	}
#line 5987 "y.tab.c" /* yacc.c:1652  */
    break;

  case 324:
#line 2183 "sql.yacc" /* yacc.c:1652  */
    {
 			add_feature("DDL_DECIMAL");
	}
#line 5995 "y.tab.c" /* yacc.c:1652  */
    break;

  case 325:
#line 2186 "sql.yacc" /* yacc.c:1652  */
    {
 			add_feature("DDL_DECIMAL");
		if (strlen((yyvsp[-1].str))) {
			SPRINTF2((yyval.str),"DECIMAL(%s%s)",(yyvsp[-2].str),(yyvsp[-1].str));
		} else {
			SPRINTF1((yyval.str),"DECIMAL(%s)",(yyvsp[-2].str));
		}
	}
#line 6008 "y.tab.c" /* yacc.c:1652  */
    break;

  case 326:
#line 2194 "sql.yacc" /* yacc.c:1652  */
    {
 			add_feature("DDL_MONEY");
		if (A4GLSQLCV_check_requirement("MONEY_AS_DECIMAL")) {
			SPRINTF2((yyval.str)," DECIMAL(%s%s)",(yyvsp[-2].str),(yyvsp[-1].str));
		} else {
			SPRINTF2((yyval.str)," MONEY(%s%s)",(yyvsp[-2].str),(yyvsp[-1].str));
		}
	}
#line 6021 "y.tab.c" /* yacc.c:1652  */
    break;

  case 327:
#line 2204 "sql.yacc" /* yacc.c:1652  */
    {
 			add_feature("DDL_MONEY");
		if (A4GLSQLCV_check_requirement ("MONEY_AS_DECIMAL")) {
			strcpy((yyval.str),"DECIMAL");
		} else {
			strcpy((yyval.str),"MONEY");
		}
	}
#line 6034 "y.tab.c" /* yacc.c:1652  */
    break;

  case 328:
#line 2212 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"DATE");
 			add_feature("DDL_DATE"); }
#line 6041 "y.tab.c" /* yacc.c:1652  */
    break;

  case 329:
#line 2214 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"INTEGER");}
#line 6047 "y.tab.c" /* yacc.c:1652  */
    break;

  case 330:
#line 2215 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"INTEGER8");}
#line 6053 "y.tab.c" /* yacc.c:1652  */
    break;

  case 331:
#line 2216 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"SMALLINT");}
#line 6059 "y.tab.c" /* yacc.c:1652  */
    break;

  case 332:
#line 2217 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"NCHAR"); add_feature("DDL_NCHAR");}
#line 6065 "y.tab.c" /* yacc.c:1652  */
    break;

  case 333:
#line 2218 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str),"NCHAR(%s)",(yyvsp[-1].str)); add_feature("DDL_NCHAR");}
#line 6071 "y.tab.c" /* yacc.c:1652  */
    break;

  case 334:
#line 2219 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_NVARCHAR");}
#line 6077 "y.tab.c" /* yacc.c:1652  */
    break;

  case 335:
#line 2220 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str),"NVARCHAR(%s)",(yyvsp[-1].str)); add_feature("DDL_NVARCHAR");}
#line 6083 "y.tab.c" /* yacc.c:1652  */
    break;

  case 336:
#line 2221 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("DDL_NVARCHAR");
			if (A4GLSQLCV_check_requirement("IGNORE_DTYPE_VARCHAR_MIN"))  {
				SPRINTF1((yyval.str),"NVARCHAR(%s)",(yyvsp[-3].str));
			} else {
				SPRINTF2((yyval.str),"NVARCHAR(%s,%s)",(yyvsp[-3].str),(yyvsp[-1].str));
			}
	}
#line 6096 "y.tab.c" /* yacc.c:1652  */
    break;

  case 337:
#line 2229 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_LVARCHAR");}
#line 6102 "y.tab.c" /* yacc.c:1652  */
    break;

  case 338:
#line 2230 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str),"LVARCHAR(%s)",(yyvsp[-1].str)); add_feature("DDL_LVARCHAR");}
#line 6108 "y.tab.c" /* yacc.c:1652  */
    break;

  case 339:
#line 2231 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("DDL_LVARCHAR");
			if (A4GLSQLCV_check_requirement("IGNORE_DTYPE_VARCHAR_MIN"))  {
				SPRINTF1((yyval.str),"LVARCHAR(%s)",(yyvsp[-3].str));
			} else {
				SPRINTF2((yyval.str),"LVARCHAR(%s,%s)",(yyvsp[-3].str),(yyvsp[-1].str));
			}
	}
#line 6121 "y.tab.c" /* yacc.c:1652  */
    break;

  case 340:
#line 2239 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"DATETIME %s TO %s",(yyvsp[-2].str),(yyvsp[0].str)); add_feature("DDL_DATETIME");}
#line 6127 "y.tab.c" /* yacc.c:1652  */
    break;

  case 341:
#line 2240 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_DATETIME");}
#line 6133 "y.tab.c" /* yacc.c:1652  */
    break;

  case 342:
#line 2241 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF2((yyval.str),"INTERVAL %s TO %s",(yyvsp[-2].str),(yyvsp[0].str)); add_feature("DDL_INTERVAL");}
#line 6139 "y.tab.c" /* yacc.c:1652  */
    break;

  case 343:
#line 2242 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str));}
#line 6145 "y.tab.c" /* yacc.c:1652  */
    break;

  case 344:
#line 2243 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_INTERVAL");}
#line 6151 "y.tab.c" /* yacc.c:1652  */
    break;

  case 345:
#line 2244 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF3((yyval.str),"INTERVAL %s(%s) TO %s",(yyvsp[-5].str),(yyvsp[-3].str),(yyvsp[0].str)); add_feature("DDL_INTERVAL");}
#line 6157 "y.tab.c" /* yacc.c:1652  */
    break;

  case 346:
#line 2245 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_TEXT");}
#line 6163 "y.tab.c" /* yacc.c:1652  */
    break;

  case 347:
#line 2246 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_BYTE");}
#line 6169 "y.tab.c" /* yacc.c:1652  */
    break;

  case 348:
#line 2247 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_VARCHAR");}
#line 6175 "y.tab.c" /* yacc.c:1652  */
    break;

  case 349:
#line 2248 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str),"VARCHAR(%s)",(yyvsp[-1].str));add_feature("DDL_VARCHAR");}
#line 6181 "y.tab.c" /* yacc.c:1652  */
    break;

  case 350:
#line 2249 "sql.yacc" /* yacc.c:1652  */
    {
			add_feature("DDL_VARCHAR");
			if (A4GLSQLCV_check_requirement("IGNORE_DTYPE_VARCHAR_MIN"))  {
				SPRINTF1((yyval.str),"VARCHAR(%s)",(yyvsp[-3].str));
			} else {
				SPRINTF2((yyval.str),"VARCHAR(%s,%s)",(yyvsp[-3].str),(yyvsp[-1].str));
			}
		}
#line 6194 "y.tab.c" /* yacc.c:1652  */
    break;

  case 351:
#line 2259 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 6200 "y.tab.c" /* yacc.c:1652  */
    break;

  case 352:
#line 2260 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF1((yyval.str),",%s",(yyvsp[0].str));
}
#line 6208 "y.tab.c" /* yacc.c:1652  */
    break;

  case 353:
#line 2267 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF4((yyval.str)," %s %s %s %s",(yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 6214 "y.tab.c" /* yacc.c:1652  */
    break;

  case 357:
#line 2271 "sql.yacc" /* yacc.c:1652  */
    {add_feature("DDL_DOUBLE_PRECISION"); SPRINTF1((yyval.str)," %s",(yyvsp[0].str));}
#line 6220 "y.tab.c" /* yacc.c:1652  */
    break;

  case 363:
#line 2296 "sql.yacc" /* yacc.c:1652  */
    {(yyval.int_list.i0)=0;}
#line 6226 "y.tab.c" /* yacc.c:1652  */
    break;

  case 364:
#line 2297 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.int_list.i0)=1;
		(yyval.int_list.i1)=atoi((yyvsp[-1].str));
	}
#line 6235 "y.tab.c" /* yacc.c:1652  */
    break;

  case 365:
#line 2301 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.int_list.i0)=2;
		(yyval.int_list.i1)=atoi((yyvsp[-3].str));
		(yyval.int_list.i2)=atoi((yyvsp[-1].str));
	}
#line 6245 "y.tab.c" /* yacc.c:1652  */
    break;

  case 366:
#line 2309 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str),(yyvsp[0].str));
	}
#line 6253 "y.tab.c" /* yacc.c:1652  */
    break;

  case 367:
#line 2312 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str),(yyvsp[0].str));
	}
#line 6261 "y.tab.c" /* yacc.c:1652  */
    break;

  case 368:
#line 2319 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)= (yyvsp[0].s_select_list_item);
	}
#line 6269 "y.tab.c" /* yacc.c:1652  */
    break;

  case 369:
#line 2322 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)= (yyvsp[0].s_select_list_item);
	}
#line 6277 "y.tab.c" /* yacc.c:1652  */
    break;

  case 370:
#line 2332 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_list_item)=new_select_list_item_col(0,(yyvsp[-1].str),&(yyvsp[0].int_list));
	}
#line 6285 "y.tab.c" /* yacc.c:1652  */
    break;

  case 371:
#line 2335 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_col((yyvsp[-3].str),(yyvsp[-1].str),&(yyvsp[0].int_list));
	}
#line 6293 "y.tab.c" /* yacc.c:1652  */
    break;

  case 372:
#line 2338 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_col((yyvsp[-2].str),"*",0);
	}
#line 6301 "y.tab.c" /* yacc.c:1652  */
    break;

  case 373:
#line 2341 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_col(0,"rowid",0);
	}
#line 6309 "y.tab.c" /* yacc.c:1652  */
    break;

  case 374:
#line 2348 "sql.yacc" /* yacc.c:1652  */
    { 
		struct ilist *i;
		i=&(yyvsp[0].int_list);
		if (strcmp((yyvsp[-1].str),"rowid")==0) { strcpy((yyvsp[-1].str), A4GLSQLCV_get_sqlconst ("rowid")); add_feature("ROWID"); }
		ADDMAP("Use Column",(yyvsp[-1].str));
		strcpy((yyval.str),A4GLSQLCV_make_substr(A4GLSQLCV_check_colname(0,(yyvsp[-1].str)), i->i0,i->i1,i->i2));
	}
#line 6321 "y.tab.c" /* yacc.c:1652  */
    break;

  case 375:
#line 2355 "sql.yacc" /* yacc.c:1652  */
    {
		struct ilist *i;
		if (strcmp((yyvsp[-1].str),"rowid")==0) { strcpy((yyvsp[-1].str), A4GLSQLCV_get_sqlconst ("rowid"));  add_feature("ROWID");}
		SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname((yyvsp[-3].str),(yyvsp[-1].str)));
		ADDMAP("Use Column",(yyval.str));
		i=&(yyvsp[0].int_list);
		strcpy((yyval.str),A4GLSQLCV_make_substr((yyval.str),i->i0,i->i1,i->i2));
	}
#line 6334 "y.tab.c" /* yacc.c:1652  */
    break;

  case 376:
#line 2363 "sql.yacc" /* yacc.c:1652  */
    {
		struct ilist *i;
		if (strcmp((yyvsp[-3].str),"rowid")==0) { strcpy((yyvsp[-3].str), A4GLSQLCV_get_sqlconst ("rowid")); add_feature("ROWID"); }
		// First identifier is the owner...
		SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname(A4GLSQLCV_ownerize_tablename((yyvsp[-5].str),(yyvsp[-3].str)),(yyvsp[-1].str)));
		ADDMAP("Use Column",(yyval.str));
		i=&(yyvsp[-2].int_list);
		strcpy((yyval.str),A4GLSQLCV_make_substr((yyval.str),i->i0,i->i1,i->i2));
	}
#line 6348 "y.tab.c" /* yacc.c:1652  */
    break;

  case 377:
#line 2372 "sql.yacc" /* yacc.c:1652  */
    {
		SPRINTF1((yyval.str),"%s",A4GLSQLCV_check_colname((yyvsp[-2].str),"*"));
		ADDMAP("Use Column",(yyval.str));
	}
#line 6357 "y.tab.c" /* yacc.c:1652  */
    break;

  case 379:
#line 2383 "sql.yacc" /* yacc.c:1652  */
    { strcpy((yyval.str),(yyvsp[0].str)); 
#ifdef DEBUG
A4GL_debug("Set $<str>$ to %s\n",(yyval.str)); 
#endif
}
#line 6367 "y.tab.c" /* yacc.c:1652  */
    break;

  case 383:
#line 2395 "sql.yacc" /* yacc.c:1652  */
    { strcpy((yyval.str),A4GLSQLCV_generate_current(0,0)); }
#line 6373 "y.tab.c" /* yacc.c:1652  */
    break;

  case 384:
#line 2396 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str),A4GLSQLCV_generate_current((yyvsp[-2].str),(yyvsp[0].str)));
	}
#line 6381 "y.tab.c" /* yacc.c:1652  */
    break;

  case 399:
#line 2406 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str),"FRACTION(%s)",(yyvsp[-1].str));}
#line 6387 "y.tab.c" /* yacc.c:1652  */
    break;

  case 400:
#line 2451 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[0].str)), NULL);}
#line 6393 "y.tab.c" /* yacc.c:1652  */
    break;

  case 401:
#line 2452 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[0].str)), NULL);}
#line 6399 "y.tab.c" /* yacc.c:1652  */
    break;

  case 402:
#line 2453 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=make_sql_string_and_free(acl_strdup((yyvsp[0].str)), NULL);}
#line 6405 "y.tab.c" /* yacc.c:1652  */
    break;

  case 403:
#line 2458 "sql.yacc" /* yacc.c:1652  */
    { add_feature("RENAME_TABLE"); strcpy((yyval.str),A4GLSQLCV_rentab((yyvsp[-2].str),(yyvsp[0].str))); }
#line 6411 "y.tab.c" /* yacc.c:1652  */
    break;

  case 404:
#line 2459 "sql.yacc" /* yacc.c:1652  */
    { add_feature("RENAME_COLUMN"); strcpy((yyval.str),A4GLSQLCV_rencol((yyvsp[-4].str),(yyvsp[-2].str),(yyvsp[0].str)) ); }
#line 6417 "y.tab.c" /* yacc.c:1652  */
    break;

  case 407:
#line 2467 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("UNLOCK_TABLE");
		SPRINTF2((yyval.str),"%s %s",(yyvsp[-1].str),(yyvsp[0].str));
	}
#line 6426 "y.tab.c" /* yacc.c:1652  */
    break;

  case 408:
#line 2474 "sql.yacc" /* yacc.c:1652  */
    {
		add_feature("LOCK_TABLE");
		SPRINTF3((yyval.str),"%s %s %s",
					(yyvsp[-2].str),
					(yyvsp[-1].str),
					(yyvsp[0].str)
					);
		}
#line 6439 "y.tab.c" /* yacc.c:1652  */
    break;

  case 409:
#line 2485 "sql.yacc" /* yacc.c:1652  */
    { add_feature("LOCK_TABLE_SHARED");}
#line 6445 "y.tab.c" /* yacc.c:1652  */
    break;

  case 410:
#line 2486 "sql.yacc" /* yacc.c:1652  */
    {add_feature("LOCK_TABLE_EXCLUSIVE");}
#line 6451 "y.tab.c" /* yacc.c:1652  */
    break;

  case 411:
#line 2499 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),A4GLSQLCV_datetime_value((yyvsp[0].str)));}
#line 6457 "y.tab.c" /* yacc.c:1652  */
    break;

  case 412:
#line 2500 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),A4GLSQLCV_make_dtime_extend((yyvsp[-3].str),(yyvsp[-2].str),(yyvsp[0].str),0));}
#line 6463 "y.tab.c" /* yacc.c:1652  */
    break;

  case 413:
#line 2504 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str));}
#line 6469 "y.tab.c" /* yacc.c:1652  */
    break;

  case 414:
#line 2508 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),A4GLSQLCV_interval_value((yyvsp[0].str)));}
#line 6475 "y.tab.c" /* yacc.c:1652  */
    break;

  case 415:
#line 2509 "sql.yacc" /* yacc.c:1652  */
    {
			strcpy((yyval.str),A4GLSQLCV_make_ival_extend((yyvsp[-6].str),(yyvsp[-5].str),(yyvsp[-3].str),(yyvsp[0].str),0));
		}
#line 6483 "y.tab.c" /* yacc.c:1652  */
    break;

  case 416:
#line 2512 "sql.yacc" /* yacc.c:1652  */
    {
		strcpy((yyval.str),A4GLSQLCV_make_ival_extend((yyvsp[-3].str),(yyvsp[-2].str),(char *)0, (yyvsp[0].str),0));
	}
#line 6491 "y.tab.c" /* yacc.c:1652  */
    break;

  case 417:
#line 2518 "sql.yacc" /* yacc.c:1652  */
    {SPRINTF1((yyval.str),"%s",(yyvsp[0].str));}
#line 6497 "y.tab.c" /* yacc.c:1652  */
    break;

  case 418:
#line 2522 "sql.yacc" /* yacc.c:1652  */
    {
	strcpy((yyval.str),(yyvsp[0].str));
}
#line 6505 "y.tab.c" /* yacc.c:1652  */
    break;

  case 419:
#line 2545 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item_list)=(yyvsp[0].s_select_list_item_list);
		add_feature("ORDER_BY");
	}
#line 6514 "y.tab.c" /* yacc.c:1652  */
    break;

  case 420:
#line 2555 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));
	}
#line 6522 "y.tab.c" /* yacc.c:1652  */
    break;

  case 421:
#line 2558 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 6530 "y.tab.c" /* yacc.c:1652  */
    break;

  case 422:
#line 2564 "sql.yacc" /* yacc.c:1652  */
    {
		if (strcmp((yyvsp[0].str),"DESC")!=0) {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_ASC,(yyvsp[-1].s_select_list_item));
		} else {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_DESC,(yyvsp[-1].s_select_list_item));
		}
	}
#line 6542 "y.tab.c" /* yacc.c:1652  */
    break;

  case 423:
#line 2573 "sql.yacc" /* yacc.c:1652  */
    { 
		add_feature("ORDER_BY_NUMBER");
		(yyval.s_select_list_item)=new_select_list_item_literal((yyvsp[0].str));
	}
#line 6551 "y.tab.c" /* yacc.c:1652  */
    break;

  case 424:
#line 2577 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
		(yyval.s_select_list_item)->data.type=E_SLI_COLUMN_ORDERBY;
	}
#line 6560 "y.tab.c" /* yacc.c:1652  */
    break;

  case 425:
#line 2584 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 6566 "y.tab.c" /* yacc.c:1652  */
    break;

  case 426:
#line 2586 "sql.yacc" /* yacc.c:1652  */
    {add_feature("ORDER_BY_ASC"); strcpy((yyval.str),"ASC");}
#line 6572 "y.tab.c" /* yacc.c:1652  */
    break;

  case 427:
#line 2588 "sql.yacc" /* yacc.c:1652  */
    {add_feature("ORDER_BY_DESC"); strcpy((yyval.str),"DESC");}
#line 6578 "y.tab.c" /* yacc.c:1652  */
    break;

  case 428:
#line 2592 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item_list)=(yyvsp[0].s_select_list_item_list);
	}
#line 6586 "y.tab.c" /* yacc.c:1652  */
    break;

  case 429:
#line 2598 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));
	}
#line 6594 "y.tab.c" /* yacc.c:1652  */
    break;

  case 430:
#line 2601 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 6602 "y.tab.c" /* yacc.c:1652  */
    break;

  case 431:
#line 2607 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=(yyvsp[0].s_select_list_item); }
#line 6608 "y.tab.c" /* yacc.c:1652  */
    break;

  case 432:
#line 2608 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_literal((yyvsp[0].str)); }
#line 6614 "y.tab.c" /* yacc.c:1652  */
    break;

  case 433:
#line 2615 "sql.yacc" /* yacc.c:1652  */
    {
	(yyval.sql_string)=get_select_list_item(0,(yyvsp[0].s_select_list_item));
}
#line 6622 "y.tab.c" /* yacc.c:1652  */
    break;

  case 434:
#line 2628 "sql.yacc" /* yacc.c:1652  */
    {
		A4GL_set_sql_lineno(yylineno);
		(yyval.sql_string)=make_select_stmt_v2(current_upd_table, (yyvsp[0].s_select),"");
		map_select_stmt("SELECT",(yyvsp[0].s_select));
		A4GL_free_select_stmt((yyvsp[0].s_select));
}
#line 6633 "y.tab.c" /* yacc.c:1652  */
    break;

  case 435:
#line 2638 "sql.yacc" /* yacc.c:1652  */
    { 
	if (A4GLSQLCV_check_requirement("ALLOW_TIME_DATATYPE")) {
       		strcpy((yyval.str),"TIME"); break;
	} else {
       		strcpy((yyval.str),"DATETIME HOUR TO FRACTION(2)"); break;
	}
 }
#line 6645 "y.tab.c" /* yacc.c:1652  */
    break;

  case 436:
#line 2645 "sql.yacc" /* yacc.c:1652  */
    {
	int n;
       	n=atoi((yyvsp[-1].str));
	if (A4GLSQLCV_check_requirement("ALLOW_TIME_DATATYPE")){ 
		sprintf((yyval.str),"TIME(%d)",n);
	} else {
        	switch (n) {
                	case 0: strcpy((yyval.str),"DATETIME HOUR TO SECOND"); break; 
                	case 1: strcpy((yyval.str),"DATETIME HOUR TO FRACTION(1)"); break;
                	case 2: strcpy((yyval.str),"DATETIME HOUR TO FRACTION(2)"); break;
                	case 3: strcpy((yyval.str),"DATETIME HOUR TO FRACTION(3)"); break;
                	case 4: strcpy((yyval.str),"DATETIME HOUR TO FRACTION(4)"); break;
                	case 5: strcpy((yyval.str),"DATETIME HOUR TO FRACTION(5)"); break;
                	default: a4gl_yyerror("Invalid time"); YYERROR;
        	}
	}
    }
#line 6667 "y.tab.c" /* yacc.c:1652  */
    break;

  case 437:
#line 2662 "sql.yacc" /* yacc.c:1652  */
    {
	if (A4GLSQLCV_check_requirement("ALLOW_TIMESTAMP_DATATYPE")) {
		strcpy((yyval.str),"TIMESTAMP");
	} else {
                strcpy((yyval.str),"DATETIME YEAR TO FRACTION(2)"); 
	}
 }
#line 6679 "y.tab.c" /* yacc.c:1652  */
    break;

  case 438:
#line 2669 "sql.yacc" /* yacc.c:1652  */
    {
        int n;
       	n=atoi((yyvsp[-1].str));
	if (A4GLSQLCV_check_requirement("ALLOW_TIMESTAMP_DATATYPE")) {
		sprintf((yyval.str),"TIMESTAMP(%d)",n);
	} else {
        	switch (n) {
                	case 0: strcpy((yyval.str),"DATETIME YEAR TO SECOND"); break; 
                	case 1: strcpy((yyval.str),"DATETIME YEAR TO FRACTION(1)"); break;
                	case 2: strcpy((yyval.str),"DATETIME YEAR TO FRACTION(2)"); break;
                	case 3: strcpy((yyval.str),"DATETIME YEAR TO FRACTION(3)"); break;
                	case 4: strcpy((yyval.str),"DATETIME YEAR TO FRACTION(4)"); break;
                	case 5: strcpy((yyval.str),"DATETIME YEAR TO FRACTION(5)"); break;
                	default: a4gl_yyerror("Invalid time"); YYERROR;
        	}
	}
 }
#line 6701 "y.tab.c" /* yacc.c:1652  */
    break;

  case 439:
#line 2694 "sql.yacc" /* yacc.c:1652  */
    { 
		//start_bind('i',0);
		 set_ignore_indicators();}
#line 6709 "y.tab.c" /* yacc.c:1652  */
    break;

  case 440:
#line 2696 "sql.yacc" /* yacc.c:1652  */
    { clr_ignore_indicators();}
#line 6715 "y.tab.c" /* yacc.c:1652  */
    break;

  case 441:
#line 2698 "sql.yacc" /* yacc.c:1652  */
    {


		(yyval.s_select)=(yyvsp[-2].s_select);
		if ((yyvsp[-8].integer_val)!=-1) {
			(yyval.s_select)->limit.start=1;
			(yyval.s_select)->limit.end=(yyvsp[-8].integer_val);
		}
		(yyval.s_select)->modifier=acl_strdup((yyvsp[-7].str));
		A4GL_set_associated_mem((yyval.s_select), (yyval.s_select)->modifier);
		(yyval.s_select)->into=(yyvsp[-3].ptr_list);
		(yyval.s_select)->select_list=(yyvsp[-5].s_select_list_item_list);
		(yyval.s_select)->next=(yyvsp[-1].s_select);
		(yyval.s_select)->sf=(yyvsp[0].s_select_finish);
		A4GL_set_associated_mem((yyval.s_select), (yyval.s_select)->sf);
}
#line 6736 "y.tab.c" /* yacc.c:1652  */
    break;

  case 442:
#line 2719 "sql.yacc" /* yacc.c:1652  */
    {
	        (yyval.s_select)=(yyvsp[-1].s_select);
                (yyval.s_select)->modifier=acl_strdup((yyvsp[-3].str));
		A4GL_set_associated_mem((yyval.s_select), (yyval.s_select)->modifier);
		if ((yyvsp[-4].integer_val)!=-1) {
			(yyval.s_select)->limit.start=1;
			(yyval.s_select)->limit.end=(yyvsp[-4].integer_val);
		}
                (yyval.s_select)->into=0;
                (yyval.s_select)->select_list=(yyvsp[-2].s_select_list_item_list);
		(yyval.s_select)->next=(yyvsp[0].s_select);
	}
#line 6753 "y.tab.c" /* yacc.c:1652  */
    break;

  case 443:
#line 2762 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select)=0;}
#line 6759 "y.tab.c" /* yacc.c:1652  */
    break;

  case 444:
#line 2763 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select)=(yyvsp[0].s_select);
		(yyval.s_select)->union_op=acl_strdup((yyvsp[-1].str));
		A4GL_set_associated_mem((yyval.s_select), (yyval.s_select)->union_op);
		add_feature("SELECT_UNION"); 
	}
#line 6770 "y.tab.c" /* yacc.c:1652  */
    break;

  case 445:
#line 2777 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_finish)=0;
	}
#line 6778 "y.tab.c" /* yacc.c:1652  */
    break;

  case 446:
#line 2780 "sql.yacc" /* yacc.c:1652  */
    {  
		(yyval.s_select_finish)=acl_malloc2(sizeof(struct s_select_finish));
		(yyval.s_select_finish)->order_by=(yyvsp[0].s_select_list_item_list);
		(yyval.s_select_finish)->insert_into=0;
		(yyval.s_select_finish)->into_temp=0;
		(yyval.s_select_finish)->nolog=0;
	}
#line 6790 "y.tab.c" /* yacc.c:1652  */
    break;

  case 447:
#line 2787 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_finish)=acl_malloc2(sizeof(struct s_select_finish));
		add_feature("SELECT_INTO_TEMP_ORDER_BY");
		(yyval.s_select_finish)->order_by=(yyvsp[-3].s_select_list_item_list);
		(yyval.s_select_finish)->insert_into=0;
		(yyval.s_select_finish)->into_temp=strdup((yyvsp[-1].str));
		A4GL_set_associated_mem((yyval.s_select_finish), (yyval.s_select_finish)->into_temp);
		(yyval.s_select_finish)->nolog=(yyvsp[0].integer_val);

	}
#line 6805 "y.tab.c" /* yacc.c:1652  */
    break;

  case 448:
#line 2797 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_finish)=acl_malloc2(sizeof(struct s_select_finish));
		add_feature("SELECT_INTO_TEMP");
		(yyval.s_select_finish)->order_by=0;
		(yyval.s_select_finish)->into_temp=strdup((yyvsp[-1].str));
		A4GL_set_associated_mem((yyval.s_select_finish), (yyval.s_select_finish)->into_temp);
		(yyval.s_select_finish)->insert_into=0;
		(yyval.s_select_finish)->nolog=(yyvsp[0].integer_val);
}
#line 6819 "y.tab.c" /* yacc.c:1652  */
    break;

  case 450:
#line 2815 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=(yyvsp[0].s_select);
		if ((yyvsp[-3].integer_val)!=-1) {
			(yyval.s_select)->limit.start=1;
			(yyval.s_select)->limit.end=(yyvsp[-3].integer_val);
		}
		(yyval.s_select)->modifier=acl_strdup((yyvsp[-2].str));
		A4GL_set_associated_mem((yyval.s_select), (yyval.s_select)->modifier);
		(yyval.s_select)->select_list=(yyvsp[-1].s_select_list_item_list);
	}
#line 6834 "y.tab.c" /* yacc.c:1652  */
    break;

  case 451:
#line 2828 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select)=(yyvsp[-1].s_select);
		if ((yyvsp[-4].integer_val)!=-1) {
			(yyval.s_select)->limit.start=1;
			(yyval.s_select)->limit.end=(yyvsp[-4].integer_val);
		}
		(yyval.s_select)->modifier=acl_strdup((yyvsp[-3].str));
		A4GL_set_associated_mem((yyval.s_select), (yyval.s_select)->modifier);
		(yyval.s_select)->select_list=(yyvsp[-2].s_select_list_item_list);
		(yyval.s_select_list_item)=new_select_list_subquery((yyval.s_select));
	}
#line 6850 "y.tab.c" /* yacc.c:1652  */
    break;

  case 452:
#line 2843 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=-1;}
#line 6856 "y.tab.c" /* yacc.c:1652  */
    break;

  case 453:
#line 2845 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.integer_val)=atol((yyvsp[0].str));
	}
#line 6864 "y.tab.c" /* yacc.c:1652  */
    break;

  case 454:
#line 2851 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 6870 "y.tab.c" /* yacc.c:1652  */
    break;

  case 455:
#line 2852 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"ALL"); add_feature("SELECT_ALL");}
#line 6876 "y.tab.c" /* yacc.c:1652  */
    break;

  case 456:
#line 2853 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"DISTINCT"); add_feature("SELECT_DISTINCT");}
#line 6882 "y.tab.c" /* yacc.c:1652  */
    break;

  case 457:
#line 2854 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"DISTINCT");
		add_feature("SELECT_UNIQUE");
		ansi_violation("Use DISTINCT not UNIQUE",0);
		strcpy((yyval.str),"DISTINCT");
	}
#line 6892 "y.tab.c" /* yacc.c:1652  */
    break;

  case 458:
#line 2864 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item_list)=rationalize_select_list_item_list((yyvsp[0].s_select_list_item_list));
		}
#line 6900 "y.tab.c" /* yacc.c:1652  */
    break;

  case 459:
#line 2871 "sql.yacc" /* yacc.c:1652  */
    { 
		 (yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));
	}
#line 6908 "y.tab.c" /* yacc.c:1652  */
    break;

  case 460:
#line 2874 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 6916 "y.tab.c" /* yacc.c:1652  */
    break;

  case 461:
#line 2880 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 6924 "y.tab.c" /* yacc.c:1652  */
    break;

  case 462:
#line 2883 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[-1].s_select_list_item);
		(yyval.s_select_list_item)->alias=acl_strdup((yyvsp[0].str));
		A4GL_set_associated_mem((yyval.s_select_list_item), (yyval.s_select_list_item)->alias);
	}
#line 6934 "y.tab.c" /* yacc.c:1652  */
    break;

  case 463:
#line 2888 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[-2].s_select_list_item);
		(yyval.s_select_list_item)->alias=acl_strdup((yyvsp[0].str));
		A4GL_set_associated_mem((yyval.s_select_list_item), (yyval.s_select_list_item)->alias);
	}
#line 6944 "y.tab.c" /* yacc.c:1652  */
    break;

  case 464:
#line 2897 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item); /* A4GLSQLCV_check_expr($<sql_string>1) */
	}
#line 6952 "y.tab.c" /* yacc.c:1652  */
    break;

  case 465:
#line 2900 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
		(yyval.s_select_list_item)->sign='-';
	}
#line 6961 "y.tab.c" /* yacc.c:1652  */
    break;

  case 466:
#line 2904 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
	}
#line 6969 "y.tab.c" /* yacc.c:1652  */
    break;

  case 467:
#line 2911 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_op_expr ((yyvsp[-2].s_select_list_item), (yyvsp[0].s_select_list_item), "/");
	}
#line 6977 "y.tab.c" /* yacc.c:1652  */
    break;

  case 468:
#line 2914 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_simple_expr((enum e_sli)(yyvsp[0].integer_val), (yyvsp[-1].s_select_list_item));
	}
#line 6985 "y.tab.c" /* yacc.c:1652  */
    break;

  case 469:
#line 2917 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_op_expr ((yyvsp[-2].s_select_list_item), (yyvsp[0].s_select_list_item), "*");
	}
#line 6993 "y.tab.c" /* yacc.c:1652  */
    break;

  case 470:
#line 2920 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_op_expr ((yyvsp[-2].s_select_list_item), (yyvsp[0].s_select_list_item), "+");
	}
#line 7001 "y.tab.c" /* yacc.c:1652  */
    break;

  case 471:
#line 2923 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_op_expr ((yyvsp[-2].s_select_list_item), (yyvsp[0].s_select_list_item), "-");
	}
#line 7009 "y.tab.c" /* yacc.c:1652  */
    break;

  case 472:
#line 2926 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_op_expr ((yyvsp[-2].s_select_list_item), (yyvsp[0].s_select_list_item), "||");
	}
#line 7017 "y.tab.c" /* yacc.c:1652  */
    break;

  case 473:
#line 2929 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_literal((yyvsp[0].str)); }
#line 7023 "y.tab.c" /* yacc.c:1652  */
    break;

  case 474:
#line 2930 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_TRUE); }
#line 7029 "y.tab.c" /* yacc.c:1652  */
    break;

  case 475:
#line 2931 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_FALSE); }
#line 7035 "y.tab.c" /* yacc.c:1652  */
    break;

  case 476:
#line 2932 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_USER); }
#line 7041 "y.tab.c" /* yacc.c:1652  */
    break;

  case 477:
#line 2933 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_TODAY); }
#line 7047 "y.tab.c" /* yacc.c:1652  */
    break;

  case 478:
#line 2934 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_ROWID); }
#line 7053 "y.tab.c" /* yacc.c:1652  */
    break;

  case 479:
#line 2935 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_TIME); }
#line 7059 "y.tab.c" /* yacc.c:1652  */
    break;

  case 480:
#line 2936 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_STAR); }
#line 7065 "y.tab.c" /* yacc.c:1652  */
    break;

  case 481:
#line 2937 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_BUILTIN_CONST_COUNT_STAR); }
#line 7071 "y.tab.c" /* yacc.c:1652  */
    break;

  case 482:
#line 2939 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_agg1(E_SLI_BUILTIN_AGG_AVG,(yyvsp[-2].str),(yyvsp[-1].s_select_list_item));
		add_feature("SELECT_AVG");
	}
#line 7080 "y.tab.c" /* yacc.c:1652  */
    break;

  case 483:
#line 2943 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_agg1(E_SLI_BUILTIN_AGG_MAX,(yyvsp[-2].str),(yyvsp[-1].s_select_list_item));
		add_feature("SELECT_MAX");
	}
#line 7089 "y.tab.c" /* yacc.c:1652  */
    break;

  case 484:
#line 2947 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_agg1(E_SLI_BUILTIN_AGG_MIN,(yyvsp[-2].str),(yyvsp[-1].s_select_list_item));
		add_feature("SELECT_MIN");
	}
#line 7098 "y.tab.c" /* yacc.c:1652  */
    break;

  case 485:
#line 2951 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_agg1(E_SLI_BUILTIN_AGG_SUM,(yyvsp[-2].str),(yyvsp[-1].s_select_list_item));
		add_feature("SELECT_SUM");
	}
#line 7107 "y.tab.c" /* yacc.c:1652  */
    break;

  case 486:
#line 2955 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_agg1(E_SLI_BUILTIN_AGG_COUNT,(yyvsp[-2].str),(yyvsp[-1].s_select_list_item));
		add_feature("SELECT_COUNT");
	}
#line 7116 "y.tab.c" /* yacc.c:1652  */
    break;

  case 487:
#line 2959 "sql.yacc" /* yacc.c:1652  */
    {
		add_sql_function((yyvsp[-2].str));
		(yyval.s_select_list_item)=new_select_list_item_fcall((yyvsp[-2].str),0);
	}
#line 7125 "y.tab.c" /* yacc.c:1652  */
    break;

  case 488:
#line 2963 "sql.yacc" /* yacc.c:1652  */
    {
		add_sql_function((yyvsp[-3].str));
		(yyval.s_select_list_item)=new_select_list_item_fcall((yyvsp[-3].str),(yyvsp[-1].s_select_list_item_list));
	}
#line 7134 "y.tab.c" /* yacc.c:1652  */
    break;

  case 489:
#line 2967 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_YEAR,(yyvsp[-1].s_select_list_item_list));
	}
#line 7142 "y.tab.c" /* yacc.c:1652  */
    break;

  case 490:
#line 2970 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_MONTH,(yyvsp[-1].s_select_list_item_list));
	}
#line 7150 "y.tab.c" /* yacc.c:1652  */
    break;

  case 491:
#line 2973 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_DAY,(yyvsp[-1].s_select_list_item_list));
	}
#line 7158 "y.tab.c" /* yacc.c:1652  */
    break;

  case 492:
#line 2976 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_MDY,(yyvsp[-1].s_select_list_item_list));
	}
#line 7166 "y.tab.c" /* yacc.c:1652  */
    break;

  case 493:
#line 2979 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_WEEKDAY,(yyvsp[-1].s_select_list_item_list));
	}
#line 7174 "y.tab.c" /* yacc.c:1652  */
    break;

  case 494:
#line 2982 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_DOW,(yyvsp[-1].s_select_list_item_list));
	}
#line 7182 "y.tab.c" /* yacc.c:1652  */
    break;

  case 495:
#line 2985 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_builtin_fcall(E_SLI_BUILTIN_FUNC_DATE,(yyvsp[-1].s_select_list_item_list));
	}
#line 7190 "y.tab.c" /* yacc.c:1652  */
    break;

  case 496:
#line 2988 "sql.yacc" /* yacc.c:1652  */
    {
		  (yyval.s_select_list_item)=new_select_list_item_simple_expr(E_SLI_BRACKET_EXPR,(yyvsp[-1].s_select_list_item));
	}
#line 7198 "y.tab.c" /* yacc.c:1652  */
    break;

  case 497:
#line 2991 "sql.yacc" /* yacc.c:1652  */
    { 
		add_feature("EXTEND"); 
		(yyval.s_select_list_item)=(yyvsp[-1].s_select_list_item);
	}
#line 7207 "y.tab.c" /* yacc.c:1652  */
    break;

  case 498:
#line 2995 "sql.yacc" /* yacc.c:1652  */
    { 
		(yyval.s_select_list_item)=new_select_list_item_datetime((yyvsp[0].str));
		add_feature("FUNC_DATETIME");
	}
#line 7216 "y.tab.c" /* yacc.c:1652  */
    break;

  case 499:
#line 2999 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_interval((yyvsp[0].str));
		add_feature("FUNC_INTERVAL");
	}
#line 7225 "y.tab.c" /* yacc.c:1652  */
    break;

  case 500:
#line 3003 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=(yyvsp[-1].s_select_list_item);
	}
#line 7233 "y.tab.c" /* yacc.c:1652  */
    break;

  case 501:
#line 3006 "sql.yacc" /* yacc.c:1652  */
    {
		(yyvsp[-1].s_select_list_item)->data.s_select_list_item_data_u.sqlcase.master_condition=(yyvsp[-2].s_select_list_item);
		(yyval.s_select_list_item)=(yyvsp[-1].s_select_list_item);
	}
#line 7242 "y.tab.c" /* yacc.c:1652  */
    break;

  case 502:
#line 3015 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_case((yyvsp[0].s_select_list_item));
	}
#line 7250 "y.tab.c" /* yacc.c:1652  */
    break;

  case 503:
#line 3018 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=append_select_list_item_case(
							(yyvsp[-1].s_select_list_item),
							(yyvsp[0].s_select_list_item));
	}
#line 7260 "y.tab.c" /* yacc.c:1652  */
    break;

  case 504:
#line 3027 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_case_element(
				(yyvsp[-2].s_select_list_item),
				(yyvsp[0].s_select_list_item));

	}
#line 7271 "y.tab.c" /* yacc.c:1652  */
    break;

  case 505:
#line 3033 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_case_element( 0, (yyvsp[0].s_select_list_item));
	}
#line 7279 "y.tab.c" /* yacc.c:1652  */
    break;

  case 506:
#line 3040 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));
	}
#line 7287 "y.tab.c" /* yacc.c:1652  */
    break;

  case 507:
#line 3043 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 7295 "y.tab.c" /* yacc.c:1652  */
    break;

  case 508:
#line 3067 "sql.yacc" /* yacc.c:1652  */
    {(yyval.str_list)=NULL;}
#line 7301 "y.tab.c" /* yacc.c:1652  */
    break;

  case 509:
#line 3068 "sql.yacc" /* yacc.c:1652  */
    { (yyval.str_list)=new_str_list((yyvsp[-2].str));  add_str_list((yyval.str_list),(yyvsp[0].str));}
#line 7307 "y.tab.c" /* yacc.c:1652  */
    break;

  case 510:
#line 3069 "sql.yacc" /* yacc.c:1652  */
    { (yyval.str_list)=new_str_list((yyvsp[-2].str));  add_str_list((yyval.str_list),(yyvsp[0].str));}
#line 7313 "y.tab.c" /* yacc.c:1652  */
    break;

  case 512:
#line 3073 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_extend((yyvsp[-1].s_select_list_item),(yyvsp[0].str_list));
	}
#line 7321 "y.tab.c" /* yacc.c:1652  */
    break;

  case 513:
#line 3076 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.s_select_list_item)=new_select_list_item_extend((yyvsp[-1].s_select_list_item),(yyvsp[0].str_list));
	}
#line 7329 "y.tab.c" /* yacc.c:1652  */
    break;

  case 514:
#line 3082 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=E_SLI_UNITS_YEAR;}
#line 7335 "y.tab.c" /* yacc.c:1652  */
    break;

  case 515:
#line 3083 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=E_SLI_UNITS_MONTH;}
#line 7341 "y.tab.c" /* yacc.c:1652  */
    break;

  case 516:
#line 3084 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=E_SLI_UNITS_DAY;}
#line 7347 "y.tab.c" /* yacc.c:1652  */
    break;

  case 517:
#line 3085 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=E_SLI_UNITS_HOUR;}
#line 7353 "y.tab.c" /* yacc.c:1652  */
    break;

  case 518:
#line 3086 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=E_SLI_UNITS_MINUTE;}
#line 7359 "y.tab.c" /* yacc.c:1652  */
    break;

  case 519:
#line 3087 "sql.yacc" /* yacc.c:1652  */
    {(yyval.integer_val)=E_SLI_UNITS_SECOND;}
#line 7365 "y.tab.c" /* yacc.c:1652  */
    break;

  case 520:
#line 3092 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_op_slil((yyvsp[-4].s_select_list_item),(yyvsp[-1].s_select_list_item_list),E_SLI_IN_VALUES);
                add_feature("WHERE_IN");
        }
#line 7374 "y.tab.c" /* yacc.c:1652  */
    break;

  case 521:
#line 3096 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_op_sli((yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item),E_SLI_IN_SELECT);
                add_feature("WHERE_IN_SELECT");
        }
#line 7383 "y.tab.c" /* yacc.c:1652  */
    break;

  case 522:
#line 3100 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_op_slil((yyvsp[-4].s_select_list_item),(yyvsp[-1].s_select_list_item_list),E_SLI_NOT_IN_VALUES);
                add_feature("WHERE_IN");
        }
#line 7392 "y.tab.c" /* yacc.c:1652  */
    break;

  case 523:
#line 3104 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_op_sli((yyvsp[-2].s_select_list_item),(yyvsp[0].s_select_list_item),E_SLI_NOT_IN_SELECT);
                add_feature("WHERE_IN_SELECT");
        }
#line 7401 "y.tab.c" /* yacc.c:1652  */
    break;

  case 524:
#line 3111 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item_list)=local_new_select_list_item_list((yyvsp[0].s_select_list_item));
	}
#line 7409 "y.tab.c" /* yacc.c:1652  */
    break;

  case 525:
#line 3114 "sql.yacc" /* yacc.c:1652  */
    {
                (yyval.s_select_list_item_list)=local_add_select_list_item_list((yyvsp[-2].s_select_list_item_list),(yyvsp[0].s_select_list_item));
	}
#line 7417 "y.tab.c" /* yacc.c:1652  */
    break;

  case 526:
#line 3119 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);}
#line 7423 "y.tab.c" /* yacc.c:1652  */
    break;

  case 527:
#line 3120 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_literal((yyvsp[0].str)); }
#line 7429 "y.tab.c" /* yacc.c:1652  */
    break;

  case 528:
#line 3121 "sql.yacc" /* yacc.c:1652  */
    { 
		char buff[256]; SPRINTF1(buff," -%s",(yyvsp[0].str)); (yyval.s_select_list_item)=new_select_list_item_literal(buff); }
#line 7436 "y.tab.c" /* yacc.c:1652  */
    break;

  case 529:
#line 3123 "sql.yacc" /* yacc.c:1652  */
    { char buff[256]; SPRINTF1(buff," -%s",(yyvsp[0].str)); (yyval.s_select_list_item)=new_select_list_item_literal(buff); }
#line 7442 "y.tab.c" /* yacc.c:1652  */
    break;

  case 530:
#line 3129 "sql.yacc" /* yacc.c:1652  */
    {
                if (strstr((yyvsp[0].str),"systables")!=0) { add_feature("IFX_SYSTABLES"); }
                if (strstr((yyvsp[0].str),"syscolumns")!=0) { add_feature("IFX_SYSCOLUMNS"); }
                if (strstr((yyvsp[0].str),"sysindexes")!=0) { add_feature("IFX_SYSINDEXES"); }
                strcpy((yyval.str),A4GLSQLCV_check_tablename((yyvsp[0].str)));
                }
#line 7453 "y.tab.c" /* yacc.c:1652  */
    break;

  case 531:
#line 3144 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str)));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7462 "y.tab.c" /* yacc.c:1652  */
    break;

  case 532:
#line 3148 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str)));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7471 "y.tab.c" /* yacc.c:1652  */
    break;

  case 533:
#line 3152 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-2].str), NULL, A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7480 "y.tab.c" /* yacc.c:1652  */
    break;

  case 534:
#line 3156 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-4].str), NULL, A4GLSQLCV_ownerize_tablename((yyvsp[-2].str),(yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7489 "y.tab.c" /* yacc.c:1652  */
    break;

  case 535:
#line 3160 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename(NULL,(yyvsp[-2].str), A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7498 "y.tab.c" /* yacc.c:1652  */
    break;

  case 536:
#line 3164 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-4].str), (yyvsp[-2].str), A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7507 "y.tab.c" /* yacc.c:1652  */
    break;

  case 537:
#line 3168 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-6].str), (yyvsp[-4].str), A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7516 "y.tab.c" /* yacc.c:1652  */
    break;

  case 538:
#line 3176 "sql.yacc" /* yacc.c:1652  */
    {
                if (strstr((yyvsp[0].str),"systables")!=0) { add_feature("IFX_SYSTABLES"); }
                if (strstr((yyvsp[0].str),"syscolumns")!=0) { add_feature("IFX_SYSCOLUMNS"); }
                if (strstr((yyvsp[0].str),"sysindexes")!=0) { add_feature("IFX_SYSINDEXES"); }
                strcpy((yyval.str),A4GLSQLCV_check_tablename((yyvsp[0].str)));
                }
#line 7527 "y.tab.c" /* yacc.c:1652  */
    break;

  case 539:
#line 3186 "sql.yacc" /* yacc.c:1652  */
    {

	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str)));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7537 "y.tab.c" /* yacc.c:1652  */
    break;

  case 540:
#line 3191 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str)));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7546 "y.tab.c" /* yacc.c:1652  */
    break;

  case 541:
#line 3195 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename(NULL, A4GL_strip_quotes((yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7555 "y.tab.c" /* yacc.c:1652  */
    break;

  case 542:
#line 3199 "sql.yacc" /* yacc.c:1652  */
    {
             SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str)));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7564 "y.tab.c" /* yacc.c:1652  */
    break;

  case 543:
#line 3203 "sql.yacc" /* yacc.c:1652  */
    {
             SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-2].str),NULL, A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7573 "y.tab.c" /* yacc.c:1652  */
    break;

  case 544:
#line 3207 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-4].str), NULL,A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7582 "y.tab.c" /* yacc.c:1652  */
    break;

  case 545:
#line 3212 "sql.yacc" /* yacc.c:1652  */
    {
             SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename(NULL, (yyvsp[-2].str), A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
	}
#line 7591 "y.tab.c" /* yacc.c:1652  */
    break;

  case 546:
#line 3216 "sql.yacc" /* yacc.c:1652  */
    {
            SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename( (yyvsp[-4].str), (yyvsp[-2].str), A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str))));
	    ADDMAP("Use Table",(yyval.str));
	}
#line 7600 "y.tab.c" /* yacc.c:1652  */
    break;

  case 547:
#line 3220 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_db_tablename((yyvsp[-6].str), (yyvsp[-4].str), A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str))));
	     ADDMAP("Use Table",(yyval.str));
        }
#line 7609 "y.tab.c" /* yacc.c:1652  */
    break;

  case 548:
#line 3228 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str)));
        }
#line 7617 "y.tab.c" /* yacc.c:1652  */
    break;

  case 549:
#line 3231 "sql.yacc" /* yacc.c:1652  */
    {
	        SPRINTF1((yyval.str),"%s", A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[0].str)));
                ADDMAP("Use Index",(yyval.str));
        }
#line 7626 "y.tab.c" /* yacc.c:1652  */
    break;

  case 550:
#line 3236 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str)); ADDMAP("Use Index",(yyvsp[0].str)); }
#line 7632 "y.tab.c" /* yacc.c:1652  */
    break;

  case 551:
#line 3237 "sql.yacc" /* yacc.c:1652  */
    { SPRINTF3((yyval.str),"%s%s%s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str)); ADDMAP("Use Index",(yyval.str)); }
#line 7638 "y.tab.c" /* yacc.c:1652  */
    break;

  case 552:
#line 3238 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF2((yyval.str),"%s:%s", (yyvsp[-4].str), A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str)));
             ADDMAP("Use Index",(yyval.str));
        }
#line 7647 "y.tab.c" /* yacc.c:1652  */
    break;

  case 553:
#line 3243 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[-2].str)); ADDMAP("Use Index",(yyvsp[-2].str)); }
#line 7653 "y.tab.c" /* yacc.c:1652  */
    break;

  case 554:
#line 3244 "sql.yacc" /* yacc.c:1652  */
    { SPRINTF4((yyval.str),"%s@%s%s%s",(yyvsp[-4].str),(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str)); ADDMAP("Use Index",(yyval.str)); }
#line 7659 "y.tab.c" /* yacc.c:1652  */
    break;

  case 555:
#line 3245 "sql.yacc" /* yacc.c:1652  */
    {
	     SPRINTF3((yyval.str),"%s@%s:%s", (yyvsp[-6].str), (yyvsp[-4].str), A4GLSQLCV_ownerize_tablename((yyvsp[-2].str), (yyvsp[0].str)));
             ADDMAP("Use Index",(yyval.str));
        }
#line 7668 "y.tab.c" /* yacc.c:1652  */
    break;

  case 557:
#line 3256 "sql.yacc" /* yacc.c:1652  */
    {
                      (yyval.ptr)=A4GL_new_expr_simple_string(A4GL_get_clobbered_from((yyval.str)), ET_EXPR_IDENTIFIER);
	}
#line 7676 "y.tab.c" /* yacc.c:1652  */
    break;

  case 559:
#line 3262 "sql.yacc" /* yacc.c:1652  */
    { sprintf((yyval.str),".%s",(yyvsp[0].str)); }
#line 7682 "y.tab.c" /* yacc.c:1652  */
    break;

  case 561:
#line 3267 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str), A4GL_strip_quotes ((yyvsp[0].str)));}
#line 7688 "y.tab.c" /* yacc.c:1652  */
    break;

  case 562:
#line 3272 "sql.yacc" /* yacc.c:1652  */
    {(yyval.ptr_list)=0;}
#line 7694 "y.tab.c" /* yacc.c:1652  */
    break;

  case 566:
#line 3319 "sql.yacc" /* yacc.c:1652  */
    {
			int converted;
			(yyval.sql_string)=get_insert_cmd((yyvsp[0].insert_cmd),&converted);
			A4GL_free_associated_mem((yyvsp[0].insert_cmd));
			acl_free((yyvsp[0].insert_cmd));

		}
#line 7706 "y.tab.c" /* yacc.c:1652  */
    break;

  case 567:
#line 3326 "sql.yacc" /* yacc.c:1652  */
    {
			int converted;
			(yyval.sql_string)=get_update_cmd((yyvsp[0].update_cmd),&converted);
			A4GL_free_associated_mem((yyvsp[0].update_cmd));
			acl_free((yyvsp[0].update_cmd));
		}
#line 7717 "y.tab.c" /* yacc.c:1652  */
    break;

  case 568:
#line 3332 "sql.yacc" /* yacc.c:1652  */
    {
			int converted;
			(yyval.sql_string)=get_delete_cmd((yyvsp[0].delete_cmd),&converted);
			A4GL_free_associated_mem((yyvsp[0].delete_cmd));
			acl_free((yyvsp[0].delete_cmd));
		}
#line 7728 "y.tab.c" /* yacc.c:1652  */
    break;

  case 571:
#line 3347 "sql.yacc" /* yacc.c:1652  */
    { print_exec_select((yyvsp[0].sql_string));  }
#line 7734 "y.tab.c" /* yacc.c:1652  */
    break;

  case 572:
#line 3348 "sql.yacc" /* yacc.c:1652  */
    { print_exec_select((yyvsp[0].sql_string));  }
#line 7740 "y.tab.c" /* yacc.c:1652  */
    break;

  case 574:
#line 3350 "sql.yacc" /* yacc.c:1652  */
    { print_exec_select((yyvsp[0].sql_string));  }
#line 7746 "y.tab.c" /* yacc.c:1652  */
    break;

  case 575:
#line 3352 "sql.yacc" /* yacc.c:1652  */
    {
			print_sql_commit ((yyvsp[0].integer_val));
	}
#line 7754 "y.tab.c" /* yacc.c:1652  */
    break;

  case 576:
#line 3355 "sql.yacc" /* yacc.c:1652  */
    {print_unable_to_parse();}
#line 7760 "y.tab.c" /* yacc.c:1652  */
    break;

  case 577:
#line 3359 "sql.yacc" /* yacc.c:1652  */
    { (yyval.sql_string)=make_sql_string_and_free((yyvsp[-1].sql_string),acl_strdup((yyvsp[0].str)),0);
}
#line 7767 "y.tab.c" /* yacc.c:1652  */
    break;

  case 579:
#line 3368 "sql.yacc" /* yacc.c:1652  */
    {
			(yyval.sql_string)=make_select_stmt_v2("", (yyvsp[0].s_select),"");
			A4GL_free_select_stmt((yyvsp[0].s_select));
		}
#line 7776 "y.tab.c" /* yacc.c:1652  */
    break;

  case 580:
#line 3374 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 7782 "y.tab.c" /* yacc.c:1652  */
    break;

  case 581:
#line 3375 "sql.yacc" /* yacc.c:1652  */
    {
			strcpy((yyval.str),A4GLSQLCV_get_forupdate(NULL));
		}
#line 7790 "y.tab.c" /* yacc.c:1652  */
    break;

  case 582:
#line 3378 "sql.yacc" /* yacc.c:1652  */
    {
			strcpy((yyval.str),A4GLSQLCV_get_forupdate((yyvsp[0].str)));
		}
#line 7798 "y.tab.c" /* yacc.c:1652  */
    break;

  case 583:
#line 3383 "sql.yacc" /* yacc.c:1652  */
    { strcpy((yyval.str),(yyvsp[0].str)); }
#line 7804 "y.tab.c" /* yacc.c:1652  */
    break;

  case 584:
#line 3384 "sql.yacc" /* yacc.c:1652  */
    { sprintf((yyval.str),"%s,%s",(yyvsp[-2].str),(yyvsp[0].str)); }
#line 7810 "y.tab.c" /* yacc.c:1652  */
    break;

  case 586:
#line 3388 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s.%s",A4GLSQLCV_ownerize_tablename(NULL, (yyvsp[-2].str)),(yyvsp[0].str));}
#line 7816 "y.tab.c" /* yacc.c:1652  */
    break;

  case 587:
#line 3389 "sql.yacc" /* yacc.c:1652  */
    {
        sprintf((yyval.str),"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-4].str), (yyvsp[-2].str)), (yyvsp[0].str));
}
#line 7824 "y.tab.c" /* yacc.c:1652  */
    break;

  case 588:
#line 3399 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7830 "y.tab.c" /* yacc.c:1652  */
    break;

  case 589:
#line 3400 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7836 "y.tab.c" /* yacc.c:1652  */
    break;

  case 590:
#line 3401 "sql.yacc" /* yacc.c:1652  */
    { sprintf((yyval.str),"%s %s",(yyvsp[-1].str),(yyvsp[0].str)); print_exec_sql(acl_strdup((yyval.str))); }
#line 7842 "y.tab.c" /* yacc.c:1652  */
    break;

  case 591:
#line 3402 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7848 "y.tab.c" /* yacc.c:1652  */
    break;

  case 592:
#line 3403 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7854 "y.tab.c" /* yacc.c:1652  */
    break;

  case 593:
#line 3404 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7860 "y.tab.c" /* yacc.c:1652  */
    break;

  case 594:
#line 3405 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7866 "y.tab.c" /* yacc.c:1652  */
    break;

  case 595:
#line 3406 "sql.yacc" /* yacc.c:1652  */
    { print_exec_sql(acl_strdup((yyvsp[0].str))); }
#line 7872 "y.tab.c" /* yacc.c:1652  */
    break;

  case 596:
#line 3410 "sql.yacc" /* yacc.c:1652  */
    { 
	char *s;
	s=acl_strdup((yyvsp[0].str));
	(yyval.s_select_list_item)=new_select_list_item_column_from_transform(s);
	acl_free(s);
	}
#line 7883 "y.tab.c" /* yacc.c:1652  */
    break;

  case 597:
#line 3416 "sql.yacc" /* yacc.c:1652  */
    {  
		(yyval.s_select_list_item)=new_select_list_item_builtin_const(E_SLI_QUERY_PLACEHOLDER);}
#line 7890 "y.tab.c" /* yacc.c:1652  */
    break;

  case 598:
#line 3418 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.s_select_list_item)=new_select_list_item_replace_var((yyvsp[0].sql_string));
	}
#line 7898 "y.tab.c" /* yacc.c:1652  */
    break;

  case 599:
#line 3437 "sql.yacc" /* yacc.c:1652  */
    {
        add_feature("DATABASE_USED");
       conn_db((yyvsp[-1].str));
}
#line 7907 "y.tab.c" /* yacc.c:1652  */
    break;

  case 600:
#line 3445 "sql.yacc" /* yacc.c:1652  */
    {
		(yyval.sql_string)=acl_strdup((yyvsp[-1].str));
}
#line 7915 "y.tab.c" /* yacc.c:1652  */
    break;

  case 601:
#line 3452 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"(%s)",(yyvsp[-1].str));}
#line 7921 "y.tab.c" /* yacc.c:1652  */
    break;

  case 602:
#line 3453 "sql.yacc" /* yacc.c:1652  */
    { sprintf((yyval.str),"%s%s%s",(yyvsp[-2].str),(yyvsp[-1].str),(yyvsp[0].str));}
#line 7927 "y.tab.c" /* yacc.c:1652  */
    break;

  case 603:
#line 3454 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%d",atoi((yyvsp[0].str)));}
#line 7933 "y.tab.c" /* yacc.c:1652  */
    break;

  case 604:
#line 3455 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"(%s%s)",(yyvsp[-1].str),(yyvsp[0].str));}
#line 7939 "y.tab.c" /* yacc.c:1652  */
    break;

  case 605:
#line 3460 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"+");}
#line 7945 "y.tab.c" /* yacc.c:1652  */
    break;

  case 606:
#line 3461 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"-");}
#line 7951 "y.tab.c" /* yacc.c:1652  */
    break;

  case 607:
#line 3462 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"*");}
#line 7957 "y.tab.c" /* yacc.c:1652  */
    break;

  case 608:
#line 3463 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"/");}
#line 7963 "y.tab.c" /* yacc.c:1652  */
    break;

  case 609:
#line 3464 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"%");}
#line 7969 "y.tab.c" /* yacc.c:1652  */
    break;

  case 610:
#line 3469 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"+");}
#line 7975 "y.tab.c" /* yacc.c:1652  */
    break;

  case 611:
#line 3470 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"-");}
#line 7981 "y.tab.c" /* yacc.c:1652  */
    break;

  case 612:
#line 3486 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s", A4GLSQLCV_check_tablename((yyvsp[0].str)));}
#line 7987 "y.tab.c" /* yacc.c:1652  */
    break;

  case 613:
#line 3487 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s.*", A4GLSQLCV_ownerize_tablename(NULL,(yyvsp[-2].str)));}
#line 7993 "y.tab.c" /* yacc.c:1652  */
    break;

  case 614:
#line 3488 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s.%s", (yyvsp[-2].str),A4GLSQLCV_get_sqlconst ("rowid"));}
#line 7999 "y.tab.c" /* yacc.c:1652  */
    break;

  case 615:
#line 3489 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s.%s", A4GLSQLCV_ownerize_tablename(NULL,(yyvsp[-2].str)),(yyvsp[0].str));}
#line 8005 "y.tab.c" /* yacc.c:1652  */
    break;

  case 616:
#line 3490 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-4].str),(yyvsp[-2].str)),(yyvsp[0].str));}
#line 8011 "y.tab.c" /* yacc.c:1652  */
    break;

  case 617:
#line 3491 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-4].str),(yyvsp[-2].str)),(yyvsp[0].str));}
#line 8017 "y.tab.c" /* yacc.c:1652  */
    break;

  case 618:
#line 3492 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s", (yyvsp[-3].str)); strcpy((yyval.str), A4GLSQLCV_make_substr_s((yyvsp[-3].str), 1,(yyvsp[-1].str),0));}
#line 8023 "y.tab.c" /* yacc.c:1652  */
    break;

  case 619:
#line 3493 "sql.yacc" /* yacc.c:1652  */
    {char buff[256]; sprintf(buff,"%s.%s", A4GLSQLCV_ownerize_tablename(NULL,(yyvsp[-5].str)),(yyvsp[-3].str)); strcpy((yyval.str), A4GLSQLCV_make_substr_s(buff,1,(yyvsp[-1].str),0));}
#line 8029 "y.tab.c" /* yacc.c:1652  */
    break;

  case 620:
#line 3494 "sql.yacc" /* yacc.c:1652  */
    {char buff[256]; sprintf(buff,"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-7].str),(yyvsp[-5].str)), (yyvsp[-3].str)); strcpy((yyval.str), A4GLSQLCV_make_substr_s(buff,1,(yyvsp[-1].str),0));  }
#line 8035 "y.tab.c" /* yacc.c:1652  */
    break;

  case 621:
#line 3495 "sql.yacc" /* yacc.c:1652  */
    {char buff[256]; sprintf(buff,"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-7].str),(yyvsp[-5].str)), (yyvsp[-3].str));  strcpy((yyval.str), A4GLSQLCV_make_substr_s(buff,1,(yyvsp[-1].str),0)); }
#line 8041 "y.tab.c" /* yacc.c:1652  */
    break;

  case 622:
#line 3497 "sql.yacc" /* yacc.c:1652  */
    {sprintf((yyval.str),"%s", (yyvsp[-5].str)); strcpy((yyval.str), A4GLSQLCV_make_substr_s((yyvsp[-5].str), 2,(yyvsp[-3].str),(yyvsp[-1].str)));}
#line 8047 "y.tab.c" /* yacc.c:1652  */
    break;

  case 623:
#line 3498 "sql.yacc" /* yacc.c:1652  */
    {char buff[256]; sprintf(buff,"%s.%s", A4GLSQLCV_ownerize_tablename(NULL,(yyvsp[-7].str)),(yyvsp[-5].str)); strcpy((yyval.str), A4GLSQLCV_make_substr_s(buff,2,(yyvsp[-3].str),(yyvsp[-1].str)));}
#line 8053 "y.tab.c" /* yacc.c:1652  */
    break;

  case 624:
#line 3499 "sql.yacc" /* yacc.c:1652  */
    {char buff[256]; sprintf(buff,"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-9].str),(yyvsp[-7].str)), (yyvsp[-5].str)); strcpy((yyval.str), A4GLSQLCV_make_substr_s(buff,2,(yyvsp[-3].str),(yyvsp[-1].str)));  }
#line 8059 "y.tab.c" /* yacc.c:1652  */
    break;

  case 625:
#line 3500 "sql.yacc" /* yacc.c:1652  */
    {char buff[256]; sprintf(buff,"%s.%s", A4GLSQLCV_ownerize_tablename((yyvsp[-9].str),(yyvsp[-7].str)), (yyvsp[-5].str));  strcpy((yyval.str), A4GLSQLCV_make_substr_s(buff,2,(yyvsp[-3].str),(yyvsp[-1].str))); }
#line 8065 "y.tab.c" /* yacc.c:1652  */
    break;

  case 626:
#line 3505 "sql.yacc" /* yacc.c:1652  */
    {
                (yyval.s_select_list_item)=(yyvsp[0].s_select_list_item);
        }
#line 8073 "y.tab.c" /* yacc.c:1652  */
    break;

  case 627:
#line 3508 "sql.yacc" /* yacc.c:1652  */
    {
                (yyval.s_select_list_item)=new_select_list_item_cast((yyvsp[-2].s_select_list_item), (yyvsp[0].str));
        }
#line 8081 "y.tab.c" /* yacc.c:1652  */
    break;

  case 628:
#line 3517 "sql.yacc" /* yacc.c:1652  */
    { (yyvsp[0].s_select_list_item)=(yyvsp[0].s_select_list_item); }
#line 8087 "y.tab.c" /* yacc.c:1652  */
    break;

  case 629:
#line 3518 "sql.yacc" /* yacc.c:1652  */
    {(yyvsp[0].s_select_list_item)=(yyvsp[0].s_select_list_item);}
#line 8093 "y.tab.c" /* yacc.c:1652  */
    break;

  case 630:
#line 3519 "sql.yacc" /* yacc.c:1652  */
    {  (yyval.s_select_list_item)=new_select_list_item_sq(E_SQE_DONT_CARE,(yyvsp[0].s_select_list_item)); }
#line 8099 "y.tab.c" /* yacc.c:1652  */
    break;

  case 631:
#line 3520 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_sq(E_SQE_ALL,(yyvsp[0].s_select_list_item)); }
#line 8105 "y.tab.c" /* yacc.c:1652  */
    break;

  case 632:
#line 3521 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_sq(E_SQE_ANY,(yyvsp[0].s_select_list_item)); }
#line 8111 "y.tab.c" /* yacc.c:1652  */
    break;

  case 633:
#line 3522 "sql.yacc" /* yacc.c:1652  */
    { (yyval.s_select_list_item)=new_select_list_item_sq(E_SQE_SOME,(yyvsp[0].s_select_list_item)); }
#line 8117 "y.tab.c" /* yacc.c:1652  */
    break;

  case 634:
#line 3526 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),"");}
#line 8123 "y.tab.c" /* yacc.c:1652  */
    break;

  case 635:
#line 3527 "sql.yacc" /* yacc.c:1652  */
    {strcpy((yyval.str),(yyvsp[0].str));}
#line 8129 "y.tab.c" /* yacc.c:1652  */
    break;

  case 636:
#line 3541 "sql.yacc" /* yacc.c:1652  */
    {
	(yyval.integer_val)=-1;
}
#line 8137 "y.tab.c" /* yacc.c:1652  */
    break;


#line 8141 "y.tab.c" /* yacc.c:1652  */
      default: break;
    }
  /* User semantic actions sometimes alter yychar, and that requires
     that yytoken be updated with the new translation.  We take the
     approach of translating immediately before every use of yytoken.
     One alternative is translating here after every semantic action,
     but that translation would be missed if the semantic action invokes
     YYABORT, YYACCEPT, or YYERROR immediately after altering yychar or
     if it invokes YYBACKUP.  In the case of YYABORT or YYACCEPT, an
     incorrect destructor might then be invoked immediately.  In the
     case of YYERROR or YYBACKUP, subsequent parser actions might lead
     to an incorrect destructor call or verbose syntax error message
     before the lookahead is translated.  */
  YY_SYMBOL_PRINT ("-> $$ =", yyr1[yyn], &yyval, &yyloc);

  YYPOPSTACK (yylen);
  yylen = 0;
  YY_STACK_PRINT (yyss, yyssp);

  *++yyvsp = yyval;

  /* Now 'shift' the result of the reduction.  Determine what state
     that goes to, based on the state we popped back to and the rule
     number reduced by.  */
  {
    const int yylhs = yyr1[yyn] - YYNTOKENS;
    const int yyi = yypgoto[yylhs] + *yyssp;
    yystate = (0 <= yyi && yyi <= YYLAST && yycheck[yyi] == *yyssp
               ? yytable[yyi]
               : yydefgoto[yylhs]);
  }

  goto yynewstate;


/*--------------------------------------.
| yyerrlab -- here on detecting error.  |
`--------------------------------------*/
yyerrlab:
  /* Make sure we have latest lookahead translation.  See comments at
     user semantic actions for why this is necessary.  */
  yytoken = yychar == YYEMPTY ? YYEMPTY : YYTRANSLATE (yychar);

  /* If not already recovering from an error, report this error.  */
  if (!yyerrstatus)
    {
      ++yynerrs;
#if ! YYERROR_VERBOSE
      yyerror (YY_("syntax error"));
#else
# define YYSYNTAX_ERROR yysyntax_error (&yymsg_alloc, &yymsg, \
                                        yyssp, yytoken)
      {
        char const *yymsgp = YY_("syntax error");
        int yysyntax_error_status;
        yysyntax_error_status = YYSYNTAX_ERROR;
        if (yysyntax_error_status == 0)
          yymsgp = yymsg;
        else if (yysyntax_error_status == 1)
          {
            if (yymsg != yymsgbuf)
              YYSTACK_FREE (yymsg);
            yymsg = (char *) YYSTACK_ALLOC (yymsg_alloc);
            if (!yymsg)
              {
                yymsg = yymsgbuf;
                yymsg_alloc = sizeof yymsgbuf;
                yysyntax_error_status = 2;
              }
            else
              {
                yysyntax_error_status = YYSYNTAX_ERROR;
                yymsgp = yymsg;
              }
          }
        yyerror (yymsgp);
        if (yysyntax_error_status == 2)
          goto yyexhaustedlab;
      }
# undef YYSYNTAX_ERROR
#endif
    }



  if (yyerrstatus == 3)
    {
      /* If just tried and failed to reuse lookahead token after an
         error, discard it.  */

      if (yychar <= YYEOF)
        {
          /* Return failure if at end of input.  */
          if (yychar == YYEOF)
            YYABORT;
        }
      else
        {
          yydestruct ("Error: discarding",
                      yytoken, &yylval);
          yychar = YYEMPTY;
        }
    }

  /* Else will try to reuse lookahead token after shifting the error
     token.  */
  goto yyerrlab1;


/*---------------------------------------------------.
| yyerrorlab -- error raised explicitly by YYERROR.  |
`---------------------------------------------------*/
yyerrorlab:
  /* Pacify compilers when the user code never invokes YYERROR and the
     label yyerrorlab therefore never appears in user code.  */
  if (0)
    YYERROR;

  /* Do not reclaim the symbols of the rule whose action triggered
     this YYERROR.  */
  YYPOPSTACK (yylen);
  yylen = 0;
  YY_STACK_PRINT (yyss, yyssp);
  yystate = *yyssp;
  goto yyerrlab1;


/*-------------------------------------------------------------.
| yyerrlab1 -- common code for both syntax error and YYERROR.  |
`-------------------------------------------------------------*/
yyerrlab1:
  yyerrstatus = 3;      /* Each real token shifted decrements this.  */

  for (;;)
    {
      yyn = yypact[yystate];
      if (!yypact_value_is_default (yyn))
        {
          yyn += YYTERROR;
          if (0 <= yyn && yyn <= YYLAST && yycheck[yyn] == YYTERROR)
            {
              yyn = yytable[yyn];
              if (0 < yyn)
                break;
            }
        }

      /* Pop the current state because it cannot handle the error token.  */
      if (yyssp == yyss)
        YYABORT;


      yydestruct ("Error: popping",
                  yystos[yystate], yyvsp);
      YYPOPSTACK (1);
      yystate = *yyssp;
      YY_STACK_PRINT (yyss, yyssp);
    }

  YY_IGNORE_MAYBE_UNINITIALIZED_BEGIN
  *++yyvsp = yylval;
  YY_IGNORE_MAYBE_UNINITIALIZED_END


  /* Shift the error token.  */
  YY_SYMBOL_PRINT ("Shifting", yystos[yyn], yyvsp, yylsp);

  yystate = yyn;
  goto yynewstate;


/*-------------------------------------.
| yyacceptlab -- YYACCEPT comes here.  |
`-------------------------------------*/
yyacceptlab:
  yyresult = 0;
  goto yyreturn;


/*-----------------------------------.
| yyabortlab -- YYABORT comes here.  |
`-----------------------------------*/
yyabortlab:
  yyresult = 1;
  goto yyreturn;


#if !defined yyoverflow || YYERROR_VERBOSE
/*-------------------------------------------------.
| yyexhaustedlab -- memory exhaustion comes here.  |
`-------------------------------------------------*/
yyexhaustedlab:
  yyerror (YY_("memory exhausted"));
  yyresult = 2;
  /* Fall through.  */
#endif


/*-----------------------------------------------------.
| yyreturn -- parsing is finished, return the result.  |
`-----------------------------------------------------*/
yyreturn:
  if (yychar != YYEMPTY)
    {
      /* Make sure we have latest lookahead translation.  See comments at
         user semantic actions for why this is necessary.  */
      yytoken = YYTRANSLATE (yychar);
      yydestruct ("Cleanup: discarding lookahead",
                  yytoken, &yylval);
    }
  /* Do not reclaim the symbols of the rule whose action triggered
     this YYABORT or YYACCEPT.  */
  YYPOPSTACK (yylen);
  YY_STACK_PRINT (yyss, yyssp);
  while (yyssp != yyss)
    {
      yydestruct ("Cleanup: popping",
                  yystos[*yyssp], yyvsp);
      YYPOPSTACK (1);
    }
#ifndef yyoverflow
  if (yyss != yyssa)
    YYSTACK_FREE (yyss);
#endif
#if YYERROR_VERBOSE
  if (yymsg != yymsgbuf)
    YYSTACK_FREE (yymsg);
#endif
  return yyresult;
}
#line 3544 "sql.yacc" /* yacc.c:1918  */


#if LEX_YY_PREGEN
#include "../../tools/no_yacc/cygwin/compilers/sql/lex.sqlparse_yy.c"
#else
#include "lex.yy.c"
#endif
#include "util.c"
#include "cmds.c"
