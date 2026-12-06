namespace Aubit4GL;

/// <summary>
/// What kind of cursor a DECLARE asked for.
///
/// The four cases are the two independent 4GL options - SCROLL and WITH HOLD -
/// crossed, plus the insert cursor, which is a different thing entirely: it
/// buffers rows for a PUT rather than returning any.
/// </summary>
public enum ASqlCursorType
{
    /// <summary>DECLARE ... CURSOR FOR - forward only, closed by a commit.</summary>
    Cursor,

    /// <summary>DECLARE ... CURSOR WITH HOLD - survives a commit.</summary>
    CursorWithHold,

    /// <summary>DECLARE ... SCROLL CURSOR - repositionable.</summary>
    ScrollCursor,

    /// <summary>DECLARE ... SCROLL CURSOR WITH HOLD.</summary>
    ScrollCursorWithHold,

    /// <summary>DECLARE ... CURSOR FOR INSERT INTO - buffers rows for PUT.</summary>
    InsertCursor,
}

/// <summary>
/// A SQL error, thrown so that generated code can apply WHENEVER.
///
/// The generator wraps every database operation in a try/catch whose handler is
/// whatever WHENEVER ERROR was in force at that point in the source. That only
/// works if the operation throws, so this layer raises rather than swallowing -
/// which is the one behavioural difference between it and <see cref="FglSql"/>,
/// whose methods report through STATUS instead.
/// </summary>
public class ASqlException : Exception
{
    /// <summary>Creates the exception from a SQL code and message.</summary>
    public ASqlException(int sqlCode, string message, Exception? inner = null)
        : base(message, inner) => SqlCode = sqlCode;

    /// <summary>The 4GL SQLCA.SQLCODE for this failure.</summary>
    public int SqlCode { get; }
}

/// <summary>
/// A declared cursor.
///
/// Generated code holds one of these per DECLARE as a field, opens it, fetches
/// from it in a loop, and disposes it. <see cref="Fetch"/> returning null is
/// how end-of-data arrives - it is not an error, and it sets STATUS to NOTFOUND
/// exactly as 4GL does.
/// </summary>
public sealed class ASqlCursor : IDisposable
{
    private readonly FglCursor _cursor;
    private readonly FglStatus _status;
    private readonly ASqlCursorType _type;

    internal ASqlCursor(FglCursor cursor, FglStatus status, ASqlCursorType type)
    {
        _cursor = cursor;
        _status = status;
        _type = type;
    }

    /// <summary>What kind of cursor this is.</summary>
    public ASqlCursorType CursorType => _type;

    /// <summary>Whether the cursor can be repositioned.</summary>
    public bool IsScroll =>
        _type is ASqlCursorType.ScrollCursor or ASqlCursorType.ScrollCursorWithHold;

    /// <summary>Whether the cursor survives a COMMIT.</summary>
    public bool WithHold =>
        _type is ASqlCursorType.CursorWithHold or ASqlCursorType.ScrollCursorWithHold;

    /// <summary>4GL OPEN cursor, with no USING clause.</summary>
    public void Open() => Open(new ASqlBinding());

    /// <summary>4GL OPEN cursor USING host variables.</summary>
    public void Open(ASqlBinding binding)
    {
        _cursor.Open(binding.ToArray());
        ASql.ThrowOnError(_status, "OPEN failed");
    }

    /// <summary>
    /// 4GL FETCH. Returns null at end of data, having set STATUS to NOTFOUND.
    /// </summary>
    public ASqlResult? Fetch()
    {
        FglRow? row = _cursor.Fetch();
        ASql.ThrowOnError(_status, "FETCH failed");
        return row is null ? null : new ASqlResult(row);
    }

    /// <summary>4GL FETCH with a direction, for a SCROLL cursor.</summary>
    public ASqlResult? Fetch(FetchDirection direction, int offset = 0)
    {
        FglRow? row = _cursor.Fetch(direction, offset);
        ASql.ThrowOnError(_status, "FETCH failed");
        return row is null ? null : new ASqlResult(row);
    }

    /// <summary>4GL FETCH FIRST, for a SCROLL cursor.</summary>
    public ASqlResult? FetchFirst() => Fetch(FetchDirection.First);

    /// <summary>4GL FETCH LAST.</summary>
    public ASqlResult? FetchLast() => Fetch(FetchDirection.Last);

    /// <summary>4GL FETCH NEXT.</summary>
    public ASqlResult? FetchNext() => Fetch(FetchDirection.Next);

    /// <summary>4GL FETCH PREVIOUS.</summary>
    public ASqlResult? FetchPrevious() => Fetch(FetchDirection.Previous);

    /// <summary>4GL FETCH PRIOR - the same as PREVIOUS.</summary>
    public ASqlResult? FetchPrior() => Fetch(FetchDirection.Previous);

    /// <summary>4GL FETCH ABSOLUTE n.</summary>
    public ASqlResult? FetchAbsolute(int? position) =>
        Fetch(FetchDirection.Absolute, position ?? 1);

    /// <summary>4GL FETCH RELATIVE n.</summary>
    public ASqlResult? FetchRelative(int? offset) =>
        Fetch(FetchDirection.Relative, offset ?? 0);

    /// <summary>4GL PUT cursor FROM values.</summary>
    public void Put(ASqlBinding binding)
    {
        _cursor.Put(binding.ToArray());
        ASql.ThrowOnError(_status, "PUT failed");
    }

    /// <summary>4GL PUT with no FROM clause.</summary>
    public void Put() => Put(new ASqlBinding());

    /// <summary>
    /// 4GL FLUSH - writes the insert buffer.
    ///
    /// Nothing is buffered here (see FglCursor.Put), so there is nothing left
    /// to write; the status is cleared so a program testing it after FLUSH
    /// sees the success it expects.
    /// </summary>
    public void Flush() => _status.Success();

    /// <summary>4GL CLOSE cursor.</summary>
    public void Close() => _cursor.Close();

    /// <inheritdoc/>
    public void Dispose() => _cursor.Dispose();
}

/// <summary>
/// A PREPAREd statement.
///
/// 4GL prepares by name into the session, so this is a handle to that name
/// rather than a driver-level prepared statement.
/// </summary>
public sealed class ASqlPrepare
{
    private readonly FglSql _sql;

    internal ASqlPrepare(FglSql sql, string name, string text)
    {
        _sql = sql;
        Name = name;
        Text = text;
    }

    /// <summary>The name the statement was prepared under.</summary>
    public string Name { get; }

    /// <summary>The statement text as prepared.</summary>
    public string Text { get; }

    /// <summary>4GL FREE.</summary>
    public void Free() => _sql.Free(Name);

    /// <inheritdoc/>
    public override string ToString() => Name;
}
