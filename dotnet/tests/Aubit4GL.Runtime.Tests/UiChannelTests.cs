using System.Text.Json;
using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// The runtime emits protocol rather than drawing. These check the wire
/// format against what lib/libui/ui_json writes, since the existing Angular,
/// desktop, Java and QT clients already parse that.
/// </summary>
public class UiChannelTests
{
    [Fact]
    public void DisplayAt_matches_the_C_runtimes_field_names()
    {
        // json.c: {"type":"DISPLAYAT", "X":%d,"Y":%d,"ATTRIBUTE":%d,"Data":"%s"}
        string json = JsonUiChannel.Serialise(new DisplayAt(10, 5, 1280, "Ludwig"));
        using JsonDocument doc = JsonDocument.Parse(json);
        JsonElement r = doc.RootElement;
        Assert.Equal("DISPLAYAT", r.GetProperty("type").GetString());
        Assert.Equal(10, r.GetProperty("X").GetInt32());
        Assert.Equal(5, r.GetProperty("Y").GetInt32());
        Assert.Equal(1280, r.GetProperty("ATTRIBUTE").GetInt32());
        Assert.Equal("Ludwig", r.GetProperty("Data").GetString());
    }

    [Fact]
    public void Coordinate_fields_are_uppercase_everywhere()
    {
        // MOVEWINDOW used to write "x"/"y" lowercase while DISPLAYAT wrote
        // "X"/"Y". The C emitters were corrected rather than the inconsistency
        // being carried forward, so this guards the whole protocol.
        foreach (UiMessage m in new UiMessage[]
                 {
                     new MoveWindow("w1", 3, 4, 1),
                     new DisplayAt(3, 4, 0, "x"),
                     new OpenWindowWithForm("w1", 3, 4, 0, "f"),
                 })
        {
            using JsonDocument doc = JsonDocument.Parse(JsonUiChannel.Serialise(m));
            Assert.True(doc.RootElement.TryGetProperty("X", out _), $"{m.Type} should send X");
            Assert.True(doc.RootElement.TryGetProperty("Y", out _), $"{m.Type} should send Y");
            Assert.False(doc.RootElement.TryGetProperty("x", out _), $"{m.Type} still sends x");
        }
    }

    [Fact]
    public void Options_sends_OPTION_and_VALUE()
    {
        // Not "TYPE": that would differ from the message discriminator "type"
        // only by case, and the server lowercases attribute names on the XML
        // path, so the two would collide.
        using JsonDocument doc = JsonDocument.Parse(JsonUiChannel.Serialise(new Options('m', 21)));
        Assert.Equal("OPTIONS", doc.RootElement.GetProperty("type").GetString());
        Assert.Equal("m", doc.RootElement.GetProperty("OPTION").GetString());
        Assert.Equal(21, doc.RootElement.GetProperty("VALUE").GetInt32());
    }

    [Fact]
    public void CreateWindow_carries_every_field_the_C_runtime_sends()
    {
        string json = JsonUiChannel.Serialise(
            new CreateWindow("w1", 1, 2, 80, 24, 3, 23, 22, 1, 21, 20, 1, 0));
        using JsonDocument doc = JsonDocument.Parse(json);
        foreach (string f in new[]
                 {
                     "NAME", "X", "Y", "W", "H", "FORM_LINE", "ERROR_LINE", "PROMPT_LINE",
                     "MENU_LINE", "COMMENT_LINE", "MESSAGE_LINE", "BORDER", "ATTRIBUTE",
                     "STYLE", "TEXT", "CONFIG",
                 })
            Assert.True(doc.RootElement.TryGetProperty(f, out _), $"missing field {f}");
    }

    [Fact]
    public void Text_is_json_escaped_so_a_quote_cannot_break_the_stream()
    {
        string json = JsonUiChannel.Serialise(new DisplayAt(1, 1, 0, "say \"hi\"\nand \\ that"));
        using JsonDocument doc = JsonDocument.Parse(json);   // parses, so it is escaped
        Assert.Equal("say \"hi\"\nand \\ that", doc.RootElement.GetProperty("Data").GetString());
    }

    [Fact]
    public void DrawBox_omits_the_fifth_argument_when_it_was_not_given()
    {
        // The C has two DRAWBOX forms, four-argument and five.
        using JsonDocument four = JsonDocument.Parse(JsonUiChannel.Serialise(new DrawBox(1, 2, 3, 4)));
        Assert.False(four.RootElement.TryGetProperty("arg5", out _));
        using JsonDocument five = JsonDocument.Parse(JsonUiChannel.Serialise(new DrawBox(1, 2, 3, 4, 5)));
        Assert.Equal(5, five.RootElement.GetProperty("arg5").GetInt32());
    }

    [Fact]
    public void A_recording_channel_lets_an_interactive_program_be_tested_headless()
    {
        var ui = new RecordingUiChannel();
        ui.Send(new CreateWindow("w1", 1, 1, 80, 24, 1, 24, 23, 1, 22, 21, 0, 0));
        ui.Send(new DisplayAt(1, 1, 0, "Customer"));
        ui.Send(new DisplayAt(2, 1, 0, "Orders"));

        Assert.Equal(3, ui.Sent.Count);
        Assert.Single(ui.OfType<CreateWindow>());
        Assert.Equal(new[] { "Customer", "Orders" },
                     ui.OfType<DisplayAt>().Select(d => d.Data));
    }

    [Fact]
    public void A_scripted_reply_comes_back_as_an_event()
    {
        var ui = new RecordingUiChannel();
        ui.Reply("KEY", ("KEYVAL", "13"));
        UiEvent e = ui.Receive();
        Assert.Equal("KEY", e.Type);
        Assert.Equal("13", e["KEYVAL"]);
        // and once the script runs out the program sees an interrupt rather
        // than blocking forever
        Assert.Equal("INTERRUPT", ui.Receive().Type);
    }

    [Fact]
    public void A_json_channel_round_trips_through_real_streams()
    {
        var output = new StringWriter();
        var input = new StringReader("{\"type\":\"ACCEPT\",\"FIELD\":\"fname\"}\n");
        var ui = new JsonUiChannel(output, input);

        ui.Send(new CloseWindow("w1"));
        Assert.Contains("\"type\":\"CLOSEWINDOW\"", output.ToString());

        UiEvent e = ui.Receive();
        Assert.Equal("ACCEPT", e.Type);
        Assert.Equal("fname", e["FIELD"]);
    }
}
