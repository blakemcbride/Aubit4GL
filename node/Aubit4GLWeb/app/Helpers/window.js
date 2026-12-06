function asInt(x) {
  if (Ext.isString(x)) return parseInt(x);
  return x;
}

function createWindow(currentApplication, d, frmCfg) {
  var fullScreen = false;

  var savedCurrentApplication = currentApplication;

  if (frmCfg) {
    d.name = d.window;
  }

  if (d == null) {
    d = {
      name: "screen",
      h: screenHeight,
      w: screenWidth
    };
  }

  console.log("createWindow called for PID: " + currentApplication.pid + ", window: " + d.name + ", existing windows: " + Object.keys(currentApplication.windows || {}).join(','));

  var tbMsg = Ext.widget("tbtext", { cls: "msg", text: "" });
  var messageLine = Ext.widget("toolbar", {
    cls: "MessageLine",
    dock: "bottom",
    items: [tbMsg],
    flex: 1
  });

  var tbErr = Ext.widget("tbtext", { cls: "error", text: "!" });
  var errorLine = Ext.widget("toolbar", {
    cls: "errorLine",
    dock: "bottom",
    items: [tbErr],
    hidden: true,
    flex: 1
  });

  var tbGetKey = Ext.widget("tbtext", { cls: "getkey", text: "Press any key..." });
  var getKeyLine = Ext.widget("toolbar", {
    cls: "getKeyLine",
    dock: "bottom",
    items: [
      tbGetKey,
      '->',
      {
        text: "OK",
        itemId: 'getKeyOK',
        handler: function() {
          // This will be set dynamically when GetKey is activated
        }
      },
      {
        text: "Cancel",
        itemId: 'getKeyCancel', 
        handler: function() {
          // This will be set dynamically when GetKey is activated
        }
      }
    ],
    hidden: true,
    flex: 1
  });

  var formAreaCfg;
  var frm;
  if (frmCfg) {
    //console.log("Do we need absolute here too?");
    //console.dir(frmCfg);
    frm = Ext.widget(frmCfg);

    var formY = asInt(d.form_line);

    if (formY == 255) {
      // Use the default.
      formY = currentApplication.options.FormLine;
    }

    if (formY > 0) {
      formY--;
      formY *= yMultiplier;
    } else {
      console.error("Cant handle form line <1 atm");
    }

    formAreaCfg = {
      xtype: "container",

      y: formY,
      cls: "formArea",
      itemId: "formArea",
      layout: {
        type: "absolute"
      },
      items: [frm]
    };
  } else {
    formAreaCfg = {
      xtype: "container",
      cls: "formArea",
      itemId: "formArea",
      layout: {
        type: "absolute"
      }
    };
  }

  //
  // 4GL windows are probably more like panels than windows
  // but - we'll try this for now so they are movable
  //
  var win;
  var dockItems = [];

  var menuLine;
  var menuLineCfg;

  if (dockedMenuLine) {
    menuLine = Ext.widget("container", {
      dock: menuPosition,
      hidden: menuHiddenWhenNotUsed,
      flex: 1,
      height: 60,
      resizable: menuToolbarResizable,
      cls: "dockedMenuLine"
    });
    dockItems.push(menuLine);
  } else {
    menuLineCfg = {
      xtype: "container",
      hidden: menuHiddenWhenNotUsed,
      resizable: menuToolbarResizable,
      //floating:true, constrain:true,
      cls: "nonDockedMenuLine",
      layout: "fit",

      width: d.w * xMultiplier,
      height: yMultiplier * 2
    };
    menuLineCfg.x = 0;

    if (isNaN(d.width)) {
      delete menuLineCfg.width;

      if (frm && frm.width) {
        menuLineCfg.width = frm.width;
        //frm.on('resize', function() {
        //menuLine.setWidth=frm.getWidth();
        //});
      }
    }

    var attrMenuLine = currentApplication.options.MenuLine;
    if (Ext.isString(attrMenuLine)) {
      attrMenuLine = parseInt(attrMenuLine, 10);
    }
    menuLineCfg.y = (attrMenuLine - 1) * yMultiplier;
  }

  menuLineCfg.width="100%";
  dockItems.push(errorLine);
  dockItems.push(messageLine);
  dockItems.push(getKeyLine);
  

  var cfg = {
    modal: false,
    closable: false,
    layout: "absolute",
    dockedItems: dockItems,
    items: [formAreaCfg],
    activeForm: frm,
    setActiveForm: function (frm) {
      win.activeForm = frm;
      var hasForm = false;
      var formArea = win.down("#formArea");
      formArea.removeAll();
      /*
		for (a=0;a<formArea.items.items.length;a++) {
			if (formArea.items.items[a]!=frm) {
				var olderForm= formArea.items.items[a];
				formArea.items.removeAt(a);
				//olderForm.setVisible(false);
			} else {
				hasForm=true;
			}
		}
		*/

      //if (!hasForm) {
      if (currentApplication.options.FormLine !== undefined) {
        frm.y = yMultiplier * (currentApplication.options.FormLine - 1);
      }
      formArea.add(frm);

      //}

      //if (formArea.items.items.length>0) {
      //formArea.setVisible(true);
      //}
    },

    listeners: {
      show: function () {
        if (this.y < 0) {
          this.setPosition(this.x, 10);
        }
      },
      beforeclose: function () {
        if (d.name == "screen") {
          this.setLoading("Closing...");
          
          // Only send DIE if this window belongs to the currently active application
          // AND the application is still in the active applications list
          var activeApps = Aubit4GLWeb.Helpers.Application.applications || [];
          var isCurrentApplication = savedCurrentApplication === currentApplication;
          var isAppStillActive = activeApps.indexOf(savedCurrentApplication) !== -1;
          var shouldSendDie = isCurrentApplication && isAppStillActive;
          
          if (shouldSendDie) {
            savedCurrentApplication.sendResponse({ ID: "DIE" }, savedCurrentApplication);
          }
          return false;
        }
      }
    },

    ensureCurrent: function () {
      if (currentApplication.currentWindow != d.name) {
        win.makeCurrent(d.name);
      }
    },
    makeCurrent: function () {
      var winName = d.name;
      //console.log("Current window is " + winName);
      if (currentApplication.windows[winName] != null) {
        var targetWindow = currentApplication.windows[winName];
        targetWindow.show();
        if (targetWindow.rendered) {
          if (winName == "screen") {
            //...
          } else {
            targetWindow.toFront();
            // Additional z-order management for panels
            if (targetWindow.el && !targetWindow.isWindow) {
              // This is a panel, not a window - ensure it's on top
              var maxZ = 1000;
              var screenPanel = currentApplication.windows["screen"];
              if (screenPanel && screenPanel.items) {
                screenPanel.items.each(function(item) {
                  if (item !== targetWindow && item.el) {
                    var itemZ = parseInt(item.el.getStyle('z-index') || '1', 10);
                    if (itemZ > maxZ) maxZ = itemZ;
                  }
                });
              }
              targetWindow.el.setStyle('z-index', maxZ + 1);
            }
          }
        }
        currentApplication.currentWindow = targetWindow;
      }

      // Make sure this window is at the top of our stack...
      var idx = currentApplication.windowsStack.indexOf(winName);
      if (idx != -1 && idx != 0) {
        currentApplication.windowsStack.splice(idx, 1);
        currentApplication.windowsStack.unshift(winName);
      }
    },
    closeWindow: function () {
      var winName = d.name;
      //console.log("remove window " + winName);

      if (currentApplication.windows[winName] != null) {
        currentApplication.windows[winName].close();
      }

      currentApplication.windows[winName] = null;
      delete currentApplication.windows[winName];

      var idx = currentApplication.windowsStack.indexOf(winName);
      if (idx != -1) {
        currentApplication.windowsStack.splice(idx, 1);

        if (currentApplication.windowsStack.length) {
          //console.log("Window stack:");
          //console.dir(currentApplication.windowsStack);
          //console.log("New window will be: " + currentApplication.windowsStack[0]);
          var newWin =
            currentApplication.windows[currentApplication.windowsStack[0]];
          if (!newWin) {
            console.error("No new window?");
            console.dir(currentApplication.windows);
          }
          newWin.makeCurrent();
        }
      }
    },
    setMenuLine: function (y) {
      if (!dockedMenuLine) {
        menuLine.x = 0;
        var attrMenuLine = y;
        if (Ext.isString(attrMenuLine)) {
          attrMenuLine = parseInt(attrMenuLine, 10);
        }
        menuLine.setY((attrMenuLine - 1) * yMultiplier);
      }
    },
    setMenu: function (menuPanel) {
      // Add a menuPanel to our list of menus
      // if it not already there..
      // We could optionally hide all current menus
      // or leave them visible for some 'history'..
      var hasMenu = false;
      for (a = 0; a < menuLine.items.items.length; a++) {
        if (menuLine.items.items[a] != menuPanel) {
          var olderMenu = menuLine.items.items[a];
          olderMenu.setVisible(false);
        } else {
          menuLine.items.items[a].setVisible(true);
          hasMenu = true;
        }
      }

      if (!hasMenu) {
        //menuPanel.width='100%';
        /*
			menuPanel.dock='top';
			if (this && this.getWidth && this.getWidth()) {
				menuPanel.setWidth(this.getWidth());
			} */
        menuLine.add(menuPanel);
      }

      if (menuLine.items.items.length > 0) {
        menuLine.setVisible(true);
        //menuLine.doLayout();
        //Ext.ZIndexManager.bringToFront(menuLine);
      }

      if (menuHiddenWhenNotUsed) {
      }
    },
    clearError: function () {
      win.setError(null);
    },
    setError: function (text) {
      if (text == null) {
        errorLine.setVisible(false);
      } else {
        tbErr.setText(text);
        if (text.length == 0) {
          errorLine.setVisible(false);
        } else {
          errorLine.setVisible(true);
        }
      }
    },
    removeMenu: function (menuPanel) {
      var idx = menuLine.items.items.indexOf(menuPanel);
      var rval = menuLine.items.remove(menuPanel);
      //console.log("rval="+rval);

      if (menuLine.items.items.length == 0) {
        menuLine.setVisible(false);
      }
    },
    setMessage: function (text) {
      tbMsg.setText(text);
      if (!text || text.length == 0) {
        messageLine.setVisible(false);
      } else {
        messageLine.setVisible(true);
      }
    },
    setGetKey: function (d, currentApplication) {
      var activeGetKey = {
        keyHandler: function(e) {
          // Prevent default to avoid unwanted browser behavior
          e.preventDefault();
          
          var key = "";
          switch (e.keyCode) {
            case Ext.EventObject.UP: 
            case 38: // Arrow Up
              key = "UP"; 
              break;
            case Ext.EventObject.DOWN: 
            case 40: // Arrow Down
              key = "DOWN"; 
              break;
            case Ext.EventObject.LEFT: 
            case 37: // Arrow Left
              key = "LEFT"; 
              break;
            case Ext.EventObject.RIGHT: 
            case 39: // Arrow Right
              key = "RIGHT"; 
              break;
            case Ext.EventObject.ENTER:
            case 13: // Enter key
              key = "RETURN";
              break;
            case Ext.EventObject.ESC:
            case 27: // Escape key
              key = "ESCAPE";
              break;
            case Ext.EventObject.TAB:
            case 9: // Tab key
              key = "TAB";
              break;
            case Ext.EventObject.SPACE:
            case 32: // Space bar
              key = "SPACE";
              break;
          }
          
          // Handle control key combinations
          if (!key && e.ctrlKey) {
            key = "CONTROL-" + String.fromCharCode(e.keyCode);
          }
          
          // Handle function keys (F1-F12)
          if (!key && e.keyCode >= 112 && e.keyCode <= 123) {
            key = "F" + (e.keyCode - 111);
          }

          var x = e.keyCode;
          if (key && Aubit4GLWeb.FGLUtils && Aubit4GLWeb.FGLUtils.getKeyCodeFromKeyName) {
            x = Aubit4GLWeb.FGLUtils.getKeyCodeFromKeyName(key);
          }

          var val = {ID: "ACCEPT", LASTKEY: x};
          currentApplication.sendResponse(val, currentApplication);
          win.clearGetKey();
        },
        cleanup: function() {
          // Remove key navigation and listeners
          if (win.keyNav) {
            win.keyNav.destroy();
            delete win.keyNav;
          }
          if (win.keyListener) {
            // Remove DOM event listener if using direct approach
            if (win.el && win.el.dom) {
              win.el.dom.removeEventListener('keydown', win.keyListener, true);
            }
            // Also try ExtJS event removal in case it was registered that way
            try {
              win.un('keydown', win.keyListener, win);
            } catch(e) {
              // Ignore if ExtJS removal fails
            }
            delete win.keyListener;
          }
        }
      };

      // Set up button handlers
      var okButton = getKeyLine.down('#getKeyOK');
      var cancelButton = getKeyLine.down('#getKeyCancel');
      
      okButton.setHandler(function() {
        var val = {ID: "ACCEPT", LASTKEY: "2016"};
        currentApplication.sendResponse(val, currentApplication);
        win.clearGetKey();
      });
      
      cancelButton.setHandler(function() {
        var val = {ID: "ACCEPT", LASTKEY: "2011"};
        currentApplication.sendResponse(val, currentApplication);
        win.clearGetKey();
      });

      // Make window focusable and focus it
      if (win.el) {
        win.el.set({tabIndex: -1});
        win.focus();
        
        // Try KeyNav first, with fallback for ExtJS 7 compatibility
        try {
          win.keyNav = new Ext.util.KeyNav({
            target: win.el,
            defaultEventAction: 'preventDefault',
            scope: win,
            // Handle arrow keys specifically
            up: function(e) { activeGetKey.keyHandler(e); },
            down: function(e) { activeGetKey.keyHandler(e); },
            left: function(e) { activeGetKey.keyHandler(e); },
            right: function(e) { activeGetKey.keyHandler(e); },
            enter: function(e) { activeGetKey.keyHandler(e); },
            esc: function(e) { activeGetKey.keyHandler(e); },
            tab: function(e) { activeGetKey.keyHandler(e); },
            space: function(e) { activeGetKey.keyHandler(e); },
            // Handle all other keys
            defaultHandler: function(e) { activeGetKey.keyHandler(e); }
          });
        } catch (keyNavError) {
          console.log('KeyNav failed, using direct event listeners:', keyNavError);
          // Fallback to direct DOM event listeners for ExtJS 7 compatibility
          win.keyListener = function(e) {
            activeGetKey.keyHandler(e);
          };
          win.el.dom.addEventListener('keydown', win.keyListener, true);
        }
      } else {
        // Fallback to regular event listener if el not available yet
        win.keyListener = function(e) {
          activeGetKey.keyHandler(e);
        };
        win.on('keydown', win.keyListener, win, {buffer: 50});
      }
      
      // Store cleanup function and show the toolbar
      win._getKeyCleanup = activeGetKey.cleanup;
      tbGetKey.setHtml(getKeyMessage);
      getKeyLine.setVisible(true);
    },
    clearGetKey: function() {
      if (win._getKeyCleanup) {
        win._getKeyCleanup();
        delete win._getKeyCleanup;
      }
      getKeyLine.setVisible(false);
    }
  };

  if (d.border=="1") {
    //cfg.border=true;
        //cfg.bodyPadding= 1;
        //cfg.padding=1;
        //border: true,
    cfg.style= {
        borderColor: '#666',
        borderStyle: 'solid',
        borderWidth: '1px'
    };
  }

  if (asInt(d.x)) {
    if (windowsAsWindows) {
      cfg.x = asInt(d.x) * xMultiplier + currentApplication.windows["screen"].x;
      cfg.y = asInt(d.y) * yMultiplier + currentApplication.windows["screen"].y;
      if (asInt(d.border)) {
        cfg.x -= xMultiplier;
        cfg.y -= yMultiplier;
      }
    } else {
      cfg.x = asInt(d.x) * xMultiplier;
      cfg.y = asInt(d.y) * yMultiplier;
      if (asInt(d.border)) {
        cfg.x -= xMultiplier;
        cfg.y -= yMultiplier;
      }
    }
  }

  if (asInt(d.border)) {
    cfg.cls = "BorderWindow " + d.name;
  } else {
    cfg.cls = "BorderlessWindow " + d.name;
  }

  if (d.text) {
    cfg.text = d.text;
  }

  if (d.style) {
    cfg.cls = d.style;
  }

  if (d.name != "screen") {
    if (!windowHasHeader) {
      cfg.header = false;
    } else {
      cfg.title = d.name;
    }
  }

  if (d.name == "screen" && !fullScreen) {
    // Configure screen window to prevent automatic positioning
    cfg.constrain = false;
    cfg.constrainHeader = false;
    cfg.constrainTo = null;
    //cfg.renderTo='DivPanel';
    //cfg.closable=true;
    cfg.maximizable = true;
    //cfg.minimizable=true;
    cfg.collapsible = true;
    cfg.closable = true;

    var updateLog = function (fld, data) {
      try {
        fld.up("#stdOutPanel").setVisible(true);

        fld.setValue(fld.getValue() + data + "\n");
        //Get the text area component, the textarea input element and
        //dom scroll height
        ((inputElDom = fld.inputEl.dom),
          (scrollHeight = inputElDom.scrollHeight));

        //Set the input element dom scroll top to the height to force
        //it to scroll to the bottom
        inputElDom.scrollTop = scrollHeight;
      } catch (Err) {}
    };

    // Theses probably shouldnt be here - they should be per app
    // but for testing....

    stdOutLog = Ext.widget("textareafield", {
      flex: 1,
      cls: "fixedWidth",
      fieldStyle: "font-family: monospace;",
      //height:'100%',
      //width:'100%',
      autoScroll: true,
      itemId: "stdOutLogField",
      append: function (txt) {
        updateLog(stdOutLog, txt);
      }
    });

    stdErrLog = Ext.widget("textareafield", {
      flex: 1,
      height: "100%",
      cls: "fixedWidth",
      width: "100%",
      fieldStyle: "font-family: monospace;",
      autoScroll: true,
      itemId: "stdErrLogField",
      append: function (txt) {
        updateLog(stdErrLog, txt);
      }
    });

    currentApplication.stdOut = stdOutLog;
    currentApplication.stdErr = stdErrLog;

    cfg.dockedItems.push({
      xtype: "tabpanel",
      collapsible: true,
      dock: "bottom",
      height: 200,
      resizable: true,

      hidden: true,
      itemId: "stdOutPanel",
      //layout:{type:'hbox',  align:'stretch', pack:'start'},
      items: [
        {
          xtype: "panel",
          collapsible: true,
          title: "StdOut",
          items: [stdOutLog],
          flex: 1,
          border: false,
          height: "100%",
          layout: "fit"
        },
        {
          xtype: "panel",
          collapsible: true,
          title: "StdErr",
          items: [stdErrLog],
          flex: 1,
          border: false,
          height: "100%",
          layout: "fit"
        }
      ]
    });
  }

  if (d.config) {
    var htmlDecode = function (str) {
      if (!str) return str;
      return str
        .replace(/&gt;/g, ">")
        .replace(/&lt;/g, "<")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&apos;/g, "'"); // handle apostrophe
    };
    var str = htmlDecode(d.config);
    try {
      var cfg2 = Ext.decode(str);
      Ext.apply(cfg, cfg2);
    } catch (e) {
      console.error("Failed to decode window config");
      console.dir(e);
    }
  }

  if (fullScreen) {
    Ext.apply(cfg, {
      flex: 1,
      renderTo: "DivPanel",
      minHeight: 600,
      itemId: "fullScreenPanel",
      layout: "fit"
    });
    win = Ext.widget("panel", cfg);
    if (menuLineCfg) {
      console.log("menuLineCfg");
      console.dir(menuLineCfg);
      menuLine = win.add(menuLineCfg);
      win.menuLine = menuLine;
    }
  } else {
    if (!frm) {
      if (d.h) {
        if (windowsHaveMinimumSize || d.windowsHasMinimumSize) {
          Ext.apply(cfg, {
            minHeight: asInt(d.h) * yMultiplier,
            minWidth: asInt(d.w) * xMultiplier
          });
        } else {
          console.log("Set height/width1");
          Ext.apply(cfg, {
            height: asInt(d.h) * yMultiplier,
            width: asInt(d.w) * xMultiplier
          });
        }
      }
    } else {
      console.log("Set height/width2");
      Ext.apply(cfg, {
        height: frm.height + formY + 2 * yMultiplier,
        width: frm.width + 40,
        //padding: 10
      });
      /*
   	Ext.apply(cfg,{
		layout: 'fit'
   	});
	*/
    }
    if (windowsAsWindows || d.name == "screen") {
      Ext.apply(cfg, {
        autoScroll: true,
        resizable: true,
        onEsc: Ext.emptyFn
      });

      console.log("Create Window for '" + d.name + "', PID " + currentApplication.pid);
      console.log("Window config:");
      console.dir(cfg);
      
      // For multiple applications, add a small offset so they don't completely overlap
      if (d.name == "screen") {
        try {
          // Use application count for consistent offset, ensuring each app gets a unique position
          var appCount = Aubit4GLWeb.Helpers.Application.applications ? Aubit4GLWeb.Helpers.Application.applications.length : 1;
          var offset = (appCount - 1) * 50; // Larger 50 pixel offset per additional application for better visibility
          cfg.x = (cfg.x || 50) + offset;
          cfg.y = (cfg.y || 50) + offset;
          
          // Disable any automatic positioning by ExtJS
          cfg.centered = false;
          cfg.autoCenter = false;
          cfg.defaultAlign = null;
          
          console.log('Screen window offset for app count ' + appCount + ', PID ' + currentApplication.pid + ': offset=' + offset + ', pos=(' + cfg.x + ',' + cfg.y + ')');
        } catch (e) {
          console.error('Error in screen window offset calculation:', e);
        }
      }
      cfg.autoShow=false;
      
      win = Ext.create("Ext.window.Window", cfg);
      
      console.log("ExtJS Window created for '" + d.name + "', PID " + currentApplication.pid + ":", !!win);
      if (!win) {
        console.error("Failed to create ExtJS window!");
        return null;
      }
      
      if (win.width && d.name == "screen") {
        win.width += 10;
      }
      
      // Ensure screen windows are shown and properly initialized
      if (d.name == "screen") {
        console.log('Created screen window for PID ' + currentApplication.pid + ', will show it');
        // Add PID to window ID to ensure uniqueness across applications
        win.id = 'screen-window-' + currentApplication.pid;
        
        // Fix positioning issue where ExtJS positions relative to container instead of viewport
        var fixPosition = function() {
          if (win.el && win.el.dom) {
            // Move window to document body if it's not already there
            if (win.el.dom.parentNode !== document.body) {
              document.body.appendChild(win.el.dom);
            }
            
            // Force position with !important to prevent ExtJS from overriding
            win.el.dom.style.setProperty('position', 'fixed', 'important');
            win.el.dom.style.setProperty('left', cfg.x + 'px', 'important');
            win.el.dom.style.setProperty('top', cfg.y + 'px', 'important');
          }
        };
        
        win.on('afterrender', fixPosition);
        win.on('show', fixPosition);
        
        // Simple click-to-front functionality
        win.on('afterrender', function() {
          win.el.on('mousedown', function(e) {
            // Calculate z-index to bring this window to front
            var maxZ = 1000;
            var allWindows = document.querySelectorAll('.x-window');
            for (var i = 0; i < allWindows.length; i++) {
              var windowZ = parseInt(window.getComputedStyle(allWindows[i]).zIndex, 10);
              if (!isNaN(windowZ) && windowZ > maxZ) {
                maxZ = windowZ;
              }
            }
            win.el.setStyle('z-index', maxZ + 1);
          });
        });
        
        console.log('Screen window setup completed for PID ' + currentApplication.pid + ', window ID: ' + win.id);
      }
      if (menuLineCfg) {
        console.log("menuLineCfg");
        //console.dir(menuLineCfg);
        menuLineCfg.width = cfg.width;
        menuLine = win.add(menuLineCfg);
        win.menuLine = menuLine;
      }
    } else {
      cfg.toFront = function () {
        // Bring this panel to front by adjusting z-index
        if (win.el) {
          var currentZ = parseInt(win.el.getStyle('z-index') || '1000', 10);
          var maxZ = currentZ; // Start with current z-index
          
          // Find highest z-index among all windows (not just siblings)
          Object.keys(currentApplication.windows).forEach(function(name) {
            if (name !== 'screen' && currentApplication.windows[name] !== win && currentApplication.windows[name].el) {
              var itemZ = parseInt(currentApplication.windows[name].el.getStyle('z-index') || '1000', 10);
              if (!isNaN(itemZ) && itemZ > maxZ) {
                maxZ = itemZ;
              }
            }
          });
          
          // Only increase z-index if there's a higher one
          if (maxZ >= currentZ) {
            var newZ = maxZ + 10;
            if (win && win.el && win.el.setStyle) {
              try {
            win.el.setStyle('z-index', newZ);
              } catch (e) { 
                // dont care..
              }
            }
            console.log('toFront: Panel ' + (win.A4GL_name || 'unnamed') + ' z-index set to:', newZ);
          } else {
            console.log('toFront: Panel ' + (win.A4GL_name || 'unnamed') + ' already on top with z-index:', currentZ);
          }
        }
      };
      cfg.ignoreFit = true;
      //cfg.autoScroll=true;
      //console.log("Create panel");
      //console.dir(cfg);
      cfg.itemId = "Panel526";
      
      // Calculate proper z-index - find highest existing z-index and add 10
      var highestZIndex = 1000;
      Object.keys(currentApplication.windows).forEach(function(name) {
        if (name !== 'screen' && currentApplication.windows[name].el) {
          var currentZ = parseInt(currentApplication.windows[name].el.getStyle('z-index'), 10);
          if (!isNaN(currentZ) && currentZ > highestZIndex) {
            highestZIndex = currentZ;
          }
        }
      });
      var newZIndex = highestZIndex + 10;
      
      // Ensure solid background and proper z-index
      Ext.apply(cfg, {
        style: {
          backgroundColor: '#ffffff',
          zIndex: newZIndex
        },
        bodyStyle: {
          backgroundColor: '#ffffff',
          backgroundImage: 'none'
        },
        cls: (cfg.cls || '') + ' solid-background-panel'
      });
      
      win = Ext.create("Ext.panel.Panel", cfg);
      
      // Add to screen panel 
      currentApplication.windows["screen"].add(win);
      
      // Force immediate z-index after element is created
      win.on('afterrender', function() {
        // Ensure this panel is on top
        if (win.el) {
          win.el.setStyle('z-index', newZIndex);
          console.log('Panel ' + d.name + ' z-index set to:', newZIndex);
        }
      });
      
      // Skip layout update to prevent repositioning of existing panels
      // The absolute positioned panels don't need layout updates
      // Ext.defer(function() {
      //   console.log("##DEBUGPOS Calling updateLayout for screen after creating:", d.name);
      //   currentApplication.windows["screen"].updateLayout();
      // }, 50);
      if (menuLineCfg) {
        menuLine = win.add(menuLineCfg);
      }
    }
    //win.doLayout();
  }

  //console.log("height : " + cfg.height);
  //console.log("width  : " + cfg.width);

  win.A4GL_name = d.name;
  win.activeApplication = currentApplication;
  currentApplication.windows[d.name] = win;
  currentApplication.windowsStack.unshift(d.name);
  currentApplication.currentWindow = win;
  
  console.log("Window '" + d.name + "' assigned to application PID " + currentApplication.pid + ". Window object created:", !!win);
  
  // If this is the screen window and there was a pending loading message, apply it now
  if (d.name == "screen" && currentApplication._pendingLoadingMsg !== undefined) {
    console.log('Applying pending loading state to screen window for PID ' + currentApplication.pid);
    win.setLoading(currentApplication._pendingLoadingMsg);
    delete currentApplication._pendingLoadingMsg;
  }
  
  // Ensure newly created window is current and on top
  if (d.name !== "screen") {
    Ext.defer(function() {
      if (win.toFront && win.el) {
        win.toFront();
      }
      // Force make current to ensure proper z-order
      if (win.makeCurrent) {
        // Don't call makeCurrent directly as it causes recursion
        // Instead just ensure it's the current window
        console.log('New window created and set as current:', d.name);
      }
    }, 25);
  }



  //win.on('afterrender', function() {
  //if (menuLine && win && win.rendered) {
  //		menuLine.setWidth(win.getWidth());
  //console.log("Resize menu line to " + win.getWidth());
  //}

  //});
  win.on("resize", function () {
    Ext.defer(function () {
      if (menuLine) {
        menuLine.setWidth(win.getWidth() - 20);
        //console.log("Resize menu line to " + win.getWidth());
      }
    }, 10);
  });

