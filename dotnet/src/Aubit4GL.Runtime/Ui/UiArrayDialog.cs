namespace Aubit4GL;

/// <summary>
/// One row of a screen array: {"SUBSCRIPT":"1","Data":["c       ","d       "]}.
///
/// The subscript is a string on the wire, not a number, and the cell data is
/// sent untrimmed - unlike a menu option's text. That is deliberate: these
/// values fill fixed-width screen fields, so their padding is significant.
/// </summary>
public sealed record ArrayRow(int Subscript, IReadOnlyList<string> Data) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("SUBSCRIPT", Subscript.ToString()), F("Data", Data)];
}

/// <summary>DISPLAY ARRAY - a scrollable list the user picks from.</summary>
public sealed record DisplayArrayDialog(
    int Context, string Attribute, int ArrCount, int ArrVariables,
    UiArray Fields_, UiArray Rows, UiArray Events) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DISPLAYARRAY";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("ATTRIBUTE", Attribute),
        F("ARRCOUNT", ArrCount), F("ARRVARIABLES", ArrVariables),
        // Fields is not null-terminated; Rows and Events are.
        F("Fields", Fields_), F("Rows", Rows), F("Events", Events),
    ];
}

/// <summary>
/// INPUT ARRAY - the editable form of a screen array.
///
/// Not simply DISPLAYARRAY with a different verb: it carries six more fields,
/// because an editable list has to say how big the array may grow and which
/// row operations the user is allowed.
/// </summary>
public sealed record InputArrayDialog(
    int Context, string Attribute, int ArrCount, int MaxArrSize,
    int WithoutDefaults, int ArrVariables, int AllowInsert, int AllowDelete,
    int NoNewLines, int Wrap,
    UiArray Fields_, UiArray Rows, UiArray Events) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "INPUTARRAY";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("ATTRIBUTE", Attribute),
        F("ARRCOUNT", ArrCount), F("MAXARRSIZE", MaxArrSize),
        F("WITHOUT_DEFAULTS", WithoutDefaults), F("ARRVARIABLES", ArrVariables),
        F("ALLOWINSERT", AllowInsert), F("ALLOWDELETE", AllowDelete),
        F("NONEWLINES", NoNewLines), F("WRAP", Wrap),
        F("Fields", Fields_), F("Rows", Rows), F("Events", Events),
    ];
}

/// <summary>
/// A running DISPLAY ARRAY or INPUT ARRAY.
///
/// The rows go up front and the client scrolls them, telling the program which
/// line the user is on. ARRLINE and SCRLINE come back with every event: the
/// array subscript and the screen line, which are different numbers whenever
/// the list has scrolled - conflating them is a classic 4GL porting bug.
/// </summary>
/// <typeparam name="TEvent">An enum naming the events this dialog handles.</typeparam>
public sealed class FglArrayDialog<TEvent> : IDisposable where TEvent : struct, Enum
{
    private readonly IUiChannel _ui;
    private readonly int _context;
    private readonly bool _editable;
    private readonly List<UiPayload> _fields = new();
    private readonly List<UiPayload> _rows = new();
    private readonly List<UiPayload> _events = new();
    private readonly List<TEvent> _ids = new();
    private int _columns;
    private bool _shown;

    internal FglArrayDialog(IUiChannel ui, int context, string attribute, bool editable)
    {
        _ui = ui;
        _context = context;
        Attribute = attribute;
        _editable = editable;
    }

    /// <summary>Display attribute, passed through to the client.</summary>
    public string Attribute { get; }

    /// <summary>
    /// The declared size of the 4GL array, which bounds how far an INPUT ARRAY
    /// may grow. Distinct from <see cref="Count"/>, the rows currently in it.
    /// Defaults to the row count when not set.
    /// </summary>
    public int MaxSize { get; set; }

    /// <summary>4GL INPUT ARRAY ... WITHOUT DEFAULTS.</summary>
    public bool WithoutDefaults { get; set; }

    /// <summary>Whether the user may insert rows - false for WITHOUT INSERT.</summary>
    public bool AllowInsert { get; set; } = true;

