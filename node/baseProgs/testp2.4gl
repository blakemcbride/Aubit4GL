globals
define
   busy_open       smallint,
   hiden_options   smallint,
   q_cnt           smallint,
   q_cur           smallint,
   scrline         smallint,
   d_a array [12] of record
      vin10       char(10),
      vin         char(07),
      pro         integer,
      prokey      smallint,
      billmfg     char(02),
      billcust    char(07),
      custref     char(10),
      stdstat     char(01),
      rptamt      money(7,2),
      billdt      date,
      vouchid     char(11),
      vouchdt     date,
      pdamt       money(7,2),
      pddt        date,
      err1        char(03),
      err2        char(03),
      err3        char(03),
      currcd      char(02),
      otrm        smallint,
      rmixtrm_p   smallint,
      shptomfg    char(02),
      shptocust   char(07),
      sanbr       char(08),
      mfgseg      smallint,
      typmove     char(02),
      osplc       char(09),
      dsplc       char(09),
      oinventdt   date,
      oinventtm   char(04),
      dlvdt       date,
      dlvtm       smallint,
      rte1        char(05),
      rte2        char(05),
      auditdt     date,
      ldnbr       integer,
      legnbr      smallint,
      dltcd       char(01),
      cityst      char(29),
      shpfrmmfg   char(02),
      shpfrmcust  char(07),
      frmname     char(28),
      shpdt       date,
      billrate    money(7,2),
      invoice_p   char(11),
      chkdt_p     date,
      miles       smallint,
      cmpy        char(02),
      scac_p      char(04),
      artyp       char(02),
      lot         char(02),
      svc         char(02),
      vintyp_p    char(01),
      seenote     char(10)
   end record,
   b_rec record 
       vin10       char(10),
       vin         char(07),
       shptocust   char(07),
       pro         integer,
       stdstat     char(01),
       rptamt      money(7,2)
   end record
end globals

main

call load_data()
let q_cnt = 0

open window win1 at 2,3 with 33 rows, 96 columns
   attribute (border, red)
open form testp1 from "testp1"
display form testp1


display " opvinupd:opvinupd1                                                        ",
        "     Crtl-W for Help" at 33,1

let q_cur = 1

menu " Options"
   before menu
      hide option all
      show option "Find", "fIndall", "Exit"
      let hiden_options = true

   command "Find" " Searches the active database table." 
      call construct_query(1)
      if q_cnt > 0 then
         hide option "Find", "fIndall"
         show option "Browse", "Next", "Previous", "Modify", "ViewLoad",
                     "Asndtl", "noTe", "Ship to", "sHip from", "CashReceipt"
         let hiden_options = false
         call display_busy("16")
         call close_busy()
         call disp_cur_row()
         next option "Next"
      end if

   command key ("I") "fIndall" " Searches the active database table." 
      call construct_query(0)
      if q_cnt > 0 then
         hide option "Find", "fIndall"
         show option "Browse", "Next", "Previous", "Modify", "ViewLoad",
                     "Asndtl", "noTe", "Ship to", "sHip from", "CashReceipt"
         let hiden_options = false
      end if

   command "Browse" " Browse through rows in the Current List." 
      if q_cnt > 1 then
         call browse()
      else
          error " Browse disable only one row in list."
      end if

   command "Next" " Shows the next row in the Current List." 
      if q_cur + 1 <= q_cnt then
         let q_cur = q_cur + 1
         call disp_cur_row()
      else
         error " No more rows in current direction"
      end if

   command "Previous" " Shows the previous row in the Current List." 
      if q_cur - 1 >= 1 then
         let q_cur = q_cur - 1
         call disp_cur_row()
      else
         error " No more rows in current direction"
      end if

   command "Modify" " Changes a row in the active database table." 
      if q_cnt > 0 then
         call disp_cur_row()
         call input_header()
      else
         error "No data found cannot modify"
      end if

   command "ViewLoad" " View entire load for this Vin."
      call do_nothing("ViewLoad")

   command key (L)
      call do_nothing("commandL")

   command "Asndtl" " View Asn details for this Vin."
      call do_nothing("Asndtl")

   command key("T") "noTe" "Process note for this Vin."
      call do_nothing("commandT")

   command "Ship to " " View Ship to Customer Information."
      call do_nothing("Ship to ")

   command key("H") "sHip from " " View Ship From Customer Information."
      call do_nothing("sHip from ")

   command "CashReceipt" " Show Cash Receipt for this VIN"
      call do_nothing("CashReceipt")

   command "Exit" " Returns to the menu." 
      if hiden_options then
         exit menu
      else
         hide option "Browse", "Next", "Previous", "Modify", "ViewLoad",
                     "Asndtl", "noTe", "Ship to", "sHip from", "CashReceipt"
         show option "Find", "fIndall"
         let hiden_options = true
         next option "Find"
      end if

   command key (control-u)
      call do_nothing("controlU")

   command key (control-p)
      call do_nothing("controlP")

   command key (control-i)
      call do_nothing("controlI")

   command key (control-n)
      call do_nothing("controln")

   command key (control-o)
      call do_nothing("controlO")

   command key (control-b)
      call do_nothing("controlB")

   command key (control-v)
      call do_nothing("controlV")

   command key (f10)
      call do_nothing("f10")

   command key (control-w)
      call do_nothing("controlw")

   command key (control-t)
      call do_nothing("controlT")
end menu

end main

{------------------------------------------------------------------------}
{ FUNCTION: DO_NOTHING                                                   }
{------------------------------------------------------------------------}
function do_nothing(mesg)
define
   mesg    char(20)

error mesg

end function

{------------------------------------------------------------------------}
{ FUNCTION: CONSTRUCT_QUERY                                              }
{------------------------------------------------------------------------}
function construct_query(do_only_open)
define
   do_only_open    smallint,
   vin10           char(10),
   vin             char(07),
   pro             integer,
   prokey          smallint,
   billmfg         char(02),
   billcust        char(07),
   custref         char(11),
   stdstat         char(01),
   rptamt          money(7,2),
   billdt          date,
   vouchid         char(11),
   vouchdt         date,
   pdamt           money(7,2),
   pddt            date,
   err1            char(03),
   err2            char(03),
   err3            char(03),
   currcd          char(02),
   otrm            smallint,
   shptomfg        char(02),
   shptocust       char(07),
   sanbr           char(08),
   mfgseg          smallint,
   typmove         char(02),
   osplc           char(09),
   dsplc           char(09),
   oinventdt       date,
   oinventtm       char(02),
   dlvdt           date,
   dlvtm           smallint,
   rte1            char(05),
   rte2            char(05),
   auditdt         date,
   cityst          char(29),
   ldnbr           integer,
   legnbr          smallint,
   dltcd           char(01),
   frmname         char(25),
   shpfrmmfg       char(02),
   shpfrmcust      char(07),
   q_txt           char(512)

