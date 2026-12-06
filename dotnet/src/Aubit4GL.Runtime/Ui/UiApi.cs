namespace Aubit4GL;

/// <summary>
/// 4GL DISPLAY ARRAY.
///
/// The program hands over a page of rows and the user scrolls; unlike INPUT
/// ARRAY nothing comes back except which line was chosen.
/// </summary>
public sealed class UILib_DisplayArray : UILib_Dialog
{
    private readonly List<FormField> _fields = new();
    private readonly List<UiPayload> _rows = new();
    private bool _started;
    private int _beforeRow = NoEvent;
    private int _afterRow = NoEvent;

    internal UILib_DisplayArray(IUiChannel ui, int context, string attribute, int helpNo)
        : base(ui, context)
    {
        Attribute = attribute ?? string.Empty;
        HelpNo = helpNo;
    }

    /// <summary>The DISPLAY ARRAY statement's ATTRIBUTE clause.</summary>
    public string Attribute { get; }

    /// <summary>The HELP number, 0 when the source gave none.</summary>
    public int HelpNo { get; }

    /// <summary>The screen array on the form that the rows are shown in.</summary>
    public string ScreenArray { get; init; } = string.Empty;

    /// <summary>The program array the rows come from.</summary>
    public object? ProgramArray { get; init; }

    /// <inheritdoc/>
    protected override string UiType => "DISPLAY ARRAY";

    /// <summary>The screen-array fields the rows fill.</summary>
    public void SetFields(params FormField[] fields) => _fields.AddRange(fields);

    /// <summary>Adds one row of display values.</summary>
    public void AddRow(int subscript, params object?[] values) =>
        _rows.Add(new ArrayRow(subscript,
            values.Select(v => Fgl.AsString(v) ?? string.Empty).ToList()));

    /// <summary>4GL BEFORE ROW.</summary>
    public void BeforeRow(int eventId) => _beforeRow = eventId;

    /// <summary>4GL AFTER ROW.</summary>
    public void AfterRow(int eventId) => _afterRow = eventId;

    /// <summary>4GL ARR_CURR - the array line the cursor is on.</summary>
    public int ArrCurr => int.TryParse(Current?["ARR_CURR"], out int n) ? n : 1;

    /// <summary>4GL SCR_LINE - the screen line the cursor is on.</summary>
    public int ScrLine => int.TryParse(Current?["SCR_LINE"], out int n) ? n : 1;

    /// <summary>The clauses this dialog wants the client to report.</summary>
    private List<UiPayload> EventSpecs()
    {
        var specs = new List<UiPayload>();
        if (_beforeRow != NoEvent) specs.Add(new InputEventSpec("BEFORE_ROW", string.Empty, _beforeRow));
        if (_afterRow != NoEvent) specs.Add(new InputEventSpec("AFTER_ROW", string.Empty, _afterRow));
        return specs;
    }

    /// <inheritdoc/>
    public override bool Run()
    {
        if (Finished) return false;

        if (!_started)
        {
            Ui.Send(new DisplayArrayDialog(Context, Attribute, _rows.Count, _fields.Count,
                new UiArray(_fields.Select(f => (UiPayload)new InputField(f.Name)).ToList(), false),
                new UiArray(_rows),
                new UiArray(EventSpecs())));
            _started = true;
        }

        UiEvent e = Wait();
        if (IsTerminal(e)) return false;

        int keyed = ResolveKey(e);
        if (keyed != NoEvent) { EventId = keyed; return true; }

        EventId = e.Type switch
        {
            "BEFORE_ROW" => _beforeRow,
            "AFTER_ROW" => _afterRow,
            _ => NoEvent,
        };
        return true;
    }
}

/// <summary>
/// The UI entry points generated code calls.
///
/// Reached as <c>UI</c> from generated code, which is an instance property on
/// <see cref="FglModule"/> - so the channel, the open forms and the dialog
/// contexts all belong to the session rather than to a static, and two programs
/// can run in one process without treading on each other.
///
/// Dialog contexts are numbered from 1 as they are created, which is what the
/// wire protocol expects and what lets a client keep per-dialog state.
/// </summary>
public sealed class UiApi
{
    private readonly IUiChannel _ui;
    private readonly Stack<string> _windows = new();
    private int _context;

    internal UiApi(IUiChannel ui) => _ui = ui;

    /// <summary>The channel underneath, for code that wants to send directly.</summary>
    public IUiChannel Channel => _ui;

    /// <summary>The dialog the program is currently inside.</summary>
    public UILib_Dialog? CurrentContext { get; private set; }

