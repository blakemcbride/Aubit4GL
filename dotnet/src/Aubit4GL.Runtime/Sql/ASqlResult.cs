namespace Aubit4GL;

/// <summary>
/// One fetched row, in the shape generated code consumes it.
///
/// 4GL fetches into variables rather than reading columns by name, so the
/// generated code is a run of <c>GetData(out var, ordinal)</c> calls. Each one
/// converts the column to the variable's declared 4GL type - the conversion is
/// the point, because the database's type and the 4GL variable's type routinely
/// differ and 4GL simply coerces.
///
/// A null column leaves the target as the 4GL null for its type, which for a
/// nullable value type is <c>null</c> and for CHAR is <c>null</c> too - blanks
/// are not null, and the distinction survives the round trip.
/// </summary>
public sealed class ASqlResult : IDisposable
{
    private readonly FglRow _row;

    internal ASqlResult(FglRow row) => _row = row;

    /// <summary>The underlying row, for code that wants it by name.</summary>
    public FglRow Row => _row;

    /// <summary>How many columns the row has.</summary>
    public int Count => _row.FieldCount;

    /// <summary>Whether column <paramref name="i"/> is SQL NULL.</summary>
    public bool IsNull(int i) => _row.IsNull(i);

    // -- The by-ordinal accessors. The generator emits these where it wants the
    //    value back rather than assigned through an out parameter.

    /// <summary>Reads an INTEGER column.</summary>
    public int? GetDataInt(int i) => _row.GetInt(i);

    /// <summary>Reads a SMALLINT column.</summary>
    public short? GetDataSmallInt(int i) => (short?)_row.GetInt(i);

    /// <summary>Reads an INT8 column.</summary>
    public long? GetDataBigInt(int i) => _row.GetBigInt(i);

    /// <summary>Reads a FLOAT column.</summary>
    public double? GetDataDouble(int i) => _row.GetFloat(i);

    /// <summary>Reads a SMALLFLOAT column.</summary>
    public float? GetDataFloat(int i) => (float?)_row.GetFloat(i);

    /// <summary>Reads a DECIMAL or MONEY column.</summary>
    public decimal? GetDataDecimal(int i, int precision = 0, int scale = 0)
    {
        decimal? v = _row.GetDecimal(i);
        return v is null || scale <= 0 ? v : Math.Round(v.Value, scale, MidpointRounding.AwayFromZero);
    }

    /// <summary>Reads a DATE column.</summary>
    public DateOnly? GetDataDate(int i) => _row.GetDate(i);

    /// <summary>Reads a DATETIME column.</summary>
    public FglDateTime? GetDataDtime(int i, int from = 0, int to = 0) =>
        Fgl.AsDateTime(_row.GetRaw(i));

    /// <summary>Reads an INTERVAL ... TO MONTH column.</summary>
    public FglInterval? GetDataMonthSpan(int i, int from = 0, int to = 0) =>
        Fgl.AsMonthSpan(_row.GetRaw(i));

    /// <summary>
    /// Reads an INTERVAL ... TO MONTH column, giving it the qualifier the 4GL
    /// declared - so it prints at the width that declaration asked for.
    /// </summary>
    public FglInterval? GetDataMonthSpan(int i, FglIntervalQualifier qualifier) =>
        Fgl.AsMonthSpan(_row.GetRaw(i)) is FglInterval v
            ? new FglInterval(v.Units, qualifier) : null;

    /// <summary>Reads an INTERVAL ... TO SECOND column.</summary>
    public FglInterval? GetDataTimeSpan(int i, int from = 0, int to = 0) =>
        Fgl.AsTimeSpan(_row.GetRaw(i));

    /// <summary>Reads an INTERVAL ... TO SECOND column with its declared qualifier.</summary>
    public FglInterval? GetDataTimeSpan(int i, FglIntervalQualifier qualifier) =>
        Fgl.AsTimeSpan(_row.GetRaw(i)) is FglInterval v
            ? new FglInterval(v.Units, qualifier) : null;

    /// <summary>Reads an INTERVAL column.</summary>
    public object? GetDataInterval(int i, int from = 0, int to = 0) => _row.GetRaw(i);

    /// <summary>
    /// Reads an INTERVAL column, giving the value the qualifier the 4GL
    /// declared - so it prints at the width that declaration asked for.
    /// </summary>
    public object? GetDataInterval(int i, FglIntervalQualifier qualifier)
    {
        object? raw = _row.GetRaw(i);
        return raw is FglInterval iv ? new FglInterval(iv.Units, qualifier) : raw;
    }

    /// <summary>Reads a CHAR column, blank-padded to its declared width.</summary>
    public string? GetDataString(int i, int width = 0)
    {
        string? s = _row.GetString(i);
        return s is null || width <= 0 ? s : Fgl.Pad(s, width);
    }

    /// <summary>Reads a VARCHAR column, which keeps its own length.</summary>
    public string? GetDataVarString(int i, int width = 0) => _row.GetString(i);

    /// <summary>Reads a BOOLEAN column.</summary>
    public bool? GetDataBoolean(int i) => Fgl.AsBool(_row.GetRaw(i));

    /// <summary>Reads a BOOLEAN column.</summary>
    public bool? GetDataBool(int i) => GetDataBoolean(i);

