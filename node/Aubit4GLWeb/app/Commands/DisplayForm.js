Ext.define('Aubit4GLWeb.Commands.DisplayForm', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  	var frm=currentApplication.Forms[d.formname].form;

		if (frm) { 
			if (currentApplication.currentWindow) {
				currentApplication.currentWindow.setActiveForm(frm);
			} else {
				console.log("Uuurrgghh - no current application window");
	
				var win=Ext.create("Ext.window.Window", {
        				//width:200,
        				//height:200,
        				layout:'fit',
					items: [
						frm
        				]
				});
				win.show();
			}
		}  else {
			currentApplication.sendError({ errMsg:'Invalid form', formName:d.formname});
		}
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("DISPLAYFORM", this);
});