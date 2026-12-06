# USING probe: the reference side.
#
# Values are bracketed so the padding survives the comparison - USING is all
# about column alignment, so trimming would hide exactly what is being tested.
# The formats here are Informix's: 0 is a literal, not a digit position, and
# the zero-fill character is &.
MAIN
  DEFINE f FLOAT
  LET f = 1234.5    CALL u("a", f, "###,###.##")
  LET f = 1234.5    CALL u("b", f, "###,##&.&&")
  LET f = 1234.5    CALL u("c", f, "&&&&&.&&")
  LET f = 0         CALL u("d", f, "###,###.##")
  LET f = 0         CALL u("e", f, "###,##&.&&")
  LET f = -1234.5   CALL u("f", f, "-##,###.##")
  LET f = -1234.5   CALL u("g", f, "(##,###.##)")
  LET f = 42        CALL u("h", f, "#####")
  LET f = 42        CALL u("i", f, "&&&&&")
  LET f = 42        CALL u("j", f, "*****")
  LET f = 3.14159   CALL u("k", f, "##.##")
  LET f = 1234567.8 CALL u("l", f, "###.##")
  LET f = 5         CALL u("m", f, "###")
  LET f = 0         CALL u("n", f, "###")
  LET f = 0         CALL u("o", f, "&&&")
  LET f = -42       CALL u("p", f, "-----")
  LET f = 42        CALL u("q", f, "-----")
  LET f = 12.5      CALL u("r", f, "$$$$.##")
  LET f = 12.5      CALL u("s", f, "$###.##")
  LET f = 1.5       CALL u("t", f, "***.##")
  LET f = 42        CALL u("v", f, "<<<<<")
  LET f = 1234567   CALL u("w", f, "#,###,###")
  LET f = 999       CALL u("x", f, "#,###")
  LET f = 1000      CALL u("y", f, "#,###")
  LET f = 0.5       CALL u("z", f, "#.##")
  LET f = -0.5      CALL u("aa", f, "-#.##")
  LET f = 100       CALL u("ab", f, "&&&.&&")
  LET f = 7         CALL u("ac", f, "##&")
  LET f = -7        CALL u("ad", f, "+++")
  LET f = 7         CALL u("ae", f, "+++")
END MAIN

FUNCTION u(k, v, f)
  DEFINE k CHAR(4)
  DEFINE v FLOAT
  DEFINE f CHAR(20)
  DISPLAY k CLIPPED, "|[", v USING f CLIPPED, "]"
END FUNCTION
