Ext.define('Aubit4GLWeb.Commands.CloseWindow', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  			var clsWindow=d.window;
		    var cls_win=currentApplication.windows[clsWindow];
		    cls_win.closeWindow();
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLOSEWINDOW", this);
});