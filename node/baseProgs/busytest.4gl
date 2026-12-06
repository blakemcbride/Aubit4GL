{ Minimal blocking-program test for the web UI busy indicator (WEBUI_TASKS.md #11) }
main
    menu "Busy"
        command "Slow" "Block for two seconds, then report"
            sleep 2
            message "slow done"
        command "Quick" "Answer straight away"
            message "quick done"
        command "Exit" "Leave"
            exit menu
    end menu
end main
