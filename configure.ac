dnl ============================================================
dnl Aubit4GL — configure.ac
dnl
dnl Greenfield rewrite of configure.in (2026-04).
dnl Supports: Linux (glibc + musl), macOS (Intel + Apple Silicon),
dnl           WSL2, MinGW-w64, FreeBSD.
dnl Requires: autoconf 2.71+, libtool 2.4+, pkg-config.
dnl
dnl See BUILD_MODERNIZATION/PLAN.md for the full design note.
dnl ============================================================

AC_PREREQ([2.71])

dnl ---- Version is maintained in tools/project/{version,build} -------
m4_define([aubit_version],
  m4_esyscmd_s([cat tools/project/version 2>/dev/null || echo 0.0]))
m4_define([aubit_build],
  m4_esyscmd_s([cat tools/project/build 2>/dev/null || echo 0]))

AC_INIT([Aubit4GL],
        [aubit_version.aubit_build],
        [aubit4gl-discuss@lists.sourceforge.net],
        [aubit4gl])

AC_CONFIG_SRCDIR([incl/a4gl_libaubit4gl.h])
AC_CONFIG_AUX_DIR([etc/config])
AC_CONFIG_MACRO_DIRS([m4])

dnl incl/a4gl_incl_config.h is included by incl/a4gl_libaubit4gl.h, so it must
dnl exist for anything to compile. Generate it here rather than relying on a
dnl stale copy in the working tree: $(DEFS) is not plumbed into
dnl incl/Makefile-common, so AC_DEFINE results reach C code ONLY through this
dnl header.
dnl
dnl Standard autoheader semantics: a symbol is defined (to 1) only when the
dnl check succeeds, and left undefined otherwise. The pre-2026 header instead
dnl defined EVERY symbol as 0 or 1, which quietly made '#ifdef HAVE_X' true
dnl even where X was 0. Aubit code tests these with '#if HAVE_X', where an
dnl undefined symbol evaluates to 0, so no fallback defaults are needed.
AC_CONFIG_HEADERS([incl/a4gl_incl_config.h])


AUBIT_VERSION=aubit_version
AUBIT_BUILD=aubit_build
AC_SUBST([AUBIT_VERSION])
AC_SUBST([AUBIT_BUILD])
AC_DEFINE_UNQUOTED([AUBIT_VERSION], ["$AUBIT_VERSION"],
  [Aubit4GL release version])
AC_DEFINE_UNQUOTED([AUBIT_BUILD],   ["$AUBIT_BUILD"],
  [Aubit4GL build number])

COMPILE_DATE=`date -u '+%Y-%m-%d %H:%M:%S UTC' 2>/dev/null || echo unknown`
AC_SUBST([COMPILE_DATE])

dnl ============================================================
dnl                        Host / target
dnl ============================================================

AC_CANONICAL_HOST

AUBIT_HOST_OS=unknown
AUBIT_SHARED_EXT=.so
AUBIT_EXE_EXT=
AUBIT_RPATH_FLAG='-Wl,-rpath,'
AUBIT_SHARED_FLAG='-shared'
AUBIT_PIC_FLAG='-fPIC'

case $host_os in
  linux-gnu*|linux-musl*|linux*)
    AUBIT_HOST_OS=linux
    AC_DEFINE([AUBIT_LINUX], [1], [Building for Linux])
    ;;
  darwin*)
    AUBIT_HOST_OS=darwin
    AUBIT_SHARED_EXT=.dylib
    AUBIT_RPATH_FLAG='-Wl,-rpath,'
    AUBIT_SHARED_FLAG='-dynamiclib'
    AC_DEFINE([AUBIT_DARWIN], [1], [Building for macOS])
    ;;
  freebsd*)
    AUBIT_HOST_OS=freebsd
    AC_DEFINE([AUBIT_FREEBSD], [1], [Building for FreeBSD])
    ;;
  mingw*|msys*)
    AUBIT_HOST_OS=mingw
    AUBIT_SHARED_EXT=.dll
    AUBIT_EXE_EXT=.exe
    AUBIT_RPATH_FLAG=''
    AUBIT_SHARED_FLAG='-shared'
    AUBIT_PIC_FLAG=''
    AC_DEFINE([AUBIT_MINGW], [1], [Building for Windows via MinGW-w64])
    AC_DEFINE([__MINGW32__], [1], [MinGW32 compatibility flag for legacy code])
    ;;
  *)
    AC_MSG_ERROR([Unsupported host OS: $host_os (supported: linux, darwin, freebsd, mingw)])
    ;;
