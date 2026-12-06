# Aubit4GL on .NET

A runtime and compiler backend that let a 4GL program compile to C# and run on
.NET, with no C runtime and no Informix.

The proof that it works is that **one 4GL program compiles through both
toolchains and prints identically** — see [Fidelity probes](#fidelity-probes).

    prog.4gl ──[ 4glc + gcc ]───────────────► native binary
             └─[ CSNEW generator + .NET ]──► managed binary


## Quick start

Everything needs `AUBITDIR` set and the .NET SDK on `PATH`:

    export AUBITDIR=/path/to/trunk
    export DOTNET_ROOT="$HOME/.dotnet"
    export PATH="$DOTNET_ROOT:$AUBITDIR/bin:$PATH"

Build and test the runtime:

    dotnet build src/Aubit4GL.Runtime/Aubit4GL.Runtime.csproj
    dotnet test  tests/Aubit4GL.Runtime.Tests

Compile a 4GL program to C#. It is a **two-pass** build: the first pass writes
the prototypes the second needs to resolve calls and their return types.

    aubit 4glpc -t WRITE prog.4gl
    fglproto prog
    cp prototypes.unl funcs
    A4GL_MARK_SCOPE_MODULE=Y A4GL_NOSQLCLOBBER=Y CFUNCSFILE=funcs \
        aubit 4glpc -e -t CSNEW prog.4gl        # produces prog.cs

Then build it against the runtime with an entry point that calls `mainEntry()`:

    public static class Program {
        public static void Main() => new Aubit4GL.Generated.Simple().mainEntry();
    }

`fidelity/endtoend/run.sh` does all of this and is the shortest worked example.

The generator plug-in is **not built by the top-level make** — build it by hand:

    make -C ../lib/liblex/lex_cs


## Layout

    src/Aubit4GL.Runtime/     the runtime; no database dependency at all
      Types/                  FglChar, the numeric and temporal types,
                              the builtins, USING, and the conversions
      Sql/                    status/SQLCA, connections, cursors, drivers
      Ui/                     the wire protocol and the dialogs
      Report/                 REPORT: margins, page breaks, aggregates
    src/Aubit4GL.Sqlite/      a SQL driver, kept out of the core on purpose
    tests/                    203 unit tests
    examples/                 a 4GL program beside the C# it should compile to
    fidelity/                 the probes that compare against the C runtime


## Design

**Fidelity first, idiom second.** A 4GL program compiled to C# has to *behave*
like the 4GL program. Where .NET has an exact match for a 4GL concept, take it;
where it does not, build the type rather than approximate.

| 4GL | .NET | why |
|---|---|---|
| `CHAR(n)`, `NCHAR(n)` | `FglChar` | fixed width, blank padded, blank-insensitive comparison. One type: the byte/character split is a C artifact with no meaning here |
| `DECIMAL`, `MONEY` | `decimal` | base-10 and exact to 28 digits. MONEY is DECIMAL that *formats* differently — DBMONEY is process state, not per value |
| `DATE` | `DateOnly` | an exact match, and new since the 2009 attempt |
| `DATETIME`, `INTERVAL` | `FglDateTime`, `FglInterval` | both carry a qualifier; `TimeSpan` cannot express YEAR TO MONTH |
| NULL | nullable throughout | 4GL NULL is first class, so the compiler should catch a missing check |

**No ambient statics.** The 2009 runtime reached everything through `SQL.` and
`UI.`, which allowed one connection and one screen per process and made a
program impossible to construct in a test. Everything hangs off a session
instead, so a module can be exercised with no database and no screen attached.

**No database in the core.** `Aubit4GL.Runtime` has *zero* package references,
and a test enforces that. Drivers live in their own assemblies and are selected
by `A4GL_SQLTYPE`, mirroring `lib/libsql/<database>/`.

**The UI emits protocol, it does not draw.** The runtime speaks the same wire
format as `lib/libui/ui_json`, so the existing Angular, desktop, Java and QT
clients work against a .NET program unchanged. All 66 verbs are covered, with a
test that fails if the C gains one this side lacks.


## How 4GL's typelessness is handled

4GL is happy with `LET lv_char = lv_int`. C# is not. The generator resolves
this at compile time rather than the runtime doing it dynamically:

* its **first pass** records every declaration and function return type;
* the **second pass** emits an explicit conversion wherever the declared types
  differ — and *only* then. `LET b = a` between two INTEGERs emits `L_b = L_a`
  with no cast at all.

```
LET lv_char = lv_int      ->  L_c = Fgl.Pad(AsChar(L_i), 12);
LET lv_int  = lv_char     ->  L_i = AsInt(L_c);
LET lv_dec  = lv_int      ->  L_d = Fgl.Scale(AsDecimal(L_i), 10, 2);
```

**These are not `System.Convert`.** That is the obvious thing to reach for and
is wrong in the three places that matter — there is a test spelling this out:

| | `System.Convert` | 4GL |
|---|---|---|
| `7.9` to INTEGER | `8` (rounds) | `7` (truncates toward zero) |
| NULL to INTEGER | `0` | NULL |
| `"abc"` to INTEGER | throws | NULL |

**Declared widths do not survive the type map either.** A `CHAR(10)` becomes a
bare `string` and a `DECIMAL(10,2)` a bare `decimal`, so the generator supplies
the width where the declaration is still known: at the assignment
(`Fgl.Pad(x, 10)`, `Fgl.Scale(x, 10, 2)`) and at the DISPLAY site
(`Fgl.Disp(x, 11)`). The last matters most for NULL — a boxed null carries no
type at all, yet 4GL still prints a NULL INTEGER as eleven blanks.


## Fidelity probes

Unit tests assert what the author already believed. The probes run the same
thing through **both runtimes** and diff the results, so they disagree with
mistakes rather than confirming them. Each is a `run.sh`:

| probe | compares |
|---|---|
| `fidelity/` | semantics — rounding, dates, intervals, builtins (27 values) |
| `fidelity/ui/` | the UI message stream, as canonical JSON (9 messages) |
| `fidelity/using/` | the USING format engine (30 masks) |
| `fidelity/report/` | a report's output, line for line (66 lines) |
| `fidelity/endtoend/` | 6 whole 4GL programs through **both** toolchains — the only probe that exercises the generator |

Run one with `AUBITDIR=$PWD fidelity/using/run.sh`.

They have earned their keep repeatedly. Every one of these was a mistake a
probe caught, not a design that was got right first time:

* in `DISPLAYAT`, **X is the column and Y is the row** — 4GL's `AT row, column`
  is transposed on the wire, and it only shows when the two differ;
* `INTERVAL YEAR TO MONTH` renders `2-03`, not `2 03`;
* the objects nested in a MENU carry **no** `type` field and are numbered
  from 1, and `EXIT MENU` adds an action entry;
* `INPUT`'s `Fields` array is not null-terminated while its `Events` array is;
* dialog contexts are numbered from 0;
* `DISPLAYTO` carries its fields and values as two parallel arrays, neither
  null-terminated, with a numeric `ATTRIBUTE` of -1 when the statement named
  none — the first version of it was modelled on `uilib.c`, which is a
  different backend and disagrees with the one `A4GL_UI=JSON` actually uses;
* the page trailer sits against the **bottom margin**, not directly under the
  last body line, and its height has to be measured before the first page is
  laid out or the body takes one row too many;
* a 4GL comparison is an INTEGER, so `LET lv_flag = lv_a = lv_b` stores `0`,
  not `False` — returning a plain `bool` compiled everywhere and was wrong.
* 4GL division **never truncates**: `7/2` is `3.5` whatever the operands are
  declared as, and only the assignment afterwards rounds — C#'s `/` truncates
  at the division, so a DECIMAL target quietly held `3.00`;
* a MONEY keeps its currency symbol on DISPLAY and that symbol is *extra* to
  the declared width, so `MONEY(10,2)` occupies 13 columns to
  `DECIMAL(10,2)`'s 12.


## Things the C runtime does that look wrong and are not

**`USING` format characters are not the ones you expect.** `0` is a *literal*,
not a digit placeholder; the zero-fill character is `&`. A mask like
`###,##0.00` is ordinary in Oracle and means something else here, so the C is
right to render `1234.5` through it as `12,340.00`. Related: a zero integer
part is blank under `#`, fill is per position, and sign and currency characters
occupy digit positions.

**A column that shares a variable's name resolves to the variable.** That is
[Informix's documented rule](https://help.hcl-software.com/hclinformix/1410/sqs/ids_sqs_1684.html);
qualify it as `table.column` to get the column, or use `$var` to force the
variable.


## What compiles today

The Informix demo suite in `tools/demo` is the working benchmark:

| | |
|---|---|
| `d4`, the eight-module application | compiles clean |
| standalone demo programs | 30 of 33 compile clean |

`mkstore4` is one of the three that do not, and it fails the C toolchain too,
so it is a broken demo rather than a gap here. The other two are `report4` and
`report6` — see below.

A multi-module program needs its prototypes collected across all of its
modules at once, because a call into another module cannot be typed otherwise:

    for f in *.4gl; do aubit 4glpc -t WRITE "$f"; done
    fglproto d4_main d4_cust d4_orders ...     # module names, no extension
    cp prototypes.unl funcs

`fglproto` takes the *module name*, not a file name — it appends `.dat` itself
and reads the module definition the WRITE pass wrote. Naming modules rather
than files also means a `.glb` never comes up: it is not a module, has no
module definition to load, and passing one aborts the run.

This is not new machinery. `docs/web_services.txt` has documented `fglproto`
since long before there was a C# back end — it is how exported function stubs
are generated for the SOAP support — and the sequence there is the same one:
`4glpc -t WRITE` per module, then `fglproto` over them all. The C# back end
just consumes the same `prototypes.unl`.

**Is the prototype pass still needed?** For a single-module program, no — the
generator reads the function bodies in front of it and infers the return types
itself; the prototypes only let it drop a defensive `As*` conversion it would
otherwise emit, and both forms compile and behave identically. For anything
multi-module it is still required, and the sharp case is a function returning
several values:

    CALL split_it(7) RETURNING a, b, c

Without prototypes the generator cannot see `split_it`, does not know its
arity or the types, and stops with `Unknown function : split_it`. It is not
guessable, so the pass stays. The requirement is enforced unconditionally
(`CFUNCSFILE not set - cant generate C# without the prototypes`), which is
blunter than it needs to be for a single module, but never wrong.

Nothing special is needed to make the modules combine: 4GL has one flat
function namespace per program, and every module is generated as
`public partial class Simple`, so they merge into one class and cross-module
calls and globals resolve on their own. Two *different* programs in one
project would collide — give each its own project, or set `THISCLASS`.


## Known gaps

* **ORDER BY reports.** `report4` and `report6`, 21 errors each. The path
  builds a temp table, then re-reads it through a second cursor; its generated
  code refers to a `startReportOrdered` that is never emitted, to cursors that
  are never declared, and reaches the session from a static context. One
  coherent piece of work rather than a scatter of small gaps.
* **`CHAR(n)` is a byte count in the C runtime and a character count here.**
  Deliberate, and recorded at the head of `fidelity/fid.4gl`. Making the C side
  match means allocating `4n+1` bytes for every CHAR, as NCHAR already does.
* **DISPLAY of an unassigned expression.** `DISPLAY d / 4` prints at
  DECIMAL's maximum scale in the C runtime — an expression that was never
  assigned has no declared scale — and this prints it at the operand's scale.
  Assigning first, which is what real code does, agrees exactly. Covered
  deliberately-not-covered by `fidelity/endtoend/arith.4gl`.
* **LOAD and UNLOAD** are assertion stubs in the generator.
* **The generator is not in the top-level build**, so nothing depends on it yet.
  Build it by hand with `make -C ../lib/liblex/lex_cs`.
