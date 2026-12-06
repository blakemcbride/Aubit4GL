var xMultiplier = 10;
var yMultiplier;

var isExtJS7 = false;
if (
  Ext.versions &&
  Ext.versions.ext &&
  Ext.versions.ext.parts &&
  Ext.versions.ext.parts[0] == 7
) {
  isExtJS7 = true;
}

if (window.lineHeight) {
  yMultiplier = window.lineHeight;
} else {
  if (isExtJS7) {
    yMultiplier = 36;
  } else {
    yMultiplier = 24;
  }
}

function createLabel(lvl, d, miny) {
  var style = "";
  if (d.guessAlign == "R" && false) {
    style = "text-align:right;";
  }
  //style+="font-family: Courier;display:block;width:"+d.gridWidth*xMultiplier+"px;";
  style +=
    "display:inline-block; width:" +
    d.gridWidth * xMultiplier +
    "px; line-height:" +
    yMultiplier +
    "px";

  return {
    xtype: "label",
    style: style,
    x: d.posX * xMultiplier,
    y: (d.posY - miny) * yMultiplier,
    tabIndex: -1,
    text: d.text
  };
}

// Match a before/after field 'itm' to a field from  itm.currentContext.events.BEFORE_FIELD_EVENT/ itm.currentContext.events.AFTER_FIELD_EVENT
function fieldNameMatch(itm, fld) {
  if (fld.field == itm.A4GL_colname || fld.field == itm.A4GL_fullname) {
    return true;
  }
  return false;
}

function afterField(itm) {
  //validateField
  if (
    itm.currentContext &&
    itm.currentContext.afterField &&
    itm.currentContext.events &&
    itm.currentContext.events[0].after_field_event
  ) {
    var fld = Ext.Array.findBy(
      itm.currentContext.events[0].after_field_event,
      function (v) {
        return fieldNameMatch(itm, v);
      }
    );

    if (fld) {
      itm.currentContext.afterField(fld.id);
    }
  }
}

function beforeField(itm) {
  if (
    itm.currentContext &&
    itm.currentContext.beforeField &&
    itm.currentContext.events &&
    itm.currentContext.events[0].before_field_event
  ) {
    var fld = Ext.Array.findBy(
      itm.currentContext.events[0].before_field_event,
      function (v) {
        return fieldNameMatch(itm, v);
      }
    );

    if (fld) {
      itm.currentContext.beforeField(fld.id);
    }
  }
}

