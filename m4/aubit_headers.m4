dnl =================================================================
dnl m4/aubit_headers.m4 — standard headers, types, and libc functions
dnl
dnl These AC_DEFINE calls propagate to C code as -DHAVE_FOO=1 via $(DEFS).
dnl The hand-written incl/a4gl_incl_config.h.in defaults them all to 0.
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_HEADERS_FUNCS], [

  AC_CHECK_HEADERS([ \
    alloca.h ctype.h dlfcn.h errno.h fcntl.h features.h getopt.h \
    inttypes.h limits.h locale.h malloc.h memory.h netdb.h netinet/in.h \
    search.h stddef.h stdint.h stdlib.h strings.h string.h \
    sys/socket.h sys/stat.h sys/time.h sys/types.h unistd.h \
    libintl.h \
  ])

  dnl pdflib.h gates the PDF typedef used by liblogical/pdf/process/pdf_barcode.
  dnl That file's header declares PDF-typed prototypes unconditionally, so the
  dnl symbol must be detected or lib/libpdf fails to compile.
  AC_CHECK_HEADERS([pdflib.h])

  AC_CHECK_HEADERS([windows.h], [], [], [])

  dnl Networking on MinGW lives in winsock2.h, not netinet.
  case $AUBIT_HOST_OS in
    mingw)
      AC_CHECK_HEADERS([winsock2.h ws2tcpip.h])
      LIBS="$LIBS -lws2_32"
      ;;
  esac

  dnl ------------- libc functions we care about -------------
  AC_CHECK_FUNCS([ \
    gettimeofday gethostbyname htons ntohs inet_ntoa index rindex \
    popen select setenv putenv sigaction sleep snprintf vsnprintf \
    strcasecmp strncasecmp strchr strrchr strdup strstr strtol \
    memset floor pow trunc setlocale fork vfork regcomp re_comp \
    getopt_long \
  ])

  dnl Dynamic loading: on Linux/FreeBSD need -ldl; on macOS it's in libc.
  case $AUBIT_HOST_OS in
    linux|freebsd)
      AC_CHECK_LIB([dl], [dlopen], [
        AC_DEFINE([HAVE_LIBDL], [1], [Have -ldl])
        LIBS="-ldl $LIBS"
        USE_LIBDL="-ldl"
      ], [USE_LIBDL=])
      ;;
    *)
      USE_LIBDL=
      ;;
  esac
  AC_SUBST([USE_LIBDL])

  dnl u_int / u_int32_t availability (BSD-ism, missing on MinGW).
  AC_CHECK_TYPES([u_int, u_int32_t], [], [], [[
    #ifdef HAVE_SYS_TYPES_H
    #include <sys/types.h>
    #endif
  ]])
])
