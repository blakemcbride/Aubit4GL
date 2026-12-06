# Plan: Angular frontend ⇄ ui_json driver, end to end

**Date:** 2026-06-10. **Goal:** a 4GL program running with `A4GL_UI=JSON` (`libUI_JSON.so`)
talks pure JSON through `server-angular.js` to the Angular app, with TRIGGERED responses
flowing back as JSON. Working reference for behavior: ExtJS app + `libUI_XMLJSON.so` + `server.js`.

## Target pipeline

```
4GL prog (A4GL_UI=JSON)          server-angular.js              Angular app
  libUI_JSON.so  ── TCP :1234 ──►  net server      ── socket.io ──►  SocketService
       ▲    JSON envelopes          'command' events                CommandDispatcher
       │                                                                  │
       └──── JSON TRIGGERED ◄────  'trigger' events  ◄────────────  sendTriggered()
```

## Recon findings that drive the plan (2026-06-10)

1. **`libUI_JSON.so` is never built.** Root Makefile only has a `clean` rule for
   `lib/libui/ui_json`. The driver source is a near-complete sibling of `ui_xml`.
2. **C driver emits malformed JSON** (lines per recon): `MOVEWINDOW` json.c:2160 (`/,` and
   `>` for `}`), `EXECUTE` json.c:2047 (`=` not `:`), `UIDIRECT` json.c:1978, `FRONTCALL`
   json.c:4208 (unquoted key), `CREATEWINDOW` json.c:2911 (missing comma), `SLEEP`
   uilib/uilib.c:806 (missing `:`/`,`).
3. **C driver emits raw XML inside the JSON stream**: `<MENUSET>` uilib.c:1203,
   `<INPUTVARIABLES>`/`<INPUTVARIABLE>` uilib.c:1728/1746/1762 — breaks MENU and INPUT.
4. **Envelope format** (pipe.c:401): `{ "ID":"n","PID":"n","Commands": [ {...}, null]}` —
   trailing `null` sentinel in the array; consumers must skip it.
5. **Inbound TRIGGERED must be JSON** — parsed by `ui_json/uilib/jsonlib.c:539`
   (`getTriggeredAttribute`). Keys: `ID, ENVELOPEID, YOURID, TYPE, DATA, SCRLINE, ARRLINE,
   ARRCOUNT, LASTKEY, LASTCURSOR, INFIELD, FILEID, BUFFERTOUCHED, PROGRAMNAME, FILELEN,
   CNT, MAXCNT`, plus `SVS:[{FN,FT,T,Value}]` and `SYNCROWS:[...]`.
   **But `server-angular.js:1060` (`formatTriggeredPacket`) sends XML** — round-trip dead on arrival.
6. **server-angular.js** otherwise already targets this pipeline: spawns with `A4GL_UI=JSON`,
   auto-detects XML/JSON envelopes (brace-depth framing), emits socket.io `command` events,
   serves the Angular dist, HTTP `/auth/login` (PAM) + `startProgram` event.
   Caveat: JSON `PROGRAMSTARTUP` uses `EnvironmentVariables/ProgramName` keys; the GUID
   extraction at server-angular.js:726 checks the XML-conversion key (`env`) — must handle both.
7. **Angular app**: sound architecture (dispatcher + lazy handlers + ApplicationService),
   but `ng build` FAILS (openform.handler.ts:64 `definition`, openwindow.handler.ts:86
   `element`, window.component.ts invalid `@standalone`). Self-contradiction:
   `TriggeredPacket.SVS` typed `{NAME,VALUE}` while input.handler builds `{FN,Value,FT,T}`
   (the latter is correct). Several handlers bypass the rendering pipeline with raw DOM or
   fire TRIGGERED at the wrong lifecycle point (prompt fires immediately instead of on
   WAITFOREVENT; formloop invents TRIGGERED packets; displayarray hardcodes ENVELOPEID:0).
8. **Forms**: JSON driver opens `<form>.afr.json` (json.c:365 appends `.json`,
   `A4GL_open_file_dbpath`); `note.afr.json` exists as an example. Other test forms only
   have `.afr.dat` — need the JSON form generation step (libpacker/formxml/formjson).