function createFormField(lvl, d, miny, currentApplication) {
  if (d.noEntry === undefined) {
    d.noEntry = false;
  }
  var htmlDecode = function (str) {
    if (!str) return str;
    return str
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .replace(/&apos;/g, "'"); // handle apostrophe
  };

  // All the default stuff...
  var cfg = {
    A4GL_definition: d,
    A4GL_name: d.name,
    A4GL_colname: d.colName,
    A4GL_fullname: d.sqlTabName + "." + d.colName,
    A4GL_fieldId: d.fieldId,
    A4GL_tabname: d.sqlTabName,
    A4GL_sqlType: d.sqlType,
    A4GL_noentry: d.noEntry,
    constructName: d.colName,
    datatype: Aubit4GLWeb.FGLConstruct.decode_datatype(d.sqlType),
    datatype_length: Aubit4GLWeb.FGLConstruct.decode_datatype_length(
      d.sqlType
    ),
    //vtype ? ??
    readOnly: d.noEntry,
    tooltip: d.widget.comments,
    enforceMaxLength: true,
    fieldValidationFailed: function (widget, txt) {
      console.log("fieldValidationFailed : " + txt);
      switch (txt) {
        case "FIELD_CONSTR_EXPR":
          txt = "Error in expression";
          break;
        case "FIELD_REQD_MSG":
          txt = "This field required an entered value";
          break;
        case "FIELD_ERROR_MSG":
          txt = "Error in field";
          break;
        case "FIELD_INCL_MSG":
          txt = "This value is not among the valid possibilities";
          break;
      }
      widget._errors.push(txt);
    },
    getErrors: function (t1) {
      var txt;
      var me = this;
      //console.log("getErrors...");

      if (t1 === undefined) {
        txt = me.getFormFieldValue(me);
      } else {
        txt = t1;
      }
      me._errors = [];
      if (me.readOnly || me.disabled) {
        return [];
      }
      if (me.validateField(txt)) {
        return [];
      }

      if (me._errors.length == 0) {
        console.log("Error List: ");
        console.dir(me._errors);
      } else {
        console.log("No errors!");
      }
      return me._errors;
    },
    validateField: function (txt) {
      var me = this;
      var s_d = d;
      var currentContextType = me.currentContext.contextType;

      //console.log("currentContextType="+currentContextType);
      if (currentContextType == Aubit4GLWeb.FGLContextType.contextConstruct) {
        var cstr = Aubit4GLWeb.FGLConstruct.getConstructString(
          me.constructName,
          txt,
          me.datatype,
          me.datatype_length
        );
        //console.log("cstr="+cstr);
        if (cstr == null) {
          var ign = false;
          if (me.fieldValidationFailed) {
            ign = me.fieldValidationFailed(me, "FIELD_CONSTR_EXPR");
          }

          if (!ign) {
            return false;
          }
        }
        return true;
      }

      if (
        currentContextType == Aubit4GLWeb.FGLContextType.contextInput ||
        currentContextType == Aubit4GLWeb.FGLContextType.contextInputArray
      ) {
        var ign = false;
        if (me.Required) {
          //@Fixme
          if (txt.length == 0) {
            if (me.fieldValidationFailed != null) {
              ign = me.fieldValidationFailed(me, "FIELD_REQD_MSG");
            }
            if (!ign) {
              return false;
            }
          }
        }

        if (
          !Aubit4GLWeb.FGLUtils.isValidForType(
            me.datatype,
            txt,
            me.format,
            me.datatype_length
          )
        ) {
          if (me.fieldValidationFailed != null) {
            ign = me.fieldValidationFailed(me, "FIELD_ERROR_MSG");
          }
          if (!ign) {
            return false;
          }
        }

        if (me.includeValues != null) {
          var ok = false;
          Ext.each(me.includeValues, function (s) {
            if (s.Contains(":")) {
              var l, r;
              var arr;
              arr = s.Split(":");
              l = arr[0];
              r = arr[1];

              if (
                Aubit4GLWeb.FGLUtils.compare_range(
                  txt,
                  l,
                  r,
                  me.datatype,
                  me.datatype_length,
                  me.format
                )
              ) {
                ok = true;
              }
            } else {
              if (s == "NULL" && txt == "") {
                ok = true;
                return;
              }
              if (s == txt) {
                ok = true;
                return;
              }
            }
          });

          ign = false;
          if (!ok) {
            ign = me.fieldValidationFailed(me, "FIELD_INCL_MSG");

            if (!ign) {
              return false;
            }
          }
        }
      }

      return true;
    },

    // These functions can be overridden if we need spcific actions
    // for a particular widget type...
    isTouched: function (widget) {
      return widget.isDirty();
    },
    isFormFieldValid: function (widget) {
      return widget.isValid();
    },
    clearField: function (widget, def) {
      if (def) {
        if (widget.reset) {
          widget.reset();
          return;
        }
      }
      if (widget.setValue) {
        widget.setValue("");
      }
    },
    getFormFieldValue: function (widget) {
      // getRawValue
      // getSubmitValue
      return widget.getValue();
    },
    setFormFieldValue: function (widget, txt) {
      if (txt) {
        widget.setValue(txt.trim());
      } else {
        widget.setValue(null);
      }
    },
    enableField: function () {
      this.fldIsEnabled = true;
      if (fieldIsNoEntry(this, this.currentContext)) {
        return;
      } else {
        switch (this.xtype) {
          case "button":
            this.setDisabled(false);

            break;

          default:
            this.setReadOnly(false);
        }
      }
    },
    disableField: function () {
      this.fldIsEnabled = false;
      //this.setDisabled(true);
      switch (this.xtype) {
        case "button":
          this.setDisabled(true);
          break;

        default:
          this.setReadOnly(true);
      }
    },
    setCaretPosition: function (pos) {
      var el = this.inputEl.dom;
      if (typeof el.selectionStart === "number") {
        el.focus();
        el.setSelectionRange(pos, pos);
      } else if (el.createTextRange) {
        var range = el.createTextRange();
        range.move("character", pos);
        range.select();
      } else {
        throw "setCaretPosition() not supported";
      }
    },

    getCaretPosition: function () {
      var el = this.inputEl.dom;
      if (typeof el.selectionStart === "number") {
        return el.selectionStart;
      } else if (document.selection && el.createTextRange) {
        var range = document.selection.createRange();
        range.collapse(true);
        range.moveStart("character", -el.value.length);
        return range.text.length;
      } else {
        throw "getCaretPosition() not supported";
      }
    }
  };

  if (d.noEntry) {
    cfg.hideTrigger = true;
    cfg.tabIndex = -1;
  } else {
    cfg.tabIndex = 1;
  }

  if (d.widget && d.widget.shift) {
    if (d.widget.shift == "up") {
      Ext.apply(cfg, {
        fieldStyle: "text-transform:uppercase",
        listeners: {
          change: function (field, newValue, oldValue) {
            field.setValue(newValue.toUpperCase());
          }
        }
      });
    }

    if (d.widget.shift == "down") {
      Ext.apply(cfg, {
        fieldStyle: "text-transform:lowercase",
        listeners: {
          change: function (field, newValue, oldValue) {
            field.setValue(newValue.toLowerCase());
          }
        }
      });
    }
  }

  var item = null;

  switch (d.widget.type){
    case "last": 
    return null;
    break;

    case "Box":
      {
        item = {
          xtype: "box",
          disableField: function () {}
        };

        var str = htmlDecode(d.widget.config); // Build in one doesnt handle apostrophe
        try {
          var obj = Ext.JSON.decode(str);
          Ext.apply(item, obj);
        } catch (e) {
          console.log("Unable to decode JSON config : " + str);
        }
      }
      break;

    case "Label":
      {
        item = {
          xtype: "label",
          disableField: function () {},
          text: d.text
        };

        var str = htmlDecode(d.widget.config); // Build in one doesnt handle apostrophe
        try {
          var obj = Ext.JSON.decode(str);
          Ext.apply(item, obj);
        } catch (e) {
          console.log("Unable to decode JSON config : " + str);
        }
      }
      break;

    case "DateEdit":
    case "SpinEdit":
    case "Edit":
    case "Button":
    case "TextEdit":
    case "Widget":
      var minWidth = d.widget.gridWidth * xMultiplier;
      if (d.widget.gridWidth <= 3) {
        minWidth += 10;
      }
      Ext.apply(cfg, {
        x: d.widget.posX * xMultiplier,
        y: (d.widget.posY - miny) * yMultiplier,
        width: minWidth,
        maxLength: d.widget.width
      });

      var item = Ext.clone(cfg);

      var fieldType = "textfield";

      if (d.widget.type == "Widget") {
        fieldType = d.widget.widgetType;
      }
      if (d.widget.type == "Button") {
        fieldType = "button";
        if (d.text) {
          item.text = d.text;
        }
        if (d.widget.action) {
          item.A4GL_action = d.widget.action;

          item.handler = function () {
            if (this.onaction) {
              this.onaction(this, this.A4GL_action);
            }
          };

          item.qtip = getKeyDescriptionInternal(
            currentApplication,
            d.widget.action.trim()
          );
          item.tooltip = getKeyDescriptionInternal(
            currentApplication,
            d.widget.action.trim()
          );
          item.iconCls = getIconClassInternal(
            currentApplication,
            d.widget.action.trim()
          );
        }
        console.dir(d.widget);
      }

      if (d.widget.type == "SpinEdit") {
        fieldType = "numberfield";
      }
      if (d.widget.type == "TextEdit") {
        fieldType = "textarea";
      }

      if (d.widget.type == "DateEdit") {
        fieldType = "datefield";
        cfg.format = Aubit4GLWeb.FGLUtils.getDBDATEFormat_dotnet();
      }

      Ext.apply(item, {
        xtype: fieldType
      });
      
      if (d.allowedChars) {
        makeMaskRe=function(allowed) {
          // Escape regex special chars
          var escaped = allowed.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
          return new RegExp('[' + escaped + ']');
        }

        item.maskRe =  makeMaskRe(d.allowedChars);
      }

      if (d.widget && d.widget.config) {
        var str = htmlDecode(d.widget.config); // Build in one doesnt handle apostrophe
        try {
          var obj = Ext.JSON.decode(str);
          Ext.apply(item, obj);
        } catch (e) {
          console.log("Unable to decode JSON config : " + str);
        }
      }

      if (!item.listeners) {
        item.listeners = {};
      }
      //item=Ext.widget(fieldType,cfg);

      Ext.apply(item.listeners, {
        keypress: function (field, e) {
          console.log("keypress");
        },

        specialkey: function (field, e) {
          if (
            e.getKey() == e.ESC &&
            item.currentContext &&
            item.currentContext.action
          ) {
            item.currentContext.action(null, "ACCEPT");
          }
          if (
            e.getKey() === e.ENTER &&
            item.currentContext &&
            item.currentContext.onEnter
          ) {
            item.currentContext.onEnter(field);
          }
        },

        blur: function () {
          afterField(item);
        },

        focus: function () {
          beforeField(item);
          if (item.currentContext) {
            item.currentContext.lastFocusField = item;
          }
        },

        // textfield doesnt have a tooltip option
        // so we need to do it ourselves...
        render: function (c) {
          if (c.tooltip) {
            Ext.QuickTips.register({
              target: c.getEl(),
              text: c.tooltip
            });
          }
        }
      });
      break;

    default:
      console.log("Unable to generate widget type : " + d.widget.type);
      alert("Unable to generate widget type : " + d.widget.type);
      break;
  }


  if (!item) {
    console.log("Unable to generate widget type : " + d.widget.type);
  } else {
    if (item.$className) {
      item.disableField();
    } else {
      switch (item.xtype) {
        case "button":
          item.disabled = true;
          break;
        default:
          item.readOnly = true;
          break;
      }
    }
  }

  return item;
}

