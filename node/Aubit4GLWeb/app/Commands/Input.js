Ext.define('Aubit4GLWeb.Commands.Input',{
    extend: 'Aubit4GLWeb.Commands.Base',
    statics: {
      isContextAware: false,
       findFieldIndex: function(fld, flds) {
	var a;
for (a=0;a<flds.length;a++) {
if (flds[a]==fld) return a;
}
return -1;
},


 nextFieldNext: function(fld,flds) {
		var a=findFieldIndex(fld,flds);
		if (a==-1) {
			return;
		}
		var c=a+1;
		var looped=false;
		while (true) {
			if (c>=a && looped) break;
			if (c>=flds.length) {c=0; looped=true;}
			if (flds[c].A4GL_noentry) {
				c++; continue;
			}
			flds[c].focus();
			break;
		}
},
      execute: function (currentApplication, d) {
        var input

        var toolbar

        var flds = findFields(currentApplication, d.fieldlist)
        var a

        // @todo to defaults ?
        for (a = 0; a < flds.length; a++) {
          if (d.toDefaults) {
            alert('To defaults')
            flds[a].reset()
          } else {
            flds[a].setFormFieldValue(flds[a], '')
          }
        }

        input = {
          first: true,
          active: false,
          activeWindow: currentApplication.currentWindow,
          activeApplication: currentApplication,
          contextType: Aubit4GLWeb.FGLContextType.contextInput,
          OriginalFields: d.fieldlist,
          Fields: flds,
          events: d.events,
          onEnter: function (fld) {
            var me = this
            nextFieldNext(fld, me.Fields)
          },
          nextfield: function (fldName) {
            /*
		if (fldName=="NEXT") {
			return nextFieldNext(me.currentField,me.Fields);
		} */
            var fld = findField(currentApplication, {
              name: fldName
            })
            if (fld && fld.length == 1 && fld[0].focus) {
              input.nextFieldOnActivate = fld[0]
            }
          },
          beforeField: function (eventId) {
            input.action(eventId, 'BeforeField')
          },
          afterField: function (eventId) {
            input.action(eventId, 'AfterField')
          },

          getLastFocusFieldName: function () {
            if (input.lastFocusField) {
              return input.lastFocusField.A4GL_fullname
            }
            return null
          },

          getSyncValues: function () {
            var syncValues = {
              SVS: []
            }
            var a
            for (a = 0; a < input.Fields.length; a++) {
              var fldVal = input.Fields[a].getFormFieldValue(input.Fields[a])
              var itm = {
                FN: input.Fields[a].A4GL_colname,
                Value: fldVal,
                FT: input.Fields[a].A4GL_sqlType,
                T: input.Fields[a].isTouched(input.Fields[a])
              }
              syncValues.SVS.push(itm)
            }
            return syncValues
          },
          action: function (toolbarActionId, eventType) {
            switch (eventType) {
              case 'INTERRUPT':
                var val = { ID: 'INTERRUPT' }
                input.ContextDeactivate()
                currentApplication.sendResponse(val, input.activeApplication)
                break

              // Need to get field values for these
              // too..
              case 'ACCEPT':
                var val = {
                  ID: 'ACCEPT',
                  INFIELD: input.getLastFocusFieldName()
                }
                Ext.apply(val, input.getSyncValues())
                // @todo - Check isFormFieldValid
                input.ContextDeactivate()
                //console.dir(val);
                currentApplication.sendResponse(val, input.activeApplication)
                break

              default:
                // Check if this is a menu action vs a field action
                // Menu actions typically have special IDs or come from toolbar
                var isMenuAction = toolbarActionId && (
                  toolbarActionId.indexOf('menu') !== -1 ||
                  toolbarActionId.indexOf('MENU') !== -1 ||
                  toolbarActionId === 'INTERRUPT'
                );
                
                if (isMenuAction || eventType === 'MENU') {
                  // Menu action - send just ID without field data
                  var val = {
                    ID: toolbarActionId
                  };
                  input.ContextDeactivate()
                  currentApplication.sendResponse(val, input.activeApplication)
                } else {
                  // Field action - send with field data
                  var val = {
                    ID: toolbarActionId,
                    INFIELD: input.getLastFocusFieldName()
                  }
                  Ext.apply(val, input.getSyncValues())
                  input.ContextDeactivate()
                  currentApplication.sendResponse(val, input.activeApplication)
                }
                break
            }
          },
          ContextActivate: function (d) {
            console.log('Input : ContextActivate')
            input.active = true
            input.activeWindow.ensureCurrent()
            input.activeWindow.setMenu(toolbar)
            toolbar.enable()
            toolbar.setVisible(true)
            var a
            if (d.vs) {
              var values = d.vs[0].v
              if (values && values.length && d.changed) {
                for (a = 0; a < flds.length; a++) {
                  if (values[a] && values[a].changed) {
                    flds[a].setFormFieldValue(flds[a], values[a].data)
                  }
                }
              }
            }

            enableActiveFields(currentApplication, input.Fields, input)

            if (input.first) {
              console.log('Input : first')
              if (input.Fields && input.Fields.length > 0) {
                console.log('Fields : ' + input.Fields.length)
                var a
                for (a = 0; a < input.Fields.length; a++) {
                  if (
                    input.Fields[a].currentContext &&
                    input.Fields[a].fldIsEnabled &&
                    !(input.Fields[a].readOnly || input.Fields[a].disabled)
                  ) {
                    console.log('Setting focus ...')

                    input.Fields[a].focus(false, 10)
                    break
                  }
                }
              }
            }
            input.first = false
            if (input.nextFieldOnActivate) {
              input.nextFieldOnActivate.focus()
              input.nextFieldOnActivate = 0
            }
          },
          ContextDeactivate: function () {
            input.active = false
            toolbar.setVisible(false)
            disableAllFields(currentApplication)
          },
          ContextFree: function () {
            if (input.active) {
              input.ContextDeactivate()
            }
            delete currentApplication.Contexts['C' + d.context]
            input.activeWindow.removeMenu(toolbar)
          }
        }

        toolbar = generateToolbar(
          input,
          d.events[0].events,
          function (toolbarActionId, eventType) {
            input.action(toolbarActionId, eventType)
          }
        )

        //currentWindow.setMenu(pan);
        currentApplication.Contexts['C' + d.context] = input
      }
    }
},
  function () {
    Aubit4GLWeb.Commands.register('INPUT', this)
  }
);
