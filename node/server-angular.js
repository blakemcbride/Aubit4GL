#!/usr/bin/env node

/**
 * server-angular.js
 * 
 * Node.js + Express + Socket.IO server for Aubit 4GL Angular Web Interface
 * 
 * This server manages dual-channel communication with 4GL programs:
 * 
 * CHANNEL 1: TCP Socket (Port 1234) - PRIMARY UI PROTOCOL
 * =========================================================
 * - All 4GL UI commands (OPENFORM, INPUT, DISPLAY, MENU, etc.)
 * - XML ENVELOPE packets from 4GL → parsed to JSON → sent to WebSocket client
 * - TRIGGERED packets from client → forwarded to 4GL program
 * - Environment: AFGLSERVER=localhost, AFGLPORT=1234, A4GL_UI=XMLJSON
 * 
 * CHANNEL 2: STDIO - LINUX COMMAND OUTPUT ONLY
 * =============================================
 * - stdout/stderr captures output from RUN statements (e.g., RUN "ls -la")
 * - NOT for UI commands (those use TCP to avoid contamination)
 * - Currently logged to console, future: relay to client terminal widget
 * 
 * AUTHENTICATION & PROCESS MANAGEMENT
 * ===================================
 * - PAM authentication via pamtester (real Unix user validation)
 * - setuid_runner spawns 4GL programs as authenticated user
 * - CONNECTIONGUID links WebSocket client ↔ TCP connection ↔ Process
 * - Each user session runs in isolated process with own GUIDs
 * 
 * Key differences from original server.js:
 * - Cleaner code structure with async/await
 * - Better separation of concerns
 * - TypeScript-friendly response formats
 * - Improved error handling
 * - Support for both XML and JSON packet formats
 * 
 * Usage:
 *   node server-angular.js [port]
 *   
 * Environment variables:
 *   PORT - HTTP server port (default: 8080)
 *   NODE_ENV - 'development' or 'production'
 *   AUBITDIR - Aubit 4GL installation directory
 *   
 * See ARCHITECTURE.md for detailed communication flow documentation.
 */

const express = require('express');
const http = require('http');
const net = require('net');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');
const { spawn, execSync } = require('child_process');
const crypto = require('crypto');
const xmljs = require('xml-js');

// Configuration
const PORT = process.env.PORT || 8080;
const NODE_ENV = process.env.NODE_ENV || 'development';
const AUBITDIR = process.env.AUBITDIR || path.resolve(__dirname, '../../');
const CALLBACK_PORT = parseInt(process.env.CALLBACK_PORT || '1234', 10); // TCP port for 4GL program callbacks

console.log('========================================');
console.log('Aubit 4GL Angular Web Server');
console.log('========================================');
console.log(`Environment: ${NODE_ENV}`);
console.log(`Port: ${PORT}`);
console.log(`AUBITDIR: ${AUBITDIR}`);
console.log('========================================');

// Create Express app
const app = express();
const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
  cors: {
    origin: NODE_ENV === 'development' ? 'http://localhost:4200' : false,
    methods: ['GET', 'POST']
  },
  transports: ['websocket', 'polling']
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Security headers. 'unsafe-eval' is deliberate: ui.extjs.executejavascript runs
// code supplied by the (trusted) 4GL program. Google Fonts are used by index.html.
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "connect-src 'self' ws: wss:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'"
  ].join('; '));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// Logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Serve Angular static files
if (NODE_ENV === 'production') {
  const angularDistPath = path.join(__dirname, 'Aubit4GLWebAngular/dist/aubit4gl-web-angular/browser');
  console.log(`Serving Angular app from: ${angularDistPath}`);
  app.use(express.static(angularDistPath));
} else if (NODE_ENV === 'development') {
  // In development, serve the built dist folder (requires running: npm run build in Aubit4GLWebAngular)
  const angularDistPath = path.join(__dirname, 'Aubit4GLWebAngular/dist/aubit4gl-web-angular/browser');
  console.log(`[DEV] Serving Angular dist from: ${angularDistPath}`);
  app.use(express.static(angularDistPath));
  
  // Fallback to old ExtJS app if Angular dist not available
  const extjsPath = path.join(__dirname, 'Aubit4GLWeb');
  console.log(`[DEV] ExtJS fallback available at: ${extjsPath}`);
}

// ==================== API Routes ====================

/**
 * GET /services/applications (matches ExtJS route)
 * Returns list of available 4GL applications from baseProgs/applications.json
 */
app.get('/services/applications', (req, res) => {
  const applicationsFile = path.join(__dirname, 'baseProgs', 'applications.json');
  
  fs.readFile(applicationsFile, 'utf8', (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        console.error('[API] applications.json not found in baseProgs/');
        return res.status(404).json({ error: 'File applications.json not found' });
      }
      console.error('[API] Error reading applications.json:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    try {
      const applications = JSON.parse(data);
      res.json(applications);
    } catch (parseErr) {
      console.error('[API] Error parsing applications.json:', parseErr);
      res.status(500).json({ error: 'Invalid JSON in applications.json' });
    }
  });
});

// Alias for compatibility
app.get('/api/applications', (req, res) => {
  res.redirect('/services/applications');
});

/**
 * Authenticate user with PAM using child process
 * This avoids native module segfaults by using a helper script
 * 
 * @param {string} username - Username to authenticate
 * @param {string} password - Password to verify
 * @returns {Promise<boolean>} - True if authentication succeeds
 */
function authenticatePAM(username, password) {
  return new Promise((resolve, reject) => {
    // Use pamtester if available, otherwise fall back to simple check
    const pamTesterPath = '/usr/bin/pamtester';
    
    if (fs.existsSync(pamTesterPath)) {
      // Use pamtester for PAM authentication
      const pamProcess = spawn(pamTesterPath, ['login', username, 'authenticate'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });
      
      pamProcess.stdin.write(password + '\n');
      pamProcess.stdin.end();
      
      let output = '';
      pamProcess.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      pamProcess.stderr.on('data', (data) => {
        output += data.toString();
      });
      
      pamProcess.on('close', (code) => {
        if (code === 0) {
          console.log('[AUTH] PAM authentication successful via pamtester');
          resolve(true);
        } else {
          console.log('[AUTH] PAM authentication failed via pamtester:', output);
          resolve(false);
        }
      });
      
      pamProcess.on('error', (err) => {
        console.error('[AUTH] Error running pamtester:', err);
        reject(err);
      });
    } else {
      // SECURITY: No fallback authentication - pamtester is required
      console.error('[AUTH] CRITICAL: pamtester not found - authentication disabled');
      console.error('[AUTH] Install pamtester: sudo apt-get install pamtester');
      reject(new Error('Authentication system not available - pamtester required'));
    }
  });
}