function createHLine(lvl, d, miny, currentApplication) {
  var w;

  if (d.gridWidth) {
    w = xMultiplier * (0 + d.gridWidth);
  } else {
    w = 780;
  }

  var html = "<hr />";
  if (d.doubleLine) {
    html = '<hr class="double"/>';
  }

  return new Ext.form.Label({
    flex: 1,
    x: d.posX * xMultiplier,
    y: d.posY * yMultiplier,
    width: w, //xMultiplier*d.gridWidth,
    html: html
  });
}

/*
function generateModel(d,cnt) {
var a;

var modelName="TableModel"+cnt;

//fld.flex=d.items[a].widget.width;

Ext.define(modelName, {
            extend: 'Ext.data.Model',
        });
console


return modelName;
}
*/

function generateStore(d, cnt) {
  var flds = [];
  for (a = 0; a < d.items.length; a++) {
    //var fld={};
    //fld.name=d.items[a].colName;
    flds.push(d.items[a].colName);
  }
  var storeConfig = {
    fields: flds
  };
  var store = Ext.create("Ext.data.ArrayStore", storeConfig);
  store.createNewRow = function (arr) {
    var flds = {};
    for (a = 0; a < d.items.length; a++) {
      flds[d.items[a].colName] = arr.vs[0].v[a];
    }
    return flds;
  };
  return store;
}

