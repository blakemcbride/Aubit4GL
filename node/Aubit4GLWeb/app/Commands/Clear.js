Ext.define('Aubit4GLWeb.Commands.Clear',
  {
    extend: 'Aubit4GLWeb.Commands.Base',
    statics: {
      isContextAware: false,
      execute: function (currentApplication, d) {

        var allFields = findFields(currentApplication, d.fieldlist)
        var a
        for (a = 0; a < allFields.length; a++) {
          allFields[a].clearField(allFields[a], d.todefault)
        }
      }
    }
  },
  function () {
    Aubit4GLWeb.Commands.register('CLEAR', this)
  }
)
