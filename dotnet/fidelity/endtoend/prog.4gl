# End-to-end probe.
#
# This one program is compiled twice: by the C toolchain, and by the C#
# generator onto the .NET runtime. The two outputs are then diffed. It is the
# only check that exercises the generator and the runtime together - every
# other probe tests a hand-written .NET side.

MAIN
  DEFINE n INTEGER
  DEFINE si SMALLINT
  DEFINE s CHAR(10)
  DEFINE d DATE

  LET n = 42
  LET si = 7
  LET s = "hello"
  LET d = MDY(2,29,2024)

  DISPLAY "int   =", n
  DISPLAY "small =", si
  DISPLAY "char  =", s
  DISPLAY "clip  =", s CLIPPED
  DISPLAY "date  =", d
  DISPLAY "len   =", LENGTH(s)
  DISPLAY "up    =", UPSHIFT(s) CLIPPED
  CALL greet(s)
END MAIN

FUNCTION greet(who)
  DEFINE who CHAR(10)
  DISPLAY "Hello, ", who CLIPPED
END FUNCTION
