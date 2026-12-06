using System.Globalization;

namespace Aubit4GL;

/// <summary>
/// The 4GL builtin functions and operators that generated code calls.
///
/// Behaviour here was checked against the C runtime rather than assumed - the
/// substring bounds and the day numbering in particular are easy to get wrong
/// by one, and wrong by one is silent.
/// </summary>
public static partial class Fgl
{
    /// <summary>
    /// 4GL LENGTH(): characters, with trailing blanks excluded. LENGTH of a
    /// CHAR(20) holding "Hello World" is 11, and LENGTH("   ") is 0.
    /// </summary>
    public static int Length(string? s) =>
        s is null ? 0 : Utf8.Chars(s.TrimEnd(' '));

    /// <summary>4GL LENGTH() on a fixed-width value.</summary>
    public static int Length(FglChar c) => c.Length;

    /// <summary>
    /// 4GL's CLIPPED operator: the value with trailing blanks removed. NULL
    /// clips to the empty string, as DISPLAY renders it.
    /// </summary>
    public static string Clipped(string? s) => s?.TrimEnd(' ') ?? string.Empty;

    /// <summary>4GL's CLIPPED operator on a fixed-width value.</summary>
    public static string Clipped(FglChar c) => c.Trimmed ?? string.Empty;

    /// <summary>
    /// Pads or truncates to a CHAR(n)'s declared width.
    ///
    /// Generated code wraps every assignment to a CHAR in this, because a 4GL
    /// CHAR is fixed width and blank padded: after LET c = "hello" on a
    /// CHAR(10), c holds "hello     " and DISPLAY shows all ten columns.
    /// Truncation stops on a character boundary, so a multi-byte character is
    /// never cut in half.
    ///
    /// NULL stays NULL rather than becoming blanks - 4GL distinguishes them.
    /// </summary>
    public static string? Pad(string? value, int width)
    {
        if (value is null) return null;
        if (width <= 0) return string.Empty;

        int chars = Utf8.Chars(value);
        if (chars > width) return Utf8.Truncate(value, width);
        return chars < width ? value + new string(' ', width - chars) : value;
    }

    /// <summary>4GL UPSHIFT().</summary>
    public static string Upshift(string? s) => s?.ToUpperInvariant() ?? string.Empty;

    /// <summary>4GL DOWNSHIFT().</summary>
    public static string Downshift(string? s) => s?.ToLowerInvariant() ?? string.Empty;

    /// <summary>4GL ORD(): the code of the first character, or 0 when empty.</summary>
    public static int Ord(string? s) =>
        string.IsNullOrEmpty(s) ? 0 : char.ConvertToUtf32(s, 0);

    /// <summary>4GL ASCII: the character with the given code.</summary>
    public static string Ascii(int code) =>
        code is >= 0 and <= 0x10FFFF ? char.ConvertFromUtf32(code) : string.Empty;

    /// <summary>
    /// 4GL's substring operator, s[from,to].
    ///
    /// Both bounds are 1-based and INCLUSIVE, so "Hello World"[1,5] is "Hello"
    /// and [7,11] is "World" - not C#'s zero-based, exclusive-end convention.
    /// Bounds outside the string are clamped rather than throwing, matching
    /// what the C runtime does with an over-long subscript.
    /// </summary>
    public static string Substring(string? s, int from, int to)
    {
        if (string.IsNullOrEmpty(s)) return string.Empty;
        int len = Utf8.Chars(s);
        if (from < 1) from = 1;
        if (to > len) to = len;
        if (to < from) return string.Empty;

        // step in characters, not UTF-16 units, so a surrogate pair counts once
        int start = CharOffset(s, from - 1);
        int end = CharOffset(s, to);
        return s[start..end];
    }

    /// <summary>4GL's substring operator on a fixed-width value.</summary>
    public static string Substring(FglChar c, int from, int to) =>
        Substring(c.Value, from, to);

