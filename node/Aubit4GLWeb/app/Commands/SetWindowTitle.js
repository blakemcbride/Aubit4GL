Ext.define('Aubit4GLWeb.Commands.SetWindowTitle', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('SETWINDOWTITLE command received:', {
			text: d.text
		});
		// TODO: Implement window title functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("SETWINDOWTITLE", this);
});