9. `server.js` local-launch path is broken anyway (`Guid()` undefined, server.js:865) —
   no reason to keep it in this pipeline; ExtJS+server.js stays untouched as reference.
10. Driver transport selection (comms.c:150): `AFGLSERVER` set ⇒ direct TCP to
    `AFGLSERVER:AFGLPORT`; node sets `localhost:1234`. `LOGPROXY=Y` logs wire bytes to
    `logproxy.in/out` — useful for debugging.

## Canonical protocol decisions

- **Driver → server:** newline-delimited JSON envelope `{ID, PID, Commands:[...]}`,
  `Commands[]` objects have `"type"` discriminator; trailing `null` sentinel skipped by server.
- **Server → browser:** socket.io `command` event, envelope `{ID, PID, CONNUID, EXECUID,
  commands:[...]}`; command attribute keys passed through; dispatcher shim provides
  case-insensitive access.
- **Browser → server:** socket.io `trigger` event, object `{ENVELOPEID, ID, INFIELD?,
  LASTKEY?, SVS?:[{FN,FT,T,Value}], ...}`.
- **Server → driver:** single-line JSON object, `\n`-terminated, exactly the jsonlib.c key
  set above. No XML anywhere on this path.

## Phases & tasks

### Phase 1 — C driver builds and speaks valid JSON ✅ (2026-06-10)
- [x] **T5** `libUI_JSON.so` builds; `lib/libui/ui_json` added to root Makefile
      (`core.ui.xml` target); plugin in `plugins-1.6.3/`.
- [x] **T6** Capture harness at `node/tools/capture-envelopes.js`; run1/prompt/displayAt/
      msgBox/jsontest1 all emit 100% valid JSON envelopes.
- [x] **T7** Fixed: UIDIRECT/EXECUTE/MOVEWINDOW/CREATEWINDOW/FRONTCALL/FILE format strings
      (json.c), SLEEP + MENUSET + Events commas/sentinel + Fields `},/>` residue +
      INPUTARRAY ROWS block (uilib.c). FRONTCALL `null,]` and empty-params trailing comma
      also fixed. INPUTVARIABLES XML was in dead (commented-out) code. Verified live:
      INPUT round-trip carries values into 4GL vars (`got:Mike/Aubury`).

### Phase 2 — server round-trip ✅ (2026-06-10)
- [x] **T8** `formatTriggeredPacket(data, jsonMode)` emits single-line JSON per jsonlib.c
      contract (ID and SVS may coexist); per-connection JSON-mode flag; GUID extraction
      handles `EnvironmentVariables` (native JSON) and `env` (XML-converted); null
      sentinels filtered. ALSO fixed: `convertJSONEnvelopeToObject` looked for lowercase
      `"commands":[` — now direct-parses valid driver JSON (`Commands`/`ID`/`PID`) with
      the legacy repair path as fallback; GUID extraction parses only the FIRST complete
      JSON object (`extractFirstJSONObject`) since PROGRAMSTARTUP + the first UI envelope
      arrive in one TCP chunk.
- [x] **T9** `node/tools/protocol-test.js` — all three scenarios PASS through the full
      stack (4GL → libUI_JSON → TCP :1234 → server-angular.js → socket.io → client →
      trigger → JSON TRIGGERED → 4GL advances):
      `menu` (run1: fgl_exit_menu → PROGRAMSTOP), `prompt` (ACCEPT+SVS → DISPLAY echo),
      `input` (jsontest1: OPENWINDOWWITHFORM+INPUT → ACCEPT with 2 SVS values →
      `got:val1/val2`). Note: `startProgram` works without socket auth (pre-existing
      hole, flagged for later).

### Phase 3 — Angular app
- [x] **T10** Build fixed (invalid `@standalone` decorators in window/menu-bar/ring-menu
      components; the two handler type errors were already gone) → `ng build` green.
- [x] **T11** Contract & lifecycle fixes done (2026-06-10): `ScreenValue` → `{FN,FT,T,Value}`,
      `ENVELOPEID` string throughout; input/prompt/menu/displayarray rewritten to the
      context + WAITFOREVENT ContextActivate lifecycle with shared `'C'+CONTEXT` registry;
      formloop sends nothing; openwindowwithform routes via ApplicationService and decodes
      FORM.Data base64 chunks; displayto reads json.c's real `Fields`/`Values` keys;
      display.handler reads `Data` (was lowercase `data`).