win.on('show', function(w) {  
  console.log("Window show create screen position : " + w.getX() + "," + w.getY());
});

win.on('move', function(w) {

  console.log("Window move create screen position : " + w.getX() + "," + w.getY() );
});
  return win;
}

function xdisplayAt(currentApplication, d) {
  Ext.suspendLayouts();
  var x = parseInt(d.x, 10) - 1; // 4GL has origin at 1,1
  var y = parseInt(d.y, 10) - 1;
  if (!currentApplication.currentWindow.labels) {
    currentApplication.currentWindow.labels = [];
  }

  if (!currentApplication.currentWindow.labels[y]) {
    currentApplication.currentWindow.labels[y] = [];
  }
  var ln = currentApplication.currentWindow.labels[y];

  if (!d.data) d.data = "";
  var lineLn = d.data.length;

  if (d.clrline != "0") {
    lineLn = 512;
  }

  var c;
  for (c = 0; c < lineLn; c++) {
    if (ln[c + x]) {
      ln[c + x].destroy();
    }
  }

  for (c = 0; c < d.data.length; c++) {
    var cfg = {
      xtype: "box",
      autoEl: "label",
      ignoreFit: true,
      html: Ext.String.htmlEncode(d.data.substr(c, 1)),
      cls: "displayAt_" + d.attribute.trim(),
      style: {
        position: "absolute",
        top: "" + y * yMultiplier + "px",
        left: "" + (x + c) * xMultiplier + "px",
        "text-align": "center",
        width: xMultiplier + "px",
        height: yMultiplier + "px"
      }
    };
    var lbl = currentApplication.currentWindow.items.items[0].add(cfg);

    ln[x + c] = lbl;
  }

  Ext.resumeLayouts();
}

