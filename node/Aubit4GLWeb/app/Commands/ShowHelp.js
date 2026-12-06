Ext.define('Aubit4GLWeb.Commands.ShowHelp', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
    helpFilePrefix: "help",
	execute: function( currentApplication, d) {
  	var helpWindow = new Ext.Window({
  			autoLoad: {
    			    url: "/"+Aubit4GLWeb.Commands.ShowHelp.helpFilePrefix+"/"+d.helpid+".html",
    			//discardUrl: true,
    			nocache: false,
    			text: "Loading...",
    			//timeout: 60,
    			//scripts: false 
  			},
  			height: 300,
			x:10,
			y:10,
  			width: 600,
			title: 'Application Help',
			buttons: [
				{text:'OK', handler: function () {
					helpWindow.close();
				}}
			]
			});
			helpWindow.show();
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("SHOWHELP", this);
});