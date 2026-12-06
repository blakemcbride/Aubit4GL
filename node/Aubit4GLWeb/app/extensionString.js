"use strict";

Ext.define('Aubit4GLWeb.extensionString', {
    statics: {
        contains: function (n, y) {
            if (n.indexOf( y) !== -1)
                return true;
            return false;
        },
        padLeft: function (n, num, ch) {
            if (ch === void 0) { ch = " "; }
            while (n.length < num) {
                n = ch + n;
            }
            return n;
        },
        trimStart: function (n) {
            while (n.length > 0) {
                if (n.charCodeAt(0) === 32) {
                    n = n.substr(1);
                    continue;
                }
                break;
            }
            return n;
        },
        roundIt: function (value, decimals, mode) {
    		return Number(Math.round(value+'e'+decimals)+'e-'+decimals);
        }
    }
});