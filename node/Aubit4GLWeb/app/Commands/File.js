Ext.define('Aubit4GLWeb.Commands.File', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		console.log('FILE command received:', {
			name: d.name,
			clientname: d.clientname,
			data: d.data ? `${d.data.length} bytes` : 'no data'
		});
		// TODO: Implement file transfer functionality
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("FILE", this);
});