dnl =================================================================
dnl m4/aubit_ui.m4 — UI backends (ncurses, GTK3)
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_UI], [

  HAVE_CURSES=0
  HAVE_WIDE_NCURSES=0
  CURSES_LIB_NAME=
  CURSES_LIB_PATH=
  CURSES_INC_PATH=

  if test "$with_curses" != "no"; then
    dnl Narrow ncurses feeds libUI_TUI.so; wide ncursesw feeds libUI_TUI_wide.so.
    dnl The Makefile hardcodes -lncursesw for the wide target, so here we only
    dnl need to detect availability for HAVE_WIDE_NCURSES.
    PKG_CHECK_MODULES([NCURSESW], [ncursesw],
      [HAVE_WIDE_NCURSES=1
       AC_DEFINE([HAVE_WIDE_NCURSES], [1], [Have wide-char ncurses])],
      [HAVE_WIDE_NCURSES=0])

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

  AC_SUBST([HAVE_CURSES])
  AC_SUBST([HAVE_WIDE_NCURSES])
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
  if test "$with_gtk" = "yes"; then
    PKG_CHECK_MODULES([GTK], [gtk+-3.0],
      [HAVE_GTK=1
       GTK_VERSION=3
       GTKLIBS="$GTK_LIBS"
       GTK_INC_PATH="$GTK_CFLAGS"
       GTKBUILD=yes
       AC_DEFINE([HAVE_GTK], [1], [Have GTK3])
       AC_DEFINE_UNQUOTED([HAVE_GTK_VERSION], [3], [GTK major version])],
      [HAVE_GTK=0])
  fi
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

  dnl ---------------- dialog / xdialog ---------------- legacy, off by default
  AC_SUBST([DIALOG], [])
  AC_SUBST([DIALOG_TYPE], [])
  AC_SUBST([XDIALOG], [])
  AC_SUBST([XDIALOG_VERSION], [])
  AC_SUBST([TUI_DIALOG], [])
  AC_SUBST([TUI_DIALOG_VERSION], [])
])
