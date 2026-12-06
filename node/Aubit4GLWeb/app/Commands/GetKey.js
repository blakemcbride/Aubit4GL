Ext.define('Aubit4GLWeb.Commands.GetKey', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
		if (!currentApplication.currentWindow) {
			// Fallback to modal window with key capture capability
			var fallbackWin = Ext.create('Ext.window.Window', {
				modal: true,
				title: 'Get Key',
				cls: 'GetKey',
				minWidth: 300,
				closable: false,
				layout: 'fit',
				html: getKeyMessage,
				bbar: {
					items: [
						'->',
						{
							text: 'OK',
							handler: function() {
								var val = {ID: "ACCEPT", LASTKEY: "2016"};
								currentApplication.sendResponse(val, currentApplication);
								fallbackWin.close();
							}
						},
						{
							text: 'Cancel',
							handler: function() {
								var val = {ID: "ACCEPT", LASTKEY: "2011"};
								currentApplication.sendResponse(val, currentApplication);
								fallbackWin.close();
							}
						}
					]
				},
				listeners: {
					afterrender: function() {
						// Make window focusable and focus it
						this.el.set({tabIndex: -1});
						this.focus();
						
						// Add key listener to capture all keys - try KeyNav first, fallback to DOM events
						var self = this;
						try {
							this.keyNav = new Ext.util.KeyNav({
								target: this.el,
								defaultEventAction: 'preventDefault',
								scope: this,
								// Handle arrow keys specifically
								up: function(e) { this.handleKey(e, "UP"); },
								down: function(e) { this.handleKey(e, "DOWN"); },
								left: function(e) { this.handleKey(e, "LEFT"); },
								right: function(e) { this.handleKey(e, "RIGHT"); },
								// Handle all other keys
								defaultHandler: function(e) { this.handleKey(e); }
							});
						} catch (keyNavError) {
							console.log('Fallback KeyNav failed, using DOM events:', keyNavError);
							// Direct DOM event listener as fallback
							this.domKeyListener = function(e) {
								self.handleKey(e);
							};
							this.el.dom.addEventListener('keydown', this.domKeyListener, true);
						}
					},
					beforeclose: function() {
						// Clean up key navigation
						if (this.keyNav) {
							this.keyNav.destroy();
						}
						if (this.domKeyListener && this.el && this.el.dom) {
							this.el.dom.removeEventListener('keydown', this.domKeyListener, true);
						}
					}
				},
				handleKey: function(e, keyName) {
					var key = keyName || "";
					
					// If no specific key name provided, check for control combinations
					if (!key && e.ctrlKey) {
						key = "CONTROL-" + String.fromCharCode(e.keyCode);
					}
					
					var x = e.keyCode;
					if (key && Aubit4GLWeb.FGLUtils && Aubit4GLWeb.FGLUtils.getKeyCodeFromKeyName) {
						x = Aubit4GLWeb.FGLUtils.getKeyCodeFromKeyName(key);
					}
					
					var val = {ID: "ACCEPT", LASTKEY: x};
					currentApplication.sendResponse(val, currentApplication);
					this.close();
				}
			});
			
			fallbackWin.show();
		} else {
			currentApplication.currentWindow.setGetKey(d, currentApplication);
		}
		return;
	}
   }
},
 function() {
	Aubit4GLWeb.Commands.register("GETKEY", this);
});