esac

AUBIT_HOST_CPU=unknown
case $host_cpu in
  x86_64|amd64)      AUBIT_HOST_CPU=x86_64  ;;
  aarch64|arm64)     AUBIT_HOST_CPU=aarch64 ;;
  i?86)              AUBIT_HOST_CPU=i386    ;;
  arm*)              AUBIT_HOST_CPU=arm     ;;
  *)                 AUBIT_HOST_CPU=$host_cpu ;;
esac

AC_SUBST([AUBIT_HOST_OS])
AC_SUBST([AUBIT_HOST_CPU])
AC_SUBST([AUBIT_SHARED_EXT])
AC_SUBST([AUBIT_EXE_EXT])
AC_SUBST([AUBIT_RPATH_FLAG])
AC_SUBST([AUBIT_SHARED_FLAG])
AC_SUBST([AUBIT_PIC_FLAG])

AC_MSG_NOTICE([Aubit host: $AUBIT_HOST_OS/$AUBIT_HOST_CPU ($host)])

dnl Legacy aliases still referenced by some Makefile.in templates.
linux_build=0; darwin_build=0; freebsd_build=0; mingw_build=0; cygwin_build=0
case $AUBIT_HOST_OS in
  linux)   linux_build=1   ;;
  darwin)  darwin_build=1  ;;
  freebsd) freebsd_build=1 ;;
  mingw)   mingw_build=1   ;;
esac
AC_SUBST([linux_build])
AC_SUBST([darwin_build])
AC_SUBST([freebsd_build])
AC_SUBST([mingw_build])
AC_SUBST([cygwin_build])

dnl ============================================================
dnl                    Compiler / libtool
dnl ============================================================

AC_PROG_CC
AC_PROG_CPP
AC_PROG_CXX
AC_PROG_INSTALL
AC_PROG_LN_S
AC_PROG_MAKE_SET
AC_PROG_AWK
AC_PROG_SED
AC_PROG_GREP

AC_C_BIGENDIAN(
  [AC_DEFINE([HAVE_LEAST_BYTE_FIRST], [0], [1 if host is little-endian])],
  [AC_DEFINE([HAVE_LEAST_BYTE_FIRST], [1], [1 if host is little-endian])],
  [AC_MSG_WARN([could not determine byte order; assuming little-endian])
   AC_DEFINE([HAVE_LEAST_BYTE_FIRST], [1], [1 if host is little-endian])])

# -Wextra minus the categories that are pure noise in a code base this age.
# -Wno-unused-but-set-variable is ~300 warnings, nearly all of them leftovers
# from removed debug/trace code. -Wsign-compare is deliberately NOT in this
# list: every case has been fixed in the source, each with an explicit cast or
# a range check that keeps what the comparison used to decide.
AUBIT_BASE_CFLAGS='-Wall -Wextra -Wno-unused-parameter -Wno-unused-function -Wno-unused-but-set-variable'

# The code base is pre-C23: it declares function pointers as `int (*f)()`
# and calls them with arguments, which C23 (the default from GCC 15 on)
# reads as "takes no arguments" and rejects. Pin the dialect to gnu17.
AC_MSG_CHECKING([whether $CC accepts -std=gnu17])
aubit_save_CFLAGS=$CFLAGS
CFLAGS="$CFLAGS -std=gnu17"
AC_COMPILE_IFELSE([AC_LANG_PROGRAM([], [])],
  [AC_MSG_RESULT([yes])
   AUBIT_BASE_CFLAGS="-std=gnu17 $AUBIT_BASE_CFLAGS"],
  [AC_MSG_RESULT([no])])
