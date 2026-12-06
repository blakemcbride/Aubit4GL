Ext.define('Aubit4GLWeb.Commands.ClearForm', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
	var allFields= getAllFields(currentApplication) ;
	var a;
	for(a=0;a<allFields.length;a++) {
		allFields[a].clearField(allFields[a], d.todefaults);
	}
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("CLEARFORM", this);
});