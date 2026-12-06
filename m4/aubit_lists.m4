dnl =================================================================
dnl m4/aubit_lists.m4 — default-driver selection and bulk AC_SUBSTs
dnl
dnl AUBIT_DEFAULT_DRIVERS chooses which SQL / UI / PDF / RPC backend is
dnl default based on what was detected (or user --with= selection).
dnl
dnl AUBIT_SUBST_LISTS emits the remaining AC_SUBST variables that the
dnl legacy Makefile-common.in template references, so every @VAR@
dnl placeholder in existing .in files resolves cleanly. When a var's
dnl feature is dropped (e.g. AIX_OBJECT_MODE, CYGWIN_PATH), the value
dnl is the empty string.
dnl =================================================================

dnl ------------------------------------------------------------------
dnl AUBIT_LIST_DIR(VARIABLE, DIRECTORY)
dnl
dnl Set VARIABLE to the regular files in $srcdir/DIRECTORY, the way the
dnl pre-2026 configure.in built these lists. `make install` copies
dnl   $(addprefix $(SOMETHING_DIR)/, $(SOMETHING_FILES))
dnl so an empty list turns into "cp <destination>" with no source, which
dnl fails the whole install. Directories are filtered out because the copy
dnl is not recursive; sub-directories have their own lists.
dnl ------------------------------------------------------------------
AC_DEFUN([AUBIT_LIST_DIR],
[$1=`cd "$srcdir/$2" 2>/dev/null && ls -p 2>/dev/null \
    | grep -v '/$' | grep -v CVS | grep -v '~$' | tr '\n' ' '`
AC_SUBST([$1])])

