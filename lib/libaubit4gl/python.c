/*
 * python.c - an embedded Python interpreter exposed to 4GL as object(python).
 *
 * This is entirely optional. configure looks for an embeddable Python
 * (python3-embed via pkg-config, falling back to python3-config --embed) and
 * only then defines HAVE_PYTHON. With no Python development package installed
 * the whole implementation below compiles away to nothing, add_python_support()
 * becomes a no-op, and the rest of the build is unaffected - the only
 * difference is that "define p object(python)" will fail at run time with a
 * message saying support was not compiled in.
 *
 * The object type is registered from C in exactly the same way the compiler
 * generates registrations for a 4GL "class" (see lib/liblex/lex_esqlc/class.c),
 * so from 4GL it is indistinguishable from a native class:
 *
 *      define p object(python)
 *      let p = python.new()
 *      call p.run("import math")
 *      display p.eval("math.sqrt(2)")
 *      display p.call("math.pow", 2, 10)
 *
 * Each object owns its own globals dict, so two python objects in the same
 * program do not see each other's variables. The interpreter itself is
 * process-wide and started on first use.
 */

#ifdef HAVE_CONFIG_H
#include "a4gl_incl_config.h"
#endif

#if HAVE_PYTHON
/* Python.h insists on coming before any system header - it fiddles with
   _POSIX_C_SOURCE and friends and warns if they are already set. */
#include <Python.h>
#endif

#include "a4gl_libaubit4gl_int.h"

#if HAVE_PYTHON

struct python_data
{
  PyObject *globals;		/* this object's namespace */
  char lasterror[2048];
};

static int python_started = 0;

/* ------------------------------------------------------------------ */
/* Interpreter start-up                                               */
/* ------------------------------------------------------------------ */

static int
start_interpreter (void)
{
  if (python_started)
    return 1;

  Py_InitializeEx (0);		/* 0 = do not install signal handlers - 4GL wants its own */

  if (!Py_IsInitialized ())
    {
      A4GL_exitwith ("Could not start the embedded Python interpreter");
      return 0;
    }

  python_started = 1;
  return 1;
}

/* ------------------------------------------------------------------ */
/* Error reporting                                                    */
/* ------------------------------------------------------------------ */

/*
 * Turn a pending Python exception into a printable string and clear it.
 * Always leaves the error indicator clean so the next call starts fresh.
 */
static void
fetch_python_error (char *buff, int buffsize)
{
  PyObject *ptype = NULL, *pvalue = NULL, *ptrace = NULL;
  PyObject *str = NULL;
  const char *msg = NULL;

  strcpy (buff, "");

  if (!PyErr_Occurred ())
    return;

  PyErr_Fetch (&ptype, &pvalue, &ptrace);
  PyErr_NormalizeException (&ptype, &pvalue, &ptrace);

  if (pvalue)
    str = PyObject_Str (pvalue);
  else if (ptype)
    str = PyObject_Str (ptype);

  if (str)
    msg = PyUnicode_AsUTF8 (str);

  if (msg == NULL)
    msg = "unknown Python error";

  /* The type name on its own is not much use - "ZeroDivisionError: division
     by zero" is a lot more helpful than either half alone. */
  if (ptype)
    {
      PyObject *tn = PyObject_GetAttrString (ptype, "__name__");
      const char *tns = tn ? PyUnicode_AsUTF8 (tn) : NULL;
      if (tns)
	snprintf (buff, buffsize, "%s: %s", tns, msg);
      else
	snprintf (buff, buffsize, "%s", msg);
      Py_XDECREF (tn);
    }
  else
    snprintf (buff, buffsize, "%s", msg);

  Py_XDECREF (str);
  Py_XDECREF (ptype);
  Py_XDECREF (pvalue);
  Py_XDECREF (ptrace);
  PyErr_Clear ();
}

