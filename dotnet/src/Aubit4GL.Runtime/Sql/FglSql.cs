using System.Data;
using System.Data.Common;
using System.Text;

namespace Aubit4GL;

/// <summary>Raised when a SQL statement fails and WHENEVER ERROR is STOP.</summary>
public class FglSqlException : Exception
{
    /// <summary>SQLCA.SQLCODE at the point of failure.</summary>
    public int SqlCode { get; }

    /// <summary>Creates the exception.</summary>
    public FglSqlException(int sqlCode, string message, Exception? inner = null)
        : base(message, inner) => SqlCode = sqlCode;
}

/// <summary>What happens after a failing SQL statement - 4GL's WHENEVER ERROR.</summary>
public enum WheneverAction
{
    /// <summary>Carry on; the program is expected to test STATUS.</summary>
    Continue,
    /// <summary>Stop the program. This is 4GL's default.</summary>
    Stop,
}

/// <summary>
/// The SQL half of a session.
///
/// Built on <see cref="DbConnection"/> rather than one vendor's driver: the C
/// runtime supports nine back ends and the .NET one should not be Informix-only
/// by construction, as the 2009 code was (its types were named Ifx*).
/// </summary>
public sealed class FglSql : IDisposable
{
    private readonly FglStatus _status;
    private readonly IFglSqlDriver _driver;
    private readonly Dictionary<string, string> _prepared = new(StringComparer.OrdinalIgnoreCase);
    private DbConnection? _connection;
    private DbTransaction? _transaction;

    /// <summary>Creates the SQL layer over a driver.</summary>
    public FglSql(FglStatus status, IFglSqlDriver driver)
    {
        _status = status;
        _driver = driver;
    }

    /// <summary>
    /// Creates the SQL layer over a bare connection factory, for a provider
    /// that needs no dialect handling.
    /// </summary>
    public FglSql(FglStatus status, Func<string, DbConnection> connect)
        : this(status, new AdoSqlDriver("ADO", connect)) { }

    /// <summary>The back end in use.</summary>
    public IFglSqlDriver Driver => _driver;

    /// <summary>What to do when a statement fails. 4GL defaults to STOP.</summary>
    public WheneverAction WheneverError { get; set; } = WheneverAction.Stop;

    /// <summary>True once a database is open.</summary>
    public bool IsConnected => _connection?.State == ConnectionState.Open;

    /// <summary>The open connection, for code that needs the provider directly.</summary>
    public DbConnection Connection =>
        _connection ?? throw new InvalidOperationException(
            "No database is open. 4GL DATABASE or CONNECT TO must run first.");

    /// <summary>4GL DATABASE / CONNECT TO.</summary>
    public void Connect(string database)
    {
        Disconnect();
        try
        {
            _connection = _driver.CreateConnection(database);
            if (_connection.State != ConnectionState.Open) _connection.Open();
            _status.Success();
        }
        catch (Exception ex)
        {
            _connection = null;
            Fail(ex, $"Cannot open database '{database}'");
        }
    }

    /// <summary>4GL CLOSE DATABASE / DISCONNECT.</summary>
    public void Disconnect()
    {
        _transaction?.Dispose();
        _transaction = null;
        _connection?.Dispose();
        _connection = null;
    }

    /// <summary>4GL PREPARE. The text is kept under its 4GL statement id.</summary>
    public void Prepare(string name, string sql) => _prepared[name] = sql;

    /// <summary>4GL FREE, for a prepared statement.</summary>
    public void Free(string name) => _prepared.Remove(name);

    internal string Resolve(string nameOrSql) =>
        _prepared.TryGetValue(nameOrSql, out string? sql) ? sql : nameOrSql;

    /// <summary>
    /// Runs a statement that returns no rows - INSERT, UPDATE, DELETE, or any
    /// DDL - and reports the row count through SQLCA.SQLERRD[3].
    /// </summary>
    public int Execute(string sqlOrPreparedName, params object?[] args)
    {
        try
        {
            string sql = Resolve(sqlOrPreparedName);
            using DbCommand cmd = NewCommand(sql, args);
            int rows = cmd.ExecuteNonQuery();
            _status.Success(rows);
            CaptureSerial(sql);
            return rows;
        }
        catch (Exception ex)
        {
            Fail(ex, "SQL statement failed");
            return 0;
        }
    }

    /// <summary>
    /// Runs a query expected to return one row - 4GL SELECT ... INTO.
    /// Sets STATUS to NOTFOUND (100) when there is none.
    /// </summary>
    public FglRow? SelectOne(string sqlOrPreparedName, params object?[] args)
    {
        try
        {
            using DbCommand cmd = NewCommand(Resolve(sqlOrPreparedName), args);
            using DbDataReader reader = cmd.ExecuteReader();
            if (!reader.Read())
            {
                _status.SetNotFound();
                return null;
            }
            FglRow row = FglRow.From(reader, NameMap(reader));
            _status.Success(1);
            return row;
        }
        catch (Exception ex)
        {
            Fail(ex, "SELECT failed");
            return null;
        }
    }