/**
 * POST /auth/login
 * Authenticate user using PAM (matches ExtJS implementation)
 */
// One-time start tokens issued by /auth/login and consumed by 'startProgram'.
// The username/program bound to a token come from the authenticated login,
// never from the socket client.
const START_TOKEN_TTL_MS = 60 * 1000;
const startTokens = new Map(); // token -> { username, program, expires }

function issueStartToken(username, program) {
  const token = crypto.randomBytes(32).toString('hex');
  startTokens.set(token, { username, program, expires: Date.now() + START_TOKEN_TTL_MS });
  return token;
}

function consumeStartToken(token) {
  if (typeof token !== 'string') return null;
  const entry = startTokens.get(token);
  if (!entry) return null;
  startTokens.delete(token); // single use
  return entry.expires >= Date.now() ? entry : null;
}

setInterval(() => {
  const now = Date.now();
  for (const [t, e] of startTokens) if (e.expires < now) startTokens.delete(t);
}, START_TOKEN_TTL_MS).unref();

// The 'aubit4gl' dev user logs in with any password. Allowed outside production
// only, unless explicitly enabled with ALLOW_DEV_LOGIN=1.
const DEV_LOGIN_ENABLED = process.env.ALLOW_DEV_LOGIN === '1' ||
  (NODE_ENV !== 'production' && process.env.ALLOW_DEV_LOGIN !== '0');
if (DEV_LOGIN_ENABLED) {
  console.warn('[AUTH] WARNING: dev login bypass for user "aubit4gl" is ENABLED');
}

// Failed-login throttle: max LOGIN_MAX_FAILS failures per client IP per window.
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_FAILS = parseInt(process.env.LOGIN_MAX_FAILS || '10', 10);
const loginFails = new Map(); // ip -> { count, resetAt }

function loginThrottled(ip) {
  const e = loginFails.get(ip);
  if (!e) return false;
  if (e.resetAt < Date.now()) { loginFails.delete(ip); return false; }
  return e.count >= LOGIN_MAX_FAILS;
}

function noteLoginFailure(ip) {
  const e = loginFails.get(ip);
  if (!e || e.resetAt < Date.now()) loginFails.set(ip, { count: 1, resetAt: Date.now() + LOGIN_WINDOW_MS });
  else e.count++;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, e] of loginFails) if (e.resetAt < now) loginFails.delete(ip);
}, LOGIN_WINDOW_MS).unref();

app.post('/auth/login', async (req, res) => {
  const { username, password, program } = req.body;
  const clientIp = req.ip;

  if (loginThrottled(clientIp)) {
    console.warn('[AUTH] Login throttled for', clientIp);
    return res.status(429).json({ success: false, error: 'Too many failed logins; try again later' });
  }
  
  console.log(`[AUTH] Login attempt: user=${username}, program=${program}`);
  
  if (!username || !password || !program) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields'
    });
  }
  
  try {
    // Step 1: Authenticate with PAM
    console.log('[AUTH] Authenticating user:', username);
    let authenticated = false;
    if (DEV_LOGIN_ENABLED && username === 'aubit4gl') {
        console.log('[AUTH] Bypassing PAM for aubit4gl user (DEV/TEST MODE)');
        authenticated = true;
    } else {
        authenticated = await authenticatePAM(username, password);
    }
    
    if (!authenticated) {
      console.error('[AUTH] PAM authentication failed for user:', username);
      noteLoginFailure(clientIp);
      return res.status(401).json({
        success: false,
        error: 'Authentication failed: Invalid username or password'
      });
    }
    
    console.log('[AUTH] PAM authentication successful for user:', username);
    
    // Step 2: Validate program is in authorized applications list
    const applicationsPath = path.join(__dirname, 'baseProgs', 'applications.json');
    
    const applicationsData = fs.readFileSync(applicationsPath, 'utf-8');
    const applications = JSON.parse(applicationsData);
    const appConfig = applications.find(a => a.name === program);
    
    if (!appConfig) {
      console.log('[AUTH] Unauthorized program access attempt:', program);
      return res.status(403).json({
        success: false,
        error: `Program '${program}' is not authorized to run`
      });
    }
    
    console.log(`[AUTH] Program '${program}' is authorized - login successful`);
    
    // Success - return session info
    res.json({
      success: true,
      sessionId: `session-${Date.now()}`,
      startToken: issueStartToken(username, program),
      username: username,
      program: program
    });
    
  } catch (error) {
    console.error('[AUTH] Error during authentication:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during authentication'
    });
  }
});

// Catch-all route for Angular (production)
if (NODE_ENV === 'production') {
  app.use((req, res) => {
    const indexPath = path.join(__dirname, 'Aubit4GLWebAngular/dist/aubit4gl-web-angular/browser/index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      console.error('[PRODUCTION] index.html not found at:', indexPath);
      res.status(404).send('Angular app not built. Run: ng build');
    }
  });
}

// ==================== TCP Callback Server for 4GL Programs ====================

/**
 * TCP Callback Server (Port 1234)
 * 
 * This is the PRIMARY communication channel for 4GL UI commands.
 * 
 * Why TCP instead of STDIO?
 * - STDIO is reserved for RUN command output (Linux commands)
 * - TCP ensures clean XML ENVELOPE parsing without contamination
 * - 4GL program connects to this server after spawn
 * - All UI commands (OPENFORM, INPUT, DISPLAY, etc.) flow through here
 * 
 * Protocol Flow:
 * 1. 4GL program spawned with AFGLSERVER=localhost, AFGLPORT=1234
 * 2. 4GL connects to TCP server and sends PROGRAMSTARTUP envelope
 * 3. Server extracts CONNECTIONGUID and EXECUTIONGUID from envelope
 * 4. Server links TCP socket with WebSocket client via GUID
 * 5. All subsequent ENVELOPEs forwarded to WebSocket client
 * 6. Client TRIGGERED packets forwarded back to 4GL via TCP
 */

// Track child processes by connection GUID
const childProcesses = {};

/**
 * Helper function to emit lines from a stream
 * Splits incoming data by newlines and emits 'line' events
 */
function emitLines(stream) {
  let buffer = '';
  
  stream.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() || ''; // Keep incomplete line in buffer
    
    lines.forEach(line => {
      stream.emit('line', line + '\n');
    });
  });
}

/**
 * Parse XML ENVELOPE to JavaScript object
 * Matches ExtJS server.js implementation
 */