static void
raise_to_4gl (struct python_data *data, const char *what)
{
  char buff[2048];

  fetch_python_error (buff, sizeof (buff));

  if (data)
    snprintf (data->lasterror, sizeof (data->lasterror), "%s", buff);

  A4GL_set_err_txt (buff);
  if (strcmp (what, "eval") == 0)
    A4GL_exitwith ("Python eval failed (%s)");
  else if (strcmp (what, "run") == 0)
    A4GL_exitwith ("Python run failed (%s)");
  else if (strcmp (what, "import") == 0)
    A4GL_exitwith ("Python import failed (%s)");
  else
    A4GL_exitwith ("Python call failed (%s)");
}

/* ------------------------------------------------------------------ */
/* Value conversion                                                   */
/* ------------------------------------------------------------------ */

/*
 * Pop the value currently on top of the 4GL stack and return it as a new
 * reference to a Python object. Returns NULL (with the value popped) if the
 * type is one we have no sensible mapping for.
 */
static PyObject *
pop_4gl_as_python (void)
{
  int dtype = 0;
  int size = 0;
  void *ptr = NULL;
  PyObject *res = NULL;

  A4GL_get_top_of_stack (1, &dtype, &size, &ptr);

  switch (dtype & DTYPE_MASK)
    {
    case DTYPE_SMINT:
    case DTYPE_INT:
    case DTYPE_SERIAL:
    case DTYPE_INT8:
    case DTYPE_SERIAL8:
      res = PyLong_FromLong (A4GL_pop_long ());
      break;

    case DTYPE_FLOAT:
    case DTYPE_SMFLOAT:
    case DTYPE_DECIMAL:
    case DTYPE_MONEY:
      res = PyFloat_FromDouble (A4GL_pop_double ());
      break;

    default:
      {
	/* Everything else - char, varchar, string, dates, intervals - comes
	   across as text. A4GL_char_pop hands back a malloc'd copy that is
	   ours to free, and char columns are blank padded. */
	char *s = A4GL_char_pop ();
	if (s == NULL)
	  {
	    Py_INCREF (Py_None);
	    res = Py_None;
	  }
	else
	  {
	    A4GL_trim (s);
	    res = PyUnicode_FromString (s);
	    free (s);
	  }
      }
      break;
    }

  return res;
}

/*
 * Push a Python object onto the 4GL stack as the return value of a method.
 * Consumes nothing - the caller still owns its reference.
 *
 * The 4GL call site decides the final type ("let x = p.eval(...)" converts
 * whatever we push to x's type), so we just push the most faithful thing we
 * can and let the runtime coerce.
 */