display "" at 1,1
display "" at 2,1
display " Enter criteria for selection" at 1,1
display " Press ESC to search; DEL to abort" at 2,1

initialize vin10, vin, pro, prokey, billmfg, billcust, custref, stdstat, rptamt, billdt,
                vouchid, vouchdt, pdamt, pddt, err1, err2, err3, currcd, otrm, shptomfg,
                shptocust, sanbr, mfgseg, typmove, osplc, dsplc,
                oinventdt, oinventtm, dlvdt, dlvtm, rte1, rte2, auditdt,
                cityst, ldnbr, legnbr, dltcd, frmname, shpfrmmfg, shpfrmcust to null

display by name vin10, vin, pro, prokey, billmfg, billcust, custref, stdstat, rptamt, billdt,
                vouchid, vouchdt, pdamt, pddt, err1, err2, err3, currcd, otrm, shptomfg,
                shptocust, sanbr, mfgseg, typmove, osplc, dsplc,
                oinventdt, oinventtm, dlvdt, dlvtm, rte1, rte2, auditdt,
                cityst, ldnbr, legnbr, dltcd, frmname, shpfrmmfg, shpfrmcust

let int_flag = false
let vin = "1212121"
construct by name q_txt on  vin, vin10, custref, pro, prokey, stdstat, mfgseg,
              shptomfg, shptocust, shpfrmmfg, shpfrmcust, ldnbr, otrm, osplc,
              dsplc, oinventdt, oinventdt, dlvtm.dlvdt, dlvtm.dlvtm, sanbr,
              typmove, rte1, rte2, billmfg, billcust, rptamt, pdamt, pddt,
              billdt, vouchid, vouchdt, err1, err2, err3, currcd,
              auditdt, artyp, lot, svc

before construct
   display by name vin

after construct
   if int_flag != 0 then
      exit construct
   end if
   if not field_touched(vin, vin10, custref, pro, prokey, stdstat, mfgseg, shptomfg, shptocust, shpfrmmfg,
                        shpfrmcust, ldnbr, otrm, osplc, dsplc, oinventdt, oinventtm, dlvtm.dlvdt, dlvtm.dlvtm,
                        typmove, rte1, rte2, billmfg, billcust, rptamt, pdamt, pddt, billdt, vouchid, vouchdt,
                        err1, err2, err3, currcd, sanbr, auditdt, artyp, lot, svc) then
      error " You must enter a search criteria. Please try again."
      continue construct
   end if
end construct

if int_flag != 0 then
   let int_flag = 0
   display by name vin10, vin, pro, prokey, billmfg, billcust, custref, stdstat, rptamt, billdt,
                   vouchid, vouchdt, pdamt, pddt, err1, err2, err3, currcd, otrm, shptomfg, shptocust, sanbr,
                   mfgseg, typmove, osplc, dsplc, oinventdt, oinventtm, dlvdt, dlvtm, rte1, rte2,
                   auditdt, shpfrmmfg, shpfrmcust, frmname
   error " Find aborted"
   return
end if

call display_busy("16")

let q_cnt = 12

call close_busy()

end function

{-------------------------------------------------------------------------}
{ FUNCTION: DISPLAY_BUSY                                                  }
{-------------------------------------------------------------------------}
function display_busy(type_of_message)
define
   type_of_message    char(02)

open window busy at 12,16
   with 3 rows, 50 columns attributes (border)

   call disp_messages(type_of_message)

let busy_open = true

end function

{------------------------------------------------------------------------}
{ FUNCTION: DISP_MESSAGES                                                }
{------------------------------------------------------------------------}
function disp_messages(type_of_message)
define
   type_of_message     char(02)

case
   when type_of_message = "16"
      display " Retrieving Documents... Please wait" at 2,1
end case

end function

{-------------------------------------------------------------------------}
{ FUNCTION: CLOSE_BUSY                                                    }
{-------------------------------------------------------------------------}
function close_busy()

close window busy

let busy_open = false

end function

{------------------------------------------------------------------------}
{ FUNCTION: DISP_CUR_ROW                                                 }
{------------------------------------------------------------------------}
function disp_cur_row()
define
   asndata   char(40),
   p_vinmove record
      vin10   char(10),
      vin     char(07),
      pro     integer
   end record,
   i    smallint

display by name d_a[q_cur].*

#for i = 1 to 4
#   let asndata = d_a[q_cur].vin10, d_a[q_cur].vin, " row ", i
#   display asndata to asn_data[i].asndata
#end for

end function

{------------------------------------------------------------------------}
{ FUNCTION: LOAD_DATA                                                    }
{------------------------------------------------------------------------}
function load_data()

