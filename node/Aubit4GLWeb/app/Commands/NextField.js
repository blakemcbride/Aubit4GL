Ext.define('Aubit4GLWeb.Commands.NextField', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	var context=d.context;
		var c=currentApplication.Contexts["C"+context];
		if (d.field=="CURRENT") {
			var nm= c.getLastFocusFieldName();
			if (nm) {c.nextfield(nm);}
		} else {
			c.nextfield(d.field);
		}
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("NEXTFIELD", this);
});