AC_DEFUN([AUBIT_DEFAULT_DRIVERS], [

  dnl -----------------------------------------------------------------
  dnl IMPORTANT: every value chosen here ends up in etc/aubitrc, and the
  dnl runtime turns it straight into a plug-in file name - A4GL_UI=TUI
  dnl loads libUI_TUI.so, A4GL_FORMTYPE=GENERIC loads libFORM_GENERIC.so.
  dnl See A4GL_dl_openlibrary() in lib/libaubit4gl/ltcalldll.c ("lib%s_%s")
  dnl and check_plugins_exist() in bin/aubit. There is no translation step,
  dnl so these must be plug-in name *suffixes* - never the name of the
  dnl source directory the plug-in is built from (lib/libui/ui_curses
  dnl builds libUI_TUI.so, not libUI_ui_curses.so) - and each one should
  dnl name something that ALL_PLUGINS below actually builds.
  dnl
  dnl <VAR>_DETECTED is the space separated list of everything available,
  dnl not a copy of the chosen value.
  dnl -----------------------------------------------------------------

  dnl ---------------- SQL backend (libSQL_<value>) ----------------
  dnl Drivers are tested in reverse order of preference: the most
  dnl functional one comes last and overrides the ones before it.
  A4GL_SQLTYPE=nosql
  A4GL_SQLTYPE_DETECTED=nosql
  A4GL_SQLTYPE_COMPILE_ONLY_DETECTED=nosql
  A4GL_LEXTYPE=
  A4GL_LEXTYPE_DETECTED=
  A4GL_LEXDIALECT=
  A4GL_LEXDIALECT_DETECTED=

  dnl A4GL_SQLTYPE_EC_VALID_<dialect> is the list of SQL drivers usable
  dnl with that ESQL/C dialect - bin/aubit greps A4GL_SQLTYPE out of it, so
  dnl these are driver-name lists, not booleans. _ALL holds the drivers that
  dnl work with every dialect and is appended to each list at the end.
  A4GL_SQLTYPE_EC_VALID_ALL=nosql
  A4GL_SQLTYPE_EC_VALID_POSTGRES=
  A4GL_SQLTYPE_EC_VALID_INFORMIX=
  A4GL_SQLTYPE_EC_VALID_INGRES=
  A4GL_SQLTYPE_EC_VALID_SAPDB=

  if test "$HAVE_UNIXODBC" = "1"; then
    A4GL_SQLTYPE=unixodbc
    A4GL_SQLTYPE_DETECTED="$A4GL_SQLTYPE_DETECTED $A4GL_SQLTYPE"
    A4GL_SQLTYPE_EC_VALID_ALL="unixodbc $A4GL_SQLTYPE_EC_VALID_ALL"
  fi
  if test "$HAVE_SQLITE" = "1"; then
    A4GL_SQLTYPE=sqlite3
    A4GL_SQLTYPE_DETECTED="$A4GL_SQLTYPE_DETECTED $A4GL_SQLTYPE"
  fi
  if test "$SQL_MYSQL" = "yes"; then
    A4GL_SQLTYPE=mysql
    A4GL_SQLTYPE_DETECTED="$A4GL_SQLTYPE_DETECTED $A4GL_SQLTYPE"
  fi
  dnl The old configure never selected the native PostgreSQL driver (it was
  dnl unfinished then). Both are selectable now, and the default is pg8.
  dnl
  dnl They are not two versions of one driver. libSQL_pg is built from
  dnl simple.c - "This simple PG plug-in with limited functionality", as its
  dnl own Makefile comment says - and it has no cursor, scroll or transaction
  dnl support at all: 22 entry points against pg8.c's 78, and not one mention
  dnl of CURSOR, SCROLL or COMMIT. A 4GL program that does a FOREACH or a
  dnl BEGIN WORK cannot run on it. libSQL_pg8 is the real driver.
  dnl
  dnl Both stay below Informix, so a box with both still picks esql as before.
  if test "$HAVE_PGSQL" = "1"; then
    A4GL_SQLTYPE=pg8
    A4GL_SQLTYPE_DETECTED="$A4GL_SQLTYPE_DETECTED pg pg8"
  fi
  dnl PostgreSQL ESQL/C (ecpg): compile-time only - 4glc still needs a driver
  dnl to reach the database for DEFINE LIKE.
  if test -n "$PG_ESQLC"; then
    A4GL_LEXDIALECT_DETECTED="$A4GL_LEXDIALECT_DETECTED POSTGRES"
    A4GL_SQLTYPE_COMPILE_ONLY_DETECTED="$A4GL_SQLTYPE_COMPILE_ONLY_DETECTED pg"
    A4GL_SQLTYPE_EC_VALID_POSTGRES="pg $A4GL_SQLTYPE_EC_VALID_POSTGRES"
  fi
  if test "$HAVE_IFX" = "1"; then
    A4GL_SQLTYPE=esql
    A4GL_SQLTYPE_DETECTED="$A4GL_SQLTYPE_DETECTED $A4GL_SQLTYPE"
    A4GL_LEXDIALECT_DETECTED="$A4GL_LEXDIALECT_DETECTED INFORMIX"
    A4GL_SQLTYPE_EC_VALID_INFORMIX="esql $A4GL_SQLTYPE_EC_VALID_INFORMIX"
  fi

  A4GL_SQLTYPE_EC_VALID_INFORMIX="$A4GL_SQLTYPE_EC_VALID_INFORMIX $A4GL_SQLTYPE_EC_VALID_ALL"
  A4GL_SQLTYPE_EC_VALID_POSTGRES="$A4GL_SQLTYPE_EC_VALID_POSTGRES $A4GL_SQLTYPE_EC_VALID_ALL"
  A4GL_SQLTYPE_EC_VALID_INGRES="$A4GL_SQLTYPE_EC_VALID_INGRES $A4GL_SQLTYPE_EC_VALID_ALL"
  A4GL_SQLTYPE_EC_VALID_SAPDB="$A4GL_SQLTYPE_EC_VALID_SAPDB $A4GL_SQLTYPE_EC_VALID_ALL"

  AC_MSG_CHECKING([default SQL driver])
  AC_MSG_RESULT([$A4GL_SQLTYPE (detected:$A4GL_SQLTYPE_DETECTED)])

  AC_SUBST([A4GL_SQLTYPE])
  AC_SUBST([A4GL_SQLTYPE_DETECTED])
  AC_SUBST([A4GL_SQLTYPE_COMPILE_ONLY_DETECTED])
  AC_SUBST([A4GL_SQLTYPE_EC_VALID_POSTGRES])
  AC_SUBST([A4GL_SQLTYPE_EC_VALID_INFORMIX])
  AC_SUBST([A4GL_SQLTYPE_EC_VALID_INGRES])
  AC_SUBST([A4GL_SQLTYPE_EC_VALID_SAPDB])

  dnl ---------------- Compiler output language (libLEX_<value>) ----------------
  dnl EC output needs an ESQL/C preprocessor and a dialect; plain C output is
  dnl always available and is what the old configure always ended up picking
  dnl (it overrode any earlier EC selection). A4GL_LEXDIALECT only applies to
  dnl EC output, so it is cleared along with it.
  if test -n "$PG_ESQLC" -o "$HAVE_IFX" = "1"; then
    A4GL_LEXTYPE_DETECTED="$A4GL_LEXTYPE_DETECTED EC"
  fi
  A4GL_LEXTYPE=C
  A4GL_LEXDIALECT=
  A4GL_LEXTYPE_DETECTED="$A4GL_LEXTYPE_DETECTED C"

  AC_MSG_CHECKING([default compiler output language])
  AC_MSG_RESULT([$A4GL_LEXTYPE (detected:$A4GL_LEXTYPE_DETECTED)])

  AC_SUBST([A4GL_LEXTYPE])
  AC_SUBST([A4GL_LEXTYPE_DETECTED])
  AC_SUBST([A4GL_LEXDIALECT])
  AC_SUBST([A4GL_LEXDIALECT_DETECTED])

  dnl ---------------- UI backend (libUI_<value>) ----------------
  A4GL_UI=CONSOLE
  A4GL_UI_DETECTED="CONSOLE XML JSON"
  if test "$GTK2BUILD" = "yes"; then
    A4GL_UI=HL_GTK
    A4GL_UI_DETECTED="$A4GL_UI_DETECTED HL_GTK"
  fi
  if test "$HAVE_CURSES" = "1"; then
    dnl HL_TUI is still not as good as TUI, so TUI remains the default.
    A4GL_UI=TUI
    A4GL_UI_DETECTED="$A4GL_UI_DETECTED TUI HL_TUI HL_TUIN"
    if test "$HAVE_WIDE_NCURSES" = "1"; then
      A4GL_UI_DETECTED="$A4GL_UI_DETECTED HL_TUINs"
    fi
  fi

  AC_MSG_CHECKING([default UI driver])
  AC_MSG_RESULT([$A4GL_UI (detected:$A4GL_UI_DETECTED)])

  AC_SUBST([A4GL_UI])
  AC_SUBST([A4GL_UI_DETECTED])

  dnl ---------------- Extended reports (libEXREPORT_<value>) ----------------
  A4GL_PDFTYPE=NOPDF
  A4GL_PDFTYPE_DETECTED=NOPDF
  if test "$HAVE_HARU" = "1"; then
    A4GL_PDFTYPE=PDF
    A4GL_PDFTYPE_DETECTED="$A4GL_PDFTYPE_DETECTED $A4GL_PDFTYPE"
  fi
  AC_SUBST([A4GL_PDFTYPE])
  AC_SUBST([A4GL_PDFTYPE_DETECTED])

  dnl ---------------- RPC backend (libRPC_<value>) ----------------
  A4GL_RPCTYPE=NORPC
  A4GL_RPCTYPE_DETECTED=NORPC
  if test "$with_rpc" = "xml" -a "$HAVE_RPCLIB" = "1"; then
    A4GL_RPCTYPE=XMLRPC
    A4GL_RPCTYPE_DETECTED="$A4GL_RPCTYPE_DETECTED $A4GL_RPCTYPE"
  fi
  if test "$USE_RPCGEN" = "yes"; then
    A4GL_RPCTYPE=XDR
    A4GL_RPCTYPE_DETECTED="$A4GL_RPCTYPE_DETECTED $A4GL_RPCTYPE"
  fi
  AC_SUBST([A4GL_RPCTYPE])
  AC_SUBST([A4GL_RPCTYPE_DETECTED])

  dnl ---------------- Form driver (libFORM_<value>) ----------------
  A4GL_FORMTYPE_DETECTED=NOFORM
  if test "$USE_RPCGEN" = "yes"; then
    A4GL_FORMTYPE_DETECTED="$A4GL_FORMTYPE_DETECTED XDR"
  fi
  dnl GENERIC reads both packed and XDR forms and is always built.
  A4GL_FORMTYPE=GENERIC
  A4GL_FORMTYPE_DETECTED="$A4GL_FORMTYPE_DETECTED $A4GL_FORMTYPE"
  AC_SUBST([A4GL_FORMTYPE])
  AC_SUBST([A4GL_FORMTYPE_DETECTED])

  dnl ---------------- Packer (libPACKER_<value>) ----------------
  dnl Same reverse-preference ordering: PACKED is simple data and wins.
  A4GL_PACKER_DETECTED="XML MEMPACKED PERL FORMXML"
  if test "$USE_RPCGEN" = "yes"; then
    A4GL_PACKER_DETECTED="$A4GL_PACKER_DETECTED XDR"
  fi
  if test "$HAVE_ZLIB" = "1"; then
    A4GL_PACKER_DETECTED="$A4GL_PACKER_DETECTED GZPACKED"
  fi
  A4GL_PACKER=PACKED
  A4GL_PACKER_DETECTED="$A4GL_PACKER_DETECTED $A4GL_PACKER"
  AC_SUBST([A4GL_PACKER])
  AC_SUBST([A4GL_PACKER_DETECTED])

  dnl ---------------- Menu driver (libMENU_<value>) ----------------
  dnl No pre-2026 reference for this one: the old configure never substituted
  dnl A4GL_MENUTYPE at all, so etc/aubitrc kept a literal @A4GL_MENUTYPE@.
  dnl GENERIC is the counterpart of FORM_GENERIC (lib/libmenu/menu_generic).
  dnl Note lib/libmenu is not wired into lib/Makefile, so no libMENU_* is
  dnl built at present; bin/aubit does not check this one either.
  A4GL_MENUTYPE=GENERIC
  A4GL_MENUTYPE_DETECTED="NOMENU GENERIC"
  AC_SUBST([A4GL_MENUTYPE])
  AC_SUBST([A4GL_MENUTYPE_DETECTED])

  dnl ---------------- Message driver (libMSG_<value>) ----------------
  A4GL_MSGTYPE=NATIVE
  A4GL_MSGTYPE_DETECTED=NATIVE
  AC_SUBST([A4GL_MSGTYPE])
  AC_SUBST([A4GL_MSGTYPE_DETECTED])

  dnl ---------------- Extended data types (libEXDTYPE_<value>) ----------------
  dnl Only ever set to "mpz" with GMP, which we no longer detect; the old
  dnl configure left it empty on Linux too.
  AC_SUBST([EXDTYPE], [])
  AC_SUBST([EXDTYPE_DETECTED], [])

  AC_SUBST([A4GL_DBPATH], [])
])


