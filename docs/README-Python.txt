Embedded Python in Aubit4GL
===========================

Aubit4GL can embed a Python interpreter and expose it to 4GL as an object
type, so a 4GL program can call Python code and use Python packages:

	define p object(python)
	define d float

		let p = python.new()
		call p.import("math")
		let d = p.call("math.pow", 2, 10)
		display d                                -- 1024.00

The feature is optional and detected by configure. Everything below assumes
it was found; see "Building" at the end if it was not.

A worked example lives in tools/test/OO/test_python.4gl.


Why it looks like a class
-------------------------

"python" is implemented in C (lib/libaubit4gl/python.c) but it registers
itself exactly the way the compiler registers a 4GL "class", so there is
nothing special about using it - it is created with .new() and called with
object.method() like any other object. See tools/test/OO/README for how the
object system works generally.

Each python object owns a separate namespace (its own globals dict), so two
python objects in the same program do not see each other's variables. The
interpreter itself is process-wide and starts on first use.


Methods
-------

	let p = python.new()

		Create an object. Starts the interpreter if it is not
		already running.

	call p.import(module)
	call p.import(module, alias)

		Import a module and bind it in this object's namespace.

			call p.import("math")
			call p.import("numpy", "np")

		A dotted name follows Python's own rule - "import os.path"
		leaves "os" bound, so p.call("os.path.join",...) then works:

			call p.import("os.path")
			display p.call("os.path.join", "a", "b")     -- a/b

		Prefer this over p.run("import x"): the module name is a 4GL
		value, and pasting a value into Python source means anything
		odd in it changes the meaning of the code.

		A failed import does not stop the program - see "Errors".

	let ok = p.available(module)

		Returns 1 if the module could be imported, 0 if not, WITHOUT
		importing it, without stopping the program, and without
		touching the error status. This is how you make a Python
		package an optional dependency:

			if p.available("numpy") then
				call p.import("numpy","np")
				...
			else
				display "numpy not installed - using the slow path"
			end if

	call p.addpath(dir)

		Put a directory at the front of sys.path, so your own .py
		files can be imported. Ignores a directory that is already
		there, so it is safe to call repeatedly.

			call p.addpath("/opt/myapp/python")
			call p.import("myapp_rules")

		Same argument as import(): the directory is a 4GL value, so
		it should be passed as a value rather than pasted into a
		p.run() string.

	call p.run(code)

		Execute Python statements in this object's namespace. Returns
		nothing. Multi-line code works - use \n in the 4GL string:

			call p.run("def greet(who):\n    return 'hello ' + who")

	let v = p.eval(expr)

		Evaluate a single Python expression and return its value.

			let d = p.eval("math.sqrt(2)")

	let v = p.call(name, ...)

		Call a callable with 4GL arguments. The name may be dotted and
		is resolved in this object's namespace, then in Python's
		builtins:

			let d = p.call("math.pow", 2, 10)
			let n = p.call("len", "hello world")
			let s = p.call("str.upper", "shout")

		It resolves attributes too, so a method on an object you made
		earlier works:

			call p.run("t = mymod.Thing(21)")
			let n = p.call("t.double")

	call p.set(name, value)
	let v = p.get(name)

		Bind a 4GL value to a name in the namespace, and read it back.

			call p.set("rate", 17.5)
			call p.run("total = rate * 4")
			let d = p.get("total")               -- 70.00

	let e = p.lasterror()

		Text of the last failure ("ModuleNotFoundError: No module
		named 'x'"), or empty if the last operation succeeded.

	let v = p.version()

		The interpreter version string.


How values convert
------------------

4GL to Python:

	integer, smallint, serial, int8      ->  int
	float, smallfloat, decimal, money    ->  float
	char, varchar, string, and the rest  ->  str (trailing blanks trimmed)

Python to 4GL:

	bool                 ->  1 / 0
	int                  ->  integer  (or str if too big for a long)
	float                ->  float
	str                  ->  char
	None                 ->  NULL
	anything else        ->  its str()

That last line is what you get for lists, dicts and objects:

	let s = p.eval("[x*x for x in range(5)]")
	display s                                    -- [0, 1, 4, 9, 16]

If you want the elements rather than the text, index them in Python:

	let n = p.eval("[x*x for x in range(5)][2]")

The 4GL call site decides the final type - "let d = p.eval(...)" into a float
and "let s = p.eval(...)" into a char both work, and the runtime converts.

Keyword arguments are not supported by p.call(). Use p.run() for those.


Errors
------

A Python exception is reported through the normal 4GL error status - it does
NOT abort the program at the point of failure:

	call p.import("definitely_not_installed")
	let st = status
	if st != 0 then
		display "python: ", p.lasterror()
	end if

So a failed p.run() or p.import() can be handled. p.eval() and p.call() are
the same, but if the program uses the result of a failed call in the same
statement it will stop there, because there is no value to use.

p.available() is the exception to all of this: it never sets status and never
stops, which is the point of it.


Using packages, virtualenvs and your own modules
------------------------------------------------

The interpreter is the one Aubit was built against, and it uses that
interpreter's normal sys.path. So:

  * Anything installed for that Python (system packages, pip --user) is
    importable with no extra work.

  * Your own .py files: put their directory on the path first.

		call p.addpath("/opt/myapp/python")
		call p.import("myapp_rules")

  * A virtualenv is NOT picked up automatically - activating a venv sets
    environment variables for the "python" command, and there is no such
    command involved here. Point at its site-packages directly:

		call p.addpath("/path/to/venv/lib/python3.12/site-packages")

    Check the version with p.version() so you name the right directory, or
    set PYTHONPATH before starting the program, which the interpreter does
    honour.

  * Because the interpreter is process-wide, a package that is unhappy about
    being initialised more than once is still only initialised once, however
    many python objects you create.


Building
--------

configure looks for an embeddable Python - pkg-config's python3-embed first,
then "python3-config --embed" - and then compiles and links a small test
program before enabling the feature.

	./configure --with-python       require it (warns if not found)
	./configure --without-python    leave it out
	./configure                     use it if it is there (default)

The result is shown in the configure summary:

	Python:         yes (3.12)

You need the Python development package, not just the interpreter:

	Debian/Ubuntu   apt install python3-dev
	Fedora/RHEL     dnf install python3-devel
	macOS           the python.org installers and Homebrew both include it

If it is not there the whole implementation compiles away, nothing links
against libpython, and a program that uses object(python) reports:

	No Python support in this build - install python3-dev and re-run configure

Note for anyone editing the build: Python's include directory ships headers
called object.h, token.h and compile.h, which would shadow Aubit's own if it
were added to the global include path. It is therefore applied to python.c
alone, via a target-specific rule in lib/libaubit4gl/Makefile.


Files
-----

	lib/libaubit4gl/python.c        the implementation
	m4/aubit_python.m4              the configure check
	tools/test/OO/test_python.4gl   worked example
	tools/test/OO/README            how the object system works generally
