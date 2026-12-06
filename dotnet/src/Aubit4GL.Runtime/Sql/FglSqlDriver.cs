using System.Data.Common;

namespace Aubit4GL;

/// <summary>
/// A database back end.
///
/// This mirrors what the C runtime does with lib/libsql/&lt;database&gt;/ - a
/// driver per engine, chosen at run time by A4GL_SQLTYPE - rather than binding
/// the runtime to one vendor. The 2009 C# code was built directly on
/// IBM.Data.Informix and named its types Ifx*, which made Informix the only
/// possibility; nothing here knows about Informix at all.
///
/// A driver carries the two things that genuinely differ between engines: how
/// to open a connection, and the dialect details a 4GL program would otherwise
/// have to care about.
/// </summary>
public interface IFglSqlDriver
{
    /// <summary>Driver name as A4GL_SQLTYPE spells it, e.g. "SQLITE", "POSTGRES".</summary>
    string Name { get; }

    /// <summary>Opens a connection for a 4GL database name.</summary>
    DbConnection CreateConnection(string database);

    /// <summary>
    /// The placeholder for parameter <paramref name="index"/>. Informix and
    /// ODBC take a positional "?", Npgsql and SQLite want a name.
    /// </summary>
    string ParameterName(int index);

    /// <summary>
    /// How to read back the SERIAL value the last INSERT generated, for
    /// SQLCA.SQLERRD[2]. Null when the engine has no such notion.
    /// </summary>
    string? LastSerialQuery { get; }

    /// <summary>
    /// Rewrites 4GL/Informix SQL into this engine's dialect. The C runtime
    /// does this in lib/libsqlparse; drivers that need no rewriting return the
    /// statement unchanged.
    /// </summary>
    string Translate(string sql);
}

/// <summary>
/// A driver built from a connection-string factory, for any ADO.NET provider
/// that is close enough to standard SQL to need no rewriting.
/// </summary>
public class AdoSqlDriver : IFglSqlDriver
{
    private readonly Func<string, DbConnection> _open;

    /// <summary>Creates a driver.</summary>
    public AdoSqlDriver(string name, Func<string, DbConnection> open) 
    {
        Name = name;
        _open = open;
    }

    /// <inheritdoc/>
    public string Name { get; }

    /// <inheritdoc/>
    public virtual DbConnection CreateConnection(string database) => _open(database);

    /// <inheritdoc/>
    public virtual string ParameterName(int index) => "@p" + index;

    /// <inheritdoc/>
    public virtual string? LastSerialQuery => null;

    /// <inheritdoc/>
    public virtual string Translate(string sql) => sql;
}

/// <summary>
/// The drivers this process knows about, selected the way the C runtime
/// selects its plug-ins: by name, defaulting to A4GL_SQLTYPE.
/// </summary>
public static class FglSqlDrivers
{
    private static readonly Dictionary<string, IFglSqlDriver> Registry =
        new(StringComparer.OrdinalIgnoreCase);

    /// <summary>Makes a driver available under its name.</summary>
    public static void Register(IFglSqlDriver driver) => Registry[driver.Name] = driver;

    /// <summary>Driver names currently registered.</summary>
    public static IEnumerable<string> Registered => Registry.Keys;

    /// <summary>
    /// Finds a driver by name, or by A4GL_SQLTYPE when no name is given -
    /// the same environment variable the C runtime reads.
    /// </summary>
    public static IFglSqlDriver Resolve(string? name = null)
    {
        name ??= Environment.GetEnvironmentVariable("A4GL_SQLTYPE");
        if (string.IsNullOrEmpty(name))
        {
            if (Registry.Count == 1) return Registry.Values.First();
            throw new InvalidOperationException(
                "No SQL driver named and A4GL_SQLTYPE is not set. Registered: "
                + (Registry.Count == 0 ? "none" : string.Join(", ", Registry.Keys)));
        }
        if (Registry.TryGetValue(name, out IFglSqlDriver? d)) return d;
        throw new InvalidOperationException(
            $"No SQL driver '{name}'. Registered: "
            + (Registry.Count == 0 ? "none" : string.Join(", ", Registry.Keys)));
    }

    /// <summary>Forgets every driver. For tests.</summary>
    public static void Clear() => Registry.Clear();
}
