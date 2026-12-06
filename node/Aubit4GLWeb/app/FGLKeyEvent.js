"use strict";

Ext.define('Aubit4GLWeb.FGLKeyEvent', {
    keyId: null,
    iD: 0,
    constructor: function (Key, ID) {
        this.keyId = Key;
        this.iD = ID;
    },
    isKey: function (key) {
        // @todo  Add tests for numeric Key IDs..
        if (this.keyId === key)
            return true;
        return false;
    }
});