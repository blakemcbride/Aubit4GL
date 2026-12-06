Ext.define('Aubit4GLWeb.Commands.HideOption', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		var context=d.context;
		var c=currentApplication.Contexts["C"+context];
		c.hideOption(d.option);
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("HIDEOPTION", this);
})