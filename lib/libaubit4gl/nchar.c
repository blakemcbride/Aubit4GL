/* wcwidth() is XSI; ask for it before anything pulls in <features.h>. */
#ifndef _XOPEN_SOURCE
#define _XOPEN_SOURCE 700
#endif

#include "a4gl_libaubit4gl_int.h"
#include <ctype.h>
#include <wchar.h>
#include <wctype.h>
#include <stdlib.h>

/*
 * NCHAR/NVCHAR support.
 *
 * Three different quantities get loosely called "length" in this code base,
 * and they only coincide for single byte data:
 *
 *   bytes      - storage occupied.                    "japanese(3 chars)" = 9
 *   characters - what 4GL sizes and indexes count.    "japanese(3 chars)" = 3
 *   columns    - what a terminal or report occupies.  "japanese(3 chars)" = 6
 *
 * An NCHAR(n) holds n *characters* in a buffer of 4n *bytes* (see
 * print_define_char() in lib/liblex/lex_esqlc/compile_c.c). Everything below
 * measures in whichever unit its name says, and nothing else.
 *
 * Decoding is done with mbrtowc() so the runtime locale decides how bytes map
 * to characters. In a single byte locale (MB_CUR_MAX == 1) every function
 * degrades to plain byte counting, which is what 8 bit installations have
 * always had. A byte that will not decode is counted as one character rather
 * than aborting, so malformed input degrades instead of losing the string.
 */

/* ---------------------------------------------------------------- */

/* Number of bytes the string occupies - its storage length. */
int
A4GL_utf8_bytes (const char *s)
{
  if (s == 0)
    return 0;
  return (int) strlen (s);
}


/* Number of characters in the string - what 4GL sizes and subscripts count. */
int
A4GL_utf8_chars (const char *s)
{
  mbstate_t st;
  size_t left;
  const char *p;
  int count = 0;

  if (s == 0)
    return 0;
  left = strlen (s);
  if (MB_CUR_MAX <= 1)
    return (int) left;

  p = s;
  memset (&st, 0, sizeof (st));
  while (left > 0)
    {
      wchar_t wc;
      size_t n = mbrtowc (&wc, p, left, &st);
      if (n == (size_t) -1 || n == (size_t) -2 || n == 0)
	{
	  /* not decodable here - count the byte and resynchronise */
	  n = 1;
	  memset (&st, 0, sizeof (st));
	}
      p += n;
      left -= n;
      count++;
    }
  return count;
}


/* Number of terminal columns the string occupies. Wide characters count 2,
 * combining marks 0 - which is why this is not the same as A4GL_utf8_chars().
 */
int
A4GL_utf8_columns (const char *s)
{
  mbstate_t st;
  size_t left;
  const char *p;
  int cols = 0;

  if (s == 0)
    return 0;
  left = strlen (s);
  if (MB_CUR_MAX <= 1)
    return (int) left;

  p = s;
  memset (&st, 0, sizeof (st));
  while (left > 0)
    {
      wchar_t wc;
      int w;
      size_t n = mbrtowc (&wc, p, left, &st);
      if (n == (size_t) -1 || n == (size_t) -2 || n == 0)
	{
	  n = 1;
	  memset (&st, 0, sizeof (st));
	  cols++;		/* undecodable - assume it prints as one */
	  p += n;
	  left -= n;
	  continue;
	}
      w = wcwidth (wc);
      if (w < 0)
	w = 1;			/* unprintable - assume one rather than lose count */
      cols += w;
      p += n;
      left -= n;
    }
  return cols;
}


/* Byte offset at which character number `nchars' starts (0 based).
 * Returns the byte length of the string if `nchars' is past the end, so the
 * result is always a safe index into the buffer.
 */
int
A4GL_utf8_offset (const char *s, int nchars)
{
  mbstate_t st;
  size_t left, len;
  const char *p;
  int count = 0;

  if (s == 0 || nchars <= 0)
    return 0;
  len = strlen (s);
  if (MB_CUR_MAX <= 1)
    return (size_t) nchars > len ? (int) len : nchars;

  p = s;
  left = len;
  memset (&st, 0, sizeof (st));
  while (left > 0 && count < nchars)
    {
      wchar_t wc;
      size_t n = mbrtowc (&wc, p, left, &st);
      if (n == (size_t) -1 || n == (size_t) -2 || n == 0)
	{
	  n = 1;
	  memset (&st, 0, sizeof (st));
	}
      p += n;
      left -= n;
      count++;
    }
  return (int) (p - s);
}

