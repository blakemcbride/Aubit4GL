Ext.define( "Aubit4GLWeb.Commands.ProgramStartup", {
    extend: "Aubit4GLWeb.Commands.Base",
    statics: {
      isContextAware: false,
      execute: function (currentApplication, d) {
		console.log("PROGRAMSTARTUP for PID: " + currentApplication.pid + ", Program: " + d.programname);
		
		currentApplication.programStartup(d);
    if (!currentApplication.programname) {
      currentApplication.programname=d.programname;
    }
    
		var screen=createWindow(currentApplication, null);
		currentApplication.mainScreen=screen;

    console.log("create screen position : " + screen.x + "," + screen.y);

		if (!screen) {
		  console.error("Failed to create screen window for PID: " + currentApplication.pid);
		  return;
		}
		
		console.log("Created screen window for PID: " + currentApplication.pid + ", showing...");
		
		if (false) { // Doing full screen ...
                	document.title=getProgramName(d.programname);
			screen.show();
		} else {
			screen.setTitle(getProgramName(d.programname));
			screen.show();
		}
		console.log("Shown 'screen' for PID: " + currentApplication.pid);
      }
    }
  },
  function () {
    Aubit4GLWeb.Commands.register("PROGRAMSTARTUP", this);
  }
);




