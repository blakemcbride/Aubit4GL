"""Pull the UI messages out of a runtime's output and print them canonically,
one per line, so two streams can be diffed regardless of how either laid its
output out.

The C wraps everything in an envelope and spreads nested objects over many
lines, so this scans for message starts at any depth rather than assuming one
object per line or a parseable whole."""
import json, re, sys

WANTED = {"CREATEWINDOW", "DISPLAYAT", "CURRENTWINDOW", "CLEARWINDOW",
          "CLOSEWINDOW", "MENU", "WAITFOREVENT", "DISPLAYTO"}

def span_from(text, start):
    """The complete {...} beginning at start, tracking strings so braces
    inside them do not confuse the scan."""
    depth = 0
    in_str = False
    esc = False
    for i in range(start, len(text)):
        c = text[i]
        if in_str:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == '"': in_str = False
            continue
        if c == '"': in_str = True
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return text[start:i + 1]
    return None

def clean(o):
    """Drop the null terminators the C writes into its arrays; they carry no
    information and the two runtimes need not agree about them."""
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [clean(x) for x in o if x is not None]
    return o

text = sys.stdin.read()
for m in re.finditer(r'\{\s*"type"\s*:\s*"([A-Z_]+)"', text):
    if m.group(1) not in WANTED:
        continue
    span = span_from(text, m.start())
    if span is None:
        continue
    try:
        o = json.loads(span)
    except ValueError:
        # the C leaves a trailing comma before its array terminator
        try:
            o = json.loads(re.sub(r',\s*(?=[\]}])', '', span))
        except ValueError:
            print(f"UNPARSEABLE {m.group(1)}", file=sys.stderr)
            continue
    print(json.dumps(clean(o), sort_keys=True, separators=(",", ":")))
