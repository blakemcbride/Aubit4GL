main
	MENU "Some Menu"
		command "Hide" 
			hide option "a1"
		command "Show"
				show option "a1"
		command "a1"
			exit menu
	end menu
end main
