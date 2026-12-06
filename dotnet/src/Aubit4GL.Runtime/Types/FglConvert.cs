using System.Globalization;

namespace Aubit4GL;

/// <summary>
/// 4GL's implicit type conversions.
///
/// 4GL lets you assign any type to any other - <c>LET lv_char = lv_int</c> is
/// ordinary code - and converts on the way. C# will not do that, so the
/// generator emits an explicit conversion at every assignment where the types
/// differ, using the declared types it learned in its first pass. These are
/// the functions it emits.
///
/// Every one of them propagates NULL: converting NULL gives NULL rather than
/// zero or an empty string, because 4GL keeps that distinction.
/// </summary>
public static partial class Fgl
{
    private static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

    /// <summary>Converts to CHAR/VARCHAR text. The caller pads to the declared width.</summary>
    public static string? AsChar(object? value) => AsString(value);

    /// <summary>
    /// Converts to text, as 4GL renders a value when assigning it to a CHAR.
    ///
    /// Note this is NOT the DISPLAY rendering: assigning an INTEGER to a
    /// CHAR(12) gives "42" left-justified and then blank-padded, where DISPLAY
    /// would right-align it in 11 columns.
    /// </summary>
    public static string? AsString(object? value) => value switch
    {
        null => null,
        string s => s,
        FglChar c => c.Value,
        bool b => b ? "1" : "0",
        DateOnly d => FormatDate(d),
        decimal d => d.ToString(Inv),
        double d => d.ToString(Inv),
        float f => f.ToString(Inv),
        _ => value.ToString(),
    };

    /// <summary>
    /// Converts to INTEGER. Text and fractional values are truncated toward
    /// zero rather than rounded - the C runtime turns "7.9" into 7.
    /// </summary>
    public static int? AsInt(object? value)
    {
        decimal? d = ToDecimal(value);
        return d is null ? null : (int)decimal.Truncate(d.Value);
    }

    /// <summary>Converts to INT8/BIGINT, truncating toward zero.</summary>
    public static long? AsBigInt(object? value)
    {
        decimal? d = ToDecimal(value);
        return d is null ? null : (long)decimal.Truncate(d.Value);
    }

    /// <summary>Converts to SMALLINT, truncating toward zero.</summary>
    public static short? AsSmallInt(object? value)
    {
        decimal? d = ToDecimal(value);
        return d is null ? null : (short)decimal.Truncate(d.Value);
    }

    /// <summary>Converts to DECIMAL or MONEY.</summary>
    public static decimal? AsDecimal(object? value) => ToDecimal(value);

    /// <summary>Converts to FLOAT.</summary>
    public static double? AsFloat(object? value)
    {
        decimal? d = ToDecimal(value);
        return d is null ? null : (double)d.Value;
    }

    /// <summary>Converts to SMALLFLOAT.</summary>
    public static float? AsSmallFloat(object? value)
    {
        decimal? d = ToDecimal(value);
        return d is null ? null : (float)d.Value;
    }

    /// <summary>Converts to a boolean, where 4GL treats any non-zero as true.</summary>
    public static bool? AsBool(object? value) => value switch
    {
        null => null,
        bool b => b,
        string s => s.Trim() is not ("" or "0" or "f" or "false"),
        _ => ToDecimal(value) is { } d && d != 0,
    };

    /// <summary>
    /// Converts to DATE. Text is read according to DBDATE, so "12/25/2024" is
    /// 25 December under the default MDY4/.
    /// </summary>
    public static DateOnly? AsDate(object? value) => value switch
    {
        null => null,
        DateOnly d => d,
        DateTime dt => DateOnly.FromDateTime(dt),
        // an integer is a day number, as DATE arithmetic produces
        int i => FglDate.FromDayNumber(i),
        long l => FglDate.FromDayNumber((int)l),
        string s => ParseDate(s),
        FglChar c => ParseDate(c.Trimmed),
        _ => null,
    };

    /// <summary>Converts to DATETIME with the given qualifier.</summary>
    public static FglDateTime? AsDateTime(object? value,
        FglTimeUnit from = FglTimeUnit.Year, FglTimeUnit to = FglTimeUnit.Second) => value switch
    {
        null => null,
        FglDateTime dt => dt,
        DateTime d => new FglDateTime(d, from, to),
        DateOnly d => new FglDateTime(d.ToDateTime(TimeOnly.MinValue), from, to),
        string s => DateTime.TryParse(s, Inv, DateTimeStyles.None, out DateTime p)
                    ? new FglDateTime(p, from, to) : null,
        _ => null,
    };

