Ext.define('Aubit4GLWeb.Commands.SyncFields', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('SYNCFIELDS command received');
		// TODO: Implement sync fields functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("SYNCFIELDS", this);
});