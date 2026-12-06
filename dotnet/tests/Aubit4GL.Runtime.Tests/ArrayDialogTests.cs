using System.Text.Json;
using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>Events for the array dialogs under test.</summary>
public enum ArrEvent
{
    /// <summary>BEFORE ROW.</summary>
    BeforeRow,
    /// <summary>AFTER ROW.</summary>
    AfterRow,
}

/// <summary>
/// Checked against what the C runtime emits for DISPLAY ARRAY arr TO s_arr.*:
///
///   {"type":"DISPLAYARRAY","CONTEXT":0,"ATTRIBUTE":"-1    ","ARRCOUNT":3,
///    "ARRVARIABLES":2,"Fields":[{"Name":"s_arr.*"}],
///    "Rows":[{"SUBSCRIPT":"1","Data":["c       ","d       "]}, ... null],
///    "Events":[null]}
/// </summary>
public class ArrayDialogTests
{
    private static (RecordingUiChannel Ui, FglArrayDialog<ArrEvent> D) NewDisplayArray()
    {
        var ui = new RecordingUiChannel();
        var d = ui.CreateDisplayArray<ArrEvent>()
            .ScreenRecord("s_arr.*")
            .Row("c       ", "d       ")
            .Row("c       ", "d       ")
            .Row("c       ", "d       ");
        return (ui, d);
    }

