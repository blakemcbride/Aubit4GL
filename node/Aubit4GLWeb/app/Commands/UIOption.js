Ext.define('Aubit4GLWeb.Commands.UIOption', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('UIOPTION command received:', {
			name: d.name,
			value: d.value
		});
		// TODO: Implement UI option functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("UIOPTION", this);
});