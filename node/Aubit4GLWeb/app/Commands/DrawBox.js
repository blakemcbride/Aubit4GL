Ext.define('Aubit4GLWeb.Commands.DrawBox', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	console.log("DRAWBOX is not implemented because it doesnt make sense in a web application");
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("DRAWBOX", this);
});