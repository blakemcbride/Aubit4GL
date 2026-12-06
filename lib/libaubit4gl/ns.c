#include "a4gl_libaubit4gl_int.h"

/*
 * htonl/ntohl are 32 bit. These wrappers take and return a long, which is 64
 * bit on LP64, and the conversion back matters: ntohl yields a uint32_t, so
 * assigning it straight to a long ZERO extends. Every negative value written
 * through the PACKED packer therefore came back as a large positive number -
 * -1 read back as 4294967295. On the 32 bit machines this was written for,
 * long was 32 bits and the plain return was correct.
 *
 * Casting through int32_t sign extends instead. The bytes on disk are
 * unchanged for values that fit in 32 bits, and readers only ever look at the
 * low 32 bits, so existing .dat files still read correctly.
 *
 * The wire format is 32 bits wide: values outside int32 range do not survive,
 * which is a property of the format rather than of these functions.
 */
long
a4gl_htonl (long x)
{
  return (int32_t) htonl ((uint32_t) x);
}

long
a4gl_ntohl (long x)
{
  return (int32_t) ntohl ((uint32_t) x);
}


short
a4gl_htons (long x)
{
  return htons (x);
}

short
a4gl_ntohs (long x)
{
  return ntohs (x);
}

long
win_htonl (long x)
{
  A4GL_assertion (1, "Not implemented");
  return 0;
}

long
win_ntohl (long x)
{
  A4GL_assertion (1, "Not implemented");
  return 0;
}

short
win_htons (short x)
{
  char buff[2];
  char buff2[2];
  memcpy (buff, &x, 2);
  buff2[0] = buff[1];
  buff2[1] = buff[0];
  memcpy (&x, buff2, 2);
  return x;
}


short
win_ntohs (short x)
{
  char buff[2];
  char buff2[2];
  memcpy (buff, &x, 2);
  buff2[0] = buff[1];
  buff2[1] = buff[0];
  memcpy (&x, buff2, 2);
  return (x);
}
