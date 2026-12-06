MAIN
	DEFINE i INTEGER
	DEFINE nm CHAR(12)
	DEFINE amt DECIMAL(9,2)

	START REPORT r_test

	FOR i = 1 TO 40
		LET nm = "item-", i USING "<<"
		LET amt = i * 137.5
		OUTPUT TO REPORT r_test(i, nm, amt)
	END FOR

	FINISH REPORT r_test
END MAIN

REPORT r_test(rn, rname, ramt)
	DEFINE rn INTEGER
	DEFINE rname CHAR(12)
	DEFINE ramt DECIMAL(9,2)

	OUTPUT
		PAGE LENGTH 20
		TOP MARGIN 1
		BOTTOM MARGIN 1
		LEFT MARGIN 2

	FORMAT
		PAGE HEADER
			PRINT COLUMN 3, "LINE", COLUMN 12, "NAME", COLUMN 28, "AMOUNT"
			PRINT COLUMN 3, "----------------------------------"

		ON EVERY ROW
			PRINT COLUMN 3, rn USING "##&",
			      COLUMN 12, rname,
			      COLUMN 28, ramt USING "###,##&.##"

		PAGE TRAILER
			PRINT COLUMN 3, "page ", PAGENO USING "<<"

		ON LAST ROW
			PRINT COLUMN 3, "rows: ", COUNT(*) USING "<<<"
			PRINT COLUMN 3, "total:", SUM(ramt) USING "###,##&.##"
END REPORT
