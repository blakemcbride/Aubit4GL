dnl =================================================================
dnl m4/aubit_rpc.m4 — RPC backends (sun_rpc, xml_rpc, no_rpc)
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_RPC], [

  HAVE_RPCLIB=0; RPCLIB_INCLUDE=; RPCLIB_LFLAGS=; RPCLIB_NAME=; USE_RPCGEN=no

  case $with_rpc in
    sun)
      dnl libtirpc is the modern replacement for glibc sunrpc (removed in glibc 2.32).
      PKG_CHECK_MODULES([TIRPC], [libtirpc],
        [HAVE_RPCLIB=1
         RPCLIB_INCLUDE="$TIRPC_CFLAGS"
         dnl RPCLIB_NAME is used verbatim on link lines, so it must be a link
         dnl flag (-ltirpc), not a bare library name.
         RPCLIB_LFLAGS="$TIRPC_LIBS"
         RPCLIB_NAME="$TIRPC_LIBS"
         AC_DEFINE([HAVE_RPCLIB], [1], [Have Sun RPC via libtirpc])
         dnl The XDR sources are rpcgen output: without rpcgen we can neither
         dnl generate nor safely reuse them, so don't claim XDR support.
         dnl (Debian/Ubuntu ship it in the rpcsvc-proto package.)
         if test -n "$RPCGEN"; then
           USE_RPCGEN=yes
         else
           AC_MSG_WARN([rpcgen not found (Debian: rpcsvc-proto); XDR plug-ins disabled])
         fi],
        [AC_MSG_WARN([libtirpc not found; sun_rpc disabled])])
      ;;
    xml)
      PKG_CHECK_MODULES([XMLRPC], [xmlrpc_client],
        [HAVE_RPCLIB=1
         AC_DEFINE([HAVE_RPCLIB], [1], [Have xmlrpc-c])
         AC_DEFINE([HAVE_XMLRPC_H], [1], [Have xmlrpc.h])
         AC_DEFINE([HAVE_XMLRPC_CLIENT_H], [1], [Have xmlrpc_client.h])],
        [AC_MSG_WARN([xmlrpc-c not found])])
      ;;
    none|no|"")
      : ;;
    *) AC_MSG_ERROR([--with-rpc: expected sun|xml|none, got '$with_rpc']) ;;
  esac

  AC_SUBST([HAVE_RPCLIB])
  AC_SUBST([RPCLIB_INCLUDE])
  AC_SUBST([RPCLIB_LFLAGS])
  AC_SUBST([RPCLIB_NAME])
  AC_SUBST([USE_RPCGEN])
  AC_SUBST([XMLRPC_IFLAGS], [$XMLRPC_CFLAGS])
  AC_SUBST([XMLRPC_LFLAGS], [$XMLRPC_LIBS])
  AC_SUBST([XMLRPC_LIBS])
  AC_SUBST([HAVE_RPCSVC], [0])
])


dnl =================================================================
dnl AUBIT_CHECK_OPTIONAL_LIBS — curl, zlib, pcre2, openssl, libxml2, …
dnl =================================================================
AC_DEFUN([AUBIT_CHECK_OPTIONAL_LIBS], [

  dnl ---- curl ----
  HAVE_LIBCURL=0; LIBCURL=; LIBCURL_CPPFLAGS=
  if test "$with_curl" != "no"; then
    PKG_CHECK_MODULES([LIBCURL], [libcurl],
      [HAVE_LIBCURL=1
       LIBCURL="$LIBCURL_LIBS"
       LIBCURL_CPPFLAGS="$LIBCURL_CFLAGS"
       AC_DEFINE([HAVE_LIBCURL], [1], [Have libcurl])],
      [HAVE_LIBCURL=0])
  fi
  AC_SUBST([HAVE_LIBCURL])
  AC_SUBST([LIBCURL])
  AC_SUBST([LIBCURL_CPPFLAGS])

  dnl ---- zlib ----
  HAVE_ZLIB=0
  if test "$with_zlib" != "no"; then
    PKG_CHECK_MODULES([ZLIB], [zlib],
      [HAVE_ZLIB=1
       AC_DEFINE([HAVE_ZLIB], [1], [Have zlib])
       AC_DEFINE([HAVE_ZLIB_H], [1], [Have zlib.h])],
      [HAVE_ZLIB=0])
  fi
  AC_SUBST([HAVE_ZLIB])
  AC_SUBST([ZLIB_CFLAGS])
  AC_SUBST([ZLIB_LIBS])
  AC_SUBST([ZLIB_INC_PATH], [])
  AC_SUBST([ZLIB_LIB_PATH], [])

  dnl ---- PCRE2 ----
  if test "$with_pcre" != "no"; then
    PKG_CHECK_MODULES([PCRE2], [libpcre2-8],
      [AC_DEFINE([HAVE_PCRE2], [1], [Have PCRE2])],
      [:])
  fi
  AC_SUBST([PCRE2_CFLAGS])
  AC_SUBST([PCRE2_LIBS])
  AC_SUBST([PCRE_INC_PATH], [])
  AC_SUBST([PCRE_LIB_PATH], [])

  dnl ---- OpenSSL ----
  if test "$with_openssl" != "no"; then
    PKG_CHECK_MODULES([OPENSSL], [openssl],
      [AC_DEFINE([HAVE_OPENSSL], [1], [Have OpenSSL])],
      [:])
  fi
  AC_SUBST([OPENSSL_CFLAGS])
  AC_SUBST([OPENSSL_LIBS])

  dnl ---- libxml2 ----
  if test "$with_libxml2" != "no"; then
    PKG_CHECK_MODULES([LIBXML2], [libxml-2.0],
      [AC_DEFINE([HAVE_LIBXML2], [1], [Have libxml2])],
      [:])
  fi
  AC_SUBST([LIBXML2_CFLAGS])
  AC_SUBST([LIBXML2_LIBS])

  dnl ---- Java JNI (optional) ----
  if test "$with_java" != "no" -a -n "$with_java"; then
    JAVA_HOME="$with_java"
    test "$with_java" = "yes" && JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/default-java}"
    if test -d "$JAVA_HOME/include"; then
      JAVA_CFLAGS="-I$JAVA_HOME/include -I$JAVA_HOME/include/$AUBIT_HOST_OS"
      AC_DEFINE([HAVE_JNI], [1], [Have Java JNI])
    else
      AC_MSG_WARN([--with-java=$with_java but $JAVA_HOME/include not found])
    fi
  fi
  AC_SUBST([JAVA_HOME])
  AC_SUBST([JAVA_CFLAGS])
])
