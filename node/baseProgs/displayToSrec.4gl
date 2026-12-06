globals
define
   busy_open       smallint,
   hiden_options   smallint,
   q_cnt           smallint

end globals

main

open window win1 at 2,3 with 33 rows, 96 columns
   attribute (border, red)
open form testp1 from "testp1"
display form testp1

call disp_cur_row()
sleep 1
end main

{------------------------------------------------------------------------}
{ FUNCTION: DISP_CUR_ROW                                                 }
{------------------------------------------------------------------------}
function disp_cur_row()
define
   p_vinmove record
      vin10   char(10),
      vin     char(07),
      pro     integer
   end record,
   i    smallint

let p_vinmove.vin10 = "5TDYZ3DC8L"
let p_vinmove.vin = "S044389"
let p_vinmove.pro = 64852401

#display by name p_vinmove.vin10, p_vinmove.vin, p_vinmove.pro

for i = 1 to 4
   display i using "&&&&" to asn_data[i].asndata
end for

end function
