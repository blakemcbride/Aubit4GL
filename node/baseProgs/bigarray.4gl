{ 2000-row DISPLAY ARRAY: the web UI must window the rows (WEBUI_TASKS.md #23) }
main
define p_items array[2000] of record
    code char(6),
    descr char(16),
    qty integer
end record
define i integer

open window w1 at 2,2 with form "iarrtest" attribute (border)
for i = 1 to 2000
    let p_items[i].code = "R", i using "<<<<&"
    let p_items[i].descr = "Row number ", i using "<<<<&"
    let p_items[i].qty = i
end for
call set_count(2000)
display array p_items to s_items.*
display "done"
end main
