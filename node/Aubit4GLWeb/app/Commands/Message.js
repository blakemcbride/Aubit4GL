Ext.define( "Aubit4GLWeb.Commands.Message", {
    extend: "Aubit4GLWeb.Commands.Base",
    statics: {
      isContextAware: false,
      execute: function (currentApplication, d) {
        if (!currentApplication.currentWindow) {
          Ext.MessageBox.show({
            title: "Message",
            msg: d.data,
            modal: true,
            buttons: Ext.window.MessageBox.OK
          });
        } else {
          currentApplication.currentWindow.setMessage(d.data);
        }
        return;
      }
    }
  },
  function () {
    Aubit4GLWeb.Commands.register("MESSAGE", this);
  }
);
