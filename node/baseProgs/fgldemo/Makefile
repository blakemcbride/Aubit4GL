all: helpdemo.msg fgldemo.4ae forms

fgldemo.4ae: d4_cust.4gl d4_demo.4gl d4_globals.4gl d4_main.4gl d4_orders.4gl d4_report.4gl d4_stock.4gl 
	4glpc -o $@ $^ 

helpdemo.msg: helpdemo.src
	amkmessage helpdemo.src helpdemo.msg

%.afr.dat: %.per
	fcompile $<



forms: custform.afr.dat orderform.afr.dat state_list.afr.dat stock_sel.afr.dat

