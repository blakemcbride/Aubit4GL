{ Exercises the ui.extjs.* front calls for the web UI test. }
main
define mv_btn integer
define mv_str char(60)
define mv_eval char(20)

    call ui.extjs.setapplicationname("Front Call Test App")
    call ui.extjs.setscreenname("FCall Screen")

    call ui.extjs.executejavascript("2+3") returning mv_eval
    display "eval 2+3 =", mv_eval clipped at 2,1

    call ui.extjs.messagebox("Confirm", "Save changes?", 4) returning mv_btn
    display "messagebox returned ", mv_btn at 4,1

    call ui.extjs.prompt("Your name", "Please enter your name", "world") returning mv_str
    display "prompt returned: ", mv_str clipped at 6,1

    sleep 2
end main
