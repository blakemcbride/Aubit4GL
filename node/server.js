var express = require('express');
var net = require('net');
var xmljs = require('xml-js');

var xml2json = require('xml2json');
const { v4: uuidv4 } = require('uuid');
var compression = require('compression');
var xmlescape = require('xml-escape');
var authenticate = require('authenticate-pam');
var fs = require('fs');
var path = require('path');
var https = require('https');
const { Client } = require('ssh2');

function isString(value) {
    return typeof value === 'string';
}

// Startup check for baseProgs/runProgram.sh
try {
    const scriptPath = path.join(__dirname, 'baseProgs', 'runProgram.sh');
    fs.accessSync(scriptPath, fs.constants.F_OK | fs.constants.X_OK);
    console.log(`Script ${scriptPath} exists and is executable`);
} catch (err) {
    console.error(`Error: baseProgs/runProgram.sh is missing or not executable: ${err.message}`);
    process.exit(1);
}

// Startup check for setuid_runner
try {
    const runnerPath = path.join(__dirname, 'setuid_runner');
    fs.accessSync(runnerPath, fs.constants.F_OK | fs.constants.X_OK);
    console.log(`Setuid binary ${runnerPath} exists and is executable`);
} catch (err) {
    console.error(`Error: setuid_runner is missing or not executable: ${err.message}`);
    process.exit(1);
}

// Startup check for baseProgs/applications.json
try {
    const jsonPath = path.join(__dirname, 'baseProgs', 'applications.json');
    fs.accessSync(jsonPath, fs.constants.F_OK | fs.constants.R_OK);
    console.log(`File ${jsonPath} exists and is readable`);
} catch (err) {
    console.error(`Error: baseProgs/applications.json is missing or not readable: ${err.message}`);
    process.exit(1);
}

var app = express(),
    httpServer = require('http').createServer(app);

// HTTPS server setup - only create if SSL certificates exist
var httpsServer = null;
var httpsIO = null;

try {
    const sslKeyPath = path.join(__dirname, 'ssl', 'private.key');
    const sslCertPath = path.join(__dirname, 'ssl', 'certificate.crt');
    
    // Check if SSL files exist
    if (fs.existsSync(sslKeyPath) && fs.existsSync(sslCertPath)) {
        const httpsOptions = {
            key: fs.readFileSync(sslKeyPath),
            cert: fs.readFileSync(sslCertPath)
        };
        
        httpsServer = https.createServer(httpsOptions, app);
        httpsIO = require('socket.io')(httpsServer, {
            transports: ['websocket', 'polling'], 
            serveClient:true
         });
        console.log('HTTPS server configured with SSL certificates');
    } else {
        console.log('SSL certificates not found at ssl/private.key and ssl/certificate.crt - HTTPS disabled');
        console.log('To enable HTTPS, place your SSL certificate and private key in the ssl/ directory');
    }
} catch (err) {
    console.log('Error setting up HTTPS server:', err.message);
    console.log('HTTPS will be disabled');
}

var io = require('socket.io')(httpServer, { transports: ['websocket', 'polling'],
    serveClient: true  
 });

var childProcesses = {};
var executionPort = 1234;

// Debug logging system for tracking program startup/exit and TRIGGERED events
var debugLogFile = path.join(__dirname, 'debug_chain_triggered.log');

function debugLog(message, data = null) {
    const timestamp = new Date().toISOString();
    let logEntry = `[${timestamp}] ${message}`;
    
    if (data) {
        logEntry += '\n  Data: ' + JSON.stringify(data, null, 2);
    }
    
    logEntry += '\n' + '='.repeat(80) + '\n';
    
    console.log(logEntry);
    
    // Also write to file for persistent logging
    try {
        fs.appendFileSync(debugLogFile, logEntry);
    } catch (err) {
        console.error('Failed to write to debug log file:', err.message);
    }
}

// Route for /services/applications
app.get('/services/applications', (req, res) => {
    const jsonPath = path.join(__dirname, 'baseProgs', 'applications.json');
    fs.readFile(jsonPath, 'utf-8', (err, data) => {
        if (err) {
            if (err.code === 'ENOENT') {
                return res.status(404).json({ error: 'File applications.json not found' });
            }
            console.error(`Error reading applications.json: ${err.message}`);
            return res.status(500).json({ error: 'Internal server error' });
        }
        try {
            const jsonData = JSON.parse(data);
            res.json(jsonData);
        } catch (parseErr) {
            console.error(`Error parsing applications.json: ${parseErr.message}`);
            res.status(500).json({ error: 'Invalid JSON in applications.json' });
        }
    });
});

