{ Field-attribute test for the web UI (WEBUI_TASKS.md #22): UPSHIFT, REQUIRED, INCLUDE, PICTURE, DEFAULT, AUTONEXT, FORMAT
  (FORMAT must be exactly as long as the field is wide, or fcompile refuses it - IGNOREFMTERR=Y turns that check off) }
main
define code char(10), yn char(1), phone char(12), dt date, amt decimal(8,2)

open window w1 at 2,2 with form "attrtest" attribute (border)
message "keep me"

input by name code, yn, phone, dt, amt
if int_flag then
    display "interrupted"
else
    display "got:", code clipped, "/", yn clipped, "/", phone clipped
end if
end main
