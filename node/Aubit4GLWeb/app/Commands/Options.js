Ext.define('Aubit4GLWeb.Commands.Options', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  			currentApplication.options[Aubit4GLWeb.Helpers.Application.optionsDecode(d._type)]=d.value;
            
			if (Aubit4GLWeb.Helpers.Application.optionsDecode(d._type)=="MenuLine") {
				var scr=currentApplication.windows["screen"];
				if (scr) {  scr.setMenuLine(d.value); }
			}
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("OPTIONS", this);
});