let d_a[1].vin10 = "4T1B11HK7K"
let d_a[1].vin = "U241806"
let d_a[1].pro = 63312290
let d_a[1].prokey = 0
let d_a[1].billmfg = "TO"
let d_a[1].billcust = "  00001"
let d_a[1].custref = "085AE8GT"
let d_a[1].stdstat = "4"
let d_a[1].rptamt = 70.56
let d_a[1].billdt = "04/08/2019"
let d_a[1].vouchid = "041719TOY9"
let d_a[1].vouchdt = "04/17/2019"
let d_a[1].pdamt = 70.56
let d_a[1].pddt = "04/17/2019"
let d_a[1].err1 = "$$$"
let d_a[1].err2 = "$$$"
let d_a[1].err3 = "$$$"
let d_a[1].currcd = "US"
let d_a[1].otrm = 47
let d_a[1].rmixtrm_p = 0
let d_a[1].shptomfg = "TO"
let d_a[1].shptocust = "  LU"
let d_a[1].sanbr = "LU31816"
let d_a[1].mfgseg = 510
let d_a[1].typmove = ""
let d_a[1].osplc = "285582000"
let d_a[1].dsplc = "286550000"
let d_a[1].oinventdt = "04/04/2019"
let d_a[1].oinventtm = "1236"
let d_a[1].dlvdt = "04/05/2019"
let d_a[1].dlvtm = 1342
let d_a[1].rte1 = "GT"
let d_a[1].rte2 = "LU"
let d_a[1].auditdt = "04/10/2019"
let d_a[1].ldnbr = 18844734
let d_a[1].legnbr = 1
let d_a[1].dltcd = "N"
let d_a[1].cityst = "LOUISVILLE, KY"
let d_a[1].shpfrmmfg = "TO"
let d_a[1].shpfrmcust = "  00047"
let d_a[1].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[1].shpdt = "04/05/2019"
let d_a[1].billrate = 69.03
let d_a[1].invoice_p = ""
let d_a[1].chkdt_p = "04/11/2019"
let d_a[1].miles = 68
let d_a[1].cmpy = "01"
let d_a[1].scac_p = "CASF"
let d_a[1].artyp = ""
let d_a[1].lot = "GT"
let d_a[1].svc = "TK"
let d_a[1].vintyp_p = "1"
let d_a[1].seenote = "seenote 1"
let d_a[2].vin10 = "4T1B11HK7K"
let d_a[2].vin = "U241806"
let d_a[2].pro = 63312290
let d_a[2].prokey = 1
let d_a[2].billmfg = "TO"
let d_a[2].billcust = "  00001"
let d_a[2].custref = "085AE8GT"
let d_a[2].stdstat = "4"
let d_a[2].rptamt = 1.61
let d_a[2].billdt = null
let d_a[2].vouchid = "041719TOY9"
let d_a[2].vouchdt = "04/17/2019"
let d_a[2].pdamt = 1.61
let d_a[2].pddt = "04/17/2019"
let d_a[2].err1 = "$$$"
let d_a[2].err2 = "$$$"
let d_a[2].err3 = "$$$"
let d_a[2].currcd = "US"
let d_a[2].otrm = 47
let d_a[2].rmixtrm_p = 0
let d_a[2].shptomfg = "TO"
let d_a[2].shptocust = "  LU"
let d_a[2].sanbr = "LU31816"
let d_a[2].mfgseg = 510
let d_a[2].typmove = ""
let d_a[2].osplc = "285582000"
let d_a[2].dsplc = "286550000"
let d_a[2].oinventdt = "04/04/2019"
let d_a[2].oinventtm = "1236"
let d_a[2].dlvdt = "04/05/2019"
let d_a[2].dlvtm = 1342
let d_a[2].rte1 = "GT"
let d_a[2].rte2 = "LU"
let d_a[2].auditdt = "04/10/2019"
let d_a[2].ldnbr = 18844734
let d_a[2].legnbr = 1
let d_a[2].dltcd = "N"
let d_a[2].cityst = "LOUISVILLE, KY"
let d_a[2].shpfrmmfg = "TO"
let d_a[2].shpfrmcust = "  00047"
let d_a[2].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[2].shpdt = "04/05/2019"
let d_a[2].billrate = 1.61
let d_a[2].invoice_p = ""
let d_a[2].chkdt_p = "04/11/2019"
let d_a[2].miles = 68
let d_a[2].cmpy = "01"
let d_a[2].scac_p = "CASF"
let d_a[2].artyp = "FS"
let d_a[2].lot = "GT"
let d_a[2].svc = "TK"
let d_a[2].vintyp_p = "1"
let d_a[2].seenote = "seenote 2"
let d_a[3].vin10 = "4T1B11HK7K"
let d_a[3].vin = "U241806"
let d_a[3].pro = 63312290
let d_a[3].prokey = 2
let d_a[3].billmfg = "TO"
let d_a[3].billcust = "  00001"
let d_a[3].custref = "085AE8GT"
let d_a[3].stdstat = "4"
let d_a[3].rptamt = null
let d_a[3].billdt = null
let d_a[3].vouchid = "041719TOY9"
let d_a[3].vouchdt = "04/17/2019"
let d_a[3].pdamt = null
let d_a[3].pddt = "04/17/2019"
let d_a[3].err1 = "$$$"
let d_a[3].err2 = "$$$"
let d_a[3].err3 = "$$$"
let d_a[3].currcd = "US"
let d_a[3].otrm = 47
let d_a[3].rmixtrm_p = 0
let d_a[3].shptomfg = "TO"
let d_a[3].shptocust = "  LU"
let d_a[3].sanbr = "LU31816"
let d_a[3].mfgseg = 510
let d_a[3].typmove = ""
let d_a[3].osplc = "285582000"
let d_a[3].dsplc = "286550000"
let d_a[3].oinventdt = "04/04/2019"
let d_a[3].oinventtm = "1236"
let d_a[3].dlvdt = "04/05/2019"
let d_a[3].dlvtm = 1342
let d_a[3].rte1 = "GT"
let d_a[3].rte2 = "LU"
let d_a[3].auditdt = "04/10/2019"
let d_a[3].ldnbr = 18844734
let d_a[3].legnbr = 1
let d_a[3].dltcd = "N"
let d_a[3].cityst = "LOUISVILLE, KY"
let d_a[3].shpfrmmfg = "TO"
let d_a[3].shpfrmcust = "  00047"
let d_a[3].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[3].shpdt = "04/05/2019"
let d_a[3].billrate = null
let d_a[3].invoice_p = ""
let d_a[3].chkdt_p = "04/11/2019"
let d_a[3].miles = 68
let d_a[3].cmpy = "01"
let d_a[3].scac_p = "CASF"
let d_a[3].artyp = "TC"
let d_a[3].lot = "GT"
let d_a[3].svc = "TK"
let d_a[3].vintyp_p = "1"
let d_a[3].seenote = "seenote 3"

