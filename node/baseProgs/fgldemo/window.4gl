main
	open window w at 1,1 with 4 rows, 80 columns

	menu "Windows"
		command "open w1" 
			open window w1 at 10,10 with 10 rows, 10 columns attribute(border)
			display "aaaa" at 1,1
		command "open w2"
			open window w2 at 10,10 with form "cust" attribute(border)
		command "close w1"
			close window w1
		command "close w2"
			close window w2
		command "clear w1"
			clear window w1
	end menu
end main