//Ext.resumeLayouts=function(){}
//Ext.suspendLayouts=function() {}

// Debug helper function for z-order issues
function debugZOrder(currentApplication) {
  console.log('=== Z-Order Debug Information ===');
  var screenPanel = currentApplication.windows["screen"];
  if (screenPanel && screenPanel.items) {
    var panels = [];
    screenPanel.items.each(function(item, index) {
      var zIndex = item.el ? parseInt(item.el.getStyle('z-index') || '0', 10) : 'no-el';
      var visible = item.isVisible ? item.isVisible() : 'unknown';
      var name = item.A4GL_name || item.itemId || 'unnamed';
      var rendered = item.rendered || false;
      panels.push({
        index: index,
        name: name,
        zIndex: zIndex,
        visible: visible,
        rendered: rendered
      });
    });
    
    // Sort by z-index to see the layering order
    panels.sort(function(a, b) {
      if (a.zIndex === 'no-el') return -1;
      if (b.zIndex === 'no-el') return 1;
      return a.zIndex - b.zIndex;
    });
    
    console.log('Panels sorted by z-index (bottom to top):');
    panels.forEach(function(panel) {
      console.log(`  ${panel.name}: z-index=${panel.zIndex}, visible=${panel.visible}, rendered=${panel.rendered}`);
    });
  }
  console.log('Current window:', currentApplication.currentWindow ? currentApplication.currentWindow.A4GL_name : 'none');
  console.log('Window stack:', currentApplication.windowsStack);
  console.log('All windows:', Object.keys(currentApplication.windows));
  console.log('================================');
}

