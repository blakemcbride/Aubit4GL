{ Minimal DB-free INPUT ARRAY test for the JSON UI pipeline (JSON_PIPELINE_PLAN.md) }
main
define p_items array[10] of record
    code char(6),
    descr char(16),
    qty integer
end record
define i integer

open window w1 at 2,2 with form "iarrtest" attribute (border)

let p_items[1].code = "A1"
let p_items[1].descr = "First item"
let p_items[1].qty = 1
let p_items[2].code = "B2"
let p_items[2].descr = "Second item"
let p_items[2].qty = 2
call set_count(2)

input array p_items without defaults from s_items.*
    before row
        message "on row ", arr_curr() using "<<&"
    after row
        message "left row ", arr_curr() using "<<&"
end input

if int_flag then
    let int_flag = false
    display "interrupted"
else
    for i = 1 to arr_count()
        display "row:", i using "<<&", ":", p_items[i].code clipped, "/",
                p_items[i].descr clipped, "/", p_items[i].qty using "<<<<&"
    end for
    display "count:", arr_count() using "<<&"
end if
end main
