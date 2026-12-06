using Aubit4GL.Examples;
using Aubit4GL.Sqlite;
using Microsoft.Data.Sqlite;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// Runs the whole stack the way a generated program would: a module over a
/// session, talking to a real database and emitting real protocol - with no
/// screen, no terminal and no Informix anywhere.
///
/// That this is possible at all is the point of the session object. The 2012
/// runtime reached everything through static SQL. and UI., so a program could
/// not be constructed without both attached, and none of this was testable.
/// </summary>
public class EndToEndTests : IDisposable
{
    private readonly SqliteConnection _keepAlive;
    private readonly string _cs;

    public EndToEndTests()
    {
        _cs = $"Data Source=db{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
        _keepAlive = new SqliteConnection(_cs);
        _keepAlive.Open();

        using var setup = new FglSession(new SqliteDriver(_ => _cs));
        setup.Sql.Connect("stores7");
        setup.Sql.Execute(
            "CREATE TABLE customer (customer_num INTEGER, fname TEXT, balance REAL)");
        setup.Sql.Execute("INSERT INTO customer VALUES (?,?,?)", 101, "Ludwig", 12.50m);
        setup.Sql.Execute("INSERT INTO customer VALUES (?,?,?)", 102, "Carole", 7.25m);
        setup.Sql.Execute("INSERT INTO customer VALUES (?,?,?)", 103, "Philip", null);
    }

    public void Dispose() => _keepAlive.Dispose();

    [Fact]
    public void The_reference_program_runs_headless_end_to_end()
    {
        var ui = new RecordingUiChannel();
        using var session = new FglSession(new SqliteDriver(_ => _cs), ui);
        var program = new CustomerList(session);

        program.MainEntry();

        // the window was opened and closed
        Assert.Single(ui.OfType<CreateWindow>());
        Assert.Single(ui.OfType<CloseWindow>());
        Assert.Equal("w_list", ui.OfType<CreateWindow>().First().Name);

        // one DISPLAY per row, in cursor order, then the total and the message
        var displayed = ui.OfType<DisplayAt>().Select(d => d.Data).ToList();
        Assert.Equal("Ludwig         ", displayed[0]);   // CHAR(15), blank padded
        Assert.Equal("Carole         ", displayed[1]);
        Assert.Equal("Philip         ", displayed[2]);

        // MONEY summed exactly - the NULL row contributed nothing
        Assert.Equal(19.75m, program.Total);
        Assert.Contains("Total: 19.75", displayed[3]);

        // the SELECT that found nothing set NOTFOUND, not an error
        Assert.Equal("no such customer", displayed[4]);
        Assert.Equal(FglStatus.NotFound, session.Status.SqlCode);
        Assert.False(session.Status.IsError);
    }

    [Fact]
    public void Money_is_summed_exactly_where_double_would_drift()
    {
        // The reason MONEY is decimal and not double: ten additions of 0.10
        // must come to exactly 1.00.
        using var session = new FglSession(new SqliteDriver(_ => _cs));
        session.Sql.Connect("stores7");
        session.Sql.Execute("DELETE FROM customer");
        for (int i = 0; i < 10; i++)
            session.Sql.Execute("INSERT INTO customer VALUES (?,?,?)", i, "x", 0.10m);

        var ui = new RecordingUiChannel();
        using var s2 = new FglSession(new SqliteDriver(_ => _cs), ui);
        var program = new CustomerList(s2);
        program.MainEntry();

        Assert.Equal(1.00m, program.Total);
    }

    [Fact]
    public void The_same_program_emits_real_protocol_when_given_a_json_channel()
    {
        var output = new StringWriter();
        var ui = new JsonUiChannel(output, new StringReader(""));
        using var session = new FglSession(new SqliteDriver(_ => _cs), ui);

        new CustomerList(session).MainEntry();

        string wire = output.ToString();
        Assert.Contains("\"type\":\"CREATEWINDOW\"", wire);
        Assert.Contains("\"type\":\"DISPLAYAT\"", wire);
        Assert.Contains("Ludwig", wire);
        // every line is a complete JSON object the existing clients can parse
        foreach (string line in wire.Split('\n', StringSplitOptions.RemoveEmptyEntries))
            System.Text.Json.JsonDocument.Parse(line).Dispose();
    }

    [Fact]
    public void A_batch_program_needs_no_ui_at_all()
    {
        // No channel given: the session supplies a null one, so the same
        // module runs with nothing attached.
        using var session = new FglSession(new SqliteDriver(_ => _cs));
        var program = new CustomerList(session);
        program.MainEntry();
        Assert.Equal(19.75m, program.Total);
    }
}
