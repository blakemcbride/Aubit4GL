Ext.define('Aubit4GLWeb.view.main.Main',{
    extend: 'Ext.container.Viewport',
    xtype: 'app-main',
    layout: 'border',
    initComponent: function () {
      var me = this

      
      console.log("Header title is: " + headerTitle);


      Ext.applyIf(me, {
        listeners: {
          render: function () {
            Aubit4GLWeb.Helpers.Application.showLoginWindow(
              function (username, password, prog) {
                return Aubit4GLWeb.client.initializeSocket(
                  username,
                  password,
                  prog,
                  function (app, d) {
                    Aubit4GLWeb.Helpers.Application.processCommand(app, d)
                  }
                )
                return true
              },
              function () {
                location.href = 'index.html'
              }
            )
          }
        },
        items: [
          {
            xtype: 'toolbar',
            region: 'north',
            xxminHeight: 150,
            xxheader: true,
            xxcollapsible: true,
            xxlayout: {
              type: 'hbox',
              pack: 'start',
              align: 'stretch'
            },
            items: [
              {
                xtype: 'image',
                src: 'resources/img/Aubit4GL_Icon_32x32.png',
                height: 32,
                //width: 150,
                padding: '0 0 0 10'
              },
              '->',
              {
                xtype: 'box',
                html: headerTitle
                //padding: '0 10 0 0'
              }
            ]
            //border: false
            //margins: '0 0 5 0'
          },

          {
            region: 'west',
            collapsible: true,
            border: false,
            title: 'Navigation',
            hidden: true,
            width: 150
            // could use a TreePanel or AccordionLayout for navigational items
          },
          {
            region: 'center',
            itemId: 'centralPanel',
            header: false,
            xtype: 'panel'
          }
        ]
      })
      me.callParent(arguments)
    }
  },
  function () {
    Ext.BLANK_IMAGE_URL = 'resources/img/s.gif'

    Ext.QuickTips.init()
  }
)
