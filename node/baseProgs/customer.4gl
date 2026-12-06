DATABASE stores7
GLOBALS
    DEFINE mv_curs_open       SMALLINT
    DEFINE mv_query_str       CHAR(500)
END GLOBALS

define mv_result char(512)
define url char(512)

MAIN
DEFINE rec_customer       RECORD LIKE customer.*
define lv_btn integer

    DEFER INTERRUPT
    DEFER QUIT

	CALL ui.extjs.setscreenname("Customer Maintenance")
	#CALL ui.extjs.executejavascript("window.open('http://news.bbc.co.uk','_blank') && 1") returning mv_result

	#CALL ui.extjs.executejavascript("1+2") returning mv_result
#display mv_result
    OPTIONS INPUT WRAP
    OPTIONS MESSAGE LINE LAST
    OPTIONS PROMPT LINE LAST-1
    OPTIONS COMMENT LINE LAST-2
    OPTIONS ACCEPT KEY escape
    OPTIONS INSERT KEY F1
    OPTIONS DELETE KEY F2
    OPTIONS NEXT KEY CONTROL - N
    OPTIONS PREVIOUS KEY CONTROL - P

    OPEN WINDOW w1 at 2,2 WITH FORM "customer" ATTRIBUTE(border, menu line 1, form line 3 ,config="{ \"resizable\":true}" )


    LET mv_curs_open=FALSE

    MENU "Customer Maintenance"

        BEFORE MENU
            HIDE OPTION ALL

            SHOW OPTION "Add","Query","Exit"

        COMMAND KEY ("A") "Add" "Add a new customer"
            CALL add_customer(rec_customer)

            SHOW OPTION "Query","Add","Exit"


        COMMAND KEY ("Q") "Query" "Query customers"

            CALL query_customers()
             RETURNING rec_customer.*

            IF mv_curs_open THEN
                SHOW OPTION "Next","Previous","Update","Delete", "Fake 1", "Fake 2", "Fake 3", "MsgBox"
            END IF

        COMMAND KEY ("U") "Update" "Update current customer"

            IF mv_curs_open THEN

                CALL update_customer(rec_customer)
                 RETURNING rec_customer.*

            ELSE
                MESSAGE "No query active. Query first."
            END IF

        COMMAND KEY ("D") "Delete" "Delete current customer"

            IF mv_curs_open THEN

                CALL delete_customer(rec_customer)
                 RETURNING rec_customer.*

            ELSE
                MESSAGE "No query active. Query first."
            END IF


        COMMAND KEY ("P") "Previous" "Previous customer"

            IF mv_curs_open THEN

                CALL prev_customer()
                 RETURNING rec_customer.*

            ELSE
                MESSAGE "No query active. Query first."
            END IF


        COMMAND KEY ("N") "Next" "Next customer"

            IF mv_curs_open THEN

                CALL next_customer()
                 RETURNING rec_customer.*

            ELSE
                MESSAGE "No query active. Query first."
            END IF

        COMMAND KEY ("E") "Exit" "Exit the program"
            EXIT MENU

{
	COMMAND "MsgBox"
		CALL ui.extjs.prompt("Enter Value","Please enter a number between 1 and 10","")  returning lv_btn
		CALL fgl_message_box("Title of the message", "You Entered "||lv_btn, 0) returning lv_btn
}


ON ACTION OpenWindow
              if LENGTH(rec_customer.zipcode) THEN
                let url="https://www.google.co.uk/maps?q=", rec_customer.zipcode
                CALL ui.extjs.executejavascript("window.open('"||url||"','_blank', 'height=600,width=1000') && 1") returning mv_result
                ELSE
                        error "Zip code is empty"
                END IF



         ON ACTION fgl_exit_menu
            EXIT MENU

    END MENU

    IF mv_curs_open THEN
        CLOSE cust_curs
    END IF


END MAIN



