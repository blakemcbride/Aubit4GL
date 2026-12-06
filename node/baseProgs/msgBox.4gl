
MAIN
define btn integer
		CALL fgl_message_box("Title of the message", "This is the text of the test message.", 0) RETURNING btn
display btn
END MAIN

function a (t,m,i)
define t,m char(256)
define i integer
end function

