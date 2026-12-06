Ext.define('Aubit4GLWeb.Commands.OpenWindowWithForm', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	var owwf=Ext.JSON.decode(d.data);
			var dt="";
			if (Ext.isArray(owwf.Data)) {
				dt=owwf.Data.join("");
			} else {
				dt=owwf.Data;
			}
		try { 
			var frmCfg=createForm(dt,"fixme",currentApplication);
			createWindow(currentApplication, d,frmCfg);
		} catch (Err) {
			console.error(Err);
		}
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("OPENWINDOWWITHFORM", this);
});