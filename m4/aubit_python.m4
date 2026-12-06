dnl =================================================================
dnl m4/aubit_python.m4 — embedded Python interpreter (optional)
dnl
dnl Sets HAVE_PYTHON / PYTHON_CFLAGS / PYTHON_LIBS / PYTHONBUILD.
dnl Everything here is best-effort: if the Python development package
dnl is not installed we simply leave HAVE_PYTHON at 0 and the build
dnl carries on without the 'python' object type.
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_PYTHON], [

  HAVE_PYTHON=0; PYTHON_CFLAGS=; PYTHON_LIBS=; PYTHONBUILD=no; PYTHON_VERSION_FOUND=

  if test "$with_python" != "no"; then

    dnl 1) The modern way: pkg-config. python3-embed is the variant that
    dnl    actually lists libpython, which is what embedding needs
    dnl    (plain "python3" deliberately omits it since Python 3.8).
    PKG_CHECK_MODULES([PYTHON], [python3-embed],
      [HAVE_PYTHON=1
       PYTHON_VERSION_FOUND=`$PKG_CONFIG --modversion python3-embed 2>/dev/null`],
      [dnl 2) Fall back to python3-config --embed, then without it for
       dnl    Python 3.7 and older where --embed does not exist.
       AC_CHECK_PROGS([PYTHON_CONFIG], [python3-config python-config], [])
       if test -n "$PYTHON_CONFIG"; then
         AC_MSG_CHECKING([for embeddable Python via $PYTHON_CONFIG])
         _aubit_py_cflags=`$PYTHON_CONFIG --includes 2>/dev/null`
         _aubit_py_libs=`$PYTHON_CONFIG --ldflags --embed 2>/dev/null`
         if test -z "$_aubit_py_libs"; then
           _aubit_py_libs=`$PYTHON_CONFIG --ldflags 2>/dev/null`
         fi
         dnl Only believe it if it actually names a libpython to link against.
         case "$_aubit_py_libs" in
           *-lpython*)
             PYTHON_CFLAGS="$_aubit_py_cflags"
             PYTHON_LIBS="$_aubit_py_libs"
             HAVE_PYTHON=1
             PYTHON_VERSION_FOUND=`$PYTHON_CONFIG --abiflags >/dev/null 2>&1 && python3 -c 'import sys;print("%d.%d"%sys.version_info[[:2]])' 2>/dev/null`
             AC_MSG_RESULT([yes])
             ;;
           *)
             AC_MSG_RESULT([no - no libpython to link against])
             ;;
         esac
       fi])

    dnl Whatever route we took, prove we can actually compile and link a
    dnl trivial embedding program before promising the feature.
    if test "$HAVE_PYTHON" = "1"; then
      _aubit_save_CFLAGS="$CFLAGS"; _aubit_save_LIBS="$LIBS"
      CFLAGS="$CFLAGS $PYTHON_CFLAGS"; LIBS="$PYTHON_LIBS $LIBS"
      AC_MSG_CHECKING([whether an embedded Python interpreter links])
      AC_LINK_IFELSE(
        [AC_LANG_PROGRAM([[#include <Python.h>]],
                         [[Py_Initialize(); Py_Finalize();]])],
        [AC_MSG_RESULT([yes])],
        [AC_MSG_RESULT([no])
         HAVE_PYTHON=0; PYTHON_CFLAGS=; PYTHON_LIBS=])
      CFLAGS="$_aubit_save_CFLAGS"; LIBS="$_aubit_save_LIBS"
    fi

    if test "$HAVE_PYTHON" = "1"; then
      PYTHONBUILD=yes
      AC_DEFINE([HAVE_PYTHON], [1], [Have an embeddable Python interpreter])
    else
      dnl Asking for it explicitly and not getting it is worth a warning,
      dnl but it is still not fatal - the object type just will not exist.
      if test "$with_python" = "yes"; then
        AC_MSG_WARN([--with-python was given but no embeddable Python was found.])
        AC_MSG_WARN([Install the development package (eg. python3-dev / python3-devel) and re-run configure.])
      fi
    fi
  fi

  AC_SUBST([HAVE_PYTHON])
  AC_SUBST([PYTHON_CFLAGS])
  AC_SUBST([PYTHON_LIBS])
  AC_SUBST([PYTHONBUILD])
  AC_SUBST([PYTHON_VERSION_FOUND])
])
