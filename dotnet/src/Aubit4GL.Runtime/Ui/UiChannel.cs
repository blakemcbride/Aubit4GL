using System.Text;
using System.Text.Json;

namespace Aubit4GL;

/// <summary>
/// One field's value as the client synced it back, from the reply's SVS array:
/// {"FN":"fname","FT":0,"T":1,"Value":"Ludwig"}
/// </summary>
/// <param name="Name">Field name - FN on the wire.</param>
/// <param name="Value">The value the user left in the field.</param>
/// <param name="Touched">Whether the user changed it - T on the wire.</param>
/// <param name="FieldType">The field's type code - FT on the wire.</param>
public sealed record FieldValue(string Name, string? Value, bool Touched, int FieldType);

/// <summary>An event coming back from the UI client.</summary>
/// <param name="Type">The event verb, for example "KEY" or "ACCEPT".</param>
/// <param name="Fields">Whatever the client sent with it.</param>
/// <param name="Values">Field values synced back with the event.</param>
public sealed record UiEvent(
    string Type,
    IReadOnlyDictionary<string, string> Fields,
    IReadOnlyList<FieldValue>? Values = null)
{
    /// <summary>Reads a field, or null when the client did not send it.</summary>
    public string? this[string name] => Fields.TryGetValue(name, out string? v) ? v : null;

    /// <summary>Field values the client synced back, empty when it sent none.</summary>
    public IReadOnlyList<FieldValue> SyncValues => Values ?? Array.Empty<FieldValue>();

    /// <summary>The key the user pressed - LASTKEY on the wire.</summary>
    public string? LastKey => this["LASTKEY"];

    /// <summary>The field the cursor was in - INFIELD on the wire.</summary>
    public string? InField => this["INFIELD"];

    /// <summary>Whether the input buffer was modified - BUFFERTOUCHED on the wire.</summary>
    public bool BufferTouched => this["BUFFERTOUCHED"] is "1" or "true";

    /// <summary>The value of one synced field, or null when it was not sent.</summary>
    public string? ValueOf(string field) =>
        SyncValues.FirstOrDefault(
            v => string.Equals(v.Name, field, StringComparison.OrdinalIgnoreCase))?.Value;
}

/// <summary>
/// Where UI messages go.
///
/// Everything interactive in the runtime is expressed against this, which is
/// what makes an interactive 4GL program testable: the same code that talks to
/// Angular in production talks to a scripted channel in a test.
/// </summary>
public interface IUiChannel
{
    /// <summary>Sends one message to the client.</summary>
    void Send(UiMessage message);

    /// <summary>Waits for the client's next event.</summary>
    UiEvent Receive();
}

/// <summary>
/// Speaks the ui_json wire protocol.
///
/// Field order and names come from the message itself, so what goes out
/// matches what lib/libui/ui_json writes and the existing clients already
/// parse.
/// </summary>
public sealed class JsonUiChannel : IUiChannel
{
    private readonly TextWriter _out;
    private readonly TextReader _in;

    /// <summary>Creates a channel over a pair of streams - stdio, or a socket.</summary>
    public JsonUiChannel(TextWriter output, TextReader input)
    {
        _out = output;
        _in = input;
    }

    /// <summary>Renders a message exactly as it goes on the wire.</summary>
    public static string Serialise(UiMessage message)
    {
        var buffer = new MemoryStream();
        using (var w = new Utf8JsonWriter(buffer))
        {
            WriteObject(w, message);
        }
        return Encoding.UTF8.GetString(buffer.ToArray());
    }

    private static void WriteObject(Utf8JsonWriter w, UiPayload message)
    {
        {
            w.WriteStartObject();
            // Only a top-level message carries a verb. The command objects
            // nested inside MENU's MenuCommands array have no "type" at all -
            // matching what uilib.c streams into that array.
            if (message is UiMessage m) w.WriteString("type", m.Type);
            foreach (var (name, value) in message.Fields)
            {
                switch (value)
                {
                    case null: w.WriteNull(name); break;
                    case int i: w.WriteNumber(name, i); break;
                    case long l: w.WriteNumber(name, l); break;
                    case bool b: w.WriteBoolean(name, b); break;
                    case IReadOnlyList<string> strings:
                        // A row's Data is a plain string array, not objects.
                        w.WriteStartArray(name);
                        foreach (string item in strings) w.WriteStringValue(item);
                        w.WriteEndArray();
                        break;
                    case UiArray arr:
                        w.WriteStartArray(name);
                        foreach (UiPayload child in arr.Items) WriteObject(w, child);
                        if (arr.NullTerminated) w.WriteNullValue();
                        w.WriteEndArray();
                        break;
                    case IEnumerable<UiPayload> nested:
                        // A nested payload such as MENU's MenuCommands. The C
                        // runtime streams the child objects into the array and
                        // then writes a null terminator, so this does too.
                        w.WriteStartArray(name);
                        foreach (UiPayload child in nested) WriteObject(w, child);
                        w.WriteNullValue();
                        w.WriteEndArray();
                        break;
                    default: w.WriteString(name, value.ToString()); break;
                }
            }
            w.WriteEndObject();
        }
    }