    private static int CharOffset(string s, int chars)
    {
        int i = 0, n = 0;
        while (i < s.Length && n < chars)
        {
            i += char.IsSurrogatePair(s, i) ? 2 : 1;
            n++;
        }
        return i;
    }

    /// <summary>
    /// 4GL WEEKDAY(): 0 is Sunday through 6 is Saturday. Verified against the
    /// C runtime, which gives 4 for 29 February 2024 - a Thursday.
    /// </summary>
    public static int? Weekday(object? value) => (int?)DatePartOf(value)?.DayOfWeek;

    /// <summary>
    /// Compares two CHAR values the way 4GL does, returning 1 or 0.
    ///
    /// Generated code calls this wherever either side of a comparison is a
    /// string. Two rules matter: trailing blanks are not significant, so a
    /// CHAR(10) holding "abc" equals the literal "abc"; and a comparison
    /// involving NULL is false, never true - including NULL against NULL.
    /// </summary>
    /// <param name="left">Left operand.</param>
    /// <param name="right">Right operand.</param>
    /// <param name="op">One of "=", "&lt;", "&gt;", "&lt;=", "&gt;=", "!=".</param>
    /// <summary>
    /// Compares where at least one side is not a string - most often a DATE
    /// against a literal such as "01/01/1901".
    ///
    /// Such a comparison must be made in the temporal type, not in text: as
    /// strings "01/01/1901" sorts before "12/31/1900", which is the wrong way
    /// round. When neither side is temporal both are rendered and compared as
    /// strings, which is what the string overload would have done anyway.
    /// </summary>
    public static FglBool CompareString(object? left, object? right, string op)
    {
        if (left is null || right is null) return FglBool.False;

        // A DATE or DATETIME on either side makes it a temporal comparison,
        // and the other side is read as that type.
        if (left is DateOnly || right is DateOnly ||
            left is FglDateTime || right is FglDateTime ||
            left is DateTime || right is DateTime)
        {
            DateTime? l = AsDateTimeValue(left), r = AsDateTimeValue(right);
            if (l is null || r is null) return FglBool.False;
            return CompareOrdering(l.Value.CompareTo(r.Value), op);
        }

        return CompareString(Fgl.AsString(left), Fgl.AsString(right), op);
    }

    /// <summary>Reads any of the date-ish representations as a DateTime.</summary>
    private static DateTime? AsDateTimeValue(object? v) => v switch
    {
        null => null,
        DateOnly d => d.ToDateTime(TimeOnly.MinValue),
        DateTime dt => dt,
        FglDateTime f => f.Value,
        _ => Fgl.AsDate(v) is DateOnly p ? p.ToDateTime(TimeOnly.MinValue) : null,
    };

    /// <summary>Applies a 4GL comparison operator to a CompareTo result.</summary>
    private static FglBool CompareOrdering(int c, string op) => op switch
    {
        "=" or "==" => c == 0,
        "!=" or "<>" => c != 0,
        "<" => c < 0,
        ">" => c > 0,
        "<=" => c <= 0,
        ">=" => c >= 0,
        _ => throw new ArgumentException($"Unknown comparison operator '{op}'.", nameof(op)),
    };

    public static FglBool CompareString(string? left, string? right, string op)
    {
        // NULL compares false against everything, itself included.
        if (left is null || right is null) return FglBool.False;

        int c = string.CompareOrdinal(left.TrimEnd(' '), right.TrimEnd(' '));
        bool result = op switch
        {
            "=" or "==" => c == 0,
            "!=" or "<>" => c != 0,
            "<" => c < 0,
            ">" => c > 0,
            "<=" => c <= 0,
            ">=" => c >= 0,
            _ => throw new ArgumentException($"Unknown comparison operator '{op}'.", nameof(op)),
        };
        return result;
    }

