# Exercises the embedded Python object type. Only works if configure found
# an embeddable Python - otherwise python.new() reports that cleanly.
# See docs/README-Python.txt.

main
define p object(python)
define d float
define s char(80)
define n integer
define st integer

	let p = python.new()

	display "version   : ", p.version()

	# --- importing ---------------------------------------------------
	call p.import("math")
	display "math.pi   : ", p.eval("math.pi")

	call p.import("json","J")             # under an alias
	display "alias J   : ", p.call("J.dumps", "hi")

	call p.import("os.path")              # dotted: binds "os", as Python does
	display "os.path   : ", p.call("os.path.join", "a", "b")

	# available() asks "could I import this?" without importing it,
	# without stopping, and without setting the error status.
	display "have json : ", p.available("json")
	display "have nope : ", p.available("nosuchpackage")

	# --- running and evaluating --------------------------------------
	let d = p.eval("math.sqrt(2)")
	display "sqrt(2)   : ", d

	let d = p.call("math.pow", 2, 10)
	display "2**10     : ", d

	let n = p.call("len", "hello world")
	display "len       : ", n

	let s = p.call("str.upper", "shout")
	display "upper     : ", s

	# --- moving values in and out ------------------------------------
	call p.set("rate", 17.5)
	call p.run("total = rate * 4")
	let d = p.get("total")
	display "17.5*4    : ", d

	# things with no direct 4GL equivalent arrive as their str()
	let s = p.eval("[x*x for x in range(5)]")
	display "squares   : ", s

	# --- defining and calling your own -------------------------------
	call p.run("def greet(who):\n    return 'hello ' + who")
	let s = p.call("greet", "aubit")
	display "greet     : ", s

	# --- failures are catchable, not fatal ---------------------------
	call p.import("definitely_not_installed")
	let st = status
	display "bad import: status=", st
	display "            ", p.lasterror()

	display "done"
end main
