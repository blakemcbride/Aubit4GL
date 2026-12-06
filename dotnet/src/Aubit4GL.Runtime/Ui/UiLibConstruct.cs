namespace Aubit4GL;

/// <summary>
/// 4GL CONSTRUCT.
///
/// The user types search criteria into form fields and the dialog hands back a
/// SQL WHERE clause built from them. The mapping from field to column is given
/// by SetField, because the form field and the database column routinely have
/// different names.
///
/// The result is a fragment, not a whole statement - the program appends it to
/// its own SELECT - and it is "1=1" rather than empty when the user filled
/// nothing in, so that appending it is always safe.
/// </summary>
public sealed class UILib_Construct : UILib_Dialog
{
    private readonly List<(string Field, string Column)> _fields = new();
    private readonly Dictionary<string, int> _beforeField = new(StringComparer.OrdinalIgnoreCase);
    private readonly Dictionary<string, int> _afterField = new(StringComparer.OrdinalIgnoreCase);
    private Action<string>? _output;
    private bool _started;
    private int _beforeConstruct = NoEvent;
    private int _afterConstruct = NoEvent;
    private bool _beforeDone;

    internal UILib_Construct(IUiChannel ui, int context, string attribute, int helpNo)
        : base(ui, context)
    {
        Attribute = attribute ?? string.Empty;
        HelpNo = helpNo;
    }

    /// <summary>The CONSTRUCT statement's ATTRIBUTE clause.</summary>
    public string Attribute { get; }

    /// <summary>The HELP number, 0 when the source gave none.</summary>
    public int HelpNo { get; }

    /// <summary>The WHERE fragment the user's criteria produced.</summary>
    public string Where { get; private set; } = "1=1";

    /// <inheritdoc/>
    protected override string UiType => "CONSTRUCT";

    /// <summary>Maps one form field to the column it searches.</summary>
    public void SetField(FormField field, string column) =>
        _fields.Add((field.Name, column));

    /// <summary>Maps a field to a column of the same name.</summary>
    public void SetField(FormField field) => SetField(field, field.Name);

    /// <summary>Where the finished WHERE clause goes.</summary>
    public void SetOutputBinding(Action<string> output) => _output = output;

    /// <summary>4GL BEFORE CONSTRUCT.</summary>
    public void BeforeConstruct(int eventId) => _beforeConstruct = eventId;

    /// <summary>4GL AFTER CONSTRUCT.</summary>
    public void AfterConstruct(int eventId) => _afterConstruct = eventId;

    /// <summary>4GL BEFORE FIELD name.</summary>
    public void BeforeField(int eventId, FormField field) => _beforeField[field.Name] = eventId;

    /// <summary>4GL AFTER FIELD name.</summary>
    public void AfterField(int eventId, FormField field) => _afterField[field.Name] = eventId;

    /// <summary>Whether the user typed something into the named field.</summary>
    public bool FieldTouched(FormField field) => !NotFieldTouched(field);

    /// <summary>
    /// Whether the user left the named field untouched.
    ///
    /// A CONSTRUCT distinguishes "typed nothing" from "typed blanks", because
    /// only the first means the column should not be searched at all.
    /// </summary>
    public bool NotFieldTouched(FormField field)
    {
        string? v = Current?.SyncValues
            .FirstOrDefault(s => string.Equals(s.Name, field.Name,
                StringComparison.OrdinalIgnoreCase))?.Value;
        return v is null || v.Trim().Length == 0;
    }

    /// <summary>The clauses this dialog wants the client to report.</summary>
    private List<UiPayload> EventSpecs()
    {
        var specs = new List<UiPayload>();
        foreach ((string f, int id) in _beforeField) specs.Add(new InputEventSpec("BEFORE_FIELD", f, id));
        foreach ((string f, int id) in _afterField) specs.Add(new InputEventSpec("AFTER_FIELD", f, id));
        return specs;
    }

    /// <inheritdoc/>
    public override bool Run()
    {
        if (Finished) return false;

        if (!_beforeDone && _beforeConstruct != NoEvent)
        {
            _beforeDone = true;
            EventId = _beforeConstruct;
            return true;
        }

        if (!_started)
        {
            Ui.Send(new ConstructDialog(Context, Attribute, HelpNo,
                new UiArray(_fields.Select(f => (UiPayload)new ConstructColumn(f.Field)).ToList(), false),
                new UiArray(_fields.Select(f => (UiPayload)new ConstructColumn(f.Column)).ToList(), false),
                new UiArray(EventSpecs())));
            _started = true;
        }

        UiEvent e = Wait();

        if (IsTerminal(e)) return false;

        string? where = e["WHERE"] ?? e.ValueOf("WHERE");
        if (!string.IsNullOrEmpty(where))
        {
            Where = where;
            _output?.Invoke(where);
        }

        int keyed = ResolveKey(e);
        if (keyed != NoEvent) { EventId = keyed; return true; }

        string field = e.InField ?? string.Empty;
        EventId = e.Type switch
        {
            "BEFORE_FIELD" when _beforeField.TryGetValue(field, out int b) => b,
            "AFTER_FIELD" when _afterField.TryGetValue(field, out int a) => a,
            _ => NoEvent,
        };

        if (EventId == NoEvent && e.Type is "ACCEPT" or "DONE")
        {
            // The criteria are in. AFTER CONSTRUCT gets one turn, then the
            // dialog ends.
            EventId = _afterConstruct;
            Exit();
        }
        return true;
    }
}