function convertXMLEnvelopeToObject(str) {
  console.log('[XML] Parsing XML:', str.substring(0, 200) + '...');
  
  try {
    const parsed = xmljs.xml2js(str, { compact: false, alwaysArray: true });
    
    if (!parsed.elements || !parsed.elements[0] || parsed.elements[0].name !== 'ENVELOPE') {
      throw new Error('Invalid ENVELOPE structure');
    }

    const envelope = {
      ID: parsed.elements[0].attributes?.ID || '',
      PID: parsed.elements[0].attributes?.PID || '',
      CONNUID: '',
      EXECUID: '',
      commands: []
    };

    // Find COMMANDS element
    const commandsElement = parsed.elements[0].elements?.find(e => e.name === 'COMMANDS');
    if (!commandsElement || !commandsElement.elements) {
      console.log('[XML] No COMMANDS found');
      return envelope;
    }

    // Helper to convert attributes
    function convertAttributes(attrs) {
      const result = {};
      for (const key in attrs) {
        const newKey = key === 'TYPE' ? '_type' : key.toLowerCase();
        result[newKey] = attrs[key];
      }
      return result;
    }

    // Process elements recursively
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
            result.env = children.map(child => ({
              name: child.attributes?.NAME || '',
              value: child.attributes?.VALUE || ''
            }));
          } else if (element.name === 'EVENTS') {
            result.events = children.map(child => ({
              type: child.name.toUpperCase(),
              ...convertAttributes(child.attributes || {})
            }));
          } else {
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

    console.log('[XML] Parsed envelope with', envelope.commands.length, 'commands');
    return envelope;
    
  } catch (err) {
    console.error('[XML] Error parsing:', err.message);
    return null;
  }
}

/**
 * Parse a JSON envelope from the 4GL program (A4GL_UI=JSON)
 * JSON format: {"id":3,"pid":2932239,"commands":[{...}{...}]}
 * Note: commands may not have commas between them (each sent via send_to_ui)
 * 
 * Strategy: find the "commands":[ portion, then track brace depth to find
 * individual command boundaries and add commas between them.
 */
/**
 * Parse a command string extracted from the envelope's commands array.
 * Handles C code quirks:
 *  1) Missing commas between objects in arrays: }{  → },{
 *  2) Embedded sub-commands (e.g. READFIELDS inside OPENFORM) — extracts as separate commands
 * Returns an array of parsed command objects.
 */
function parseCommandString(cmdStr) {
  // First, try the simple fix: add commas between adjacent objects in inner arrays
  const fixedCmd = cmdStr.replace(/\}\s*\{/g, '},{');
  try {
    return [JSON.parse(fixedCmd)];
  } catch (e) {
    // Parse failed — likely embedded sub-commands at depth 1 without key names.
    // Extract all top-level objects from within the outer { } using brace-depth tracking.
    console.warn('[JSON] Simple parse failed, extracting embedded sub-commands:', e.message);
    const result = [];
    // Find inner content (strip outer { })
    const innerStart = cmdStr.indexOf('{');
    const innerEnd = cmdStr.lastIndexOf('}');
    if (innerStart === -1 || innerEnd <= innerStart) {
      console.error('[JSON] Cannot extract command from:', cmdStr.substring(0, 200));
      return [];
    }

    // Parse the outer object properties AND find embedded sub-objects without keys
    // Strategy: find where depth returns to 1 with a } that's followed by another {
    // without a "key": in between — those are embedded sub-commands
    let depth = 0, inStr = false, esc = false;
    let lastZeroEnd = -1; // position after last depth-0 closing
    let subStart = -1;
    const pieces = []; // [{start, end}] of depth-0 objects within cmdStr

    for (let i = 0; i < cmdStr.length; i++) {
      const ch = cmdStr[i];
      if (esc) { esc = false; continue; }
      if (ch === '\\' && inStr) { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') {
        if (depth === 0) subStart = i;
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0 && subStart !== -1) {
          pieces.push({ start: subStart, end: i + 1 });
          subStart = -1;
        }
      }
    }

    // If we got multiple pieces, the C code embedded sub-commands inside a parent
    for (const piece of pieces) {
      const sub = cmdStr.substring(piece.start, piece.end);
      try {
        const fixed = sub.replace(/\}\s*\{/g, '},{');
        result.push(JSON.parse(fixed));
      } catch (e2) {
        console.error('[JSON] Failed to parse sub-command:', e2.message, sub.substring(0, 200));
      }
    }
    if (result.length > 0) {
      console.log('[JSON] Extracted', result.length, 'commands from composite block');
    }
    return result;
  }
}

function convertJSONEnvelopeToObject(jsonString) {
  // The C driver (libUI_JSON.so, post-2026-06 fixes) emits strictly valid JSON:
  //   { "ID":"3","PID":"n","Commands":[ {...}, null ] }   (note capital-C Commands,
  //   trailing null sentinel). Parse directly and normalise. The legacy manual
  //   "repair" path below is kept only as a fallback for older driver builds.
  try {
    const parsed = JSON.parse(jsonString);
    const cmds = (parsed.Commands || parsed.commands || []).filter(c => c != null);
    for (const cmd of cmds) {
      if (cmd.type) cmd.type = String(cmd.type).toUpperCase();
    }
    console.log('[JSON] Parsed envelope with', cmds.length, 'commands');
    return {
      ID:  String(parsed.ID  !== undefined ? parsed.ID  : (parsed.id  || '')),
      PID: String(parsed.PID !== undefined ? parsed.PID : (parsed.pid || '')),
      CONNUID: '', EXECUID: '',
      commands: cmds
    };
  } catch (e) {
    // fall through to the legacy repair path
  }
  try {
    // Find the commands array start
    const commandsStart = jsonString.indexOf('"commands":[');
    if (commandsStart === -1) {
      // No commands array - try direct parse
      const parsed = JSON.parse(jsonString);
      return {
        ID: String(parsed.id || ''),
        PID: String(parsed.pid || ''),
        CONNUID: '', EXECUID: '',
        commands: Array.isArray(parsed.commands) ? parsed.commands : []
      };
    }

    // Extract envelope header (everything before commands array content)
    const arrayStart = jsonString.indexOf('[', commandsStart);
    const header = jsonString.substring(0, arrayStart + 1); // up to and including [
    
    // Find the matching ] for the commands array by tracking depth
    let depth = 0;
    let inString = false;
    let escape = false;
    let arrayEnd = -1;
    
    for (let i = arrayStart; i < jsonString.length; i++) {
      const ch = jsonString[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\' && inString) { escape = true; continue; }
      if (ch === '"' && !escape) { inString = !inString; continue; }
      if (inString) continue;
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) { arrayEnd = i; break; }
      }
    }
    
    if (arrayEnd === -1) {
      console.error('[JSON] Could not find end of commands array');
      return null;
    }
    
    // Extract the content inside [...] 
    const arrayContent = jsonString.substring(arrayStart + 1, arrayEnd).trim();
    const trailer = jsonString.substring(arrayEnd); // ] and closing }
    
    // Now split arrayContent into individual top-level JSON objects
    // by tracking brace depth at level 0 of the array
    const commands = [];
    let cmdStart = -1;
    depth = 0;
    inString = false;
    escape = false;
    
    for (let i = 0; i < arrayContent.length; i++) {
      const ch = arrayContent[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\' && inString) { escape = true; continue; }
      if (ch === '"' && !escape) { inString = !inString; continue; }
      if (inString) continue;
      
      if (ch === '{') {
        if (depth === 0) cmdStart = i;
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0 && cmdStart !== -1) {
          const cmdStr = arrayContent.substring(cmdStart, i + 1);
          // Try to parse the command, handling C code's quirks:
          // 1. Missing commas between objects in arrays: }{  → },{
          // 2. Embedded sub-commands (e.g. READFIELDS inside OPENFORM)
          const parsed = parseCommandString(cmdStr);
          for (const p of parsed) commands.push(p);
          cmdStart = -1;
        }
      }
    }
    
    const envelope = {
      ID: '',
      PID: '',
      CONNUID: '',
      EXECUID: '',
      commands: []
    };
    
    // Parse the header to get id/pid
    // Header looks like: {"id":3,"pid":2932239,\n"commands":[
    try {
      // Create a minimal valid JSON from the header by closing the array and object
      const headerJson = header + ']}';
      const headerParsed = JSON.parse(headerJson);
      envelope.ID = String(headerParsed.id || '');
      envelope.PID = String(headerParsed.pid || '');
    } catch (e) {
      // Fallback: extract id and pid with regex
      const idMatch = jsonString.match(/"id"\s*:\s*(\d+)/);
      const pidMatch = jsonString.match(/"pid"\s*:\s*(\d+)/);
      if (idMatch) envelope.ID = idMatch[1];
      if (pidMatch) envelope.PID = pidMatch[1];
    }
    
    // Normalize commands
    for (const cmd of commands) {
      if (cmd.type) {
        cmd.type = cmd.type.toUpperCase();
      }
      envelope.commands.push(cmd);
    }

    console.log('[JSON] Parsed envelope with', envelope.commands.length, 'commands');
    return envelope;
  } catch (err) {
    console.error('[JSON] Error parsing:', err.message);
    console.error('[JSON] Raw data (first 500 chars):', jsonString.substring(0, 500));
    return null;
  }
}