    /// <summary>4GL DECLARE ... CURSOR FOR.</summary>
    public FglCursor Declare(string name, string sqlOrPreparedName, bool scroll = false) =>
        new(name, Resolve(sqlOrPreparedName), this, _status, scroll);

    /// <summary>4GL BEGIN WORK.</summary>
    public void Begin()
    {
        try { _transaction = Connection.BeginTransaction(); _status.Success(); }
        catch (Exception ex) { Fail(ex, "BEGIN WORK failed"); }
    }

    /// <summary>4GL COMMIT WORK.</summary>
    public void Commit()
    {
        try { _transaction?.Commit(); _transaction = null; _status.Success(); }
        catch (Exception ex) { Fail(ex, "COMMIT WORK failed"); }
    }

    /// <summary>4GL ROLLBACK WORK.</summary>
    public void Rollback()
    {
        try { _transaction?.Rollback(); _transaction = null; _status.Success(); }
        catch (Exception ex) { Fail(ex, "ROLLBACK WORK failed"); }
    }

    /// <summary>
    /// After an INSERT, read back whatever SERIAL value the engine generated
    /// so SQLCA.SQLERRD[2] holds it, as 4GL programs expect. Engines differ on
    /// how that is asked for, so the driver supplies the query.
    /// </summary>
    private void CaptureSerial(string sql)
    {
        if (_driver.LastSerialQuery is not { } query) return;
        if (!sql.TrimStart().StartsWith("INSERT", StringComparison.OrdinalIgnoreCase)) return;
        try
        {
            using DbCommand cmd = Connection.CreateCommand();
            cmd.Transaction = _transaction;
            cmd.CommandText = query;
            object? value = cmd.ExecuteScalar();
            _status.SerialValue = value is null or DBNull ? 0 : Convert.ToInt64(value);
        }
        catch
        {
            // A table with no SERIAL column is normal, not an error - leave
            // SQLERRD[2] alone rather than failing the INSERT that succeeded.
        }
    }

    internal DbCommand NewCommand(string sql, object?[] args)
    {
        DbCommand cmd = Connection.CreateCommand();
        cmd.Transaction = _transaction;
        cmd.CommandText = Bind(_driver.Translate(sql), _driver.ParameterName, out string[] names);
        for (int i = 0; i < args.Length; i++)
        {
            DbParameter p = cmd.CreateParameter();
            p.ParameterName = names[i];
            p.Value = args[i] ?? DBNull.Value;
            cmd.Parameters.Add(p);
        }
        return cmd;
    }

    internal static Dictionary<string, int> NameMap(DbDataReader reader)
    {
        var map = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (int i = 0; i < reader.FieldCount; i++) map[reader.GetName(i)] = i;
        return map;
    }

    /// <summary>
    /// Rewrites 4GL's positional <c>?</c> placeholders as named parameters,
    /// which is what most ADO.NET providers want.
    ///
    /// The scan skips string literals and comments, because a question mark
    /// inside 'why?' is data, not a placeholder - substituting it would
    /// corrupt the value and produce a parameter count mismatch.
    /// </summary>
    internal static string Bind(string sql, Func<int, string> nameFor, out string[] names)
    {
        var list = new List<string>();
        var sb = new StringBuilder(sql.Length + 16);
        bool inSingle = false, inDouble = false, inLineComment = false, inBlockComment = false;

        for (int i = 0; i < sql.Length; i++)
        {
            char c = sql[i];
            char next = i + 1 < sql.Length ? sql[i + 1] : '\0';

            if (inLineComment) { if (c == '\n') inLineComment = false; sb.Append(c); continue; }
            if (inBlockComment)
            {
                if (c == '*' && next == '/') { inBlockComment = false; sb.Append("*/"); i++; continue; }
                sb.Append(c); continue;
            }
            if (inSingle)
            {
                sb.Append(c);
                if (c == '\'') { if (next == '\'') { sb.Append(next); i++; } else inSingle = false; }
                continue;
            }
            if (inDouble)
            {
                sb.Append(c);
                if (c == '"') inDouble = false;
                continue;
            }

            switch (c)
            {
                case '\'': inSingle = true; sb.Append(c); break;
                case '"': inDouble = true; sb.Append(c); break;
                case '-' when next == '-': inLineComment = true; sb.Append("--"); i++; break;
                case '/' when next == '*': inBlockComment = true; sb.Append("/*"); i++; break;
                case '?':
                    string name = nameFor (list.Count);
                    list.Add(name);
                    sb.Append(name);
                    break;
                default: sb.Append(c); break;
            }
        }

        names = list.ToArray();
        return sb.ToString();
    }

    internal void Fail(Exception ex, string context)
    {
        int code = ex is DbException dbe && dbe.ErrorCode != 0 ? dbe.ErrorCode : -1;
        if (code > 0) code = -code;
        _status.Failure(code, ex.Message);
        if (WheneverError == WheneverAction.Stop)
            throw new FglSqlException(code, $"{context}: {ex.Message}", ex);
    }

    /// <inheritdoc/>
    public void Dispose() => Disconnect();
}
