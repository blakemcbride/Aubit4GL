MAIN
        CLOSE WINDOW screen
        CALL ui.Interface.loadActionDefaults('default')
        CALL ui.Interface.LoadStyles('default')
        CALL ui.Interface.loadToolbar("default")
error "HOLA HOLA"
sleep 5
        OPEN WINDOW ventana with form "menu"
        MENU "Menu"
          COMMAND "SOCIOS"
            #call busca_cuantos()
            #current window is ventana
            CONTINUE MENU
          COMMAND "LECTURAS CONTADOR"
            CONTINUE MENU
          COMMAND "FACTURAS"
            CONTINUE MENU
          COMMAND "EPSAR"
            CONTINUE MENU
          COMMAND "Terminar"
            EXIT PROGRAM
                ON ACTION buscar
            CALL fbuscar()
        END MENU
END MAIN
FUNCTION fbuscar()
        ERROR "HOLA ESTOY EN BUSCAR"
        SLEEP 4
END FUNCTION
