"use strict";

Ext.define('Aubit4GLWeb.Convert', {
    statics: {
	tryParseInt: function(value,obj) {
		var val=parseInt(value);
		if (!isNaN(val)) {
			obj.v=val;
			return true;
		}
		return false;
	},
	tryParseFloat: function(value,obj) {
		var val=parseFloat(value);
		if (!isNaN(val)) {
			obj.v=val;
			return true;
		}
		return false;
	},
        toDecimal: function (value) {
            return parseFloat(value);
        },
        toInt32: function (d) {
            return parseInt(d.toString(),10);
        },
        toInt32$1: function (l) {
            return parseInt(l.toString());
        },
        toDouble: function (l) {
		return parseFloat(l);
        },
        toDateTime: function (l, fmt) {
            return Ext.Date.parse(l, fmt,true);

        }
    }
});