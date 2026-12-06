Ext.define('Aubit4GLWeb.Commands.FieldDelimiters', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	 // Does nothing on web
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("FIELDDELIMITERS", this);
});