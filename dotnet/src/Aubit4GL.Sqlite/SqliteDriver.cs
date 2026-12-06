using System.Data.Common;
using Microsoft.Data.Sqlite;

namespace Aubit4GL.Sqlite;

/// <summary>
/// The SQLite back end.
///
/// It lives in its own assembly for the same reason the C runtime keeps each
/// engine in lib/libsql/&lt;database&gt;/: the core runtime must not carry a
/// dependency on any one database. A deployment references the drivers it
/// wants and registers them; nothing else changes.
/// </summary>
public sealed class SqliteDriver : IFglSqlDriver
{
    private readonly Func<string, string> _connectionString;

    /// <summary>
    /// Creates the driver. <paramref name="connectionString"/> maps a 4GL
    /// database name to a SQLite connection string; the default treats the
    /// name as a file path, which is what DATABASE stores7 should mean here.
    /// </summary>
    public SqliteDriver(Func<string, string>? connectionString = null) =>
        _connectionString = connectionString ?? (db => $"Data Source={db}");

    /// <inheritdoc/>
    public string Name => "SQLITE";

    /// <inheritdoc/>
    public DbConnection CreateConnection(string database) =>
        new SqliteConnection(_connectionString(database));

    /// <inheritdoc/>
    public string ParameterName(int index) => "$p" + index;

    /// <summary>
    /// SQLite's answer to Informix's SQLCA.SQLERRD[2]: the rowid the last
    /// INSERT produced, which is what a SERIAL column maps onto.
    /// </summary>
    public string? LastSerialQuery => "SELECT last_insert_rowid()";

    /// <summary>
    /// Informix-isms SQLite does not accept. Kept deliberately small - this
    /// is the seam where lib/libsqlparse's job lands, not a SQL parser.
    /// </summary>
    public string Translate(string sql) => sql;
}
