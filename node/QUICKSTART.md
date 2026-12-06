# Web UI quick start (Angular + JSON driver)

Run an ordinary Aubit 4GL program in a browser. The program is compiled as usual and run with `A4GL_UI=JSON`; the Node
server relays its screen to an Angular application over a WebSocket and the browser's keystrokes back.

```
browser (Angular)  <--socket.io-->  node/server-angular.js  <--TCP callback (1234)-->  your 4GL program (A4GL_UI=JSON)
```

Everything below is run from `aubit4glsrc/node` unless it says otherwise. (For the older ExtJS interface see `README.md`.)

## 1. Prerequisites

* A **built** Aubit tree (`make` at the top level) with `AUBITDIR` pointing at it, `$AUBITDIR/bin` on `PATH` and
  `$AUBITDIR/lib` on `LD_LIBRARY_PATH`.
* Node.js 18 or later and npm.
* For a database program: your database client environment (for Informix, `INFORMIXDIR` and `INFORMIXSERVER`, which the server passes on
  to the programs it starts).

```sh
export AUBITDIR=/path/to/aubit4glsrc
export PATH=$AUBITDIR/bin:$PATH LD_LIBRARY_PATH=$AUBITDIR/lib:$LD_LIBRARY_PATH
```

## 2. Install and build (once)

```sh
cd $AUBITDIR/node
npm install                                  # express, socket.io, xml-js
(cd Aubit4GLWebAngular && npm install && npx ng build)   # the browser application -> Aubit4GLWebAngular/dist/
tools/rebuild-progs.sh                       # compiles the demo programs and forms in baseProgs/ against YOUR library
```

`rebuild-progs.sh` is also what you run after every rebuild of Aubit itself: a compiled `.4ae` refuses to run against a different
library version ("Module/Library versions do not match").

## 3. Try it (development mode)

```sh
NODE_ENV=development node server-angular.js          # or: npm run dev     (port 8080, program callbacks on 1234)
```

Open `http://localhost:8080/`. In development mode the user **`aubit4gl`** signs in with any password (this bypass is refused when
`NODE_ENV=production`, unless `ALLOW_DEV_LOGIN=1`). Pick a program from the list, for example `hello2` or `fgldemo/fgldemo`.

Programs are started through the small `setuid_runner` program (section 6). It has to exist: `make -C node setuid_runner`
(or just `gcc -o setuid_runner setuid_runner.c` in `node/`). The make target also uses `sudo` to make it setuid root, which is only needed
when the server runs as a different user from the one signing in.

## 4. Your own program

1. Compile the program with the normal tools, as a `.4ae` into `node/baseProgs/`:

   ```sh
   cd node/baseProgs
   aubit fcompile -json myform.per        # forms: the web UI reads myform.json (found through DBPATH, i.e. the program's directory)
   aubit 4glpc myprog.4gl -o myprog.4ae   # the program
   ```

2. List it in `node/baseProgs/applications.json`:

   ```json
   {"name": "myprog"}
   ```

   * `{"name": "dir/prog"}` for a program in a sub-directory of `baseProgs` (that directory is added to `DBPATH`, so its forms are found).
   * `{"name": "x", "ssh": {"host": "...", "path": "..."}}` runs the program on another machine over ssh.

3. Reload the page; `myprog` is in the list. Programs run from `baseProgs/` (`runProgram.sh` runs `baseProgs/<name>.4ae`).

Use the 4GL exactly as for a terminal. The web driver implements `OPEN WINDOW`/`OPEN FORM`, `INPUT`, `INPUT ARRAY`, `DISPLAY ARRAY`,
`CONSTRUCT`, `MENU`, `PROMPT`, `MESSAGE`/`ERROR`, `DISPLAY ... AT`, `OPTIONS` (lines), `ON KEY` and `ON ACTION` (as toolbar buttons),
field attributes (`UPSHIFT`, `PICTURE`, `FORMAT`, `DEFAULT`, `REQUIRED`, `INCLUDE`, `AUTONEXT`, `COLOR ... WHERE`, comments) and
`FGL_GETKEY`. What is known not to be done is listed in `WEBUI_TASKS.md`.

## 5. From VS Code

The Aubit 4GL extension has **Run in Web UI**: it builds the program you are editing, starts a *developer* server (`server-dev.js`: loopback
only, secret instead of a password, no setuid) and opens it signed in. See `../docs/web_ui_dev_server.txt`. It needs steps 1 and 2 above.

## 6. Running it for real users

```sh
make -C node setuid_runner      # once: gcc + sudo chown root / chmod u+s
sudo apt install pamtester      # authentication uses /usr/bin/pamtester (PAM service "login")
NODE_ENV=production PORT=8080 node server-angular.js      # or: make -C node start-angular (and stop-angular / restart-angular)
```

* Users sign in with their Unix account; the program then runs **as that user** (`setuid_runner <user> <program>` → `baseProgs/runProgram.sh`).
* `NODE_ENV=production` removes the `aubit4gl` bypass, sets the security headers and the login throttle (10 failures per 5 minutes per address,
  `LOGIN_MAX_FAILS`).
* Put it behind HTTPS (see `HTTPS_README.md`, or a reverse proxy). The program callback port (`CALLBACK_PORT`, default 1234) is
  **listening on all interfaces** today; firewall it so only the local machine reaches it.
* A dropped connection keeps the program alive for 60 seconds (`RESUME_GRACE_MS`) so the browser can reattach.

| variable | meaning | default |
|---|---|---|
| `PORT` | web server port | 8080 |
| `CALLBACK_PORT` | TCP port the 4GL programs call back on | 1234 |
| `NODE_ENV` | `production` turns the dev login off | development |
| `AUBITDIR` | Aubit tree | `../..` of `node/` |
| `INFORMIXDIR`, `INFORMIXSERVER` | passed to the programs | the development server's values |
| `ALLOW_DEV_LOGIN` | `1` forces / `0` forbids the `aubit4gl` bypass | by `NODE_ENV` |

## 7. Tests and troubleshooting

```sh
npm test            # protocol tests + browser scenarios (headless Firefox) on a private port, no database needed
npm run test:db     # plus the fgldemo/stores7 scenarios (needs the Informix demo database)
```

* *"Module/Library versions do not match"* — run `tools/rebuild-progs.sh`.
* Blank page — the Angular app is not built (`npx ng build` in `Aubit4GLWebAngular`).
* Program list empty or "setuid_runner not found" — `applications.json` missing, or `make -C node setuid_runner` not run.
* The program starts and stops at once — run it by hand with `A4GL_UI=JSON` and look at `/tmp/baseProgs.log`, `/tmp/runProgram.log`
  and `/tmp/setuid_runner.log`; a missing form shows up as an error in the browser.
* More: `README_DETAILED.md` (protocol, architecture), `ARCHITECTURE.md`, `JSON_PIPELINE_PLAN.md`, `WEBUI_TASKS.md` (status).
