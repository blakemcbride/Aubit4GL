main
define a integer
	display " " at 1,1
	call ui.extjs.setgetkeymessage("GETKEY sommat");

	while true
		let a=fgl_getkey()
		message "Get Key:", a
	end while
end main