CFLAGS=$aubit_save_CFLAGS
AC_SUBST([AUBIT_BASE_CFLAGS])

if test "$AUBIT_PIC_FLAG" != ""; then
  CFLAGS="$CFLAGS $AUBIT_PIC_FLAG"
fi

dnl Libtool is referenced by Makefile-common.in but not actually used at
dnl build time (the active link rules call $(CC) directly). Provide empty
dnl substitutions for the legacy @LIBTOOL@ / @LIBTOOL_DEPS@ placeholders.
AC_SUBST([LIBTOOL], [])
AC_SUBST([LIBTOOL_DEPS], [])

dnl pkg-config is used by most dependency checks.
m4_include([m4/pkg.m4])
PKG_PROG_PKG_CONFIG([0.29])
if test -z "$PKG_CONFIG"; then
  AC_MSG_ERROR([pkg-config is required. Install pkgconf or pkg-config.])
fi

dnl ============================================================
dnl               User-visible configure options
dnl ============================================================

AC_ARG_ENABLE([minimal],
  [AS_HELP_STRING([--enable-minimal],
    [build only the core compiler+runtime; skip optional backends])],
  [enable_minimal=$enableval], [enable_minimal=no])

dnl Debugging is ON by default, as it was before the 2026 rewrite: the
dnl runtime's tracing (every A4GL_debug call) sits inside #ifdef DEBUG, so a
dnl build without -DDEBUG cannot produce a debug.out trace at all and
dnl DEBUG=ALL silently does nothing. Opt out with --enable-optimised.
dnl
dnl The rewrite had turned this off AND never defined DEBUG even when
dnl --enable-debug was given, which removed the project's main diagnostic
dnl tool without any sign that it had gone.
AC_ARG_ENABLE([debug],
  [AS_HELP_STRING([--disable-debug],
    [build without -DDEBUG tracing (default: enabled)])],
  [enable_debug=$enableval], [enable_debug=yes])

AC_ARG_ENABLE([optimised],
  [AS_HELP_STRING([--enable-optimised],
    [add -O2 and build without tracing (implies --disable-debug)])],
  [enable_optimised=$enableval], [enable_optimised=no])

AC_MSG_CHECKING([whether to build with debug tracing])
dnl Makefile-common resets CFLAGS, so the tracing flag cannot travel that
dnl way - it goes through DBGFLAG, which the template already folds into
dnl DDEBUG -> C_DFLAGS. That substitution was simply never provided, so
dnl DDEBUG expanded to nothing and no build has had tracing since.
DBGFLAG=
if test "$enable_optimised" = "yes"; then
  CFLAGS="$CFLAGS -O2"
  DBGFLAG="-DNODEBUG -DOPTIMIZED"
  enable_debug=no
  AC_MSG_RESULT([no - optimised build])
elif test "$enable_debug" != "no"; then
  CFLAGS="$CFLAGS -g"
  DBGFLAG="-DDEBUG"
  AC_MSG_RESULT([yes - set DEBUG=ALL at run time for a debug.out trace])
else
  AC_MSG_RESULT([no])
fi
AC_SUBST([DBGFLAG])

dnl --with-pg-all is a shorthand carried over from the previous configure:
dnl it points every PostgreSQL component at one prefix. It matters on
dnl RHEL/Alma, where the PGDG packages install under /usr/pgsql-NN and nothing
dnl is on the default PATH, so this is how people actually invoke configure.
dnl Dropping it silently was a regression: an unrecognised --with-... is only
dnl warned about, so configure completed and PostgreSQL simply went missing.
AC_ARG_WITH([pg-all],
  [AS_HELP_STRING([--with-pg-all=PATH],
    [shorthand: point every PostgreSQL component at PATH])],
  [with_pg_all=$withval], [with_pg_all=])

AC_ARG_WITH([postgresql],
  [AS_HELP_STRING([--with-postgresql@<:@=PATH@:>@],
    [enable PostgreSQL libpq support])],
  [with_postgresql=$withval], [with_postgresql=check])

