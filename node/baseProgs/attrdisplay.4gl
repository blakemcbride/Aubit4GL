{ DISPLAY TO / ERROR / MESSAGE with ATTRIBUTE colours (WEBUI_TASKS.md follow-up) }
main
define x char(1)

open window w1 at 2,2 with form "attrtest" attribute (border)
display "XYZ" to code attribute(red)
display "N" to yn attribute(cyan, reverse)
display "plain" to phone
display 1234.5 to amt
message "blue note" attribute(blue)
error "red problem" attribute(red)
prompt "go" for x
end main
