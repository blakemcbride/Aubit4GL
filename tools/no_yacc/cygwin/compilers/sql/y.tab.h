/* A Bison parser, made by GNU Bison 3.3.  */

/* Bison interface for Yacc-like parsers in C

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

/* Undocumented macros, especially those whose name start with YY_,
   are private implementation details.  Do not rely on them.  */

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
#line 145 "sql.yacc" /* yacc.c:1921  */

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



#line 735 "y.tab.h" /* yacc.c:1921  */
};

typedef union YYSTYPE YYSTYPE;
# define YYSTYPE_IS_TRIVIAL 1
# define YYSTYPE_IS_DECLARED 1
#endif


extern YYSTYPE sqlparse_yylval;

int sqlparse_yyparse (void);

#endif /* !YY_SQLPARSE_YY_Y_TAB_H_INCLUDED  */