let d_a[4].vin10 = "4T1B11HK7K"
let d_a[4].vin = "U241806"
let d_a[4].pro = 63312290
let d_a[4].prokey = 0
let d_a[4].billmfg = "TO"
let d_a[4].billcust = "  00001"
let d_a[4].custref = "085AE8GT"
let d_a[4].stdstat = "4"
let d_a[4].rptamt = 70.56
let d_a[4].billdt = "04/08/2019"
let d_a[4].vouchid = "041719TOY9"
let d_a[4].vouchdt = "04/17/2019"
let d_a[4].pdamt = 70.56
let d_a[4].pddt = "04/17/2019"
let d_a[4].err1 = "$$$"
let d_a[4].err2 = "$$$"
let d_a[4].err3 = "$$$"
let d_a[4].currcd = "US"
let d_a[4].otrm = 47
let d_a[4].rmixtrm_p = 0
let d_a[4].shptomfg = "TO"
let d_a[4].shptocust = "  LU"
let d_a[4].sanbr = "LU31816"
let d_a[4].mfgseg = 510
let d_a[4].typmove = ""
let d_a[4].osplc = "285582000"
let d_a[4].dsplc = "286550000"
let d_a[4].oinventdt = "04/04/2019"
let d_a[4].oinventtm = "1236"
let d_a[4].dlvdt = "04/05/2019"
let d_a[4].dlvtm = 1342
let d_a[4].rte1 = "GT"
let d_a[4].rte2 = "LU"
let d_a[4].auditdt = "04/10/2019"
let d_a[4].ldnbr = 18844734
let d_a[4].legnbr = 1
let d_a[4].dltcd = "N"
let d_a[4].cityst = "LOUISVILLE, KY"
let d_a[4].shpfrmmfg = "TO"
let d_a[4].shpfrmcust = "  00047"
let d_a[4].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[4].shpdt = "04/05/2019"
let d_a[4].billrate = 69.03
let d_a[4].invoice_p = ""
let d_a[4].chkdt_p = "04/11/2019"
let d_a[4].miles = 68
let d_a[4].cmpy = "01"
let d_a[4].scac_p = "CASF"
let d_a[4].artyp = ""
let d_a[4].lot = "GT"
let d_a[4].svc = "TK"
let d_a[4].vintyp_p = "1"
let d_a[4].seenote = "seenote 1"
let d_a[5].vin10 = "4T1B11HK7K"
let d_a[5].vin = "U241806"
let d_a[5].pro = 63312290
let d_a[5].prokey = 1
let d_a[5].billmfg = "TO"
let d_a[5].billcust = "  00001"
let d_a[5].custref = "085AE8GT"
let d_a[5].stdstat = "4"
let d_a[5].rptamt = 1.61
let d_a[5].billdt = null
let d_a[5].vouchid = "041719TOY9"
let d_a[5].vouchdt = "04/17/2019"
let d_a[5].pdamt = 1.61
let d_a[5].pddt = "04/17/2019"
let d_a[5].err1 = "$$$"
let d_a[5].err2 = "$$$"
let d_a[5].err3 = "$$$"
let d_a[5].currcd = "US"
let d_a[5].otrm = 47
let d_a[5].rmixtrm_p = 0
let d_a[5].shptomfg = "TO"
let d_a[5].shptocust = "  LU"
let d_a[5].sanbr = "LU31816"
let d_a[5].mfgseg = 510
let d_a[5].typmove = ""
let d_a[5].osplc = "285582000"
let d_a[5].dsplc = "286550000"
let d_a[5].oinventdt = "04/04/2019"
let d_a[5].oinventtm = "1236"
let d_a[5].dlvdt = "04/05/2019"
let d_a[5].dlvtm = 1342
let d_a[5].rte1 = "GT"
let d_a[5].rte2 = "LU"
let d_a[5].auditdt = "04/10/2019"
let d_a[5].ldnbr = 18844734
let d_a[5].legnbr = 1
let d_a[5].dltcd = "N"
let d_a[5].cityst = "LOUISVILLE, KY"
let d_a[5].shpfrmmfg = "TO"
let d_a[5].shpfrmcust = "  00047"
let d_a[5].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[5].shpdt = "04/05/2019"
let d_a[5].billrate = 1.61
let d_a[5].invoice_p = ""
let d_a[5].chkdt_p = "04/11/2019"
let d_a[5].miles = 68
let d_a[5].cmpy = "01"
let d_a[5].scac_p = "CASF"
let d_a[5].artyp = "FS"
let d_a[5].lot = "GT"
let d_a[5].svc = "TK"
let d_a[5].vintyp_p = "1"
let d_a[5].seenote = "seenote 2"
let d_a[6].vin10 = "4T1B11HK7K"
let d_a[6].vin = "U241806"
let d_a[6].pro = 63312290
let d_a[6].prokey = 2
let d_a[6].billmfg = "TO"
let d_a[6].billcust = "  00001"
let d_a[6].custref = "085AE8GT"
let d_a[6].stdstat = "4"
let d_a[6].rptamt = null
let d_a[6].billdt = null
let d_a[6].vouchid = "041719TOY9"
let d_a[6].vouchdt = "04/17/2019"
let d_a[6].pdamt = null
let d_a[6].pddt = "04/17/2019"
let d_a[6].err1 = "$$$"
let d_a[6].err2 = "$$$"
let d_a[6].err3 = "$$$"
let d_a[6].currcd = "US"
let d_a[6].otrm = 47
let d_a[6].rmixtrm_p = 0
let d_a[6].shptomfg = "TO"
let d_a[6].shptocust = "  LU"
let d_a[6].sanbr = "LU31816"
let d_a[6].mfgseg = 510
let d_a[6].typmove = ""
let d_a[6].osplc = "285582000"
let d_a[6].dsplc = "286550000"
let d_a[6].oinventdt = "04/04/2019"
let d_a[6].oinventtm = "1236"
let d_a[6].dlvdt = "04/05/2019"
let d_a[6].dlvtm = 1342
let d_a[6].rte1 = "GT"
let d_a[6].rte2 = "LU"
let d_a[6].auditdt = "04/10/2019"
let d_a[6].ldnbr = 18844734
let d_a[6].legnbr = 1
let d_a[6].dltcd = "N"
let d_a[6].cityst = "LOUISVILLE, KY"
let d_a[6].shpfrmmfg = "TO"
let d_a[6].shpfrmcust = "  00047"
let d_a[6].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[6].shpdt = "04/05/2019"
let d_a[6].billrate = null
let d_a[6].invoice_p = ""
let d_a[6].chkdt_p = "04/11/2019"
let d_a[6].miles = 68
let d_a[6].cmpy = "01"
let d_a[6].scac_p = "CASF"
let d_a[6].artyp = "TC"
let d_a[6].lot = "GT"
let d_a[6].svc = "TK"
let d_a[6].vintyp_p = "1"
let d_a[6].seenote = "seenote 3"

