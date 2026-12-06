using System.Globalization;

namespace Aubit4GL;

/// <summary>
/// A field of a DATETIME or INTERVAL qualifier, in the order 4GL orders them.
/// The numeric values are the comparison order, so a qualifier range is just
/// a pair with From &lt;= To.
/// </summary>
public enum FglTimeUnit
{
    /// <summary>YEAR.</summary>
    Year = 0,
    /// <summary>MONTH.</summary>
    Month = 1,
    /// <summary>DAY.</summary>
    Day = 2,
    /// <summary>HOUR.</summary>
    Hour = 3,
    /// <summary>MINUTE.</summary>
    Minute = 4,
    /// <summary>SECOND.</summary>
    Second = 5,
    /// <summary>FRACTION(1).</summary>
    Fraction1 = 6,
    /// <summary>FRACTION(2).</summary>
    Fraction2 = 7,
    /// <summary>FRACTION(3).</summary>
    Fraction3 = 8,
    /// <summary>FRACTION(4).</summary>
    Fraction4 = 9,
    /// <summary>FRACTION(5).</summary>
    Fraction5 = 10,
}

/// <summary>
/// 4GL DATE. The .NET type is <see cref="DateOnly"/>, which is an exact match -
/// a date with no time and no timezone. These helpers cover the two things
/// DateOnly does not know about: Informix's day numbering, and 4GL's rule that
/// a DATE minus a DATE is a plain integer count of days.
/// </summary>
public static class FglDate
{
    /// <summary>Informix day 1 is 1 January 1900; day 0 is 31 December 1899.</summary>
    public static readonly DateOnly Epoch = new(1899, 12, 31);

    /// <summary>The Informix day number for a date, as stored in the database.</summary>
    public static int ToDayNumber(DateOnly d) => d.DayNumber - Epoch.DayNumber;

    /// <summary>The date for an Informix day number.</summary>
    public static DateOnly FromDayNumber(int days) => Epoch.AddDays(days);

    /// <summary>DATE - DATE, which in 4GL is an INTEGER number of days.</summary>
    public static int Subtract(DateOnly a, DateOnly b) => a.DayNumber - b.DayNumber;
}

