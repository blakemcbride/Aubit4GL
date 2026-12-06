
main
define a char(10)
	display "AAAAAAAAAAAAAAAAAAAA" at 1,1
	display "AAAAAAAAAAAAAAAAAAAA" at 2,1
	display "AAAAAAAAAAAAAAAAAAAA" at 3,1
	display "AAAAAAAAAAAAAAAAAAAA" at 4,1
	display "AAAAAAAAAAAAAAAAAAAA" at 5,1
	display "AAAAAAAAAAAAAAAAAAAA" at 6,1
	display "AAAAAAAAAAAAAAAAAAAA" at 7,1
	display "AAAAAAAAAAAAAAAAAAAA" at 8,1
	display "AAAAAAAAAAAAAAAAAAAA" at 9,1
	display "AAAAAAAAAAAAAAAAAAAA" at 10,1
	display "AAAAAAAAAAAAAAAAAAAA" at 11,1
	display "AAAAAAAAAAAAAAAAAAAA" at 12,1
	display "AAAAAAAAAAAAAAAAAAAA" at 13,1
	display "AAAAAAAAAAAAAAAAAAAA" at 14,1
	display "AAAAAAAAAAAAAAAAAAAA" at 15,1
	display "AAAAAAAAAAAAAAAAAAAA" at 16,1
	display "AAAAAAAAAAAAAAAAAAAA" at 17,1
	display "AAAAAAAAAAAAAAAAAAAA" at 18,1
	display "AAAAAAAAAAAAAAAAAAAA" at 19,1
sleep 3
	CALL ui.extjs.executejavascript("trackWindowPositions()") returning a
	open window w1 at 4,4 with form "form1"
	CALL ui.extjs.executejavascript("trackWindowPositions()") returning a
sleep 3
	open window w2 at 10,10 with form "form2"
	CALL ui.extjs.executejavascript("trackWindowPositions()") returning a
sleep  3
	prompt "press any key" for a
end main