    /// <summary>
    /// 4GL INTERVAL literal - <c>INTERVAL(2-03) YEAR(4) TO MONTH</c>.
    ///
    /// The generator emits this for a literal, passing the qualifier the 4GL
    /// wrote. The text is the literal's own field list, which is why it is
    /// parsed against that qualifier rather than guessed at: "2-03" is two
    /// years and three months under YEAR TO MONTH, and nothing at all under
    /// DAY TO SECOND.
    /// </summary>
    public static FglInterval? Interval(object? value, FglIntervalQualifier qualifier)
    {
        if (value is null) return null;
        if (value is FglInterval iv) return new FglInterval(iv.Units, qualifier);

        string text = (AsString(value) ?? string.Empty).Trim();
        if (text.Length == 0) return null;

        bool negative = text.StartsWith('-');
        if (negative || text.StartsWith('+')) text = text[1..];

        // Fields are separated by any of the punctuation 4GL writes between
        // them - "2-03", "5 04:03:02", "12:30" - so split on all of it at once
        // rather than trying to match a shape per qualifier.
        string[] parts = text.Split(new[] { '-', ' ', ':', '.' },
                                    StringSplitOptions.RemoveEmptyEntries);
        var fields = new List<long>();
        foreach (string part in parts)
        {
            if (!long.TryParse(part, System.Globalization.NumberStyles.None,
                               CultureInfo.InvariantCulture, out long f)) return null;
            fields.Add(f);
        }
        if (fields.Count == 0) return null;

        long units = 0;
        if (qualifier.IsYearMonth)
        {
            // Months, counted from whichever field the qualifier starts at.
            units = qualifier.From == FglTimeUnit.Year
                ? fields[0] * 12 + (fields.Count > 1 ? fields[1] : 0)
                : fields[0];
        }
        else
        {
            // Ticks. Walk the fields the qualifier spans, most significant
            // first, so a short literal simply stops early.
            long[] ticksPer =
            {
                TimeSpan.TicksPerDay, TimeSpan.TicksPerHour,
                TimeSpan.TicksPerMinute, TimeSpan.TicksPerSecond,
            };
            int start = qualifier.From - FglTimeUnit.Day;
            for (int i = 0; i < fields.Count && start + i < ticksPer.Length; i++)
                units += fields[i] * ticksPer[start + i];
        }

        return new FglInterval(negative ? -units : units, qualifier);
    }

    /// <summary>
    /// 4GL EXTEND(value, from TO to) - re-qualifies a DATE or DATETIME.
    ///
    /// Fields the source does not carry come out as zero, and fields below the
    /// requested precision are dropped - EXTEND(dt, YEAR TO DAY) keeps the
    /// date and discards the time. The FglDateTime constructor already
    /// truncates to its "to" field, so that part is its job rather than this
    /// one's.
    /// </summary>
    public static FglDateTime? Extend(object? value, FglTimeUnit from, FglTimeUnit to)
    {
        DateTime? dt = value switch
        {
            null => null,
            FglDateTime f => f.Value,
            DateTime d => d,
            DateOnly d => d.ToDateTime(TimeOnly.MinValue),
            _ => AsDateTime(value)?.Value ?? AsDate(value)?.ToDateTime(TimeOnly.MinValue),
        };
        return dt is null ? null : new FglDateTime(dt.Value, from, to);
    }

    /// <summary>Converts to an INTERVAL of the year-month class.</summary>
    public static FglInterval? AsMonthSpan(object? value) => value switch
    {
        null => null,
        FglInterval iv => iv,
        int i => FglInterval.Months(i),
        long l => FglInterval.Months(l),
        _ => ToDecimal(value) is { } d ? FglInterval.Months((long)d) : null,
    };

    /// <summary>Converts to an INTERVAL of the day-time class.</summary>
    public static FglInterval? AsTimeSpan(object? value) => value switch
    {
        null => null,
        FglInterval iv => iv,
        TimeSpan ts => FglInterval.DayToSecond(ts),
        _ => ToDecimal(value) is { } d
             ? FglInterval.DayToSecond(TimeSpan.FromSeconds((double)d))
             : null,
    };

    /// <summary>
    /// The one place a value becomes a number. Text that is not numeric reads
    /// as NULL rather than throwing, which is how 4GL treats it.
    /// </summary>
    private static decimal? ToDecimal(object? value) => value switch
    {
        null => null,
        decimal d => d,
        int i => i,
        long l => l,
        short s => s,
        double d => (decimal)d,
        float f => (decimal)f,
        bool b => b ? 1m : 0m,
        DateOnly d => FglDate.ToDayNumber(d),
        FglChar c => ParseNumber(c.Trimmed),
        string s => ParseNumber(s),
        _ => null,
    };

    private static decimal? ParseNumber(string? s) =>
        string.IsNullOrWhiteSpace(s)
            ? null
            : decimal.TryParse(s.Trim(), NumberStyles.Any, Inv, out decimal d) ? d : null;

    private static DateOnly? ParseDate(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        string dbdate = Environment.GetEnvironmentVariable("DBDATE") ?? "MDY4/";
        char sep = dbdate.FirstOrDefault(c => !char.IsLetterOrDigit(c));
        if (sep == '\0') sep = '/';

        string[] parts = s.Trim().Split(sep);
        if (parts.Length != 3) return DateOnly.TryParse(s, Inv, DateTimeStyles.None,
                                                       out DateOnly any) ? any : null;

        // the letter order in DBDATE says which field is which
        int m = 0, d = 0, y = 0, at = 0;
        foreach (char c in dbdate.ToUpperInvariant())
        {
            if (at >= 3) break;
            if (!int.TryParse(parts[at], out int v)) return null;
            if (c == 'M' && m == 0) { m = v; at++; }
            else if (c == 'D' && d == 0) { d = v; at++; }
            else if (c == 'Y' && y == 0) { y = v; at++; }
        }
        if (m == 0 || d == 0 || y == 0) return null;
        if (y < 100) y += y < 50 ? 2000 : 1900;
        try { return new DateOnly(y, m, d); } catch (ArgumentOutOfRangeException) { return null; }
    }
}
