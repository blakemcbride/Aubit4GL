using System.Collections;
using System.Globalization;

namespace Aubit4GL;

/// <summary>
/// An ordered list of 4GL values.
///
/// Generated code builds one of these wherever it needs to hand a run of
/// variables to something: the host variables of a SQL statement, the fields of
/// a DISPLAY, the input buffer of an INPUT. It is deliberately not SQL-specific
/// - the generator uses the same construct for all three, so this does too.
///
/// Values are stored as they arrive. Widths given on the Append methods are the
/// declared 4GL widths and are kept alongside the value, because a CHAR(n) has
/// to keep its blank padding when it goes to the UI but not when it goes to the
/// database.
/// </summary>
public sealed class ASqlBinding : IEnumerable<object?>, IDisposable
{
    private readonly List<object?> _values = new();
    private readonly List<int> _widths = new();

    /// <summary>Creates an empty binding.</summary>
    public ASqlBinding() { }

    /// <summary>Creates a binding holding the given values, at natural width.</summary>
    public ASqlBinding(params object?[] values)
    {
        foreach (object? v in values) Append(v);
    }

    /// <summary>How many values the binding holds.</summary>
    public int Count => _values.Count;

    /// <summary>The value at <paramref name="index"/>.</summary>
    public object? this[int index] => _values[index];

    /// <summary>The declared width at <paramref name="index"/>, or 0 for none.</summary>
    public int WidthAt(int index) => _widths[index];

    /// <summary>The values as a plain array, for handing to a command.</summary>
    public object?[] ToArray() => _values.ToArray();

    /// <summary>Removes every value, so the binding can be refilled in a loop.</summary>
    public void Clear()
    {
        _values.Clear();
        _widths.Clear();
    }

    /// <summary>Appends a value of whatever type it happens to be.</summary>
    public ASqlBinding Append(object? value, int width = 0)
    {
        _values.Add(value is FglChar c ? c.ToString() : value);
        _widths.Add(width);
        return this;
    }

    /// <summary>Appends a CHAR or VARCHAR value.</summary>
    public ASqlBinding AppendString(object? value, int width = 0) => Append(Fgl.AsString(value), width);

    /// <summary>Appends a VARCHAR value.</summary>
    public ASqlBinding AppendVarChar(object? value, int width = 0) => AppendString(value, width);

    /// <summary>Appends an INTEGER or SMALLINT value.</summary>
    public ASqlBinding AppendInt(object? value) => Append(Fgl.AsInt(value));

    /// <summary>Appends a DECIMAL or MONEY value.</summary>
    public ASqlBinding AppendDecimal(object? value, int precision = 0, int scale = 0) =>
        Append(Fgl.AsDecimal(value));

    /// <summary>Appends a FLOAT value.</summary>
    public ASqlBinding AppendDouble(object? value) => Append(Fgl.AsFloat(value));

    /// <summary>Appends a SMALLFLOAT value.</summary>
    public ASqlBinding AppendFloat(object? value) => Append(Fgl.AsSmallFloat(value));

    /// <summary>Appends a DATE value.</summary>
    public ASqlBinding AppendDate(object? value) => Append(Fgl.AsDate(value));

    /// <summary>Appends a DATETIME value.</summary>
    public ASqlBinding AppendDtime(object? value, int from = 0, int to = 0) =>
        Append(Fgl.AsDateTime(value));

    /// <summary>Appends a DATETIME value with its declared qualifier.</summary>
    public ASqlBinding AppendDtime(object? value, FglTimeUnit from, FglTimeUnit to) =>
        AppendDtime(value, (int) from, (int) to);

    /// <summary>Appends an INTERVAL value.</summary>
    public ASqlBinding AppendInterval(object? value, int from = 0, int to = 0) => Append(value);

    /// <summary>
    /// Binds an INTERVAL with the qualifier the 4GL declared it with.
    ///
    /// The value is given that qualifier on the way in, so what is sent
    /// carries the precision the program wrote rather than whatever the value
    /// happened to be built with.
    /// </summary>
    public ASqlBinding AppendInterval(object? value, FglIntervalQualifier qualifier) =>
        Append(value is FglInterval iv ? new FglInterval(iv.Units, qualifier) : value);

    /// <summary>Appends a boolean value.</summary>
    public ASqlBinding AppendBoolean(object? value) => Append(Fgl.AsBool(value));

