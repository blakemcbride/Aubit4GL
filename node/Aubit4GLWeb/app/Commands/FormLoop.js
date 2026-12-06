Ext.define('Aubit4GLWeb.Commands.FormLoop', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('FORMLOOP command received:', {
			mode: d.mode
		});
		// TODO: Implement form loop functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("FORMLOOP", this);
});