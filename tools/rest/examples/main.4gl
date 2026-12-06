main
    if num_args() > 0 then
        call run_rest_server(arg_val(1))
    else
        call run_rest_server("rest_api.json")
    end if
end main
