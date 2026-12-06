namespace Aubit4GL;

/// <summary>One field in an INPUT's Fields array: {"Name":"fname"}.</summary>
public sealed record InputField(string Name) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("Name", Name)];
}

/// <summary>
/// One entry in an INPUT's Events array:
/// {"event":"BEFORE_FIELD","FIELD":"fname","ID":1}
///
/// The discriminator here is a lowercase "event", not "type" - nested event
/// objects are not messages, and the C names their kind this way.
/// </summary>
public sealed record InputEventSpec(string Event, string Field, int Id) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("event", Event), F("FIELD", Field), F("ID", Id)];
}

/// <summary>
/// INPUT.
///
/// The whole dialog is declared up front - every field, and every event the
/// program cares about - and the client then drives it, reporting events by
/// id. That is why an INPUT can be tested without a screen: the conversation
/// is a message and a sequence of replies, not a series of keystrokes.
/// </summary>
public sealed record InputDialog(
    int Context, string Attribute, int WithoutDefaults, int Wrap,
    UiArray Fields_, UiArray Events) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "INPUT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("ATTRIBUTE", Attribute),
        F("WITHOUT_DEFAULTS", WithoutDefaults), F("WRAP", Wrap),
        // Fields carries no null terminator; Events does. Verified against
        // what the C runtime emits.
        F("Fields", Fields_), F("Events", Events),
    ];
}

/// <summary>The INPUT events a program can ask to be told about.</summary>
public static class InputEvents
{
    /// <summary>BEFORE FIELD.</summary>
    public const string BeforeField = "BEFORE_FIELD";
    /// <summary>AFTER FIELD.</summary>
    public const string AfterField = "AFTER_FIELD";
    /// <summary>BEFORE INPUT.</summary>
    public const string BeforeInput = "BEFORE_INPUT";
    /// <summary>AFTER INPUT.</summary>
    public const string AfterInput = "AFTER_INPUT";
    /// <summary>ON CHANGE.</summary>
    public const string OnChange = "ON_CHANGE";
}

/// <summary>
/// A running INPUT.
///
/// The dialog is declared once - fields, then the events the program wants -
/// and the client drives it from there, reporting each event by the id it was
/// registered under. Field values arrive with the events and are accumulated
/// here, so the program reads them by name rather than by position.
/// </summary>
/// <typeparam name="TEvent">An enum naming the events this INPUT handles.</typeparam>
public sealed class FglInput<TEvent> : IDisposable where TEvent : struct, Enum
{
    private readonly IUiChannel _ui;
    private readonly int _context;
    private readonly List<UiPayload> _fields = new();
    private readonly List<UiPayload> _events = new();
    private readonly List<TEvent> _ids = new();
    private readonly Dictionary<string, FieldValue> _values =
        new(StringComparer.OrdinalIgnoreCase);
    private bool _shown;

    internal FglInput(IUiChannel ui, int context, string attribute,
                      bool withoutDefaults, bool wrap)
    {
        _ui = ui;
        _context = context;
        Attribute = attribute;
        WithoutDefaults = withoutDefaults;
        Wrap = wrap;
    }

    /// <summary>Display attribute, passed through to the client.</summary>
    public string Attribute { get; }

    /// <summary>4GL INPUT ... WITHOUT DEFAULTS.</summary>
    public bool WithoutDefaults { get; }

    /// <summary>4GL INPUT ... ATTRIBUTES(WRAP).</summary>
    public bool Wrap { get; }

    /// <summary>The event the last <see cref="Run"/> reported.</summary>
    public TEvent Event { get; private set; }

    /// <summary>The field that event concerned, when it named one.</summary>
    public string? EventField { get; private set; }

    /// <summary>The key the user last pressed.</summary>
    public string? LastKey { get; private set; }

    /// <summary>Adds a field to the dialog, in screen order.</summary>
    public FglInput<TEvent> Field(string name)
    {
        Guard();
        _fields.Add(new InputField(name));
        return this;
    }

    /// <summary>Adds several fields at once - 4GL INPUT BY NAME a, b, c.</summary>
    public FglInput<TEvent> Fields(params string[] names)
    {
        foreach (string n in names) Field(n);
        return this;
    }

    /// <summary>
    /// Registers an event the program wants to be told about, such as
    /// BEFORE FIELD fname. The id is assigned here and is what the client
    /// sends back.
    /// </summary>
    public FglInput<TEvent> On(TEvent handler, string kind, string field = "")
    {
        Guard();
        _ids.Add(handler);
        _events.Add(new InputEventSpec(kind, field, _ids.Count));
        return this;
    }

    private void Guard()
    {
        if (_shown)
            throw new InvalidOperationException(
                "An INPUT's fields and events must all be declared before it is first run.");
    }

    /// <summary>
    /// Runs one turn. Sends the dialog the first time, then waits. Returns
    /// false when the dialog is over - ACCEPT, an interrupt, or a reply naming
    /// no registered event - so the caller's loop always terminates.
    /// </summary>
    public bool Run()
    {
        if (_fields.Count == 0)
            throw new InvalidOperationException("An INPUT needs at least one field.");

        if (!_shown)
        {
            _ui.Send(new InputDialog(
                _context, Attribute, WithoutDefaults ? 1 : 0, Wrap ? 1 : 0,
                // Fields is not null-terminated; Events is.
                new UiArray(_fields, NullTerminated: false),
                new UiArray(_events)));
            _shown = true;
        }

        _ui.Send(new WaitForEventIn(_context));
        UiEvent e = _ui.Receive();

        // whatever came back, remember the values before deciding what to do
        foreach (FieldValue v in e.SyncValues) _values[v.Name] = v;
        LastKey = e.LastKey ?? LastKey;

        if (e.Type is "INTERRUPT" or "ACCEPT" or "CANCEL" or "EXIT") return false;

        if (e["ID"] is not { } raw || !int.TryParse(raw, out int id)
            || id < 1 || id > _ids.Count)
            return false;

        Event = _ids[id - 1];                       // ids are 1-based on the wire
        EventField = _events[id - 1] is InputEventSpec spec ? spec.Field : null;
        return true;
    }

    /// <summary>The value the client last reported for a field, or null.</summary>
    public string? Value(string field) =>
        _values.TryGetValue(field, out FieldValue? v) ? v.Value : null;

    /// <summary>Whether the user changed a field - 4GL's field_touched().</summary>
    public bool Touched(string field) =>
        _values.TryGetValue(field, out FieldValue? v) && v.Touched;

    /// <summary>Every value the client has reported so far.</summary>
    public IReadOnlyDictionary<string, FieldValue> Values => _values;

    /// <inheritdoc/>
    public void Dispose()
    {
        if (_shown) _ui.Send(new FreeDialog("INPUT", _context));
    }
}