- [x] **T12** SocketService/AuthService confirmed against server-angular.js
      (`command`, `trigger`, `startProgram`, POST `/auth/login`; user `aubit4gl`
      bypasses PAM in dev).

### Phase 4 — forms & end-to-end ✅ (2026-06-10)
- [x] **T13** `aubit fcompile -json x.per` → `x.json` (10 baseProgs forms generated).
      Driver reads `<formname>.json` via DBPATH and embeds it base64 in
      OPENWINDOWWITHFORM. Field-name note: form definitions use qualified names
      (`formonly.fname`) while INPUT Fields use column names (`fname`) — Angular
      DynamicFormComponent + ApplicationService now match both (like ExtJS).
- [x] **T14** Full e2e in headless Firefox (selenium + snap geckodriver,
      `node/tools/browser-e2e.js`): login (aubit4gl dev bypass) → `menu` (run1 menu
      renders), `prompt` (dialog → type → OK → FREE closes it), `form` (jsontest1:
      window+form render, fields enabled by INPUT context, typed values → OK →
      TRIGGERED `{ID:'ACCEPT',INFIELD,SVS:[{FN:'fname',Value:'Browser'},
      {FN:'lname',Value:'E2E'}]}` → program completes). Screenshots /tmp/e2e-*.png.
      All 6 checks green: protocol menu/prompt/input + browser menu/prompt/form.
- [x] **T15** Docs + memory updated; test deps (socket.io-client, selenium-webdriver)
      added to node/package.json devDependencies.

## Running it
```
cd node && node server-angular.js 8080      # serves Angular dist + TCP :1234
firefox http://localhost:8080                # login: aubit4gl / anything / pick program
# regression:  node tools/protocol-test.js menu|prompt|input
#              PATH=$PATH:/snap/bin node tools/browser-e2e.js menu|prompt|form
```

## Phase 5 — Material GUI re-skin + customer.4ae ✅ (2026-06-10/11)
- [x] **T16** Terminal theme replaced with Material GUI (blue #1976d2 app bar, white
      elevated window cards, menus/toolbars as buttons, Material-styled inputs,
      Material-quality prompt dialog). Widget-type mapping like ExtJS:
      Edit→text, TextEdit→textarea, DateEdit→date, SpinEdit→number, Button→button.
- [x] **T17** Screen-array Tables render as row/column grids; cells addressed as
      `field-<name>[<row>]`; value plumbing accepts subscripted names.
- [x] **T18** All 6 regression checks green on the re-skinned bundle.
- [x] **T19** "customer.4ae fails remotely" — NOT environment. Two real bugs:
      (1) driver emitted window CONFIG (itself JSON, e.g. `{ "resizable":true}`)
      unescaped → invalid envelope (fixed: json_escape on TEXT/STYLE/CONFIG in
      OPENWINDOWWITHFORM + CREATEWINDOW); (2) Angular frontcall.handler sent an
      unsolicited junk trigger (no ID) which desynced the protocol → 4GL exit 2.
      Fixed to the real contract: driver requests the result with a bare
      WAITFOREVENT (no CONTEXT) and expects `ID:"FRONTCALLRETURN"` + EXPECT SVS
      values; args come from `Parameters` (not legacy `vs`); EXPECT=0 sends nothing.
      customer.4ae now runs fully in the browser.

## Phase 6 — fgldemo end-to-end (2026-06-11)
- [x] **T20** fgldemo → Customer renders (menu items missing `_envelopeID` dropped
      clicks silently; menu clicks now route via context.selectItem with
      active-check; OPENFORM reads real `Form` key + FORMNAME; implicit default
      SCREEN window via `getOrCreateWindow`; fgldemo `.json` forms compiled).