    /// <summary>
    /// Rounds a value to a DECIMAL(p,s)'s declared scale, which generated code
    /// wraps around every assignment to one.
    ///
    /// This is what makes a DECIMAL(10,2) hold 2.50 rather than 2.5: C#'s
    /// decimal keeps the trailing zero, so DISPLAY shows both decimal places
    /// as 4GL does. Rounding is half away from zero, matching the C runtime.
    /// </summary>
    public static decimal? Scale(decimal? value, int precision, int scale)
    {
        if (value is null) return null;
        decimal rounded = FglNumber.Scale(value.Value, precision, scale);

        // Math.Round reduces the scale but never extends it, so 2.5 rounded to
        // two places is still 2.5 and DISPLAY would show one decimal where 4GL
        // shows two. Re-reading it at the exact scale forces the trailing
        // zeros, which C#'s decimal then carries with the value.
        return decimal.Parse(
            rounded.ToString("F" + scale.ToString(CultureInfo.InvariantCulture),
                             CultureInfo.InvariantCulture),
            CultureInfo.InvariantCulture);
    }

    /// <summary>Rounds to a DECIMAL(p,s)'s scale.</summary>
    public static decimal? Scale(double? value, int precision, int scale) =>
        value is null ? null : FglNumber.Scale((decimal)value.Value, precision, scale);

    /// <summary>Rounds to a DECIMAL(p,s)'s scale.</summary>
    public static decimal? Scale(int? value, int precision, int scale) =>
        value is null ? null : FglNumber.Scale(value.Value, precision, scale);

    /// <summary>Rounds to a DECIMAL(p,s)'s scale.</summary>
    public static decimal? Scale(long? value, int precision, int scale) =>
        value is null ? null : FglNumber.Scale(value.Value, precision, scale);

    /// <summary>
    /// Renders a value at its declared DISPLAY width.
    ///
    /// 4GL gives every type a display width - an INTEGER 11 columns, a
    /// SMALLINT 6, an INT8 20, a FLOAT 14, a DATE 10, a DECIMAL its precision
    /// plus two, and a CHAR its own width. None of that survives the map to a
    /// C# type, and a NULL survives least of all: a boxed null carries no type
    /// at all, yet 4GL still prints it as a field of blanks. So the generator
    /// passes the width, which it knows from the declaration.
    ///
    /// Numbers are right-aligned and text is left-aligned, as 4GL does.
    /// </summary>
    public static string Disp(object? value, int width)
    {
        if (value is null) return new string(' ', Math.Max(0, width));

        // A FLOAT prints with two decimals even when it holds a whole number:
        // the C runtime shows 123 as "123.00". That is a display rule, not a
        // conversion rule, so it lives here rather than in AsString.
        string text = value switch
        {
            double d => d.ToString("0.00", Inv),
            float f => f.ToString("0.00", Inv),
            _ => AsString(value) ?? string.Empty,
        };
        bool leftAlign = value is string or FglChar;
        if (text.Length >= width) return text;
        return leftAlign ? text.PadRight(width) : text.PadLeft(width);
    }

        /// <summary>
    /// 4GL MATCHES.
    ///
    /// The pattern language is Informix's, not a regular expression: * matches
    /// any run of characters, ? matches exactly one, and [abc] or [a-z] matches
    /// a set, which [^...] negates. A backslash escapes the next character.
    /// Trailing blanks do not count, the same as they do not in a comparison.
    /// </summary>
    public static FglBool Matches(object? value, object? pattern)
    {
        string? text = AsString(value);
        string? pat = AsString(pattern);
        if (text is null || pat is null) return FglBool.False;
        return new FglBool(MatchesFrom(text.TrimEnd(' '), 0, pat.TrimEnd(' '), 0));
    }