    [Fact]
    public void The_message_matches_the_C_runtimes_shape()
    {
        var (ui, d) = NewDisplayArray();
        ui.Reply("INTERRUPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<DisplayArrayDialog>().Single()));
        JsonElement r = doc.RootElement;

        Assert.Equal("DISPLAYARRAY", r.GetProperty("type").GetString());
        Assert.Equal(3, r.GetProperty("ARRCOUNT").GetInt32());
        Assert.Equal(2, r.GetProperty("ARRVARIABLES").GetInt32());
        Assert.Equal("s_arr.*", r.GetProperty("Fields")[0].GetProperty("Name").GetString());
    }

    [Fact]
    public void Rows_are_null_terminated_but_Fields_are_not()
    {
        var (ui, d) = NewDisplayArray();
        ui.Reply("INTERRUPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<DisplayArrayDialog>().Single()));

        JsonElement fields = doc.RootElement.GetProperty("Fields");
        Assert.All(fields.EnumerateArray(),
                   e => Assert.NotEqual(JsonValueKind.Null, e.ValueKind));

        JsonElement rows = doc.RootElement.GetProperty("Rows");
        Assert.Equal(4, rows.GetArrayLength());              // three rows plus null
        Assert.Equal(JsonValueKind.Null, rows[3].ValueKind);
    }

    [Fact]
    public void A_subscript_is_a_string_and_starts_at_one()
    {
        var (ui, d) = NewDisplayArray();
        ui.Reply("INTERRUPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<DisplayArrayDialog>().Single()));
        JsonElement row = doc.RootElement.GetProperty("Rows")[0];

        Assert.Equal(JsonValueKind.String, row.GetProperty("SUBSCRIPT").ValueKind);
        Assert.Equal("1", row.GetProperty("SUBSCRIPT").GetString());
    }

    [Fact]
    public void Cell_data_keeps_its_padding()
    {
        // Unlike a menu option's text, row data is NOT trimmed: it fills a
        // fixed-width screen field, so the blanks are significant.
        var (ui, d) = NewDisplayArray();
        ui.Reply("INTERRUPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<DisplayArrayDialog>().Single()));
        JsonElement data = doc.RootElement.GetProperty("Rows")[0].GetProperty("Data");

        Assert.Equal(JsonValueKind.String, data[0].ValueKind);
        Assert.Equal("c       ", data[0].GetString());
    }

    [Fact]
    public void Arrline_and_scrline_are_tracked_separately()
    {
        // A scrolled list has the user on array row 7 but screen line 2.
        // Treating them as one number is a classic 4GL porting bug.
        var (ui, d) = NewDisplayArray();
        ui.Reply("EVENT", ("ID", "1"), ("ARRLINE", "7"), ("SCRLINE", "2"));
        ui.Reply("INTERRUPT");

        var dlg = ui.CreateDisplayArray<ArrEvent>()
            .ScreenRecord("s.*").Row("x").On(ArrEvent.BeforeRow, "BEFORE_ROW");
        dlg.Run();

        Assert.Equal(7, dlg.ArrayLine);
        Assert.Equal(2, dlg.ScreenLine);
        Assert.NotEqual(dlg.ArrayLine, dlg.ScreenLine);
    }

    [Fact]
    public void Rows_are_readable_by_1_based_subscript()
    {
        var (ui, d) = NewDisplayArray();
        Assert.Equal(3, d.Count);                       // arr_count()
        Assert.Equal(new[] { "c       ", "d       " }, d.RowAt(1));
        Assert.Empty(d.RowAt(0));                       // no row zero in 4GL
        Assert.Empty(d.RowAt(99));
    }

    [Fact]
    public void Input_array_emits_the_editable_message_and_frees_it()
    {
        var ui = new RecordingUiChannel();
        var d = ui.CreateInputArray<ArrEvent>().ScreenRecord("s_arr.*").Row("a", "b");
        ui.Reply("ACCEPT");
        d.Run();
        d.Dispose();

        Assert.Single(ui.OfType<InputArrayDialog>());
        Assert.Empty(ui.OfType<DisplayArrayDialog>());
        Assert.Equal("INPUTARRAY", ui.OfType<FreeDialog>().Single().UiType);
    }

    [Fact]
    public void Rows_cannot_be_added_once_the_dialog_is_running()
    {
        var (ui, d) = NewDisplayArray();
        ui.Reply("INTERRUPT");
        d.Run();
        Assert.Throws<InvalidOperationException>(() => d.Row("late"));
    }
}

/// <summary>
/// Checked against what the C runtime emits for CONSTRUCT BY NAME:
///
///   {"type":"CONSTRUCT","CONTEXT":0,"ATTRIBUTE":"-1    ","WRAP":0,
///    "Fields":[{"Name":"fname"},{"Name":"num"}],
///    "Columns":[{"Name":".fname"},{"Name":".num"}],
///    "Events":[null]}
/// </summary>
public class ConstructTests
{
    private enum CEvent { BeforeConstruct }

    [Fact]
    public void The_message_matches_the_C_runtimes_shape()
    {
        var ui = new RecordingUiChannel();
        var c = ui.CreateConstruct<CEvent>().ByName("fname", "num");
        ui.Reply("INTERRUPT");
        c.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<ConstructDialog>().Single()));
        JsonElement r = doc.RootElement;

        Assert.Equal("CONSTRUCT", r.GetProperty("type").GetString());
        // CONSTRUCT has no WITHOUT_DEFAULTS - that is INPUT only
        Assert.False(r.TryGetProperty("WITHOUT_DEFAULTS", out _));
        Assert.Equal("fname", r.GetProperty("Fields")[0].GetProperty("Name").GetString());
        // BY NAME qualifies the column with an empty table, as the C does
        Assert.Equal(".fname", r.GetProperty("Columns")[0].GetProperty("Name").GetString());
    }

    [Fact]
    public void Columns_are_not_null_terminated_but_events_are()
    {
        var ui = new RecordingUiChannel();
        var c = ui.CreateConstruct<CEvent>().ByName("fname");
        ui.Reply("INTERRUPT");
        c.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<ConstructDialog>().Single()));
        Assert.All(doc.RootElement.GetProperty("Columns").EnumerateArray(),
                   e => Assert.NotEqual(JsonValueKind.Null, e.ValueKind));
        JsonElement events = doc.RootElement.GetProperty("Events");
        Assert.Equal(JsonValueKind.Null, events[events.GetArrayLength() - 1].ValueKind);
    }

    [Fact]
    public void The_where_clause_comes_back_with_the_terminating_event()
    {
        var ui = new RecordingUiChannel();
        var c = ui.CreateConstruct<CEvent>().ByName("fname");
        ui.Reply("ACCEPT", ("DATA", "fname = 'Ludwig'"));

        Assert.False(c.Run());
        Assert.Equal("fname = 'Ludwig'", c.WhereClause);
    }

