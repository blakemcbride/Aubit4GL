Ext.define('Aubit4GLWeb.Commands.CloseForm', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		delete currentApplication.Forms[d.formname];
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLOSEFORM", this);
});