function xmlEscapeQuotes(v) {
    console.log("Escaping : " + v);
if (!isString(v)) {
	v=""+v;
}
    return xmlescape(v);
}

function getDataFromSV(sv) {
    var r = "<SV FN=\"" + xmlEscapeQuotes(sv.FN) + "\" ";
    if (sv.FT) { r += " FT=\"" + xmlEscapeQuotes(sv.FT) + "\""; }
    if (sv.T) { r += " T=\"" + xmlEscapeQuotes(sv.T) + "\""; }
    r += ">";
    if (sv.Value) { r += xmlEscapeQuotes(sv.Value); }
    r += "</SV>";
    return r;
}

function getDataFromSVS(svs) {
    var i;
    var r = "<SVS>";
    for (i = 0; i < svs.length; i++) {
        r += getDataFromSV(svs[i]);
    }
    r += "</SVS>";
    return r;
}

function convertTriggerJsonToXML(json) {
    console.log("Need to fixup triggered json to xml");
    console.log(json);
    
    debugLog("TRIGGERED: Converting JSON to XML", {
        originalJson: json
    });
    
    var jObj = JSON.parse(json);
    var r = "<TRIGGERED ";
    r += " ID=\"" + xmlEscapeQuotes(jObj.ID) + "\"";
    if (jObj.INFIELD) {
        r += " INFIELD=\"" + xmlEscapeQuotes(jObj.INFIELD) + "\"";
    }
    if (jObj.BUFFERTOUCHED) {
        r += " BUFFERTOUCHED=\"" + xmlEscapeQuotes(jObj.BUFFERTOUCHED) + "\"";
    }
    if (jObj.ENVELOPEID) {
        r += " ENVELOPEID=\"" + xmlEscapeQuotes(jObj.ENVELOPEID) + "\"";
    }
    if (jObj.LASTCURSOR) {
        r += " LASTCURSOR=\"" + xmlEscapeQuotes(jObj.LASTCURSOR) + "\"";
    }
    if (jObj.LASTKEY) {
        r += " LASTKEY=\"" + xmlEscapeQuotes(jObj.LASTKEY) + "\"";
    }
    r += ">";
    if (jObj.SVS) {
        r += getDataFromSVS(jObj.SVS);
    }
    r += "</TRIGGERED>\n";

    console.log("transforms to : " + r);
    
    debugLog("TRIGGERED: Converted to XML", {
        convertedXml: r.trim(),
        triggeredId: jObj.ID,
        svsCount: jObj.SVS ? jObj.SVS.length : 0
    });
    
    return r;
}

function convertXMLEnvelopeToObject(str) {
    console.log("Parsing XML:", str);
    try {
        // Parse XML with xml-js
        const parsed = xmljs.xml2js(str, { compact: false, alwaysArray: true });
        if (!parsed.elements || !parsed.elements[0] || parsed.elements[0].name !== 'ENVELOPE') {
            throw new Error('Invalid ENVELOPE structure');
        }

        // Initialize envelope
        const envelope = {
            id: parsed.elements[0].attributes?.ID || '',
            pid: parsed.elements[0].attributes?.PID || '',
            commands: []
        };

        // Find COMMANDS element
        const commandsElement = parsed.elements[0].elements.find(e => e.name === 'COMMANDS');
        if (!commandsElement || !commandsElement.elements) {
            console.log("No COMMANDS found");
            return envelope;
        }

        // Helper function to convert attributes to lowercase, TYPE to _type
        function convertAttributes(attrs) {
            const result = {};
            for (const key in attrs) {
                const newKey = key === 'TYPE' ? '_type' : key.toLowerCase();
                result[newKey] = attrs[key];
            }
            return result;
        }

        // Helper function to process elements recursively
        function processElement(element) {
            const result = {
                type: element.name.toUpperCase(),
                ...convertAttributes(element.attributes || {})
            };

            // Handle text content
            if (element.elements) {
                const textElements = element.elements.filter(e => e.type === 'text');
                if (textElements.length > 0) {
                    result.data = textElements.map(e => e.text).join('').trim();
                }
            }

            // Process child elements
            if (element.elements) {
                const children = element.elements.filter(e => e.type === 'element');
                if (children.length > 0) {
                    if (element.name === 'PROGRAMSTARTUP') {
                        // Handle <ENV> as env array
                        result.env = children.map(child => ({
                            name: child.attributes?.NAME || '',
                            value: child.attributes?.VALUE || ''
                        }));
} else if (element.name === 'EVENTS') {
    // Handle <EVENTS> as events array, preserving child attributes
    result.events = children.map(child => ({
        type: child.name.toUpperCase(),
        ...convertAttributes(child.attributes || {})
    }));
                    } else {
                        // Generic handling: create arrays named after lowercase tag names
                        children.forEach(child => {
                            const childName = child.name.toLowerCase();
                            if (!result[childName]) {
                                result[childName] = [];
                            }
                            result[childName].push(processElement(child));
                        });
                    }
                }
            }

            return result;
        }

        // Process each command
        commandsElement.elements.forEach(cmd => {
            if (cmd.type === 'element') {
                envelope.commands.push(processElement(cmd));
            }
        });

        console.log("Parsed envelope:", JSON.stringify(envelope, null, 2));
        return envelope;
    } catch (err) {
        console.error("Error parsing XML:", err.message);
        console.log("XML content:", str);
        return null;
    }
}