- [x] **T21** CONSTRUCT works end-to-end with live Informix data (Find-cust →
      criteria `A*` → BROWSE shows row 115 Alfred Grant). Fixes: driver
      `dump_events` emitted separator commas on top of uilib_event's trailing
      commas (invalid Events JSON); CONSTRUCT was missing from the dispatcher's
      handler import map entirely; construct.handler rewired to real
      Fields/Columns/Events payload incl. `customer.*` wildcards; DISPLAYTO
      values now render (DynamicFormComponent reads through to live field
      state via getDisplayValue instead of a stale local cache).
      Regression: 7/7 (protocol menu/prompt/input + browser menu/prompt/form/construct).
- [x] **T22** BROWSE Next: menu persists across selections. Menu selectItem no
      longer frees its context (the 4GL MENU statement stays alive; the driver
      re-arms via WAITFOREVENT and sends FREE when done); free.handler read
      lowercase `context` (real key `CONTEXT`) so FREE was a no-op; menu clicks
      are now strictly routed through the active context (clicks between
      selection and re-arm are dropped, like TUI keyboard input). The construct
      e2e scenario now covers Next (row 115→104, menu persists).

## Phase 7 — fgldemo Update-cust + menu polish (2026-06-11)
- [x] **T23** Update-cust crash fixed. Root cause was a C driver double-free:
      `uilib_menu_start` stored `mt` in `contexts[].ui.menu.menutitle` AND
      `free()`d it; when BROWSE exited via Select/Quit, `uilib_free_menu`
      freed the same pointer → `free(): double free` abort. The construct test
      never exited BROWSE (only stepped rows) so it missed this. Removed the
      stray free (matches ui_xml ownership). Full Find→Select→Update→OK now
      works end-to-end against live Informix (verified row 115 company edit).
      Note: update_customer() calls mess() which does `SLEEP 3` before the menu
      re-arms — not a hang. New `update` browser e2e scenario covers it.
- [x] NEXTOPTION focus: the highlighted option (e.g. "Update-cust" after a
      query) is now visually highlighted AND focused so Enter/Space selects it,
      mirroring the TUI ring menu. NEXTOPTION arrives before the re-show
      WAITFOREVENT, so it's stored as `app._pendingMenuHighlight` and applied by
      setWindowMenu when the menu re-appears. Menu items are now keyboard-
      focusable (tabindex) with Enter/Space → select.

## Phase 8 — fgldemo One-add / Many-add (2026-06-11)
- [x] One-add & Many-add work end-to-end (live Informix INSERT, serial
      customer_num returned). Two fixes:
      1. **INPUT WITHOUT_DEFAULTS**: the handler ignored it. `WITHOUT_DEFAULTS:0`
         (INPUT BY NAME) must CLEAR the fields before entry; `:1` (WITHOUT
         DEFAULTS, e.g. Update-cust) keeps them. Without this, Many-add's 2nd
         loop iteration showed the previous record, and One-add after a Find
         showed stale data.
      2. **ERROR was a modal dialog** blocking the form. TUI (source of truth)
         shows ERROR on the error line, non-blocking — the program continues
         immediately (Many-add's `ERROR "Customer data entered"` fires while the
         loop re-opens the INPUT underneath). Now routed to `win.errorText`.
         Traditional behaviour: the message REMAINS until the next key press /
         click, or until an empty `ERROR ""` call clears it (no arbitrary
         timeout). ExtJS's configurable dialog mode is preserved as opt-in:
         `window.A4GL_ERROR_DIALOG=true` or localStorage `A4GL_ERROR_DIALOG=1`.
      Many-add loop verified: OK → insert + blank re-INPUT → OK → Cancel ends
      loop → menu returns. 10/10 regression green.
- NOTE (user guidance): TUI mode is the source of truth; the ExtJS port is
      close but NOT always correct (e.g. its ERROR-as-modal, its half-baked
      INPUT clear with a leftover alert()). A form stays displayed after an
      INPUT completes — it is only cleared by a NEW input-with-defaults at its
      start, or removed by CLOSE FORM / window close. Don't clear on INPUT end.

