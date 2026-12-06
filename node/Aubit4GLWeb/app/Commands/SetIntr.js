Ext.define('Aubit4GLWeb.Commands.SetIntr', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('SETINTR command received');
		// TODO: Implement set interrupt functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("SETINTR", this);
});