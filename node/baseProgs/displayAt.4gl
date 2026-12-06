main
open window w1 at 3,3 with 10 rows, 40 columns  attribute(border)
	display "Hello World" at 4,1
	
	display "Wibble" at 6,2
	call aclfgl_flush_ui()
	sleep 5
	display "dlorW" at 4,7


	menu "OK"
		command "Exit"
			exit menu
	end menu
end main
