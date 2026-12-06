Ext.define('Aubit4GLWeb.Commands.SetKeyLabel', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('SETKEYLABEL command received:', {
			dialog: d.dialog,
			label: d.label,
			text: d.text
		});
		// TODO: Implement key label functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("SETKEYLABEL", this);
});