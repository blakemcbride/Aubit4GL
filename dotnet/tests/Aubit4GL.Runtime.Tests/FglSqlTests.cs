using System.Data.Common;
using Aubit4GL;
using Microsoft.Data.Sqlite;
using Aubit4GL.Sqlite;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// Exercised against real SQLite rather than a mock. A fake would agree with
/// whatever the runtime does; a real provider disagrees when the runtime is
/// wrong, which is the point.
/// </summary>
public class FglSqlTests : IDisposable
{
    private readonly SqliteConnection _keepAlive;
    private readonly string _dbName;
    private readonly FglSession _session;

    public FglSqlTests()
    {
        // A shared-cache in-memory database lives only while a connection to
        // it is open, so one is held for the lifetime of the test.
        _dbName = "db" + Guid.NewGuid().ToString("N");
        string cs = $"Data Source={_dbName};Mode=Memory;Cache=Shared";
        _keepAlive = new SqliteConnection(cs);
        _keepAlive.Open();

        _session = new FglSession(new SqliteDriver(_ => cs));
        _session.Sql.Connect(_dbName);
        _session.Sql.Execute(
            "CREATE TABLE customer (customer_num INTEGER PRIMARY KEY, fname TEXT, balance REAL)");
    }

    public void Dispose() { _session.Dispose(); _keepAlive.Dispose(); }

    private void Seed()
    {
        _session.Sql.Execute("INSERT INTO customer VALUES (?, ?, ?)", 101, "Ludwig", 12.50m);
        _session.Sql.Execute("INSERT INTO customer VALUES (?, ?, ?)", 102, "Carole", 0m);
        _session.Sql.Execute("INSERT INTO customer VALUES (?, ?, ?)", 103, "Philip", null);
    }

    [Fact]
    public void Connecting_opens_the_database()
    {
        Assert.True(_session.Sql.IsConnected);
        Assert.Equal(0, _session.Status.SqlCode);
    }

    [Fact]
    public void Insert_reports_its_row_count_through_sqlerrd_3()
    {
        int rows = _session.Sql.Execute(
            "INSERT INTO customer VALUES (?, ?, ?)", 1, "Ludwig", 10m);
        Assert.Equal(1, rows);
        Assert.Equal(1, _session.Status.RowsProcessed);
        Assert.Equal(1, _session.Status[3]);      // the same thing, written as 4GL writes it
        Assert.Equal(0, _session.Status.SqlCode);
    }

    [Fact]
    public void Select_into_returns_the_row()
    {
        Seed();
        FglRow? row = _session.Sql.SelectOne(
            "SELECT customer_num, fname FROM customer WHERE customer_num = ?", 101);
        Assert.NotNull(row);
        Assert.Equal(101, row!.GetInt(0));
        Assert.Equal("Ludwig", row.GetString(1));
        Assert.Equal(0, _session.Status.SqlCode);
    }

    [Fact]
    public void No_row_sets_status_to_NOTFOUND_rather_than_an_error()
    {
        Seed();
        FglRow? row = _session.Sql.SelectOne(
            "SELECT fname FROM customer WHERE customer_num = ?", 999);
        Assert.Null(row);
        Assert.Equal(100, _session.Status.SqlCode);
        Assert.True(_session.Status.IsNotFound);
        Assert.False(_session.Status.IsError);   // NOTFOUND is not a failure
    }

    [Fact]
    public void Sql_null_reads_back_as_4gl_null()
    {
        Seed();
        FglRow? row = _session.Sql.SelectOne(
            "SELECT balance FROM customer WHERE customer_num = ?", 103);
        Assert.NotNull(row);
        Assert.True(row!.IsNull(0));
        Assert.Null(row.GetDecimal(0));
    }

    [Fact]
    public void Foreach_walks_every_row_then_closes_the_cursor()
    {
        Seed();
        using FglCursor c = _session.Sql.Declare("c_cust", "SELECT fname FROM customer ORDER BY customer_num");
        var names = c.ForEach().Select(r => r.GetString(0)).ToList();
        Assert.Equal(new[] { "Ludwig", "Carole", "Philip" }, names);
        Assert.False(c.IsOpen);                 // closed on the way out
        Assert.Equal(100, _session.Status.SqlCode);   // ended on NOTFOUND, as 4GL does
    }

    [Fact]
    public void Breaking_out_of_foreach_still_closes_the_cursor()
    {
        Seed();
        using FglCursor c = _session.Sql.Declare("c_cust", "SELECT fname FROM customer");
        foreach (FglRow row in c.ForEach()) break;
        Assert.False(c.IsOpen);
    }

