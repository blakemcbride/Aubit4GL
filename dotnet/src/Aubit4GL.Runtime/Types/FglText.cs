using System.Globalization;
using System.Text;

namespace Aubit4GL;

/// <summary>
/// UTF-8 measurement. Bytes, characters and display columns are three
/// different quantities and coincide only for ASCII; conflating them is the
/// single most common source of multi-byte bugs.
///
/// Only <see cref="Bytes"/> is about storage. 4GL widths are counted in
/// characters and screen layout is counted in columns.
/// </summary>
public static class Utf8
{
    /// <summary>
    /// Storage length in bytes. Needed for database column sizing and for
    /// talking to the C runtime, never for a 4GL CHAR width.
    /// </summary>
    public static int Bytes(string s) => Encoding.UTF8.GetByteCount(s);

    /// <summary>Length in characters - what 4GL widths, sizes and subscripts count.</summary>
    public static int Chars(string s)
    {
        int n = 0;
        for (int i = 0; i < s.Length; i += char.IsSurrogatePair(s, i) ? 2 : 1) n++;
        return n;
    }

    /// <summary>
    /// Terminal display width. Combining marks occupy no column; East Asian
    /// wide and fullwidth forms occupy two. The .NET counterpart of wcwidth(),
    /// and what screen layout must use.
    /// </summary>
    public static int Columns(string s)
    {
        int w = 0;
        for (int i = 0; i < s.Length;)
        {
            int len = char.IsSurrogatePair(s, i) ? 2 : 1;
            w += ColumnsOf(char.ConvertToUtf32(s, i), CharUnicodeInfo.GetUnicodeCategory(s, i));
            i += len;
        }
        return w;
    }

    private static int ColumnsOf(int cp, UnicodeCategory cat)
    {
        if (cp == 0) return 0;
        if (cat is UnicodeCategory.NonSpacingMark or UnicodeCategory.EnclosingMark
                or UnicodeCategory.SpacingCombiningMark or UnicodeCategory.Format
                or UnicodeCategory.Control) return 0;
        return IsWide(cp) ? 2 : 1;
    }

    private static bool IsWide(int cp) =>
        (cp >= 0x1100 && cp <= 0x115F) ||                  // Hangul Jamo init.
        (cp >= 0x2E80 && cp <= 0xA4CF && cp != 0x303F) ||  // CJK Radicals .. Yi
        (cp >= 0xAC00 && cp <= 0xD7A3) ||                  // Hangul Syllables
        (cp >= 0xF900 && cp <= 0xFAFF) ||                  // CJK Compat. Ideographs
        (cp >= 0xFE30 && cp <= 0xFE6F) ||                  // CJK Compat. Forms
        (cp >= 0xFF00 && cp <= 0xFF60) ||                  // Fullwidth Forms
        (cp >= 0xFFE0 && cp <= 0xFFE6) ||
        (cp >= 0x1F300 && cp <= 0x1F64F) ||                // emoji
        (cp >= 0x1F900 && cp <= 0x1F9FF) ||
        (cp >= 0x20000 && cp <= 0x3FFFD);                  // CJK Ext. B+

    /// <summary>
    /// Longest prefix of <paramref name="s"/> that fits in <paramref name="chars"/>
    /// characters. Because the budget is in characters, a character can never be
    /// cut in half - which is what the C runtime currently does to CHAR(n),
    /// leaving a partial UTF-8 sequence in the field.
    /// </summary>
    public static string Truncate(string s, int chars)
    {
        if (chars <= 0) return string.Empty;
        int n = 0;
        for (int i = 0; i < s.Length;)
        {
            if (n == chars) return s[..i];
            i += char.IsSurrogatePair(s, i) ? 2 : 1;
            n++;
        }
        return s;
    }
}
