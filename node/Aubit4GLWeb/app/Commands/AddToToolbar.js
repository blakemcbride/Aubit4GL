Ext.define('Aubit4GLWeb.Commands.AddToToolbar', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('ADDTOTOOLBAR command received:', {
			tag: d.tag,
			button: d.button,
			image: d.image,
			tooltip: d.tooltip,
			keyval: d.keyval,
			alwaysshow: d.alwaysshow
		});
		// TODO: Implement toolbar functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("ADDTOTOOLBAR", this);
});