    /// <summary>
    /// Matches the rest of a pattern against the rest of the text.
    ///
    /// Recursive rather than compiled: 4GL patterns are short, they are usually
    /// literals with one star, and matching them this way is easier to see the
    /// correctness of than a translation into another pattern language.
    /// </summary>
    private static bool MatchesFrom(string text, int t, string pat, int p)
    {
        while (p < pat.Length)
        {
            char pc = pat[p];

            if (pc == '*')
            {
                // Try the shortest match first and lengthen, so that a trailing
                // star can also match nothing at all.
                for (int skip = t; skip <= text.Length; skip++)
                {
                    if (MatchesFrom(text, skip, pat, p + 1)) return true;
                }
                return false;
            }

            if (t >= text.Length) return false;

            switch (pc)
            {
                case '?':
                    t++; p++;
                    continue;

                case '[':
                    {
                        int end = pat.IndexOf(']', p + 1);
                        if (end < 0) return false;
                        if (!InSet(text[t], pat[(p + 1)..end])) return false;
                        t++; p = end + 1;
                        continue;
                    }

                case '\\' when p + 1 < pat.Length:
                    if (text[t] != pat[p + 1]) return false;
                    t++; p += 2;
                    continue;

                default:
                    if (text[t] != pc) return false;
                    t++; p++;
                    continue;
            }
        }
        return t == text.Length;
    }

    /// <summary>Whether a character is in a [...] set, honouring ranges and ^.</summary>
    private static bool InSet(char c, string set)
    {
        bool negate = set.StartsWith('^');
        if (negate) set = set[1..];

        bool hit = false;
        for (int i = 0; i < set.Length; i++)
        {
            if (i + 2 < set.Length && set[i + 1] == '-')
            {
                if (c >= set[i] && c <= set[i + 2]) hit = true;
                i += 2;
            }
            else if (set[i] == c) hit = true;
        }
        return hit != negate;
    }

    /// <summary>
    /// Renders a MONEY value at its declared display width.
    ///
    /// MONEY and DECIMAL are the same type at runtime; the difference is that
    /// a MONEY carries its currency symbol when displayed. The symbol comes
    /// from DBMONEY, whose default is "$" - and DBMONEY can put it after the
    /// number instead, which is what a trailing symbol in the setting means.
    /// </summary>
    public static string DispMoney(object? value, int width)
    {
        if (value is null) return new string(' ', Math.Max(0, width));

        decimal? d = AsDecimal(value);
        if (d is null) return new string(' ', Math.Max(0, width));

        string setting = Environment.GetEnvironmentVariable("DBMONEY") ?? "$";
        string symbol = setting;
        string decimalPoint = ".";
        bool trailing = false;

        // DBMONEY is a currency symbol with an optional decimal separator, and
        // the symbol may come before or after: "$," "DM." or ",DM".
        if (setting.Length > 0)
        {
            int i = setting.IndexOfAny(['.', ',']);
            if (i == 0)
            {
                decimalPoint = setting[0].ToString();
                symbol = setting[1..];
                trailing = true;
            }
            else if (i > 0)
            {
                symbol = setting[..i];
                decimalPoint = setting[i].ToString();
            }
        }

        string text = d.Value.ToString("0.00", Inv).Replace(".", decimalPoint);
        text = trailing ? text + symbol : symbol + text;

        // The declared width covers the number; the currency symbol is extra,
        // so a MONEY(10,2) shows in 13 columns where a DECIMAL(10,2) shows in
        // 12. That is what the C runtime does.
        int field = width + symbol.Length;
        return text.Length >= field ? text : text.PadLeft(field);
    }

    /// <summary>
    /// 4GL division.
    ///
    /// Division in 4GL never truncates: 7/2 is 3.5 whatever the operands were
    /// declared as, and it is the assignment afterwards that rounds or
    /// truncates. C# truncates at the division itself when both sides are
    /// integers, so this promotes first.
    ///
    /// Division by zero yields NULL rather than throwing, which is what the
    /// C runtime does - a 4GL program tests the result, it does not catch
    /// anything.
    /// </summary>
    public static decimal? Divide(object? left, object? right)
    {
        decimal? a = AsDecimal(left);
        decimal? b = AsDecimal(right);
        if (a is null || b is null || b.Value == 0m) return null;
        return a.Value / b.Value;
    }

