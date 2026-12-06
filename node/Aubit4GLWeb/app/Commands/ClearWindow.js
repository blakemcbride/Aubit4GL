Ext.define('Aubit4GLWeb.Commands.ClearWindow', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		var cwin=d.window;
		console.log("@Fixme - clear window " +cwin);
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLEARWINDOW", this);
});