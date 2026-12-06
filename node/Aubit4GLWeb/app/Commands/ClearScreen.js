Ext.define('Aubit4GLWeb.Commands.ClearScreen', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('CLEARSCREEN command received');
		// TODO: Implement clear screen functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLEARSCREEN", this);
});