    // -- SCROLL cursors

    [Fact]
    public void A_scroll_cursor_can_move_in_both_directions()
    {
        Seed();
        using FglCursor c = _session.Sql.Declare(
            "c_scroll", "SELECT fname FROM customer ORDER BY customer_num", scroll: true);
        c.Open();
        Assert.Equal(3, c.RowCount);

        Assert.Equal("Ludwig", c.Fetch(FetchDirection.First)!.GetString(0));
        Assert.Equal("Carole", c.Fetch(FetchDirection.Next)!.GetString(0));
        Assert.Equal("Ludwig", c.Fetch(FetchDirection.Previous)!.GetString(0));
        Assert.Equal("Philip", c.Fetch(FetchDirection.Last)!.GetString(0));
        Assert.Equal("Carole", c.Fetch(FetchDirection.Absolute, 2)!.GetString(0));
        Assert.Equal("Carole", c.Fetch(FetchDirection.Current)!.GetString(0));
    }

    [Fact]
    public void Fetching_off_the_end_sets_NOTFOUND_and_leaves_the_position_alone()
    {
        Seed();
        using FglCursor c = _session.Sql.Declare(
            "c_scroll", "SELECT fname FROM customer ORDER BY customer_num", scroll: true);
        c.Open();
        c.Fetch(FetchDirection.First);
        Assert.Null(c.Fetch(FetchDirection.Previous));      // off the front
        Assert.Equal(100, _session.Status.SqlCode);
        // the cursor did not move, so CURRENT still answers
        Assert.Equal("Ludwig", c.Fetch(FetchDirection.Current)!.GetString(0));
    }

    [Fact]
    public void A_plain_cursor_refuses_to_scroll_instead_of_quietly_going_forward()
    {
        Seed();
        _session.Sql.WheneverError = WheneverAction.Continue;
        using FglCursor c = _session.Sql.Declare("c_plain", "SELECT fname FROM customer");
        c.Open();
        c.Fetch();
        Assert.Null(c.Fetch(FetchDirection.Previous));
        Assert.True(_session.Status.IsError);
        Assert.Contains("SCROLL", _session.Status.SqlErrm);
    }

    // -- WHENEVER ERROR

    [Fact]
    public void Whenever_error_stop_throws()
    {
        _session.Sql.WheneverError = WheneverAction.Stop;
        Assert.Throws<FglSqlException>(() => _session.Sql.Execute("SELECT * FROM no_such_table"));
    }

    [Fact]
    public void Whenever_error_continue_records_the_failure_and_carries_on()
    {
        _session.Sql.WheneverError = WheneverAction.Continue;
        _session.Sql.Execute("SELECT * FROM no_such_table");
        Assert.True(_session.Status.IsError);
        Assert.True(_session.Status.SqlCode < 0);
        Assert.NotEqual(string.Empty, _session.Status.SqlErrm);
    }

    // -- transactions

    [Fact]
    public void Rollback_undoes_the_work()
    {
        Seed();
        _session.Sql.Begin();
        _session.Sql.Execute("DELETE FROM customer");
        _session.Sql.Rollback();
        FglRow? row = _session.Sql.SelectOne("SELECT COUNT(*) FROM customer");
        Assert.Equal(3, row!.GetInt(0));
    }

    [Fact]
    public void Prepared_statements_are_reachable_by_their_4gl_name()
    {
        Seed();
        _session.Sql.Prepare("s_get", "SELECT fname FROM customer WHERE customer_num = ?");
        Assert.Equal("Carole", _session.Sql.SelectOne("s_get", 102)!.GetString(0));
    }
}

public class SqlPlaceholderTests
{
    [Fact]
    public void Question_marks_become_named_parameters()
    {
        string sql = FglSql.Bind("INSERT INTO t VALUES (?, ?, ?)", i => "@p" + i, out string[] names);
        Assert.Equal("INSERT INTO t VALUES (@p0, @p1, @p2)", sql);
        Assert.Equal(new[] { "@p0", "@p1", "@p2" }, names);
    }

    [Fact]
    public void A_question_mark_inside_a_string_literal_is_data_not_a_placeholder()
    {
        // The bug this prevents: 'why?' becoming 'why@p1', which both corrupts
        // the value and leaves the parameter count wrong.
        string sql = FglSql.Bind("UPDATE t SET note = 'why?' WHERE id = ?", i => "@p" + i, out string[] names);
        Assert.Equal("UPDATE t SET note = 'why?' WHERE id = @p0", sql);
        Assert.Single(names);
    }

