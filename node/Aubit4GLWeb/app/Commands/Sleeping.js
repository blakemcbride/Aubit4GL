Ext.define('Aubit4GLWeb.Commands.Sleeping', {
    extend: "Aubit4GLWeb.Commands.Base",
    statics: {
        isContextAware: false,
        execute: function(currentApplication, d) {
            	try {
		currentApplication.windows["screen"].setLoading("Application is sleeping..");
		} catch (Err) {
			// they might have closed the screen window..
		}
        }
    }
},
function() {
    Aubit4GLWeb.Commands.register("SLEEPING", this);
});