let d_a[7].vin10 = "4T1B11HK7K"
let d_a[7].vin = "U241806"
let d_a[7].pro = 63312290
let d_a[7].prokey = 0
let d_a[7].billmfg = "TO"
let d_a[7].billcust = "  00001"
let d_a[7].custref = "085AE8GT"
let d_a[7].stdstat = "4"
let d_a[7].rptamt = 70.56
let d_a[7].billdt = "04/08/2019"
let d_a[7].vouchid = "041719TOY9"
let d_a[7].vouchdt = "04/17/2019"
let d_a[7].pdamt = 70.56
let d_a[7].pddt = "04/17/2019"
let d_a[7].err1 = "$$$"
let d_a[7].err2 = "$$$"
let d_a[7].err3 = "$$$"
let d_a[7].currcd = "US"
let d_a[7].otrm = 47
let d_a[7].rmixtrm_p = 0
let d_a[7].shptomfg = "TO"
let d_a[7].shptocust = "  LU"
let d_a[7].sanbr = "LU31816"
let d_a[7].mfgseg = 510
let d_a[7].typmove = ""
let d_a[7].osplc = "285582000"
let d_a[7].dsplc = "286550000"
let d_a[7].oinventdt = "04/04/2019"
let d_a[7].oinventtm = "1236"
let d_a[7].dlvdt = "04/05/2019"
let d_a[7].dlvtm = 1342
let d_a[7].rte1 = "GT"
let d_a[7].rte2 = "LU"
let d_a[7].auditdt = "04/10/2019"
let d_a[7].ldnbr = 18844734
let d_a[7].legnbr = 1
let d_a[7].dltcd = "N"
let d_a[7].cityst = "LOUISVILLE, KY"
let d_a[7].shpfrmmfg = "TO"
let d_a[7].shpfrmcust = "  00047"
let d_a[7].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[7].shpdt = "04/05/2019"
let d_a[7].billrate = 69.03
let d_a[7].invoice_p = ""
let d_a[7].chkdt_p = "04/11/2019"
let d_a[7].miles = 68
let d_a[7].cmpy = "01"
let d_a[7].scac_p = "CASF"
let d_a[7].artyp = ""
let d_a[7].lot = "GT"
let d_a[7].svc = "TK"
let d_a[7].vintyp_p = "1"
let d_a[7].seenote = "seenote 1"
let d_a[8].vin10 = "4T1B11HK7K"
let d_a[8].vin = "U241806"
let d_a[8].pro = 63312290
let d_a[8].prokey = 1
let d_a[8].billmfg = "TO"
let d_a[8].billcust = "  00001"
let d_a[8].custref = "085AE8GT"
let d_a[8].stdstat = "4"
let d_a[8].rptamt = 1.61
let d_a[8].billdt = null
let d_a[8].vouchid = "041719TOY9"
let d_a[8].vouchdt = "04/17/2019"
let d_a[8].pdamt = 1.61
let d_a[8].pddt = "04/17/2019"
let d_a[8].err1 = "$$$"
let d_a[8].err2 = "$$$"
let d_a[8].err3 = "$$$"
let d_a[8].currcd = "US"
let d_a[8].otrm = 47
let d_a[8].rmixtrm_p = 0
let d_a[8].shptomfg = "TO"
let d_a[8].shptocust = "  LU"
let d_a[8].sanbr = "LU31816"
let d_a[8].mfgseg = 510
let d_a[8].typmove = ""
let d_a[8].osplc = "285582000"
let d_a[8].dsplc = "286550000"
let d_a[8].oinventdt = "04/04/2019"
let d_a[8].oinventtm = "1236"
let d_a[8].dlvdt = "04/05/2019"
let d_a[8].dlvtm = 1342
let d_a[8].rte1 = "GT"
let d_a[8].rte2 = "LU"
let d_a[8].auditdt = "04/10/2019"
let d_a[8].ldnbr = 18844734
let d_a[8].legnbr = 1
let d_a[8].dltcd = "N"
let d_a[8].cityst = "LOUISVILLE, KY"
let d_a[8].shpfrmmfg = "TO"
let d_a[8].shpfrmcust = "  00047"
let d_a[8].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[8].shpdt = "04/05/2019"
let d_a[8].billrate = 1.61
let d_a[8].invoice_p = ""
let d_a[8].chkdt_p = "04/11/2019"
let d_a[8].miles = 68
let d_a[8].cmpy = "01"
let d_a[8].scac_p = "CASF"
let d_a[8].artyp = "FS"
let d_a[8].lot = "GT"
let d_a[8].svc = "TK"
let d_a[8].vintyp_p = "1"
let d_a[8].seenote = "seenote 2"
let d_a[9].vin10 = "4T1B11HK7K"
let d_a[9].vin = "U241806"
let d_a[9].pro = 63312290
let d_a[9].prokey = 2
let d_a[9].billmfg = "TO"
let d_a[9].billcust = "  00001"
let d_a[9].custref = "085AE8GT"
let d_a[9].stdstat = "4"
let d_a[9].rptamt = null
let d_a[9].billdt = null
let d_a[9].vouchid = "041719TOY9"
let d_a[9].vouchdt = "04/17/2019"
let d_a[9].pdamt = null
let d_a[9].pddt = "04/17/2019"
let d_a[9].err1 = "$$$"
let d_a[9].err2 = "$$$"
let d_a[9].err3 = "$$$"
let d_a[9].currcd = "US"
let d_a[9].otrm = 47
let d_a[9].rmixtrm_p = 0
let d_a[9].shptomfg = "TO"
let d_a[9].shptocust = "  LU"
let d_a[9].sanbr = "LU31816"
let d_a[9].mfgseg = 510
let d_a[9].typmove = ""
let d_a[9].osplc = "285582000"
let d_a[9].dsplc = "286550000"
let d_a[9].oinventdt = "04/04/2019"
let d_a[9].oinventtm = "1236"
let d_a[9].dlvdt = "04/05/2019"
let d_a[9].dlvtm = 1342
let d_a[9].rte1 = "GT"
let d_a[9].rte2 = "LU"
let d_a[9].auditdt = "04/10/2019"
let d_a[9].ldnbr = 18844734
let d_a[9].legnbr = 1
let d_a[9].dltcd = "N"
let d_a[9].cityst = "LOUISVILLE, KY"
let d_a[9].shpfrmmfg = "TO"
let d_a[9].shpfrmcust = "  00047"
let d_a[9].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[9].shpdt = "04/05/2019"
let d_a[9].billrate = null
let d_a[9].invoice_p = ""
let d_a[9].chkdt_p = "04/11/2019"
let d_a[9].miles = 68
let d_a[9].cmpy = "01"
let d_a[9].scac_p = "CASF"
let d_a[9].artyp = "TC"
let d_a[9].lot = "GT"
let d_a[9].svc = "TK"
let d_a[9].vintyp_p = "1"
let d_a[9].seenote = "seenote 3"

