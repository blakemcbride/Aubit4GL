namespace Aubit4GL;

/// <summary>
/// One column in a CONSTRUCT's Columns array: {"Name":".fname"}.
///
/// The name is qualified - "table.column" - and the table part is empty for a
/// FORMONLY form, which is why the C emits a leading dot.
/// </summary>
public sealed record ConstructColumn(string Name) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("Name", Name)];
}

/// <summary>
/// CONSTRUCT - the query-by-example dialog that builds a WHERE clause.
///
/// Close to INPUT but not the same: it has no WITHOUT_DEFAULTS, and it carries
/// a Columns array naming the database columns each screen field searches,
/// which is what the resulting WHERE clause is written in terms of.
/// </summary>
public sealed record ConstructDialog(
    int Context, string Attribute, int Wrap,
    UiArray Fields_, UiArray Columns, UiArray Events) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CONSTRUCT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("ATTRIBUTE", Attribute), F("WRAP", Wrap),
        // Neither Fields nor Columns is null-terminated; Events is.
        F("Fields", Fields_), F("Columns", Columns), F("Events", Events),
    ];
}

/// <summary>
/// A running CONSTRUCT.
///
/// The dialog's product is a WHERE clause the client builds from what the user
/// typed, which arrives with the terminating event.
/// </summary>
/// <typeparam name="TEvent">An enum naming the events this CONSTRUCT handles.</typeparam>
public sealed class FglConstruct<TEvent> : IDisposable where TEvent : struct, Enum
{
    private readonly IUiChannel _ui;
    private readonly int _context;
    private readonly List<UiPayload> _fields = new();
    private readonly List<UiPayload> _columns = new();
    private readonly List<UiPayload> _events = new();
    private readonly List<TEvent> _ids = new();
    private readonly Dictionary<string, FieldValue> _values =
        new(StringComparer.OrdinalIgnoreCase);
    private bool _shown;

    internal FglConstruct(IUiChannel ui, int context, string attribute, bool wrap)
    {
        _ui = ui;
        _context = context;
        Attribute = attribute;
        Wrap = wrap;
    }

    /// <summary>Display attribute, passed through to the client.</summary>
    public string Attribute { get; }

    /// <summary>4GL CONSTRUCT ... ATTRIBUTES(WRAP).</summary>
    public bool Wrap { get; }

    /// <summary>The event the last <see cref="Run"/> reported.</summary>
    public TEvent Event { get; private set; }

    /// <summary>
    /// The WHERE clause the dialog produced. Empty until the user finishes;
    /// 4GL programs paste this into a prepared SELECT.
    /// </summary>
    public string WhereClause { get; private set; } = string.Empty;

    /// <summary>
    /// Adds a screen field and the database column it searches. 4GL's
    /// CONSTRUCT BY NAME derives the column from the field, so both are given.
    /// </summary>
    public FglConstruct<TEvent> Field(string field, string column)
    {
        Guard();
        _fields.Add(new InputField(field));
        _columns.Add(new ConstructColumn(column));
        return this;
    }

    /// <summary>
    /// 4GL CONSTRUCT BY NAME: the column is the field name qualified by an
    /// empty table, matching what the C emits for a FORMONLY form.
    /// </summary>
    public FglConstruct<TEvent> ByName(params string[] fields)
    {
        foreach (string f in fields) Field(f, "." + f);
        return this;
    }

    /// <summary>Registers an event the program wants to be told about.</summary>
    public FglConstruct<TEvent> On(TEvent handler, string kind, string field = "")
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
                "A CONSTRUCT's fields and events must all be declared before it is first run.");
    }

    /// <summary>Runs one turn, exactly as <see cref="FglInput{TEvent}.Run"/> does.</summary>
    public bool Run()
    {
        if (_fields.Count == 0)
            throw new InvalidOperationException("A CONSTRUCT needs at least one field.");

        if (!_shown)
        {
            _ui.Send(new ConstructDialog(
                _context, Attribute, Wrap ? 1 : 0,
                new UiArray(_fields, NullTerminated: false),
                new UiArray(_columns, NullTerminated: false),
                new UiArray(_events)));
            _shown = true;
        }

        _ui.Send(new WaitForEventIn(_context));
        UiEvent e = _ui.Receive();

        foreach (FieldValue v in e.SyncValues) _values[v.Name] = v;
        // The finished WHERE clause comes back in DATA.
        if (e["DATA"] is { Length: > 0 } data) WhereClause = data;

        if (e.Type is "INTERRUPT" or "ACCEPT" or "CANCEL" or "EXIT") return false;

        if (e["ID"] is not { } raw || !int.TryParse(raw, out int id)
            || id < 1 || id > _ids.Count)
            return false;

        Event = _ids[id - 1];
        return true;
    }

    /// <summary>The search text the user entered in a field.</summary>
    public string? Value(string field) =>
        _values.TryGetValue(field, out FieldValue? v) ? v.Value : null;

    /// <inheritdoc/>
    public void Dispose()
    {
        if (_shown) _ui.Send(new FreeDialog("CONSTRUCT", _context));
    }
}
