main
define a integer
options form line 3
menu "Cassens"
	command "Vendor"
		open window w1 at 2,2 with form "vendor_screen"

	command "Close Vendor"
		close window w1

	command "Invoice"
		open window w2 at 2,2 with form "invoice_screen_orig" attributes (form line 1)

	command "Close Invoice"
		close window w2

	command "Invoice Form new"
		open window w2 at 2,2 with form "invoice_screen" attributes (form line 1)

	command "Invoice Form2"
		open form invoice2 from "invoice2"
		display form invoice2

end menu
end main