    /// <summary>
    /// 4GL division where either side is a FLOAT.
    ///
    /// decimal cannot hold what a FLOAT can, so a division involving one stays
    /// in double rather than narrowing and overflowing on the way through.
    /// </summary>
    public static double? DivideFloat(object? left, object? right)
    {
        double? a = AsFloat(left);
        double? b = AsFloat(right);
        if (a is null || b is null || b.Value == 0d) return null;
        return a.Value / b.Value;
    }

    /// <summary>4GL NOT MATCHES.</summary>
    public static FglBool NotMatches(object? value, object? pattern) =>
        new(!Matches(value, pattern));

    /// <summary>
    /// 4GL CURRENT.
    ///
    /// Bare, it means YEAR TO FRACTION(3). With a qualifier the generator
    /// passes the clause as written - "CURRENT YEAR TO FRACTION(4)" - and the
    /// units are read back out of it, because a DATETIME's precision is part
    /// of its type and CURRENT has to produce the declared one.
    /// </summary>
    public static FglDateTime Current(object? qualifier = null)
    {
        string q = (AsString(qualifier) ?? string.Empty).ToUpperInvariant();

        static FglTimeUnit Unit(string word, FglTimeUnit fallback) => word switch
        {
            "YEAR" => FglTimeUnit.Year,
            "MONTH" => FglTimeUnit.Month,
            "DAY" => FglTimeUnit.Day,
            "HOUR" => FglTimeUnit.Hour,
            "MINUTE" => FglTimeUnit.Minute,
            "SECOND" => FglTimeUnit.Second,
            "FRACTION(1)" => FglTimeUnit.Fraction1,
            "FRACTION(2)" => FglTimeUnit.Fraction2,
            "FRACTION(3)" or "FRACTION" => FglTimeUnit.Fraction3,
            "FRACTION(4)" => FglTimeUnit.Fraction4,
            "FRACTION(5)" => FglTimeUnit.Fraction5,
            _ => fallback,
        };

        string[] parts = q.Replace("CURRENT", " ")
                          .Split([' ', '\t'], StringSplitOptions.RemoveEmptyEntries);
        int to = Array.FindIndex(parts, w => w == "TO");
        FglTimeUnit from = parts.Length > 0 ? Unit(parts[0], FglTimeUnit.Year) : FglTimeUnit.Year;
        FglTimeUnit end = to >= 0 && to + 1 < parts.Length
            ? Unit(parts[to + 1], FglTimeUnit.Fraction3)
            : FglTimeUnit.Fraction3;

        return new FglDateTime(DateTime.Now, from, end);
    }

    /// <summary>4GL IS NOT NULL.</summary>
    public static bool IsNotNull(object? value) => !IsNull(value);

/// <summary>
    /// 4GL's IS NULL test.
    ///
    /// Takes object so it answers for any 4GL type: a nullable value type
    /// boxes to null when it has no value, and a string is null in its own
    /// right. Note that an empty or all-blank CHAR is NOT null - 4GL keeps
    /// those distinct.
    /// </summary>
    public static bool IsNull(object? value) => value is null;

    // DAY, MONTH and YEAR take object? and give back int? so that a NULL date
    // yields NULL rather than throwing: 4GL propagates the null and the program
    // tests it afterwards. They also accept a DATETIME, which 4GL allows.

    /// <summary>4GL DAY().</summary>
    public static int? Day(object? value) => DatePartOf(value)?.Day;

    /// <summary>4GL MONTH().</summary>
    public static int? Month(object? value) => DatePartOf(value)?.Month;

    /// <summary>4GL YEAR().</summary>
    public static int? Year(object? value) => DatePartOf(value)?.Year;

