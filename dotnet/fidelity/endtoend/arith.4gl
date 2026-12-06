# Arithmetic that C# would get wrong if it used its own operator semantics.
# Division is the sharp one: 4GL never truncates it, so 7/2 is 3.5 whatever the
# operands are declared as, and it is the assignment afterwards that rounds.
#
# Every result is assigned to a declared variable before being displayed. That
# is deliberate: DISPLAYing a raw expression is a separate question - an
# unassigned division has no declared scale and 4GL prints it at DECIMAL's
# maximum, and a MONEY keeps its currency symbol - and neither is about
# arithmetic. Both are recorded in the README as display gaps.
MAIN
  DEFINE i, j INTEGER
  DEFINE si SMALLINT
  DEFINE d DECIMAL(10,4)
  DEFINE m MONEY(10,2)
  DEFINE f FLOAT

  LET i = 7  LET j = 2

  LET d = i / j             DISPLAY "1[", d, "]"
  LET f = i / j             DISPLAY "2[", f, "]"
  LET i = 7 / 2             DISPLAY "3[", i, "]"
  LET d = -7 / 2            DISPLAY "4[", d, "]"
  LET d = 1 / 3             DISPLAY "5[", d, "]"
  LET si = 9 / 2            DISPLAY "6[", si, "]"

  LET d = 10  LET d = d / 4 DISPLAY "7[", d, "]"
  LET m = 100 LET m = m / 3 DISPLAY "8[", m, "]"

  LET d = i * j             DISPLAY "9[", d, "]"
  LET d = i + j             DISPLAY "10[", d, "]"
  LET d = i - j             DISPLAY "11[", d, "]"
  LET i = 7                 DISPLAY "12[", i MOD 2, "]"
END MAIN
