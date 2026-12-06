Ext.define('Aubit4GLWeb.Commands.WinQuestion', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('WINQUESTION command received:', {
			title: d.title,
			text: d.text,
			default: d.default,
			pos: d.pos,
			icon: d.icon,
			danger: d.danger,
			button: d.button
		});
		// TODO: Implement window question dialog functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("WINQUESTION", this);
});