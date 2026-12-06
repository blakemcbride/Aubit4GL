Ext.define('Aubit4GLWeb.Helpers.Application', {
  requires: ['Aubit4GLWeb.Store.Applications'],
  singleton: true,

  applications: [],
  applicationsByPid: {},
  // Dump the currently highlighted inspected component in the web console
  def: function () {
    console.dir(Ext.getCmp($0.id))
    return Ext.getCmp($0.id)
  },
  createApplication: function (envelope, socket) {
    var app
    app = {
      windows: {},
      socket: socket,
      windowsStack: [],
      pid: envelope.pid,
      currentWindow: null,
      executionGuid: null,
      lastFocusField: null,
      connGuid: envelope.connGuid,
      execGuid: envelope.execGuid,
      Contexts: {},
      options: {
        FormLine: 3,
        MenuLine: 1
      },
      Forms: {},
      sendResponse: function (d, app) {
        if (app && app.currentWindow) {
          app.currentWindow.clearError()
        }

        console.log('Respond to WAITFOREVENT with : ')
        console.dir(d)
        // If we've got an array - send it as a package..
        if (Ext.isArray(d)) {
          var cnt = 1

          Ext.Array.each(d, function (r) {
            r.CNT = cnt++
            r.MAXCNT = d.length

            //console.dir(r);
            app.socket.emit('trigger', r)
          })
        } else {
          app.socket.emit('trigger', d)
        }
      },
      sendError: function (d, app) {
        app.socket.emit('uierror', d)
      },
      programStartup: function (d) {
        app.environmentVariables = {}
        Ext.Array.each(d.env, function (v) {
          app.environmentVariables[v.name] = v.value
        })
        app.executionGuid = app.environmentVariables['EXECUTIONGUID']
        Aubit4GLWeb.FGLUtils._dbdate = app.environmentVariables['DBDATE']
      },
      setLoading: function (loadingMsg) {
        // Method to set loading state on this specific application
        var loadingTarget = null;
        
        // Use this application's screen window as the loading target
        // This ensures the loading mask only affects this specific application
        if (app.windows && app.windows.screen) {
          loadingTarget = app.windows.screen;
        }
        
        // Apply or clear loading mask
        if (loadingTarget && loadingTarget.setLoading) {
          loadingTarget.setLoading(loadingMsg);
          console.log('SetLoading for app PID ' + app.pid + ':', loadingMsg || 'false');
        } else {
          // Screen window might not be created yet, store the loading state for later
          console.log('No screen window found for application PID ' + app.pid + ', will apply when screen window is created');
          app._pendingLoadingMsg = loadingMsg;
        }
      }
    }

    return app
  },
  showLoginWindow: function (LoginCallback, CancelCallback) {
    //-
    var field = Ext.create('Ext.form.field.Text', {
      renderTo: Ext.getBody()
      //hidden: true // don’t show it
    })
    console.log('yMultiplier was = ' + yMultiplier)
    yMultiplier = field.getEl().down('input').getHeight() + 4
    field.destroy()
    console.log('yMultiplier = ' + yMultiplier)
    //console.log("yMultiplier = " + yMultiplier);
    //-

    var appStore = Ext.create('Aubit4GLWeb.Store.Applications', {})

    appStore.load()

    var getQueryParam = function (name) {
      const m = location.search.match(new RegExp('[?&]' + name + '=([^&]+)'))
      return m ? decodeURIComponent(m[1]) : null
    }

    var program = getQueryParam('prog') || 'customer'
    var win = Ext.create('Ext.window.Window', {
      title: 'Login',
      minHeight: 100,
      minWidth: 200,
      layout: 'fit',
      items: [
        {
          xtype: 'form',
          bodyPadding: 6,
          items: [
            {
              xtype: 'textfield',
              fieldLabel: 'Username',
              itemId: 'loginUsername',
              value: 'aubit4gl',
              name: 'loginUsername',
              allowBlank: false
            },
            {
              xtype: 'textfield',
              fieldLabel: 'Password',
              itemId: 'loginPassword',
              name: 'loginPassword',
              inputType: 'password',
              allowBlank: false
            },
            {
              xtype: 'combo',
              fieldLabel: 'Program',
              itemId: 'loginProgram',
              name: 'loginProgram',
              forceSelection: true,
              queryMode: 'local',
              displayField: 'name',
              valueField: 'name',
              store: appStore,
              value: program,
              allowBlank: false
            }
          ]
        }
      ],
      submitLogin: function () {
        if (
          LoginCallback(
            win.down('#loginUsername').getValue(),
            win.down('#loginPassword').getValue(),
            win.down('#loginProgram').getValue()
          )
        ) {
          win.close()
        }
        return false
      },
      listeners: {
        afterRender: function (thisForm, options) {
          if (isExtJS7) {
            this.keyMap = Ext.create('Ext.util.KeyMap', {
              target: this.el,
              key: Ext.event.Event.ENTER,
              fn: function () {
                win.submitLogin()
                return false
              },
              scope: this
            })
          }
        }
      },
      buttons: [
        {
          text: 'Login',
          handler: function () {
            win.submitLogin()
          }
        },
        {
          text: 'Cancel',
          handler: function () {
            win.close()
            CancelCallback()
          }
        }
      ]
    })

    win.show()
  },
  optionsDecode: function (s) { // Aubit4GLWeb.Helpers.Application.optionsDecode
    switch (s) {
      case 'C':
        return 'CommentLine'
      case 'E':
        return 'ErrorLine'
      case 'F':
        return 'FormLine'
      case 'M':
        return 'MenuLine'
      case 'm':
        return 'MessageLine'
      case 'P':
        return 'PromptLine'
      case 'A':
        return 'AcceptKey'
      case 'D':
        return 'DeleteKey'
      case 'I':
        return 'InsertKey'
      case 'N':
        return 'NextKey'
      case 'p':
        return 'PreviousKey'
      case 'H':
        return 'HelpKey'
      case 'Z':
        return 'DisplayAttrFormWin'
      case 'Y':
        return 'InputAttrFormWin'
      case 'W':
        return 'InputWrap'
      case 'f':
        return 'FieldOrderConstrained'
    }

    return s
  },

  processCommand: function (currentApplication, d) { // Aubit4GLWeb.Helpers.Application.processCommand
    if (d == null) return

    console.log('Process : ' + d.type)

    if (Aubit4GLWeb.Commands.lst[d.type]) {
      Aubit4GLWeb.Commands.lst[d.type].execute(currentApplication, d)
      return
    }

    switch (d.type) {
      //

      default:
        console.log('Unhandled : ' + d.type)
        console.dir(d)
    }
  }
});