    /// <summary>Reads a DATE or DATETIME as a date, or null if it is neither.</summary>
    private static DateOnly? DatePartOf(object? value) => value switch
    {
        null => null,
        DateOnly d => d,
        DateTime dt => DateOnly.FromDateTime(dt),
        FglDateTime f => DateOnly.FromDateTime(f.Value),
        _ => AsDate(value),
    };

    // 4GL "n UNITS <field>" - a single-field INTERVAL of n of that unit. The
    // qualifier spans one field, which is what makes "1 UNITS MONTH" print as
    // "1" and not "0-01".

    /// <summary>4GL n UNITS YEAR.</summary>
    public static FglInterval? UnitsYear(object? n) =>
        AsInt(n) is int v ? new FglInterval(v * 12,
            new FglIntervalQualifier(FglTimeUnit.Year, FglTimeUnit.Year)) : null;

    /// <summary>4GL n UNITS MONTH.</summary>
    public static FglInterval? UnitsMonth(object? n) =>
        AsInt(n) is int v ? new FglInterval(v,
            new FglIntervalQualifier(FglTimeUnit.Month, FglTimeUnit.Month)) : null;

    /// <summary>4GL n UNITS DAY.</summary>
    public static FglInterval? UnitsDay(object? n) =>
        AsInt(n) is int v ? new FglInterval(v * TimeSpan.TicksPerDay,
            new FglIntervalQualifier(FglTimeUnit.Day, FglTimeUnit.Day)) : null;

    /// <summary>4GL n UNITS HOUR.</summary>
    public static FglInterval? UnitsHour(object? n) =>
        AsInt(n) is int v ? new FglInterval(v * TimeSpan.TicksPerHour,
            new FglIntervalQualifier(FglTimeUnit.Hour, FglTimeUnit.Hour)) : null;

    /// <summary>4GL n UNITS MINUTE.</summary>
    public static FglInterval? UnitsMinute(object? n) =>
        AsInt(n) is int v ? new FglInterval(v * TimeSpan.TicksPerMinute,
            new FglIntervalQualifier(FglTimeUnit.Minute, FglTimeUnit.Minute)) : null;

    /// <summary>4GL n UNITS SECOND.</summary>
    public static FglInterval? UnitsSecond(object? n) =>
        AsInt(n) is int v ? new FglInterval(v * TimeSpan.TicksPerSecond,
            new FglIntervalQualifier(FglTimeUnit.Second, FglTimeUnit.Second)) : null;

    /// <summary>
    /// 4GL FGL_KEYVAL - the numeric code for a key name.
    ///
    /// The numbering is Aubit's own, taken from A4GL_net_keyval and the
    /// A4GLKEY_ constants in incl/a4gl_libaubit4gl.h, so a program comparing
    /// this against FGL_LASTKEY sees the same values as under the C runtime.
    /// An unrecognised name gives 0, which is what such a comparison expects
    /// rather than an exception.
    /// </summary>
    public static int KeyVal(object? name)
    {
        string k = (AsString(name) ?? string.Empty).Trim().ToUpperInvariant();
        if (k.Length == 0) return 0;
        if (k.Length == 1) return k[0];         // a literal character key

        switch (k)
        {
            case "INTERRUPT": return -1;
            case "ACCEPT": return -2;
            case "UP": return 2000;
            case "DOWN": return 2001;
            case "LEFT": return 2002;
            case "RIGHT": return 2003;
            case "PGDN": return 2005;
            case "PGUP": return 2006;
            case "INS": return 0xff08;
            case "DEL": return 0xff09;
            case "HOME": return 0xff0a;
            case "END": return 0xff0b;
            case "BACKSPACE": return 8;
            case "TAB": return 9;
            case "RETURN": return 13;
            case "ESCAPE": return 27;
        }

        // Function keys are 3000 upwards, F1 first.
        if (k[0] == 'F' && int.TryParse(k[1..], out int n) && n > 0)
            return 3000 + n - 1;

        // Control keys are written CTRL-x, and are the letter's position.
        if (k.Length == 2 && k[0] == '^' && k[1] >= 'A' && k[1] <= 'Z')
            return k[1] - 'A' + 1;

        return 0;
    }

