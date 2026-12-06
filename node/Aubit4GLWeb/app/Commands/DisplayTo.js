Ext.define('Aubit4GLWeb.Commands.DisplayTo',{
    extend: 'Aubit4GLWeb.Commands.Base',
    statics: {
      isContextAware: false,
      execute: function (currentApplication, d) {
        var fields = d.fieldlist
        var values = d.vs
        var attr = d.attribute

        var Flds = findFields(currentApplication, fields)

        if (values[0].text.length != Flds.length) {
          alert('Internal error - field/values mismatch')
          console.log('Internal error - field/values mismatch')
          return
        }
        var a

        for (a = 0; a < Flds.length; a++) {
          Flds[a].setFormFieldValue(
            Flds[a],
            values[0].text[a].data,
            values[0].text[a]._type
          )
          //console.log("Setting "+Flds[a].A4GL_fullname+" to "+values[0].text[a].data);
        }
      }
    }
  },
  function () {
    Aubit4GLWeb.Commands.register('DISPLAYTO', this)
  }
)