static void
push_python_as_4gl (PyObject *o)
{
  if (o == NULL || o == Py_None)
    {
      A4GL_push_null (DTYPE_CHAR, 1);
      return;
    }

  if (PyBool_Check (o))
    {
      A4GL_push_long (o == Py_True ? 1 : 0);
      return;
    }

  if (PyLong_Check (o))
    {
      /* Python integers are arbitrary precision - anything that will not fit
         in a long goes across as text rather than silently wrapping. */
      int overflow = 0;
      long v = PyLong_AsLongAndOverflow (o, &overflow);
      if (!overflow)
	{
	  A4GL_push_long (v);
	  return;
	}
    }
  else if (PyFloat_Check (o))
    {
      A4GL_push_double (PyFloat_AsDouble (o));
      return;
    }

  /* Strings, and the str() of anything else (lists, dicts, objects...). */
  {
    PyObject *str = PyObject_Str (o);
    const char *s = str ? PyUnicode_AsUTF8 (str) : NULL;

    if (s == NULL)
      {
	PyErr_Clear ();
	A4GL_push_null (DTYPE_CHAR, 1);
      }
    else
      {
	A4GL_push_char ((char *) s);
      }
    Py_XDECREF (str);
  }
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

static struct python_data *
get_data (long objectID)
{
  struct sObject *ptr = NULL;

  if (!ensureObject ("python", objectID, &ptr))
    {
      A4GL_exitwith ("Not an object of type python - or not initialized");
      return NULL;
    }
  return ptr->objData;
}

/*
 * Resolve a possibly dotted name ("math.pow", "os.path.join") inside this
 * object's namespace. Returns a new reference, or NULL with the Python error
 * indicator set.
 */
static PyObject *
resolve_name (struct python_data *data, const char *name)
{
  char buff[1024];
  char *part;
  char *rest;
  PyObject *cur = NULL;

  snprintf (buff, sizeof (buff), "%s", name);

  rest = buff;
  part = strsep (&rest, ".");
  if (part == NULL || *part == 0)
    {
      PyErr_SetString (PyExc_NameError, "empty name");
      return NULL;
    }

  cur = PyDict_GetItemString (data->globals, part);	/* borrowed */
  if (cur == NULL)
    {
      /* Not a global of ours - try builtins, so "len"/"str" etc. just work. */
      PyObject *builtins = PyEval_GetBuiltins ();
      if (builtins)
	cur = PyDict_GetItemString (builtins, part);
    }
  if (cur == NULL)
    {
      PyErr_Format (PyExc_NameError, "name '%s' is not defined", part);
      return NULL;
    }
  Py_INCREF (cur);

  while (rest && *rest)
    {
      PyObject *next;
      part = strsep (&rest, ".");
      if (part == NULL || *part == 0)
	break;
      next = PyObject_GetAttrString (cur, part);
      Py_DECREF (cur);
      if (next == NULL)
	return NULL;
      cur = next;
    }

  return cur;
}

/* ------------------------------------------------------------------ */
/* Methods                                                            */
/* ------------------------------------------------------------------ */

static int
python_new (long *objectID, int nParam)
{
  struct sObject *obj;
  struct python_data *data;
  PyObject *builtins;

  if (!start_interpreter ())
    {
      A4GL_push_objectID (0);
      return 1;
    }

  obj = new_object ("python");
  if (obj == NULL)
    {
      A4GL_push_objectID (0);
      return 1;
    }

  data = malloc (sizeof (struct python_data));
  if (data == NULL)
    {
      A4GL_exitwith ("Out of memory creating a python object");
      return 0;
    }
  strcpy (data->lasterror, "");

  data->globals = PyDict_New ();
  if (data->globals == NULL)
    {
      free (data);
      A4GL_exitwith ("Could not create the Python namespace");
      return 0;
    }

  /* Without __builtins__ in the globals dict, exec() and eval() cannot even
     find print() or len(). */
  builtins = PyEval_GetBuiltins ();
  if (builtins)
    PyDict_SetItemString (data->globals, "__builtins__", builtins);

  obj->objData = data;

  A4GL_push_objectID (obj->objHeapId);
  return 1;
}

static int
python_destructor (long *objectID, int nParam)
{
  struct sObject *ptr = NULL;
  struct python_data *data;

  if (!ensureObject ("python", *objectID, &ptr))
    return 0;

  data = ptr->objData;
  if (data == NULL)
    return 0;

  /* The interpreter may already have been torn down at exit - only touch
     Python objects while it is still up. */
  if (python_started && Py_IsInitialized ())
    Py_XDECREF (data->globals);

  data->globals = NULL;
  free (data);
  ptr->objData = NULL;

  return 0;
}

/* call p.run("import math") - execute statements, return nothing */
static int
python_run (long *objectID, int nParam)
{
  struct python_data *data;
  char *code;
  PyObject *res;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 1)
    {
      A4GL_exitwith ("python.run expects 1 parameter");
      return 0;
    }

  code = A4GL_char_pop ();
  if (code == NULL)
    return 0;

  res = PyRun_String (code, Py_file_input, data->globals, data->globals);
  free (code);

  if (res == NULL)
    {
      raise_to_4gl (data, "run");
      return 0;
    }

  Py_DECREF (res);
  strcpy (data->lasterror, "");
  return 0;
}

