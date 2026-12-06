{ OPTIONS MESSAGE LINE / COMMENT LINE (WEBUI_TASKS.md): comment line off, message line moved }
main
define code char(10)
options message line 6, comment line 0
open window w1 at 2,2 with form "attrtest" attribute (border)
message "moved message"
input by name code
end main