    [Fact]
    public void A_field_can_name_a_column_that_differs_from_it()
    {
        var ui = new RecordingUiChannel();
        var c = ui.CreateConstruct<CEvent>().Field("f_name", "customer.fname");
        ui.Reply("INTERRUPT");
        c.Run();

        ConstructDialog sent = ui.OfType<ConstructDialog>().Single();
        Assert.Equal("f_name", ((InputField)sent.Fields_.Items[0]).Name);
        Assert.Equal("customer.fname", ((ConstructColumn)sent.Columns.Items[0]).Name);
    }
}

/// <summary>
/// INPUT ARRAY is not DISPLAY ARRAY with a different verb - the C emits six
/// more fields for it:
///
///   {"type":"INPUTARRAY","CONTEXT":%d,"ATTRIBUTE":"%s","ARRCOUNT":%d,
///    "MAXARRSIZE":%d,"WITHOUT_DEFAULTS":%d,"ARRVARIABLES":%d,"ALLOWINSERT":%d,
///    "ALLOWDELETE":%d,"NONEWLINES":%d,"WRAP":%d, ...}
/// </summary>
public class InputArrayTests
{
    private enum E { BeforeRow }

    [Fact]
    public void It_carries_every_field_the_C_runtime_sends()
    {
        var ui = new RecordingUiChannel();
        var d = ui.CreateInputArray<E>().ScreenRecord("s.*").Row("a", "b");
        d.MaxSize = 10;
        ui.Reply("ACCEPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<InputArrayDialog>().Single()));
        JsonElement r = doc.RootElement;

        foreach (string f in new[]
                 {
                     "CONTEXT", "ATTRIBUTE", "ARRCOUNT", "MAXARRSIZE", "WITHOUT_DEFAULTS",
                     "ARRVARIABLES", "ALLOWINSERT", "ALLOWDELETE", "NONEWLINES", "WRAP",
                     "Fields", "Rows", "Events",
                 })
            Assert.True(r.TryGetProperty(f, out _), $"missing {f}");

        Assert.Equal(1, r.GetProperty("ARRCOUNT").GetInt32());    // rows present
        Assert.Equal(10, r.GetProperty("MAXARRSIZE").GetInt32()); // room to grow
    }

    [Fact]
    public void Without_insert_and_without_delete_reach_the_client()
    {
        var ui = new RecordingUiChannel();
        var d = ui.CreateInputArray<E>().ScreenRecord("s.*").Row("a");
        d.AllowInsert = false;
        d.AllowDelete = false;
        ui.Reply("ACCEPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<InputArrayDialog>().Single()));
        Assert.Equal(0, doc.RootElement.GetProperty("ALLOWINSERT").GetInt32());
        Assert.Equal(0, doc.RootElement.GetProperty("ALLOWDELETE").GetInt32());
    }

    [Fact]
    public void Max_size_defaults_to_the_row_count_when_not_set()
    {
        var ui = new RecordingUiChannel();
        var d = ui.CreateInputArray<E>().ScreenRecord("s.*").Row("a").Row("b");
        ui.Reply("ACCEPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<InputArrayDialog>().Single()));
        Assert.Equal(2, doc.RootElement.GetProperty("MAXARRSIZE").GetInt32());
    }

    [Fact]
    public void Display_array_does_not_carry_the_editable_fields()
    {
        var ui = new RecordingUiChannel();
        var d = ui.CreateDisplayArray<E>().ScreenRecord("s.*").Row("a");
        ui.Reply("INTERRUPT");
        d.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<DisplayArrayDialog>().Single()));
        foreach (string f in new[] { "MAXARRSIZE", "ALLOWINSERT", "ALLOWDELETE", "NONEWLINES" })
            Assert.False(doc.RootElement.TryGetProperty(f, out _),
                         $"DISPLAYARRAY should not send {f}");
    }
}
