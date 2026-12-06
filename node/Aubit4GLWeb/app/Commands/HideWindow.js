Ext.define('Aubit4GLWeb.Commands.HideWindow', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('HIDEWINDOW command received:', {
			window: d.window
		});
		// TODO: Implement window hide functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("HIDEWINDOW", this);
});