    /// <inheritdoc/>
    public void Send(UiMessage message)
    {
        _out.WriteLine(Serialise(message));
        _out.Flush();
    }

    /// <inheritdoc/>
    public UiEvent Receive()
    {
        string? line = _in.ReadLine();
        if (line is null) return new UiEvent("INTERRUPT", new Dictionary<string, string>());

        var fields = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var values = new List<FieldValue>();
        using JsonDocument doc = JsonDocument.Parse(line);

        foreach (JsonProperty p in doc.RootElement.EnumerateObject())
        {
            // SVS carries the field values the client synced back.
            if (string.Equals(p.Name, "SVS", StringComparison.OrdinalIgnoreCase)
                && p.Value.ValueKind == JsonValueKind.Array)
            {
                foreach (JsonElement v in p.Value.EnumerateArray())
                {
                    if (v.ValueKind != JsonValueKind.Object) continue;
                    values.Add(new FieldValue(
                        Name: Str(v, "FN") ?? string.Empty,
                        Value: Str(v, "Value"),
                        Touched: Str(v, "T") is "1" or "true",
                        FieldType: int.TryParse(Str(v, "FT"), out int ft) ? ft : 0));
                }
                continue;
            }
            fields[p.Name] = p.Value.ToString();
        }

        fields.TryGetValue("type", out string? type);
        if (type is null) fields.TryGetValue("TYPE", out type);
        return new UiEvent(type ?? "UNKNOWN", fields, values);

        static string? Str(JsonElement o, string name) =>
            o.TryGetProperty(name, out JsonElement e) ? e.ToString() : null;
    }
}

/// <summary>
/// Keeps every message instead of sending it, and replies from a script.
///
/// This is what lets the regression suite drive an INPUT or a MENU with no
/// terminal attached - the thing the static UI in the old runtime made
/// impossible.
/// </summary>
public sealed class RecordingUiChannel : IUiChannel
{
    private readonly Queue<UiEvent> _replies = new();

    /// <summary>Everything sent, in order.</summary>
    public List<UiMessage> Sent { get; } = new();

    /// <summary>Queues an event for the program to receive.</summary>
    public void Reply(string type, params (string Name, string Value)[] fields)
    {
        var d = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) { ["type"] = type };
        foreach (var (n, v) in fields) d[n] = v;
        _replies.Enqueue(new UiEvent(type, d));
    }

    /// <summary>
    /// Queues an event carrying synced field values, as a client does when it
    /// returns from an INPUT.
    /// </summary>
    public void ReplyWithValues(string type, IEnumerable<FieldValue> values,
                                params (string Name, string Value)[] fields)
    {
        var d = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) { ["type"] = type };
        foreach (var (n, v) in fields) d[n] = v;
        _replies.Enqueue(new UiEvent(type, d, values.ToList()));
    }

    /// <inheritdoc/>
    public void Send(UiMessage message) => Sent.Add(message);

    /// <inheritdoc/>
    public UiEvent Receive() =>
        _replies.Count > 0
            ? _replies.Dequeue()
            : new UiEvent("INTERRUPT", new Dictionary<string, string>());

    /// <summary>All messages of one type that were sent.</summary>
    public IEnumerable<T> OfType<T>() where T : UiMessage => Sent.OfType<T>();
}

/// <summary>Discards everything. For a batch program with no UI at all.</summary>
public sealed class NullUiChannel : IUiChannel
{
    /// <inheritdoc/>
    public void Send(UiMessage message) { }

    /// <inheritdoc/>
    public UiEvent Receive() => new("INTERRUPT", new Dictionary<string, string>());
}
