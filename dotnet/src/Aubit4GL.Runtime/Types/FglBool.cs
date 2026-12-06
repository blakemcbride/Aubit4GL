namespace Aubit4GL;

/// <summary>
/// The result of a 4GL comparison.
///
/// 4GL has no boolean type: a comparison yields an INTEGER that is 0 or 1, and
/// the language is happy to use it either way round -
///
///     IF lv_a = lv_b THEN ...          -- as a condition
///     LET lv_flag = lv_a = lv_b        -- as a value, stored as 0 or 1
///
/// C# will take neither an int as a condition nor a bool as a number, so a
/// comparison returns this instead: it converts implicitly to <c>bool</c> for
/// the first use and to <c>int</c> for the second, and renders as "0" or "1"
/// rather than "False" or "True" so that assigning one to a CHAR gives what the
/// C runtime gives.
/// </summary>
public readonly struct FglBool : IEquatable<FglBool>
{
    private readonly bool _value;

    /// <summary>Creates a result from a boolean.</summary>
    public FglBool(bool value) => _value = value;

    /// <summary>True.</summary>
    public static readonly FglBool True = new(true);

    /// <summary>False.</summary>
    public static readonly FglBool False = new(false);

    /// <summary>Uses the result as a condition.</summary>
    public static implicit operator bool(FglBool value) => value._value;

    /// <summary>Uses the result as the INTEGER 0 or 1.</summary>
    public static implicit operator int(FglBool value) => value._value ? 1 : 0;

    /// <summary>Uses the result where a nullable INTEGER is wanted.</summary>
    public static implicit operator int?(FglBool value) => value._value ? 1 : 0;

    /// <summary>Wraps a boolean.</summary>
    public static implicit operator FglBool(bool value) => new(value);

    /// <summary>Negates the result.</summary>
    public static bool operator !(FglBool value) => !value._value;

    /// <summary>Supports use in a short-circuit <c>&amp;&amp;</c> or <c>||</c>.</summary>
    public static bool operator true(FglBool value) => value._value;

    /// <summary>Supports use in a short-circuit <c>&amp;&amp;</c> or <c>||</c>.</summary>
    public static bool operator false(FglBool value) => !value._value;

    /// <summary>Whether two results agree.</summary>
    public static bool operator ==(FglBool left, FglBool right) => left._value == right._value;

    /// <summary>Whether two results differ.</summary>
    public static bool operator !=(FglBool left, FglBool right) => left._value != right._value;

    /// <inheritdoc/>
    public bool Equals(FglBool other) => _value == other._value;

    /// <inheritdoc/>
    public override bool Equals(object? obj) => obj is FglBool other && Equals(other);

    /// <inheritdoc/>
    public override int GetHashCode() => _value ? 1 : 0;

    /// <summary>Renders as 4GL renders it: "1" or "0", never "True" or "False".</summary>
    public override string ToString() => _value ? "1" : "0";
}