dnl =================================================================
dnl AUBIT_SUBST_LISTS
dnl
dnl All the residual AC_SUBST vars that legacy templates reference.
dnl Grouped by purpose; empty-string for the ones tied to dead features.
dnl =================================================================
AC_DEFUN([AUBIT_SUBST_LISTS], [

  dnl ---- Shared-library extensions / flags for Makefile-common.in ----
  SO_EXT="$AUBIT_SHARED_EXT"
  case $AUBIT_HOST_OS in
    mingw) SO_EXT_LINKABLE=".dll.a" ;;
    *)     SO_EXT_LINKABLE="$AUBIT_SHARED_EXT" ;;
  esac
  case $AUBIT_HOST_OS in
    darwin) LDFLAGS_SHARED="-dynamiclib" ;;
    mingw)  LDFLAGS_SHARED="-shared -Wl,--enable-auto-import" ;;
    *)      LDFLAGS_SHARED="-shared -Wl,-soname,\$(@F)" ;;
  esac
  RDYNAMIC_FLAG=
  case $AUBIT_HOST_OS in
    linux|freebsd) RDYNAMIC_FLAG="-rdynamic" ;;
  esac
  ARCHEXT=
  APIC="$AUBIT_PIC_FLAG"
  PIC="$AUBIT_PIC_FLAG"
  LTPIC=
  AC_SUBST([SO_EXT])
  AC_SUBST([SO_EXT_LINKABLE])
  AC_SUBST([LDFLAGS_SHARED])
  AC_SUBST([RDYNAMIC_FLAG])
  AC_SUBST([ARCHEXT])
  AC_SUBST([APIC])
  AC_SUBST([PIC])
  AC_SUBST([LTPIC])
  AC_SUBST([EXEEXT], [$AUBIT_EXE_EXT])
  AC_SUBST([STD_CFLAGS], [$AUBIT_BASE_CFLAGS])
  AC_SUBST([DBGFLAG], [])
  AC_SUBST([YYDEBUG], [])
  AC_SUBST([EFENCE], [])

  dnl ---- Install paths ----
  dnl sysconfdir is still the literal '${prefix}/etc' here, so substituting it
  dnl straight through puts an unexpanded ${prefix} into Makefile-common - which
  dnl defines no 'prefix' variable, so it collapsed to /etc/aubit4gl. That is
  dnl root owned, and `make install` therefore failed for anyone not installing
  dnl as root. Expand it now so a real path is substituted.
  aubit_save_prefix=$prefix
  test "x$prefix" = xNONE && prefix=$ac_default_prefix
  eval AUBITETC="\"$sysconfdir/aubit4gl\""
  eval AUBITETC="\"$AUBITETC\""
  prefix=$aubit_save_prefix
  AC_SUBST([AUBITETC])
  dnl The runtime has to look where the install writes. resource.c already has
  dnl an #ifdef AUBITETC for this, but nothing ever defined it, so it fell back
  dnl to a hardcoded /etc/opt/aubit4gl - which is only right when the prefix is
  dnl the default. With --prefix=/opt/aubit4gl the install put aubitrc in
  dnl /opt/aubit4gl/etc/aubit4gl/ and every tool then reported
  dnl "No aubitrc file has been found on your system".
  AC_DEFINE_UNQUOTED([AUBITETC], ["$AUBITETC"],
    [Directory holding the system aubitrc, as chosen by --sysconfdir])
  AC_SUBST([RPM_A4GL_DEFAULT_PREFIX], [/opt/aubit4gl])
  AC_SUBST([RPMBUILDROOT], [])
  AC_SUBST([REDHAT_VER], [])

  dnl ---- File / target lists consumed by root Makefile ----
  dnl These are built up at install time from the tree; keep empty here.
  dnl Documents installed into <prefix>/docs, likewise an explicit list. The
  dnl license files are at the top of the tree; incl/Makefile-common.in adds them.
  ALL_DOC=
  for aubit_d in CREDITS aubit4gl.ico aubit4gl.png; do
    test -f "$srcdir/docs/$aubit_d" && ALL_DOC="$ALL_DOC $aubit_d"
  done
  AC_SUBST([ALL_DOC])
  AC_SUBST([ALL_EXAMP], [])
  AC_SUBST([ALL_EXAMP_GUI], [])
    dnl Public headers installed into <prefix>/incl. The old configure.in
    dnl carried an explicit list; the hand-written ones are filtered on
    dnl existence so a header that has since been removed cannot break
    dnl `make install`.
    ALL_INC=
    dnl json.h is included by a4gl_4gl_callable.h, so it is as public as the
    dnl rest of these even though its name does not say so.
    for aubit_h in a4gl_4gl_callable.h json.h \
                   a4gl_builtin_funcs.h a4gl_exdata.h a4gl_incl_4gldef.h \
                   a4gl_incl_4glhdr.h a4gl_incl_infx.h a4gl_memhandling.h \
                   a4gl_rep_structure.h a4gl_libaubit4gl.h; do
      test -f "$srcdir/incl/$aubit_h" && ALL_INC="$ALL_INC $aubit_h"
    done
    dnl The a4gl_API_*.h headers are deliberately NOT filtered: they do not
    dnl exist yet. make generates them from the .spec files, long after
    dnl configure has run, so testing for them here quietly dropped every one
    dnl of them from the install. Since a4gl_4gl_callable.h - which IS
    dnl installed - includes a4gl_API_exreport.h, compiling anything against
    dnl an installed tree then died with
    dnl   a4gl_API_exreport.h: No such file or directory
    ALL_INC="$ALL_INC a4gl_API_exreport.h a4gl_API_form.h a4gl_API_help.h"
    ALL_INC="$ALL_INC a4gl_API_menu.h a4gl_API_rpc.h a4gl_API_sql.h"
    ALL_INC="$ALL_INC a4gl_API_sqlparse.h a4gl_API_ui.h"
    AC_SUBST([ALL_INC])
  dnl ---- libaubit4gl extra libraries built via 4glc/4glpc and linked as plugins ----
  dnl Legacy split: NEED_4GLC are built by 4glc; A4GL_memcache needs socket headers.
  NEED_4GLC_ALL_libs="HELP_std A4GL_string channel A4GL_file A4GL_HTML A4GL_pick A4GL_roman errhook_sample barcode"
  NEED_4GLPC_ALL_libs=""
  if test "$ac_cv_header_netinet_in_h" = "yes" \
      -a "$ac_cv_header_netdb_h" = "yes" \
      -a "$ac_cv_header_sys_socket_h" = "yes"; then
    NEED_4GLPC_ALL_libs="A4GL_memcache"
  fi
  ALL_LIBS="$NEED_4GLC_ALL_libs $NEED_4GLPC_ALL_libs"
  AC_SUBST([ALL_LIBS])

  dnl ---- Runtime plugins loaded via dlopen() ----
  ALL_PLUGINS="EXREPORT_NOPDF RPC_NORPC FORM_NOFORM SQL_nosql MSG_NATIVE UI_CONSOLE UI_XML UI_XMLJSON UI_JSON \
PACKER_PACKED PACKER_FORMXML PACKER_FORMJSON PACKER_PERL PACKER_XML FORM_GENERIC DATA_report LEX_WRITE LEX_NULL \
DATA_module DATA_struct_form PACKER_MEMPACKED SQL_FILESCHEMA \
SQLPARSE_NONE SQLPARSE_INFORMIX DATA_module_definition \
LOGREPPROC_TXT LOGREPPROC_CSV LOGREPPROC_HTML"
  if test "$HAVE_CURSES" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS UI_TUI UI_HL_TUI UI_HL_TUIN"
  fi
  if test "$HAVE_WIDE_NCURSES" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS UI_HL_TUINs UI_TUI_wide"
  fi
  if test "$GTK2BUILD" = "yes"; then
    ALL_PLUGINS="$ALL_PLUGINS UI_GLADE A4GL_glade UI_HL_GTK"
  fi
  if test "$HAVE_GTK" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS LOGREP_TXT LOGREP_CSV LOGREP_HTML"
  fi
  if test "$HAVE_HARU" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS EXREPORT_PDF LOGREPPROC_PDF"
    if test "$HAVE_GTK" = "1"; then
      ALL_PLUGINS="$ALL_PLUGINS LOGREP_PDF"
    fi
  fi
  if test "$HAVE_PGSQL" = "1"; then
    dnl Both are built by lib/libsql/postgresql - install both. SQL_pg8 was
    dnl being built and then left behind, so a program that asked for it got
    dnl "can't open DLL .../libSQL_pg8.so" from an otherwise complete install.
    ALL_PLUGINS="$ALL_PLUGINS SQL_pg SQL_pg8"
  fi
  if test -n "$PG_ESQLC"; then
    ALL_PLUGINS="$ALL_PLUGINS ESQL_POSTGRES"
  fi
  if test "$HAVE_IFX" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS ESQL_INFORMIX SQL_esql"
  fi
  if test "$SQL_MYSQL" = "yes"; then
    ALL_PLUGINS="$ALL_PLUGINS SQL_mysql"
  fi
  if test "$HAVE_SQLITE" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS SQL_sqlite3"
  fi
  if test "$HAVE_UNIXODBC" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS SQL_unixodbc"
  fi
  if test "$HAVE_ZLIB" = "1"; then
    ALL_PLUGINS="$ALL_PLUGINS PACKER_GZPACKED"
  fi
  dnl The rpcgen/XDR plug-ins - only buildable with libtirpc + rpcgen, see
  dnl the comment in common/dataio/Makefile.
  if test "$USE_RPCGEN" = "yes"; then
    ALL_PLUGINS="$ALL_PLUGINS RPC_XDR FORM_XDR PACKER_XDR \
XDRPACKER_struct_form XDRPACKER_report XDRPACKER_module XDRPACKER_module_definition"
  fi
  AC_SUBST([ALL_PLUGINS])
  dnl AMAKE_SH is substituted further down, but ALL_SH embeds it, so it has
  dnl to hold its value by the time we get here.
  AMAKE_SH="amake genmake prepmake"
  ALL_SH="aubit ecpg_wrap $AMAKE_SH runner_fgl_wrapper adbaccess aperform aace_runner a4gl"
  AC_SUBST([ALL_SH])
  AUBIT_LIST_DIR([ETC_FILES],     [etc])
  dnl Files copied to the top of the install tree. The old configure.in set
  dnl this to README.txt (ROOT_FILES_DOC), now README.md; empty made
  dnl "cp <dest>" fail.
  ROOT_FILES=`for f in README.md; do test -f "$srcdir/$f" && printf '%s ' "$f"; done`
  AC_SUBST([ROOT_FILES])
  AUBIT_LIST_DIR([IMPORT_FILES],  [etc/import])
  AUBIT_LIST_DIR([CONVSQL_FILES], [etc/convertsql])
  dnl 4glpc per-platform settings files. The pre-2026 configure.in built this
  dnl by listing the directory; stubbing it empty made TOSETTINGS expand to
  dnl nothing, so `make install` ran "cp <dest>" with no source and died at
  dnl install.core - which meant no install tree was ever refreshed.
  FGLPC_SETTINGS_FILES=`ls "$srcdir/tools/4glpc/settings" 2>/dev/null \
      | grep -v CVS | grep -v '~' | tr '\n' ' '`
  AC_SUBST([FGLPC_SETTINGS_FILES])
  AC_SUBST([EXTRAFILE_1], [])
  AC_SUBST([EXTRAFILE_2], [])
  AC_SUBST([EXTRALIBS], [])
  AC_SUBST([INCL_MAKE], [])
  AC_SUBST([PLUGIN_YES], [])
  AC_SUBST([PLUGIN_YES_LINKABLE], [])
  AMAKE_BIN_EXE="aubit-config"
  AC_SUBST([AMAKE_BIN_EXE])
  AC_SUBST([AMAKE_INCL_FILES], [])
  dnl Shell scripts installed into <prefix>/bin. These lists were computed by
  dnl the pre-2026 configure.in and stubbed empty by the rewrite, which is why
  dnl `make install` copied no programs at all and an install tree kept
  dnl serving whatever binaries it already had.
  AC_SUBST([AMAKE_SH])
  AC_SUBST([STRIP_EXECUTABLES], [])
  AC_SUBST([INSTALL_MISSING_OPTIONAL], [])
  COMP_EXE="4glc fcompile amkmessage convertsql 4glpc a4gl_project sql_parse adbschema asql_g.4ae a4gl.4ae"
  if test "$enable_minimal" != "yes"; then
    COMP_EXE="$COMP_EXE aace generate_aace aace_4gl aace_perl mcompile mdecompile"
    COMP_EXE="$COMP_EXE process_report quick_check_logrep adecompile fdecompile"
    COMP_EXE="$COMP_EXE unmkmessage default_frm fglproto fgllint fglcalltree"
  fi
  dnl Informix-only programs (asql_i etc. need ESQL/C). The pre-2026 configure.in
  dnl added these when IFMX_ESQLC was set; the rewrite dropped it, so they were
  dnl built into bin/ but never installed, leaving stale copies in the prefix.
  if test "$IFMX_ESQLC" != "no" -a "$enable_minimal" != "yes"; then
    COMP_EXE="$COMP_EXE aupscol adbload2 asql_i.4ae runforms.4ae"
  fi
  AC_SUBST([COMP_EXE])
  COMP_LIBS="LEX_EC LEX_C LEX_CS"
  AC_SUBST([COMP_LIBS])
  AC_SUBST([COMP_FORM_EXT], [.afr.dat])
  RUNTIME_EXE="afinderr configurator $AMAKE_BIN_EXE"
  if test "$enable_minimal" != "yes"; then
    RUNTIME_EXE="$RUNTIME_EXE fshow loadmap"
  fi
  AC_SUBST([RUNTIME_EXE])
  AC_SUBST([RUNTIME_RESOURCE], [])
  AC_SUBST([FORMS_DESTINATION], [])
  AC_SUBST([HELP_DESTINATION], [])
  AC_SUBST([LIB_EXPORTLIB], [aubit4gl])
  AC_SUBST([PCODE_ENABLED], [yes])
  AC_SUBST([SHORTNAME], [aubit4gl])
  AC_SUBST([ADD_LD_LIBRARY_PATH], [])

  dnl ---- Web / CGI paths (probably unused now, keep empty) ----
  AC_SUBST([CGI_DIR], [])
  AC_SUBST([WWW_DOCUMENT_ROOT], [])
  AC_SUBST([WWW_HOST_NAME], [])
  AC_SUBST([APACHE_CONF], [])

  dnl ---- Dead-platform placeholders (legacy templates reference these) ----
  AC_SUBST([AIX_OBJECT_MODE], [])
  AC_SUBST([CYGWIN_PATH], [])
  AC_SUBST([CYGWIN_PATH_WIN], [])
  AC_SUBST([GCC_HOME_CYGPATH], [])
  AC_SUBST([GCC_HOME_WINPATH], [])
  AC_SUBST([GCC_MINGW], [])
  AC_SUBST([WINDOWS_DRIVE], [])
  AC_SUBST([MSYS_ROOTDIR], [])
  AC_SUBST([INNO_ROOTDIR], [])
  AC_SUBST([ISTOOL_ROOTDIR], [])
  case $AUBIT_HOST_OS in mingw) GCC_MINGW=yes ;; esac
  AC_SUBST([GCC_MINGW])

  dnl ---- Misc residuals ----
  AC_SUBST([enable_minimal])
  AC_SUBST([CAPI_CFLAGS], [])
  AC_SUBST([CAPI_LDFLAGS], [])
  AC_SUBST([HAS_LONG_LONG_DTYPE], [1])
  AC_SUBST([HAS_ORBIT_TYPE], [0])
  AC_SUBST([HAS_PDCURSES_STATIC_OBJS], [])
  AC_SUBST([HAVE_STDCPP], [1])
  AC_SUBST([HAVE_U_INT32], [1])
  AC_SUBST([EXDATA_MPZ], [])
  AC_SUBST([ORBIT_CONFIG], [])
  AC_SUBST([ORBIT_IDL], [])
  AC_SUBST([ORBIT_NAME], [])
  AC_SUBST([ORBIT_VERSION], [])
  AC_SUBST([JABBERBUILD], [no])
  AC_SUBST([IKSEMEL_I_FLAGS], [])
  AC_SUBST([IKSEMEL_L_FLAGS], [])
  AC_SUBST([PERLBUILD], [no])
  AC_SUBST([LCLINTEXE], [])
  AC_SUBST([POP_INC_PATH], [])
  AC_SUBST([POP_LIB_PATH], [])
  AC_SUBST([SMTP_INC_PATH], [])
  AC_SUBST([SMTP_LIB_PATH], [])
  AC_SUBST([GETOPT_LONG], [])
  GREP_WORD="grep -w"
  AC_SUBST([GREP_WORD])
  AC_SUBST([xxx], [])

  dnl ---- target triple for legacy consumers (some Makefiles use these) ----
  AC_SUBST([target], [$host])
  AC_SUBST([target_os], [$host_os])
])
