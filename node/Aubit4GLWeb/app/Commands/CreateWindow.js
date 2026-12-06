Ext.define('Aubit4GLWeb.Commands.CreateWindow', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	createWindow(currentApplication, d);
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("CREATEWINDOW", this);
});