# End-to-end probe: control flow and expressions.
#
# FOR, WHILE, IF, CASE, arithmetic, string concatenation, a function with a
# return value, a compound condition and IS NULL - each one a place the two
# toolchains could diverge without it being obvious.
#
# The DECIMAL lines are the interesting ones: a DECIMAL(10,2) prints in 12
# columns with two decimals, and neither the width nor the scale survives the
# map to C#'s decimal, so both are supplied by the generator.
MAIN
  DEFINE i, t INTEGER
  DEFINE d DECIMAL(10,2)
  DEFINE s CHAR(8)

  LET t = 0
  FOR i = 1 TO 5
    LET t = t + i
  END FOR
  DISPLAY "for   =", t

  LET i = 0
  WHILE i < 3
    LET i = i + 1
  END WHILE
  DISPLAY "while =", i

  IF t > 10 THEN DISPLAY "if    = big"
  ELSE DISPLAY "if    = small" END IF

  CASE i
    WHEN 1 DISPLAY "case  = one"
    WHEN 3 DISPLAY "case  = three"
    OTHERWISE DISPLAY "case  = other"
  END CASE

  LET d = 10.0 / 4.0
  DISPLAY "div   =", d
  LET d = 7 * 3
  DISPLAY "mul   =", d

  LET s = "ab" , "cd"
  DISPLAY "cat   =", s CLIPPED

  DISPLAY "fn    =", double_it(21)

  LET i = 5
  IF i >= 1 AND i <= 10 THEN DISPLAY "range = in" END IF
  IF i IS NULL THEN DISPLAY "null  = yes" ELSE DISPLAY "null  = no" END IF
END MAIN

FUNCTION double_it(x)
  DEFINE x INTEGER
  RETURN x * 2
END FUNCTION
