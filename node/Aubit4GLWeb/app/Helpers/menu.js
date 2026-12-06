function createMenu(currentApplication, d) {
  var itms = [];
  var itmsFixed=[];
  var pan;
  var menu;

  var menucommands;

  menucommands = Aubit4GLWeb.client.convertToType(
    d.menucommands[0].menucommand,
    "MENUCOMMAND"
  );
  menucommands = Ext.Array.merge(
    menucommands,
    Aubit4GLWeb.client.convertToType(d.menucommands[0].menuaction, "MENUACTION")
  );

  if (menuTextPosition == "header") {
  }
  if (menuTextPosition == "inline") {
	if (isExtJS7) {

    		itms.push ({
        	xtype: 'tbtext',
        	text: d.title,
        	margin: '2 10 0 3'
		});
 	}  else {
itms.push(
{
    xtype: 'container',
    layout: 'hbox',
    items: [{
        xtype: 'tbtext',
        text: d.title,
        margin: '2 10 0 3'
    }]
});
}

/*
    itms.push({ 
      xtype: "button", text: d.title,
          disabled: true,
    focusable: false
     });
     */
  }

  Ext.Array.each(menucommands, function (v) {
    if (v == null) return;
    var item;

    if (v.action) {
      if (v.action == "fgl_exit_menu") {
        return;
      }

      item = {
        iconCls: getIconClassInternal(currentApplication, v.action),
        tooltip: v.description,
        xtype: "button",
        A4GL_ID: v.id,        
        A4GL_ACTION: v.action,
        A4GL_IS_MENU: true,
        handler: function () {
          var val = { ID: this.A4GL_ID };
          currentApplication.sendResponse(val, pan.activeApplication);
          pan.ContextDeactivate();
        }
      };

      if (item.iconCls || item.tooltip) {
        // All good - dont care..
      }
       else {
        item.hidden=true;
      } 
    } else {
      item = {
        iconCls: getIconClassInternal(currentApplication, v.text),
        text: v.text,
        xtype: "button",
        A4GL_option: v.text,
        qtip: v.description,
        tooltip: v.description,
        A4GL_ID: v.id,
        A4GL_ACTION: v.action,
        A4GL_IS_MENU: true,
        handler: function () {
          var val = { ID: this.A4GL_ID };
          currentApplication.sendResponse(val, pan.activeApplication);
          pan.ContextDeactivate();
        }
      };
      //console.dir(v);
      if (v.text == "") {
        item.hidden = true;
      }

    }

    itms.push(item);
  });

   if(isExtJS7) {
    menu = Ext.create("Ext.toolbar.Toolbar", {
      overflowHandler: 'scroller',
      //defaultButtonUI: 'default',
    height: 2*yMultiplier, 
    activeWindow: currentApplication.currentWindow,
    //activeApplication: currentApplication,
    //icon:d.IMAGE,
    //title:d.TITLE,
    //layout: menuPosition == "right" ? "vbox" : "hbox",
    resizable: false,
    //resizable:true,

    A4GLContext: d.context,
    items: itms
  });
   } else {

  menu = Ext.create("Aubit4GLWeb.CustomToolbar", {
    activeWindow: currentApplication.currentWindow,
    //activeApplication: currentApplication,
    //icon:d.IMAGE,
    //title:d.TITLE,
    layout: menuPosition == "right" ? "vbox" : "hbox",
    resizable: false,
    //resizable:true,

    A4GLContext: d.context,
    items: itms
  });
}

  var cfg = {
    activeApplication: currentApplication,
    events: d.events,
    A4GL_Context: d.context,
    menucommands: d.menucommands,
    flex: 1,
    //minWidth: 800,
    //closable:false,
    //layout: 'fit',
    //anchor: '100% 100%'
    ContextActivate: function () {
      menu.activeWindow.ensureCurrent();
      menu.activeWindow.setMenu(pan);

      enableActiveFieldsForMenu(currentApplication, pan);
      if (!pan.visible) {
        pan.show();
      }
      menu.unmask();
     
   },
   action: function (toolbarActionId, eventType) {                       
      var val = {
        ID: toolbarActionId        
      }      ;
      pan.ContextDeactivate();
      currentApplication.sendResponse(val, pan.activeApplication);
      
  
    },
    ContextDeactivate: function () {
      //console.log("Deactivate menu: "+menu.$className);
      menu.mask();
    },
    ContextFree: function () {
      pan.setVisible(false);
      //pan.close();
      menu.activeWindow.removeMenu(pan);
      delete currentApplication.Contexts["C" + d.context];
      pan = null;
    },
    showOption: function (opt) {
      var opts;
      if (opt == "_AlL_") {
        opts = pan.query("[A4GL_option]");
      } else {
        opts = pan.query("[A4GL_option=" + opt + "]");
      }
      // _AlL_
      if (opts) {
        for (a = 0; a < opts.length; a++) {
          opts[a].setVisible(true);
        }
      }
    },
    nextOption: function (opt) {
      var opts;      
      opts = pan.query("[A4GL_option=" + opt + "]");
      
      // _AlL_
      if (opts && opts.length) {        
          opts[0].focus();        
      }
    },
    hideOption: function (opt) {
      var opts;
      if (opt == "_AlL_") {
        opts = pan.query("[A4GL_option]");
      } else {
        opts = pan.query("[A4GL_option=" + opt + "]");
      }
      if (opts) {
        for (a = 0; a < opts.length; a++) {
          opts[a].setVisible(false);
        }
      }
    },
    items: [menu]
  };

  if (menuTextPosition == "header") {
    cfg.title = d.title;
  } else {
    cfg.header = false;
  }
cfg.itemId="Panel153";
  pan = Ext.create("Ext.panel.Panel", cfg);

  currentApplication.Contexts["C" + d.context] = pan;
}