    /// <summary>Appends a BYTE or TEXT value.</summary>
    public ASqlBinding AppendBlob(object? value, int kind = 0) => Append(value);

    /// <summary>
    /// Appends a value whose 4GL type the generator could not pin down.
    ///
    /// This is not an error: 4GL is happy to pass an untyped expression, and the
    /// driver does the coercion at bind time.
    /// </summary>
    public ASqlBinding AppendUnknown(object? value) => Append(value);

    // -- Column declarations.
    //
    // INPUT ARRAY binds the shape of a row rather than a value: the columns and
    // their widths, with the values coming from the array the dialog was given.
    // These record that shape, so the dialog knows how to size and type each
    // field without being handed anything to put in it.

    /// <summary>The declared columns, when this binding describes a row shape.</summary>
    public IReadOnlyList<FglColumn> Columns => _columns;

    private readonly List<FglColumn> _columns = new();

    /// <summary>Declares an INTEGER or SMALLINT column.</summary>
    public ASqlBinding DeclareInt() => Declare(FglDtype.Int, 0, 0);

    /// <summary>Declares a FLOAT column.</summary>
    public ASqlBinding DeclareDouble() => Declare(FglDtype.Float, 0, 0);

    /// <summary>Declares a SMALLFLOAT column.</summary>
    public ASqlBinding DeclareFloat() => Declare(FglDtype.SmallFloat, 0, 0);

    /// <summary>Declares a DECIMAL(p,s) or MONEY column.</summary>
    public ASqlBinding DeclareDecimal(int precision, int scale) =>
        Declare(FglDtype.Decimal, precision, scale);

    /// <summary>Declares a DATE column.</summary>
    public ASqlBinding DeclareDate() => Declare(FglDtype.Date, 0, 0);

    /// <summary>Declares a DATETIME column.</summary>
    public ASqlBinding DeclareDtime(int from, int to) => Declare(FglDtype.DateTime, from, to);

    /// <summary>Declares a DATETIME column's shape from its qualifier.</summary>
    public ASqlBinding DeclareDtime(FglTimeUnit from, FglTimeUnit to) =>
        Declare(FglDtype.DateTime, (int) from, (int) to);

    /// <summary>Declares an INTERVAL column.</summary>
    public ASqlBinding DeclareInterval(int from, int to) => Declare(FglDtype.Interval, from, to);

    /// <summary>Declares an INTERVAL column's shape from its qualifier.</summary>
    public ASqlBinding DeclareInterval(FglIntervalQualifier qualifier) =>
        Declare(FglDtype.Interval, (int)qualifier.From, (int)qualifier.To);

    /// <summary>Declares a CHAR(n) column.</summary>
    public ASqlBinding DeclareString(int width) => Declare(FglDtype.Char, width, 0);

    /// <summary>Declares a VARCHAR(n) column.</summary>
    public ASqlBinding DeclareVarChar(int width) => Declare(FglDtype.VarChar, width, 0);

    /// <summary>Declares a BYTE or TEXT column.</summary>
    public ASqlBinding DeclareBlob() => Declare(FglDtype.Char, 0, 0);

    /// <summary>Declares a BOOLEAN column.</summary>
    public ASqlBinding DeclareBoolean() => Declare(FglDtype.SmallInt, 0, 0);

    private ASqlBinding Declare(int dtype, int size, int scale)
    {
        _columns.Add(new FglColumn(dtype, size, scale));
        return this;
    }

    /// <summary>
    /// Releases the binding.
    ///
    /// Generated code sometimes wraps one in <c>using</c>, so this exists to
    /// satisfy it. A binding holds only values, so there is nothing to release.
    /// </summary>
    public void Dispose() { }

    /// <inheritdoc/>
    public IEnumerator<object?> GetEnumerator() => _values.GetEnumerator();

    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

    /// <summary>Renders the values for a trace line.</summary>
    public override string ToString() =>
        string.Join(", ", _values.Select(v =>
            v is null ? "NULL" : Convert.ToString(v, CultureInfo.InvariantCulture)));
}

/// <summary>
/// One column of a row shape.
/// </summary>
/// <param name="Dtype">The 4GL type code - see <see cref="FglDtype"/>.</param>
/// <param name="Size">The declared width, or the precision for a DECIMAL.</param>
/// <param name="Scale">The scale for a DECIMAL, or the end unit for a DATETIME.</param>
public readonly record struct FglColumn(int Dtype, int Size, int Scale);
