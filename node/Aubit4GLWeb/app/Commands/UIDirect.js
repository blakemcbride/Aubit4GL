Ext.define('Aubit4GLWeb.Commands.UIDirect', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('UIDIRECT command received:', {
			data: d.data
		});
		// TODO: Implement UI direct functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("UIDIRECT", this);
});