AC_ARG_WITH([ecpg],
  [AS_HELP_STRING([--with-ecpg@<:@=PATH@:>@],
    [enable PostgreSQL ECPG support])],
  [with_ecpg=$withval], [with_ecpg=check])

dnl Apply the shorthand only where a component was not named explicitly, so
dnl --with-pg-all=/opt/pg --with-ecpg=/usr/local still does what it says.
if test -n "$with_pg_all" && test "$with_pg_all" != "no"; then
  if test "$with_postgresql" = "check"; then with_postgresql="$with_pg_all"; fi
  if test "$with_ecpg" = "check"; then with_ecpg="$with_pg_all"; fi
  AC_MSG_NOTICE([--with-pg-all=$with_pg_all: using it for libpq and ECPG])
fi

AC_ARG_WITH([mysql],
  [AS_HELP_STRING([--with-mysql@<:@=PATH@:>@],
    [enable MySQL / MariaDB client support])],
  [with_mysql=$withval], [with_mysql=check])

AC_ARG_WITH([sqlite],
  [AS_HELP_STRING([--with-sqlite@<:@=PATH@:>@],
    [enable SQLite3 support])],
  [with_sqlite=$withval], [with_sqlite=check])

AC_ARG_WITH([informix],
  [AS_HELP_STRING([--with-informix@<:@=PATH@:>@],
    [enable Informix ESQL/C support])],
  [with_informix=$withval], [with_informix=check])

AC_ARG_WITH([unixodbc],
  [AS_HELP_STRING([--with-unixodbc],
    [enable ODBC via unixODBC])],
  [with_unixodbc=$withval], [with_unixodbc=check])

AC_ARG_WITH([iodbc],
  [AS_HELP_STRING([--with-iodbc],
    [enable ODBC via iODBC])],
  [with_iodbc=$withval], [with_iodbc=no])

AC_ARG_WITH([curl],
  [AS_HELP_STRING([--with-curl], [enable libcurl])],
  [with_curl=$withval], [with_curl=check])

AC_ARG_WITH([zlib],
  [AS_HELP_STRING([--with-zlib], [enable zlib])],
  [with_zlib=$withval], [with_zlib=check])

AC_ARG_WITH([pcre],
  [AS_HELP_STRING([--with-pcre], [enable PCRE2 regex])],
  [with_pcre=$withval], [with_pcre=check])

AC_ARG_WITH([openssl],
  [AS_HELP_STRING([--with-openssl], [enable OpenSSL])],
  [with_openssl=$withval], [with_openssl=check])

AC_ARG_WITH([libxml2],
  [AS_HELP_STRING([--with-libxml2], [enable libxml2])],
  [with_libxml2=$withval], [with_libxml2=check])

AC_ARG_WITH([haru],
  [AS_HELP_STRING([--with-haru], [enable libHaru PDF])],
  [with_haru=$withval], [with_haru=check])

AC_ARG_WITH([qrencode],
  [AS_HELP_STRING([--with-qrencode], [enable libqrencode])],
  [with_qrencode=$withval], [with_qrencode=check])

AC_ARG_WITH([curses],
  [AS_HELP_STRING([--with-curses], [require the ncurses TUI (default: use it if found, warn if not); --without-curses builds CONSOLE only, silently])],
  [with_curses=$withval], [with_curses=check])

AC_ARG_WITH([gtk],
  [AS_HELP_STRING([--with-gtk], [GTK3 programs layout_engine/report_viewer and libLOGREP_* plug-ins; default: use if found (GTK2 is deprecated and ignored)])],
  [with_gtk=$withval], [with_gtk=check])

AC_ARG_WITH([perl],
  [AS_HELP_STRING([--with-perl], [enable Perl code generator])],
  [with_perl=$withval], [with_perl=no])

AC_ARG_WITH([python],
  [AS_HELP_STRING([--with-python], [enable the embedded Python object type @<:@default: auto@:>@])],
  [with_python=$withval], [with_python=auto])

AC_ARG_WITH([java],
  [AS_HELP_STRING([--with-java@<:@=JDKPATH@:>@], [enable Java JNI binding])],
  [with_java=$withval], [with_java=no])