/* let x = p.eval("2**10") - evaluate one expression, return its value */
static int
python_eval (long *objectID, int nParam)
{
  struct python_data *data;
  char *code;
  PyObject *res;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 1)
    {
      A4GL_exitwith ("python.eval expects 1 parameter");
      return 0;
    }

  code = A4GL_char_pop ();
  if (code == NULL)
    return 0;

  res = PyRun_String (code, Py_eval_input, data->globals, data->globals);
  free (code);

  if (res == NULL)
    {
      raise_to_4gl (data, "eval");
      return 0;
    }

  push_python_as_4gl (res);
  Py_DECREF (res);
  strcpy (data->lasterror, "");
  return 1;
}

/*
 * let x = p.call("math.pow", 2, 10)
 *
 * First parameter is the (possibly dotted) callable, the rest are its
 * arguments. Arguments come off the 4GL stack last-first, so they are
 * collected back to front.
 */
static int
python_call (long *objectID, int nParam)
{
  struct python_data *data;
  char *name = NULL;
  int nargs;
  int i;
  PyObject *args = NULL;
  PyObject *callable = NULL;
  PyObject *res = NULL;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam < 1)
    {
      A4GL_exitwith ("python.call expects at least 1 parameter (the function name)");
      return 0;
    }

  nargs = nParam - 1;

  args = PyTuple_New (nargs);
  if (args == NULL)
    {
      A4GL_pop_args (nParam);
      A4GL_exitwith ("Out of memory building Python arguments");
      return 0;
    }

  /* Top of stack is the LAST argument, so fill the tuple backwards. */
  for (i = nargs - 1; i >= 0; i--)
    {
      PyObject *v = pop_4gl_as_python ();
      if (v == NULL)
	{
	  Py_INCREF (Py_None);
	  v = Py_None;
	}
      PyTuple_SET_ITEM (args, i, v);	/* steals the reference */
    }

  /* ...which leaves the function name, pushed first, on top. */
  name = A4GL_char_pop ();
  if (name == NULL)
    {
      Py_DECREF (args);
      A4GL_exitwith ("python.call needs a function name");
      return 0;
    }
  A4GL_trim (name);

  callable = resolve_name (data, name);
  if (callable == NULL)
    {
      free (name);
      Py_DECREF (args);
      raise_to_4gl (data, "call");
      return 0;
    }

  if (!PyCallable_Check (callable))
    {
      char buff[1100];
      snprintf (buff, sizeof (buff), "%s", name);
      free (name);
      Py_DECREF (callable);
      Py_DECREF (args);
      A4GL_set_err_txt (buff);
      A4GL_exitwith ("Python object is not callable (%s)");
      return 0;
    }
  free (name);

  res = PyObject_CallObject (callable, args);
  Py_DECREF (callable);
  Py_DECREF (args);

  if (res == NULL)
    {
      raise_to_4gl (data, "call");
      return 0;
    }

  push_python_as_4gl (res);
  Py_DECREF (res);
  strcpy (data->lasterror, "");
  return 1;
}

/* call p.set("n", 42) - bind a 4GL value to a name in the namespace */
static int
python_set (long *objectID, int nParam)
{
  struct python_data *data;
  PyObject *val;
  char *name;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 2)
    {
      A4GL_exitwith ("python.set expects 2 parameters (name, value)");
      return 0;
    }

  val = pop_4gl_as_python ();	/* value was pushed last */
  name = A4GL_char_pop ();

  if (name == NULL)
    {
      Py_XDECREF (val);
      return 0;
    }
  A4GL_trim (name);

  if (val == NULL)
    {
      Py_INCREF (Py_None);
      val = Py_None;
    }

  PyDict_SetItemString (data->globals, name, val);
  Py_DECREF (val);
  free (name);

  return 0;
}

