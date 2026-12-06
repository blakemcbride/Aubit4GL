main
 define lv_rec record 
	customer_num integer,
 fname char(20),
lname char(20),
company char(20),
address1 char(20),
address2 char(20),
city char(20),
state char(20),
zipcode char(20),
phone char(20)
end record
open window w1 at 2,2 with form "customer"
input  by name lv_rec.*
on key(f1)
	next field customer_num
on key (f2) next field phone
on key (f3) next field city
end input

end main

