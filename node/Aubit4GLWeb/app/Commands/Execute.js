Ext.define('Aubit4GLWeb.Commands.Execute', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('EXECUTE command received:', {
			data: d.data
		});
		// TODO: Implement system execute functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("EXECUTE", this);
});