/**
 * Extract the first complete top-level JSON object from a string that may
 * contain several concatenated envelopes. String-aware brace matching.
 * Returns null if no complete object is present yet.
 */
function extractFirstJSONObject(str) {
  let depth = 0, start = -1, inStr = false, esc = false;
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === '{') { if (depth === 0) start = i; depth++; }
    else if (c === '}') {
      depth--;
      if (depth === 0 && start >= 0) return str.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * TCP Callback Server
 * 4GL programs connect to this server to send UI commands back to Node
 */
const callbackServer = net.createServer((tcpSocket) => {
  let connGuid = null;
  let execGuid = null;
  let pendingData = [];
  let allLines = '';
  // Track whether this TCP connection is speaking native JSON (true) or XML/XMLJSON (false).
  // Set to true on first envelope that parses as JSON (starts with '{').
  // Used by formatTriggeredPacket to choose wire format.
  let connectionIsJSON = false;

  console.log('[TCP] 4GL program connected');

  let jsonDepth = 0;   // Track brace depth for JSON envelopes
  let jsonInString = false;
  let jsonEscape = false;

  const processLine = (line) => {
    allLines += line;
    
    // For JSON envelopes, track brace depth to find the real end
    // For XML envelopes, use the </ENVELOPE> tag
    if (line === '</ENVELOPE>\n') {
      // XML envelope complete
      processCompleteEnvelope();
      return;
    }
    
    // Track brace depth for JSON
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (jsonEscape) { jsonEscape = false; continue; }
      if (ch === '\\' && jsonInString) { jsonEscape = true; continue; }
      if (ch === '"') { jsonInString = !jsonInString; continue; }
      if (jsonInString) continue;
      if (ch === '{') jsonDepth++;
      else if (ch === '}') jsonDepth--;
    }
    
    // JSON envelope is complete when depth returns to 0 and we have content
    if (jsonDepth === 0 && allLines.trim().length > 0 && allLines.trimStart().startsWith('{')) {
      processCompleteEnvelope();
    }
  };
  
  const processCompleteEnvelope = () => {
    try {
      if (connGuid) {
        // Auto-detect format: JSON starts with {, XML starts with <
        const trimmed = allLines.trimStart();
        let envelope;
        if (trimmed.startsWith('{')) {
          connectionIsJSON = true;
          envelope = convertJSONEnvelopeToObject(allLines);
        } else {
          envelope = convertXMLEnvelopeToObject(allLines);
        }

        if (envelope) {
          envelope.connGuid = connGuid;
          envelope.execGuid = execGuid;

          // Task 3: filter null sentinel entries from commands array before
          // forwarding to browser — the C driver writes a trailing null in
          // the Commands array that must not reach the Angular client.
          if (Array.isArray(envelope.commands)) {
            envelope.commands = envelope.commands.filter(cmd => cmd != null);
          }

          const child = childProcesses[connGuid];
          if (child) {
            // Propagate JSON-mode flag to child record so the trigger handler
            // can serialise responses in the correct wire format.
            if (connectionIsJSON) {
              child.isJSONMode = true;
            }
            console.log('[TCP] Sending envelope to WebSocket:', connGuid);
            sendToClient(child, envelope);
          } else {
            console.error('[TCP] No child process found for:', connGuid);
          }
        }
      }
    } catch (e) {
      console.error('[TCP] Error processing envelope:', e.message);
    }

    allLines = '';
    jsonDepth = 0;
    jsonInString = false;
    jsonEscape = false;
  };

  emitLines(tcpSocket);

  tcpSocket.on('data', (data) => {
    if (connGuid == null && execGuid == null) {
      // First data - extract GUIDs from PROGRAMSTARTUP
      let str = '';
      for (let i = 0; i < pendingData.length; i++) {
        // Stop at envelope boundary (XML or JSON)
        if (pendingData[i].indexOf('</ENVELOPE') >= 0) break;
        str += pendingData[i];
      }

      // Auto-detect format
      const trimmed = str.trimStart();
      let envelope;
      if (trimmed.startsWith('{')) {
        // pendingData may already hold MORE than one envelope (PROGRAMSTARTUP
        // arrives together with the first UI envelope) — parse only the first
        // complete JSON object, the rest is replayed through processLine below.
        const first = extractFirstJSONObject(str);
        if (!first) return; // first envelope not complete yet — wait for more data
        envelope = convertJSONEnvelopeToObject(first);
      } else {
        envelope = convertXMLEnvelopeToObject(str);
      }
      
      if (envelope && envelope.PID && envelope.commands.length > 0 &&
          envelope.commands[0].type === 'PROGRAMSTARTUP') {
        console.log('[TCP] Program startup detected, PID:', envelope.PID);

        // Two possible shapes for the environment variables list:
        //
        // 1. XML-converted path (convertXMLEnvelopeToObject):
        //      cmd.env = [ {name: 'CONNECTIONGUID', value: '...'}, ... ]
        //
        // 2. Native JSON driver (json.c UILIB_A4GLUI_ui_init):
        //      cmd.EnvironmentVariables = [ {name: 'CONNECTIONGUID', value: '...'}, ... ]
        //    Key is 'EnvironmentVariables' (camelCase), items use lowercase 'name'/'value'.
        //
        // Both produce lowercase name/value within each item, so a single iteration
        // works once we normalise to whichever array is present.
        const startup = envelope.commands[0];
        const env = startup.env || startup.EnvironmentVariables || [];
        for (const item of env) {
          if (item.name === 'CONNECTIONGUID') {
            connGuid = item.value;
          } else if (item.name === 'EXECUTIONGUID') {
            execGuid = item.value;
          }
        }

        // Also set connectionIsJSON flag here (first data arrives via 'data' event
        // which re-parses; mark format based on what we saw).
        if (str.trimStart().startsWith('{')) {
          connectionIsJSON = true;
        }

        console.log('[TCP] Extracted GUIDs - CONN:', connGuid, 'EXEC:', execGuid);

        if (connGuid && execGuid) {
          const child = childProcesses[connGuid];
          if (child) {
            child.associatedProgramSocket = tcpSocket;
            child.associatedPID = envelope.PID;
            child.currentExecutionGuid = execGuid;
            
            console.log('[TCP] Linked child process with TCP socket');
            
            // Process pending data
            for (const line of pendingData) {
              processLine(line);
            }
            pendingData = [];
          }
        }
      }
    }
  });

  tcpSocket.on('line', (line) => {
    if (connGuid == null || execGuid == null) {
      pendingData.push(line);
      return;
    }
    processLine(line);
  });

  tcpSocket.on('error', (err) => {
    console.error('[TCP] Socket error:', err.message);
  });

  tcpSocket.on('close', () => {
    console.log('[TCP] Program disconnected');
    
    if (connGuid && childProcesses[connGuid]) {
      childProcesses[connGuid].associatedProgramSocket = null;
    }
  });
});