var callbackServer = net.createServer((c) => {
    var connGuid = null;
    var execGuid = null;
    var pendingData = [];
    var allLines = "";

    console.log("CallBack Server Connected");

    var processLine = function(d) {
        allLines += d;
        console.log("d=" + d);
        if (d == "}\n" || d == "</ENVELOPE>\n") {
            try {
                if (connGuid) {
                    console.log("allLines=" + allLines);
                    var x = convertXMLEnvelopeToObject(allLines);
                    x.connGuid = connGuid;
                    x.execGuid = execGuid;
                    
                    debugLog("ENVELOPE: Processing complete envelope", {
                        connectionGuid: connGuid,
                        executionGuid: execGuid,
                        envelopeId: x.id,
                        commandCount: x.commands ? x.commands.length : 0,
                        commandTypes: x.commands ? x.commands.map(c => c.type) : [],
                        rawXml: allLines.substring(0, 500) + (allLines.length > 500 ? '...' : '')
                    });
                    
                    var child = childProcesses[connGuid];
                    if (child) {
                        if (child.associatedWebSocket) {
                            console.log("Sending envelope to " + connGuid);
                            console.dir(x, { depth: null });
                            console.log("\n\n\n");
                            
                            debugLog("ENVELOPE: Sending to WebSocket", {
                                connectionGuid: connGuid,
                                executionGuid: execGuid,
                                envelopeId: x.id,
                                programName: child.programName || 'unknown',
                                username: child.username || 'unknown',
                                associatedPID: child.associatedPID,
                                currentExecutionGuid: child.currentExecutionGuid,
                                activeExecutionContexts: child.executionContexts ? Object.keys(child.executionContexts).filter(k => child.executionContexts[k].active) : [],
                                commandTypes: x.commands ? x.commands.map(c => c.type) : [],
                                hasWebSocket: true
                            });
                            
                            child.associatedWebSocket.emit('envelope', x);
                        } else {
                            console.error("Child.associatedWebSocket not set");
                            debugLog("ENVELOPE: ERROR - No WebSocket", {
                                connectionGuid: connGuid,
                                envelopeId: x.id,
                                programName: child.programName || 'unknown',
                                username: child.username || 'unknown',
                                hasChild: true,
                                hasWebSocket: false
                            });
                        }
                    } else {
                        console.error("Child not found");
                        debugLog("ENVELOPE: ERROR - No child process", {
                            connectionGuid: connGuid,
                            envelopeId: x.id,
                            availableChildProcesses: Object.keys(childProcesses)
                        });
                    }
                } else {
                    console.error("connGuid not set???");
                    debugLog("ENVELOPE: ERROR - No connection GUID", {
                        rawData: allLines.substring(0, 200) + '...'
                    });
                }
            } catch (e) {
                console.log("Unable to parse :");
                console.log(allLines);
                console.log(e);
                debugLog("ENVELOPE: PARSE ERROR", {
                    error: e.message,
                    rawData: allLines
                });
            }
            allLines = "";
        }
    };

    emitLines(c);

    c.on('data', function(x) {
        if (connGuid == null && execGuid == null) {
            console.log("data:");
            var str = "";
            for (var a = 0; a < pendingData.length; a++) {
                console.log("Pending @ " + a + " = " + pendingData[a]);
                if (pendingData[a].indexOf("</ENVELOPE") >= 0) {
                    break;
                }
                str += pendingData[a];
            }
            console.log("x=" + x);
            console.log("str=" + str);
            var o = convertXMLEnvelopeToObject(str);
            console.log("o=");
            console.dir(o, { depth: null });

            console.log(o.commands);
            console.log("O.Pid=" + o.pid);
            console.log("Commands len="+o.commands.length);
            console.log("first commands type="+o.commands[0].type);
            if (o.commands && o.pid && o.commands.length > 0 && o.commands[0].type == "PROGRAMSTARTUP") {
                console.log("Looks like we have a startup...");
                var pid = o.pid;
                var env = o.commands[0].env;
                
                debugLog("PROGRAM STARTUP: Detected new program startup", {
                    pid: pid,
                    environmentVariables: env
                });
                
                var a;
                for (a = 0; a < env.length; a++) {
                    switch (env[a].name) {
                        case "CONNECTIONGUID":
                            connGuid = env[a].value;
                            break;
                        case "EXECUTIONGUID":
                            execGuid = env[a].value;
                            break;
                        default: break;
                    }
                }

                console.log("connGuid=" + connGuid);
                console.log("execGuid=" + execGuid);
                
                debugLog("PROGRAM STARTUP: Extracted GUIDs", {
                    pid: pid,
                    connectionGuid: connGuid,
                    executionGuid: execGuid,
                    existingChildProcesses: Object.keys(childProcesses)
                });

                if (connGuid && execGuid) {
                    var child = childProcesses[connGuid];
                    if (child) {
                        // Initialize executionContexts array if it doesn't exist
                        if (!child.executionContexts) {
                            child.executionContexts = {};
                        }
                        
                        // Add this execution context
                        child.executionContexts[execGuid] = {
                            socket: c,
                            pid: o.pid,
                            active: true,
                            startTime: new Date()
                        };
                        
                        // Update the main references to point to the most recent program
                        child.associatedProgramSocket = c;
                        child.associatedPID = o.pid;
                        child.currentExecutionGuid = execGuid;
                        
                        debugLog("PROGRAM STARTUP: Child process linked with execution context", {
                            connectionGuid: connGuid,
                            executionGuid: execGuid,
                            associatedPID: o.pid,
                            programName: child.programName || 'unknown',
                            username: child.username || 'unknown',
                            hasWebSocket: !!child.associatedWebSocket,
                            childProcessCount: Object.keys(childProcesses).length,
                            executionContextCount: Object.keys(child.executionContexts).length,
                            allExecutionGuids: Object.keys(child.executionContexts)
                        });
                    } else {
                        debugLog("PROGRAM STARTUP: WARNING - No child process found for GUID", {
                            connectionGuid: connGuid,
                            executionGuid: execGuid,
                            availableChildProcesses: Object.keys(childProcesses)
                        });
                    }
                    for (a = 0; a < pendingData.length; a++) {
                        processLine(pendingData[a]);
                    }
                    pendingData = [];
                } else {
                    console.error("Was expecting to have picked up the connGuid and execGuid :(");
                    debugLog("PROGRAM STARTUP: ERROR - Missing GUIDs", {
                        pid: pid,
                        connectionGuid: connGuid,
                        executionGuid: execGuid,
                        environmentVariables: env
                    });
                }
            }
        }
    });

    c.on('line', function(x) {
        if (connGuid == null || execGuid == null) {
            pendingData.push(x);
            return;
        }
        processLine(x);
    });

    c.on('error', function(err) {
        console.error("Callback server error:", err);
    });

    c.on('close', function() {
        console.log("Program disconnected");
        debugLog("CALLBACK SERVER: Program disconnected", {
            connectionGuid: connGuid,
            executionGuid: execGuid,
            remainingChildProcesses: Object.keys(childProcesses)
        });
        
        // Handle execution context cleanup
        if (connGuid && execGuid) {
            var child = childProcesses[connGuid];
            
            debugLog("CALLBACK SERVER: Attempting execution context cleanup", {
                connectionGuid: connGuid,
                executionGuid: execGuid,
                hasChild: !!child,
                hasExecutionContexts: !!(child && child.executionContexts),
                hasThisExecutionContext: !!(child && child.executionContexts && child.executionContexts[execGuid]),
                allExecutionContexts: child && child.executionContexts ? Object.keys(child.executionContexts) : []
            });
            
            if (child && child.executionContexts && child.executionContexts[execGuid]) {
                // Mark this execution context as inactive
                child.executionContexts[execGuid].active = false;
                child.executionContexts[execGuid].endTime = new Date();
                
                debugLog("CALLBACK SERVER: Execution context marked inactive", {
                    connectionGuid: connGuid,
                    executionGuid: execGuid,
                    pid: child.executionContexts[execGuid].pid
                });
                
                // If this was the current active execution, find another active one
                if (child.currentExecutionGuid === execGuid) {
                    var activeContexts = Object.keys(child.executionContexts).filter(
                        guid => child.executionContexts[guid].active
                    );
                    
                    if (activeContexts.length > 0) {
                        // Switch back to the oldest active context (likely the original program)
                        var switchToGuid = activeContexts[0]; // Get the first (oldest) active context
                        var switchToContext = child.executionContexts[switchToGuid];
                        
                        child.currentExecutionGuid = switchToGuid;
                        child.associatedProgramSocket = switchToContext.socket;
                        child.associatedPID = switchToContext.pid;
                        
                        debugLog("CALLBACK SERVER: Switched back to previous execution context", {
                            connectionGuid: connGuid,
                            fromExecutionGuid: execGuid,
                            toExecutionGuid: switchToGuid,
                            newAssociatedPID: switchToContext.pid,
                            remainingActiveContexts: activeContexts.length
                        });
                    } else {
                        debugLog("CALLBACK SERVER: No active execution contexts remain", {
                            connectionGuid: connGuid,
                            executionGuid: execGuid
                        });
                        child.associatedProgramSocket = null;
                        child.associatedPID = null;
                        child.currentExecutionGuid = null;
                        
                        // Since no execution contexts remain, we can clean up the main child process
                        debugLog("CALLBACK SERVER: Cleaning up main child process - no active contexts", {
                            connectionGuid: connGuid
                        });
                        delete childProcesses[connGuid];
                    }
                }
            }
        }
    });
});