let d_a[10].vin10 = "4T1B11HK7K"
let d_a[10].vin = "U241806"
let d_a[10].pro = 63312290
let d_a[10].prokey = 0
let d_a[10].billmfg = "TO"
let d_a[10].billcust = "  00001"
let d_a[10].custref = "085AE8GT"
let d_a[10].stdstat = "4"
let d_a[10].rptamt = 70.56
let d_a[10].billdt = "04/08/2019"
let d_a[10].vouchid = "041719TOY9"
let d_a[10].vouchdt = "04/17/2019"
let d_a[10].pdamt = 70.56
let d_a[10].pddt = "04/17/2019"
let d_a[10].err1 = "$$$"
let d_a[10].err2 = "$$$"
let d_a[10].err3 = "$$$"
let d_a[10].currcd = "US"
let d_a[10].otrm = 47
let d_a[10].rmixtrm_p = 0
let d_a[10].shptomfg = "TO"
let d_a[10].shptocust = "  LU"
let d_a[10].sanbr = "LU31816"
let d_a[10].mfgseg = 510
let d_a[10].typmove = ""
let d_a[10].osplc = "285582000"
let d_a[10].dsplc = "286550000"
let d_a[10].oinventdt = "04/04/2019"
let d_a[10].oinventtm = "1236"
let d_a[10].dlvdt = "04/05/2019"
let d_a[10].dlvtm = 1342
let d_a[10].rte1 = "GT"
let d_a[10].rte2 = "LU"
let d_a[10].auditdt = "04/10/2019"
let d_a[10].ldnbr = 18844734
let d_a[10].legnbr = 1
let d_a[10].dltcd = "N"
let d_a[10].cityst = "LOUISVILLE, KY"
let d_a[10].shpfrmmfg = "TO"
let d_a[10].shpfrmcust = "  00047"
let d_a[10].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[10].shpdt = "04/05/2019"
let d_a[10].billrate = 69.03
let d_a[10].invoice_p = ""
let d_a[10].chkdt_p = "04/11/2019"
let d_a[10].miles = 68
let d_a[10].cmpy = "01"
let d_a[10].scac_p = "CASF"
let d_a[10].artyp = ""
let d_a[10].lot = "GT"
let d_a[10].svc = "TK"
let d_a[10].vintyp_p = "1"
let d_a[10].seenote = "seenote 1"
let d_a[11].vin10 = "4T1B11HK7K"
let d_a[11].vin = "U241806"
let d_a[11].pro = 63312290
let d_a[11].prokey = 1
let d_a[11].billmfg = "TO"
let d_a[11].billcust = "  00001"
let d_a[11].custref = "085AE8GT"
let d_a[11].stdstat = "4"
let d_a[11].rptamt = 1.61
let d_a[11].billdt = null
let d_a[11].vouchid = "041719TOY9"
let d_a[11].vouchdt = "04/17/2019"
let d_a[11].pdamt = 1.61
let d_a[11].pddt = "04/17/2019"
let d_a[11].err1 = "$$$"
let d_a[11].err2 = "$$$"
let d_a[11].err3 = "$$$"
let d_a[11].currcd = "US"
let d_a[11].otrm = 47
let d_a[11].rmixtrm_p = 0
let d_a[11].shptomfg = "TO"
let d_a[11].shptocust = "  LU"
let d_a[11].sanbr = "LU31816"
let d_a[11].mfgseg = 510
let d_a[11].typmove = ""
let d_a[11].osplc = "285582000"
let d_a[11].dsplc = "286550000"
let d_a[11].oinventdt = "04/04/2019"
let d_a[11].oinventtm = "1236"
let d_a[11].dlvdt = "04/05/2019"
let d_a[11].dlvtm = 1342
let d_a[11].rte1 = "GT"
let d_a[11].rte2 = "LU"
let d_a[11].auditdt = "04/10/2019"
let d_a[11].ldnbr = 18844734
let d_a[11].legnbr = 1
let d_a[11].dltcd = "N"
let d_a[11].cityst = "LOUISVILLE, KY"
let d_a[11].shpfrmmfg = "TO"
let d_a[11].shpfrmcust = "  00047"
let d_a[11].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[11].shpdt = "04/05/2019"
let d_a[11].billrate = 1.61
let d_a[11].invoice_p = ""
let d_a[11].chkdt_p = "04/11/2019"
let d_a[11].miles = 68
let d_a[11].cmpy = "01"
let d_a[11].scac_p = "CASF"
let d_a[11].artyp = "FS"
let d_a[11].lot = "GT"
let d_a[11].svc = "TK"
let d_a[11].vintyp_p = "1"
let d_a[11].seenote = "seenote 2"
let d_a[12].vin10 = "4T1B11HK7K"
let d_a[12].vin = "U241806"
let d_a[12].pro = 63312290
let d_a[12].prokey = 2
let d_a[12].billmfg = "TO"
let d_a[12].billcust = "  00001"
let d_a[12].custref = "085AE8GT"
let d_a[12].stdstat = "4"
let d_a[12].rptamt = null
let d_a[12].billdt = null
let d_a[12].vouchid = "041719TOY9"
let d_a[12].vouchdt = "04/17/2019"
let d_a[12].pdamt = null
let d_a[12].pddt = "04/17/2019"
let d_a[12].err1 = "$$$"
let d_a[12].err2 = "$$$"
let d_a[12].err3 = "$$$"
let d_a[12].currcd = "US"
let d_a[12].otrm = 47
let d_a[12].rmixtrm_p = 0
let d_a[12].shptomfg = "TO"
let d_a[12].shptocust = "  LU"
let d_a[12].sanbr = "LU31816"
let d_a[12].mfgseg = 510
let d_a[12].typmove = ""
let d_a[12].osplc = "285582000"
let d_a[12].dsplc = "286550000"
let d_a[12].oinventdt = "04/04/2019"
let d_a[12].oinventtm = "1236"
let d_a[12].dlvdt = "04/05/2019"
let d_a[12].dlvtm = 1342
let d_a[12].rte1 = "GT"
let d_a[12].rte2 = "LU"
let d_a[12].auditdt = "04/10/2019"
let d_a[12].ldnbr = 18844734
let d_a[12].legnbr = 1
let d_a[12].dltcd = "N"
let d_a[12].cityst = "LOUISVILLE, KY"
let d_a[12].shpfrmmfg = "TO"
let d_a[12].shpfrmcust = "  00047"
let d_a[12].frmname = "CASSENS TRANSPORT COMPANY"
let d_a[12].shpdt = "04/05/2019"
let d_a[12].billrate = null
let d_a[12].invoice_p = ""
let d_a[12].chkdt_p = "04/11/2019"
let d_a[12].miles = 68
let d_a[12].cmpy = "01"
let d_a[12].scac_p = "CASF"
let d_a[12].artyp = "TC"
let d_a[12].lot = "GT"
let d_a[12].svc = "TK"
let d_a[12].vintyp_p = "1"
let d_a[12].seenote = "seenote 3"

end function

