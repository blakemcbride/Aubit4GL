Ext.define('Aubit4GLWeb.Commands.Display', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function(currentApplication, d) {
	   if (currentApplication.stdOut) {
                    currentApplication.stdOut.append(d.data);
           }
           return;
	}
   }
},
 function() {
	Aubit4GLWeb.Commands.register("DISPLAY", this);
});





