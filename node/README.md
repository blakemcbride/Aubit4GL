# Aubit4GL Web Interface

> **Starting fresh? Use the Angular interface: see [QUICKSTART.md](QUICKSTART.md).** The rest of this file describes the older ExtJS interface.

A web-based user interface for running Aubit 4GL applications in modern browsers, replacing traditional Text User Interface (TUI) terminals with a rich web experience.

> **📖 For comprehensive documentation**, see the detailed [Web Interface Guide](README_DETAILED.md) which covers architecture, protocol details, security, debugging, and development workflows.

## Quick Start

### Prerequisites
```bash
# Ubuntu/Debian
apt install nodejs npm

# Your distro may be different...
```

### Install Dependencies
```bash
cd aubit4glsrc/node
npm install express net userid xml-js compression xml-escape \
           passwd-linux uuid ssh2 authenticate-pam socket.io
```

### Configuration

#### 1. Choose UI Build
Edit `server.js` to select which UI to serve:

**Option A: Pre-built ExtJS (Recommended for quick start)**
```javascript
app.use(express.static(__dirname + '/html'));
//app.use(express.static(__dirname + '/Aubit4GLWeb'));
//app.use(express.static(__dirname + '/Aubit4GLWeb/build/testing/Aubit4GLWeb'));
```

**Option B: ExtJS Development Build**
```javascript
//app.use(express.static(__dirname + '/html'));
app.use(express.static(__dirname + '/Aubit4GLWeb'));
//app.use(express.static(__dirname + '/Aubit4GLWeb/build/testing/Aubit4GLWeb'));
```

#### 2. Setup Programs
Put your compiled 4GL programs (`.4ae` or `.4ge` files) in `node/baseProgs/`:
```bash
# Copy your compiled programs
cp ../tools/test/hello.4ae baseProgs/
cp ../tools/test/customer.4ae baseProgs/
```

**Important**: Limit what users can run to pre-authorized executables for security.

#### 3. Configure Environment
Edit `baseProgs/runProgram.sh` to set your environment:
```bash
export AUBITDIR=/home/aubit4gl/aubit4glsrc
export INFORMIXDIR=/home/informix              # Your Informix location
export INFORMIXSERVER=ol_informix1210           # Your server name
export PATH=$PATH:$AUBITDIR/bin
export LD_LIBRARY_PATH=$LD_LIBRARY_PATH:$AUBITDIR/lib:$INFORMIXDIR/lib
export A4GL_UI=XMLJSON                          # Required for web interface
```

#### 4. Register Applications
Edit `baseProgs/applications.json` to list available programs:
```json
[
    {"name": "hello2"},
    {"name": "customer"},
    {"name": "user"},
    {"name": "customer", "ssh": {
        "host": "192.168.2.104",
        "path": "/home/aubit4gl/aubit4glsrc/node/baseProgs/customer.4ae"
    }}
]
```

**Tip**: Use the Makefile in `baseProgs/` to compile all `.4gl` files and auto-generate `applications.json`:
```bash
cd baseProgs
make  # Compiles *.4gl → *.4ae and updates applications.json
```

#### 5. Compile setuid_runner
The `setuid_runner` allows Node.js to run programs as authenticated users:
```bash
make  # Compiles setuid_runner.c

# Optional: Enable setuid for proper user isolation
sudo chown root:root setuid_runner
sudo chmod u+s setuid_runner
```

**Note**: Without setuid, programs run as the Node.js user. With setuid, `USER` returns the actual authenticated username.

**Alternative**: Configure SSH remote execution in `applications.json` instead of setuid (see example above).

### Running the Server
```bash
node server.js
```

Expected output:
```
Script .../baseProgs/runProgram.sh exists and is executable
Setuid binary .../setuid_runner exists and is executable
File .../baseProgs/applications.json exists and is readable
HTTPS server configured with SSL certificates (or SSL disabled message)
Callback server listening on port 1234
Express HTTP server listening on port 8080
Express HTTPS server listening on port 8443
```

### Access the Interface
Open your web browser (Chrome recommended) to:
- **HTTP**: http://localhost:8080/index.html
- **HTTPS**: https://localhost:8443/index.html (if SSL configured)
- **Direct program**: http://localhost:8080/index.html?prog=hello2

