Ext.define('Aubit4GLWeb.Commands.ShowWindow', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('SHOWWINDOW command received:', {
			window: d.window
		});
		// TODO: Implement show window functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("SHOWWINDOW", this);
});