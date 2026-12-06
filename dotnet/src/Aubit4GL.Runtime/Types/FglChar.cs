namespace Aubit4GL;

/// <summary>
/// A 4GL fixed-width character value: CHAR(n) or NCHAR(n).
///
/// <para>The width is a count of <em>characters</em>, and CHAR and NCHAR are
/// therefore the same type here. The distinction between them exists in the C
/// runtime because a C string is a byte buffer and a fixed-width field is a
/// fixed number of bytes; .NET has no such constraint, so there is nothing for
/// the second type to mean. Collapsing them also removes the failure the byte
/// interpretation causes - truncating CHAR(3) to three bytes can cut a
/// character in half and leave invalid UTF-8 in the field.</para>
///
/// <para>The width travels with the value rather than living in a property
/// setter, so the semantics survive being passed to a function, stored in a
/// record or put in an array. Three rules define it, all enforced here so that
/// no call site has to remember them:</para>
/// <list type="bullet">
///   <item>the value is always blank-padded to its width;</item>
///   <item>assigning something longer truncates it, never splitting a character;</item>
///   <item>comparison ignores trailing blanks, so CHAR(10) "abc" equals CHAR(5) "abc".</item>
/// </list>
///
/// <para>NULL is a distinct state, not the all-blanks string - 4GL draws that
/// distinction and so must this.</para>
/// </summary>
public readonly struct FglChar : IEquatable<FglChar>, IComparable<FglChar>
{
    private readonly string? _padded;

    /// <summary>Declared width, in characters.</summary>
    public int Capacity { get; }

    private FglChar(string? padded, int capacity)
    {
        _padded = padded;
        Capacity = capacity;
    }

    /// <summary>A NULL CHAR(<paramref name="capacity"/>), the width in characters.</summary>
    public static FglChar Char(int capacity)
    {
        if (capacity < 1)
            throw new ArgumentOutOfRangeException(nameof(capacity), capacity,
                "A 4GL CHAR must have a width of at least 1.");
        return new FglChar(null, capacity);
    }

    /// <summary>
    /// A NULL NCHAR(<paramref name="capacity"/>). Identical to
    /// <see cref="Char"/>; kept so generated code can emit the declaration the
    /// 4GL source actually used.
    /// </summary>
    public static FglChar NChar(int capacity) => Char(capacity);

    /// <summary>True when the value is 4GL NULL, which all-blanks is not.</summary>
    public bool IsNull => _padded is null;

    /// <summary>
    /// The stored value, blank-padded to <see cref="Capacity"/>, or null when
    /// NULL. This is what DISPLAY and a database bind see.
    /// </summary>
    public string? Value => _padded;

    /// <summary>The value with trailing blanks removed, or null when NULL.</summary>
    public string? Trimmed => _padded?.TrimEnd(' ');

    /// <summary>
    /// What 4GL LENGTH() reports: the character count with trailing blanks
    /// excluded, so LENGTH of a CHAR(10) holding "abc" is 3, not 10.
    /// Verified against the C runtime.
    /// </summary>
    public int Length => Trimmed is null ? 0 : Utf8.Chars(Trimmed);

    /// <summary>Storage size in bytes - for database binding, not for 4GL widths.</summary>
    public int ByteLength => _padded is null ? 0 : Utf8.Bytes(_padded);

    /// <summary>
    /// Returns this value's width holding <paramref name="value"/>, truncated
    /// and padded to fit. Assignment is a copy, matching 4GL's by-value LET.
    /// </summary>
    public FglChar Assign(string? value)
    {
        if (Capacity < 1)
            throw new InvalidOperationException(
                "Assigning to an undeclared FglChar. A CHAR variable must be initialised " +
                "with its width, e.g. FglChar.Char(20), before it is assigned to.");
        if (value is null) return new FglChar(null, Capacity);

        int chars = Utf8.Chars(value);
        string fitted = chars > Capacity ? Utf8.Truncate(value, Capacity) : value;
        int shortfall = Capacity - Math.Min(chars, Capacity);
        if (shortfall > 0) fitted += new string(' ', shortfall);
        return new FglChar(fitted, Capacity);
    }

    /// <summary>Assigns from another fixed-width value, re-fitting to this width.</summary>
    public FglChar Assign(FglChar other) => Assign(other._padded);

    /// <summary>The padded value; empty string when NULL, as DISPLAY renders it.</summary>
    public override string ToString() => _padded ?? string.Empty;

    /// <summary>Reads the value as a string. NULL reads as null.</summary>
    public static implicit operator string?(FglChar c) => c._padded;

    // -- comparison ignores trailing blanks

    /// <inheritdoc/>
    public bool Equals(FglChar other) =>
        _padded is null || other._padded is null
            ? _padded is null && other._padded is null
            : string.Equals(Trimmed, other.Trimmed, StringComparison.Ordinal);

    /// <inheritdoc/>
    public override bool Equals(object? obj) => obj is FglChar c && Equals(c);

    /// <inheritdoc/>
    public override int GetHashCode() => Trimmed?.GetHashCode(StringComparison.Ordinal) ?? 0;

    /// <inheritdoc/>
    public int CompareTo(FglChar other)
    {
        if (_padded is null) return other._padded is null ? 0 : -1;
        if (other._padded is null) return 1;
        return string.CompareOrdinal(Trimmed, other.Trimmed);
    }

    /// <summary>Equality, ignoring trailing blanks.</summary>
    public static bool operator ==(FglChar a, FglChar b) => a.Equals(b);
    /// <summary>Inequality, ignoring trailing blanks.</summary>
    public static bool operator !=(FglChar a, FglChar b) => !a.Equals(b);
    /// <summary>Ordering, ignoring trailing blanks.</summary>
    public static bool operator <(FglChar a, FglChar b) => a.CompareTo(b) < 0;
    /// <summary>Ordering, ignoring trailing blanks.</summary>
    public static bool operator >(FglChar a, FglChar b) => a.CompareTo(b) > 0;
    /// <summary>Ordering, ignoring trailing blanks.</summary>
    public static bool operator <=(FglChar a, FglChar b) => a.CompareTo(b) <= 0;
    /// <summary>Ordering, ignoring trailing blanks.</summary>
    public static bool operator >=(FglChar a, FglChar b) => a.CompareTo(b) >= 0;
}
