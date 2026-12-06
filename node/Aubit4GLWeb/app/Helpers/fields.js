
if(!String.prototype.trim){  
  String.prototype.trim = function(){  
    return this.replace(/^\s+|\s+$/g,'');  
  };  
}

/*
 {"type":"DISPLAYTO", "ATTRIBUTE":1280,
         "Fields":[
            { "Name":"customer_num"} ,
            { "Name":"fname"} ,
            { "Name":"lname"} ,
            { "Name":"company"} ,
            { "Name":"address1"} ,
            { "Name":"address2"} ,
            { "Name":"city"} ,
            { "Name":"state"} ,
            { "Name":"zipcode"} ,
            { "Name":"phone"} ],
         "Values":[
         {"TYPE":2,"Text":"114"} ,
         {"TYPE":0,"Text":"Frank          "} ,
         {"TYPE":0,"Text":"Albertson      "} ,
         {"TYPE":0,"Text":"Sporting Place      "} ,
         {"TYPE":0,"Text":"947 Waverly Place   "} ,
         {"TYPE":0,"Text":""} ,
         {"TYPE":0,"Text":"Redwood City   "} ,
         {"TYPE":0,"Text":"CA"} ,
         {"TYPE":0,"Text":"94062"} ,
         {"TYPE":0,"Text":"415-886-6677      "} 
]},
*/


function findFields(currentApplication, fields) {
var Flds=[];
var a;
if (fields==null) {
	console.log("null fields ? ???");
	return;
}
for(a=0;a<fields[0].field.length;a++) {
	var flds=findField(currentApplication, fields[0].field[a]);
	if (flds==null) continue;
	var b;
	for (b=0;b<flds.length;b++) {
		Flds.push(flds[b]);
	}
}

return Flds;
}


function fieldIsNoEntry(fld, context) {

if ( context && context.contextType== Aubit4GLWeb.FGLContextType.contextConstruct) {
	// Never explicitly blocked from a construct
	return false;
}

if (fld.A4GL_noentry  || fld.A4GL_noupdate ) {
	return true;
} else {
	return false;
}


}

function enableActiveFieldsForMenu(currentApplication,  context) {
	  
	// Enable buttons that are in the context
	if (context && context.menucommands && context.menucommands[0] && context.menucommands[0].menuaction) {
	// Buttons....
		if (currentApplication&&currentApplication.currentWindow && currentApplication.currentWindow.activeForm) {
			currentApplication.currentWindow.activeForm.query("[A4GL_action]").forEach(function(b) {

				var action=Ext.Array.findBy(context.menucommands[0].menuaction, function(e) { 
					return e.action && e.action==b.A4GL_action;
				});

				if (action) {
					b.enable();
					b.onaction=function(t, tAction) {
						context.action(action.id,'ONACTION');
					};
				} else {
					b.disable();
				}
			});
		}
	}
	
}

function enableActiveFields(currentApplication, fldList, context) {
	var allFields=currentApplication.currentWindow.activeForm.query("[A4GL_fullname]");
	var a;
	if (fldList) {
		for (a=0;a<allFields.length;a++) {
			if (fldList.indexOf(allFields[a])==-1) {
				allFields[a].currentContext=null;
				allFields[a].disableField();
				allFields[a].el.dom.setAttribute('tabIndex', -1);
				if (allFields[a].validate) {allFields[a].validate();}
				else {

				}
			} else {
				allFields[a].currentContext=context;
				allFields[a].enableField();
				allFields[a].el.dom.setAttribute('tabIndex', a);
				allFields[a].fieldIsLast=false;
				if (allFields[a].validate) {allFields[a].validate();}
				else {

				}
			}
		}
	

		for (a=allFields.length-1;a>=0;a--) {
				// Skip any disabled fields...
				if (fieldIsNoEntry(allFields[a]) || allFields[a].isDisabled()) {
					continue;
				}
				allFields[a].fieldIsLast=true;
				break;
		}
	}

	// Enable buttons that are in the context
	if (context.events && context.events.length && context.events[0].events && context.events[0].events.length) {
	// Buttons....
		currentApplication.currentWindow.activeForm.query("[A4GL_action]").forEach(function(b) {

			var action=Ext.Array.findBy(context.events[0].events, function(e) { 
				return e.action && e.action==b.A4GL_action
			});

			if (action) {
				b.enable();
				b.onaction=function(t, tAction) {
					context.action(action.id,'ONACTION');
				};
			} else {
				b.disable();
			}
		});
	}
	
}