AC_ARG_WITH([rpc],
  [AS_HELP_STRING([--with-rpc=@<:@sun|xml|none@:>@], [select RPC mechanism])],
  [with_rpc=$withval], [with_rpc=none])

dnl ============================================================
dnl              Subsystem detection macros
dnl ============================================================

m4_include([m4/aubit_tools.m4])
m4_include([m4/aubit_headers.m4])
m4_include([m4/aubit_sql.m4])
m4_include([m4/aubit_ui.m4])
m4_include([m4/aubit_pdf.m4])
m4_include([m4/aubit_rpc.m4])
m4_include([m4/aubit_python.m4])
m4_include([m4/aubit_lists.m4])
m4_include([m4/aubit_usage_report.m4])

AUBIT_CHECK_TOOLS
AUBIT_CHECK_HEADERS_FUNCS
AUBIT_CHECK_SQL
AUBIT_CHECK_UI
AUBIT_CHECK_PDF
AUBIT_CHECK_RPC
AUBIT_CHECK_PYTHON
AUBIT_CHECK_OPTIONAL_LIBS
AUBIT_DEFAULT_DRIVERS
AUBIT_SUBST_LISTS

dnl ============================================================
dnl                    Install paths
dnl ============================================================

if test "$prefix" = "NONE"; then
  case $AUBIT_HOST_OS in
    darwin) prefix=/usr/local/opt/aubit4gl ;;
    mingw)  prefix=/mingw64/opt/aubit4gl   ;;
    *)      prefix=/opt/aubit4gl           ;;
  esac

  dnl The default lives under /opt (or /usr/local), which an unprivileged
  dnl developer cannot write. The pre-2026 configure.in checked this and fell
  dnl back to a prefix under $HOME; dropping that check meant `make install`
  dnl silently targeted a root owned directory, so a developer's own install
  dnl tree - and anything on PATH pointing into it - was never refreshed and
  dnl went on serving an old build. Only applies to the default: an explicit
  dnl --prefix is always honoured as given.
  AC_MSG_CHECKING([whether the default prefix $prefix is writable])
  aubit_prefix_made=no
  if test ! -d "$prefix"; then
    if mkdir -p "$prefix" 2>/dev/null; then aubit_prefix_made=yes; fi
  fi
  if test -w "$prefix"; then
    AC_MSG_RESULT([yes])
    test "$aubit_prefix_made" = yes && rmdir "$prefix" 2>/dev/null
  else
    test "$aubit_prefix_made" = yes && rmdir "$prefix" 2>/dev/null
    prefix=$HOME/aubit4gl
    AC_MSG_RESULT([no - using $prefix instead (override with --prefix)])
  fi
fi

dnl AUBITDIR = install prefix (runtime root).
dnl aubitdir = source tree root — used by Makefile-common as AUBIT_SRC_ROOT
dnl so sub-Makefiles can find headers, generated files, and plugins during
dnl the build (before `make install`). Legacy naming; do not conflate.
AUBITDIR="$prefix"
aubitdir=`pwd`
AC_SUBST([AUBITDIR])
AC_SUBST([aubitdir])
AC_DEFINE_UNQUOTED([AUBITDIR], ["$prefix"],
  [Runtime root directory for Aubit4GL install])

dnl ============================================================
dnl            Values substituted into etc/aubitrc
dnl ============================================================
dnl A4GL_SQLUID/A4GL_SQLPWD are no longer written to aubitrc at all, so
dnl there is nothing here to substitute for them. The old configure.in had
dnl --with-sqluid/--with-sqlpwd for that; a database password does not
dnl belong in a file that ships with the product and is read by every
dnl program that starts, so the setting is left to the environment. Anyone
dnl who wants it in a file can add the line to their own aubitrc.
dnl
dnl aubitrc.in's remaining placeholders. Nothing in this build sets them,
dnl but an unsubstituted @NAME@ is never a usable value - it reaches the
dnl runtime as that literal string - so substitute them to empty instead of
dnl letting the placeholder through. aubitdir_src is the source root, which
dnl is what aubitdir already holds.
aubitdir_src="$aubitdir"
AC_SUBST([aubitdir_src])
AC_SUBST([CINT])
AC_SUBST([CINTSYSDIR])
AC_SUBST([MINGW_ROOTDIR])
AC_SUBST([WARN_LD_LIBRARY_REASON])