function generateColumns(d, cnt) {
  var flds = [];
  for (a = 0; a < d.items.length; a++) {
    var fld = {};
    fld.dataIndex = d.items[a].colName;
    //fld.name=d.items[a].colName;
    fld.colName = d.items[a].colName;
    fld.fieldId = d.items[a].fieldId;
    fld.sqlTabName = d.items[a].sqlTabName;

    if (d.items[a].text) {
      fld.header = d.items[a].text;
    }

     if (d.items[a].header) {
      fld.header = d.items[a].header;
    }


    if (d.items[a].widget) {
      var w = d.items[a].widget.width;
      if (w < 3) {
        fld.width = 5 * xMultiplier;
      } else {
        fld.width = (w + 2) * xMultiplier;
      }
    }

    flds.push(fld);
  }

  return flds;
}

function findTable(currentApplication, screenRecord) {
  screenRecord = screenRecord.name.replace(".*", "");
  var res =
    currentApplication.currentWindow.activeForm.query("[ScreenRecordName]");
  if (res && res.length) {
    return res[0];
  }
  return null;
}

var crTableCnt = 0;
function createTable(lvl, d, miny, currentApplication) {
  crTableCnt++;
  var height = null;
  if (d.pageSize) {
    height = (d.pageSize + 1) * yMultiplier;
  }

  var store = generateStore(d, crTableCnt);

  var row;
  var col;
  var fakeData = [];

  for (row = 0; row < d.pageSize; row++) {
    var dt = {};
    for (col = 0; col < d.items.length; col++) {
      dt[d.items[col].colName] = "";
    }
    fakeData.push(dt);
  }
  store.fakeData = fakeData;
  store.loadData(fakeData, false);

  var x = generateColumns(d, crTableCnt);

  var grid = Ext.create("Ext.grid.Panel", {
    store: store,
    viewConfig: {
      markDirty: false
    },
    columns: generateColumns(d, crTableCnt),
    minHeight: height,
    height: d.pageSize * yMultiplier,
    //width: 780
    //minWidth:780,
  });

  grid.ScreenRecordName = d.tabName;

  /*
var grid=Ext.create('Ext.grid.Panel', {
    			title: d.text,
    			minHeight:height,
			minWidth:780,
			flex:1,
    			//store: store,
    			columns: generateColumns(d, crTableCnt)
});
*/
// Can we not just return the grid ?

  return {
    xtype: "container",
    height: height,
    //width:780,
    items: [grid]
  };

  /*
 return new Ext.form.Label({
                flex:1,
		x:xMultiplier,
		width:780,
                html:'<hr />'
                });
*/

  /*
	return new Ext.panel.Panel({
		flex:1,
		width:780, //xMultiplier*d.gridWidth,
		html:'<hr />'});
*/
}