/* ---------------------------------------------------------------- */

/*
 * Pad (or truncate) to `size' CHARACTERS. The caller's buffer is 4*size bytes,
 * so there is always room for the padded result.
 *
 * Truncation lands on a character boundary: cutting at a byte offset would
 * leave a partial multi byte sequence, which is not merely the wrong string -
 * it is not decodable text at all.
 */
void
A4GL_pad_nstring (char *ptr, int size)
{
  int chars;
  int blen;

  if (ptr == 0 || size < 0)
    return;

  chars = A4GL_utf8_chars (ptr);

  if (chars > size)
    {				/* too long - cut after `size' whole characters */
      ptr[A4GL_utf8_offset (ptr, size)] = 0;
      return;
    }

  if (chars < size)
    {				/* too short - blank pad the shortfall */
      blen = (int) strlen (ptr);
      memset (&ptr[blen], ' ', (size_t) (size - chars));
      ptr[blen + (size - chars)] = 0;
    }
  /* chars == size: already exactly right, and already terminated */
}


/*
 * Keep a fixed width BYTE field from ending in the middle of a character.
 *
 * CHAR(n) is n bytes, so a value can be cut at any byte - and cutting inside a
 * UTF-8 sequence leaves a partial character which is not valid UTF-8 and which
 * nothing downstream can render: CHAR(3) holding three accented letters used to
 * keep C3 A9 C3, where that trailing C3 is half a letter.
 *
 * Back up to the last whole character and blank the bytes that frees, so the
 * field still occupies exactly `size' bytes and still holds valid UTF-8. The
 * caller must own size+1 bytes, which every CHAR(size) variable does.
 *
 * This does not make CHAR count characters - it stays a byte count, as
 * Informix defines it. It only stops the byte count from corrupting the value.
 */
void
A4GL_trim_partial_char (char *ptr, int size)
{
  int len, at, need;
  unsigned char c;

  if (ptr == 0 || size <= 0)
    return;

  len = (int) strlen (ptr);
  if (len > size)
    len = size;
  if (len == 0)
    return;

  /* Walk back to the start of the FINAL character. The partial character is
     at the end of the value, so testing the byte at the cut point is not
     enough - that byte is the terminator. */
  at = len - 1;
  while (at > 0 && ((unsigned char) ptr[at] & 0xC0) == 0x80)
    at--;

  /* How many bytes that character claims, from its lead byte. */
  c = (unsigned char) ptr[at];
  if (c < 0x80)
    need = 1;
  else if ((c & 0xE0) == 0xC0)
    need = 2;
  else if ((c & 0xF0) == 0xE0)
    need = 3;
  else if ((c & 0xF8) == 0xF0)
    need = 4;
  else
    need = 1;			/* stray continuation byte - drop it */

  if (at + need > len)		/* it does not all fit - blank it out */
    {
      memset (&ptr[at], ' ', (size_t) (size - at));
      ptr[size] = 0;
    }
}


/*
 * Pad (or truncate) to `cols' display COLUMNS - for fixed width screen
 * regions such as form fields, where the space is measured in terminal cells
 * rather than characters. A wide character that would straddle the right hand
 * edge is dropped and the leftover cell blanked, so the field never overflows
 * its region.
 */
void
A4GL_pad_nstring_columns (char *ptr, int cols)
{
  mbstate_t st;
  size_t left;
  char *p;
  int used = 0;

  if (ptr == 0 || cols < 0)
    return;
  if (MB_CUR_MAX <= 1)
    {				/* columns, characters and bytes all coincide */
      A4GL_pad_nstring (ptr, cols);
      return;
    }

  p = ptr;
  left = strlen (ptr);
  memset (&st, 0, sizeof (st));

  while (left > 0)
    {
      wchar_t wc;
      int w;
      size_t n = mbrtowc (&wc, p, left, &st);
      if (n == (size_t) -1 || n == (size_t) -2 || n == 0)
	{
	  n = 1;
	  w = 1;
	  memset (&st, 0, sizeof (st));
	}
      else
	{
	  w = wcwidth (wc);
	  if (w < 0)
	    w = 1;
	}
      if (used + w > cols)
	break;			/* will not fit in what is left */
      used += w;
      p += n;
      left -= n;
    }

  if (cols - used > 0)
    memset (p, ' ', (size_t) (cols - used));
  p[cols - used] = 0;
}


