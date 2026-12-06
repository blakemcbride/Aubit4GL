#include "a4gl_lib_lex_fgl_int.h"
#ifndef lint
	static char const module_id[] =
		"$Id: bad_idents.c,v 1.1.1.1 2007/08/16 10:39:59 aubitv2 Exp $";
#endif

char *reserved_words_in_c[] = {

#ifdef _cplusplus

#endif
  0
};

int
LEXLIB_A4GL_bad_identifiers (char *s)
{
  int a;
  for (a = 0; reserved_words_in_c[a]; a++)
    {
      if (strcasecmp (s, reserved_words_in_c[a]) == 0)
	return 1;
    }
  return 0;
}

/* C# keywords a 4GL name can collide with.
 *
 * A 4GL variable is emitted with an L_/M_/G_ prefix and so cannot collide, but
 * a record field keeps the name the schema gave it - and "ref", "out", "in",
 * "object", "lock", "event" and friends are ordinary column names. C# escapes
 * such a name with a leading @, which keeps the name itself intact and reads
 * back as the same identifier, so that is emitted rather than rejecting the
 * program the way the C back end does for its own reserved words.
 *
 * The comparison is case sensitive because C# keywords are: a column called
 * REF needs no escape, and escaping it anyway would be harmless but noisy.
 */
static const char *cs_keywords[] = {
  "abstract", "as", "base", "bool", "break", "byte", "case", "catch",
  "char", "checked", "class", "const", "continue", "decimal", "default",
  "delegate", "do", "double", "else", "enum", "event", "explicit", "extern",
  "false", "finally", "fixed", "float", "for", "foreach", "goto", "if",
  "implicit", "in", "int", "interface", "internal", "is", "lock", "long",
  "namespace", "new", "null", "object", "operator", "out", "override",
  "params", "private", "protected", "public", "readonly", "ref", "return",
  "sbyte", "sealed", "short", "sizeof", "stackalloc", "static", "string",
  "struct", "switch", "this", "throw", "true", "try", "typeof", "uint",
  "ulong", "unchecked", "unsafe", "ushort", "using", "virtual", "void",
  "volatile", "while",
  0
};

/**
 * The C# spelling of a 4GL identifier, escaped if it is a keyword.
 *
 * Returns one of a small rotation of buffers so that several calls can appear
 * as arguments to the same printf without treading on each other.
 */
char *
LEXLIB_A4GL_cs_identifier (const char *s)
{
  static char bufs[8][256];
  static int next = 0;
  char *out;
  int a;

  out = bufs[next];
  next = (next + 1) % 8;

  if (s == 0)
    {
      out[0] = 0;
      return out;
    }

  for (a = 0; cs_keywords[a]; a++)
    {
      if (strcmp (s, cs_keywords[a]) == 0)
	{
	  snprintf (out, sizeof (bufs[0]), "@%s", s);
	  return out;
	}
    }

  snprintf (out, sizeof (bufs[0]), "%s", s);
  return out;
}

/**
 * The C# spelling of a declaration written as "type name".
 *
 * The declaration sites build the type and the name into one string before
 * emitting it, so the identifier to escape is the last whitespace-separated
 * token rather than the whole thing. Anything with no name to find is returned
 * unchanged.
 */
char *
LEXLIB_A4GL_cs_declaration (const char *s)
{
  static char bufs[4][512];
  static int next = 0;
  char *out;
  const char *name;
  size_t head;

  out = bufs[next];
  next = (next + 1) % 4;

  if (s == 0)
    {
      out[0] = 0;
      return out;
    }

  name = strrchr (s, ' ');
  if (name == 0)
    {
      snprintf (out, sizeof (bufs[0]), "%s", LEXLIB_A4GL_cs_identifier (s));
      return out;
    }
  name++;
  head = (size_t) (name - s);
  if (head >= sizeof (bufs[0]))
    {
      snprintf (out, sizeof (bufs[0]), "%s", s);
      return out;
    }

  memcpy (out, s, head);
  out[head] = 0;
  snprintf (out + head, sizeof (bufs[0]) - head, "%s",
	    LEXLIB_A4GL_cs_identifier (name));
  return out;
}
