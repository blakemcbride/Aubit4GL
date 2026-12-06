namespace Aubit4GL;

/// <summary>
/// DECIMAL and MONEY arithmetic. Both map to <see cref="decimal"/>: it is
/// base-10 and exact to 28 significant digits, which is what 4GL DECIMAL
/// needs and what binary floating point cannot give.
///
/// MONEY is not a separate type here. It is DECIMAL that formats differently,
/// and the formatting comes from DBMONEY - process-wide state consulted when a
/// value is displayed, not something carried on every value. The generator
/// knows which declaration was MONEY and emits the formatting call; that
/// mirrors the C runtime's has_money flag rather than inventing a parallel type.
/// </summary>
public static class FglNumber
{
    /// <summary>
    /// Rounds to <paramref name="scale"/> decimal places the way 4GL does.
    ///
    /// This is the one place the .NET default is actively wrong: Math.Round
    /// uses banker's rounding, so 2.5 becomes 2. Informix rounds half away
    /// from zero, giving 3. On money that difference is a defect report.
    /// </summary>
    public static decimal Scale(decimal value, int scale) =>
        Math.Round(value, scale, MidpointRounding.AwayFromZero);

    /// <summary>Rounds to scale and rejects anything too wide for DECIMAL(p,s).</summary>
    public static decimal Scale(decimal value, int precision, int scale)
    {
        decimal rounded = Scale(value, scale);
        int integerDigits = precision - scale;
        decimal limit = 1m;
        for (int i = 0; i < integerDigits; i++) limit *= 10m;
        if (Math.Abs(rounded) >= limit)
            throw new FglOverflowException(
                $"Value {value} does not fit DECIMAL({precision},{scale}).");
        return rounded;
    }
}

/// <summary>Raised when a value will not fit its declared 4GL type.</summary>
public class FglOverflowException : Exception
{
    /// <summary>Creates the exception with a description of the overflow.</summary>
    public FglOverflowException(string message) : base(message) { }
}

/// <summary>
/// The separators and currency symbols a MONEY value is rendered with,
/// as named by DBMONEY. The syntax is [front][. or ,][back]: "DM," is a
/// leading DM with a comma decimal separator, ",DM" is a comma with a
/// trailing DM. This matches s_convfmts in the C runtime.
/// </summary>
public readonly record struct FglMoneyFormat(string Front, string Back, char DecimalSeparator)
{
    /// <summary>Informix's default when DBMONEY is unset: a leading $ and a dot.</summary>
    public static FglMoneyFormat Default => new("$", "", '.');

    /// <summary>
    /// Parses a DBMONEY setting. The first '.' or ',' is the decimal
    /// separator and splits the currency symbol into its leading and
    /// trailing parts; with no separator present the whole value is a
    /// leading symbol and the separator stays '.'.
    /// </summary>
    public static FglMoneyFormat Parse(string? dbmoney)
    {
        if (string.IsNullOrEmpty(dbmoney)) return Default;
        int i = dbmoney.IndexOfAny(['.', ',']);
        return i < 0
            ? new FglMoneyFormat(dbmoney, "", '.')
            : new FglMoneyFormat(dbmoney[..i], dbmoney[(i + 1)..], dbmoney[i]);
    }
}
