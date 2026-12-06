using System.Globalization;
using System.Text;

namespace Aubit4GL;

/// <summary>
/// 4GL's USING operator.
///
/// The format characters are Informix's, which are not the ones most other
/// languages use. In particular <c>0</c> is NOT a digit placeholder here - it
/// is a literal - and the zero-fill character is <c>&amp;</c>. A format such as
/// "###,##0.00", which is valid in Oracle or Java, means something quite
/// different in 4GL, and the C runtime is right to treat that 0 literally.
///
///   #  digit, blank when not significant
///   &amp;  digit, zero when not significant
///   *  digit, asterisk when not significant
///   &lt;  left justify
///   -  minus sign, floats up to the first digit
///   +  sign, floats
///   $  currency symbol, floats
///   (  )  wrap a negative in parentheses
///   ,  .  separators, taken from DBFORMAT/DBMONEY
///
/// Anything else is a literal. A value too wide for its format fills the whole
/// field with asterisks, as Informix does.
/// </summary>
public static class FglUsing
{
    // Sign and currency characters occupy digit positions, not just decoration:
    // treating them otherwise makes a mask look narrower than it is and the
    // value then overflows into a field of asterisks. Parentheses are the
    // exception - they wrap a negative and never hold a digit.
    private const string DigitChars = "*&#<-+$";
    private const string FloatChars = "-+$";

    /// <summary>
    /// Formats any 4GL value with a USING mask.
    ///
    /// This is the entry point generated code reaches, because 4GL applies
    /// USING to whatever the expression happened to produce: a DATE takes a
    /// date mask, everything else takes a numeric one. Dispatching on the value
    /// rather than on a declared type is what the language actually does.
    /// </summary>
    public static string Format(object? value, string format) => value switch
    {
        null => new string(' ', VisibleWidth(format)),
        DateOnly d => FormatDate(d, format),
        DateTime dt => FormatDate(DateOnly.FromDateTime(dt), format),
        string s => Format(Fgl.AsDecimal(s), format),
        FglChar c => Format(Fgl.AsDecimal(c.ToString()), format),
        _ => Format(Fgl.AsDecimal(value), format),
    };

    /// <summary>
    /// Formats a DATE with a 4GL date mask.
    ///
    /// The mask characters are Informix's: dd and ddd for the day and its
    /// weekday name, mm and mmm for the month and its name, yy and yyyy for the
    /// year. Anything else is a literal and passes through, which is how the
    /// separators in "mm/dd/yyyy" survive.
    /// </summary>
    public static string FormatDate(DateOnly value, string format)
    {
        if (string.IsNullOrEmpty(format)) return string.Empty;

        var sb = new System.Text.StringBuilder(format.Length + 4);
        int i = 0;
        while (i < format.Length)
        {
            int run = 1;
            char c = char.ToLowerInvariant(format[i]);
            while (i + run < format.Length && char.ToLowerInvariant(format[i + run]) == c) run++;

            switch (c)
            {
                case 'd' when run >= 3:
                    sb.Append(value.DayOfWeek.ToString()[..3]);
                    break;
                case 'd':
                    sb.Append(value.Day.ToString("D2"));
                    break;
                case 'm' when run >= 3:
                    sb.Append(System.Globalization.CultureInfo.InvariantCulture
                        .DateTimeFormat.GetAbbreviatedMonthName(value.Month));
                    break;
                case 'm':
                    sb.Append(value.Month.ToString("D2"));
                    break;
                case 'y' when run >= 4:
                    sb.Append(value.Year.ToString("D4"));
                    break;
                case 'y':
                    sb.Append((value.Year % 100).ToString("D2"));
                    break;
                default:
                    sb.Append(format, i, run);
                    break;
            }
            i += run;
        }
        return sb.ToString();
    }

    /// <summary>Formats a value with a 4GL USING mask.</summary>
    public static string Format(decimal? value, string format)
    {
        if (value is null) return new string(' ', VisibleWidth(format));
        return Format(value.Value, format);
    }

    /// <summary>Formats a value with a 4GL USING mask.</summary>
    public static string Format(decimal value, string format)
    {
        if (string.IsNullOrEmpty(format)) return string.Empty;

        bool negative = value < 0;
        decimal magnitude = Math.Abs(value);

        Split(format, out string intMask, out string decMask, out bool leftJustify);
        _ = leftJustify;
        int decimals = decMask.Count(c => DigitChars.Contains(c));

        decimal rounded = FglNumber.Scale(magnitude, decimals);
        string digits = rounded.ToString(
            "F" + decimals.ToString(CultureInfo.InvariantCulture),
            CultureInfo.InvariantCulture);

        string intDigits = decimals > 0 ? digits[..digits.IndexOf('.')] : digits;
        string decDigits = decimals > 0 ? digits[(digits.IndexOf('.') + 1)..] : string.Empty;

        int intPositions = intMask.Count(c => DigitChars.Contains(c));
        if (intDigits.TrimStart('0').Length > intPositions)
            return new string('*', VisibleWidth(format));      // does not fit

        string body = RenderInt(intMask, intDigits, negative)
                    + RenderDec(decMask, decDigits);

        return ApplyParens(format, body, negative);
    }