/* let v = p.get("n") */
static int
python_get (long *objectID, int nParam)
{
  struct python_data *data;
  char *name;
  PyObject *val;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 1)
    {
      A4GL_exitwith ("python.get expects 1 parameter");
      return 0;
    }

  name = A4GL_char_pop ();
  if (name == NULL)
    return 0;
  A4GL_trim (name);

  val = PyDict_GetItemString (data->globals, name);	/* borrowed */
  free (name);

  push_python_as_4gl (val);	/* NULL becomes 4GL NULL */
  return 1;
}

/*
 * call p.addpath("/opt/myapp/py") - put a directory on sys.path.
 *
 * Worth having as a method rather than telling people to write
 * p.run("import sys; sys.path.insert(0,'...')"): the path is a 4GL value, and
 * pasting it into Python source means any quote or backslash in it changes the
 * meaning of the code. This binds it as a value instead.
 */
static int
python_addpath (long *objectID, int nParam)
{
  struct python_data *data;
  char *dir;
  PyObject *path;
  PyObject *entry;
  int already;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 1)
    {
      A4GL_exitwith ("python.addpath expects 1 parameter");
      return 0;
    }

  dir = A4GL_char_pop ();
  if (dir == NULL)
    return 0;
  A4GL_trim (dir);

  path = PySys_GetObject ("path");	/* borrowed */
  if (path == NULL || !PyList_Check (path))
    {
      free (dir);
      A4GL_exitwith ("Could not read the Python sys.path");
      return 0;
    }

  entry = PyUnicode_FromString (dir);
  free (dir);
  if (entry == NULL)
    {
      PyErr_Clear ();
      return 0;
    }

  /* Adding the same directory on every call would grow sys.path without
     bound in a loop. */
  already = PySequence_Contains (path, entry);
  if (already < 0)
    PyErr_Clear ();
  if (already <= 0)
    PyList_Insert (path, 0, entry);

  Py_DECREF (entry);
  return 0;
}

/*
 * call p.import("math")
 * call p.import("numpy","np")
 *
 * Same reasoning as addpath - the module name is data, so it should not be
 * pasted into a source string. Binding follows Python's own rules: importing
 * "os.path" leaves "os" in the namespace, so p.call("os.path.join",...) then
 * resolves the usual way.
 */
static int
python_import (long *objectID, int nParam)
{
  struct python_data *data;
  char *name = NULL;
  char *alias = NULL;
  PyObject *mod;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 1 && nParam != 2)
    {
      A4GL_exitwith ("python.import expects 1 or 2 parameters (module, alias)");
      return 0;
    }

  if (nParam == 2)
    {
      alias = A4GL_char_pop ();	/* pushed last */
      if (alias)
	A4GL_trim (alias);
    }

  name = A4GL_char_pop ();
  if (name == NULL)
    {
      if (alias)
	free (alias);
      A4GL_exitwith ("python.import needs a module name");
      return 0;
    }
  A4GL_trim (name);

  mod = PyImport_ImportModule (name);
  if (mod == NULL)
    {
      free (name);
      if (alias)
	free (alias);
      raise_to_4gl (data, "import");
      return 0;
    }

  if (alias && *alias)
    {
      PyDict_SetItemString (data->globals, alias, mod);
      Py_DECREF (mod);
    }
  else
    {
      char *dot = strchr (name, '.');
      if (dot == NULL)
	{
	  PyDict_SetItemString (data->globals, name, mod);
	  Py_DECREF (mod);
	}
      else
	{
	  /* "import os.path" binds "os", not "os.path" - match that. */
	  PyObject *top;
	  *dot = 0;
	  Py_DECREF (mod);
	  top = PyImport_ImportModule (name);
	  if (top == NULL)
	    {
	      *dot = '.';
	      free (name);
	      if (alias)
		free (alias);
	      raise_to_4gl (data, "import");
	      return 0;
	    }
	  PyDict_SetItemString (data->globals, name, top);
	  Py_DECREF (top);
	  *dot = '.';
	}
    }

  free (name);
  if (alias)
    free (alias);

  strcpy (data->lasterror, "");
  return 0;
}