    /// <summary>
    /// 4GL's ** operator - raises a number to a power.
    ///
    /// The result is a FLOAT, as it is in 4GL: 2 ** 0.5 is not an integer, and
    /// making the result depend on whether the exponent happened to be whole
    /// would be worse than always widening. A NULL operand gives NULL.
    /// </summary>
    public static double? Pow(object? value, object? exponent)
    {
        decimal? b = ToDecimal(value), e = ToDecimal(exponent);
        if (b is null || e is null) return null;
        return Math.Pow((double) b.Value, (double) e.Value);
    }

    /// <summary>
    /// 4GL DATE plus or minus a whole number - moves the date by that many days.
    ///
    /// A DATE is a day count in 4GL (day 0 is 31 December 1899), so adding an
    /// integer adds days. C# has no operator for DateOnly against an int, so
    /// the generator emits this instead of writing the arithmetic inline.
    /// </summary>
    public static DateOnly? DateAdd(object? date, object? days)
    {
        DateOnly? d = AsDate(date);
        int? n = AsInt(days);
        if (d is null || n is null) return null;
        try { return d.Value.AddDays(n.Value); }
        catch (ArgumentOutOfRangeException) { return null; }
    }

    /// <summary>
    /// 4GL DATE minus DATE - the number of days between them.
    /// </summary>
    public static int? DateDiff(object? left, object? right)
    {
        DateOnly? a = AsDate(left), b = AsDate(right);
        if (a is null || b is null) return null;
        return a.Value.DayNumber - b.Value.DayNumber;
    }

    /// <summary>4GL MDY(): builds a date from month, day and year.</summary>
    public static DateOnly? Mdy(object? month, object? day, object? year)
    {
        int? m = AsInt(month), d = AsInt(day), y = AsInt(year);
        if (m is null || d is null || y is null) return null;
        // An out-of-range date is NULL rather than an exception: 4GL hands the
        // null back and the program tests it, as it does for any other NULL.
        try { return new DateOnly(y.Value, m.Value, d.Value); }
        catch (ArgumentOutOfRangeException) { return null; }
    }

    /// <summary>
    /// 4GL TODAY. Taken from the local clock, as the C runtime does.
    /// </summary>
    public static DateOnly Today => DateOnly.FromDateTime(DateTime.Now);

    /// <summary>
    /// Renders a DATE the way DISPLAY does, honouring DBDATE. The default is
    /// Informix's MDY4/, giving 02/29/2024.
    /// </summary>
    public static string FormatDate(DateOnly d, string? dbdate = null)
    {
        dbdate = string.IsNullOrEmpty(dbdate)
            ? Environment.GetEnvironmentVariable("DBDATE") ?? "MDY4/"
            : dbdate;

        char sep = dbdate.FirstOrDefault(c => !char.IsLetterOrDigit(c));
        if (sep == '\0') sep = '/';
        bool fourDigitYear = dbdate.Contains('4');

        string year = fourDigitYear
            ? d.Year.ToString("D4", CultureInfo.InvariantCulture)
            : (d.Year % 100).ToString("D2", CultureInfo.InvariantCulture);
        string month = d.Month.ToString("D2", CultureInfo.InvariantCulture);
        string day = d.Day.ToString("D2", CultureInfo.InvariantCulture);

        // the order of the letters in DBDATE decides the field order
        var parts = new List<string>();
        foreach (char c in dbdate.ToUpperInvariant())
        {
            if (c == 'M' && !parts.Contains(month)) parts.Add(month);
            else if (c == 'D' && !parts.Contains(day)) parts.Add(day);
            else if (c == 'Y' && !parts.Contains(year)) parts.Add(year);
            if (parts.Count == 3) break;
        }
        if (parts.Count < 3) parts = new List<string> { month, day, year };
        return string.Join(sep, parts);
    }
}
