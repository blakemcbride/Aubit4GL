Ext.define('Aubit4GLWeb.Commands.Menu', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	    createMenu(currentApplication, d);
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("MENU", this);
});