FUNCTION add_customer (rec_customer)
# Parameters
DEFINE rec_customer       RECORD LIKE customer.*

    CLEAR FORM

    INITIALIZE rec_customer.* TO NULL

    # Serial will auto-increment
    LET rec_customer.customer_num=0

    INPUT BY NAME rec_customer.fname,rec_customer.lname,rec_customer.company,
       rec_customer.address1,rec_customer.address2,rec_customer.city,rec_customer.state,
       rec_customer.zipcode,rec_customer.phone WITHOUT DEFAULTS

        AFTER INPUT

            IF int_flag THEN
                LET int_flag=FALSE

                MESSAGE "Add cancelled."

                RETURN
            END IF

    END INPUT

    WHENEVER ERROR CONTINUE

    INSERT INTO customer
         VALUES (rec_customer.customer_num,rec_customer.fname,rec_customer.lname,
           rec_customer.company,rec_customer.address1,rec_customer.address2,rec_customer.city,
           rec_customer.state,rec_customer.zipcode,rec_customer.phone)

    IF status<0 THEN
        ERROR "Insert failed: ",SQLERRMESSAGE
    ELSE

        # Get the serial value
        LET rec_customer.customer_num=sqlca.sqlerrd[2]

        MESSAGE "Customer added. Num: ",rec_customer.customer_num

        DISPLAY BY NAME rec_customer.customer_num
    END IF

    WHENEVER ERROR STOP

END FUNCTION



FUNCTION query_customers ()
DEFINE rec_customer       RECORD LIKE customer.*

    IF mv_curs_open THEN
        CLOSE cust_curs

        LET mv_curs_open=FALSE
    END IF

    CLEAR FORM

    CONSTRUCT BY NAME mv_query_str ON customer.fname,customer.lname,customer.company
       ,customer.address1,customer.address2,customer.city,customer.state,
       customer.zipcode,customer.phone
	ON Action OpenWindow
		if LENGTH(GET_FLDBUF(zipcode)) THEN
		let url="https://www.google.co.uk/maps?q=", GET_FLDBUF(zipcode)
		CALL ui.extjs.executejavascript("window.open('"||url||"','_blank', 'height=600,width=1000') && 1") returning mv_result
		ELSE
			error "Zip code is empty"
		END IF

	#ON KEY (f2) message "Hello World"
end construct

    IF int_flag THEN
        LET int_flag=FALSE

        MESSAGE "Query cancelled."

        INITIALIZE rec_customer.* TO NULL

        RETURN rec_customer.*
    END IF

    IF mv_query_str IS NULL OR mv_query_str=" 1=1" THEN
        LET mv_query_str="1=1"
    END IF

    LET mv_query_str="SELECT * FROM CUSTOMER WHERE ",mv_query_str

    PREPARE p_cust_curs FROM mv_query_str

    DECLARE cust_curs SCROLL CURSOR FOR p_cust_curs

    OPEN cust_curs

    LET mv_curs_open=TRUE

    FETCH FIRST cust_curs INTO rec_customer.*

    IF status=100 THEN
        MESSAGE "No customers found."

        CLOSE cust_curs

        LET mv_curs_open=FALSE

        INITIALIZE rec_customer.* TO NULL

        RETURN rec_customer.*
    END IF

    DISPLAY BY NAME rec_customer.customer_num,rec_customer.fname,rec_customer.lname,
       rec_customer.company,rec_customer.address1,rec_customer.address2,rec_customer.city,
       rec_customer.state,rec_customer.zipcode,rec_customer.phone

    MESSAGE "Query complete. Use Next/Previous to browse."

    RETURN rec_customer.*

END FUNCTION



FUNCTION update_customer (rec_customer)
# Parameters
DEFINE rec_customer       RECORD LIKE customer.*

