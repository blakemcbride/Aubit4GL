# Fidelity probe: the reference side. Every DISPLAY emits "key|value" with
# the value trimmed, so this compares semantics rather than DISPLAY's column
# formatting - that gets its own probe once the USING engine is ported.
#
# KNOWN DIVERGENCE, deliberately not probed here:
#   Multi-byte CHAR(n). This runtime counts n in BYTES; the .NET runtime counts
#   n in CHARACTERS, which is the intended 4GL semantic. CHAR(3) holding three
#   accented letters therefore keeps one of them here and all three there.
#
#   The C no longer leaves a partial character behind when it truncates -
#   A4GL_trim_partial_char blanks it, so the field is always valid UTF-8 - but
#   the unit of the width is still bytes. Making it characters means allocating
#   4n+1 bytes for every CHAR, as NCHAR already does, which is a change to the
#   compiler and every database bind. Until then the two disagree by design.
#   See Types/FglChar.cs.
MAIN
  DEFINE d0 DECIMAL(10,0)
  DEFINE d2 DECIMAL(10,2)
  DEFINE i INTERVAL DAY TO SECOND
  DEFINE ym INTERVAL YEAR TO MONTH
  DEFINE a, b DATE
  DEFINE c CHAR(10)
  DEFINE hw CHAR(11)
  DEFINE dn INTEGER

  LET d0 = 2.5    CALL emit("round.2.5", d0)
  LET d0 = 3.5    CALL emit("round.3.5", d0)
  LET d0 = -2.5   CALL emit("round.-2.5", d0)
  LET d2 = 1.005  CALL emit("round.1.005", d2)
  LET d2 = 1.0149 CALL emit("round.1.0149", d2)

  LET b = MDY(2,1,2026) LET a = MDY(1,1,2026)
  CALL emit("date.diff", b - a)
  LET a = MDY(1,1,1900) CALL emit("date.epoch", a)

  LET i = "-1 02:35:03"  CALL emit("interval.neg", i)
  LET i = "1 02:35:03"   CALL emit("interval.pos", i)
  LET ym = "2-03"        CALL emit("interval.ym", ym)
  LET ym = "-2-03"       CALL emit("interval.ym.neg", ym)

  LET c = "abc"
  CALL emit("char.length", LENGTH(c))

  # builtin functions
  CALL emit("fn.length", LENGTH("Hello World"))
  CALL emit("fn.length.blanks", LENGTH("   "))
  CALL emit("fn.clipped", "Hello World   " CLIPPED)
  CALL emit("fn.upshift", UPSHIFT("Hello World"))
  CALL emit("fn.downshift", DOWNSHIFT("Hello World"))
  CALL emit("fn.ord", ORD("A"))
  # a subscript needs a variable - 4GL will not subscript a literal
  LET hw = "Hello World"
  CALL emit("fn.substr.1_5", hw[1,5])
  CALL emit("fn.substr.7_11", hw[7,11])
  LET a = MDY(2,29,2024)
  CALL emit("fn.date.leap", a)
  CALL emit("fn.day", DAY(a))
  CALL emit("fn.month", MONTH(a))
  CALL emit("fn.year", YEAR(a))
  CALL emit("fn.weekday", WEEKDAY(a))
  LET dn = a
  CALL emit("fn.daynumber", dn)
  IF c = "abc" THEN CALL emit("char.blankcmp", "yes")
  ELSE CALL emit("char.blankcmp", "no") END IF
END MAIN

FUNCTION emit(k, v)
  DEFINE k CHAR(30)
  DEFINE v CHAR(40)
  DISPLAY k CLIPPED, "|", v CLIPPED
END FUNCTION