callbackServer.listen(executionPort, () => {
    console.log(`Callback server listening on port ${executionPort}`);
    debugLog("SERVER STARTUP: Callback server started", {
        port: executionPort,
        debugLogFile: debugLogFile
    });
});

httpServer.listen(8080, () => {
    console.log("Express HTTP server listening on port 8080");
});

// Start HTTPS server if configured
if (httpsServer) {
    httpsServer.listen(8443, () => {
        console.log("Express HTTPS server listening on port 8443");
    });
}

var spawn = require('child_process').spawn;

function emitLines(stream, re) {
    re = re && /\n/;
    var buffer = '';
    stream.on('data', stream_data);
    stream.on('end', stream_end);
    stream.on('error', (err) => console.error("Stream error:", err));

    function stream_data(data) {
        buffer += data;
        flush();
    }

    function stream_end() {
        if (buffer) stream.emit('line', buffer);
    }

    function flush() {
        var re = /\n/;
        var match;
        while (match = re.exec(buffer)) {
            var index = match.index + match[0].length;
            stream.emit('line', buffer.substring(0, index));
            buffer = buffer.substring(index);
            re.lastIndex = 0;
        }
    }
}


function runViaSSH(socket, data, sshConfig) {
    console.log("Launching via SSH:", data.program);
    const guid =  uuidv4();
    const env = Object.create(process.env);
    env.CONNECTIONGUID = guid;
    env.AFGLPORT = executionPort; // Node callbackServer port
    env.AFGLSERVER = '127.0.0.1';

    const conn = new Client();

    conn.on('ready', () => {
        console.log("SSH ready, setting up callback tunnel");

        // forward remotePort on SSH server to localPort (Node callbackServer)
        conn.forwardOut('127.0.0.1', 0, '127.0.0.1', executionPort, (err, tunnelStream) => {
            if (err) {
                socket.emit('servererror', { errorMsg: "SSH port forward failed: " + err });
                return;
            }

            console.log("Tunnel established");

            // Set up child object similar to setuid_runner
            const child = {
                sshConn: conn,
                associatedProgramSocket: tunnelStream,
                associatedWebSocket: socket,
                programName: data.program,
                username: data.username
            };
            childProcesses[guid] = child;

            // Remote command environment
            const cmd = `bash -lc 'CONNECTIONGUID="${guid}" AFGLPORT="${executionPort}" AFGLSERVER="127.0.0.1" source /home/aubit4gl/aubit4glsrc/node/baseProgs/runProgram.sh ${data.program}'`;
            console.log("SSH exec command:", cmd);

            conn.exec(cmd, (err, sshStream) => {
                if (err) {
                    socket.emit('servererror', { errorMsg: "SSH exec failed: " + err });
                    return;
                }

                // Forward stdout/stderr to the WebSocket
                sshStream.on('data', d => {
                    socket.emit('stdout', { guid, data: d.toString(), a: 2 });
                });
                sshStream.stderr.on('data', d => {
                    socket.emit('stderr', { guid, data: d.toString(), a: 1 });
                });

                sshStream.on('close', code => {
                    console.log("SSH program closed with code", code);
                    socket.emit('programComplete', { guid, code });
                    socket.disconnect();
                    conn.end();
                    delete childProcesses[guid];
                });
            });

            // Process triggers from UI and send through the callback tunnel
            socket.on('trigger', d => {
                if (!child.associatedProgramSocket) {
                    console.log("Program socket not yet connected, cannot send trigger");
                    debugLog("TRIGGERED SSH: ERROR - No program socket", {
                        connectionGuid: guid,
                        targetProgram: data.program,
                        username: data.username,
                        sshHost: sshConfig.host,
                        triggerData: d
                    });
                    return;
                }
                if (typeof d !== "string") d = JSON.stringify(d) + "\n";
                const xml = convertTriggerJsonToXML(d);
                console.log("Sending trigger to SSH:", xml.trim());
                
                debugLog("TRIGGERED SSH: Sending to remote program", {
                    connectionGuid: guid,
                    targetProgram: data.program,
                    username: data.username,
                    sshHost: sshConfig.host,
                    triggerData: d,
                    xmlSent: xml.trim()
                });
                
                child.associatedProgramSocket.write(xml);
            });

            // Feed the tunneled data into your callback parser
            let buffer = '';
            tunnelStream.on('data', data => {
                buffer += data.toString();
                let idx;
                while ((idx = buffer.indexOf('\n')) >= 0) {
                    const line = buffer.slice(0, idx + 1);
                    buffer = buffer.slice(idx + 1);
                    try {
                        processLine(line, guid);
                    } catch (e) {
                        console.error("Error processing tunneled line:", e);
                    }
                }
            });

            tunnelStream.on('close', () => console.log("Tunnel stream closed"));
        });
    })
    .connect({
        host: sshConfig.host,
        port: sshConfig.port || 22,
        username: sshConfig.username,
        privateKey: sshConfig.privateKey ? fs.readFileSync(sshConfig.privateKey) : undefined,
        password: sshConfig.password
    });

    return conn;
}