### Login
You'll see a login window with:
- **Username**: Your Linux system username
- **Password**: Your Linux system password (PAM authentication)
- **Program**: Dropdown populated from `applications.json`

Click **Login** and your 4GL program should start!

> ⚠️ **Security Note**: Passwords are sent in plain text over HTTP. Use HTTPS in production (see [HTTPS_README.md](HTTPS_README.md) for SSL setup).

## Architecture Overview

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│  Web Browser    │◄───────►│  Node.js Server  │◄───────►│  4GL Programs   │
│  (ExtJS UI)     │ Socket  │  (Express.js +   │  stdio  │  (Linux Server) │
│                 │  .IO    │   Socket.IO)     │         │                 │
└─────────────────┘         └──────────────────┘         └─────────────────┘
  JSON/XML Packets          Packet Routing               ui_xml library
                            Port 8080/8443               A4GL_UI=XMLJSON
```

**Communication Flow**:
1. Browser connects via Socket.IO → Node.js spawns 4GL program
2. 4GL program sends UI commands (OPENFORM, MENU, etc.) → Node.js → Browser
3. User interactions → Browser sends TRIGGERED packets → Node.js → 4GL program
4. Continuous bidirectional packet exchange maintains interactive session

**Key Components**:
- **server.js**: Express + Socket.IO server, process management, authentication
- **lib/libui/ui_xml**: Server-side C library for XML/JSON packet generation
- **Aubit4GLWeb/**: ExtJS client-side UI framework
- **baseProgs/**: Compiled 4GL programs and configuration

## Troubleshooting

### Common Issues

**"Cannot find libaubit4gl.so"**
```bash
# Check LD_LIBRARY_PATH in runProgram.sh
export LD_LIBRARY_PATH=$AUBITDIR/lib:$LD_LIBRARY_PATH
```

**"TIMEOUT" after login**
```bash
# Check program exists
ls -l baseProgs/*.4ae

# Check logs
tail -f /tmp/baseProgs.log
tail -f debug_chain_triggered.log
```

**"AUTHFAILED" on login**
```bash
# Test PAM authentication manually
pamtester -v aubit4gl yourusername authenticate

# Check user exists
id yourusername
```

**Forms not displaying**
```bash
# Ensure forms are compiled
cd baseProgs
fcompile myform.per  # Generates myform.xml

# Check DBPATH in runProgram.sh includes form directory
export DBPATH=".:$DBPATH"
```

### Debug Logging
```bash
# Enable comprehensive logging
export DEBUG=ALL
export LOGPROXY=Y

# Monitor logs
tail -f debug_chain_triggered.log
tail -f /tmp/baseProgs.log
```

## ExtJS to Angular Migration

A comprehensive Angular migration is planned to modernize the client-side framework. The new Angular client will:
- ✅ Use TypeScript for better type safety
- ✅ Implement reactive state management with RxJS
- ✅ Provide smaller bundle sizes
- ✅ Offer better mobile/responsive support
- ✅ Eliminate ExtJS licensing costs (MIT license)

**Status**: Migration plan complete, implementation scheduled. See detailed migration plan in the comprehensive documentation.

## Documentation

- **[Detailed Web Interface Guide](README_DETAILED.md)** - Complete documentation (architecture, protocols, development)
- **[HTTPS Setup](HTTPS_README.md)** - SSL certificate configuration
- **[ExtJS Analysis](extjs_upgrade_analysis.md)** - ExtJS 4.2 → 7 upgrade notes
- **[Architecture Diagram](architecture_diagram.md)** - Visual system architecture
- **[Aubit 4GL Compiler Guide](../.github/copilot-instructions.md)** - Overall Aubit development

## Support

For issues or questions:
- Check log files: `debug_chain_triggered.log`, `/tmp/baseProgs.log`
- Review test programs in `../tools/test/` for examples
- Consult `lib/libui/ui_xml/xml.c` for UI command reference
- Contact: Mike Aubury (mike@aubit.com)

## License

Aubit 4GL is licensed under your choice of the GNU General Public License, version 2 or (at your option) any later version (`../COPYING`), or the Aubit License (`../LICENSE`).

---

**Last Updated**: January 11, 2026  
**Version**: 1.6.3  
**Node.js**: 18+ recommended  
**Current UI**: ExtJS 4.2  
**Future**: Angular migration planned