function createWidget(lvl, d, miny, currentApplication) {
  if (d == null) return null;
  s = "";
  var a;
  for (a = 0; a < lvl; a++) s += "   ";
  console.log(s + "create " + d.type);
  switch (d.type) {
    case "Label":
      return createLabel(lvl, d, miny, currentApplication);
    case "FormField":
      return createFormField(lvl, d, miny, currentApplication);
    case "VBox":
      return createVBox(lvl, d, miny, currentApplication);

    case "Screen":
    case "Grid":
      return createGrid(lvl, d, miny, currentApplication);

    case "HLine":
      return createHLine(lvl, d, miny, currentApplication);
    case "Table":
      return createTable(lvl, d, miny, currentApplication);

    default:
      console.log("Unhandled widget: " + d.type);
      return null;
  }
}

function createWidgets(lvl, d, miny, currentApplication) {
  var items = [];
  var itemCnt;

  for (itemCnt = 0; itemCnt < d.length; itemCnt++) {
    var item;
    item = createWidget(lvl + 1, d[itemCnt], miny, currentApplication);
    if (item != null) {
      items.push(item);
    }
  }

  return items;
}

function getPosMin(d) {
  var a;
  var miny = 1000;
  for (a = 0; a < d.items.length; a++) {
    if (d.items[a].posY < miny) {
      miny = d.items[a].posY;
    }

    if (d.items[a].items) {
      if (getPosMin(d.items[a].items) < miny) {
        miny = d.items[a].posY;
      }
    }
  }
  return miny;
}

/*
function fixPosMin(d,miny) {
for (a=0;a<d.items.length;a++) {
	d.items[a].posY-=miny;
	if (d.items[a].items) {
		fixPosMin(d.items[a].items,miny);
	}
}
}
*/

function createGrid(lvl, d, miny, currentApplication) {
  if (lvl) {
    miny = getPosMin(d);
  } else {
    miny = 0;
  }
  console.log("miny=" + miny);

  var items = createWidgets(lvl + 1, d.items, miny, currentApplication);
  var frm = {
    xtype: "container",
    layout: "absolute",
    flex: 1,
    margin: 10,
    items: items,
    width: asInt(d.width) * xMultiplier,
    height: asInt(d.height) * yMultiplier,
  };

  return frm;
}

function createVBox(lvl, d, miny, currentApplication) {
  var items = createWidgets(lvl + 1, d.items, miny, currentApplication);
  var i;
  var minWidth=-1;
  var minHeight=-1;
  var height=0;
  // Setting flex on this will cause all the items
  // to have the same height :(
  for (i = 0; i < items.length; i++) {

    delete items[i].flex;

    if (items[i].height===undefined) {
      //items[i].flex=1;
    }    

    if (items[i].width>minWidth) {
      minWidth = items[i].width;
    }
  height+=items[i].height;


    
  }

  var cfg= {
    xtype: "container",
    layout: { type: "vbox", align: "stretch" },
    items: items,
    height: height,
  };
  if (minWidth>0) {
    cfg.width=minWidth;
  }


  for (i = 0; i < items.length; i++) {
    if (items[i].width===undefined) {
      items[i].width = cfg.width;
    }
  }
  return cfg;
}