// Start TCP callback server
callbackServer.listen(CALLBACK_PORT, () => {
  console.log(`[TCP] Callback server listening on port ${CALLBACK_PORT}`);
});

// If either listener fails to bind (typically EADDRINUSE from another
// instance), exit instead of running half-started — a process holding only
// one of the two ports is useless and blocks restarts.
callbackServer.on('error', (err) => {
  console.error(`[TCP] FATAL: cannot listen on port ${CALLBACK_PORT}: ${err.message}`);
  console.error('[TCP] Is another server-angular.js instance running? Try: make stop-angular');
  process.exit(1);
});

// ==================== Socket.IO Connection Management ====================

// Track active 4GL program processes (legacy - kept for compatibility)
const activeProcesses = new Map(); // socket.id → { process, execGuid, connGuid }

// Session resume: when the browser's socket drops (network blip, laptop sleep) the
// 4GL program is kept alive for RESUME_GRACE_MS and its output buffered, so the
// client can re-attach with its resumeToken. An explicit logout/close kills at once.
const RESUME_GRACE_MS = parseInt(process.env.RESUME_GRACE_MS || '60000', 10);
const MAX_BUFFERED_ENVELOPES = 500;
const detachedSessions = new Map(); // resumeToken → processInfo

/**
 * Deliver a command envelope to the browser, or buffer it while detached.
 */
function sendToClient(child, envelope) {
  const ws = child.associatedWebSocket;
  if (ws && ws.connected) {
    ws.emit('command', envelope);
    return;
  }
  child.pendingEnvelopes = child.pendingEnvelopes || [];
  if (child.pendingEnvelopes.length < MAX_BUFFERED_ENVELOPES) {
    child.pendingEnvelopes.push(envelope);
  } else {
    console.error('[SESSION] Buffer full while detached; dropping envelope');
  }
}

/**
 * Kill the program started via setuid_runner. The runner is spawned detached, so it
 * leads its own process group; killing only the runner would orphan the 4GL program.
 */
function killProgram(processInfo) {
  const pid = processInfo.process.pid;
  try {
    process.kill(-pid, 'SIGTERM');
  } catch (e) {
    try { processInfo.process.kill(); } catch (e2) { /* already gone */ }
  }
}

function endSession(processInfo, reason) {
  console.log(`[SESSION] Ending session PID=${processInfo.process.pid}: ${reason}`);
  if (processInfo.graceTimer) clearTimeout(processInfo.graceTimer);
  if (processInfo.resumeToken) detachedSessions.delete(processInfo.resumeToken);
  killProgram(processInfo);
}