/// <summary>
/// 4GL DATETIME with its qualifier, for example DATETIME YEAR TO SECOND or
/// DATETIME HOUR TO MINUTE.
///
/// This cannot be a DateTime. The qualifier is part of the value's identity:
/// it decides which fields exist, how the value prints, and what it compares
/// equal to. A DATETIME HOUR TO MINUTE has no year at all, so storing one in a
/// DateTime would invent fields the 4GL value does not have.
/// </summary>
public readonly struct FglDateTime : IEquatable<FglDateTime>, IComparable<FglDateTime>
{
    /// <summary>The most significant field the value carries.</summary>
    public FglTimeUnit From { get; }

    /// <summary>The least significant field the value carries.</summary>
    public FglTimeUnit To { get; }

    private readonly DateTime _value;

    /// <summary>Builds a qualified DATETIME, keeping only the fields in range.</summary>
    public FglDateTime(DateTime value, FglTimeUnit from, FglTimeUnit to)
    {
        if (from > to)
            throw new ArgumentException($"DATETIME qualifier {from} TO {to} is inverted.");
        From = from;
        To = to;
        _value = Truncate(value, to);
    }

    private static DateTime Truncate(DateTime v, FglTimeUnit to) => to switch
    {
        FglTimeUnit.Year => new DateTime(v.Year, 1, 1),
        FglTimeUnit.Month => new DateTime(v.Year, v.Month, 1),
        FglTimeUnit.Day => v.Date,
        FglTimeUnit.Hour => v.Date.AddHours(v.Hour),
        FglTimeUnit.Minute => v.Date.AddHours(v.Hour).AddMinutes(v.Minute),
        FglTimeUnit.Second => new DateTime(v.Year, v.Month, v.Day, v.Hour, v.Minute, v.Second),
        _ => TruncateFraction(v, to),
    };

    private static DateTime TruncateFraction(DateTime v, FglTimeUnit to)
    {
        int digits = to - FglTimeUnit.Second;              // 1..5
        var whole = new DateTime(v.Year, v.Month, v.Day, v.Hour, v.Minute, v.Second);
        long ticks = v.Ticks - whole.Ticks;                 // sub-second remainder
        long scale = (long)Math.Pow(10, Math.Max(0, 7 - digits));
        return whole.AddTicks(ticks / scale * scale);
    }

    /// <summary>The underlying instant, with fields outside the qualifier zeroed.</summary>
    public DateTime Value => _value;

    /// <summary>
    /// The difference between two DATETIMEs, as an INTERVAL DAY TO SECOND.
    ///
    /// 4GL gives the result the day-time class whatever the operands' own
    /// qualifiers were, because that is the only class that can express the
    /// difference exactly - the year-month class would have to assume a length
    /// for a month.
    /// </summary>
    public static FglInterval operator -(FglDateTime a, FglDateTime b) =>
        FglInterval.DayToSecond(a.Value - b.Value);

    /// <summary>Shifts a DATETIME by an interval, keeping its qualifier.</summary>
    public static FglDateTime operator +(FglDateTime a, FglInterval i) =>
        new(i.IsYearMonth ? a.Value.AddMonths((int) i.Units)
                          : a.Value.AddTicks(i.Units), a.From, a.To);

    /// <summary>Equality of instant and qualifier.</summary>
    public static bool operator ==(FglDateTime a, FglDateTime b) => a.Equals(b);

    /// <summary>Inequality of instant and qualifier.</summary>
    public static bool operator !=(FglDateTime a, FglDateTime b) => !a.Equals(b);

    /// <summary>Orders two DATETIMEs by instant.</summary>
    public static bool operator <(FglDateTime a, FglDateTime b) => a.CompareTo(b) < 0;

    /// <summary>Orders two DATETIMEs by instant.</summary>
    public static bool operator >(FglDateTime a, FglDateTime b) => a.CompareTo(b) > 0;

    /// <summary>Orders two DATETIMEs by instant.</summary>
    public static bool operator <=(FglDateTime a, FglDateTime b) => a.CompareTo(b) <= 0;

    /// <summary>Orders two DATETIMEs by instant.</summary>
    public static bool operator >=(FglDateTime a, FglDateTime b) => a.CompareTo(b) >= 0;

    /// <summary>Shifts a DATETIME back by an interval, keeping its qualifier.</summary>
    public static FglDateTime operator -(FglDateTime a, FglInterval i) =>
        new(i.IsYearMonth ? a.Value.AddMonths(-(int) i.Units)
                          : a.Value.AddTicks(-i.Units), a.From, a.To);

    /// <summary>
    /// Renders the value using only the fields its qualifier covers, in the
    /// form Informix writes them.
    /// </summary>
    public override string ToString()
    {
        var parts = new List<string>();
        var inv = CultureInfo.InvariantCulture;
        if (From <= FglTimeUnit.Year && To >= FglTimeUnit.Year) parts.Add(_value.ToString("yyyy", inv));
        if (From <= FglTimeUnit.Month && To >= FglTimeUnit.Month) parts.Add(_value.ToString("MM", inv));
        if (From <= FglTimeUnit.Day && To >= FglTimeUnit.Day) parts.Add(_value.ToString("dd", inv));
        string date = string.Join("-", parts);

        var timeParts = new List<string>();
        if (From <= FglTimeUnit.Hour && To >= FglTimeUnit.Hour) timeParts.Add(_value.ToString("HH", inv));
        if (From <= FglTimeUnit.Minute && To >= FglTimeUnit.Minute) timeParts.Add(_value.ToString("mm", inv));
        if (From <= FglTimeUnit.Second && To >= FglTimeUnit.Second) timeParts.Add(_value.ToString("ss", inv));
        string time = string.Join(":", timeParts);

        string text = (date.Length, time.Length) switch
        {
            ( > 0, > 0) => date + " " + time,
            ( > 0, 0) => date,
            _ => time,
        };

        if (To > FglTimeUnit.Second)
        {
            int digits = To - FglTimeUnit.Second;
            long frac = (_value.Ticks % TimeSpan.TicksPerSecond) / (long)Math.Pow(10, 7 - digits);
            text += "." + frac.ToString(inv).PadLeft(digits, '0');
        }
        return text;
    }

    /// <inheritdoc/>
    public bool Equals(FglDateTime other) =>
        From == other.From && To == other.To && _value == other._value;
    /// <inheritdoc/>
    public override bool Equals(object? obj) => obj is FglDateTime d && Equals(d);
    /// <inheritdoc/>
    public override int GetHashCode() => HashCode.Combine(From, To, _value);
    /// <inheritdoc/>
    public int CompareTo(FglDateTime other) => _value.CompareTo(other._value);
}

