Ext.define('Aubit4GLWeb.Commands.DisplayArray', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
    displayArrayDblClickHandler: function ( grid, td, cellIndex, record, tr, rowIndex, e, eOpts ) {
	    this.action("ACCEPT","ACCEPT");
    },
     displayArrayClickHandler:function( grid, td, cellIndex, record, tr, rowIndex, e, eOpts ) {
var evt;
var lst=[];
if (this.lastRowIndex>=0) {
	if (this.events[0]["after_row_event"]) {
			evt=this.events[0]["after_row_event"];
			Ext.Array.each(evt, function(x) {
					var val={ID: x.ID};
                                        Ext.apply(val, {
                                            "ARRLINE":this.lastRowIndex,
                                            "SCRLINE":this.lastRowIndex
                                        });
					lst.push(val);
			});
	}
}

if (this.events[0]["before_row_event"]) {
		evt=this.events[0]["before_row_event"];
		Ext.Array.each(evt, function(x) {
				var val={ID: x.ID};
                                       Ext.apply(val, {
                                           "ARRLINE":rowIndex,
                                           "SCRLINE":rowIndex
                                       });
				lst.push(val);
		});
}

this.lastRowIndex=rowIndex;
this.sendResponse(lst);


},
	execute: function( currentApplication, d) {
  	
var displayArray;


var toolbar;


var tab=findTable(currentApplication, d.fieldlist[0].field[0]);
var a;
var rowData=[];
for (a=0;a<d.rows[0].row.length;a++) {
	// The last one is normally null so we dont need to worry about "," in the json object
	if (d.rows[0].row[a]==null) continue;
    var f=tab.store.createNewRow(d.rows[0].row[a]);
    rowData.push(f);
}

tab.store.loadData(rowData,false);

displayArray={
	first:true,
	active:false,
	events: d.events,
 	contextType:  Aubit4GLWeb.FGLContextType.contextDisplayArray,
	activeWindow: currentApplication.currentWindow,
        activeApplication: currentApplication,
	Table: tab,
	lastRowIndex:-1,
	sendResponse: function(val) {
		currentApplication.sendResponse(val, displayArray.activeApplication);
	},
	action: function(toolbarActionId, eventType) {
		switch (eventType) {

			case "INTERRUPT":
				var val={ID:"INTERRUPT"};
				displayArray.ContextDeactivate();
				currentApplication.sendResponse(val, displayArray.activeApplication);
				break;

			case "ACCEPT":
				var val={ ID:"ACCEPT" };
				var x=tab.getSelectionModel().getSelection();
				if (x && x.length) {
					var r=tab.store.indexOf(x[0]);
					Ext.apply(val, {
								"ARRLINE":r,
								"SCRLINE":r
						});
				}

				displayArray.ContextDeactivate();
				//console.dir(val);
				currentApplication.sendResponse(val, displayArray.activeApplication);
				break;

			default:
				var val={ID:toolbarActionId };
				Ext.apply(val, displayArray.getSyncValues());
				displayArray.ContextDeactivate();
				currentApplication.sendResponse(val, displayArray.activeApplication);
				break;
				
		}
	},
	ContextActivate: function() {
		console.log("Input : ContextActivate");
		displayArray.active=true;
		displayArray.activeWindow.ensureCurrent();
		displayArray.activeWindow.setMenu(toolbar);
		toolbar.enable();
		toolbar.setVisible(true);
		tab.setDisabled(false);
		tab.on('celldblclick', this.displayArrayDblClickHandler, displayArray);
		tab.on('cellclick', this.displayArrayClickHandler, displayArray);

		//enableTable(....
	},
	ContextDeactivate: function() {
		displayArray.active=false;
		tab.setDisabled(true);
		toolbar.setVisible(false);
		tab.un('celldblclick', this.displayArrayDblClickHandler, displayArray);
		tab.un('cellclick',    this.displayArrayClickHandler, displayArray);
		disableAllFields(currentApplication);
	},
	ContextFree: function() {
		if (displayArray.active) {
			displayArray.ContextDeactivate();
		}
		delete currentApplication.Contexts["C"+d.context];
		displayArray.activeWindow.removeMenu(toolbar);
	}
    };


    toolbar= generateToolbar(displayArray, d.events[0].events, function(toolbarActionId, eventType) {
	displayArray.action(toolbarActionId, eventType);
    }) ;

    //currentWindow.setMenu(pan);
    currentApplication.Contexts["C"+d.context]=displayArray;
   }
}
},
 function() {
	Aubit4GLWeb.Commands.register("DISPLAYARRAY", this);
});
