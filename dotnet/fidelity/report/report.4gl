# REPORT probe: the reference side. Output goes to a file and is compared
# line for line, since a report is entirely about column and page layout.
MAIN
  START REPORT r TO "rep.out"
  OUTPUT TO REPORT r("aaa", 10.50)
  OUTPUT TO REPORT r("aaa", 20.25)
  OUTPUT TO REPORT r("bbb", 5.00)
  FINISH REPORT r
  DISPLAY "done"
END MAIN

REPORT r(code, amt)
  DEFINE code CHAR(6)
  DEFINE amt  DECIMAL(10,2)

  FORMAT
    PAGE HEADER
      PRINT COLUMN 1, "Code", COLUMN 12, "Amount"
      PRINT "----------------------"

    ON EVERY ROW
      PRINT COLUMN 1, code, COLUMN 10, amt USING "###,###.##"

    ON LAST ROW
      PRINT "Total: ", SUM(amt) USING "###,###.##"
      PRINT "Rows:  ", COUNT(*) USING "###"
END REPORT