function fieldsValid(fieldList, mode) {
  var a;
  for (a = 0; a < fieldList.length; a++) {
    if (!fieldList[a].isFormFieldValid(fieldList[a], mode)) {
      return false;
    }
  }
  return true;
}

function createForm(d, frmName, currentApplication) {
  //d=Data

  var str = Base64.decode(d);
  //console.log("Form:");
  //console.log(str);
  var frmDefinition;
  try {
  
  frmDefinition= JSON.parse(str);
  } catch (e) {
    console.log("Unable to parse form definition JSON:"+e);
    console.log(str);
    alert("Unable to parse form definition JSON:"+e);
    return null;
  }

  if (!frmDefinition.layout) {
    console.log("No layout!");
    return null;
  }
  if (!Ext.isArray(frmDefinition.layout)) {
    console.log("layout should be an array!");
    return null;
  }

  var scr;
  var screens = [];
  for (scr = 0; scr < frmDefinition.layout.length; scr++) {
    var screen;
    miny = 0;

    screen = createWidget(
      0,
      frmDefinition.layout[scr],
      miny,
      currentApplication
    );
    if (screen != null) {
      // Debug the source values
   
      
      // Safe assignment with fallback values
      var layoutWidth = (screen.width+20)/xMultiplier;
      var layoutHeight = (screen.height+20)/  yMultiplier;
      
      if (layoutWidth === undefined || layoutWidth === null || isNaN(layoutWidth)) {
        console.warn('Layout width is invalid:', layoutWidth, 'defaulting to 600');
        layoutWidth = 600 / xMultiplier; // Default to 600px
      }
      
      if (layoutHeight === undefined || layoutHeight === null || isNaN(layoutHeight)) {
        console.warn('Layout height is invalid:', layoutHeight, 'defaulting to 400');
        layoutHeight = 400 / yMultiplier; // Default to 400px
      }
      
      screen.width = layoutWidth * xMultiplier;
      screen.height = layoutHeight * yMultiplier;
      
      console.log('Final screen dimensions - width:', screen.width, 'height:', screen.height);
      screens.push(screen);
    }

    screen.title = " ";

    if (frmDefinition.layout[scr].title) {
      screen.title = frmDefinition.layout[scr].title;
    }
  }

  var rval = null;
  // if we have more that one layout - put them in a tabpanel..
  if (screens.length > 1) {
    console.log("Its a tabpanel");
    rval = {
      xtype: "tabpanel",
      items: screens
    };
  } else {
    console.log("Its not a tabpanel");
    rval = screens[0];
    rval.cls = "screen";
  }

  rval.A4GL_name = frmDefinition.name;
  rval.Records = {};

  Ext.Array.each(frmDefinition.Records, function (rec) {
    rval.Records[rec.tabName] = rec.items;
  });

  chkItm=function(itm, path) {
    if (!itm)  {
      console.log("NULL item at path:", path);
      return;
    }
    if (itm.items) {
      if (itm.items.items)  {
        console.log("Rendered item at path:", path);
        Ext.Array.each(itm.items.items, function (it2, index) {
          chkItm(it2, path + '.items.items[' + index + ']');
        });
      } else {
        Ext.Array.each(itm.items, function (it2, index) {
          chkItm(it2, path + '.items[' + index + ']');
        });
      }
    }
    if (itm.width !== undefined && isNaN(itm.width)) {
      console.warn("Width NaN for item at path:", path, "xtype:", itm.xtype, "item:", itm);
    }
    if (itm.height !== undefined && isNaN(itm.height)) {
      console.warn("Height NaN for item at path:", path, "xtype:", itm.xtype, "item:", itm);
    }
    if ("flex" in itm && itm.flex === undefined) {
      console.warn("Flex is undefined for item at path:", path, "xtype:", itm.xtype);
    }
  };

  console.log("Checking for NaN dimensions...");
  chkItm(rval, 'rval');
  console.log("Check completed");
  console.dir(rval);
  return rval;
}