io.on('connection', (socket) => {
  console.log(`[SOCKET] Client connected: ${socket.id}`);
  
  /**
   * Handle 'trigger' event from client
   * This is sent when user interacts with the UI (keypress, field exit, etc.)
   */
  socket.on('trigger', async (data) => {
    console.log(`[SOCKET] Received trigger from ${socket.id}:`, data);
    
    const processInfo = activeProcesses.get(socket.id);
    if (!processInfo) {
      console.error('[SOCKET] No active process for this socket');
      socket.emit('error', { message: 'No program is running on this connection', code: 'NO_PROGRAM' });
      return;
    }
    
    try {
      // Find the child process and its TCP socket
      const child = childProcesses[processInfo.connGuid];
      
      if (!child || !child.associatedProgramSocket) {
        console.error('[SOCKET] No TCP connection to 4GL program');
        socket.emit('error', { message: 'Lost connection to the 4GL program', code: 'PROGRAM_DISCONNECTED' });
        return;
      }
      
      // Convert TRIGGERED packet to format expected by 4GL program.
      // Use JSON wire format when the connection is in JSON mode (A4GL_UI=JSON),
      // otherwise use XML for the legacy XMLJSON driver.
      const triggeredPacket = formatTriggeredPacket(data, child.isJSONMode === true);

      // Send to 4GL program via TCP socket.
      // JSON path: formatTriggeredPacket already appends "\n"; XML path: we add it here.
      child.associatedProgramSocket.write(triggeredPacket);
      console.log('[SOCKET] Sent TRIGGERED packet to 4GL program via TCP');
      
    } catch (error) {
      console.error('[SOCKET] Error processing trigger:', error);
      socket.emit('error', { message: error.message });
    }
  });
  
  /**
   * Handle 'startProgram' event from client
   * Spawns a 4GL program as a child process
   */
  socket.on('startProgram', async (data) => {
    // Identity comes from the token issued by /auth/login, not from the client
    const grant = consumeStartToken(data && data.token);
    if (!grant) {
      console.error('[SOCKET] startProgram rejected: missing, invalid or expired token');
      socket.emit('error', { message: 'Not authorized to start program' });
      return;
    }
    if (activeProcesses.has(socket.id)) {
      socket.emit('error', { message: 'A program is already running on this connection' });
      return;
    }
    const { program, username } = grant;
    
    console.log(`[SOCKET] Starting program: ${program} for user: ${username}`);
    
    try {
      // Spawn 4GL program
      const processInfo = await spawnProgram(socket, program, username);
      activeProcesses.set(socket.id, processInfo);
      socket.emit('session', { resumeToken: processInfo.resumeToken, graceMs: RESUME_GRACE_MS });
      
      console.log(`[SOCKET] Program started successfully: PID=${processInfo.process.pid}`);
      
    } catch (error) {
      console.error('[SOCKET] Error starting program:', error);
      socket.emit('error', { message: `Failed to start program: ${error.message}` });
    }
  });
  
  /**
   * Handle disconnection
   */
  socket.on('disconnect', (reason) => {
    console.log(`[SOCKET] Client disconnected: ${socket.id} (${reason})`);
    
    const processInfo = activeProcesses.get(socket.id);
    if (!processInfo) return;
    activeProcesses.delete(socket.id);

    const child = childProcesses[processInfo.connGuid];
    if (child) child.associatedWebSocket = null;

    // Deliberate close (logout) kills at once; a dropped transport gets a grace period
    if (reason === 'client namespace disconnect' || RESUME_GRACE_MS <= 0 || !child) {
      endSession(processInfo, `client left (${reason})`);
      return;
    }
    console.log(`[SESSION] Detached PID=${processInfo.process.pid}; resumable for ${RESUME_GRACE_MS}ms`);
    detachedSessions.set(processInfo.resumeToken, processInfo);
    processInfo.graceTimer = setTimeout(
      () => endSession(processInfo, 'resume grace period expired'), RESUME_GRACE_MS);
  });

  /**
   * Browser tab is closing: end the program now instead of holding it for resume
   */
  socket.on('endSession', () => {
    const processInfo = activeProcesses.get(socket.id);
    if (!processInfo) return;
    activeProcesses.delete(socket.id);
    const child = childProcesses[processInfo.connGuid];
    if (child) child.associatedWebSocket = null;
    endSession(processInfo, 'client closed the page');
  });

  /**
   * Client lost its socket and reconnected: re-attach to the still-running program
   */
  socket.on('resumeProgram', (data) => {
    const token = data && data.resumeToken;
    const processInfo = typeof token === 'string' ? detachedSessions.get(token) : null;
    const child = processInfo && childProcesses[processInfo.connGuid];
    if (!processInfo || !child) {
      console.warn('[SESSION] resumeProgram rejected: unknown or expired session');
      socket.emit('error', { message: 'Session expired - the program has ended', code: 'RESUME_FAILED' });
      return;
    }
    if (processInfo.graceTimer) { clearTimeout(processInfo.graceTimer); processInfo.graceTimer = null; }
    detachedSessions.delete(token);
    child.associatedWebSocket = socket;
    activeProcesses.set(socket.id, processInfo);
    console.log(`[SESSION] Resumed PID=${processInfo.process.pid} on ${socket.id}; flushing ${(child.pendingEnvelopes || []).length} envelopes`);
    socket.emit('session', { resumeToken: token, graceMs: RESUME_GRACE_MS, resumed: true });
    const pending = child.pendingEnvelopes || [];
    child.pendingEnvelopes = [];
    pending.forEach(env => socket.emit('command', env));
  });
});

// ==================== 4GL Program Management ====================

/**
 * Spawn a 4GL program as a child process
 * 
 * @param {Socket} socket - Socket.IO socket
 * @param {string} programName - Name of 4GL program to run
 * @param {string} username - User to run program as
 * @returns {Promise<Object>} Process info
 */
async function spawnProgram(socket, programName, username) {
  return new Promise((resolve, reject) => {
    // Use setuid_runner to execute program as authenticated user
    const setuidRunner = path.join(__dirname, 'setuid_runner');
    
    if (!fs.existsSync(setuidRunner)) {
      reject(new Error('setuid_runner not found - authentication system unavailable'));
      return;
    }
    
    // Prepare environment - matches ExtJS implementation
    const env = Object.create(process.env);
    
    // Generate GUIDs
    const execGuid = `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const connGuid = `conn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    env.CONNECTIONGUID = connGuid;
    env.AFGLPORT = CALLBACK_PORT.toString();
    env.AFGLSERVER = 'localhost';

    // Environment from runProgram.sh
    env.A4GL_UI = 'JSON';
    // from the server's own environment; the defaults are the development server's
    env.INFORMIXDIR = process.env.INFORMIXDIR || '/home/informix';
    env.INFORMIXSERVER = process.env.INFORMIXSERVER || 'ol_informix1210';
    env.LD_LIBRARY_PATH = (env.LD_LIBRARY_PATH || '') + ':' + 
                          path.join(AUBITDIR, 'lib') + ':' + 
                          path.join(env.INFORMIXDIR, 'lib') + ':' + 
                          path.join(env.INFORMIXDIR, 'lib', 'esql');
    env.PATH = (env.PATH || '') + ':' + path.join(AUBITDIR, 'bin');
    
    console.log(`[SPAWN] A4GL_UI: ${env.A4GL_UI}`);
    
    console.log(`[SPAWN] Starting: setuid_runner ${username} ${programName}`);
    console.log(`[SPAWN] CONNGUID: ${connGuid}`);
    console.log(`[SPAWN] EXECGUID: ${execGuid}`);
    console.log(`[SPAWN] CALLBACK_PORT: ${CALLBACK_PORT}`);
    
    // Spawn process using setuid_runner (matches ExtJS implementation)
    const childProcess = spawn(setuidRunner, [username, programName], {
      env: env,
      shell: false,
      detached: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    
    if (!childProcess) {
      reject(new Error('Failed to start program'));
      return;
    }
    
    // Store in childProcesses map (for TCP callback server)
    const childRecord = childProcesses[connGuid] = {
      process: childProcess,
      associatedWebSocket: socket,
      associatedProgramSocket: null,
      associatedPID: null,
      currentExecutionGuid: null,
      programName: programName,
      username: username
    };
    
    console.log(`[SPAWN] Child process created: PID=${childProcess.pid}`);
    
    const processInfo = {
      resumeToken: crypto.randomBytes(32).toString('hex'),
      graceTimer: null,
      process: childProcess,
      execGuid: execGuid,
      connGuid: connGuid,
      programName: programName,
      username: username
    };
    
    // Handle stdout: text the program writes to the process's stdout - REPORT output
    // going to the screen, RUN command output. UI commands do NOT come this way (they
    // use the TCP socket on :1234). Relay it as DISPLAY lines so the browser's Output
    // panel shows it; it is also logged server-side.
    let stdoutPartial = '';
    const flushStdout = (text) => {
      if (!text.length) return;
      sendToClient(childRecord, {
        ID: `stdout-${Date.now()}`,
        PID: childProcess.pid,
        EXECUID: childRecord.currentExecutionGuid || execGuid,
        CONNUID: connGuid,
        commands: text.split('\n').map(line => ({ type: 'DISPLAY', Data: line }))
      });
    };
    childProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`[4GL STDOUT] ${output}`);
      // relay whole lines now, keep a trailing partial line for the next chunk
      stdoutPartial += output;
      const nl = stdoutPartial.lastIndexOf('\n');
      if (nl >= 0) {
        flushStdout(stdoutPartial.substring(0, nl));
        stdoutPartial = stdoutPartial.substring(nl + 1);
      }
    });
    childProcess.stdout.on('end', () => { flushStdout(stdoutPartial); stdoutPartial = ''; });
    
    // Handle stderr - errors and debug output from 4GL program
    childProcess.stderr.on('data', (data) => {
      const output = data.toString();
      console.error(`[4GL STDERR] ${output}`);
      // TODO: Relay errors to client error console
    });
    
    // Handle process exit
    childProcess.on('exit', (code, signal) => {
      console.log(`[4GL] Process exited: code=${code}, signal=${signal}`);
      
      // Cleanup childProcesses
      delete childProcesses[connGuid];
      
      // Notify client (buffered if it is currently detached)
      if (processInfo.graceTimer) clearTimeout(processInfo.graceTimer);
      if (processInfo.resumeToken) {
        // keep the session resumable so a reconnecting client still sees the CLOSE
        setTimeout(() => detachedSessions.delete(processInfo.resumeToken), RESUME_GRACE_MS).unref();
      }
      // Use the execution GUID the program itself announced (its envelopes carry that);
      // the spawn-time one differs and made the client invent a second, ghost Application.
      sendToClient(childRecord, {
        ID: Date.now(),
        PID: childProcess.pid,
        EXECUID: childRecord.currentExecutionGuid || execGuid,
        CONNUID: connGuid,
        commands: [{ type: 'CLOSE', attributes: {} }]
      });
    });
    
    // Handle spawn errors
    childProcess.on('error', (error) => {
      console.error('[4GL] Process error:', error);
      delete childProcesses[connGuid];
      reject(error);
    });
    
    // Resolve immediately after spawn
    resolve(processInfo);
  });
}

