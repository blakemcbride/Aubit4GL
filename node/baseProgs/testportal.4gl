main
define
   i       smallint,
   xpos    smallint,
   blnks   CHAR(79),
   msg     char(50),
   lftsub_usr CHAR(28),
   r array [24] of char(37),
   selection CHAR(20),
   rownum  smallint,
   gcnt    smallint
   

OPTIONS FORM LINE 4, COMMENT LINE LAST, PROMPT LINE LAST

OPEN WINDOW mainmenu AT 2, 2 WITH 21 ROWS, 77 COLUMNS ATTRIBUTES(BORDER)

OPEN FORM form1 FROM "mainmenu"
DISPLAY FORM form1

DISPLAY "=================================================",
        "=================================================" AT 3, 1

FOR i = 5 TO 17
   DISPLAY "                                                 ",
           "                                                 " AT i, 1
END FOR

LET blnks = "                                       ",
            "                                       "

DISPLAY blnks AT 1, 1

let msg = "MAIN MENU"

LET xpos = (80 - LENGTH(msg))/2

DISPLAY msg CLIPPED AT 1, xpos

let r[1]  = " 1. Accounting           (ACMENU)    "
let r[2]  = " 2. Data Communication   (DCMENU)    "
let r[3]  = " 3. Damage Prevention    (DPMENU)    "
let r[4]  = " 4. Operator Maintenance (OMMENU)    "
let r[5]  = " 5. Operations           (OPMENU)    "
let r[6]  = " 6. Personnel            (PLMENU)    "
let r[7]  = " 7. Shop                 (SPMENU)    "
let r[8]  = " 8. SQL Forms            (SQLMENU)   "
let r[9]  = " 9. System Maintenance   (SYMENU)    "
let r[10] = "10. Utilities            (UTMENU)    "
let r[11] = "12. Terminal System      (TRMMENU)   "

LET rownum = 5
let gcnt = 11

for i = 1 to gcnt
   DISPLAY r[i] AT rownum, 2
   LET rownum = rownum + 1
end for

let lftsub_usr = "MAIN:falbe:Term 01          "

DISPLAY lftsub_usr TO lftside

INPUT BY NAME selection

if selection = "TESTP1" then
   run "./testp1.4ge" in form mode
end if

end main


