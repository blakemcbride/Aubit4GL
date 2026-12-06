DATABASE stores7
GLOBALS
    DEFINE mv_curs_open       SMALLINT
    DEFINE mv_query_str       CHAR(500)
END GLOBALS



MAIN
DEFINE rec_customer       RECORD LIKE customer.*

    DEFER INTERRUPT
    DEFER QUIT

	CALL ui.extjs.setscreenname("Customer Maintenance")
    OPTIONS INPUT WRAP
    OPTIONS MESSAGE LINE LAST
    OPTIONS PROMPT LINE LAST-1
    OPTIONS COMMENT LINE LAST-2
    OPTIONS ACCEPT KEY escape
    OPTIONS INSERT KEY F1
    OPTIONS DELETE KEY F2
    OPTIONS NEXT KEY CONTROL - N
    OPTIONS PREVIOUS KEY CONTROL - P

    OPEN WINDOW w1 at 2,2 WITH FORM "customer" ATTRIBUTE(border, menu line 1, form line 3)
input by name rec_customer.fname
END MAIN