function disableAllFields(currentApplication) {
	var allFields= getAllFields(currentApplication) ;
	var a;
	for (a=0;a<allFields.length;a++) {
		allFields[a].disableField();
		allFields[a].el.dom.setAttribute('tabIndex', -1);
		if (allFields[a].validate) {
			allFields[a].validate();
			}	
		}
	var tabs=currentApplication.currentWindow.activeForm.query("[ScreenRecordName]");
        if (tabs && tabs.length) {
		for (a=0;a<tabs.length;a++) {
			tabs[a].setDisabled(true);
		}
        }
	
}

/*
function clearForm(currentApplication, def) {
	var allFields= getAllFields(currentApplication) ;
	var a;
	for(a=0;a<allFields.length;a++) {
		allFields[a].clearField(allFields[a], def);
	}
}
*/




function getAllFields(currentApplication) {
	if (!currentApplication.currentWindow) {
		console.error("No current window ?");
		return [];
	} 
	if (!currentApplication.currentWindow.activeForm) {
		console.error("No active form on current window ?");
		return [];
	} 
	var fld_1=currentApplication.currentWindow.activeForm.query("[A4GL_fullname]");
	return fld_1;
}

function findField(currentApplication, fld) {
var flds=[];
	var matchAllWithPrefix;
	if (currentApplication.currentWindow==null) return null;
	if (currentApplication.currentWindow.activeForm==null) return null;
	var i=fld.name.indexOf(".*")
	var screenRecord;

	if (i!=-1) {
		matchAllWithPrefix=fld.name.substr(0,i);
		//console.log("MATCH : " + matchAllWithPrefix);
	}

	var fld_1=getAllFields(currentApplication); 
	var a;
	for ( a=0;a<fld_1.length;a++) {
		var found=null;
		if (fld_1[a].A4GL_fullname==fld.name || fld_1[a].A4GL_colname==fld.name) {
			found=true;
			//console.log(fld_1[a]);
			flds.push(fld_1[a]);
		}

		// Does it match a table.* ? 
		if (!found && matchAllWithPrefix && fld_1[a].A4GL_tabname==matchAllWithPrefix) {
			found=true;
			//console.log(fld_1[a]);
			flds.push(fld_1[a]);
		}


		// @fixme - Need to search in the screen records too
	}


	if (!found) { 
		i=fld.name.indexOf(".")
		if (i!=-1) {
			matchSomeWithPrefix=fld.name.substr(0,i);
			var b=matchSomeWithPrefix.indexOf("[");
			var idx=0;
			if (b!=-1) {
				idx=parseInt( matchSomeWithPrefix.substr(b+1).replace("]",""),10)-1;
				matchSomeWithPrefix=matchSomeWithPrefix.substr(0,b-1);
			}
			fieldName=fld.name.substr(i+1);
			var srec=findTable(currentApplication, {name: matchSomeWithPrefix});
			if (srec) { 
				var cnt=0;
				for (cnt=0;cnt<srec.columns.length;cnt++) { 
					if (srec.columns[cnt].colName==fieldName) { 
						found=true;
						flds.push({
							setFormFieldValue:function(fld,data,ftype) { 
								//console.log("Here:"+data+" "+ftype);
								//console.dir(fld);
								var record=fld.screenRecord.getStore().getAt(fld.rowNo);
								record.set(fld.fieldName,data);
							},
							type:'sreenRecordField', 
							rowNo:idx,
							screenRecord: srec,
							fieldName: fieldName,
							colNo: cnt,
							col: srec.columns[cnt]
						});
						break;
					}
				}
			}
			if (!found) { 
				console.error("Here");
				console.dir(srec);
			}
		}
	}
	//#console.log("SRCH:" + fld);
	return flds;
}

/*
function displayTo(currentApplication, fields, values,attr) {
	var Flds=findFields(currentApplication, fields);

	if (values[0].text.length!=Flds.length) {
		alert("Internal error - field/values mismatch");
		console.log("Internal error - field/values mismatch");
		return;
	}
	var a;

	for (a=0;a<Flds.length;a++) {
		Flds[a].setFormFieldValue(Flds[a], values[0].text[a].data, values[0].text[a]._type);
		//console.log("Setting "+Flds[a].A4GL_fullname+" to "+values[0].text[a].data);
	}
}
*/
