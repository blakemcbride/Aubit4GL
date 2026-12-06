Ext.define('Aubit4GLWeb.Commands.FrontCall', {
extend: "Aubit4GLWeb.Commands.Base", 

statics: {
	frontCallMagicID: -123,	
	isContextAware:false, 
	lastResult:{},
	sendLastResult: function(currentApplication) {
		var val=Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication];

		// If it's a function - call it to get the value (async)
		if (Ext.isFunction(val)) {
			val(function(v) {
				Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication]=v;
				Aubit4GLWeb.Commands.FrontCall.sendLastResult(currentApplication);
			});
			return;
		} 

		if (!val) {
			console.error("No last result for frontcall");
			return;
		}

		var syncValues = {
			SVS: []
		}
	
            var a;
            for (a = 0; a < val.length; a++) {
              var valAsString=val[a];
			  if (!Ext.isString(valAsString)) {
			   valAsString=Ext.JSON.encode(val[a]);
			  }
              var itm = {               
                Value: valAsString
              }
			  
              syncValues.SVS.push(itm)
			}
            

		currentApplication.sendResponse( {
			ID: Aubit4GLWeb.Commands.FrontCall.frontCallMagicID,
			FN:'FRONTCALL',
			SVS: syncValues.SVS
		}, currentApplication);

		delete Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication]
	},
	execute: function( currentApplication, d) {
		var args=Aubit4GLWeb.Commands.Base.decodeVSIntoArray(d);
		var expects=asInt(d.expect);

		console.log("Aubit4GLWeb.Commands.FrontCall");
		console.dir(args);

		switch (d.name) {
			case "ui.extjs.executejavascript":
				Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication]= [eval(args[0])];
				break;

			case "ui.extjs.setapplicationname":
				document.title=args[0];
				Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication]=[];
				break;

			case "ui.extjs.setscreenname":
				if ( currentApplication.windows["screen"] &&  currentApplication.windows["screen"] &&  currentApplication.windows["screen"]) {
					currentApplication.windows["screen"].setTitle(args[0]);
					Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication]=[];
				}
				break;

					case "ui.extjs.setgetkeymessage":
					getKeyMessage=args[0];
					Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication]=[];
				
				break;

				case "ui.extjs.prompt":					
						Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication] =function(cb) {
							Ext.Msg.prompt(args[0], args[1], function(btn, text) {
								if (btn != 'ok') text=null;
								cb([text]);
							}, this, false, args[2]);
						};
						break;

				case "ui.extjs.messagebox":
					var buttons = []
						switch (asInt(args[2])) {
						case 0:
							buttons = Ext.MessageBox.OK;
							break
						case 1:
							buttons =Ext.MessageBox.OKCANCEL;
							break

						case 2:
							buttons={
							retry: 'Retry',
							cancel: 'Cancel',
							};
							break
						case 3:
							buttons = Ext.MessageBox.YESNOCANCEL;
							break
						case 4:
							buttons =Ext.MessageBox.YESNO;
							break
						default:
								buttons =Ext.MessageBox.OK;
							break
						}


						var icon;
						/*
						INFO    : Ext.baseCSSPrefix + 'msgbox-info'
						WARNING : Ext.baseCSSPrefix + 'msgbox-warning'
						QUESTION: Ext.baseCSSPrefix + 'msgbox-question'
						ERROR   : Ext.baseCSSPrefix + 'msgbox-error'
						*/
						switch (asInt(args[2])) {
							case 0: icon = Ext.Msg.INFO; break;
							case 1: icon = Ext.Msg.INFO; break;	
							case 2: icon = Ext.Msg.QUESTION; break;
							case 3: icon = Ext.Msg.QUESTION; break;
							case 4: icon = Ext.Msg.QUESTION; break;
							default: icon = Ext.Msg.INFO; break;
						}

						Aubit4GLWeb.Commands.FrontCall.lastResult[currentApplication] =function(cb) {

							Ext.Msg.show({
								title: args[0],
								msg: args[1],
								message: args[1],
								buttons: buttons,
								icon: icon,
								fn: function(btnCode) {
									var btn=-1;
									switch (btnCode) {
										case 'ok': btn = 1; break;
										case 'yes': btn = 1; break;
										case 'cancel': btn = 2; break;
										case 'retry': btn = 3; break;								
										case 'no': btn = 3; break;
									}

									cb([btn]);									
								}	
							});
						};
					break;
			default:
				console.error("Unhandled frontcall "+ d.name)
				break;
		}
	

	}
   }
},
 function() {
	Aubit4GLWeb.Commands.register("FRONTCALL", this);
});