## Phase 9 — ui.extjs front calls (2026-06-11)
- [x] Completed the `ui.extjs.*` front-call contract (defined in
      `lib/libaubit4gl/ui_objects/ui.extjs.objspec` → generated `ui.extjs.c` →
      `A4GL_ui_frontcall("INTERNAL","ui.extjs.<m>",...)` → FRONTCALL envelope).
      frontcall.handler.ts now implements all of them:
      - executejavascript(code)->result, setapplicationname (app bar, reactive),
        setscreenname (current window title), **setwindowname(win,title)** (was
        missing), setgetkeymessage.
      - **messagebox(title,text,buttons)->code**: Material dialog (was native
        confirm()). buttons 0=OK 1=OK/Cancel 2=Retry/Cancel 3=Yes/No/Cancel
        4=Yes/No; return OK/Yes=1, Cancel=2, Retry/No=3 (matches ExtJS).
      - **prompt(title,text,value)->text**: Material dialog (was native prompt()).
      Reusable async `modalDialog()` helper; Enter=first button, Esc=last.
      Verified by `fcalltest.4gl` + browser `frontcall` scenario (11/11 green).
      NOTE: other ui_objects (browser/combobox/progress/dashboard/gantt/vdc)
      intentionally NOT implemented — user said not needed.

## Phase 10 — Orders / DISPLAY ARRAY into a screen array (2026-06-11)
- [x] fgldemo Orders > Find-order (search customer 106) > Select > shows the
      order's line items via `DISPLAY ARRAY p_items TO s_items.*`. Four fixes:
      1. **DISPLAYARRAY handler rewritten**: was building a floating DOM table;
         now populates the form's SCREEN ARRAY cells (the FormTable) via
         setFormFieldValue with subscripted names ("item_num[1]"...). Payload:
         Rows[].Data[] positional, matched to FormTable.columns in order. Shows
         an OK toolbar to exit (ESC/ACCEPT); supports row select (ARRLINE).
      2. **Parser collected 0 table columns**: Table items carry name/colName
         DIRECTLY (no type:"FormField" wrapper); the check required FormField.
         Now accepts any item with name/colName (skips the {type:"last"} sentinel).
      3. **Screen array had no grid position**: neither the JSON nor XML packer
         emits posX/posY for the array. Recover it in the parser
         (positionTablesFromLabels): the column header label row whose label
         count == column count gives startRow (+1) and per-column posX.
      4. DynamicFormComponent renders array cells INLINE (absolute grid coords)
         when startRow is known, else a fallback block table.
      Verified: George Watson 106, order 1004, 4 items render aligned under the
      Item No./Stock No./Code/Description/Quantity/Price/Total headers. 12/12 green.

## Phase 11 — Orders polish: header fields, scroll, clear (2026-06-11)
Reported against Orders > Find-order (customer 127, order 1023, 6 items):
- [x] **Order header not filled** (Order No/Date/PO): DISPLAYTO sends a record
      wildcard `Fields:[{Name:"orders.*"}]` with positional Values. The handler
      treated "orders.*" as a literal field. Now expands record wildcards to the
      member fields (ApplicationService.expandRecordWildcard, via form Records).
- [x] **Order fields rendered as dark/black boxes**: DISPLAYTO misused each
      value's `TYPE` (SQL data type: 2=int 7=date 8=money 0=char) as a display
      colour. The colour is the command-level ATTRIBUTE; TYPE is the data type.
- [x] **Display array not scrollable**: driver sends ALL rows (ARRCOUNT 6) but
      pageSize is 4. Screen array is now a positioned scroll container showing
      pageSize rows, scrolling when ARRCOUNT exceeds it (`_rowCount` from
      DISPLAYARRAY drives row count). Verified scrollHeight>clientHeight for 127.
- [x] **Grid didn't clear**: CLEAR handler was a no-op stub. Now implemented
      (ApplicationService.clearFieldSpec): handles record wildcards ("orders.*"),
      screen-array rows ("s_items.*" = row 1, "s_items[2].*" = row 2), and
      single fields.
- [x] Bonus: DateEdit fields now render as text (4GL US-format dates like
      "07/24/2008" left a native type=date input blank).
- [x] **Parser bug found**: screen-array Table columns have name/colName but NO
      type:"FormField" wrapper — the column collector required FormField and got
      0 columns (so testp1/orderform arrays never rendered before). Fixed.