/// <summary>
/// 4GL INTERVAL. TimeSpan cannot represent this: INTERVAL YEAR TO MONTH is a
/// count of months whose length in days is not fixed, so it is not a span of
/// time at all. 4GL has two disjoint interval classes and forbids mixing them,
/// which this type enforces rather than discovering at runtime.
/// </summary>
/// <summary>
/// An INTERVAL qualifier: the two fields it spans, and how many digits the
/// leading one holds.
///
/// The leading precision is part of the type in 4GL, not decoration -
/// INTERVAL YEAR(4) TO MONTH writes a two-year span as "0002-03" where
/// YEAR(2) writes "02-03", and a magnitude too large for the declared digits
/// is an overflow rather than a wider number. Carrying it here keeps the three
/// places the generator needs a qualifier - a declaration, a literal and a
/// fetch - saying the same thing in one type, instead of an enum in one place
/// and a string to be re-parsed in another.
/// </summary>
public readonly struct FglIntervalQualifier : IEquatable<FglIntervalQualifier>
{
    /// <summary>The most significant field.</summary>
    public FglTimeUnit From { get; }

    /// <summary>The least significant field.</summary>
    public FglTimeUnit To { get; }

    /// <summary>Digits in the leading field.</summary>
    public int LeadingPrecision { get; }

    /// <summary>True for the YEAR TO MONTH class, false for the DAY TO FRACTION class.</summary>
    public bool IsYearMonth => To <= FglTimeUnit.Month;

    /// <summary>Builds a qualifier, rejecting one 4GL would not accept.</summary>
    public FglIntervalQualifier(FglTimeUnit from, int leadingPrecision, FglTimeUnit to)
    {
        if (from > to)
            throw new ArgumentException($"INTERVAL qualifier {from} TO {to} is inverted.");
        if (from <= FglTimeUnit.Month && to >= FglTimeUnit.Day)
            throw new ArgumentException(
                $"INTERVAL {from} TO {to} spans both the year-month and day-time classes, " +
                "which 4GL does not allow - a month has no fixed number of days.");
        From = from;
        To = to;
        // A qualifier written without digits gets the default for its field.
        LeadingPrecision = leadingPrecision > 0 ? leadingPrecision : DefaultPrecision(from);
    }

    /// <summary>Builds a qualifier with the default precision for its leading field.</summary>
    public FglIntervalQualifier(FglTimeUnit from, FglTimeUnit to)
        : this(from, 0, to) { }

    /// <summary>
    /// The digits 4GL assumes when the leading field is written without them.
    ///
    /// Two, for every field including YEAR - INTERVAL YEAR TO MONTH and
    /// INTERVAL YEAR(2) TO MONTH display identically, and YEAR(4) wider, which
    /// the interval fidelity probe checks against the C runtime.
    /// </summary>
    public static int DefaultPrecision(FglTimeUnit from) => 2;

    /// <summary>
    /// The width DISPLAY gives a value with this qualifier.
    ///
    /// One column for the sign, the leading field's own digits, then three for
    /// every field after it - each is a separator and two digits, as in
    /// "-2-03" or "5 04:03:02". The value is right-aligned in it.
    /// </summary>
    public int DisplayWidth => 1 + LeadingPrecision + 3 * (To - From);

    /// <summary>Renders the qualifier the way 4GL writes it.</summary>
    public override string ToString() =>
        $"{From.ToString().ToUpperInvariant()}({LeadingPrecision}) TO {To.ToString().ToUpperInvariant()}";

    /// <inheritdoc/>
    public bool Equals(FglIntervalQualifier other) =>
        From == other.From && To == other.To && LeadingPrecision == other.LeadingPrecision;

    /// <inheritdoc/>
    public override bool Equals(object? obj) => obj is FglIntervalQualifier q && Equals(q);

    /// <inheritdoc/>
    public override int GetHashCode() => HashCode.Combine(From, To, LeadingPrecision);

    /// <summary>Equality.</summary>
    public static bool operator ==(FglIntervalQualifier a, FglIntervalQualifier b) => a.Equals(b);

    /// <summary>Inequality.</summary>
    public static bool operator !=(FglIntervalQualifier a, FglIntervalQualifier b) => !a.Equals(b);
}

