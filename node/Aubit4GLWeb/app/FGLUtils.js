"use strict";

Ext.define('Aubit4GLWeb.FGLUtils', {
    statics: {
        _dbdate: "MDY4/",
	toCharArray: function(s) {
		var rval=[];
		var a;
		for (a=0;a<s.length;a++) {
			rval.push(s.charCodeAt(a));
		}
		return rval;
	},
        getDBDATE: function () {
            return Aubit4GLWeb.FGLUtils._dbdate;
        },
        setDBDATE: function (value) {
            Aubit4GLWeb.FGLUtils._dbdate = value;
        },
        geta4gl_convfmts_ui_decfmt_decsep: function () {
            return 46;
        },
        geta4gl_convfmts_ui_decfmt_thsep: function () {
            return 44;
        },
        getDBDATEFormat_dotnet: function () {


            switch (Aubit4GLWeb.FGLUtils._dbdate.toUpperCase()) {
                case "DMY4/": 
                    return "d/m/Y";
                case "DMY": 
                    return "d/m/Y";
                case "DMY2": 
                    return "d/m/y";
                case "DMY2/": 
                    return "d/m/y";
                case "MDY4/": 
                    return "m/d/Y";
                case "MDY4": 
                    return "m/d/Y";
                case "MDY2": 
                    return "m/d/y";
                case "MDY2/": 
                    return "m/d/y";
                default: 
                    throw "Unhandled 4GL DBDATE format";
            }
        },
        getDBDATEFormat_fgl: function () {

            switch (Aubit4GLWeb.FGLUtils._dbdate) {
                case "DMY4/": 
                    return "dd/mm/yyyy";
                case "DMY": 
                    return "dd/mm/yyyy";
                case "DMY2": 
                    return "dd/mm/yy";
                case "DMY2/": 
                    return "dd/mm/yy";
                case "MDY4/": 
                    return "mm/dd/yyyy";
                case "MDY4": 
                    return "mm/dd/yyyy";
                case "MDY2": 
                    return "mm/dd/yy";
                case "MDY2/": 
                    return "mm/dd/yy";
                default: 
                    throw "Unhandled 4GL DBDATE format";
            }
        },
        splitConfig: function (s) {
            var inbrace = false;
            var last_a = 0;
            var d = [];
            s += " ";
            for (var a = 0; a < s.length; a++) {

                if ((s.charCodeAt(a) === 32 || a === s.length - 1) && inbrace === false) {
                    var n;
                    n = s.substring(last_a, a - last_a);
                    if (n.trim() !== "") {
                        var n2;
                        n2 = n.trim();
                        if (Ext.String.startsWith(n2, "{") && Ext.String.endsWith(n2, "}")) {
                            n2 = n2.substring(1, n2.length - 2);
                        }
                        d.push(n2);
                    }
                    last_a = a;
                }

                if (s.charCodeAt(a) === 123 && !inbrace) {
                    inbrace = true;
                }
                if (s.charCodeAt(a) === 125 && inbrace) {
                    inbrace = false;
                }

            }

            return d;
        },
        getKeyCodeFromKeyName: function (keyname) {

            if (keyname === null) {
                return -1;
            }

            var txt = keyname;

            switch (keyname.toUpperCase()) {
                case "F1": 
                    txt = "3000";
                    break;
                case "F2": 
                    txt = "3001";
                    break;
                case "F3": 
                    txt = "3002";
                    break;
                case "F4": 
                    txt = "3003";
                    break;
                case "F5": 
                    txt = "3004";
                    break;
                case "F6": 
                    txt = "3005";
                    break;
                case "F7": 
                    txt = "3006";
                    break;
                case "F8": 
                    txt = "3007";
                    break;
                case "F9": 
                    txt = "3008";
                    break;
                case "F10": 
                    txt = "3009";
                    break;
                case "F11": 
                    txt = "3010";
                    break;
                case "F12": 
                    txt = "3011";
                    break;
                case "F13": 
                    txt = "3012";
                    break;
                case "F14": 
                    txt = "3013";
                    break;
                case "F15": 
                    txt = "3014";
                    break;
                case "F16": 
                    txt = "3015";
                    break;
                case "F17": 
                    txt = "3016";
                    break;
                case "F18": 
                    txt = "3017";
                    break;
                case "F19": 
                    txt = "3018";
                    break;
                case "F20": 
                    txt = "3019";
                    break;
                case "F21": 
                    txt = "3020";
                    break;
                case "F22": 
                    txt = "3021";
                    break;
                case "F23": 
                    txt = "3022";
                    break;
                case "F24": 
                    txt = "3023";
                    break;
                case "F25": 
                    txt = "3024";
                    break;
                case "F26": 
                    txt = "3025";
                    break;
                case "F27": 
                    txt = "3026";
                    break;
                case "F28": 
                    txt = "3027";
                    break;
                case "F29": 
                    txt = "3028";
                    break;
                case "F30": 
                    txt = "3029";
                    break;
                case "F31": 
                    txt = "3030";
                    break;
                case "F32": 
                    txt = "3031";
                    break;
                case "UP": 
                    txt = "2000";
                    break;
                case "DOWN": 
                    txt = "2001";
                    break;
                case "LEFT": 
                    txt = "2002";
                    break;
                case "RIGHT": 
                    txt = "2003";
                    break;
                case "HELP": 
                    txt = "2008";
                    break;
                case "PREVPAGE": 
                    txt = "2006";
                    break;
                case "ACCEPT": 
                    txt = "2016";
                    break;
                case "INTERRUPT": 
                    txt = "2011";
                    break;
                case "ESC": 
                    txt = "27";
                    break;
                case "ESCAPE": 
                    txt = "27";
                    break;
                case "CONTROL-A": 
                    txt = "1";
                    break;
                case "CONTROL-B": 
                    txt = "2";
                    break;
                case "CONTROL-C": 
                    txt = "3";
                    break;
                case "CONTROL-D": 
                    txt = "4";
                    break;
                case "CONTROL-E": 
                    txt = "5";
                    break;
                case "CONTROL-F": 
                    txt = "6";
                    break;
                case "CONTROL-G": 
                    txt = "7";
                    break;
                case "CONTROL-H": 
                    txt = "8";
                    break;
                case "CONTROL-I": 
                    txt = "9";
                    break;
                case "CONTROL-J": 
                    txt = "10";
                    break;
                case "CONTROL-K": 
                    txt = "11";
                    break;
                case "CONTROL-L": 
                    txt = "12";
                    break;
                case "CONTROL-M": 
                    txt = "13";
                    break;
                case "CONTROL-N": 
                    txt = "14";
                    break;
                case "CONTROL-O": 
                    txt = "15";
                    break;
                case "CONTROL-P": 
                    txt = "16";
                    break;
                case "CONTROL-Q": 
                    txt = "17";
                    break;
                case "CONTROL-R": 
                    txt = "18";
                    break;
                case "CONTROL-S": 
                    txt = "19";
                    break;
                case "CONTROL-T": 
                    txt = "20";
                    break;
                case "CONTROL-U": 
                    txt = "21";
                    break;
                case "CONTROL-V": 
                    txt = "22";
                    break;
                case "CONTROL-W": 
                    txt = "23";
                    break;
                case "CONTROL-X": 
                    txt = "24";
                    break;
                case "CONTROL-Y": 
                    txt = "25";
                    break;
                case "CONTROL-Z": 
                    txt = "26";
                    break;
            }


	    var val= parseInt(txt,10);
	    if (val!=NaN) {
		return val;
	    }
	    return -1;
        },
        fglFormatToDotNetFormat: function (s) {
            switch (s) {
                case "dd/mm/yy": 
                    return "d/M/y";
                case "dd/mm/yyyy": 
                    return "d/M/Y";
                case "mm/dd/yyyy": 
                    return "m/d/Y";
                case "mm/dd/yy": 
                    return "m/d/y";
                default: 
                    throw "Unhandled 4GL date format";
            }

        },
        formatForDatetime: function (from, to) {
            switch (from) {
                case 1: 
                    return Aubit4GLWeb.FGLUtils.formatForDatetimeFromYear(to);
                case 2: 
                    return Aubit4GLWeb.FGLUtils.formatForDatetimeFromMonth(to);
                case 3: 
                    return Aubit4GLWeb.FGLUtils.formatForDatetimeFromDay(to);
                case 4: 
                    return Aubit4GLWeb.FGLUtils.formatForDatetimeFromHour(to);
                case 5: 
                    return Aubit4GLWeb.FGLUtils.formatForDatetimeFromMinute(to);
                case 6: 
                    return Aubit4GLWeb.FGLUtils.formatForDatetimeFromSecond(to);
            }
            return "";

        },
        formatForDatetimeFromSecond: function (to) {
            return "s.f";
        },
        formatForDatetimeFromMinute: function (to) {
            switch (to) {
                case 5: 
                    return "m";
                case 6: 
                    return "m s.f";
            }

            throw "Invalid Datetime qualifier";
        },
        formatForDatetimeFromHour: function (to) {
            switch (to) {
                case 4: 
                    return "hh";
                case 5: 
                    return "hh:mm";
                case 6: 
                    return "hh:mm:ss.f";
            }

            throw "Invalid Datetime qualifier";

        },
        formatForDatetimeFromDay: function (to) {
            switch (to) {
                case 3: 
                    return "dd";
                case 4: 
                    return "dd hh";
                case 5: 
                    return "dd hh:mm";
                case 6: 
                    return "dd hh:mm:ss.f";
            }

            throw "Invalid Datetime qualifier";

        },
        formatForDatetimeFromMonth: function (to) {
            switch (to) {
                case 2: 
                    return "MM";
                case 3: 
                    return "MM-dd";
                case 4: 
                    return "MM-dd hh";
                case 5: 
                    return "MM-dd hh:mm";
                case 6: 
                    return "MM-dd hh:mm:ss.f";
            }

            throw "Invalid Datetime qualifier";

        },
        formatForDatetimeFromYear: function (to) {
            switch (to) {
                case 1: 
                    return "yyyy";
                case 2: 
                    return "yyyy-MM";
                case 3: 
                    return "yyyy-MM-dd";
                case 4: 
                    return "yyyy-MM-dd hh";
                case 5: 
                    return "yyyy-MM-dd hh:mm";
                case 6: 
                    return "yyyy-MM-dd hh:mm:ss.f";
            }

            throw "Invalid Datetime qualifier";
        },
        isValidForType: function (datatype, value, format, dtypeLength) {

            //NumberStyles style = NumberStyles.Any;

            if (value === null)
                return true;
            if (value.trim() === "")
                return true;

            switch (datatype) {
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_TEXT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NULL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_BYTE: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_VCHAR: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NCHAR: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_CHAR: 
                    return true;

                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INTERVAL: 
                    return true;

                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME: 
                    {
                        var dt=Ext.Date.parse(value, Aubit4GLWeb.FGLUtils.formatForDatetime(dtypeLength >> 4, dtypeLength & 15));
                        return dt!=null;
                    }

                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DECIMAL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_MONEY: 
                    {
                        var digits;
                        var decimals;
                        var int_part;
                        var d = { };


                        if (Aubit4GLWeb.Convert.tryParseFloat(value,  d)) {
                            if (format != null && format.length > 0) {
                                var s = Aubit4GLWeb.FGLUsing.a4GL_func_using(format, value, datatype);
                                if (s.substring(1, 1) === "*")
                                    return false;
                                if (s === null)
                                    return false;
                                if (s.trim().length === 0)
                                    return false;
                            }
                            if (dtypeLength > 0) {
                                decimals = dtypeLength & 65535;
                                digits = dtypeLength >> 16;
                                int_part = digits - decimals;
                                var n = { v : Aubit4GLWeb.Convert.toInt32(d.v) };
                                if (n.v.toString().length > int_part) {
                                    return false;
                                }
                            }

                            return true;
                        }
                        else  {
                            return false;
                        }
                    }
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_FLOAT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMFLOAT: 
                    {
                        var d1 = { };
                        if (Aubit4GLWeb.Convert.tryParseFloat(value, d1)) {
                            if (format != null && format.length > 0) {
                                var s1 = Aubit4GLWeb.FGLUsing.a4GL_func_using(format, value, datatype);
                                if (s1.substring(1, 1) === "*")
                                    return false;
                                if (s1 === null)
                                    return false;
                                if (s1.trim().length === 0)
                                    return false;
                            }

                            return true;
                        }
                        else  {
                            return false;
                        }
                    }
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DATE: 
                    {
                        var dt1 = { };
                        var ok = false;
                        try {
                            if (format != null) {
                                dt1.v = Aubit4GLWeb.FGLUtils.getDate$1(value, Aubit4GLWeb.FGLUtils.fglFormatToDotNetFormat(format));
                                ok = true;
                            }
                            else  {
                                dt1.v = Aubit4GLWeb.FGLUtils.getDate(value);
                                ok = true;
                            }
                        }
                        catch (err) {
				ok=false;
                        }

			if (value && !dt1.v) {
				ok=false;
			}
                        if (ok) {
                            return true;
                        }
                        else  {
                            return false;
                        }
                    }
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT: 
                    {
                        var n1 = { };
                        if (Aubit4GLWeb.Convert.tryParseInt(value, n1)) {
                            if (format != null && format.length > 0) {
                                var s11 = Aubit4GLWeb.FGLUsing.a4GL_func_using(format, value, datatype);
                                if (s11.substring(1, 1) === "*")
                                    return false;
                                if (s11 === null)
                                    return false;
                                if (s11.trim().length === 0)
                                    return false;
                            }
                            return true;
                        }
                        else  {
                            return false;
                        }
                    }
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL8: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT8: 
                    {
                        var n11 = { };
                        if (Aubit4GLWeb.Convert.tryParseInt(value, n11)) {

                            if (format != null && format.length > 0) {
                                var s1 = Aubit4GLWeb.FGLUsing.a4GL_func_using(format, value, datatype);
                                if (s1.substring(1, 1) === "*")
                                    return false;
                                if (s1 === null)
                                    return false;
                                if (s1.trim().length === 0)
                                    return false;
                            }
                            return true;
                        }
                        else  {
                            return false;
                        }

                    }
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMINT: 
                    {
                        var n1 = { };
                        if (Aubit4GLWeb.Convert.tryParseInt(value, n1)) {
                            if (format != null && format.length > 0) {
                                var s11 = Aubit4GLWeb.FGLUsing.a4GL_func_using(format, value, datatype);
                                if (s11.substring(1, 1) === "*")
                                    return false;
                                if (s11 === null)
                                    return false;
                                if (s11.trim().length === 0)
                                    return false;
                            }
                            return true;
                        }
                        else  {
                            return false;
                        }
                    }
                default: 
                    throw "Datatype field checking not handled for " ;
            }

        },
        getDate: function (s) {
            var t;
	var orig_s=s;
            var arr_mdy;
            var sep = "";
            arr_mdy = null;


            //   minhaData.ToString("dd/MM/yyyy");

            if (Aubit4GLWeb.extensionString.contains(s,"/")) {
                arr_mdy = s.split("/");
                sep = "/";
            }
            if (Aubit4GLWeb.extensionString.contains(s,"-")) {
                arr_mdy = s.split("-");
                sep = "-";
            }

            if (sep === "") {
                if (s.length === 6) {
                    s = s.substring(0, 2) + "/" + s.substring(2, 2) + "/" + s.substring(4, 2);
                }
                else  {
                    s = s.substring(0, 2) + "/" + s.substring(2, 2) + "/" + s.substring(4, 4);
                }
                arr_mdy = s.split("/");
                sep = "/";

            }
            try {
                if (arr_mdy[0].length === 1)
                    arr_mdy[0] = "0" + arr_mdy[0];
                if (arr_mdy[1].length === 1)
                    arr_mdy[1] = "0" + arr_mdy[1];
                if (Aubit4GLWeb.extensionString.contains(Aubit4GLWeb.FGLUtils.getDBDATEFormat_dotnet(),"yyyy")) {
                    if (arr_mdy[2].length === 2) {
                        if (Aubit4GLWeb.Convert.toInt32$1(arr_mdy[2]) > 50) {
                            arr_mdy[2] = "19" + arr_mdy[2];
                        }
                        else  {
                            arr_mdy[2] = "20" + arr_mdy[2];
                        }
                    }
                }
            }
            catch (err) {
                // s = "01/01/1900";
                t = Ext.Date.parse(s, Aubit4GLWeb.FGLUtils.getDBDATEFormat_dotnet(), true);
                ;
                return t;

            }
            if (arr_mdy !== null) {
                s = arr_mdy[0] + sep + arr_mdy[1] + sep + arr_mdy[2];
            }

            t = Ext.Date.parse(s, Aubit4GLWeb.FGLUtils.getDBDATEFormat_dotnet(), true);
	    if (t==undefined) {
	    	var ts=Date.parse(orig_s)
	    	if (isNaN(ts)==false)
	    	{
    	        	t=new Date(t);
			if (Ext.isDate(t) && !isNaN(t.getTime())) {
				return t;
			}
			return null;
	    	} else {
			t=null;
	    	}
            }
            return t;
        },
        getDate$1: function (s, dotnetformat) {
            var t;
            t = Ext.Date.parse(s, dotnetformat,true);
            return t;
        },
        compare_range: function (p, l, r, datatype, datatype_length, fieldsFormat) {
            switch (datatype) {
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_CHAR: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_VCHAR: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_TEXT: 
                    return (p>=l && p<=r) ;
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMINT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL: 
                    return (Aubit4GLWeb.Convert.toInt32$1(p) >= Aubit4GLWeb.Convert.toInt32$1(l) && Aubit4GLWeb.Convert.toInt32$1(p) <= Aubit4GLWeb.Convert.toInt32$1(r));
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMFLOAT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_FLOAT: 
                    return (Aubit4GLWeb.Convert.toDouble(p) >= Aubit4GLWeb.Convert.toDouble(l) && Aubit4GLWeb.Convert.toDouble(p) <= Aubit4GLWeb.Convert.toDouble(r));
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME: 
                    return (Aubit4GLWeb.Convert.toDateTime(p, fieldsFormat) >= Aubit4GLWeb.Convert.toDateTime(l, fieldsFormat) && Aubit4GLWeb.Convert.toDateTime(p, fieldsFormat) <= Aubit4GLWeb.Convert.toDateTime(r, fieldsFormat));
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DATE: 
                    var ld, rd, pd;
                    if (fieldsFormat === null)
                        fieldsFormat = Aubit4GLWeb.FGLUtils.getDBDATEFormat_fgl();
                    ld = Aubit4GLWeb.FGLUtils.getDate$1(l, Aubit4GLWeb.FGLUtils.fglFormatToDotNetFormat(fieldsFormat));
                    rd = Aubit4GLWeb.FGLUtils.getDate$1(r, Aubit4GLWeb.FGLUtils.fglFormatToDotNetFormat(fieldsFormat));
                    pd = Aubit4GLWeb.FGLUtils.getDate$1(p, Aubit4GLWeb.FGLUtils.fglFormatToDotNetFormat(fieldsFormat));
                    return (pd >= ld && pd <= rd);
                default: 
                    throw "Invalid Datatype: " + datatype;
            }
        }
    }
});