{------------------------------------------------------------------------}
{ FUNCTION: INPUT_HEADER                                                 }
{------------------------------------------------------------------------}
function input_header()
define
   d_r  record
      vin10       char(10),
      vin         char(07),
      pro         integer,
      prokey      smallint,
      billmfg     char(02),
      billcust    char(07),
      custref     char(10),
      stdstat     char(01),
      rptamt      money(7,2),
      billdt      date,
      vouchid     char(11),
      vouchdt     date,
      pdamt       money(7,2),
      pddt        date,
      err1        char(03),
      err2        char(03),
      err3        char(03),
      currcd      char(02),
      otrm        smallint,
      rmixtrm_p   smallint,
      shptomfg    char(02),
      shptocust   char(07),
      sanbr       char(08),
      mfgseg      smallint,
      typmove     char(02),
      osplc       char(09),
      dsplc       char(09),
      oinventdt   date,
      oinventtm   char(04),
      dlvdt       date,
      dlvtm       smallint,
      rte1        char(05),
      rte2        char(05),
      auditdt     date,
      ldnbr       integer,
      legnbr      smallint,
      dltcd       char(01),
      cityst      char(29),
      shpfrmmfg   char(02),
      shpfrmcust  char(07),
      frmname     char(28),
      shpdt       date,
      billrate    money(7,2),
      invoice_p   char(11),
      chkdt_p     date,
      miles       smallint,
      cmpy        char(02),
      scac_p      char(04),
      artyp       char(02),
      lot         char(02),
      svc         char(02),
      vintyp_p    char(01),
      seenote     char(10)
   end record

let d_r.* = d_a[q_cur].*

options  prompt line first

call disp_messages("03")

let int_flag = false

input by name d_r.vin, d_r.vin10, d_r.custref,
              d_r.stdstat, d_r.mfgseg, d_r.shptomfg,
              d_r.shptocust, d_r.shpfrmmfg, d_r.shpfrmcust,
              d_r.shpdt, d_r.otrm, d_r.osplc, d_r.dsplc,
              d_r.oinventdt, d_r.oinventtm, d_r.dlvdt, d_r.dlvtm,
              d_r.sanbr, d_r.typmove, d_r.rte1,
              d_r.rte2, d_r.billmfg, d_r.billcust,
              d_r.cmpy,
              d_r.rptamt, d_r.pdamt, d_r.billdt,
              d_r.vouchid, d_r.vouchdt, d_r.err1,
              d_r.err2, d_r.err3, d_r.currcd,
              d_r.sanbr, d_r.auditdt, d_r.miles, d_r.lot, d_r.svc
without defaults attribute (reverse)

end function


{------------------------------------------------------------------------}
{ FUNCTION: BROWSE                                                       }
{------------------------------------------------------------------------}
function browse()
define
   s_cur      integer,                           # saving index position
   arrcount   integer,
   keyhit     integer,
   answer     char(01)

open window browse at 4,10 with form "testp1b"
            attributes(border)

call disp_messages("31")
call disp_messages("32")

let s_cur = q_cur

if q_cur + 10 > q_cnt then
   let arrcount = q_cnt - q_cur + 1
else
   let arrcount = 10
end if

for scrline = 1 to arrcount
   if repo_curs("C", "B") then
      display b_rec.vin10, b_rec.vin, b_rec.shptocust, 
              b_rec.pro, b_rec.stdstat, b_rec.rptamt
         to b_record[scrline].vin10, b_record[scrline].vin,
            b_record[scrline].shptocust, b_record[scrline].pro,
            b_record[scrline].stdstat, b_record[scrline].rptamt
   else
      display "", "", "", "", "", ""
         to b_record[scrline].vin10, b_record[scrline].vin,
            b_record[scrline].shptocust, b_record[scrline].pro,
            b_record[scrline].stdstat, b_record[scrline].rptamt
   end if
   let q_cur = q_cur + 1
end for

let q_cur = q_cur - arrcount
let scrline = 1

call disp_counter(q_cur,q_cnt,62,19,"31")

if repo_curs("C", "B") then
   display b_rec.vin10, b_rec.vin, b_rec.shptocust,
           b_rec.pro, b_rec.stdstat, b_rec.rptamt
      to b_record[scrline].vin10, b_record[scrline].vin,
         b_record[scrline].shptocust, b_record[scrline].pro,
         b_record[scrline].stdstat, b_record[scrline].rptamt attribute(reverse)
end if

if fgl_getenv("A4GL_UI")="XML" or fgl_getenv("A4GL_UI")="XMLJSON" then
   while true
      prompt "Press Something" for char answer
         on key ("accept")
            if repo_curs("C", "B") then    # R4GL requires return values
               let q_cur = q_cur           # to be used whether they are
            end if                         # needed or not.
            exit while
         on key ("interrupt")
            let q_cur = s_cur
            if repo_curs("C", "B") then    # R4GL requires return values
               let q_cur = q_cur           # to be used whether they are
            end if                         # needed or not.
            exit while
         on key ("down")
            call line_down()
         on key ("right")
            call line_down()
         on key ("up") 
            call line_up()
         on key ("left")
            call line_up()
         on key ("f3")
            call page_down()
         on key ("f4")
            call page_up()
         on key ("f10")
            call fgl_prtscr()
      end prompt
   end while
else
   while true
      let keyhit = fgl_getkey()
      case
         when keyhit = fgl_keyval("accept")
            if repo_curs("C", "B") then    # R4GL requires return values
               let q_cur = q_cur           # to be used whether they are
            end if                         # needed or not.
            exit while
         when keyhit = fgl_keyval("interrupt")
            let q_cur = s_cur
            if repo_curs("C", "B") then    # R4GL requires return values
               let q_cur = q_cur           # to be used whether they are
            end if                         # needed or not.
            exit while
         when keyhit = fgl_keyval("down") or keyhit = fgl_keyval("right")
            call line_down()
         when keyhit = fgl_keyval("up") or keyhit = fgl_keyval("left")
            call line_up()
         when keyhit = fgl_keyval("f3")     # next key
            call page_down()
         when keyhit = fgl_keyval("f4")     # previous key
            call page_up()
         when keyhit = fgl_keyval("f10")
            call fgl_prtscr()
         otherwise
            error ""
      end case
   end while
end if

close window browse

call disp_cur_row()
call disp_counter(q_cur,q_cnt,96,33,"01")

end function

{------------------------------------------------------------------------}
{ FUNCTION: LINE_DOWN                                                    }
{------------------------------------------------------------------------}
function line_down()

if q_cur + 1 > q_cnt then
   call disp_messages("02")
   return
else
   let q_cur = q_cur + 1
end if

display b_rec.vin10, b_rec.vin, b_rec.shptocust, b_rec.pro,
        b_rec.stdstat, b_rec.rptamt
   to b_record[scrline].vin10, b_record[scrline].vin,
      b_record[scrline].shptocust, b_record[scrline].pro,
      b_record[scrline].stdstat, b_record[scrline].rptamt