// Helper: safe group kill (uses negative PID on Unix to target process group)
function killProcessOrGroup(pid, signal) {
    try {
        if (process.platform !== 'win32') {
            // Negative pid -> send to process group
            process.kill(-Math.abs(pid), signal);
        } else {
            // Windows: just kill the single pid
            process.kill(pid, signal);
        }
        return true;
    } catch (e) {
        if (e && e.code === 'ESRCH') {
            // process already gone
            return false;
        }
        console.error("Error sending signal", signal, "to", pid, e);
        return false;
    }
}

// Socket.IO connection handler - shared between HTTP and HTTPS
function handleSocketConnection(socket) {
    var child = null;
    console.log("Got Connection/IOSockets " + socket.id);

    var authorised = false;

    socket.on('handshake_response', function(data) {
        console.log("handshake response");
        console.log("Username:", data.username);
        console.log("Password:", data.password ? '[REDACTED]' : 'empty');  // Avoid logging actual password
        console.log("Protocol:", data.protocol);
        console.log("Program:", data.program);

        if (data.protocol != "UIVERSION 1.0") {
            socket.emit('servererror', {
                errorMsg: "Incorrect protocol response - expecting UIVERSION 1.0"
            });
            console.log("UIVERSION disconnect");
            socket.disconnect();
            return;
        }

        console.log("Calling authenticate for user:", data.username);
        authenticate.authenticate(data.username, data.password, function(err) {
            console.log("Authenticate callback invoked");
            if (err) {                
                    socket.emit('servererror', {
                        errorMsg: "Failed authentication: " + err
                    });

                    console.log("auth failed disconnect");
                    socket.disconnect();
                    authorised = false;
                    return;
            } else {
                console.log("Password correct via PAM");
            }
            authorised = true;
	    var execMethod="local";

            // Validate that the program is in the approved applications list
            const applicationsPath = path.join(__dirname, 'baseProgs', 'applications.json');
            try {
                const applicationsData = fs.readFileSync(applicationsPath, 'utf-8');
                const applications = JSON.parse(applicationsData);
                const appConfig = applications.find(a => a.name === data.program);
                if (!appConfig) {
                    console.log("Unauthorized program access attempt:", data.program);
                    socket.emit('servererror', {
                        errorMsg: "Program '" + data.program + "' is not authorized to run"
                    });
                    socket.disconnect();
                    return;
                }
                
	        if(appConfig.ssh) {
			execMethod=appConfig.ssh;
			if (!execMethod.username) {
				execMethod.username=data.username;
			}
			if (!execMethod.password && !execMethod.privateKey) {
				execMethod.password= data.password;
			}
		}

                console.log("Program '" + data.program + "' is authorized - proceeding");
                
                debugLog("PROGRAM AUTHORIZATION: Approved", {
                    username: data.username,
                    program: data.program,
                    executionMethod: execMethod,
                    applicationConfig: appConfig
                });
            } catch (err) {
                console.error("Error validating program authorization:", err.message);
                debugLog("PROGRAM AUTHORIZATION: Failed", {
                    username: data.username,
                    program: data.program,
                    error: err.message
                });
                socket.emit('servererror', {
                    errorMsg: "Unable to validate program authorization"
                });
                socket.disconnect();
                return;
            }

	if (execMethod=="local") {
            console.log("Starting: setuid_runner " + data.username + " " + data.program);
            var guid = Guid();
            console.log("Guid=" + guid);
            var env = Object.create(process.env);

            env.CONNECTIONGUID = guid;
            env.AFGLPORT = executionPort;
            env.AFGLSERVER = 'localhost';





            // IMPORTANT: spawn detached in its own process group so we can kill the group later.
            // Keep stdio as pipes so we can communicate.
            child = spawn(path.join(__dirname, 'setuid_runner'), [data.username, data.program], {
                env: env,
                shell: false,
                detached: true,
                stdio: ['pipe', 'pipe', 'pipe']
            });

            if (!child) {
                socket.emit('servererror', {
                    errorMsg: "Failed to start program"
                });
                console.log("failed to start disconnect");
                socket.disconnect();
                return;
            }

            // Do NOT unref() — keep the child's stdio open while we need it.
            // child.unref();

            // NEW: Ensure cleanup on exit
            child.on('exit', (code, signal) => {
                console.log(`child process (pid=${child.pid}) exited, code=${code}, signal=${signal}`);
                try {
                    delete childProcesses[guid];
                } catch (e) {}
            });

            child.on('close', (code) => {
                console.log("child process exited with code " + code);
                
                debugLog("PROGRAM EXIT: Child process closed", {
                    connectionGuid: guid,
                    associatedPID: child.associatedPID,
                    programName: data.program,
                    username: data.username,
                    exitCode: code,
                    remainingChildProcesses: Object.keys(childProcesses).filter(k => k !== guid)
                });
                
                try {
                    socket.emit('programComplete', {
                        code,
                        pid: child.associatedPID,
                        guid: guid
                    });
                } catch (e) {}
                try {
                    delete childProcesses[guid];
                } catch (e) {}
                console.log("child close disconnect");
                try {
                    socket.disconnect();
                } catch (e) {}
            });

            child.associatedWebSocket = socket;
            child.programName = data.program;
            child.username = data.username;
            childProcesses[guid] = child;
            
            debugLog("PROGRAM STARTUP: Child process created and stored", {
                connectionGuid: guid,
                username: data.username,
                program: data.program,
                childPID: child.pid,
                totalChildProcesses: Object.keys(childProcesses).length,
                childProcessIds: Object.keys(childProcesses)
            });

            child.stdout.setEncoding('utf-8');
            child.stderr.setEncoding('utf-8');
            child.stdin.setEncoding('utf-8');

            child.stderr.on('data', function(d) {
                console.log("STDERR:" + d);
                console.log("On pid : " + child.associatedPID);
                try {
                    child.associatedWebSocket.emit('stderr', { guid: guid, data: d, pid: child.associatedPID, a: 1 });
                } catch (e) {}
            });
            child.stdout.on('data', function(d) {
                console.log("STDOUT:" + d);
                console.log("On pid : " + child.associatedPID);
                try {
                    child.associatedWebSocket.emit('stdout', { guid: guid, data: d, pid: child.associatedPID, a: 2 });
                } catch (e) {}
            });

            child.associatedWebSocket.on('trigger', function(d) {
                if (typeof d != "string") {
                    d = JSON.stringify(d) + "\n";
                }
                console.log("Trigger!!!" + d);
                
                debugLog("TRIGGERED: Received from WebSocket", {
                    connectionGuid: guid,
                    currentExecutionGuid: child.currentExecutionGuid,
                    associatedPID: child.associatedPID,
                    targetProgram: data.program,
                    username: data.username,
                    triggerData: d,
                    hasProgramSocket: !!child.associatedProgramSocket,
                    activeExecutionContexts: child.executionContexts ? Object.keys(child.executionContexts).filter(k => child.executionContexts[k].active) : [],
                    totalExecutionContexts: child.executionContexts ? Object.keys(child.executionContexts).length : 0
                });
                
                if (child.associatedProgramSocket) {
                    console.log("Written to associatedProgramSocket");
                    const xmlTrigger = convertTriggerJsonToXML(d);
                    child.associatedProgramSocket.write(xmlTrigger);
                    
                    debugLog("TRIGGERED: Sent to program socket", {
                        connectionGuid: guid,
                        currentExecutionGuid: child.currentExecutionGuid,
                        associatedPID: child.associatedPID,
                        targetProgram: data.program,
                        username: data.username,
                        xmlSent: xmlTrigger.trim()
                    });
                } else {
                    debugLog("TRIGGERED: ERROR - No program socket", {
                        connectionGuid: guid,
                        associatedPID: child.associatedPID,
                        targetProgram: data.program,
                        username: data.username,
                        triggerData: d
                    });
                }
            });

            child.stderr.on('close', function() {
                debugLog("STDIO CLOSE: stderr closed", {
                    connectionGuid: guid,
                    programName: data.program,
                    note: "Not deleting childProcess - using execution contexts"
                });
                // Don't delete childProcesses[guid] here - let execution contexts handle cleanup
            });
            child.stdout.on('close', function() {
                debugLog("STDIO CLOSE: stdout closed", {
                    connectionGuid: guid,
                    programName: data.program,
                    note: "Not deleting childProcess - using execution contexts"
                });
                // Don't delete childProcesses[guid] here - let execution contexts handle cleanup
            });
            child.stdin.on('close', function() {
                debugLog("STDIO CLOSE: stdin closed", {
                    connectionGuid: guid,
                    programName: data.program,
                    note: "Not deleting childProcess - using execution contexts"
                });
                // Don't delete childProcesses[guid] here - let execution contexts handle cleanup
            });
    } else {
		runViaSSH(socket, data, execMethod)
     }
        }, { serviceName: 'system-auth', remoteHost: 'localhost' });
      
    });

    socket.on('error', function(err) {
        console.error("Socket.IO error:", err);
    });

    socket.on('disconnect', function() {
        console.log("Disconnect - socket.on");
        
        debugLog("WEBSOCKET DISCONNECT: Client disconnected", {
            socketId: socket.id,
            hasChild: !!child,
            childPID: child ? child.pid : null,
            associatedPID: child ? child.associatedPID : null,
            remainingChildProcesses: Object.keys(childProcesses)
        });
        
        try {
            if (child) {
                // Check if there are active execution contexts
                var hasActiveContexts = false;
                if (child.executionContexts) {
                    var activeContexts = Object.keys(child.executionContexts).filter(
                        guid => child.executionContexts[guid].active
                    );
                    hasActiveContexts = activeContexts.length > 0;
                    
                    debugLog("WEBSOCKET DISCONNECT: Checking active contexts", {
                        totalExecutionContexts: Object.keys(child.executionContexts).length,
                        activeExecutionContexts: activeContexts.length,
                        activeContextGuids: activeContexts,
                        willSendDIE: hasActiveContexts
                    });
                }
                
                // Send DIE directly to active program sockets instead of stdin
                if (hasActiveContexts) {
                    debugLog("WEBSOCKET DISCONNECT: Sending DIE to active execution contexts", {
                        activeContexts: activeContexts
                    });
                    
                    // Send DIE directly to each active program socket
                    activeContexts.forEach(function(execGuid) {
                        var context = child.executionContexts[execGuid];
                        if (context && context.socket && context.active) {
                            try {
                                const dieXML = "<TRIGGERED  ID=\"DIE\"></TRIGGERED>\n";
                                context.socket.write(dieXML);
                                debugLog("WEBSOCKET DISCONNECT: Sent DIE to execution context", {
                                    executionGuid: execGuid,
                                    pid: context.pid
                                });
                            } catch (e) {
                                console.log("Couldn't send DIE to execution context " + execGuid + ":", e);
                            }
                        }
                    });
                } else {
                    debugLog("WEBSOCKET DISCONNECT: No active contexts - skipping DIE command", {
                        childPID: child.pid,
                        hasExecutionContexts: !!child.executionContexts
                    });
                }

                // Then target the process group (if possible).
                // send SIGTERM to process group
                setTimeout(() => {
                    if (child && child.pid) {
                        console.log("Attempting SIGTERM to group/pid:", child.pid);
                        killProcessOrGroup(child.pid, 'SIGTERM');
                    }
                }, 1000);

                // If still alive, force kill the group
                setTimeout(() => {
                    if (child && child.pid) {
                        console.log("Attempting SIGKILL to group/pid:", child.pid);
                        killProcessOrGroup(child.pid, 'SIGKILL');
                    }
                }, 3000);
            }
        } catch (e) {
            console.error("Error during disconnect kill sequence:", e);
        }
    });

    socket.emit('handshake', {});
    console.log("Should have emitted handshake");
}

// Set up Socket.IO connection handlers for both HTTP and HTTPS
io.on('connection', handleSocketConnection);

// Set up HTTPS Socket.IO if available
if (httpsIO) {
    httpsIO.on('connection', handleSocketConnection);
}

var oneDay = 86400000;
console.log("__dirname=" + __dirname);
app.use(compression());
//app.use(express.static(__dirname + '/html'));
app.use(express.static(__dirname + '/Aubit4GLWeb'));
//app.use(express.static(__dirname + '/Aubit4GLWeb/build/testing/Aubit4GLWeb'));

