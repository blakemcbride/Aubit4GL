Ext.define('Aubit4GLWeb.Commands.FglDialogSetIcon', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('FGL_DIALOG_SETICON command received:', {
			icon: d.icon,
			text: d.text,
			command_or_key: d.command_or_key
		});
		// TODO: Implement dialog icon setting functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("FGL_DIALOG_SETICON", this);
});