dnl =================================================================
dnl m4/aubit_pdf.m4 — PDF generation (libHaru) and QR codes (libqrencode)
dnl =================================================================

AC_DEFUN([AUBIT_CHECK_PDF], [

  HAVE_HARU=0; HARU_CFLAGS=; HARU_LIBS=; PDFBUILD=no
  if test "$with_haru" != "no"; then
    PKG_CHECK_MODULES([HARU], [libhpdf],
      [HAVE_HARU=1
       PDFBUILD=yes
       AC_DEFINE([HAVE_HARU], [1], [Have libHaru PDF library])],
      [AC_CHECK_LIB([hpdf], [HPDF_New],
        [HAVE_HARU=1
         HARU_LIBS="-lhpdf"
         PDFBUILD=yes
         AC_DEFINE([HAVE_HARU], [1], [Have libHaru PDF library])],
        [HAVE_HARU=0])])
  fi
  AC_SUBST([HAVE_HARU])
  AC_SUBST([HARU_CFLAGS])
  AC_SUBST([HARU_LIBS])
  AC_SUBST([PDFBUILD])

  dnl PDFlib 8 was commercial / niche; leaving empty vars.
  AC_SUBST([PDFLIB_I_FLAGS], [])
  AC_SUBST([PDFLIB_L_FLAGS], [])

  dnl ---------------- libqrencode ----------------
  HAVE_LIBQRENCODE=0
  if test "$with_qrencode" != "no"; then
    PKG_CHECK_MODULES([QRENCODE], [libqrencode],
      [HAVE_LIBQRENCODE=1
       AC_DEFINE([HAVE_LIBQRENCODE], [1], [Have libqrencode])
       save_LIBS="$LIBS"; LIBS="$LIBS $QRENCODE_LIBS"
       AC_CHECK_FUNC([QRcode_encodeMask],
         [AC_DEFINE([HAVE_LIBQRENCODE_ENCODEMASK], [1],
           [libqrencode has QRcode_encodeMask])])
       LIBS="$save_LIBS"],
      [HAVE_LIBQRENCODE=0])
  fi
  AC_SUBST([HAVE_LIBQRENCODE])
  AC_SUBST([QRENCODE_CFLAGS])
  AC_SUBST([QRENCODE_LIBS])
])
