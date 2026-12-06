"use strict";

Ext.define('Aubit4GLWeb.FGLUsing', {
    statics: {
        a4GL_func_using: function (fmt, value, dt) {
            var longStr = "                                                                                    ";

            if (value === null) {
                fmt = longStr.substring(0, fmt.length);
                return fmt;
            }
	    if (!Ext.isString(value)) {
		value=""+value;
	    }
            	if (value.trim().length === 0) {
                	fmt = longStr.substring(0, fmt.length);
                	return fmt;
            	}
	    

            switch (dt) {
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DECIMAL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_MONEY: 
                    var isneg1 = false;
                    var p1;
                    p1 = Aubit4GLWeb.FGLUtils.toCharArray(value); 
                    for (var a = 0; a < p1.length; a++) {
                        if (p1[a] >= 48 && p1[a] <= 57)
                            continue;
                        if (p1[a] === 46) {
                            p1[a] = 46;
                            continue;
                        }
                        if (p1[a] === 45) {
                            p1[a] = 32;
                            isneg1 = true;
                            continue;
                        }
                        p1[a] = 32;
                    }
                    return Aubit4GLWeb.FGLUsing.a4gl_using_from_string(fmt, value, isneg1);
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_BYTE: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMINT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SERIAL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_SMFLOAT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_FLOAT: 
                    return Aubit4GLWeb.FGLUsing.a4gl_using(fmt, value);
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DATE: 
                    return Aubit4GLWeb.FGLUsing.a4gl_using_date(fmt, value);
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_CHAR: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NULL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_DTIME: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_TEXT: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_VCHAR: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_INTERVAL: 
                case Aubit4GLWeb.FGLUtility.FGLDataTypes.dTYPE_NCHAR: 
                default: 
                    if (Aubit4GLWeb.extensionString.contains(fmt,"dd") || Aubit4GLWeb.extensionString.contains(fmt,"mm") || Aubit4GLWeb.extensionString.contains(fmt,"yy") || Aubit4GLWeb.extensionString.contains(fmt,"DD") || Aubit4GLWeb.extensionString.contains(fmt,"MM") || Aubit4GLWeb.extensionString.contains(fmt,"YY")) {
                        return Aubit4GLWeb.FGLUsing.a4gl_using_date(fmt, value);
                    }
                    else  {
                        return Aubit4GLWeb.FGLUsing.a4gl_using(fmt, value);
                    }
            }
        },
        a4gl_using_from_string: function (fmt, value, isneg) {


            var overflow;
            var fm1 = "";
            var fm2 = "";

            var str_as_string;
            var has_money = false;
            var p = 0;
            var num_places = 64;
            var canfloat_head = [42, 45, 43, 40, 36];
            var rep_digit = [42, 38, 35, 60, 45, 43, 40, 41, 36];
            var buff;
            var a = 0, variable_called_b = 0;
            var isprnt = false;
            var buff_decimal;
            var buff_integer;
            var s;
            //string ptr_decimal;
            var str;

            var M_main;


            var lb = 0;
            var cb = 0;



            s = fmt.length;




            overflow = "";
            overflow = Aubit4GLWeb.extensionString.padLeft(overflow, fmt.length, "*");

            for (a = 0; a < fmt.length; a++) {
                if (fmt.substring(a, 1) === "(")
                    lb++;
                if (fmt.substring(a, 1) === ")")
                    cb++;
            }




            if (lb > 1 && cb > 1) {
                throw "Cant have more than one '(' and more than one ')' in a format string";

            }


            if (lb > 0 && cb > 0) { // we've got some brackets..


                var buff2;


                var eob;
                buff = fmt.substring(fmt.indexOf( "(") + 1);
                eob = String.indexOf(buff, ")");
                if (eob === -1) { // its all gone pete tong..
                    return "";
                }
                buff = buff.substring(0, eob - 1);
                buff2 =  Aubit4GLWeb.FGLUtils.toCharArray(buff); 

                for (a = 0; a < buff2.length; a++) {
                    if (lb === 1 && cb === 1) {
                        if (buff2[a] === 40)
                            buff2[a] = 35;
                        if (buff2[a] === 41)
                            buff2[a] = 35;
                    }

                    if (lb > 1 && cb === 1) {
                        if (buff2[a] === 40)
                            buff2[a] = 35;
                    }
                    if (lb === 1 && cb > 1) {
                        if (buff2[a] === 41)
                            buff2[a] = 35;
                    }

                }

                var res = Aubit4GLWeb.FGLUsing.a4gl_using_from_string(String.fromCharCode.apply(null, buff2), value, false);
                var fmtorig = fmt;
                fmt = fmt.substring(0, fmt.indexOf("(") + 1);
                fmt += res;
                fmt += fmtorig.substring(eob + 1);

                if (!isneg) {
                    if (fmt.indexOf("(") >= 0 && fmt.indexOf( ")") >= 0) {

                        fmt = fmt.replace("(", " ");
                        fmt = fmt.replace( ")", " ");
                    }
                    else  {
                        if (lb > 1) {
                            var cfmt;
                            cfmt =  Aubit4GLWeb.FGLUtils.toCharArray(fmt);
                            for (a = 0; a < cfmt.length; a++) {
                                if (cfmt[a] === 40 && cfmt[a + 1] === 32) {
                                    cfmt[a] = 32;
                                    cfmt[a + 1] = 40;
                                }
                            }
                            fmt = String.fromCharCode.apply(null, cfmt);
                        }


                        if (cb > 1) {
                            var cfmt1;
                            cfmt1 =  Aubit4GLWeb.FGLUtils.toCharArray(fmt);
                            for (a = 0; a < cfmt1.length; a++) {
                                if (cfmt1[a] === 32 && cfmt1[a + 1] === 41) {
                                    cfmt1[a] = 41;
                                    cfmt1[a + 1] = 32;
                                }
                            }
                            fmt = String.fromCharCode.apply(null, cfmt1);
                        }
                    }
                }


                return fmt;

            }


            try {
                M_main  = Aubit4GLWeb.Convert.toDecimal(value);
            }
            catch (err) {
                return "";
            }


            if (fmt.indexOf( String.fromCharCode(46)) >= 0) {
                var lbuff;
                var pos_dot;
                pos_dot = fmt.indexOf( String.fromCharCode(46));
                lbuff = fmt.substring(pos_dot + 1);
                fm1 = fmt.substring(0, pos_dot);
                Aubit4GLWeb.extensionString.trimStart(lbuff);
                num_places = lbuff.length;
                fm2 = lbuff;
            }
            else  {
                fm1 = fmt;
                fm2 = "";
                num_places = 0;
            }


            var n =parseFloat(value);

            Aubit4GLWeb.extensionString.roundIt(n, num_places, 4);
            var intPart = n.toFixed(0);
            var justDecPart = n-intPart;

            buff_decimal = justDecPart.toString();
            buff_integer = intPart.toString();
            // should always start "0."
            if (buff_decimal === "0") {
                buff_decimal = "0.0";
            }

            buff_decimal = buff_decimal.substring(2);
            buff_integer = Aubit4GLWeb.extensionString.padLeft(buff_integer, 31);


            if (num_places > 64 || buff_decimal.length >= 64) {

                // Its too big...

                return overflow;
            }
            buff_decimal = buff_decimal + "000000000000000000000000000000000";

            buff_decimal = buff_decimal.substring(0, 32);

            str =  Aubit4GLWeb.FGLUtils.toCharArray(fmt);
            variable_called_b = 30;
            isprnt = true;

            // first, ensure the format string is wide enough to hold the number
            // if not, try drop trailing decimals, otherwise flag overflow with *'s
            {
                var f_cnt = 0; // number of digits to left of dec. point in format
                var d_cnt = 0; // number of digits to right of dec. point
                var n_cnt;
                if (isneg) {
                    n_cnt = 1; // number of left-digits needed for number supplied
                }
                else  {
                    n_cnt = 0;
                }

                if (isneg) {
                    if (Aubit4GLWeb.extensionString.contains(fmt,"(") || Aubit4GLWeb.extensionString.contains(fmt,")") || Aubit4GLWeb.extensionString.contains(fmt,"+") || Aubit4GLWeb.extensionString.contains(fmt,"-")) {

                    }
                    else  {
                        // No negative bit to display :-)
                        // so - we dont need to allow extra space for it...
                        n_cnt = 0;
                    }
                }
                else  {
                    if (Aubit4GLWeb.extensionString.contains(fmt,"(") || Aubit4GLWeb.extensionString.contains(fmt,")") || Aubit4GLWeb.extensionString.contains(fmt,"+") || Aubit4GLWeb.extensionString.contains(fmt,"-")) {
                        var compatfmt = true;
                        if (compatfmt) {
                            n_cnt = 1;
                        }
                    }
                }


                // count format string number place holders, up to decimal point
                for (a = 0; a < fmt.length; a++) {
                    if (fmt.charCodeAt(a) === 46)
                        break;
                    if (Aubit4GLWeb.FGLUsing.cHAR_INDEX(rep_digit, fmt.charCodeAt(a)) !== -1)
                        f_cnt++;
                }
                // count format string number place holders, after the decimal point
                while (a < fmt.length) {
                    if (Aubit4GLWeb.FGLUsing.cHAR_INDEX(rep_digit, fmt.charCodeAt(a)) !== -1)
                        d_cnt++;
                    a++;
                }
                // count the digits in the integer part of the number
                for (a = variable_called_b; (a > 0 && buff_integer.charCodeAt(a) !== 32); a--)
                    n_cnt++;


                if (Aubit4GLWeb.FGLUsing.cHAR_INDEX$1(fmt, 36) !== -1)
                    has_money = true;
                else 
                    has_money = false;

                if (f_cnt < n_cnt + (has_money ? 1 : 0)) {
                    a = fmt.length;
                    if (a > s)
                        a = s;


                    if (n_cnt > a) {
                        // no way this number can fit, fill with stars ...

                        return overflow;
                    }


                    // default is to use the strict I4GL behaviour, stars

                    return overflow;
                }
            }

            for (a = (fm1.length) - 1; a >= 0; a--) {
                if (Aubit4GLWeb.FGLUsing.cHAR_INDEX(rep_digit, fm1.charCodeAt(a)) !== -1) {
                    if (variable_called_b >= 0) {
                        if (((buff_integer.charCodeAt(variable_called_b) === 48 && buff_integer.charCodeAt(variable_called_b - 1) === 32) || buff_integer.charCodeAt(variable_called_b) === 32) && isprnt)
                            isprnt = false;
                    }
                    str[a] = buff_integer.charCodeAt(variable_called_b--);
                    if (!isprnt) {
                        if (fm1.charCodeAt(a) === 35) {
                            str[a] = 32;
                            continue;
                        }
                        if (fm1.charCodeAt(a) === 42) {
                            str[a] = 42;
                            continue;
                        }
                        if (fm1.charCodeAt(a) === 38) {
                            str[a] = 48;
                            continue;
                        }
                        if (fm1.charCodeAt(a) === 60) {
                            str[a] = 60;
                            continue;
                        }

                        p = Aubit4GLWeb.FGLUsing.cHAR_INDEX(canfloat_head, fm1.charCodeAt(a));

                        if (p >= 0) {
                            canfloat_head[p] = 1;

                            if (fm1.charCodeAt(a) === 43 && isneg) {
                                str[a] = 45;
                                continue;
                            }
                            if (fm1.charCodeAt(a) === 43 && !isneg) {
                                str[a] = 43;
                                continue;
                            }
                            if (fm1.charCodeAt(a) === 45 && isneg) {
                                str[a] = 45;
                                continue;
                            }
                            if (fm1.charCodeAt(a) === 45 && !isneg) {
                                str[a] = 32;
                                continue;
                            }
                            if (fm1.charCodeAt(a) === 40) {
                                if (isneg) {
                                    str[a] = 40;
                                    continue;
                                }
                                else  {
                                    str[a] = 32;
                                    continue;
                                }
                            }
                            if (fm1.charCodeAt(a) === 41 && isneg) {
                                str[a] = 41;
                                continue;
                            }
                            str[a] = fm1.charCodeAt(a);
                            continue;
                        }
                        else  {
                            str[a] = 32;
                            continue;
                        }
                        //str[a] = fm1[a];
                    }
                }
                else  {
                    if (buff_integer.charCodeAt(variable_called_b) === 32 && str[a] === 44) {
                        if (fm1.charCodeAt(a + 1) === 60) {
                            str[a] = 60;
                        }
                        else  {
                            str[a] = 1;
                        }
                    }
                }
            }
            variable_called_b = 0;


            for (a = 0; a < (fm2.length); a++) {
                if (Aubit4GLWeb.FGLUsing.cHAR_INDEX(rep_digit, fm2.charCodeAt(a)) !== -1) {
                    if (fm2.charCodeAt(a) === 41) {
                        if (isneg) {
                            str[a + (fm1.length) + 1] = 41;
                            continue;
                        }
                        else  {
                            str[a + (fm1.length) + 1] = 32;
                            continue;
                        }
                    }
                    str[a + (fm1.length) + 1] = buff_decimal.charCodeAt(variable_called_b++);
                }
                else  {
                    str[a + (fm1.length) + 1] = fm2.charCodeAt(a);
                }
            }

            //ptr = (string ) strrchr (str, '<');

            // for any unused leading "<" or "-<" format chars,
            // shift the output to the left
            str_as_string = String.fromCharCode.apply(null, str);
            if (Aubit4GLWeb.extensionString.contains(str_as_string,"<")) {
                var buffx = "";
                variable_called_b = 0;
                for (a = 0; a < (str.length); a++) {
                    if (str[a] === 60) {
                        if (str[a + 1] === 44)
                            str[a + 1] = 60;
                        continue;
                    }
                    if (!isneg && str[a] === 45 && str[a + 1] === 60)
                        continue;
                    buffx += str[a];
                }

                str =  Aubit4GLWeb.FGLUtils.toCharArray(buffx);
            }

            for (a = 0; a < (str.length); a++) {
                if (str[a] === 1) {

                    if (a === 0)
                        str[a] = 32;
                    else 
                        str[a] = str[a - 1];


                    if (a === 1) {
                        if (str[a - 1] === 36) {
                            str[a - 1] = 32;
                        }
                        if (str[a - 1] === 45) {
                            str[a - 1] = 32;
                        }
                        if (str[a - 1] === 40) {
                            str[a - 1] = 32;
                        }
                    }

                    if (a >= 2) {
                        if (str[a - 1] === 36 && str[a - 2] !== 36) {
                            str[a - 1] = 32;
                        }
                        if (str[a - 1] === 45 && str[a - 2] !== 45) {
                            str[a - 1] = 32;
                        }
                        if (str[a - 1] === 40 && str[a - 2] !== 40) {
                            str[a - 1] = 32;
                        }
                    }
                }
            }


            for (a = (str.length) - 1; a >= 0; --a) {
                if (str[a] === 46) {
                    str[a] = Aubit4GLWeb.FGLUtils.geta4gl_convfmts_ui_decfmt_decsep();
                }
                else  {
                    if (str[a] === Aubit4GLWeb.FGLUtils.geta4gl_convfmts_ui_decfmt_decsep()) {
                        str[a] = Aubit4GLWeb.FGLUtils.geta4gl_convfmts_ui_decfmt_thsep();
                    }
                }
            }

            str_as_string = String.fromCharCode.apply(null, str);
            if (has_money && !(Aubit4GLWeb.extensionString.contains(str_as_string,"$"))) {
                var first_non_space = -1;
                // Lacking money!
                for (a = 0; a < (str.length); a++) {
                    if (str[a] !== 32) {
                        first_non_space = a;
                        break;
                    }
                }
                if (first_non_space > 0) {
                    if (str[first_non_space] === 45 || str[first_non_space] === 40 || str[first_non_space] === 43) {
                        str[first_non_space - 1] = str[first_non_space];
                        str[first_non_space] = 36;
                    }
                    else  {
                        str[first_non_space - 1] = 36;
                    }
                }
            }


            return String.fromCharCode.apply(null, str);
        },
        cHAR_INDEX$1: function (fmt, p) {
            return Aubit4GLWeb.FGLUsing.cHAR_INDEX( Aubit4GLWeb.FGLUtils.toCharArray(fmt), p);
        },
        cHAR_INDEX: function (rep_digit, p) {
            for (var a = 0; a < rep_digit.length; a++) {
                if (rep_digit[a] === p)
                    return a;
            }
            return -1;
        },
        a4gl_using_date: function (fmt, value) {
            var d;
            var longStr = "                                               ";

            if (value === null) {
                fmt = longStr.substring(0, fmt.length);
                return fmt;
            }
	    if (!Ext.isString(value)) {
		value=""+value;
	    }
            	if (value.trim().length === 0) {
                	fmt = longStr.substring(0, fmt.length);
                	return fmt;
            	}
            

            // Value should always be in DBDATE format..
            d = Aubit4GLWeb.FGLUtils.getDate(value);
            fmt = fmt.replace( "mmm", "M");
            fmt = fmt.replace( "mm", "m");
            fmt = fmt.replace( "ddd", "D");
            fmt = fmt.replace( "dd", "d");
            fmt = fmt.replace( "yyyy", "Y");
            fmt = fmt.replace( "yy", "y");

            return Ext.Date.format(d, fmt);
            /* 
            fmt = fmt.Replace("dddd", d.ToString("dddd"));
            fmt = fmt.Replace("ddd", d.ToString("ddd"));
            fmt = fmt.Replace("dd", d.ToString("dd"));
            fmt = fmt.Replace("mmmm", d.ToString("MMMM"));
            fmt = fmt.Replace("mmm", d.ToString("MMM"));
            fmt = fmt.Replace("mm", d.ToString("MM"));
            fmt = fmt.Replace("yyyy", d.ToString("yyyy"));
            fmt = fmt.Replace("yy", d.ToString("yy"));

            fmt = fmt.Replace("DDDD", d.ToString("dddd"));
            fmt = fmt.Replace("DDD", d.ToString("ddd"));
            fmt = fmt.Replace("DD", d.ToString("dd"));
            fmt = fmt.Replace("MMMM", d.ToString("MMMM"));
            fmt = fmt.Replace("MMM", d.ToString("MMM"));
            fmt = fmt.Replace("MM", d.ToString("MM"));
            fmt = fmt.Replace("YYYY", d.ToString("yyyy"));
            fmt = fmt.Replace("YY", d.ToString("yy"));

            return d.ToString(fmt);
             * */
        },
        a4gl_using: function (fmt, value) {
            var d;
            var isneg = false;
            if (value === "") {
                return "";
            }
            d  = Aubit4GLWeb.Convert.toDecimal(value);
            if (d<0) {
                d  = 0-d;
                isneg = true;
            }
            return Aubit4GLWeb.FGLUsing.a4gl_using_from_string(fmt, d.toString(), isneg);
        }
    }
});
