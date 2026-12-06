Ext.define("Aubit4GLWeb.Commands", {
	lst: {},
	singleton:true,
	register: function(nm, cmd) {
		Aubit4GLWeb.Commands.lst[nm]=cmd;
	}
});