/* Length of an NCHAR in characters. */
int
nchar_strlen (char *s)
{
  return A4GL_utf8_chars (s);
}

/* ---------------------------------------------------------------- */

/*
 * Case conversion.
 *
 * toupper()/tolower() work a byte at a time, so in a UTF-8 locale they fold
 * the ASCII half of a string and pass every multi byte character through
 * untouched - "h\u00e9llo" upshifted to "H\u00e9LLO". These decode to characters and
 * use towupper()/towlower() instead.
 *
 * Case mapping can change the encoded length (in a Turkish locale 'i' upshifts
 * to a two byte 'I' with a dot). Callers hand us a bare char* with no capacity,
 * so the result is only written back when it fits within the bytes the original
 * occupied; if it would grow we fall back to the old ASCII only fold rather
 * than overrun a buffer we know nothing about.
 */
static void
a4gl_convcase (char *s, int up)
{
  mbstate_t in, out;
  size_t left, len, olen;
  const char *p;
  char *buf, *q;
  int changed = 0;
  size_t i;

  if (s == 0)
    return;
  len = strlen (s);

  if (MB_CUR_MAX <= 1 || len == 0)
    goto ascii_fold;

  buf = acl_malloc2 ((len + 1) * MB_CUR_MAX + 1);
  if (buf == 0)
    goto ascii_fold;

  q = buf;
  p = s;
  left = len;
  memset (&in, 0, sizeof (in));
  memset (&out, 0, sizeof (out));

  while (left > 0)
    {
      wchar_t wc, wc2;
      size_t n, m;

      n = mbrtowc (&wc, p, left, &in);
      if (n == (size_t) -1 || n == (size_t) -2 || n == 0)
	{			/* undecodable - pass the byte through */
	  *q++ = *p++;
	  left--;
	  memset (&in, 0, sizeof (in));
	  continue;
	}

      wc2 = up ? towupper ((wint_t) wc) : towlower ((wint_t) wc);
      if (wc2 != wc)
	changed = 1;

      m = wcrtomb (q, wc2, &out);
      if (m == (size_t) -1)
	{			/* not representable - keep the original bytes */
	  memcpy (q, p, n);
	  q += n;
	  memset (&out, 0, sizeof (out));
	}
      else
	q += m;

      p += n;
      left -= n;
    }
  *q = 0;
  olen = (size_t) (q - buf);

  if (!changed)
    {
      acl_free (buf);
      return;
    }
  if (olen <= len)
    {
      memcpy (s, buf, olen + 1);
      acl_free (buf);
      return;
    }
  acl_free (buf);
  /* grew - fall through to the byte fold, which cannot change the length */

ascii_fold:
  for (i = 0; i < len; i++)
    s[i] = up ? toupper ((unsigned char) s[i]) : tolower ((unsigned char) s[i]);
}


/* Upshift in place, honouring the locale. */
void
A4GL_utf8_upshift (char *s)
{
  a4gl_convcase (s, 1);
}

/* Downshift in place, honouring the locale. */
void
A4GL_utf8_downshift (char *s)
{
  a4gl_convcase (s, 0);
}


/* ---------------------------------------------------------------- */

/*
 * Ordering comparison for character data.
 *
 * strcmp() orders by byte, which puts every accented character after 'z'
 * because its UTF-8 lead byte is 0xC3 or above - so "elan" with an acute
 * sorts after "zebra". strcoll() orders them the way the language does.
 *
 * This is opt in via A4GL_COLLATE because it changes the result of ORDER BY,
 * SORT and every relational test in existing programs, including pure ASCII
 * ones where collation treats case and punctuation differently from bytes.
 * Ordering is collated; exact equality is preserved regardless, because two
 * strings that merely collate the same must still not compare equal.
 */
int
A4GL_str_order (const char *a, const char *b)
{
  static int use_coll = -1;

  if (use_coll == -1)
    use_coll = A4GL_isyes (acl_getenv ("A4GL_COLLATE")) ? 1 : 0;

  if (use_coll)
    {
      int c = strcoll (a, b);
      if (c)
	return c;
      /* They collate the same. Fall back to an exact comparison so two
         strings that merely sort together are still not reported as equal -
         programs rely on = being an exact match. */
    }
  return strcmp (a, b);
}
