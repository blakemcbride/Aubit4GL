# End-to-end probe: INTERVAL qualifiers, and what the leading precision does.
#
# The leading field of an INTERVAL is written to the width it was declared
# with, so YEAR(4) TO MONTH and YEAR(2) TO MONTH print the same magnitude
# differently. That precision is part of the type, not decoration, which is why
# it has to survive into the generated code rather than being dropped on the
# way - and this probe is what says whether both toolchains agree on it.
#
# The pairs below exist to be compared with each other as much as across the
# two runtimes: 1 against 2 and 3, and 5 against 6, differ only in the declared
# width.
#
# Lines 8 to 10 cover interval arithmetic in both directions and across zero.
# One case is still absent: INTERVAL(-2-03) YEAR(4) TO MONTH, a negative
# literal, which makes the C back end emit unary minus applied to a string
# literal so the generated C does not compile. That is a code generation fault
# rather than an arithmetic one, and it is not covered here.
MAIN
  DEFINE ym    INTERVAL YEAR TO MONTH
  DEFINE ym4   INTERVAL YEAR(4) TO MONTH
  DEFINE ym2   INTERVAL YEAR(2) TO MONTH
  DEFINE mo    INTERVAL MONTH TO MONTH
  DEFINE ds    INTERVAL DAY TO SECOND
  DEFINE ds3   INTERVAL DAY(3) TO SECOND
  DEFINE hm    INTERVAL HOUR TO MINUTE
  DEFINE neg   INTERVAL YEAR(4) TO MONTH

  LET ym  = INTERVAL(2-03) YEAR TO MONTH        DISPLAY "1[", ym,  "]"
  LET ym4 = INTERVAL(2-03) YEAR(4) TO MONTH     DISPLAY "2[", ym4, "]"
  LET ym2 = INTERVAL(2-03) YEAR(2) TO MONTH     DISPLAY "3[", ym2, "]"
  LET mo  = INTERVAL(14) MONTH TO MONTH         DISPLAY "4[", mo,  "]"
  LET ds  = INTERVAL(5 04:03:02) DAY TO SECOND  DISPLAY "5[", ds,  "]"
  LET ds3 = INTERVAL(5 04:03:02) DAY(3) TO SECOND DISPLAY "6[", ds3, "]"
  LET hm  = INTERVAL(12:30) HOUR TO MINUTE      DISPLAY "7[", hm,  "]"
  # Arithmetic: subtraction, addition, and a subtraction crossing zero. The
  # sign belongs to the value, so 9 is "-3-04" and not "-3--4".
  LET neg = INTERVAL(4-06) YEAR(4) TO MONTH - INTERVAL(1-02) YEAR(4) TO MONTH
  DISPLAY "8[", neg, "]"
  LET neg = INTERVAL(4-06) YEAR(4) TO MONTH + INTERVAL(1-02) YEAR(4) TO MONTH
  DISPLAY "9[", neg, "]"
  LET neg = INTERVAL(1-02) YEAR(4) TO MONTH - INTERVAL(4-06) YEAR(4) TO MONTH
  DISPLAY "10[", neg, "]"
  LET ym4 = NULL                                DISPLAY "11[", ym4, "]"
END MAIN
