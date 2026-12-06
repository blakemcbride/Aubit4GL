Ext.define('Aubit4GLWeb.Commands.NextOption', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		var context=d.context;
		var c=currentApplication.Contexts["C"+context];
		c.nextOption(d.option);
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("NEXTOPTION", this);
});