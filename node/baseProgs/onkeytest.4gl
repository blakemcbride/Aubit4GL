{ ON KEY and ON ACTION in a plain INPUT (WEBUI_TASKS.md #20) }
main
define fname char(10), note char(10)

open window w1 at 2,2 with form "onkeytest" attribute (border)
input by name fname, note
    on key (control-b)
        let note = "ctrl-b hit"
        display by name note
    on key (control-e)
        let note = "ctrl-e hit"
        display by name note
    on action refresh_note
        let note = "action hit"
        display by name note
end input
display "got:", fname clipped, "/", note clipped
end main
