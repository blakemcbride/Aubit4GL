using System.Text.Json;
using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>Events the reference INPUT handles.</summary>
public enum CustInput
{
    /// <summary>BEFORE FIELD fname.</summary>
    BeforeFname,
    /// <summary>AFTER FIELD num.</summary>
    AfterNum,
}

/// <summary>
/// Checked against what the C runtime emits for
///
///   INPUT BY NAME fname, num
///     BEFORE FIELD fname ...
///     AFTER FIELD num ...
///
/// which is:
///
///   {"type":"INPUT","CONTEXT":0,"ATTRIBUTE":"-1    ","WITHOUT_DEFAULTS":0,"WRAP":0,
///    "Fields":[{"Name":"fname"},{"Name":"num"}],
///    "Events":[{"event":"BEFORE_FIELD","FIELD":"fname","ID":1},
///              {"event":"AFTER_FIELD","FIELD":"num","ID":2}, null]}
/// </summary>
public class InputTests
{
    private static (RecordingUiChannel Ui, FglInput<CustInput> In) NewInput()
    {
        var ui = new RecordingUiChannel();
        var input = ui.CreateInput<CustInput>()
            .Fields("fname", "num")
            .On(CustInput.BeforeFname, InputEvents.BeforeField, "fname")
            .On(CustInput.AfterNum, InputEvents.AfterField, "num");
        return (ui, input);
    }

    [Fact]
    public void The_input_message_matches_the_C_runtimes_shape()
    {
        var (ui, input) = NewInput();
        ui.Reply("INTERRUPT");
        input.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<InputDialog>().Single()));
        JsonElement r = doc.RootElement;

        Assert.Equal("INPUT", r.GetProperty("type").GetString());
        foreach (string f in new[] { "CONTEXT", "ATTRIBUTE", "WITHOUT_DEFAULTS", "WRAP",
                                     "Fields", "Events" })
            Assert.True(r.TryGetProperty(f, out _), $"missing {f}");
    }

    [Fact]
    public void Fields_is_not_null_terminated_but_Events_is()
    {
        // The C runtime writes these two arrays differently. Getting it wrong
        // makes a client either reject the message or mis-count the entries.
        var (ui, input) = NewInput();
        ui.Reply("INTERRUPT");
        input.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<InputDialog>().Single()));

        JsonElement fields = doc.RootElement.GetProperty("Fields");
        Assert.Equal(2, fields.GetArrayLength());
        Assert.All(fields.EnumerateArray(),
                   e => Assert.NotEqual(JsonValueKind.Null, e.ValueKind));

        JsonElement events = doc.RootElement.GetProperty("Events");
        Assert.Equal(3, events.GetArrayLength());           // two, plus null
        Assert.Equal(JsonValueKind.Null, events[2].ValueKind);
    }

    [Fact]
    public void Event_entries_use_a_lowercase_event_key_not_type()
    {
        var (ui, input) = NewInput();
        ui.Reply("INTERRUPT");
        input.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<InputDialog>().Single()));
        JsonElement ev = doc.RootElement.GetProperty("Events")[0];

        Assert.Equal("BEFORE_FIELD", ev.GetProperty("event").GetString());
        Assert.False(ev.TryGetProperty("type", out _));
        Assert.Equal("fname", ev.GetProperty("FIELD").GetString());
        Assert.Equal(1, ev.GetProperty("ID").GetInt32());   // 1-based
    }

    [Fact]
    public void An_event_is_reported_as_the_named_handler()
    {
        var (ui, input) = NewInput();
        ui.Reply("EVENT", ("ID", "2"));
        Assert.True(input.Run());
        Assert.Equal(CustInput.AfterNum, input.Event);
        Assert.Equal("num", input.EventField);
    }

    [Fact]
    public void Field_values_synced_with_an_event_are_readable_by_name()
    {
        var (ui, input) = NewInput();
        ui.ReplyWithValues("EVENT",
            new[]
            {
                new FieldValue("fname", "Ludwig", Touched: true, FieldType: 0),
                new FieldValue("num", "101", Touched: false, FieldType: 2),
            },
            ("ID", "1"));

        Assert.True(input.Run());
        Assert.Equal("Ludwig", input.Value("fname"));
        Assert.Equal("101", input.Value("num"));
        Assert.True(input.Touched("fname"));
        Assert.False(input.Touched("num"));     // 4GL field_touched()
    }

    [Fact]
    public void Values_accumulate_across_turns()
    {
        var (ui, input) = NewInput();
        ui.ReplyWithValues("EVENT",
            new[] { new FieldValue("fname", "Ludwig", true, 0) }, ("ID", "1"));
        ui.ReplyWithValues("EVENT",
            new[] { new FieldValue("num", "101", true, 2) }, ("ID", "2"));
        ui.Reply("ACCEPT");

        while (input.Run()) { }

        // the first turn's value survived the second
        Assert.Equal("Ludwig", input.Value("fname"));
        Assert.Equal("101", input.Value("num"));
    }

    [Fact]
    public void Accept_ends_the_dialog_but_keeps_the_values()
    {
        var (ui, input) = NewInput();
        ui.ReplyWithValues("ACCEPT",
            new[] { new FieldValue("fname", "Carole", true, 0) });

        Assert.False(input.Run());              // dialog over
        Assert.Equal("Carole", input.Value("fname"));  // values still readable
    }

    [Fact]
    public void An_unregistered_event_id_ends_the_loop_rather_than_spinning()
    {
        var (ui, input) = NewInput();
        ui.Reply("EVENT", ("ID", "99"));
        Assert.False(input.Run());
    }

    [Fact]
    public void The_dialog_is_sent_once_and_freed_on_dispose()
    {
        var (ui, input) = NewInput();
        ui.Reply("EVENT", ("ID", "1"));
        ui.Reply("ACCEPT");
        while (input.Run()) { }
        input.Dispose();

        Assert.Single(ui.OfType<InputDialog>());
        Assert.Equal("INPUT", ui.OfType<FreeDialog>().Single().UiType);
    }

    [Fact]
    public void Fields_cannot_be_declared_once_the_dialog_is_running()
    {
        var (ui, input) = NewInput();
        ui.Reply("INTERRUPT");
        input.Run();
        Assert.Throws<InvalidOperationException>(() => input.Field("late"));
        Assert.Throws<InvalidOperationException>(
            () => input.On(CustInput.AfterNum, InputEvents.AfterField, "late"));
    }

    [Fact]
    public void A_real_client_reply_with_SVS_is_parsed()
    {
        // Exactly the shape the C runtime's parser expects back.
        const string reply =
            "{\"TYPE\":\"EVENT\",\"ID\":\"1\",\"LASTKEY\":\"RETURN\",\"INFIELD\":\"fname\"," +
            "\"BUFFERTOUCHED\":\"1\"," +
            "\"SVS\":[{\"FN\":\"fname\",\"FT\":\"0\",\"T\":\"1\",\"Value\":\"Ludwig\"}]}";
        var ui = new JsonUiChannel(new StringWriter(), new StringReader(reply + "\n"));

        UiEvent e = ui.Receive();
        Assert.Equal("EVENT", e.Type);
        Assert.Equal("RETURN", e.LastKey);
        Assert.Equal("fname", e.InField);
        Assert.True(e.BufferTouched);
        Assert.Equal("Ludwig", e.ValueOf("fname"));
        Assert.True(e.SyncValues.Single().Touched);
    }
}
