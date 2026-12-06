# Protocol probe: the reference side. Emits a fixed sequence of UI operations
# so the message stream can be compared byte for byte against the .NET runtime.
# Nothing here waits for input - the probe compares what a program SENDS.
MAIN
  DEFINE nm CHAR(10)
  DEFINE n  INTEGER
  LET nm = "Ada"
  LET n = 42

  OPEN WINDOW w1 AT 2,3 WITH 10 ROWS, 40 COLUMNS
  DISPLAY "Ludwig" AT 1,1
  DISPLAY "Carole" AT 2,1
  CURRENT WINDOW IS w1
  CLEAR WINDOW w1
  CLOSE WINDOW w1

  # The dialog messages are the most intricate ones, so the probe covers a
  # MENU too. Only what the program SENDS is compared, and the menu is sent
  # before any event is waited for.
  # DISPLAY ... TO is the single most common thing a generated program sends,
  # so the probe covers it: two fields, two 4GL types, and the blank padding a
  # CHAR keeps on its way to the form.
  DISPLAY nm, n TO fname, num

  MENU "MAIN"
    COMMAND "Customer" "Enter and maintain customer data"
      EXIT MENU
    COMMAND "Orders" "Enter and maintain orders"
      EXIT MENU
  END MENU
END MAIN
