dnl =================================================================
dnl m4/aubit_sql.m4 — SQL backends (postgres, mysql, sqlite, informix, odbc)
dnl
dnl Each check sets:
dnl   HAVE_<BACKEND>       -- 1 if detected
dnl   <BACKEND>_CFLAGS     -- flags to add when compiling against it
dnl   <BACKEND>_LIBS       -- link flags
dnl
dnl One is selected as the default at the end via AUBIT_DEFAULT_DRIVERS.
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_SQL], [

  dnl ---- default every output var so templates always substitute ----
  HAVE_PGSQL=0; HAVE_PGSQL_LIB=0; PGSQL_CFLAGS=; PGSQL_LIBS=; PGSQL_INCDIR=; PGSQL_LIBDIR=; PGSQL_LFLAGS=; PGSQL_INCLUDE=; LIBPQ_FE_H_IFLAGS=; POSTGRESDIR=
  PG_ESQLC=; PG_ESQLC_HASV3=0; ECPG_IFLAGS=; ECPG_LFLAGS=; ECPG_INCDIR=; ECPG_LIBDIR=; ECPG_HAVE_ECPGGET_PGCONN=0
  HAVE_PGODBC=0; PGODBC_INCLUDE=; PGODBC_LFLAGS=; PGODBC_LIBNAME=
  SQL_MYSQL=no; SQL_MYSQL_EMB=no; MYSQL_IFLAGS=; MYSQL_LFLAGS=
  HAVE_SQLITE=0; SQLITE_LDPATH=; SQLITE_LDPATH2=; SQLITE_LIBNAME=; SQLITE_ODBC=0; SQLITE_ODBC_LIBDIR=; SQLITE_ODBC_LIBNAME_SHARED=; SQLITE_ODBC_LIBNAME_STATIC=; SQLITE_ODBC_VER=
  HAVE_IFX=0; IFMX_ESQLC=no; IFX_LIBS=; INFORMIXC=; INFORMIXDIR=; INFORMIXDIR_UNQUOTED=; HAVE_IFX_IUS=0
  IFX_ESQL_FLAGS="-EUHAVE_IFX_IUS"
  HAVE_UNIXODBC=0; UNIXODBC_INCLUDE=; UNIXODBC_LFLAGS=; UNIXODBC_LIBS=
  HAVE_IODBC=0; IODBC_INCLUDE=; IODBC_LFLAGS=; IODBC_LIBS=
  HAVE_SAPODBC=0; SAPODBC_INCLUDE=; SAPODBC_LFLAGS=
  HAVE_CODBC=0; HAVE_ESOOB=0

  dnl ---------------- PostgreSQL (libpq) ----------------
  if test "$with_postgresql" != "no"; then
    if test "$with_postgresql" = "yes" -o "$with_postgresql" = "check"; then
      dnl Look for libpq in three ways, because distributions disagree about
      dnl where it lives:
      dnl
      dnl   Debian/Ubuntu  libpq.pc and pg_config are both on the default
      dnl                  paths, so pkg-config alone is enough.
      dnl   RHEL/Alma/Rocky with the PGDG packages, everything is under
      dnl                  /usr/pgsql-NN and NONE of it is on the default
      dnl                  PATH or PKG_CONFIG_PATH - so pkg-config and a bare
      dnl                  pg_config both come up empty, and postgres looks
      dnl                  absent when it is installed.
      dnl   source builds  usually /usr/local/pgsql.
      dnl
      dnl Whatever answers, the result is verified below by actually compiling
      dnl against libpq-fe.h, so a stale pg_config cannot produce a false
      dnl positive.
      PKG_CHECK_MODULES([PGSQL], [libpq >= 9.6],
        [HAVE_PGSQL=1; HAVE_PGSQL_LIB=1],
        [
          AC_MSG_NOTICE([libpq not found via pkg-config; looking for pg_config])
          AC_PATH_PROG([PG_CONFIG], [pg_config])

          if test -z "$PG_CONFIG"; then
            dnl Versioned installs, newest first. sort -V keeps pgsql-9 below
            dnl pgsql-18, which a plain sort would not.
            AC_MSG_CHECKING([for a versioned PostgreSQL install])
            for aubit_pg_dir in `ls -d /usr/pgsql-* /usr/local/pgsql-* /opt/pgsql-* /usr/local/pgsql /usr/pgsql 2>/dev/null | sort -Vr`; do
              if test -x "$aubit_pg_dir/bin/pg_config"; then
                PG_CONFIG="$aubit_pg_dir/bin/pg_config"
                break
              fi
            done
            if test -n "$PG_CONFIG"; then
              AC_MSG_RESULT([$PG_CONFIG])
            else
              AC_MSG_RESULT([none])
            fi
          fi

          if test -n "$PG_CONFIG"; then
            PGSQL_INCDIR=`$PG_CONFIG --includedir`
            PGSQL_LIBDIR=`$PG_CONFIG --libdir`
            PGSQL_CFLAGS="-I$PGSQL_INCDIR"
            PGSQL_LIBS="-L$PGSQL_LIBDIR -lpq"
            HAVE_PGSQL=1; HAVE_PGSQL_LIB=1
          else
            dnl Last resort: the header may be installed without either tool,
            dnl which is how some distribution packages ship it.
            AC_MSG_CHECKING([for libpq-fe.h in the usual places])
            for aubit_pg_inc in /usr/include /usr/include/postgresql /usr/include/pgsql \
                                /usr/local/include /usr/local/include/postgresql \
                                /usr/local/pgsql/include; do
              if test -f "$aubit_pg_inc/libpq-fe.h"; then
                PGSQL_INCDIR="$aubit_pg_inc"
                PGSQL_CFLAGS="-I$aubit_pg_inc"
                PGSQL_LIBS="-lpq"
                HAVE_PGSQL=1; HAVE_PGSQL_LIB=1
                break
              fi
            done
            if test "$HAVE_PGSQL" = "1"; then
              AC_MSG_RESULT([$PGSQL_INCDIR])
            else
              AC_MSG_RESULT([no])
            fi
          fi
        ])

      dnl Prove whatever was found actually compiles and links, so a wrong or
      dnl stale answer is reported as "not found" rather than breaking make.
      if test "$HAVE_PGSQL" = "1"; then
        aubit_pg_save_CPPFLAGS="$CPPFLAGS"; aubit_pg_save_LIBS="$LIBS"
        CPPFLAGS="$CPPFLAGS $PGSQL_CFLAGS"; LIBS="$PGSQL_LIBS $LIBS"
        AC_CHECK_HEADER([libpq-fe.h], [],
          [AC_MSG_WARN([libpq-fe.h not usable with $PGSQL_CFLAGS - disabling PostgreSQL])
           HAVE_PGSQL=0; HAVE_PGSQL_LIB=0])
        if test "$HAVE_PGSQL" = "1"; then
          AC_CHECK_LIB([pq], [PQconnectdb], [],
            [AC_MSG_WARN([libpq will not link with $PGSQL_LIBS - disabling PostgreSQL])
             HAVE_PGSQL=0; HAVE_PGSQL_LIB=0])
        fi
        CPPFLAGS="$aubit_pg_save_CPPFLAGS"; LIBS="$aubit_pg_save_LIBS"
      fi
    else
      PGSQL_CFLAGS="-I$with_postgresql/include"
      PGSQL_LIBS="-L$with_postgresql/lib -lpq"
      PGSQL_INCDIR="$with_postgresql/include"
      PGSQL_LIBDIR="$with_postgresql/lib"
      HAVE_PGSQL=1; HAVE_PGSQL_LIB=1
    fi

    if test "$HAVE_PGSQL" = "1"; then
      AC_DEFINE([HAVE_PGSQL], [1], [Have PostgreSQL libpq])
      LIBPQ_FE_H_IFLAGS="$PGSQL_CFLAGS"
      PGSQL_LFLAGS="$PGSQL_LIBS"
      PGSQL_INCLUDE="$PGSQL_CFLAGS"

      dnl look for informix/esql/decimal.h in common shipping locations
      save_CPPFLAGS="$CPPFLAGS"; CPPFLAGS="$CPPFLAGS $PGSQL_CFLAGS"
      AC_CHECK_HEADER([pgsql/informix/esql/decimal.h],
        [AC_DEFINE([HAVE_PGSQL_INFORMIX_ESQL_DECIMAL_H], [1],
          [Have pgsql/informix/esql/decimal.h])])
      AC_CHECK_HEADER([postgresql/informix/esql/decimal.h],
        [AC_DEFINE([HAVE_POSTGRESQL_INFORMIX_ESQL_DECIMAL_H], [1],
          [Have postgresql/informix/esql/decimal.h])])
      AC_CHECK_HEADER([pg/informix/esql/decimal.h],
        [AC_DEFINE([HAVE_PG_INFORMIX_ESQL_DECIMAL_H], [1],
          [Have pg/informix/esql/decimal.h])])
      dnl With a versioned prefix - the PGDG layout, /usr/pgsql-NN - the
      dnl headers sit directly under the include directory, so the path
      dnl relative to -I is a bare informix/esql/decimal.h with no
      dnl distribution directory in front of it.
      AC_CHECK_HEADER([informix/esql/decimal.h],
        [AC_DEFINE([HAVE_PG_INFORMIX_ESQL_DECIMAL_H], [1],
          [Have informix/esql/decimal.h])])
      CPPFLAGS="$save_CPPFLAGS"
    fi
  fi
  AC_SUBST([HAVE_PGSQL])
  AC_SUBST([HAVE_PGSQL_LIB])
  AC_SUBST([PGSQL_CFLAGS])
  AC_SUBST([PGSQL_LIBS])
  AC_SUBST([PGSQL_LFLAGS])
  AC_SUBST([PGSQL_INCLUDE])
  AC_SUBST([PGSQL_INCDIR])
  AC_SUBST([PGSQL_LIBDIR])
  AC_SUBST([LIBPQ_FE_H_IFLAGS])
  AC_SUBST([POSTGRESDIR])

  dnl ---------------- PostgreSQL ECPG (embedded SQL) ----------------
  if test "$with_ecpg" != "no" -a "$HAVE_PGSQL" = "1"; then
    AC_PATH_PROG([PG_ESQLC], [ecpg])
    if test -n "$PG_ESQLC"; then
      AC_MSG_CHECKING([ecpg version])
      PG_ESQLC_VER=`$PG_ESQLC --version 2>/dev/null | head -1`
      AC_MSG_RESULT([$PG_ESQLC_VER])
      PG_ESQLC_HASV3=1
      ECPG_INCDIR="$PGSQL_INCDIR"
      ECPG_LIBDIR="$PGSQL_LIBDIR"
      ECPG_IFLAGS="$PGSQL_CFLAGS"
      ECPG_LFLAGS="$PGSQL_LIBS -lecpg"

      save_LIBS="$LIBS"; LIBS="$LIBS $ECPG_LFLAGS"
      AC_CHECK_FUNCS([ECPGget_PGconn], [ECPG_HAVE_ECPGGET_PGCONN=1])
      AC_CHECK_FUNCS([ECPGget_connection])
      AC_CHECK_FUNCS([ECPG_get_connection])
      LIBS="$save_LIBS"
    fi
  fi
  AC_SUBST([PG_ESQLC])
  AC_SUBST([PG_ESQLC_HASV3])
  AC_SUBST([ECPG_IFLAGS])
  AC_SUBST([ECPG_LFLAGS])
  AC_SUBST([ECPG_INCDIR])
  AC_SUBST([ECPG_LIBDIR])
  AC_SUBST([ECPG_HAVE_ECPGGET_PGCONN])

  dnl ---------------- MySQL / MariaDB ----------------
  if test "$with_mysql" != "no"; then
    PKG_CHECK_MODULES([MYSQL], [mariadb],
      [SQL_MYSQL=yes
       MYSQL_IFLAGS="$MYSQL_CFLAGS"
       MYSQL_LFLAGS="$MYSQL_LIBS"
       AC_DEFINE([HAVE_MYSQL], [1], [Have MySQL/MariaDB client])],
      [PKG_CHECK_MODULES([MYSQL], [mysqlclient],
        [SQL_MYSQL=yes
         MYSQL_IFLAGS="$MYSQL_CFLAGS"
         MYSQL_LFLAGS="$MYSQL_LIBS"
         AC_DEFINE([HAVE_MYSQL], [1], [Have MySQL/MariaDB client])],
        [SQL_MYSQL=no])])
  fi
  AC_SUBST([SQL_MYSQL])
  AC_SUBST([SQL_MYSQL_EMB])
  AC_SUBST([MYSQL_IFLAGS])
  AC_SUBST([MYSQL_LFLAGS])

  dnl ---------------- SQLite3 ----------------
  if test "$with_sqlite" != "no"; then
    PKG_CHECK_MODULES([SQLITE3], [sqlite3],
      [HAVE_SQLITE=1
       SQLITE_LIBNAME="sqlite3"
       AC_DEFINE([HAVE_SQLITE], [1], [Have SQLite3])],
      [HAVE_SQLITE=0])
  fi
  AC_SUBST([HAVE_SQLITE])
  AC_SUBST([SQLITE_LDPATH])
  AC_SUBST([SQLITE_LDPATH2])
  AC_SUBST([SQLITE_LIBNAME])
  AC_SUBST([SQLITE_ODBC])
  AC_SUBST([SQLITE_ODBC_LIBDIR])
  AC_SUBST([SQLITE_ODBC_LIBNAME_SHARED])
  AC_SUBST([SQLITE_ODBC_LIBNAME_STATIC])
  AC_SUBST([SQLITE_ODBC_VER])
  AC_SUBST([SQLITE3_CFLAGS])
  AC_SUBST([SQLITE3_LIBS])

  dnl ---------------- Informix ESQL/C ----------------
  dnl Original target. Only activates when --with-informix=PATH or $INFORMIXDIR set.
  if test "$with_informix" = "yes" -o "$with_informix" = "check"; then
    if test -n "$INFORMIXDIR"; then
      with_informix="$INFORMIXDIR"
    else
      _esql=$(command -v esql 2>/dev/null)
      if test -n "$_esql" -a -x "$_esql"; then
        with_informix=$(cd "$(dirname "$_esql")/.." && pwd)
      fi
    fi
  fi
  if test -n "$with_informix" -a "$with_informix" != "no" -a "$with_informix" != "check"; then
    if test -x "$with_informix/bin/esql"; then
      HAVE_IFX=1
      INFORMIXDIR="$with_informix"
      INFORMIXDIR_UNQUOTED="$with_informix"
      INFORMIXC="$CC"
      IFMX_ESQLC="$with_informix/bin/esql"
      AC_DEFINE([HAVE_IFX], [1], [Have Informix ESQL/C])
      AC_MSG_NOTICE([Informix ESQL/C found at $with_informix])

      dnl Ask the CSDK for its own link line, as the pre-2026 configure.in did,
      dnl rather than guessing at the -lif* list. It contributes things that
      dnl cannot be guessed and that libSQL_esql really needs at dlopen() time,
      dnl notably lib/esql/checkapi.o (which defines ifx_checkAPI, referenced by
      dnl libifos/libifgen/libifsql) plus -lcrypt, -ldl and -lpthread. Without
      dnl them the plug-in loads only if the CLI library happens to be
      dnl preloaded. -lm is dropped exactly as the old script did.
      AC_MSG_CHECKING([Informix ESQL/C link libraries])
      IFX_LIBS=`INFORMIXDIR="$with_informix" "$IFMX_ESQLC" -libs 2>/dev/null | sed -e 's/^-lm$//'`
      IFX_LIBS=`echo $IFX_LIBS | sed \
        -e 's/Libraries to be used://g' \
        -e 's/esql: error -55923: No source or object file\.//g'`
      if test -z "$IFX_LIBS"; then
        AC_MSG_RESULT([none reported -- falling back to a default list])
        AC_MSG_WARN([$IFMX_ESQLC -libs produced nothing; libSQL_esql may have unresolved symbols])
        IFX_LIBS="-lifsql -lifasf -lifgen -lifos -lifgls -lifglx"
      else
        AC_MSG_RESULT([$IFX_LIBS])
      fi
      IFX_LIBS="-L$with_informix/lib -L$with_informix/lib/esql $IFX_LIBS"

      dnl HAVE_IFX_IUS gates the IUS (Universal Server) extensions used by
      dnl tools/asql/infx.c. Restored from the pre-2026 configure.in: parse
      dnl `esql -V`, e.g. "IBM Informix-ESQL Version 4.50.FC12W5" -> 450,
      dnl and define it when >= 290. Unlike the old script an unparsable
      dnl version warns instead of aborting configure.
      AC_MSG_CHECKING([Informix ESQL/C version])
      _ifx_esqlv=`"$IFMX_ESQLC" -V 2>/dev/null | sed -n 1p | \
        sed -e 's/.*-ESQL Version *//' -e 's/\.//' -e 's/\..*//'`
      case $_ifx_esqlv in
        ''|*[[!0-9]]*)
          AC_MSG_RESULT([unparsable -- assuming no IUS support])
          AC_MSG_WARN([could not read a version from $IFMX_ESQLC -V; HAVE_IFX_IUS left at 0])
          HAVE_IFX_IUS=0
          IFX_ESQL_FLAGS="-EUHAVE_IFX_IUS"
          ;;
        *)
          AC_MSG_RESULT([$_ifx_esqlv])
          if test "$_ifx_esqlv" -ge 290; then
            HAVE_IFX_IUS=1
            AC_DEFINE([HAVE_IFX_IUS], [1],
              [Informix ESQL/C 2.90+ (IUS extensions available)])
            IFX_ESQL_FLAGS="-EDHAVE_IFX_IUS"
          else
            HAVE_IFX_IUS=0
            IFX_ESQL_FLAGS="-EUHAVE_IFX_IUS"
          fi
          ;;
      esac
    else
      AC_MSG_WARN([--with-informix=$with_informix but $with_informix/bin/esql not found])
    fi
  fi
  AC_SUBST([HAVE_IFX])
  AC_SUBST([HAVE_IFX_IUS])
  AC_SUBST([IFX_ESQL_FLAGS])
  AC_SUBST([IFMX_ESQLC])
  AC_SUBST([IFX_LIBS])
  AC_SUBST([INFORMIXC])
  AC_SUBST([INFORMIXDIR])
  AC_SUBST([INFORMIXDIR_UNQUOTED])

  dnl ---------------- unixODBC ----------------
  if test "$with_unixodbc" != "no"; then
    PKG_CHECK_MODULES([UNIXODBC], [odbc],
      [HAVE_UNIXODBC=1
       UNIXODBC_INCLUDE="$UNIXODBC_CFLAGS"
       UNIXODBC_LFLAGS="$UNIXODBC_LIBS"
       AC_DEFINE([HAVE_UNIXODBC], [1], [Have unixODBC])],
      [HAVE_UNIXODBC=0])
  fi
  AC_SUBST([HAVE_UNIXODBC])
  AC_SUBST([UNIXODBC_INCLUDE])
  AC_SUBST([UNIXODBC_LFLAGS])
  AC_SUBST([UNIXODBC_LIBS])

  dnl ---------------- iODBC ----------------
  if test "$with_iodbc" = "yes"; then
    PKG_CHECK_MODULES([IODBC], [libiodbc],
      [HAVE_IODBC=1
       IODBC_INCLUDE="$IODBC_CFLAGS"
       IODBC_LFLAGS="$IODBC_LIBS"
       AC_DEFINE([HAVE_IODBC], [1], [Have iODBC])
       AC_DEFINE([HAVE_IODBC_HEADERS], [1], [Have iODBC headers])],
      [HAVE_IODBC=0])
  fi
  AC_SUBST([HAVE_IODBC])
  AC_SUBST([IODBC_INCLUDE])
  AC_SUBST([IODBC_LFLAGS])
  AC_SUBST([IODBC_LIBS])

  dnl ---------------- Dead/unused subsystems: emit empty placeholders ----------------
  dnl These AC_SUBSTs exist only so the legacy Makefile-common.in template still
  dnl expands cleanly. The Phase 3 rewrite of that file removes them.
  AC_SUBST([HAVE_PGODBC])
  AC_SUBST([PGODBC_INCLUDE])
  AC_SUBST([PGODBC_LFLAGS])
  AC_SUBST([PGODBC_LIBNAME])
  AC_SUBST([HAVE_SAPODBC])
  AC_SUBST([SAPODBC_INCLUDE])
  AC_SUBST([SAPODBC_LFLAGS])
  AC_SUBST([HAVE_INGRES_ESQLC], [0])
  AC_SUBST([INGRES_ESQLC], [])
  AC_SUBST([INGRES_INST_PATH], [])
  AC_SUBST([SAPDB_ESQLC], [])
  AC_SUBST([SAPDB_INCDIR], [])
  AC_SUBST([SAPDB_LIBDIR], [])
  AC_SUBST([SAPDB_ODBC_ADDLIBS], [])
  AC_SUBST([Q_ESQLC], [])
])