public readonly struct FglInterval : IEquatable<FglInterval>
{
    /// <summary>The most significant field.</summary>
    public FglTimeUnit From { get; }
    /// <summary>The least significant field.</summary>
    public FglTimeUnit To { get; }

    /// <summary>
    /// The magnitude, in the smallest unit the qualifier covers: months for a
    /// year-month interval, ticks for a day-time one. Negative intervals are
    /// legal and their sign belongs to the whole value, not to each field -
    /// the trap that produced "-1 -02:-35:-3" in the C runtime.
    /// </summary>
    public long Units { get; }

    /// <summary>True for the YEAR TO MONTH class, false for the DAY TO FRACTION class.</summary>
    public bool IsYearMonth => To <= FglTimeUnit.Month;

    /// <summary>Digits in the leading field, which is how wide it prints.</summary>
    public int LeadingPrecision { get; }

    /// <summary>The qualifier this interval was declared with.</summary>
    public FglIntervalQualifier Qualifier => new(From, LeadingPrecision, To);

    /// <summary>Builds an interval, rejecting a qualifier that straddles the two classes.</summary>
    public FglInterval(long units, FglTimeUnit from, FglTimeUnit to)
        : this(units, new FglIntervalQualifier(from, to)) { }

    /// <summary>Builds an interval with an explicit leading precision.</summary>
    public FglInterval(long units, FglIntervalQualifier qualifier)
    {
        From = qualifier.From;
        To = qualifier.To;
        LeadingPrecision = qualifier.LeadingPrecision;
        Units = units;
    }

    /// <summary>An INTERVAL YEAR TO MONTH of the given number of months.</summary>
    public static FglInterval Months(long months) =>
        new(months, FglTimeUnit.Year, FglTimeUnit.Month);

    /// <summary>An INTERVAL DAY TO SECOND covering the given span.</summary>
    public static FglInterval DayToSecond(TimeSpan span) =>
        new(span.Ticks, FglTimeUnit.Day, FglTimeUnit.Second);

    /// <summary>
    /// Adds two intervals of the same class.
    ///
    /// The result keeps the left operand's qualifier, which is what the 4GL
    /// declared the target with. Mixing the year-month and day-time classes is
    /// rejected for the same reason the constructor rejects a qualifier that
    /// straddles them: a month has no fixed number of days.
    /// </summary>
    public static FglInterval operator +(FglInterval a, FglInterval b)
    {
        RequireSameClass(a, b, "+");
        return new FglInterval(a.Units + b.Units, a.Qualifier);
    }

    /// <summary>Subtracts two intervals of the same class.</summary>
    public static FglInterval operator -(FglInterval a, FglInterval b)
    {
        RequireSameClass(a, b, "-");
        return new FglInterval(a.Units - b.Units, a.Qualifier);
    }

    /// <summary>Negates an interval.</summary>
    public static FglInterval operator -(FglInterval a) =>
        new(-a.Units, a.Qualifier);

    /// <summary>
    /// 4GL DATE + INTERVAL, and its mirror.
    ///
    /// A year-month interval shifts by whole months, so the day of the month is
    /// kept where the target month is long enough and clamped to its last day
    /// where it is not - 31 January plus one month is 28 February. A day-time
    /// interval is simply added as a span.
    /// </summary>
    public static DateOnly operator +(DateOnly d, FglInterval i) =>
        i.IsYearMonth
            ? DateOnly.FromDateTime(d.ToDateTime(TimeOnly.MinValue).AddMonths((int) i.Units))
            : DateOnly.FromDateTime(d.ToDateTime(TimeOnly.MinValue).AddTicks(i.Units));

    /// <summary>4GL INTERVAL + DATE.</summary>
    public static DateOnly operator +(FglInterval i, DateOnly d) => d + i;

    /// <summary>4GL DATE - INTERVAL.</summary>
    public static DateOnly operator -(DateOnly d, FglInterval i) => d + (-i);

    private static void RequireSameClass(FglInterval a, FglInterval b, string op)
    {
        if (a.IsYearMonth != b.IsYearMonth)
            throw new ArgumentException(
                $"Cannot apply '{op}' to INTERVAL {a.Qualifier} and INTERVAL {b.Qualifier}: " +
                "one is a year-month interval and the other a day-time one, and 4GL keeps " +
                "the two classes apart because a month has no fixed number of days.");
    }

    /// <summary>
    /// Renders the interval. The sign is emitted once, at the front, and every
    /// field is then written from the magnitude.
    /// </summary>
    public override string ToString()
    {
        string sign = Units < 0 ? "-" : "";
        long m = Math.Abs(Units);
        var inv = CultureInfo.InvariantCulture;

        // The leading field is written as it stands, not zero-padded: the C
        // runtime prints two years three months as "2-03" whatever the
        // declared precision. Precision decides the DISPLAY width instead -
        // see FglIntervalQualifier.DisplayWidth - and that padding is blanks
        // applied to the whole value, which is the display layer's business.
        string Lead(long v) => v.ToString(inv);

        if (IsYearMonth)
            // Informix writes YEAR TO MONTH with a hyphen ("2-03"), not a
            // blank. Caught by the fidelity probe against the C runtime.
            return From == FglTimeUnit.Year
                ? $"{sign}{Lead(m / 12)}-{(m % 12).ToString(inv).PadLeft(2, '0')}"
                : $"{sign}{Lead(m)}";

        // Write the fields the qualifier spans and stop at To: an INTERVAL
        // HOUR TO MINUTE is "12:30", not "12:30:00". The leading field holds
        // the whole magnitude in its own unit - thirty hours under HOUR TO
        // MINUTE is "30:00", not "1 06:00" - and each field after it is the
        // remainder, two digits.
        var span = TimeSpan.FromTicks(m);
        long[] whole =
        {
            (long) span.TotalDays, (long) span.TotalHours,
            (long) span.TotalMinutes, (long) span.TotalSeconds,
        };
        int[] remainder = { span.Days, span.Hours, span.Minutes, span.Seconds };

        int first = Math.Clamp(From - FglTimeUnit.Day, 0, whole.Length - 1);
        int last = Math.Clamp(To - FglTimeUnit.Day, first, whole.Length - 1);

        var sb = new System.Text.StringBuilder();
        sb.Append(sign).Append(Lead(whole[first]));
        for (int i = first + 1; i <= last; i++)
            // Days and hours are separated by a blank, every other pair by a colon.
            sb.Append(i == 1 ? ' ' : ':').Append(remainder[i].ToString(inv).PadLeft(2, '0'));
        return sb.ToString();
    }

    /// <inheritdoc/>
    public bool Equals(FglInterval other) =>
        From == other.From && To == other.To && Units == other.Units;
    /// <inheritdoc/>
    public override bool Equals(object? obj) => obj is FglInterval i && Equals(i);
    /// <inheritdoc/>
    public override int GetHashCode() => HashCode.Combine(From, To, Units);
    /// <summary>Equality of qualifier and magnitude.</summary>
    public static bool operator ==(FglInterval a, FglInterval b) => a.Equals(b);
    /// <summary>Inequality of qualifier and magnitude.</summary>
    public static bool operator !=(FglInterval a, FglInterval b) => !a.Equals(b);
}