    private int NextContext() => ++_context;

    private T Enter<T>(T dialog) where T : UILib_Dialog
    {
        CurrentContext = dialog;
        return dialog;
    }

    // -- Forms.

    /// <summary>4GL OPEN FORM.</summary>
    public void OpenForm(string name, string source) => _ui.Send(new OpenForm(name, source));

    /// <summary>4GL DISPLAY FORM.</summary>
    public void DisplayForm(string name, string attribute) =>
        _ui.Send(new DisplayForm(name, AttributeOf(attribute)));

    /// <summary>4GL CLOSE FORM.</summary>
    public void CloseForm(string name) => _ui.Send(new CloseForm(name));

    /// <summary>4GL CLEAR FORM.</summary>
    public void ClearForm(bool toDefaults) => _ui.Send(new ClearformMessage(toDefaults ? 1 : 0));

    /// <summary>4GL CLEAR SCREEN.</summary>
    public void ClearScreen() => _ui.Send(new ClearscreenMessage());

    /// <summary>4GL CLEAR field, field ... .</summary>
    public void ClrFields(bool toDefaults, params FormField[] fields)
    {
        // The C runtime sends one CLEAR per named field, and a wildcard reaches
        // the client intact for the form to expand.
        foreach (FormField f in fields)
        {
            _ui.Send(new NextfieldMessage(0, f.ToString()));
            _ui.Send(new ClearMessage(toDefaults ? 1 : 0));
        }
    }

    /// <summary>
    /// 4GL DISPLAY ... TO field, field ... .
    ///
    /// The fields and the values travel as two parallel arrays. They are two
    /// arrays rather than one because the client matches them up itself: a
    /// wildcard like "orders.*" is one entry in the field list that expands to
    /// several values, and only the form knows how many.
    /// </summary>
    public void DisplayField(string attribute, ASqlBinding values, params FormField[] fields)
    {
        var names = fields
            .Select(f => (UiPayload)new DisplayField(f.ToString()))
            .ToList();

        var data = Enumerable.Range(0, values.Count)
            .Select(i => (UiPayload)new DisplayValue(
                FglDtype.Of(values[i]), Fgl.AsString(values[i]) ?? string.Empty))
            .ToList();

        // Neither array is null-terminated here, unlike most of this protocol.
        _ui.Send(new DisplayTo(AttributeOf(attribute),
            new UiArray(names, false), new UiArray(data, false)));
    }

    /// <summary>4GL DISPLAY ... AT row, column.</summary>
    public void DisplayAtXY(int? column, int? row, string? data, string attribute = "") =>
        _ui.Send(new DisplayAt(column ?? 1, row ?? 1, AttributeOf(attribute), data ?? string.Empty));

    // -- Windows.

    /// <summary>4GL OPEN WINDOW.</summary>
    public void CreateFglWindow(string name, int? row, int? column, int? rows, int? columns,
                                params FglWindowAttribute[] attributes)
    {
        _windows.Push(name);
        _ui.Send(new OpenwindowMessage(name, column ?? 1, row ?? 1, rows ?? 0, columns ?? 0,
            string.Join(',', attributes.Select(a => a.ToString()))));
    }

    /// <summary>4GL OPEN WINDOW ... WITH FORM.</summary>
    public void CreateFglWindow(string name, int? row, int? column, string form,
                                params FglWindowAttribute[] attributes)
    {
        _windows.Push(name);
        _ui.Send(new OpenWindowWithForm(name, column ?? 1, row ?? 1,
            attributes.Length > 0 ? attributes[0].Value : 0, form));
    }

    /// <summary>4GL CLOSE WINDOW.</summary>
    public void CloseWindow(string name)
    {
        if (_windows.Count > 0 && _windows.Peek() == name) _windows.Pop();
        _ui.Send(new CloseWindow(name));
    }

    /// <summary>4GL CURRENT WINDOW IS.</summary>
    public void CurrentWindow(string name) => _ui.Send(new CurrentWindow(name));

    /// <summary>4GL CLEAR WINDOW name.</summary>
    public void ClearWindow(string name) => _ui.Send(new ClearWindow(name));

    /// <summary>The window on top of the stack, or "screen" when there is none.</summary>
    public string ActiveWindow => _windows.Count > 0 ? _windows.Peek() : "screen";

    // -- Options and timing.

    /// <summary>4GL OPTIONS - sets one display option.</summary>
    public void Options(string option, params int[] values)
    {
        char o = option.Length > 0 ? option[0] : ' ';
        // ATTRIBUTE(RED, REVERSE) arrives as several values that combine into
        // one attribute word, which is how the wire carries it.
        _ui.Send(new Options(o, values.Aggregate(0, (a, v) => a | v)));
    }

