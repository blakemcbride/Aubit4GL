Database stores7
DEFINE
        p_items ARRAY[10] OF RECORD
                item_num LIKE items.item_num,
                stock_num LIKE items.stock_num,
                manu_code LIKE items.manu_code,
                description LIKE stock.description,
                quantity LIKE items.quantity,
                unit_price LIKE stock.unit_price,
                total_price LIKE items.total_price
            END RECORD

MAIN

    OPEN FORM order_form FROM "orderform"
    DISPLAY FORM order_form
	ATTRIBUTE(MAGENTA)

                let p_items[1].item_num =11
                let p_items[1].stock_num =12
                let p_items[1].manu_code=13
                let p_items[1].description =14
                let p_items[1].quantity =15
                let p_items[1].unit_price =16
                let p_items[1].total_price =17


                let p_items[2].item_num =21
                let p_items[2].stock_num =22
                let p_items[2].manu_code=23
                let p_items[2].description =24
                let p_items[2].quantity =25
                let p_items[2].unit_price =26
                let p_items[2].total_price =27

call set_count(2)
    DISPLAY ARRAY p_items TO s_items.*
	before row
		message "Before Row"
		sleep 1
	after row 
		message "After Row"
		sleep 1
end display 

	message "arr_curr=",arr_curr()," scr_line=",scr_line()
sleep 3
END MAIN

