dnl ============================================================
dnl AUBIT_USAGE_REPORT
dnl
dnl Optional, consent-based build reporting.
dnl
dnl Sends a short line to the project when someone configures a build, so
dnl we have some idea how many people build Aubit and on what. It is off
dnl unless the person running configure says yes, it never runs in a
dnl non-interactive build, and it can never make configure fail.
dnl
dnl   --enable-usage-report    send it, do not ask (for scripted installs)
dnl   --disable-usage-report   never send it, do not ask
dnl   (neither)                ask, but only on a terminal; default is no
dnl
dnl DO_NOT_TRACK=1 in the environment is honoured as --disable-usage-report.
dnl ============================================================

AC_DEFUN([AUBIT_USAGE_REPORT],
[
AC_ARG_ENABLE([usage-report],
  [AS_HELP_STRING([--enable-usage-report],
     [report this build to the project (version/OS/backends only); --disable-usage-report to never ask])],
  [aubit_usage_report=$enableval], [aubit_usage_report=ask])

dnl DO_NOT_TRACK is a de facto standard - honour it without argument.
if test "x$DO_NOT_TRACK" != "x" && test "x$DO_NOT_TRACK" != "x0"; then
  aubit_usage_report=no
fi

dnl Never prompt when there is nobody there to answer: packagers, CI and
dnl scripted builds must not block, and must not send by default either.
dnl
dnl Note that stdin cannot be used for this. Autoconf deliberately detaches
dnl it near the top of every generated configure:
dnl
dnl   test -n "$DJDIR" || exec 7<&0 </dev/null
dnl
dnl so that configure can never block on input. We therefore talk to the
dnl terminal directly, and treat "no terminal" as "do not ask".
if test "x$aubit_usage_report" = "xask"; then
  dnl The open has to be attempted in a SUBSHELL, not a brace group. A brace
  dnl group runs in this shell, so a failing exec redirection kills it - and
  dnl /dev/tty is exactly the case where that happens: the device node exists,
  dnl so test -c passes, but opening it fails whenever there is no controlling
  dnl terminal. That is every scripted install (Ansible, CI, docker build),
  dnl where configure would die here having printed its summary, and exit 1
  dnl with no error message at all.
  if test -c /dev/tty && ( exec 9</dev/tty ) 2>/dev/null; then
    :
  else
    aubit_usage_report=no
  fi
fi

AUBIT_REPORT_URL="https://aubit.com/usage-report.php"

dnl The _DETECTED lists are what actually built on this machine, which is the
dnl interesting part: it says which back ends people have the dependencies
dnl for, and so which ones are worth carrying on maintaining. They are space
dnl separated, so squeeze them to commas for the query string.
aubit_rep_sqlb=`echo $A4GL_SQLTYPE_DETECTED | sed 's/^ *//; s/ *$//; s/  */,/g'`
aubit_rep_uib=`echo $A4GL_UI_DETECTED       | sed 's/^ *//; s/ *$//; s/  */,/g'`
aubit_rep_pdfb=`echo $A4GL_PDFTYPE_DETECTED | sed 's/^ *//; s/ *$//; s/  */,/g'`
aubit_rep_rpcb=`echo $A4GL_RPCTYPE_DETECTED | sed 's/^ *//; s/ *$//; s/  */,/g'`
aubit_rep_cc=`echo $CC | sed 's/[[^a-zA-Z0-9._-]].*//'`

dnl Exactly what would be sent - shown to the user before asking.
AUBIT_REPORT_DATA="version=$AUBIT_VERSION.$AUBIT_BUILD&os=$AUBIT_HOST_OS&cpu=$AUBIT_HOST_CPU&cc=$aubit_rep_cc&sql=$A4GL_SQLTYPE&sql_built=$aubit_rep_sqlb&ui=$A4GL_UI&ui_built=$aubit_rep_uib&pdf=$A4GL_PDFTYPE&pdf_built=$aubit_rep_pdfb&rpc=$A4GL_RPCTYPE&rpc_built=$aubit_rep_rpcb"

if test "x$aubit_usage_report" = "xask"; then
  echo ""
  echo "  ----------------------------------------------------------------"
  echo "  Aubit4GL is a volunteer project and we have no idea how many"
  echo "  people build it. If you are willing, configure can send one line"
  echo "  to the project saying that a build happened, and on what:"
  echo ""
  echo "      Aubit version   $AUBIT_VERSION.$AUBIT_BUILD"
  echo "      machine         $AUBIT_HOST_OS / $AUBIT_HOST_CPU, $aubit_rep_cc"
  echo "      SQL default     $A4GL_SQLTYPE"
  echo "      SQL built       $aubit_rep_sqlb"
  echo "      UI default      $A4GL_UI"
  echo "      UI built        $aubit_rep_uib"
  echo "      PDF built       $aubit_rep_pdfb"
  echo "      RPC built       $aubit_rep_rpcb"
  echo ""
  echo ""
  echo "  That is the whole message. No host name, no user name, no paths,"
  echo "  no contents of your programs, and nothing is sent when you build"
  echo "  or run anything afterwards - only now, when you say yes."
  echo ""
  echo "  Say no and nothing will be sent. Use"
  echo "  --disable-usage-report (or DO_NOT_TRACK=1) to skip this question"
  echo "  in scripted builds."
  echo "  ----------------------------------------------------------------"
  echo ""
  printf "  Are you happy to send this one line to the project? [[y/N]] "
  read aubit_report_answer </dev/tty
  case "$aubit_report_answer" in
    [[yY]]*) aubit_usage_report=yes ;;
    *)       aubit_usage_report=no ;;
  esac
  echo ""
fi

if test "x$aubit_usage_report" = "xyes"; then
  dnl Best effort only: short timeout, no output, and "true" on the end so
  dnl a missing curl, no network or a dead endpoint can never fail a build.
  AC_MSG_CHECKING([sending build report])
  if command -v curl >/dev/null 2>&1; then
    curl -s -m 5 -o /dev/null "$AUBIT_REPORT_URL?$AUBIT_REPORT_DATA" >/dev/null 2>&1 || true
    AC_MSG_RESULT([done - thank you])
  elif command -v wget >/dev/null 2>&1; then
    wget -q -T 5 -t 1 -O /dev/null "$AUBIT_REPORT_URL?$AUBIT_REPORT_DATA" >/dev/null 2>&1 || true
    AC_MSG_RESULT([done - thank you])
  else
    AC_MSG_RESULT([skipped (no curl or wget)])
  fi
fi

AC_SUBST([AUBIT_REPORT_URL])
])
