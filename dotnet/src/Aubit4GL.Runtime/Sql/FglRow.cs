using System.Data.Common;

namespace Aubit4GL;

/// <summary>
/// One row of a result set, read by column position.
///
/// The old generated code did this with <c>RSet.GetData(out G_p_customer.fname, 1, 15)</c>
/// - an <c>out</c> parameter, a magic index and a magic width. Typed accessors
/// say what they return, so a mismatch between the 4GL declaration and the
/// column is a compile error rather than a silent conversion.
///
/// Every accessor returns a nullable: a SQL NULL is a 4GL NULL, and that
/// distinction has to survive the trip.
/// </summary>
public sealed class FglRow
{
    private readonly object?[] _values;
    private readonly Dictionary<string, int> _byName;

    internal FglRow(object?[] values, Dictionary<string, int> byName)
    {
        _values = values;
        _byName = byName;
    }

    /// <summary>Number of columns.</summary>
    public int FieldCount => _values.Length;

    /// <summary>True when the column holds SQL NULL.</summary>
    public bool IsNull(int i) => _values[i] is null;

    /// <summary>Column position for a name, or -1 when there is no such column.</summary>
    public int Ordinal(string name) => _byName.TryGetValue(name, out int i) ? i : -1;

    private T? Get<T>(int i, Func<object, T> convert) where T : struct =>
        _values[i] is null or DBNull ? null : convert(_values[i]!);

    /// <summary>Reads an INTEGER or SMALLINT column.</summary>
    public int? GetInt(int i) => Get(i, v => Convert.ToInt32(v));

    /// <summary>Reads an INT8 or SERIAL8 column.</summary>
    public long? GetBigInt(int i) => Get(i, v => Convert.ToInt64(v));

    /// <summary>Reads a DECIMAL or MONEY column.</summary>
    public decimal? GetDecimal(int i) => Get(i, v => Convert.ToDecimal(v));

    /// <summary>Reads a FLOAT or SMALLFLOAT column.</summary>
    public double? GetFloat(int i) => Get(i, v => Convert.ToDouble(v));

    /// <summary>Reads a DATE column.</summary>
    public DateOnly? GetDate(int i) =>
        Get(i, v => v is DateOnly d ? d : DateOnly.FromDateTime(Convert.ToDateTime(v)));

    /// <summary>Reads a VARCHAR, TEXT or LVARCHAR column. NULL reads as null.</summary>
    public string? GetString(int i) =>
        _values[i] is null or DBNull ? null : Convert.ToString(_values[i]);

    /// <summary>
    /// Reads a CHAR(width) column, applying the fixed-width padding and
    /// comparison rules rather than handing back a bare string.
    /// </summary>
    public FglChar GetChar(int i, int width) => FglChar.Char(width).Assign(GetString(i));

    /// <summary>Reads a DATETIME column with the qualifier the 4GL declared.</summary>
    public FglDateTime? GetDateTime(int i, FglTimeUnit from, FglTimeUnit to) =>
        _values[i] is null or DBNull
            ? null
            : new FglDateTime(Convert.ToDateTime(_values[i]), from, to);

    /// <summary>Reads a column without conversion - for BYTE and TEXT blobs.</summary>
    public object? GetRaw(int i) => _values[i] is DBNull ? null : _values[i];

    /// <summary>A row with no columns, for a dialog that has not synced yet.</summary>
    public static FglRow Empty { get; } = new(Array.Empty<object?>(), new Dictionary<string, int>());

    /// <summary>
    /// Builds a row from the field values a UI event carried.
    ///
    /// A screen record and a table row are the same thing to 4GL, so an INPUT
    /// reads its fields back with the same GetData calls a FETCH uses. This is
    /// what makes that work.
    /// </summary>
    public static FglRow From(IReadOnlyList<FieldValue> values)
    {
        var data = new object?[values.Count];
        var byName = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (int i = 0; i < values.Count; i++)
        {
            data[i] = values[i].Value;
            byName[values[i].Name] = i;
        }
        return new FglRow(data, byName);
    }

    internal static FglRow From(DbDataReader reader, Dictionary<string, int> byName)
    {
        var values = new object?[reader.FieldCount];
        for (int i = 0; i < values.Length; i++)
            values[i] = reader.IsDBNull(i) ? null : reader.GetValue(i);
        return new FglRow(values, byName);
    }
}