/*
 * if p.available("numpy") then ... end if
 *
 * Answers "could I import this?" without importing it, without stopping the
 * program and without setting the error status - which is the whole point,
 * since a failed p.import() sets status and records lasterror. Use this to
 * make a Python package an optional dependency of a 4GL program.
 */
static int
python_available (long *objectID, int nParam)
{
  struct python_data *data;
  char *name;
  PyObject *importlib = NULL;
  PyObject *spec = NULL;
  int found = 0;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  if (nParam != 1)
    {
      A4GL_exitwith ("python.available expects 1 parameter");
      return 0;
    }

  name = A4GL_char_pop ();
  if (name == NULL)
    {
      A4GL_push_long (0);
      return 1;
    }
  A4GL_trim (name);

  importlib = PyImport_ImportModule ("importlib.util");
  if (importlib)
    {
      spec = PyObject_CallMethod (importlib, "find_spec", "s", name);
      if (spec)
	{
	  found = (spec != Py_None);
	  Py_DECREF (spec);
	}
    }

  Py_XDECREF (importlib);
  free (name);

  /* find_spec raises if a parent package is missing - that is a "no", not an
     error the 4GL program should ever see. */
  PyErr_Clear ();

  A4GL_push_long (found);
  return 1;
}

/* let e = p.lasterror() - text of the last failure, or empty */
static int
python_lasterror (long *objectID, int nParam)
{
  struct python_data *data;

  data = get_data (*objectID);
  if (data == NULL)
    return 0;

  A4GL_push_char (data->lasterror);
  return 1;
}

/* let v = p.version() */
static int
python_version (long *objectID, int nParam)
{
  if (!start_interpreter ())
    return 0;
  A4GL_push_char ((char *) Py_GetVersion ());
  return 1;
}

#else /* !HAVE_PYTHON */

/*
 * Built without an embeddable Python. We still register the type so that a
 * program using object(python) fails with an explanation rather than a bare
 * "Unable to find function :python.new".
 */
static int
python_unavailable (long *objectID, int nParam)
{
  A4GL_pop_args (nParam);
  /*A4GL_exitwith stops the program, so nothing is pushed - pushing object id
    0 here would trip the "Unable to get object details" assertion first and
    bury the message we actually want the user to see.*/
  /*Keep this on one line and as a single literal: lib/bin/mkerrors2_alt
    harvests exitwith strings straight out of the source, and it cannot see
    through C string concatenation.*/
  A4GL_exitwith ("No Python support in this build - install python3-dev and re-run configure");
  return 0;
}

#endif /* HAVE_PYTHON */

/* ------------------------------------------------------------------ */
/* Registration                                                       */
/* ------------------------------------------------------------------ */

void
add_python_support (void)
{
  static int done = 0;

  if (done)
    return;
  done++;

  A4GL_add_object_type ("python");

#if HAVE_PYTHON
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.new", (void *) python_new);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.run", (void *) python_run);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.eval", (void *) python_eval);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.call", (void *) python_call);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.import", (void *) python_import);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.addpath", (void *) python_addpath);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.available", (void *) python_available);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.set", (void *) python_set);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.get", (void *) python_get);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.lasterror", (void *) python_lasterror);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.version", (void *) python_version);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.~", (void *) python_destructor);
#else
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":python.new", (void *) python_unavailable);
#endif
}

/*
 * Code generated from 4GL calls Object_<type>() once per object type it uses,
 * to give that type a chance to register itself (see the Object_%s emitted by
 * lib/liblex/lex_esqlc/class.c for a 4GL "class"). "python" is implemented in
 * C rather than 4GL, so we have to supply that entry point ourselves or
 * "define p object(python)" fails to link.
 */
void Object_python (void);

void
Object_python (void)
{
  add_python_support ();
}

/* ================================= EOF ============================= */
