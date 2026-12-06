# The reference program for the C# target. CustomerList.cs alongside it is
# what the generator should emit for this, hand-written so the target shape is
# pinned before the generator is retargeted onto it.
#
# It deliberately covers the things that were wrong in the 2012 output:
# a MONEY column (which used to emit "unknown_8"), a CHAR whose padding and
# comparison rules matter, a NULL that has to survive the round trip, a cursor
# loop, and a NOTFOUND that is a status rather than an error.

DATABASE stores7

MAIN
  DEFINE p_customer RECORD
    customer_num  INTEGER,
    fname         CHAR(15),
    balance       MONEY(8,2)
  END RECORD
  DEFINE total    MONEY(8,2)
  DEFINE n        INTEGER

  OPEN WINDOW w_list AT 2,3 WITH 10 ROWS, 40 COLUMNS

  LET total = 0
  LET n = 1

  DECLARE c_cust CURSOR FOR
    SELECT customer_num, fname, balance
      FROM customer
     ORDER BY customer_num

  FOREACH c_cust INTO p_customer.*
    IF p_customer.balance IS NOT NULL THEN
      LET total = total + p_customer.balance
    END IF
    DISPLAY p_customer.fname AT n, 1
    LET n = n + 1
  END FOREACH

  DISPLAY "Total: ", total AT n, 1

  SELECT fname INTO p_customer.fname
    FROM customer
   WHERE customer_num = 999
  IF STATUS = NOTFOUND THEN
    DISPLAY "no such customer" AT n + 1, 1
  END IF

  CLOSE WINDOW w_list
END MAIN