if scrline + 1 > 10 then
   scroll b_record.* up
else
   let scrline = scrline + 1
end if

call disp_counter(q_cur,q_cnt,62,19,"31")

if repo_curs("C", "B") then
   display b_rec.vin10, b_rec.vin, b_rec.shptocust, 
           b_rec.pro, b_rec.stdstat, b_rec.rptamt
      to b_record[scrline].vin10, b_record[scrline].vin,
         b_record[scrline].shptocust, b_record[scrline].pro,
         b_record[scrline].stdstat, b_record[scrline].rptamt attribute(reverse)
end if

end function

{------------------------------------------------------------------------}
{ FUNCTION: LINE_UP                                                      }
{------------------------------------------------------------------------}
function line_up()

if q_cur - 1 < 1 then
   call disp_messages("02")
   return
else
   let q_cur = q_cur - 1
end if

display b_rec.vin10, b_rec.vin, b_rec.shptocust, b_rec.pro,
        b_rec.stdstat, b_rec.rptamt
   to b_record[scrline].vin10, b_record[scrline].vin,
      b_record[scrline].shptocust, b_record[scrline].pro,
      b_record[scrline].stdstat, b_record[scrline].rptamt

if scrline - 1 < 1 then
   scroll b_record.* down
else
   let scrline = scrline - 1
end if

call disp_counter(q_cur,q_cnt,62,19,"31")

if repo_curs("C", "B") then
   display b_rec.vin10, b_rec.vin, b_rec.shptocust, 
           b_rec.pro, b_rec.stdstat, b_rec.rptamt
      to b_record[scrline].vin10, b_record[scrline].vin,
         b_record[scrline].shptocust, b_record[scrline].pro,
         b_record[scrline].stdstat, b_record[scrline].rptamt attribute(reverse)
end if

end function

{------------------------------------------------------------------------}
{ FUNCTION: PAGE_DOWN                                                    }
{------------------------------------------------------------------------}
function page_down()

if (q_cur - scrline + 1) + 10 > q_cnt then
   call disp_messages("02")
   return
else
   let q_cur = (q_cur - scrline + 1) + 10
end if

for scrline = 1 to 10
   if q_cur <= q_cnt then
      if repo_curs("C", "B") then
         display b_rec.vin10, b_rec.vin, b_rec.shptocust,
               b_rec.pro, b_rec.stdstat, b_rec.rptamt
            to b_record[scrline].vin10, b_record[scrline].vin,
               b_record[scrline].shptocust, b_record[scrline].pro,
               b_record[scrline].stdstat, b_record[scrline].rptamt
      end if
   else
      display "", "", "", "", "", ""
         to b_record[scrline].vin10, b_record[scrline].vin,
            b_record[scrline].shptocust, b_record[scrline].pro,
            b_record[scrline].stdstat, b_record[scrline].rptamt
   end if
   let q_cur = q_cur + 1
end for

let q_cur = q_cur - 10
let scrline = 1

call disp_counter(q_cur,q_cnt,62,19,"31")

if repo_curs("C", "B") then
   display b_rec.vin10, b_rec.vin, b_rec.shptocust,
         b_rec.pro, b_rec.stdstat, b_rec.rptamt
      to b_record[scrline].vin10, b_record[scrline].vin,
         b_record[scrline].shptocust, b_record[scrline].pro,
         b_record[scrline].stdstat, b_record[scrline].rptamt attribute(reverse)
end if

end function

{------------------------------------------------------------------------}
{ FUNCTION: PAGE_UP                                                      }
{------------------------------------------------------------------------}
function page_up()

if q_cur = 1 then
   call disp_messages("02")
   return
else
   if (q_cur - scrline + 1) - 10 < 1 then
      let q_cur = 1
   else
      let q_cur = (q_cur - scrline + 1) - 10
   end if
end if

for scrline = 1 to 10
   if q_cur <= q_cnt then
      if repo_curs("C", "B") then
         display b_rec.vin10, b_rec.vin, b_rec.shptocust,
                 b_rec.pro, b_rec.stdstat, b_rec.rptamt
            to b_record[scrline].vin10, b_record[scrline].vin,
               b_record[scrline].shptocust, b_record[scrline].pro,
               b_record[scrline].stdstat, b_record[scrline].rptamt
      end if
   else
      display "", "", "", "", "", ""
         to b_record[scrline].vin10, b_record[scrline].vin,
            b_record[scrline].shptocust, b_record[scrline].pro,
            b_record[scrline].stdstat, b_record[scrline].rptamt
    end if
   let q_cur = q_cur + 1
end for

let q_cur = q_cur - 10
let scrline = 1

call disp_counter(q_cur,q_cnt,62,19,"31")

if repo_curs("C", "B") then
   display b_rec.vin10, b_rec.vin, b_rec.shptocust,
           b_rec.pro, b_rec.stdstat, b_rec.rptamt
      to b_record[scrline].vin10, b_record[scrline].vin,
         b_record[scrline].shptocust, b_record[scrline].pro,
         b_record[scrline].stdstat, b_record[scrline].rptamt attribute(reverse)
end if

end function

{------------------------------------------------------------------------}
{ FUNCTION: REPO_CURS                                                    }
{------------------------------------------------------------------------}
function repo_curs(direction, call_by)
define
   direction   char(01),
   call_by     char(01)

let b_rec.vin10 = d_a[q_cur].vin10
let b_rec.vin = d_a[q_cur].vin
let b_rec.shptocust = d_a[q_cur].shptocust
let b_rec.pro = d_a[q_cur].pro
let b_rec.stdstat = d_a[q_cur].stdstat
let b_rec.rptamt = d_a[q_cur].rptamt

return true

end function

{------------------------------------------------------------------------}
{ FUNCTION: DISP_COUNTER                                                 }
{------------------------------------------------------------------------}
function disp_counter(curr,tot,win,lnbr,mnbr)
define
   disp_str   char(96),
   curr_c     char(13),
   tot_c      char(13),
   mnbr       char(02),
   curr       integer,
   tot        integer,
   win        integer,
   lnbr       smallint,
   i          smallint

call disp_messages(mnbr)

let curr_c = curr using "<,<<<,<<<,<<<"
let tot_c = tot using "<,<<<,<<<,<<<"

let disp_str = "( ", curr_c clipped, " of ", tot_c clipped, " )"

let i = (win - length(disp_str))/2 + .5

display disp_str at lnbr,i
let i = win - 15
display "Crtl-W for Help" at lnbr,i

end function
