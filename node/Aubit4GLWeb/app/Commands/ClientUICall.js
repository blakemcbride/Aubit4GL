Ext.define('Aubit4GLWeb.Commands.ClientUICall', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
        // Called in response to aclfgl_client_ui_call
        // not sure this is used anywhere..
		console.log('CLIENTUICALL command received:', {
			param: d.param
		});
		
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLIENTUICALL", this);
});