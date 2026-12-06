Ext.define('Aubit4GLWeb.Commands.Sleep', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('SLEEP command received:', {
			pause: d.pause
		});
		// TODO: Implement sleep functionality
		setTimeout(() => {
			console.log('Sleep completed');
		}, d.pause * 1000);
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("SLEEP", this);
});