    /// <summary>4GL OPTIONS name value - the named form.</summary>
    public void _Options(string name, int? value) =>
        _ui.Send(new UioptionMessage(name, (value ?? 0).ToString()));

    /// <summary>
    /// 4GL OPTIONS name "value" - the named form with a text value.
    ///
    /// HELP FILE and HELP KEY take a name rather than a number, so the same
    /// statement carries both kinds.
    /// </summary>
    public void Options(string name, string value) =>
        _ui.Send(new UioptionMessage(name, value));

    /// <summary>4GL OPTIONS name "value".</summary>
    public void _Options(string name, string value) => Options(name, value);

    /// <summary>4GL SLEEP n.</summary>
    public void Sleep(int? seconds) => _ui.Send(new SleepMessage(seconds ?? 0));

    /// <summary>4GL DRAW BOX.</summary>
    public void DrawBox(int? rows, int? columns, int? row, int? column, int? colour = null) =>
        _ui.Send(new DrawBox(rows ?? 0, columns ?? 0, row ?? 0, column ?? 0, colour));

    // -- Dialogs.

    /// <summary>4GL MENU.</summary>
    public UILib_Menu CreateMenu(string title) =>
        Enter(new UILib_Menu(_ui, NextContext(), title));

    /// <summary>4GL PROMPT ... FOR.</summary>
    public UILib_Prompt CreatePrompt(string text, string promptAttribute,
                                     string fieldAttribute, bool charMode, int? helpNo) =>
        Enter(new UILib_Prompt(_ui, NextContext(), text, promptAttribute,
            fieldAttribute, charMode, helpNo ?? 0));

    /// <summary>4GL INPUT.</summary>
    public UILib_Input CreateInput(string attribute, int? helpNo, bool withoutDefaults) =>
        Enter(new UILib_Input(_ui, NextContext(), attribute, helpNo ?? 0, withoutDefaults));

    /// <summary>4GL INPUT ARRAY.</summary>
    public UILib_InputArray CreateInputArray(string attribute, int? helpNo, bool withoutDefaults) =>
        Enter(new UILib_InputArray(_ui, NextContext(), attribute, helpNo ?? 0, withoutDefaults));

    /// <summary>
    /// 4GL INPUT ARRAY ... FROM screen-array.
    ///
    /// The program array is passed as well as named: the dialog reads rows out
    /// of it and writes edited rows back, so it needs the object, not a name it
    /// has no way to resolve.
    /// </summary>
    public UILib_InputArray CreateInputArray(string attribute, int? helpNo, bool withoutDefaults,
                                             string screenArray, object? programArray) =>
        Enter(new UILib_InputArray(_ui, NextContext(), attribute, helpNo ?? 0, withoutDefaults)
        {
            ScreenArray = screenArray,
            ProgramArray = programArray,
        });

    /// <summary>4GL DISPLAY ARRAY.</summary>
    public UILib_DisplayArray CreateDisplayArray(string attribute, int? helpNo) =>
        Enter(new UILib_DisplayArray(_ui, NextContext(), attribute, helpNo ?? 0));

    /// <summary>4GL DISPLAY ARRAY program-array TO screen-array.</summary>
    public UILib_DisplayArray CreateDisplayArray(string screenArray, object? programArray,
                                                 string attribute, int? helpNo) =>
        Enter(new UILib_DisplayArray(_ui, NextContext(), attribute, helpNo ?? 0)
        {
            ScreenArray = screenArray,
            ProgramArray = programArray,
        });

    /// <summary>4GL CONSTRUCT.</summary>
    public UILib_Construct Construct(string attribute, int? helpNo) =>
        Enter(new UILib_Construct(_ui, NextContext(), attribute, helpNo ?? 0));

    /// <summary>
    /// Turns an ATTRIBUTE clause into the attribute word the wire carries.
    ///
    /// The generator emits it either as a number already - "1536" - or as the
    /// empty string when the source gave none.
    /// </summary>
    private static int AttributeOf(string? attribute)
    {
        if (string.IsNullOrWhiteSpace(attribute)) return -1;
        if (int.TryParse(attribute, out int n)) return n;

        // "COLOUR=1536" and similar carry the value after the '='.
        int eq = attribute.IndexOf('=');
        return eq >= 0 && int.TryParse(attribute[(eq + 1)..], out int v) ? v : 0;
    }
}
