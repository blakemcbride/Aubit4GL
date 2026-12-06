# End-to-end probe: assignment forms and type widths.
#
# Every line here is a shape that could lose information on the way to C#: a
# CHAR that must keep its padding, a VARCHAR that must NOT gain any, an array
# element and a record field that carry their own widths, a NULL, and an
# INTEGER that prints in 11 columns rather than bare.
#
# Line 9 looks like a multi-assignment and is not: Aubit parses
# LET a = "ab", b = "cd" as a comparison expression, which is why it prints
# "ab0". Both toolchains share that parser, so they agree - and it is a useful
# check that string comparison reaches the same answer on both sides.
MAIN
  DEFINE a CHAR(6)
  DEFINE b CHAR(6)
  DEFINE v VARCHAR(6)
  DEFINE n INTEGER
  DEFINE arr ARRAY[3] OF CHAR(4)
  DEFINE r RECORD c CHAR(5), i INTEGER END RECORD

  LET a = "xy"              DISPLAY "1[", a, "]"
  LET b = a                 DISPLAY "2[", b, "]"
  LET a = "toolongvalue"    DISPLAY "3[", a, "]"
  LET v = "xy"              DISPLAY "4[", v, "]"
  LET n = 5                 DISPLAY "5[", n, "]"
  LET arr[2] = "pq"         DISPLAY "6[", arr[2], "]"
  LET r.c = "mn"            DISPLAY "7[", r.c, "]"
  LET a = NULL              DISPLAY "8[", a, "]"
  LET a = "ab", b = "cd"    DISPLAY "9[", a, b, "]"
END MAIN