// Helper function to force z-order refresh
function refreshZOrder(currentApplication) {
  var screenPanel = currentApplication.windows["screen"];
  if (screenPanel && screenPanel.items) {
    var baseZ = 1000;
    var panelCount = 0;
    
    // First pass: set z-index based on creation order (windowsStack)
    var stack = currentApplication.windowsStack.slice().reverse(); // reverse to get creation order
    
    stack.forEach(function(windowName, index) {
      if (windowName !== 'screen') {
        var win = currentApplication.windows[windowName];
        if (win && win.el) {
          var newZ = baseZ + index + 1;
          win.el.setStyle('z-index', newZ);
          console.log('refreshZOrder: Set ' + windowName + ' to z-index ' + newZ);
          panelCount++;
        }
      }
    });
    
    // Bring current window to top
    if (currentApplication.currentWindow && currentApplication.currentWindow !== screenPanel) {
      if (currentApplication.currentWindow.el) {
        var topZ = baseZ + panelCount + 10;
        currentApplication.currentWindow.el.setStyle('z-index', topZ);
        console.log('refreshZOrder: Current window ' + currentApplication.currentWindow.A4GL_name + ' set to top z-index ' + topZ);
      }
    }
  }
}

// Force a specific window to front (manual override)
function forceWindowToFront(currentApplication, windowName) {
  var win = currentApplication.windows[windowName];
  if (win && win.el) {
    var maxZ = 1000;
    var screenPanel = currentApplication.windows["screen"];
    if (screenPanel && screenPanel.items) {
      screenPanel.items.each(function(item) {
        if (item.el) {
          var z = parseInt(item.el.getStyle('z-index') || '1000', 10);
          if (z >= maxZ) maxZ = z;
        }
      });
    }
    var newZ = maxZ + 20;
    win.el.setStyle('z-index', newZ);
    currentApplication.currentWindow = win;
    console.log('Forced ' + windowName + ' to front with z-index ' + newZ);
    return newZ;
  }
  return false;
}



function trackWindowPositions() {
    console.log("=== WINDOW POSITIONS ===");
    var currentApplication =Aubit4GLWeb.Helpers.Application.applications[0];
    Object.keys(currentApplication.windows).forEach(function(name) {
        if (name !== 'screen') {
            var win = currentApplication.windows[name];
            if (win && win.el) {
                var x = win.el.getX();
                var y = win.el.getY();
                var z = win.el.getStyle('z-index');
                console.log(name + ':', {
                    x: x, 
                    y: y, 
                    z: z,
                    visible: win.isVisible()
                });
            }
        }
    });
    console.log("========================");
}
