Ext.define('Aubit4GLWeb.Commands.Free', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		var context=d.context;
		var c=currentApplication.Contexts["C"+context];
		if (!c) {
			console.log("FREE No context "+d.context);
			//alert("FREE No context"+d.context);
			return;
		}

		if (c.ContextFree) {
			c.ContextFree(d);
		}
		currentApplication.Contexts["C"+context]=null;
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("FREE", this);
});





