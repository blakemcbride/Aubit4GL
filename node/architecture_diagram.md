# Aubit 4GL Web Server Architecture

## Overview
This diagram shows the complete flow of how a browser connects to an Express.js server that spawns 4GL programs and handles bidirectional communication through XML envelopes and triggered events.

```mermaid
graph TB
    subgraph "Browser Environment"
        B[Web Browser]
        WS[WebSocket Client]
        UI[ExtJS UI Components]
        C[client.js - Socket Handler]
        A[app.js - Application Manager]
    end

    subgraph "Node.js Server Environment"
        ES[Express Server :8080]
        IO[Socket.IO Server]
        CBS[Callback Server :1234]
        CP[Child Processes]
        SU[setuid_runner]
    end

    subgraph "4GL Program Environment"
        FGL[4GL Program Binary]
        XML[libui/ui_xml/xml.c]
        PIPE[libui/ui_xml/pipe.c]
        SOCK[TCP Socket Connection]
    end

    subgraph "Data Flow"
        ENV[XML ENVELOPE<br/>Commands & Events]
        TRIG[TRIGGERED Packet<br/>User Responses]
    end

    %% Browser to Server Connections
    B --> |HTTP/WebSocket| ES
    WS --> |Socket.IO| IO
    
    %% Server Internal Flow
    ES --> |Authentication & Spawn| SU
    SU --> |Execute with GUID| CP
    CP --> |Start| FGL
    IO --> |Manage Sessions| CBS
    
    %% 4GL Program Communication
    FGL --> |Initialize UI| XML
    XML --> |Send XML Commands| PIPE
    PIPE --> |TCP Socket :1234| CBS
    
    %% Bidirectional Data Flow
    CBS --> |XML ENVELOPE| IO
    IO --> |envelope event| WS
    WS --> |Process Commands| C
    C --> |Update UI| A
    A --> |Render Forms/Menus| UI
    
    %% User Interaction Response
    UI --> |User Action| A
    A --> |Generate Response| C
    C --> |trigger event| WS
    WS --> |TRIGGERED JSON| IO
    IO --> |Forward to Program| CBS
    CBS --> |Convert to XML| PIPE
    PIPE --> |Send to Program| XML
    XML --> |Process Event| FGL

    %% Styling
    classDef browser fill:#e1f5fe,stroke:#0277bd,stroke-width:2px
    classDef server fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    classDef program fill:#e8f5e8,stroke:#2e7d32,stroke-width:2px
    classDef data fill:#fff3e0,stroke:#ef6c00,stroke-width:2px

    class B,WS,UI,C,A browser
    class ES,IO,CBS,CP,SU server
    class FGL,XML,PIPE,SOCK program
    class ENV,TRIG data
```

## Detailed Component Flow

### 1. Browser Connection & Authentication
- **Browser** opens WebSocket connection to Express server on port 8080
- **client.js** handles Socket.IO handshake with username/password
- **Express Server** authenticates using PAM (or fallback password)
- **setuid_runner** spawns 4GL program with environment variables including `CONNECTIONGUID`

### 2. 4GL Program Initialization
- **4GL Program** starts and initializes XML UI library (`xml.c`)
- **Environment Setup**: `AFGLPORT=1234`, `AFGLSERVER=localhost`, `CONNECTIONGUID` set
- **TCP Connection**: Program connects back to callback server on port 1234
- **Startup Envelope**: Sends `<PROGRAMSTARTUP>` with PID and environment variables

### 3. XML Envelope Communication (4GL → Browser)
```xml
<ENVELOPE ID="123" PID="5678">
  <COMMANDS>
    <OPENFORM FORMNAME="myform" SOURCE="myform.per">
      <XMLFORM>...form definition...</XMLFORM>
    </OPENFORM>
    <DISPLAYFORM FORMNAME="myform"/>
    <EVENTS>
      <EVENT TYPE="BEFORE FIELD" FIELD="customer_name"/>
      <EVENT TYPE="ONKEY" KEYCODE="1015"/>
    </EVENTS>
  </COMMANDS>
</ENVELOPE>
```

### 4. Browser UI Processing
- **Socket.IO** receives envelope and routes to appropriate application by PID
- **Commands processor** in `client.js` dispatches each command type
- **ExtJS Components** render forms, windows, menus based on XML commands
- **Event Handlers** set up for field navigation, key presses, menu selections

### 5. User Interaction Response (Browser → 4GL)
```json
{
  "ID": "field_response",
  "INFIELD": "customer_name", 
  "BUFFERTOUCHED": "1",
  "ENVELOPEID": "123",
  "LASTCURSOR": "10",
  "LASTKEY": "1006",
  "SVS": [
    {"FN": "customer_name", "Value": "John Smith", "FT": "CHAR", "T": "2"}
  ]
}
```

### 6. Response Processing & Conversion
- **Browser** creates TRIGGERED JSON packet from user interaction
- **Socket.IO** transmits to callback server
- **convertTriggerJsonToXML()** in server.js converts JSON to XML format:
```xml
<TRIGGERED ID="field_response" INFIELD="customer_name" BUFFERTOUCHED="1">
  <SVS>
    <SV FN="customer_name" FT="CHAR" T="2">John Smith</SV>
  </SVS>
</TRIGGERED>
```

### 7. 4GL Program Event Processing
- **pipe.c** receives XML via TCP socket
- **xml.c** parses triggered event and updates internal state
- **4GL Runtime** processes field validations, business logic
- **New Commands** generated based on program flow (next field, validation errors, etc.)

## Key Architectural Features

### **Asynchronous Communication**
- WebSocket maintains persistent connection for real-time UI updates
- TCP callback server handles 4GL program communication separately
- Multiple concurrent 4GL programs supported via PID-based routing

### **Protocol Translation**
- **4GL XML Commands** → **ExtJS UI Components**
- **User Interactions** → **JSON Events** → **XML Triggers**
- **Base64 encoding** for binary data (forms, images, BLOBs)

### **Session Management**
- `CONNECTIONGUID` links browser session to 4GL program instance
- `EXECUTIONGUID` tracks individual program execution
- Process cleanup on disconnect with graceful shutdown sequence

### **Security Model**
- PAM authentication for user validation
- setuid execution for privilege management
- Sandboxed 4GL program execution environment

This architecture enables web-based access to traditional 4GL applications while maintaining the original program logic and user interface metaphors through XML-based protocol translation.