    /// <summary>The width the mask occupies once rendered.</summary>
    public static int VisibleWidth(string format) =>
        format.Count(c => c != '<');

    private static void Split(string format, out string intMask, out string decMask,
                              out bool leftJustify)
    {
        // "<" both marks the field left-justified AND holds a digit, so it
        // must stay in the mask - stripping it leaves nothing to render into.
        leftJustify = format.Contains('<');
        string f = format;
        int dot = f.LastIndexOf('.');
        // a trailing dot with no digit positions after it is a literal
        if (dot >= 0 && f[(dot + 1)..].Any(c => DigitChars.Contains(c)))
        {
            intMask = f[..dot];
            decMask = f[dot..];
        }
        else
        {
            intMask = f;
            decMask = string.Empty;
        }
    }

    private static string RenderInt(string mask, string digits, bool negative)
    {
        var outp = new char[mask.Length];
        bool leftJustify = mask.Contains('<');

        // A zero integer part is not significant, so under # it renders as
        // nothing at all: 0 with "###" is three blanks. Only & and * put
        // anything in an insignificant position.
        string significant = digits.TrimStart('0');
        if (significant.Length == 0) significant = string.Empty;

        var positions = new List<int>();
        for (int i = 0; i < mask.Length; i++)
            if (DigitChars.Contains(mask[i])) positions.Add(i);

        // right-align the digits into the available positions
        int take = Math.Min(significant.Length, positions.Count);
        int firstUsed = positions.Count - take;

        for (int p = 0; p < positions.Count; p++)
        {
            int i = positions[p];
            outp[i] = p >= firstUsed
                ? significant[p - firstUsed]
                : Fill(mask, mask[i]);
        }

        // separators show only when a digit remains to their left
        for (int i = 0; i < mask.Length; i++)
        {
            if (DigitChars.Contains(mask[i])) continue;
            if (mask[i] == ',')
            {
                bool digitLeft = false;
                for (int j = 0; j < i; j++)
                    if (char.IsDigit(outp[j])) { digitLeft = true; break; }
                outp[i] = digitLeft ? ',' : ' ';
            }
            else
            {
                outp[i] = mask[i];
            }
        }

        string body = PlaceSign(mask, new string(outp), negative);
        // "<" asks for a left-justified field with no padding at all
        return leftJustify ? body.Trim() : body;
    }

    private static char Fill(string mask, char at)
    {
        _ = mask;
        return at switch
        {
            '&' => '0',
            '*' => '*',
            _ => ' ',
        };
    }

    /// <summary>
    /// Places the sign or currency symbol.
    ///
    /// A single sign character sits where the mask puts it, so "-##,###.##"
    /// of -1234.5 is "- 1,234.50" with the minus hard against the left edge.
    /// A RUN of them floats instead, ending up just left of the first digit -
    /// which is what "-----" or "$$$$" is for.
    /// </summary>
    private static string PlaceSign(string mask, string body, bool negative)
    {
        int start = -1, runLength = 0;
        char kind = '\0';
        for (int i = 0; i < mask.Length; i++)
        {
            if (!FloatChars.Contains(mask[i])) continue;
            kind = mask[i];
            start = i;
            runLength = 1;
            while (i + 1 < mask.Length && mask[i + 1] == kind) { runLength++; i++; }
            break;
        }
        if (start < 0) return body;

        char sign = kind switch
        {
            '-' => negative ? '-' : ' ',
            '+' => negative ? '-' : '+',
            _ => '$',
        };
        if (sign == ' ') return body;

        var chars = body.ToCharArray();
        int at;
        if (runLength == 1)
        {
            at = start;                       // fixed position
        }
        else
        {
            int first = Array.FindIndex(chars, char.IsDigit);
            at = first > 0 ? first - 1 : start;
        }
        if (at >= 0 && at < chars.Length && chars[at] == ' ') chars[at] = sign;
        return new string(chars);
    }

    private static string RenderDec(string mask, string digits)
    {
        if (mask.Length == 0) return string.Empty;
        var sb = new StringBuilder();
        int d = 0;
        foreach (char m in mask)
        {
            if (DigitChars.Contains(m))
                sb.Append(d < digits.Length ? digits[d++] : Fill(mask, m));
            else if (m == '.')
                sb.Append('.');
            else
                sb.Append(m);
        }
        return sb.ToString();
    }

    private static string ApplyParens(string format, string body, bool negative)
    {
        if (!format.Contains('(') || !format.Contains(')')) return body;
        return negative ? body : body.Replace('(', ' ').Replace(')', ' ');
    }
}
