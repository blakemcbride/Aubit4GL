Ext.define('Aubit4GLWeb.Commands.CurrentWindow', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	var cwin=d.window;
		var cw_win=currentApplication.windows[cwin];

		if (cw_win) {
			cw_win.ensureCurrent();
		}
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("CURRENTWINDOW", this);
});