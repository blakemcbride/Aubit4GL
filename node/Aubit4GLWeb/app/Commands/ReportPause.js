Ext.define('Aubit4GLWeb.Commands.ReportPause', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	// Ignore - on web we don't need to pause report output
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("REPORTPAUSE", this);
});