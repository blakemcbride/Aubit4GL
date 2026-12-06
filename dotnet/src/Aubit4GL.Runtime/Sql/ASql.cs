namespace Aubit4GL;

/// <summary>
/// The SQL entry points generated code calls.
///
/// This is the throwing face of <see cref="FglSql"/>. Generated code wraps
/// every database operation in a try/catch built from the WHENEVER state at
/// that point in the 4GL source, so these methods raise
/// <see cref="ASqlException"/> on failure instead of reporting through STATUS
/// alone. STATUS and SQLCA are still set either way - a program that uses
/// WHENEVER CONTINUE and then tests STATUS sees what it expects.
///
/// It is reached as <c>SQL</c> from generated code, which is an instance
/// property on <see cref="FglModule"/>. That keeps the connection on the
/// session rather than in a static, so two programs can run in one process.
/// </summary>
public sealed partial class ASql
{
    private readonly FglSql _sql;
    private readonly FglStatus _status;
    private int _cursorSeq;

    internal ASql(FglSql sql, FglStatus status)
    {
        _sql = sql;
        _status = status;
    }

    /// <summary>The underlying SQL layer, for code that wants the direct API.</summary>
    public FglSql Session => _sql;

    /// <summary>
    /// Raises if the last operation failed.
    ///
    /// NOTFOUND is not a failure: 4GL reports end-of-data as STATUS 100 and
    /// carries on, so only a negative SQLCODE throws.
    /// </summary>
    internal static void ThrowOnError(FglStatus status, string what)
    {
        if (status.IsError)
        {
            throw new ASqlException(status.SqlCode,
                status.SqlErrm.Length > 0 ? status.SqlErrm : what);
        }
    }

    /// <summary>4GL DATABASE or CONNECT TO.</summary>
    public void Connect(string database)
    {
        _sql.Connect(database);
        ThrowOnError(_status, "cannot open database " + database);
    }

    /// <summary>4GL CLOSE DATABASE.</summary>
    public void Disconnect() => _sql.Disconnect();

    /// <summary>
    /// Collects host variables for a statement, a DISPLAY or an INPUT.
    /// </summary>
    public ASqlBinding BuildBinding(params object?[] values) => new(values);

    /// <summary>4GL PREPARE.</summary>
    public ASqlPrepare BuildPrepare(object? statementText)
    {
        string text = Fgl.AsString(statementText) ?? string.Empty;
        string name = "__prep" + (++_cursorSeq);
        _sql.Prepare(name, text);
        ThrowOnError(_status, "PREPARE failed");
        return new ASqlPrepare(_sql, name, text);
    }

    /// <summary>4GL DECLARE ... CURSOR FOR a literal statement.</summary>
    public ASqlCursor BuildCursor(ASqlCursorType type, string sql) =>
        BuildCursor(type, sql, null);

    /// <summary>4GL DECLARE ... CURSOR FOR a prepared statement.</summary>
    public ASqlCursor BuildCursor(ASqlCursorType type, ASqlPrepare statement) =>
        BuildCursor(type, statement.Name, null);

    /// <summary>4GL DECLARE ... CURSOR FOR ... , with an opening binding.</summary>
    public ASqlCursor BuildCursor(ASqlCursorType type, string sql, ASqlBinding? binding)
    {
        bool scroll = type is ASqlCursorType.ScrollCursor or ASqlCursorType.ScrollCursorWithHold;
        FglCursor cursor = _sql.Declare("__cur" + (++_cursorSeq), sql, scroll);
        return new ASqlCursor(cursor, _status, type);
    }

    /// <summary>4GL EXECUTE, or a statement run directly - INSERT, UPDATE, DELETE, DDL.</summary>
    public int ASqlExecute(string sql)
    {
        int rows = _sql.Execute(sql);
        ThrowOnError(_status, "SQL statement failed");
        return rows;
    }

    /// <summary>4GL EXECUTE ... USING host variables.</summary>
    public int ASqlExecute(string sql, ASqlBinding binding)
    {
        int rows = _sql.Execute(sql, binding.ToArray());
        ThrowOnError(_status, "SQL statement failed");
        return rows;
    }

    /// <summary>4GL EXECUTE of a prepared statement.</summary>
    public int ASqlExecute(ASqlPrepare statement) => ASqlExecute(statement.Name);

    /// <summary>4GL EXECUTE ... USING, of a prepared statement.</summary>
    public int ASqlExecute(ASqlPrepare statement, ASqlBinding binding) =>
        ASqlExecute(statement.Name, binding);

    /// <summary>
    /// 4GL SELECT ... INTO - a singleton select.
    ///
    /// Returns null when there is no row, having set STATUS to NOTFOUND. A
    /// second matching row is what Informix reports as SQLCODE -284, and the
    /// underlying layer raises it the same way.
    /// </summary>
    public ASqlResult? ASqlExecuteInto(string sql)
    {
        FglRow? row = _sql.SelectOne(sql);
        ThrowOnError(_status, "SELECT failed");
        return row is null ? null : new ASqlResult(row);
    }

    /// <summary>4GL SELECT ... INTO ... USING host variables.</summary>
    public ASqlResult? ASqlExecuteInto(string sql, ASqlBinding binding)
    {
        FglRow? row = _sql.SelectOne(sql, binding.ToArray());
        ThrowOnError(_status, "SELECT failed");
        return row is null ? null : new ASqlResult(row);
    }

    /// <summary>4GL SELECT ... INTO, of a prepared statement.</summary>
    public ASqlResult? ASqlExecuteInto(ASqlPrepare statement, ASqlBinding binding) =>
        ASqlExecuteInto(statement.Name, binding);

    /// <summary>
    /// 4GL OPTIONS SQL INTERRUPT ON / OFF.
    ///
    /// Says whether an interrupt should abandon a running statement. Whether it
    /// can actually be honoured is the driver's business - it is recorded here
    /// either way, so a program can ask what it asked for.
    /// </summary>
    public void SetInterrupt(bool on) => SqlInterrupt = on;

    /// <summary>4GL OPTIONS SQL INTERRUPT ON.</summary>
    public void SqlInterruptOn() => SetInterrupt(true);

    /// <summary>4GL OPTIONS SQL INTERRUPT OFF.</summary>
    public void SqlInterruptOff() => SetInterrupt(false);

    /// <summary>Whether SQL statements may be interrupted.</summary>
    public bool SqlInterrupt { get; private set; }

    /// <summary>
    /// 4GL CLOSE DATABASE.
    ///
    /// Distinct from Disconnect only in name: 4GL has both spellings, and a
    /// program that closes a database is expected to be able to open another
    /// afterwards, which this leaves it free to do.
    /// </summary>
    public void CloseDatabase() => _sql.Disconnect();

    /// <summary>4GL BEGIN WORK.</summary>
    public void BeginWork()
    {
        _sql.Begin();
        ThrowOnError(_status, "BEGIN WORK failed");
    }

    /// <summary>4GL COMMIT WORK.</summary>
    public void CommitWork()
    {
        _sql.Commit();
        ThrowOnError(_status, "COMMIT WORK failed");
    }

    /// <summary>4GL ROLLBACK WORK.</summary>
    public void RollbackWork()
    {
        _sql.Rollback();
        ThrowOnError(_status, "ROLLBACK WORK failed");
    }
}
