"use strict";

Ext.define('Aubit4GLWeb.FGLConstruct', {
    statics: {
	contains: function(str, find) {
		return str.indexOf(find)>=0;
	},
	decode_datatype: function(sqlType) {
		if (sqlType.indexOf("VARCHAR")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_VCHAR;
		}
		if (sqlType.indexOf("NCHAR")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NCHAR;
		}
		if (sqlType.indexOf("CHAR")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_CHAR;
		}
		if (sqlType.indexOf("SMALLINT")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMINT;
		}
		if (sqlType.indexOf("INTEGER")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT;
		}
		if (sqlType.indexOf("FLOAT")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_FLOAT;
		}
		if (sqlType.indexOf("SMALLFLOAT")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMFLOAT;
		}
		if (sqlType.indexOf("DECIMAL")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DECIMAL;
		}
		if (sqlType.indexOf("SERIAL")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL;
		}
		if (sqlType.indexOf("DATETIME")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME;
		}
		if (sqlType.indexOf("DATE")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DATE;
		}
		if (sqlType.indexOf("MONEY")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_MONEY;
		}
		if (sqlType.indexOf("BYTE")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_BYTE;
		}
		if (sqlType.indexOf("TEXT")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_TEXT;
		}
		if (sqlType.indexOf("INTERVAL")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INTERVAL;
		}
		if (sqlType.indexOf("INT8")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT8;
		}
		if (sqlType.indexOf("SERIAL8")>-1) {
        		return Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT8;
		}
		throw "Unknown SqlType "+sqlType;
	}, 
	decode_datatype_length: function(sqlType) {
		var brckt;
		var dec;
		brckt=sqlType.indexOf("(");
		if (brckt!=-1) {
			brckt=sqlType.substr(brckt+1).replace(")","");
			dec=brckt.split(",");
		}
		
		switch (Aubit4GLWeb.FGLConstruct.decode_datatype(sqlType)) {
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMINT: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_FLOAT:
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMFLOAT: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT8: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL8: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DATE: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_BYTE: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_TEXT: 
				return 0;

        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_CHAR: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_VCHAR: 
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NCHAR: 
				return parseInt(brckt,10);

        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME: 
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"DAY TO DAY")) { return 0x33;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"DAY TO FRACTION")) { return 0x38;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"DAY TO HOUR")) { return 0x34;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"DAY TO MINUTE")) { return 0x35;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"DAY TO SECOND")) { return 0x36;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"HOUR TO FRACTION")) { return 0x48;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"HOUR TO HOUR")) { return 0x44;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"HOUR TO MINUTE")) { return 0x45;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"HOUR TO SECOND")) { return 0x46;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MINUTE TO FRACTION")) { return 0x58;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MINUTE TO MINUTE")) { return 0x55;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MINUTE TO SECOND")) { return 0x56;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MONTH TO DAY")) { return 0x23;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MONTH TO FRACTION")) { return 0x28;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MONTH TO HOUR")) { return 0x24;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MONTH TO MINUTE")) { return 0x25;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MONTH TO MONTH")) { return 0x22;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"MONTH TO SECOND")) { return 0x26;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"SECOND TO FRACTION")) { return 0x68;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"SECOND TO SECOND")) { return 0x66;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO DAY")) { return 0x13;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO FRACTION")) { return 0x18;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO HOUR")) { return 0x14;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO MINUTE")) { return 0x15;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO MONTH")) { return 0x12;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO SECOND")) { return 0x16;}
				if (Aubit4GLWeb.FGLConstruct.contains(sqlType,"YEAR TO YEAR")) { return 0x11;}
				return 0;

        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INTERVAL: 
				return 0;

        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DECIMAL:
				return dec[0]*16+dec[1];
        		case  Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_MONEY:
				return dec[0]*16+dec[1];
		}
	}, 
        getConstructString: function (colName, val, dtype, dtype_size) {
            //int a;
            var quote = "";
            var allow_range_character = true;
            var colname;
            allow_range_character = true;
            var inc_quotes = 0;

            if (val === null || val.trim() === "") {
                return ""; // Ignore it !
            }

            if (dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_CHAR || dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NCHAR || dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_VCHAR)
                inc_quotes = 1;
            if (dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DATE)
                inc_quotes = 2;
            if (dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME)
                inc_quotes = 3;
            if (dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INTERVAL)
                inc_quotes = 4;

            if (inc_quotes > 0) {
                quote = "'";
            }

            colname = colName;
            if (Ext.String.startsWith(colname, ".")) {
                colname = colname.substring(1);
            }


            if (inc_quotes === 3 || inc_quotes === 4) {
                if (dtype === Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME) {
                    var p;
                    var a;
                    // DATETIME RANGE KLUDGE
                    // one problem we have is if we have a datetime - and a range
                    //
                    // Lets figure out how long out datetime should be
                    // Quick and dirty way is to measure the length of
                    // a 'CURRENT' with the same dimensions...

                    p = Ext.String.format(Aubit4GLWeb.FGLUtils.formatForDatetime(dtype_size >> 4, dtype_size & 15), null);

                    if (Aubit4GLWeb.extensionString.contains(p,":")) {
                        // Darn - it contains a ':' - so we cant use this as a range character
                        allow_range_character = false;
                    }
                    else  {
                        allow_range_character = true;
                    }
                    a = p.length;


                    if (allow_range_character === false) {
                        // Special case - imagine HH:MM  to HH:MM
                        // We can use the specific size to check for HH:MM:HH:MM

                        if (val.length > a) {
                            // its a candidate..
                            if (val.substring(a) === ":") {
                                val = val.substring(0, a - 1) + ".." + val.substring(a + 1);
                            }
                        }
                    }
                }

            }




            var entries = val.split("|");

            var srch;

            srch = [];

            for (var a1 = 0; a1 < entries.length; a1++) {
                var v_e = entries[a1];

                var v;
                v = v_e.trim();


                if (v === "=" || v === "=''") {
                    srch.push("is null");
                    continue;
                }

                if (v === "!=" || v === "<>" || v === "<>''" || v === "!=''") {
                    srch.push(colname + " is not null");
                    continue;
                }

                if (Ext.String.startsWith(v, "..")) { // We allow ..X and X.. to be <=X and >=X
                    v = "<=" + val.substring(2);
                }

                if (Ext.String.startsWith(v, ":")) {
                    // We allow ..X and X.. to be <=X and >=X      
                    v = "<=" + val.substring(2);
                }

                if (Ext.String.endsWith(v, "..")) { // We allow ..X and X.. to be <=X and >=X
                    v = ">=" + val.substring(2);
                }

                if (Ext.String.endsWith(v, ":")) {
                    // We allow ..X and X.. to be <=X and >=X      
                    v = ">=" + val.substring(2);
                }



                if (Aubit4GLWeb.extensionString.contains(v,"..")) {

                    var range = v.split("..");
                    if (range.length !== 2) {
                        return null;
                    }
                    else  {
                        if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, range[0]))
                            return null;
                        if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, range[1]))
                            return null;
                        srch.push(colname + " between " + Aubit4GLWeb.FGLConstruct.quoteEscape(range[0], quote) + " and " + Aubit4GLWeb.FGLConstruct.quoteEscape(range[1], quote));
			continue;
                    }
                }

                if (allow_range_character && Aubit4GLWeb.extensionString.contains(v,":")) {

                    var range1 = v.split(":");
                    if (range1.length !== 2) {
                        return null;
                    }
                    else  {
                        if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, range1[0]))
                            return null;
                        if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, range1[1]))
                            return null;
                        srch.push(colname + " between " + Aubit4GLWeb.FGLConstruct.quoteEscape(range1[0], quote) + " and " + Aubit4GLWeb.FGLConstruct.quoteEscape(range1[1], quote));
			continue;
                    }

                }


                if (Ext.String.startsWith(v, ">=")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(2))) {
                        return null;
                    }
                    srch.push(colname + ">=" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(2), quote));
			continue;
                }

                if (Ext.String.startsWith(v, "<=")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(2))) {
                        return null;
                    }
                    srch.push(colname + "<=" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(2), quote));
			continue;
                }

                if (Ext.String.startsWith(v, "<>") || Ext.String.startsWith(v, "!=")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(2))) {
                        return null;
                    }

                    srch.push(colname + "!=" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(2), quote));
			continue;
                }

                if (Ext.String.startsWith(v, "==")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(2))) {
                        return null;
                    }

                    srch.push(colname + "=" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(2), quote));
			continue;
                }

                if (Ext.String.startsWith(v, "=")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(1))) {
                        return null;
                    }
                    srch.push(colname + "=" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(1), quote));
			continue;
                }

                if (Ext.String.startsWith(v, ">")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(1))) {
                        return null;
                    }
                    else  {
                        srch.push(colname + ">" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(1), quote));
			continue;

                    }
                }
                if (Ext.String.startsWith(v, "<")) {
                    if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v.substring(1))) {
                        return null;
                    }
                    else  {
                        srch.push(colname + "<" + Aubit4GLWeb.FGLConstruct.quoteEscape(v.substring(1), quote));
			continue;
                    }
                }


                // Drop through to an "=" ...
                if (!Aubit4GLWeb.FGLConstruct.isConstructValueValid(dtype, dtype_size, v)) {
                    return null;
                }
                else  {
                    srch.push(colname + "=" + Aubit4GLWeb.FGLConstruct.quoteEscape(v, quote));
			continue;
                }
            }

            if (srch.length === 0)
                return "";
            if (srch.length === 1)
                return srch[0];
            var rval = "";

            for (var a11 = 0; a11 < srch.length; a11++) {
                var s = srch[a11];
                if (rval === "")
                    rval = "(" + s + ")";
                else 
                    rval += " OR (" + s + ")";
            }
            return rval;

        },
        quoteEscape: function (p, quote) {
            if (quote === null || quote === "") {
                return p;
            }

            if (quote === "'") {
                return quote + p.replace( "'", "\\'") + quote;
            }
            else  {
                throw "Invalid quote character";
            }

        },
        isConstructValueValid: function (dtype, dtype_size, p) {
            return Aubit4GLWeb.FGLUtils.isValidForType(dtype, p, null, dtype_size);
        }
    }
});
