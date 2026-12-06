dnl =================================================================
dnl m4/aubit_ui.m4 — UI backends (ncurses, GTK3)
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_UI], [

  HAVE_CURSES=0
  HAVE_WIDE_NCURSES=0
  WIDE_CURSES_LIBS=
  CURSES_LIB_NAME=
  CURSES_LIB_PATH=
  CURSES_INC_PATH=

  if test "$with_curses" != "no"; then
    dnl Narrow ncurses feeds libUI_TUI.so; wide ncursesw feeds libUI_TUI_wide.so.
    dnl The Makefile hardcodes -lncursesw for the wide target, so here we only
    dnl need to detect availability for HAVE_WIDE_NCURSES.
    PKG_CHECK_MODULES([NCURSESW], [ncursesw],
      [HAVE_WIDE_NCURSES=1
       WIDE_CURSES_LIBS="-lncursesw -lpanelw -lformw"],
      [HAVE_WIDE_NCURSES=0])

    dnl A .pc file is not proof the library exists: macOS ships ncursesw.pc but
    dnl has no libncursesw (wide support lives in plain libncurses), so trusting
    dnl pkg-config made libUI_TUI_wide fail with "library 'ncursesw' not found"
    dnl and kept the fallback probe below from ever running. Link-test it; if it
    dnl does not link, clear the result so that probe gets its turn.
    if test "$HAVE_WIDE_NCURSES" = "1"; then
      aubit_save_LIBS=$LIBS
      aubit_save_CPPFLAGS=$CPPFLAGS
      LIBS="$NCURSESW_LIBS $WIDE_CURSES_LIBS $LIBS"
      CPPFLAGS="$CPPFLAGS $NCURSESW_CFLAGS"
      AC_CACHE_CHECK([whether $WIDE_CURSES_LIBS links],
        [aubit_cv_ncursesw_links],
        [AC_LINK_IFELSE([AC_LANG_PROGRAM([[#include <curses.h>
#include <panel.h>
#include <form.h>]],
            [[initscr(); update_panels(); (void)new_form(NULL);]])],
          [aubit_cv_ncursesw_links=yes],
          [aubit_cv_ncursesw_links=no])])
      LIBS=$aubit_save_LIBS
      CPPFLAGS=$aubit_save_CPPFLAGS
      if test "$aubit_cv_ncursesw_links" = "yes"; then
        AC_DEFINE([HAVE_WIDE_NCURSES], [1], [Have wide-char ncurses])
      else
        HAVE_WIDE_NCURSES=0
        WIDE_CURSES_LIBS=
      fi
    fi

    PKG_CHECK_MODULES([NCURSES], [ncurses],
      [HAVE_CURSES=1
       CURSES_LIB_NAME="-lncurses"
       AC_DEFINE([HAVE_NCURSES_H], [1], [Have ncurses.h])],
      [dnl Fall back to manual check (some systems ship ncurses without .pc)
       AC_CHECK_LIB([ncurses], [initscr],
         [HAVE_CURSES=1
          CURSES_LIB_NAME="-lncurses"
          NCURSES_LIBS="-lncurses"
          AC_DEFINE([HAVE_NCURSES_H], [1], [Have ncurses.h])],
         [HAVE_CURSES=0])
       AC_CHECK_HEADERS([ncurses.h curses.h])])
  fi

  dnl libUI_TUI calls into the panel library (update_panels, new_panel) and the
  dnl form library as well as ncurses itself. The old configure substituted
  dnl CURSES_LIB_NAME="-lform -lpanel -lncurses"; this rewrite emitted only
  dnl -lncurses, which left libUI_TUI.so with an undefined update_panels, so the
  dnl TUI driver failed to load and every TUI program died at start-up.
  dnl Listed dependents-first so static linking resolves.
  if test "$HAVE_CURSES" = "1"; then
    aubit_curses_extra=
    AC_CHECK_LIB([panel], [update_panels],
      [aubit_curses_extra="-lpanel"],
      [AC_MSG_WARN([libpanel not found - the TUI (libUI_TUI) driver will not load])],
      [-lncurses])
    AC_CHECK_LIB([form], [new_form],
      [aubit_curses_extra="-lform $aubit_curses_extra"],
      [AC_MSG_WARN([libform not found - the TUI (libUI_TUI) driver will not load])],
      [-lncurses])
    if test -n "$aubit_curses_extra"; then
      CURSES_LIB_NAME="$aubit_curses_extra $CURSES_LIB_NAME"
    fi
  fi

  dnl No separate libncursesw (macOS, some BSDs): the plain ncurses is already
  dnl wide-capable, so probe it with a wide-character program and, if that links,
  dnl build libUI_TUI_wide against -lncurses -lpanel -lform instead.
  if test "$HAVE_CURSES" = "1" && test "$HAVE_WIDE_NCURSES" = "0"; then
    aubit_save_LIBS=$LIBS
    aubit_save_CPPFLAGS=$CPPFLAGS
    LIBS="$CURSES_LIB_NAME $LIBS"
    CPPFLAGS="$CPPFLAGS -D_XOPEN_SOURCE_EXTENDED -DNCURSES_WIDECHAR=1"
    AC_CACHE_CHECK([whether plain ncurses has wide-character support],
      [aubit_cv_ncurses_wide_in_narrow],
      [AC_LINK_IFELSE([AC_LANG_PROGRAM([[#include <curses.h>
#include <panel.h>
#include <form.h>
#include <wchar.h>
#include <locale.h>]],
          [[cchar_t c; wchar_t w[2] = { L'x', 0 };
            setcchar(&c, w, 0, 0, NULL);
            add_wch(&c); get_wch((wint_t *)&w[0]);
            wadd_wch(stdscr, &c); mvwadd_wch(stdscr, 0, 0, &c);
            update_panels(); (void)new_form(NULL);]])],
        [aubit_cv_ncurses_wide_in_narrow=yes],
        [aubit_cv_ncurses_wide_in_narrow=no])])
    LIBS=$aubit_save_LIBS
    CPPFLAGS=$aubit_save_CPPFLAGS
    if test "$aubit_cv_ncurses_wide_in_narrow" = "yes"; then
      HAVE_WIDE_NCURSES=1
      WIDE_CURSES_LIBS="$CURSES_LIB_NAME"
      AC_DEFINE([HAVE_WIDE_NCURSES], [1], [Have wide-char ncurses])
    fi
  fi

  dnl No curses means no TUI: programs can only run on the line-mode CONSOLE
  dnl driver. Nearly everyone has ncurses, so a miss is almost always a missing
  dnl -dev package (the runtime libncursesw6 is not enough), and a build that
  dnl quietly falls back to CONSOLE looks like a working one. Make it loud, and
  dnl on a terminal ask for confirmation. It is not a hard stop: scripted builds
  dnl (no terminal) warn and carry on, and --without-curses skips it entirely.
  if test "$with_curses" != "no" && test "$HAVE_CURSES" != "1"; then
    if test "$with_curses" = "yes"; then
      AC_MSG_ERROR([--with-curses was given but the ncurses development files were not found (Debian/Ubuntu: apt install libncurses-dev; Fedora: dnf install ncurses-devel)])
    fi
    cat >&2 <<_AUBIT_NOCURSES_
+----------------------------------------------------------------------+
| WARNING: ncurses development files NOT FOUND                         |
|                                                                      |
| Without them the TUI user interface is not built, so Aubit programs  |
| can only run in CONSOLE (plain line-mode) - no screen forms, menus   |
| or windows.                                                          |
|                                                                      |
| The runtime library alone (libncursesw6) is not enough - you need    |
| the development package, which provides the headers and .pc files:   |
|                                                                      |
|     Debian/Ubuntu : sudo apt install libncurses-dev                  |
|     Fedora/RHEL   : sudo dnf install ncurses-devel                   |
|     macOS         : brew install ncurses                             |
|                                                                      |
| Install it and re-run configure (after "make distclean"), or give    |
| --without-curses if you really only want CONSOLE.                    |
+----------------------------------------------------------------------+
_AUBIT_NOCURSES_
    dnl As in AUBIT_USAGE_REPORT: autoconf detaches stdin, so ask on the tty,
    dnl probing the open in a subshell so a missing controlling terminal does
    dnl not kill configure.
    if test -c /dev/tty && ( exec 9</dev/tty ) 2>/dev/null; then
      printf '%s' "  Continue WITHOUT the TUI? (y/N) " >&2
      aubit_curses_answer=
      read aubit_curses_answer </dev/tty
      case "$aubit_curses_answer" in
        y|Y|yes|YES|Yes) AC_MSG_WARN([continuing without curses - CONSOLE only]) ;;
        *) AC_MSG_ERROR([stopped: install the ncurses development package and re-run configure, or use --without-curses]) ;;
      esac
    else
      AC_MSG_WARN([no terminal to ask - continuing without curses (CONSOLE only)])
    fi
  fi

  AC_SUBST([HAVE_CURSES])
  AC_SUBST([HAVE_WIDE_NCURSES])
  AC_SUBST([WIDE_CURSES_LIBS])
  AC_SUBST([CURSES_LIB_NAME])
  AC_SUBST([CURSES_LIB_PATH])
  AC_SUBST([CURSES_INC_PATH])
  AC_SUBST([NCURSES_CFLAGS])
  AC_SUBST([NCURSES_LIBS])

  dnl PDcurses is a Windows-specific curses. MinGW ships ncurses via MSYS2,
  dnl so this is dropped. Keep the AC_SUBSTs empty for template compatibility.
  AC_SUBST([HAVE_PDCURSES], [0])
  AC_SUBST([PD_CURSES_CYGDRIVE], [])
  AC_SUBST([PD_CURSES_DRIVE], [])
  AC_SUBST([PD_CURSES_INC_PATH], [])
  AC_SUBST([PD_CURSES_LIB_NAME], [])
  AC_SUBST([PD_CURSES_LIB_PATH], [])
  AC_SUBST([HAS_PDCURSES_STATIC_OBJS], [])
  AC_SUBST([XCURSES_CFLAGS], [])
  AC_SUBST([XCURSES_LIBS], [])

  dnl ---------------- GTK3 ----------------
  HAVE_GTK=0; GTK_VERSION=; GTK_CONFIG=; GTK_INC_PATH=; GTK_LIB_PATH=
  GTKLIBS=; GTK_NAME=; GDK_NAME=; GLIB_NAME=; GLIB_CFLAGS=
  GTKBUILD=
  dnl GTK3 only. The old configure.in autodetected GTK (--with-all), so the
  dnl default is "check": use GTK3 if found. GTK2 support is deprecated - if only
  dnl GTK2 is present we say so and build no GTK programs.
  dnl GTK2BUILD stays empty: UI_HL_GTK and UI_GLADE are GTK2-only code that does not
  dnl compile against GTK3 (the LOGREP plug-ins, layout_engine, report_viewer do).
  GTK2BUILD=
  case "$with_gtk" in
    yes|check|3|3.0|gtk3)
      PKG_CHECK_MODULES([GTK], [gtk+-3.0],
        [HAVE_GTK=1
         GTK_VERSION=3
         GTK_NAME="gtk+-3.0"
         GTKLIBS="$GTK_LIBS"
         GTK_INC_PATH="$GTK_CFLAGS"
         GTKBUILD=yes
         AC_DEFINE([HAVE_GTK], [1], [Have GTK3])
         AC_DEFINE_UNQUOTED([HAVE_GTK_VERSION], [3], [GTK major version])],
        [HAVE_GTK=0])
      if test "$HAVE_GTK" != "1"; then
        if $PKG_CONFIG --exists gtk+-2.0 2>/dev/null; then
          AC_MSG_WARN([GTK2 was detected, but GTK2 support is deprecated and GTK2 is not used. If you want the GTK programs (layout_engine, report_viewer) and report plug-ins (libLOGREP_*), install the GTK3 development package (libgtk-3-dev / gtk3-devel) and re-run configure.])
        elif test "$with_gtk" != "check"; then
          AC_MSG_WARN([GTK3 requested but not found - install libgtk-3-dev / gtk3-devel. layout_engine, report_viewer and libLOGREP_* will not be built.])
        fi
      fi ;;
    2|2.0|gtk2)
      AC_MSG_WARN([GTK2 support is deprecated; install GTK3 (libgtk-3-dev / gtk3-devel) and use --with-gtk]) ;;
    no) ;;
    *) AC_MSG_ERROR([--with-gtk accepts yes, no or 3 (got "$with_gtk")]) ;;
  esac
  AC_SUBST([HAVE_GTK])
  AC_SUBST([GTK_VERSION])
  AC_SUBST([GTK_CONFIG])
  AC_SUBST([GTK_INC_PATH])
  AC_SUBST([GTK_LIB_PATH])
  AC_SUBST([GTKLIBS])
  AC_SUBST([GTK_NAME])
  AC_SUBST([GDK_NAME])
  AC_SUBST([GLIB_NAME])
  AC_SUBST([GLIB_CFLAGS])
  AC_SUBST([GTK_CFLAGS])
  AC_SUBST([GTK_LIBS])
  AC_SUBST([GTKBUILD])
  AC_SUBST([GTK2BUILD])

  dnl ---------------- dialog / xdialog ---------------- legacy, off by default
  AC_SUBST([DIALOG], [])
  AC_SUBST([DIALOG_TYPE], [])
  AC_SUBST([XDIALOG], [])
  AC_SUBST([XDIALOG_VERSION], [])
  AC_SUBST([TUI_DIALOG], [])
  AC_SUBST([TUI_DIALOG_VERSION], [])
])
