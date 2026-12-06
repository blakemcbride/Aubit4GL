
define mv_result char(512)

MAIN
	CALL ui.extjs.executejavascript("1+2") returning mv_result
	display mv_result clipped
end main