    /// <summary>Whether the user may delete rows - false for WITHOUT DELETE.</summary>
    public bool AllowDelete { get; set; } = true;

    /// <summary>Whether appending a row past the end is refused.</summary>
    public bool NoNewLines { get; set; }

    /// <summary>4GL ATTRIBUTES(WRAP).</summary>
    public bool Wrap { get; set; }

    /// <summary>The event the last <see cref="Run"/> reported.</summary>
    public TEvent Event { get; private set; }

    /// <summary>
    /// The array subscript the user is on - 4GL's arr_curr(). 1-based.
    /// </summary>
    public int ArrayLine { get; private set; } = 1;

    /// <summary>
    /// The screen line the user is on - 4GL's scr_line(). Not the same as
    /// <see cref="ArrayLine"/> once the list has scrolled.
    /// </summary>
    public int ScreenLine { get; private set; } = 1;

    /// <summary>Rows currently held - 4GL's arr_count().</summary>
    public int Count => _rows.Count;

    /// <summary>Names the screen array, as in "s_arr.*".</summary>
    public FglArrayDialog<TEvent> ScreenRecord(string name)
    {
        Guard();
        _fields.Add(new InputField(name));
        return this;
    }

    /// <summary>Adds a row. Cell values keep their padding, as the C sends them.</summary>
    public FglArrayDialog<TEvent> Row(params string[] cells)
    {
        Guard();
        _columns = Math.Max(_columns, cells.Length);
        _rows.Add(new ArrayRow(_rows.Count + 1, cells));
        return this;
    }

    /// <summary>Registers an event the program wants to be told about.</summary>
    public FglArrayDialog<TEvent> On(TEvent handler, string kind, string field = "")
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
                "An array dialog's rows and events must all be declared before it is first run.");
    }

    /// <summary>Runs one turn of the dialog.</summary>
    public bool Run()
    {
        if (_fields.Count == 0)
            throw new InvalidOperationException(
                "An array dialog needs a screen record, e.g. ScreenRecord(\"s_arr.*\").");

        if (!_shown)
        {
            UiArray fields = new(_fields, NullTerminated: false);
            UiArray rows = new(_rows);
            UiArray events = new(_events);
            _ui.Send(_editable
                ? new InputArrayDialog(
                    _context, Attribute, _rows.Count,
                    MaxArrSize: MaxSize > 0 ? MaxSize : _rows.Count,
                    WithoutDefaults: WithoutDefaults ? 1 : 0,
                    ArrVariables: _columns,
                    AllowInsert: AllowInsert ? 1 : 0,
                    AllowDelete: AllowDelete ? 1 : 0,
                    NoNewLines: NoNewLines ? 1 : 0,
                    Wrap: Wrap ? 1 : 0,
                    fields, rows, events)
                : new DisplayArrayDialog(_context, Attribute, _rows.Count, _columns,
                                         fields, rows, events));
            _shown = true;
        }

        _ui.Send(new WaitForEventIn(_context));
        UiEvent e = _ui.Receive();

        if (int.TryParse(e["ARRLINE"], out int arr) && arr > 0) ArrayLine = arr;
        if (int.TryParse(e["SCRLINE"], out int scr) && scr > 0) ScreenLine = scr;

        if (e.Type is "INTERRUPT" or "ACCEPT" or "CANCEL" or "EXIT") return false;

        if (e["ID"] is not { } raw || !int.TryParse(raw, out int id)
            || id < 1 || id > _ids.Count)
            return false;

        Event = _ids[id - 1];
        return true;
    }

    /// <summary>The cells of a row, 1-based as 4GL subscripts are.</summary>
    public IReadOnlyList<string> RowAt(int subscript) =>
        subscript >= 1 && subscript <= _rows.Count && _rows[subscript - 1] is ArrayRow r
            ? r.Data
            : Array.Empty<string>();

    /// <summary>The row the user is currently on.</summary>
    public IReadOnlyList<string> CurrentRow => RowAt(ArrayLine);

    /// <inheritdoc/>
    public void Dispose()
    {
        if (_shown)
            _ui.Send(new FreeDialog(_editable ? "INPUTARRAY" : "DISPLAYARRAY", _context));
    }
}