## Phase 12 — DBDATE date format (2026-06-11)
- [x] PROGRAMSTARTUP env carries DBDATE (e.g. "MDY4/" = MM/DD/YYYY) — the
      authoritative DATE display format. Now captured (programstartup.handler →
      app.dbDate + ApplicationService.dbDate). Date fields render in DBDATE
      format as text (a native type=date can't show a custom format and rejected
      the US-format value, leaving it blank) with a 📅 picker button that
      converts ISO↔DBDATE (shared/utils/date.utils.ts: parseDbDate, dbdatePattern,
      dbdateToIso, isoToDbdate). Placeholder = DBDATE pattern.
- [x] Date-field DETECTION fix: order_date has widget type "Edit" but sqlType
      "DATE"; isDateField() now checks BOTH widget DateEdit and DATE/DATETIME
      sql type (getInputType's SQL-date fallback was making it a native picker).

## Phase 13 — fields display-only outside INPUT/CONSTRUCT (2026-06-12)
- [x] Form fields (and screen-array cells) were editable whenever no input
      context was active — they defaulted to enabled unless flagged isDisplay.
      In 4GL a form is display-only except during INPUT / INPUT ARRAY /
      CONSTRUCT. Flipped isFieldReadonly/isFieldEnabled/isCellReadonly: with no
      `enabledFields` (no active context) everything is read-only; editable only
      when the active context has enabled that field/cell. Verified: customer_num
      editable during Find-order CONSTRUCT; all 43 fields read-only in the
      display after Select.

## INPUT ARRAY — DONE 2026-08-07 (13/13 checks green)

Verified live with the DB-free `baseProgs/iarrtest.4gl/.per` (INPUT ARRAY
WITHOUT DEFAULTS, 2 pre-filled rows, BEFORE/AFTER ROW blocks) — both a
headless protocol probe (`tools/iarr-probe.js accept|interrupt`) and a
browser e2e scenario (`browser-e2e.js iarrtest`).

Wire contract (all verified against jsonlib.c / uilib.c, not imagined):
- Driver → UI: `INPUTARRAY {CONTEXT, ARRCOUNT, MAXARRSIZE, ARRVARIABLES,
  ALLOWINSERT, ALLOWDELETE, WITHOUT_DEFAULTS, Fields:[{Name:"s_items.*"}],
  Events:[{event:"BEFORE_ROW",ID:n}, {event:"AFTER_FIELD",FIELD:"x",ID:n},
  {event:"ONKEY",KEY:"..",ID:n}, …]}` followed by WAITFOREVENT carrying
  `Rows:[{SUBSCRIPT:n,Values:[positional per column]},…]` (initial page and
  any later program-side changes).
- UI → driver: `{ENVELOPEID, ID:"ACCEPT"|"INTERRUPT"|"<numeric event ID>",
  INFIELD, SCRLINE, ARRLINE, ARRCOUNT, SYNCROWS:[{ROW:n,
  SVS:[{FN,FT,T,Value} × exactly ARRVARIABLES]},…]}`. arr_curr()/scr_line()/
  arr_count() come from ARRLINE/SCRLINE/ARRCOUNT. One trigger per
  WAITFOREVENT; numeric IDs fire the 4GL trigger blocks.

Fixes this required:
- uilib.c: INPUT ARRAY WAITFOREVENT/Rows emission produced invalid JSON
  (trailing commas inside the object) — server strict parse rejected the
  whole envelope. Now emits strictly valid JSON like the INPUT loop.
- uilib.c + json.c: absent SCRLINE/ARRLINE/ARRCOUNT parse as -1 (jsonlib
  init) but were tested with plain truthiness → arr_count()/arr_curr()
  corrupted to -1. All guards now `> 0`.
- server-angular.js formatTriggeredPacket: whitelisted only ID/INFIELD/
  LASTKEY/SVS — silently stripped SCRLINE/ARRLINE/ARRCOUNT/SYNCROWS.
- message.handler.ts was still the raw ExtJS port (attributes.data +
  window.setMessage) — window MESSAGEs were silently dropped. Rewritten
  against the real payload (`Data` on the command) via setWindowMessage.
- waitforevent.handler.ts now passes the WFE command into ContextActivate
  (INPUT ARRAY reads Rows + fresh envelope ID from it).
- inputarray.handler.ts: full implementation replacing the auto-ACCEPT stub:
  row data sync both directions (shadow-copy dirty tracking), cell
  editability rows 1..count+1, focus-driven row/field navigation firing
  BEFORE/AFTER ROW/FIELD event queues (drained one per WAITFOREVENT, TUI
  ordering), Insert/Delete row toolbar (ALLOWINSERT/ALLOWDELETE, AFTER_INSERT/
  AFTER_DELETE events), ACCEPT drains AFTER FIELD/AFTER ROW first,
  WITHOUT_DEFAULTS clears the array at start.

## Add-order / CONTROL-B — DONE (2026-08-11)

fgldemo Orders → Add-order verified end to end in the browser, closing the
last INPUT ARRAY gap. Two new e2e scenarios, both green:

- `browser-e2e.js addorder` — CONSTRUCT customer 106 → BROWSE Select → INPUT
  order header → INPUT ARRAY `s_items.*`. Covers `AFTER FIELD stock_num,
  manu_code` → `get_item()` (SELECT + DISPLAY TO the cells) and `AFTER FIELD
  quantity` → `item_total()`. Does NOT trust the screen: after ACCEPT it
  queries `stores7` via dbaccess and asserts the committed `items` row has
  `total_price = 500.00` (an earlier bug showed 500.00 on screen while
  committing NULL).
- `browser-e2e.js ctrlb` — `ON KEY (CONTROL-B)` inside the live INPUT ARRAY
  fires `get_stock()`, which opens `stock_w` over the still-active array with
  a nested DISPLAY ARRAY (30 stock rows). Asserts the rows populate AND land
  in distinct columns — `stock_sel` has no header labels, so the column
  x-positions come from the field widths, not the label-row heuristic.

Notes from the verification run:
- **The UI owns the row state; the driver syncs `p_items` from SYNCROWS.**
  Two independent ways to lose a program-computed value, both of which
  committed a NULL `total_price` while the screen looked right:
  1. Echoing back only the cells the user typed. `get_item()` DISPLAYs
     description/unit_price into the cells; if the next SYNCROWS sends them
     empty, `AFTER FIELD quantity` skips `item_total()` because it gates on
     `p_items[].unit_price IS NOT NULL` (d4_orders.4gl:95).
  2. Sending ACCEPT with **no** SYNCROWS. The driver treats the absent row as
     empty rather than unchanged, so it nulls `total_price` even though
     `item_total()` had already computed it. Verified: order 1036 (ACCEPT
     with SYNCROWS) → $500.00; order 1035 (without) → NULL, same flow.
  The Angular handler gets both right (shadow-copy dirty tracking, sends
  current cell values with T=1 only when changed, always syncs on ACCEPT).
  `addorder-probe.js` did neither and was fixed for both.
- `ONKEY` arrives as `{event:"ONKEY",KEY:"2",ID:4}` — KEY is the control-char
  code (CONTROL-B = 2), not a letter.
- `AFTER FIELD stock_num` and `manu_code` share one event ID (5): a single
  4GL `AFTER FIELD a, b` block is advertised once per field, same ID.
- The window element's CSS class is `.window-container`, not `.window`.

## Known follow-ups (not blockers)
- `startProgram` socket event lacks auth linkage (pre-existing) — close the hole.
- DISPLAY output goes to `app.stdoutBuffer` which no component renders yet.
- fgldemo Stock and Reports menus still untested in the browser.
- INPUT ARRAY scr_line(): approximated as min(arrline, pageSize) — exact
  only while the array isn't scrolled (no scroll-offset tracking yet).
- Each `addorder` e2e run commits a real order to `stores7` (PO `E2E<n>`);
  they accumulate. Harmless on the dev DB, but worth a cleanup query.
- (Resolved 2026-10-02) A TRIGGERED reply with no SYNCROWS does NOT clear p_items:
  `iarr-probe.js nosync` shows rows stay as the program set them. The earlier NULL
  total_price was the client omitting the echoed row, not driver data loss.

## Execution notes
- ExtJS + server.js + libUI_XMLJSON stay untouched (working fallback).
- Sub-agents: recon = sonnet Explore (done); C fixes / server fixes / Angular fixes =
  sonnet coders on disjoint files (parallel OK); verification gates run by the lead.