# Normal Variables
DEFINE orig_rec           RECORD LIKE customer.*

    LET orig_rec.*=rec_customer.*

    INPUT BY NAME rec_customer.fname,rec_customer.lname,rec_customer.company,
       rec_customer.address1,rec_customer.address2,rec_customer.city,rec_customer.state,
       rec_customer.zipcode,rec_customer.phone WITHOUT DEFAULTS

        AFTER INPUT

            IF int_flag THEN
                LET int_flag=FALSE
                LET rec_customer.*=orig_rec.*

                DISPLAY BY NAME rec_customer.fname,rec_customer.lname,rec_customer.company,
                   rec_customer.address1,rec_customer.address2,rec_customer.city,rec_customer.state,
                   rec_customer.zipcode,rec_customer.phone

                MESSAGE "Update cancelled."

                RETURN rec_customer.*
            END IF

    END INPUT

    WHENEVER ERROR CONTINUE

    UPDATE customer
    SET fname             =rec_customer.fname,
        lname             =rec_customer.lname,
        company           =rec_customer.company,
        address1          =rec_customer.address1,
        address2          =rec_customer.address2,
        city              =rec_customer.city,
        state             =rec_customer.state,
        zipcode           =rec_customer.zipcode,
        phone             =rec_customer.phone
    WHERE customer_num=rec_customer.customer_num

    IF status<0 THEN
        ERROR "Update failed: ",SQLERRMESSAGE

        LET rec_customer.*=orig_rec.*
    ELSE
        MESSAGE "Customer updated."
    END IF

    WHENEVER ERROR STOP

    RETURN rec_customer.*

END FUNCTION



FUNCTION delete_customer (rec_customer)
# Parameters
DEFINE rec_customer       RECORD LIKE customer.*

# Normal Variables
DEFINE ans                CHAR(1)

    PROMPT "Confirm delete? (Y/N)" FOR CHAR ans

    IF ans!="Y" AND ans!="y" THEN
        MESSAGE "Delete cancelled."

        RETURN rec_customer.*
    END IF

    WHENEVER ERROR CONTINUE

    DELETE FROM customer
     WHERE customer_num=rec_customer.customer_num

    IF status<0 THEN
        ERROR "Delete failed: ",SQLERRMESSAGE
    ELSE
        MESSAGE "Customer deleted."

        # Move to next after delete
        CALL next_customer()
         RETURNING rec_customer.*

        IF status=100 THEN

            CALL prev_customer()
             RETURNING rec_customer.*

        END IF

        IF status=100 THEN
            CLEAR FORM

            MESSAGE "No more records."

            CLOSE cust_curs

            LET mv_curs_open=FALSE
        END IF

    END IF

    WHENEVER ERROR STOP

    RETURN rec_customer.*

END FUNCTION



FUNCTION next_customer ()
DEFINE rec_customer       RECORD LIKE customer.*

    FETCH cust_curs INTO rec_customer.*

    IF status=100 THEN
        MESSAGE "End of records."

        # Stay on last
        FETCH LAST cust_curs INTO rec_customer.*
    END IF

    DISPLAY BY NAME rec_customer.customer_num,rec_customer.fname,rec_customer.lname,
       rec_customer.company,rec_customer.address1,rec_customer.address2,rec_customer.city,
       rec_customer.state,rec_customer.zipcode,rec_customer.phone

    RETURN rec_customer.*

END FUNCTION



FUNCTION prev_customer ()
DEFINE rec_customer       RECORD LIKE customer.*

    FETCH PREVIOUS cust_curs INTO rec_customer.*

    IF status=100 THEN
        MESSAGE "Beginning of records."

        # Stay on first
        FETCH FIRST cust_curs INTO rec_customer.*
    END IF

    DISPLAY BY NAME rec_customer.customer_num,rec_customer.fname,rec_customer.lname,
       rec_customer.company,rec_customer.address1,rec_customer.address2,rec_customer.city,
       rec_customer.state,rec_customer.zipcode,rec_customer.phone

    RETURN rec_customer.*

END FUNCTION
