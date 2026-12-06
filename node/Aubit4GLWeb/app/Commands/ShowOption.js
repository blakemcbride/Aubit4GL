Ext.define('Aubit4GLWeb.Commands.ShowOption', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		var context=d.context;
		var c=currentApplication.Contexts["C"+context];
		c.showOption(d.option);
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("SHOWOPTION", this);
});