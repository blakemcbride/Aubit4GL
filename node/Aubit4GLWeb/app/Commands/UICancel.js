Ext.define('Aubit4GLWeb.Commands.UICancel', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('UICANCEL command received:', {
			param: d.param
		});
		// TODO: Implement UI cancel functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("UICANCEL", this);
});