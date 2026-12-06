dnl =================================================================
dnl m4/aubit_tools.m4 — build tools (bison, flex, doxygen, …)
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_TOOLS], [

  AC_CHECK_PROG([BISON_EXE], [bison], [bison])
  if test -z "$BISON_EXE"; then
    AC_CHECK_PROG([BISON_EXE], [yacc], [yacc])
  fi
  if test -z "$BISON_EXE"; then
    AC_MSG_ERROR([bison (or yacc) is required])
  fi
  dnl Aubit parsers are built with yacc-compatible output filenames
  dnl (y.tab.c / y.tab.h) and need deterministic messages for the
  dnl mk_states_c awk pass, so force -y and LANG=C.
  BISON="LANG=C LC_ALL=C $BISON_EXE -y"
  dnl The grammars use bison extensions (%define, %expect, ...) on purpose,
  dnl so the POSIX-yacc portability warnings -y turns on are just noise.
  if $BISON_EXE -Wno-yacc --version >/dev/null 2>&1; then
    BISON="$BISON -Wno-yacc"
  fi
  AC_SUBST([BISON])
  AC_SUBST([BISON_EXE])
  AC_SUBST([DEBUG_BISON], [])

  dnl compilers/4glc builds its keyword/identifier state table from bison's
  dnl report. The --xml report is far easier to consume than the y.output text,
  dnl but it is not in every bison, and passing -x to one without it is fatal.
  dnl mk_states_c handles both and produces the same table either way, so all
  dnl that is needed here is whether to ask for the XML at all.
  AC_MSG_CHECKING([whether $BISON_EXE can write an XML report])
  if $BISON_EXE --help 2>/dev/null | grep -e '--xml' >/dev/null 2>&1; then
    BISON_XML_FLAG="-x"
    AC_MSG_RESULT([yes])
  else
    BISON_XML_FLAG=""
    AC_MSG_RESULT([no - falling back to the y.output text report])
  fi
  AC_SUBST([BISON_XML_FLAG])

  AC_CHECK_PROG([LEX], [flex], [flex])
  if test -z "$LEX"; then
    AC_CHECK_PROG([LEX], [lex], [lex])
  fi
  if test -z "$LEX"; then
    AC_MSG_ERROR([flex (or lex) is required])
  fi
  AC_SUBST([LEX])

  AC_CHECK_PROG([DOXYGEN],  [doxygen],  [doxygen],  [])
  AC_CHECK_PROG([RPCGEN],   [rpcgen],   [rpcgen],   [])
  AC_CHECK_PROG([RPM],      [rpmbuild], [rpmbuild], [])
  AC_CHECK_PROG([STRIP],    [strip],    [strip],    [:])
  AC_CHECK_PROG([LDCONFIG], [ldconfig], [ldconfig], [:])
  AC_CHECK_PROG([WGET],     [wget],     [wget],     [])
  AC_CHECK_PROG([PERL],     [perl],     [perl],     [])
  dnl rpcgen emits common/dataio/form_x.h & friends, which core code such as
  dnl compilers/4glc/rules includes - so it is used even with --with-rpc=none.
  dnl
  dnl It is not required, though. tools/cygwin holds a checked-in copy of each
  dnl generated file, hand-adapted to need no RPC headers, and common/dataio
  dnl copies those into place when rpcgen is absent. Requiring rpcgen here was
  dnl wrong: it had never been a dependency, and it is awkward to satisfy on
  dnl exactly the platforms that hit it - on RHEL 8 and Alma 8 rpcgen lives in
  dnl PowerTools, which is not enabled by default.
  if test -z "$RPCGEN" && test ! -f "$srcdir/common/dataio/form_x.h"; then
    AC_MSG_NOTICE([rpcgen not found - using the pre-generated files in
tools/cygwin. To generate them instead, install it (Debian/Ubuntu: apt install
rpcsvc-proto; RHEL/Alma/Rocky: dnf --enablerepo=powertools install rpcgen).])
  fi

  AC_SUBST([DOXYGEN])
  AC_SUBST([RPCGEN])
  AC_SUBST([RPM])
  AC_SUBST([STRIP])
  AC_SUBST([LDCONFIG])
  AC_SUBST([WGET])
  AC_SUBST([PERL])

  AC_CHECK_PROG([GMAKE], [gmake], [gmake], [make])
  AC_SUBST([GMAKE])
  AC_SUBST([MAKE], [make])
  AC_SUBST([SH],   [sh])

  AC_MSG_CHECKING([gcc version])
  if test "$GCC" = "yes"; then
    GCC_VERSION_MAJOR=`$CC -dumpversion 2>/dev/null | cut -d. -f1`
    GCC_VERSION_MINOR=`$CC -dumpversion 2>/dev/null | cut -d. -f2`
    test -z "$GCC_VERSION_MAJOR" && GCC_VERSION_MAJOR=0
    test -z "$GCC_VERSION_MINOR" && GCC_VERSION_MINOR=0
    AC_MSG_RESULT([$GCC_VERSION_MAJOR.$GCC_VERSION_MINOR])
  else
    GCC_VERSION_MAJOR=0
    GCC_VERSION_MINOR=0
    AC_MSG_RESULT([not gcc])
  fi
  AC_SUBST([GCC_VERSION_MAJOR])
  AC_SUBST([GCC_VERSION_MINOR])

  dnl Compiler command line as-run, for diagnostics in generated files.
  dnl Note: [$]0 quotes the $ so m4 doesn't treat $0 as the defn name.
  CONFIGURE_COMMAND="[$]0 $ac_configure_args"
  AC_SUBST([CONFIGURE_COMMAND])
])
