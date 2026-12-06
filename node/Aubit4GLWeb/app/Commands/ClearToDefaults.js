Ext.define('Aubit4GLWeb.Commands.ClearToDefaults', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('CLEARTODEFAULTS command received:', {
			fields: d.fields
		});
		// TODO: Implement clear to defaults functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLEARTODEFAULTS", this);
});