Ext.define('Aubit4GLWeb.Commands.Error', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
  		if (!currentApplication.currentWindow) {
                	Ext.Msg.show({
                        title:'Error',
                        closable:true,
                        modal:true,
                        msg: d.data,
                        buttons:Ext.window.MessageBox.OK
                });
                } else {
                        currentApplication.currentWindow.setError(d.data);
                }
                return;

	}
   }
},
 function() {
	Aubit4GLWeb.Commands.register("ERROR", this);
});





