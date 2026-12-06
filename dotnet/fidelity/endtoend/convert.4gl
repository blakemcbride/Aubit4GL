# End-to-end probe: 4GL's implicit type conversions.
#
# 4GL lets any type be assigned to any other - LET lv_char = lv_int is ordinary
# code - and converts on the way. C# will not, so the generator emits an
# explicit AsChar/AsInt/AsDecimal/... at each assignment, using the declared
# types it learned in its first pass. This checks those conversions agree with
# the C runtime, including the corners: truncation rather than rounding, and
# NULL propagating rather than becoming zero.
MAIN
  DEFINE c CHAR(12)
  DEFINE i INTEGER
  DEFINE d DECIMAL(10,2)
  DEFINE dt DATE
  DEFINE f FLOAT
  DEFINE si SMALLINT

  LET i = 42
  LET c = i            DISPLAY "char <- int    [", c, "]"
  LET c = "123"
  LET i = c            DISPLAY "int  <- char   [", i, "]"
  LET d = i            DISPLAY "dec  <- int    [", d, "]"
  LET c = d            DISPLAY "char <- dec    [", c, "]"
  LET dt = "12/25/2024"
  LET c = dt           DISPLAY "char <- date   [", c, "]"
  LET f = i            DISPLAY "float<- int    [", f, "]"
  LET i = f            DISPLAY "int  <- float  [", i, "]"

  # truncation, not rounding
  LET c = "7.9"
  LET i = c            DISPLAY "int  <- '7.9'  [", i, "]"
  LET c = "-7.9"
  LET i = c            DISPLAY "int  <- '-7.9' [", i, "]"

  # NULL propagates rather than becoming zero or empty
  LET c = NULL
  LET i = c            DISPLAY "int  <- null   [", i, "]"
  LET i = NULL
  LET c = i            DISPLAY "char <- null   [", c, "]"

  LET si = 7
  LET i = si           DISPLAY "int  <- small  [", i, "]"
  LET d = "12.345"
  DISPLAY "dec  <- '12.345'[", d, "]"
END MAIN
