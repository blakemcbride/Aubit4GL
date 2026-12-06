Ext.define('Aubit4GLWeb.Commands.SetHelpFile', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  			Aubit4GLWeb.Commands.ShowHelp.helpFilePrefix=d.filename.replace(/\.[^/.]+$/, ""); // remove extension if any
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("SETHELPFILE", this);
});