/**
 * Parse ENVELOPE from 4GL program output
 * Handles both XML and JSON formats
 */
function parseEnvelope(data, execGuid, connGuid, pid) {
  // Try XML first
  if (data.trim().startsWith('<ENVELOPE')) {
    return parseXMLEnvelope(data, execGuid, connGuid, pid);
  }
  
  // Try JSON
  try {
    const json = JSON.parse(data);
    if (json.commands) {
      return {
        ...json,
        EXECUID: execGuid,
        CONNUID: connGuid,
        PID: pid
      };
    }
  } catch (e) {
    // Not JSON
  }
  
  return null;
}

/**
 * Parse XML ENVELOPE to JSON structure
 */
function parseXMLEnvelope(xmlString, execGuid, connGuid, pid) {
  // Simple XML parsing (for production, use a proper XML parser)
  const match = xmlString.match(/<ENVELOPE[^>]*>/);
  if (!match) return null;
  
  const envelope = {
    ID: Date.now(),
    PID: pid,
    EXECUID: execGuid,
    CONNUID: connGuid,
    commands: []
  };
  
  // Extract commands (simplified)
  const commandMatches = xmlString.matchAll(/<([A-Z_]+)([^>]*)\/>/g);
  for (const match of commandMatches) {
    const commandType = match[1];
    const attributesStr = match[2];
    
    const attributes = {};
    const attrMatches = attributesStr.matchAll(/(\w+)="([^"]*)"/g);
    for (const attrMatch of attrMatches) {
      attributes[attrMatch[1]] = attrMatch[2];
    }
    
    envelope.commands.push({
      type: commandType,
      attributes: attributes
    });
  }
  
  return envelope;
}

/**
 * Normalise an SVS entry to the key names the JSON driver expects.
 *
 * The JSON driver (jsonlib.c setSyncData) reads exactly:
 *   FN   → fieldname
 *   FT   → fieldtype  (integer, default -1)
 *   T    → touched    (integer, default 0)
 *   Value → value      (capital V)
 *
 * The browser may send either the canonical form {FN, FT, T, Value} or the
 * legacy form {NAME, VALUE} that matches the old XML attribute names.
 * Map NAME→FN, VALUE→Value; leave FT and T as-is (default to sensible values).
 *
 * All values are emitted as JSON strings (quotes) because setData/setSyncData
 * uses strdup() after atoi() — passing strings is always safe.
 */
function normaliseSVSEntry(svs) {
  // Accept legacy {NAME, VALUE} or canonical {FN, FT, T, Value}
  const fn    = svs.FN    !== undefined ? svs.FN    : (svs.NAME  !== undefined ? svs.NAME  : '');
  const value = svs.Value !== undefined ? svs.Value : (svs.VALUE !== undefined ? svs.VALUE : '');
  const ft    = svs.FT    !== undefined ? svs.FT    : -1;
  const t     = svs.T     !== undefined ? svs.T     : 0;
  return { FN: String(fn), FT: String(ft), T: String(t), Value: String(value) };
}

/**
 * Format TRIGGERED packet for 4GL program.
 *
 * @param {Object}  data       - Trigger payload from browser
 * @param {boolean} jsonMode   - true: serialise as JSON (A4GL_UI=JSON driver)
 *                               false: serialise as XML (legacy XMLJSON driver)
 *
 * Wire formats
 * ────────────
 * JSON mode (getTriggeredAttribute in jsonlib.c reads a single JSON object):
 *   {"ENVELOPEID":"3","ID":"2"}\n
 *   {"ENVELOPEID":"3","INFIELD":"f1","LASTKEY":"TAB","SVS":[{"FN":"f1","FT":"-1","T":"0","Value":"hello"}]}\n
 *
 * XML mode (legacy proxy.c):
 *   <TRIGGERED ENVELOPEID="x" ID="menu_id" />\n
 *   <TRIGGERED ENVELOPEID="x" INFIELD="name" LASTKEY="key">\n  <SVS NAME="…" VALUE="…"/>\n</TRIGGERED>\n
 */