    [Fact]
    public void Escaped_quotes_inside_literals_are_handled()
    {
        string sql = FglSql.Bind("SELECT 'it''s a ?' , ?", i => "@p" + i, out string[] names);
        Assert.Equal("SELECT 'it''s a ?' , @p0", sql);
        Assert.Single(names);
    }

    [Fact]
    public void Question_marks_in_comments_are_left_alone()
    {
        string sql = FglSql.Bind("SELECT 1 -- really?\nWHERE x = ?", i => "@p" + i, out string[] names);
        Assert.Contains("-- really?", sql);
        Assert.Contains("@p0", sql);
        Assert.Single(names);
    }
}

/// <summary>
/// The database layer must not assume any one engine. These pin that: a
/// driver is chosen by name or by A4GL_SQLTYPE, exactly as the C runtime
/// picks its lib/libsql plug-in.
/// </summary>
public class FglSqlDriverTests : IDisposable
{
    public FglSqlDriverTests() => FglSqlDrivers.Clear();
    public void Dispose() => FglSqlDrivers.Clear();

    [Fact]
    public void A_driver_is_selected_by_name()
    {
        FglSqlDrivers.Register(new SqliteDriver());
        Assert.Equal("SQLITE", FglSqlDrivers.Resolve("SQLITE").Name);
    }

    [Fact]
    public void A4GL_SQLTYPE_selects_the_driver_as_it_does_in_the_C_runtime()
    {
        FglSqlDrivers.Register(new SqliteDriver());
        FglSqlDrivers.Register(new AdoSqlDriver("POSTGRES", _ => throw new NotSupportedException()));
        Environment.SetEnvironmentVariable("A4GL_SQLTYPE", "POSTGRES");
        try
        {
            Assert.Equal("POSTGRES", FglSqlDrivers.Resolve().Name);
        }
        finally { Environment.SetEnvironmentVariable("A4GL_SQLTYPE", null); }
    }

    [Fact]
    public void An_unknown_driver_says_what_is_available()
    {
        FglSqlDrivers.Register(new SqliteDriver());
        var ex = Assert.Throws<InvalidOperationException>(() => FglSqlDrivers.Resolve("ORACLE"));
        Assert.Contains("SQLITE", ex.Message);
    }

    [Fact]
    public void Each_driver_supplies_its_own_placeholder_style()
    {
        // Informix and ODBC take a positional ?, SQLite and Npgsql want a name.
        Assert.Equal("$p0", new SqliteDriver().ParameterName(0));
        Assert.Equal("@p0", new AdoSqlDriver("X", _ => null!).ParameterName(0));

        string sql = FglSql.Bind("SELECT ? , ?", new SqliteDriver().ParameterName, out string[] n);
        Assert.Equal("SELECT $p0 , $p1", sql);
        Assert.Equal(2, n.Length);
    }

    [Fact]
    public void The_serial_value_of_an_insert_lands_in_sqlerrd_2()
    {
        string cs = $"Data Source=db{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
        using var keepAlive = new SqliteConnection(cs);
        keepAlive.Open();

        using var session = new FglSession(new SqliteDriver(_ => cs));
        session.Sql.Connect("test");
        session.Sql.Execute("CREATE TABLE t (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT)");
        session.Sql.Execute("INSERT INTO t (name) VALUES (?)", "first");
        Assert.Equal(1, session.Status.SerialValue);
        Assert.Equal(1, session.Status[2]);       // as 4GL writes it
        session.Sql.Execute("INSERT INTO t (name) VALUES (?)", "second");
        Assert.Equal(2, session.Status.SerialValue);
    }

    [Fact]
    public void The_runtime_assembly_does_not_reference_any_database_provider()
    {
        // The guard that keeps this honest: if someone adds a PackageReference
        // for a specific engine to the runtime, this fails.
        var referenced = typeof(FglSql).Assembly.GetReferencedAssemblies()
            .Select(a => a.Name ?? "")
            .Where(n => n.Contains("Sqlite", StringComparison.OrdinalIgnoreCase)
                     || n.Contains("Informix", StringComparison.OrdinalIgnoreCase)
                     || n.Contains("Npgsql", StringComparison.OrdinalIgnoreCase)
                     || n.Contains("MySql", StringComparison.OrdinalIgnoreCase))
            .ToList();
        Assert.Empty(referenced);
    }
}