    /// <summary>Reads a BYTE or TEXT column.</summary>
    public object? GetDataBlob(int i, int kind = 0) => _row.GetRaw(i);

    /// <summary>
    /// Fetches a BYTE or TEXT column.
    ///
    /// BYTE arrives as bytes and TEXT as characters, so a driver may hand back
    /// either; a string is encoded rather than rejected, which is what a 4GL
    /// program reading a TEXT column into a BYTE variable expects.
    /// </summary>
    public void GetData(out byte[]? target, int i)
    {
        target = _row.GetRaw(i) switch
        {
            null => null,
            byte[] b => b,
            string s => System.Text.Encoding.UTF8.GetBytes(s),
            FglChar c => System.Text.Encoding.UTF8.GetBytes(c.ToString()),
            var other => System.Text.Encoding.UTF8.GetBytes(other.ToString() ?? string.Empty),
        };
    }

    // -- The out-parameter form. This is what a FETCH INTO emits: the target's
    //    declared type picks the overload, so the conversion follows the 4GL
    //    variable rather than the column.

    /// <summary>Fetches column <paramref name="i"/> into an INTEGER variable.</summary>
    public void GetData(out int? target, int i) => target = GetDataInt(i);

    /// <summary>Fetches column <paramref name="i"/> into a SMALLINT variable.</summary>
    public void GetData(out short? target, int i) => target = GetDataSmallInt(i);

    /// <summary>Fetches column <paramref name="i"/> into an INT8 variable.</summary>
    public void GetData(out long? target, int i) => target = GetDataBigInt(i);

    /// <summary>Fetches column <paramref name="i"/> into a FLOAT variable.</summary>
    public void GetData(out double? target, int i) => target = GetDataDouble(i);

    /// <summary>Fetches column <paramref name="i"/> into a SMALLFLOAT variable.</summary>
    public void GetData(out float? target, int i) => target = GetDataFloat(i);

    /// <summary>Fetches column <paramref name="i"/> into a DECIMAL variable.</summary>
    public void GetData(out decimal? target, int i) => target = GetDataDecimal(i);

    /// <summary>Fetches a DECIMAL(p,s) column, rounded to its declared scale.</summary>
    public void GetData(out decimal? target, int i, int precision, int scale) =>
        target = GetDataDecimal(i, precision, scale);

    /// <summary>Fetches column <paramref name="i"/> into a DATE variable.</summary>
    public void GetData(out DateOnly? target, int i) => target = GetDataDate(i);

    /// <summary>Fetches column <paramref name="i"/> into a DATETIME variable.</summary>
    public void GetData(out FglDateTime? target, int i) => target = GetDataDtime(i);

    /// <summary>
    /// Fetches a DATETIME column with its declared qualifiers.
    ///
    /// The generator emits the from/to units at every DATETIME fetch, because
    /// a DATETIME's precision is part of its type in 4GL - YEAR TO SECOND and
    /// YEAR TO FRACTION(3) are different types holding different things.
    /// </summary>
    public void GetData(out FglDateTime? target, int i, FglTimeUnit from, FglTimeUnit to) =>
        target = GetDataDtime(i, (int)from, (int)to);

    /// <summary>Fetches an INTERVAL column with its declared qualifiers.</summary>
    public void GetData(out FglInterval? target, int i, FglTimeUnit from, FglTimeUnit to) =>
        GetData(out target, i, new FglIntervalQualifier(from, to));

    /// <summary>
    /// Fetches an INTERVAL column, giving the value the qualifier the 4GL
    /// declared it with - including the leading precision, which decides how
    /// wide the leading field prints.
    /// </summary>
    public void GetData(out FglInterval? target, int i, FglIntervalQualifier qualifier)
    {
        object? raw = GetDataInterval(i, (int)qualifier.From, (int)qualifier.To);
        target = raw switch
        {
            null => null,
            // A value that arrives already qualified keeps its magnitude but
            // takes the declared precision - the column says how it is stored,
            // the declaration says how it is written.
            FglInterval v => new FglInterval(v.Units, qualifier),
            _ => qualifier.IsYearMonth
                ? Fgl.AsMonthSpan(raw) is FglInterval m ? new FglInterval(m.Units, qualifier) : null
                : Fgl.AsTimeSpan(raw) is FglInterval t ? new FglInterval(t.Units, qualifier) : null,
        };
    }

    /// <summary>Fetches column <paramref name="i"/> into a BOOLEAN variable.</summary>
    public void GetData(out bool? target, int i) => target = GetDataBoolean(i);

    /// <summary>Fetches column <paramref name="i"/> into a CHAR variable.</summary>
    public void GetData(out string? target, int i) => target = GetDataString(i);

    /// <summary>Fetches column <paramref name="i"/> into a CHAR(width) variable.</summary>
    public void GetData(out string? target, int i, int width) => target = GetDataString(i, width);

    /// <summary>Fetches column <paramref name="i"/> into a fixed-width CHAR variable.</summary>
    public void GetData(out FglChar target, int i, int width) =>
        target = FglChar.Char(width).Assign(_row.GetString(i));

    /// <summary>
    /// Releases the row.
    ///
    /// Generated code wraps a fetch in <c>using</c>, so this exists to satisfy
    /// it. A row holds no unmanaged handle - the reader it came from is owned by
    /// the cursor - so there is nothing to release.
    /// </summary>
    public void Dispose() { }
}