dnl ============================================================
dnl                    Output files
dnl ============================================================

AC_CONFIG_FILES([
  etc/aubitrc
  incl/Makefile-common
  bin/aubitbuild.sh
  compilers/4glc/mk_states_c
  compilers/4glc/rules/Makefile
  compilers/fcompile/Makefile
  compilers/helpcompile/Makefile
  compilers/ace/Makefile
  lib/libform/form_xdr/Makefile
  lib/libform/noform/Makefile
  lib/libform/form_generic/Makefile
  lib/libmsg/msg_native/Makefile
  lib/liblex/lex_c/Makefile
  lib/liblex/lex_esqlc/Makefile
  lib/liblex/lex_perl/Makefile
  lib/libpdf/Makefile
  lib/libui/ui_console/Makefile
  lib/libui/ui_curses/Makefile
  lib/resource/Makefile
  lib/libsql/nosql/Makefile
  lib/libsql/postgresql/Makefile
  lib/librpc/no_rpc/Makefile
  lib/librpc/sun_rpc/Makefile
  lib/librpc/xml_rpc/Makefile
  lib/extra_libs/string/Makefile
  lib/libpacker/packed/Makefile
  lib/libpacker/mempacked/Makefile
  lib/libpacker/perl/Makefile
  lib/libpacker/xdr/Makefile
  lib/libpacker/xml/Makefile
  lib/libpacker/json/Makefile
  lib/libmenu/menu_nomenu/Makefile
  lib/libmenu/menu_xdr/Makefile
  lib/libmenu/menu_generic/Makefile
  lib/libexdata/Makefile
  tools/misql/Makefile
  tools/loadmap/Makefile
  tools/adbload/Makefile
  tools/ide/Makefile
  tools/4glunit/Makefile
  tools/odbctest/Makefile
  tools/fgldoc/Makefile
  tools/test/gui/Makefile
  tools/test/regression/Makefile
  tools/test/lang/Makefile
  tools/test/db/Makefile
  tools/test/db/informix/Makefile
  tools/test/db/postgresql/Makefile
  tools/test/ace/Makefile
  lib/swig/domake
  docs/doxy/Doxyfile
])

AC_CONFIG_FILES([
  etc/aubit-rpm.spec
  etc/default.apspec
  etc/debian/control
  etc/debian/preinst
  etc/debian/postinst
  etc/debian/prerm
  etc/debian/postrm
  etc/debian/templates
  etc/debian/changelog
  etc/debian/global
  etc/debian/config
])

AC_OUTPUT

dnl ============================================================
dnl                    Summary
dnl ============================================================
echo ""
echo "Aubit4GL $AUBIT_VERSION.$AUBIT_BUILD configured."
echo "  Host:           $host ($AUBIT_HOST_OS/$AUBIT_HOST_CPU)"
echo "  Compiler:       $CC $CFLAGS"
echo "  Install prefix: $prefix"
echo "  SQL backend:    $A4GL_SQLTYPE"
echo "  UI backend:     $A4GL_UI"
echo "  PDF backend:    $A4GL_PDFTYPE"
echo "  RPC backend:    $A4GL_RPCTYPE"
if test "$PYTHONBUILD" = "yes"; then
echo "  Python:         yes${PYTHON_VERSION_FOUND:+ ($PYTHON_VERSION_FOUND)}"
else
echo "  Python:         no (object(python) unavailable - install python3-dev to enable)"
fi
echo ""

dnl Ask about (and possibly send) the build report. Placed here so the
dnl summary above is on screen before the question, and so the backend
dnl variables it reports are already resolved.
AUBIT_USAGE_REPORT

echo "Run 'make' to build."
echo ""