function formatTriggeredPacket(data, jsonMode) {
  if (jsonMode) {
    // ── JSON wire format ──────────────────────────────────────────────────
    // Build a plain object with only the keys the C parser recognises.
    // All values must be strings (setData uses strdup; setSyncData uses atoi
    // for FT/T but accepts string input via JSON_STRING branch).
    const obj = {};

    // ENVELOPEID is always present
    obj.ENVELOPEID = String(data.ENVELOPEID !== undefined ? data.ENVELOPEID : '');

    // NOTE: ID and SVS are NOT mutually exclusive — a PROMPT/INPUT ACCEPT
    // carries both ({"ID":"ACCEPT","SVS":[{"Value":"..."}]}, verified live
    // against jsonlib.c). Include every key the browser supplied.
    if (data.ID !== undefined && data.ID !== '') {
      obj.ID = String(data.ID);
    }
    if (data.INFIELD !== undefined && data.INFIELD !== '') {
      obj.INFIELD = String(data.INFIELD);
    }
    if (data.LASTKEY !== undefined && data.LASTKEY !== '') {
      obj.LASTKEY = String(data.LASTKEY);
    }
    if (data.FIELDINDEX !== undefined) {
      obj.FIELDINDEX = String(data.FIELDINDEX);
    }
    if (Array.isArray(data.SVS) && data.SVS.length > 0) {
      obj.SVS = data.SVS.map(normaliseSVSEntry);
    }

    // INPUT ARRAY replies (verified against jsonlib.c setData/SYNCROWS parse):
    // SCRLINE/ARRLINE/ARRCOUNT are top-level scalars; SYNCROWS is
    // [{ROW:n, SVS:[{FN,FT,T,Value},...]},...] — the bare scalar inside each
    // row object is what jsonlib takes as the row number.
    for (const key of ['SCRLINE', 'ARRLINE', 'ARRCOUNT']) {
      if (data[key] !== undefined && data[key] !== '') {
        obj[key] = String(data[key]);
      }
    }
    if (Array.isArray(data.SYNCROWS) && data.SYNCROWS.length > 0) {
      obj.SYNCROWS = data.SYNCROWS.map(r => ({
        ROW: String(r.ROW),
        SVS: Array.isArray(r.SVS) ? r.SVS.map(normaliseSVSEntry) : []
      }));
    }

    // Single-line JSON terminated with \n — getTriggeredAttribute reads until
    // json_parser_is_done, which triggers after the closing '}'.
    return JSON.stringify(obj) + '\n';
  }

  // ── XML wire format (legacy XMLJSON driver) ───────────────────────────
  // Two formats:
  // 1. Menu: <TRIGGERED ENVELOPEID="x" ID="menu_id" />
  // 2. Input/Construct: <TRIGGERED ENVELOPEID="x" INFIELD="name" LASTKEY="key"> with SVS entries

  let xml = `<TRIGGERED ENVELOPEID="${data.ENVELOPEID}" `;

  // Menu response format (just ID)
  if (data.ID !== undefined && data.ID !== '') {
    xml += `ID="${escapeXML(String(data.ID))}"/>\n`;
    return xml;
  }

  // Input/Construct response format (with INFIELD, LASTKEY, SVS)
  xml += `INFIELD="${escapeXML(data.INFIELD || '')}" LASTKEY="${escapeXML(data.LASTKEY || '')}"`;

  if (data.FIELDINDEX !== undefined) {
    xml += ` FIELDINDEX="${data.FIELDINDEX}"`;
  }

  xml += '>\n';

  // Add SVS (Screen Value Set) entries — XML driver uses NAME/VALUE attributes
  if (data.SVS && Array.isArray(data.SVS)) {
    for (const svs of data.SVS) {
      // Accept both canonical {FN,Value} and legacy {NAME,VALUE}
      const name  = svs.NAME  !== undefined ? svs.NAME  : (svs.FN    !== undefined ? svs.FN    : '');
      const value = svs.VALUE !== undefined ? svs.VALUE : (svs.Value !== undefined ? svs.Value : '');
      xml += `  <SVS NAME="${escapeXML(String(name))}" VALUE="${escapeXML(String(value))}"/>\n`;
    }
  }

  xml += '</TRIGGERED>\n';
  return xml;
}

/**
 * Escape XML special characters
 */
function escapeXML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ==================== SPA Fallback Route ====================
// For Angular SPA routing - all unmatched routes serve index.html
app.use((req, res, next) => {
  // Skip API routes, WebSocket, and other non-SPA requests
  if (req.url.startsWith('/api/') || req.url.startsWith('/services/') || req.url.startsWith('/auth/')) {
    return next();
  }
  
  // Serve index.html for all other routes (SPA routing)
  const angularDistPath = path.join(__dirname, 'Aubit4GLWebAngular/dist/aubit4gl-web-angular/browser');
  const indexPath = path.join(angularDistPath, 'index.html');
  
  fs.existsSync(indexPath) ? res.sendFile(indexPath) : res.status(404).json({ error: 'index.html not found' });
});

// ==================== Server Startup ====================

server.on('error', (err) => {
  console.error(`[HTTP] FATAL: cannot listen on port ${PORT}: ${err.message}`);
  console.error('[HTTP] Is another server-angular.js instance running? Try: make stop-angular');
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const networkInterfaces = os.networkInterfaces();
  const addresses = [];
  
  // Get all IPv4 addresses
  for (const [name, nets] of Object.entries(networkInterfaces)) {
    for (const net of nets) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  
  console.log(`\n✓ Server running on:`);
  console.log(`  - http://localhost:${PORT}`);
  addresses.forEach(addr => {
    console.log(`  - http://${addr}:${PORT}`);
  });
  
  if (NODE_ENV === 'development') {
    console.log(`\n✓ Angular dev server access:`);
    addresses.forEach(addr => {
      console.log(`  - http://${addr}:4200`);
    });
    console.log(`\n  Note: Update proxy.conf.json SERVER_HOST to: ${addresses[0] || 'localhost'}`);
  }
  
  console.log('\n========================================\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n[SERVER] SIGTERM received, shutting down gracefully...');
  
  // Kill all active processes
  for (const [socketId, processInfo] of activeProcesses.entries()) {
    console.log(`[SERVER] Terminating process PID=${processInfo.process.pid}`);
    killProgram(processInfo);
  }
  for (const processInfo of detachedSessions.values()) {
    killProgram(processInfo);
  }
  
  server.close(() => {
    console.log('[SERVER] Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n[SERVER] SIGINT received, shutting down...');
  // Same cleanup as SIGTERM: don't leave 4GL programs running (and holding DB locks)
  for (const processInfo of activeProcesses.values()) killProgram(processInfo);
  for (const processInfo of detachedSessions.values()) killProgram(processInfo);
  process.exit(0);
});
