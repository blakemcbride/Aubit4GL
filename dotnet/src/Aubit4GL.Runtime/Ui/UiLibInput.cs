namespace Aubit4GL;

/// <summary>
/// 4GL INPUT and INPUT ARRAY.
///
/// The two bindings are the whole data path. SetInputBinding fills
/// <see cref="InBind"/> from the program's variables before the fields are
/// shown; SetOutputBinding reads <see cref="RSet"/> back into them after the
/// user has edited. The generated code supplies both as lambdas, so the runtime
/// moves values without knowing a single variable name.
///
/// The BEFORE/AFTER FIELD clauses are registered by field name and reported as
/// the cursor moves, which is how a 4GL program validates one field at a time.
/// </summary>
public class UILib_Input : UILib_Dialog
{
    private readonly List<FormField> _fields = new();
    private readonly Dictionary<string, int> _beforeField = new(StringComparer.OrdinalIgnoreCase);
    private readonly Dictionary<string, int> _afterField = new(StringComparer.OrdinalIgnoreCase);
    private Action? _input;
    private Action? _output;
    private bool _started;
    private int _beforeRow = NoEvent;
    private int _afterRow = NoEvent;
    private int _beforeInsert = NoEvent;
    private int _afterInsert = NoEvent;
    private int _beforeDelete = NoEvent;
    private int _afterDelete = NoEvent;

    internal UILib_Input(IUiChannel ui, int context, string attribute,
                         int helpNo, bool withoutDefaults)
        : base(ui, context)
    {
        Attribute = attribute ?? string.Empty;
        HelpNo = helpNo;
        WithoutDefaults = withoutDefaults;
    }

    /// <summary>The INPUT statement's ATTRIBUTE clause.</summary>
    public string Attribute { get; }

    /// <summary>The HELP number, 0 when the source gave none.</summary>
    public int HelpNo { get; }

    /// <summary>Whether the statement said WITHOUT DEFAULTS.</summary>
    public bool WithoutDefaults { get; }

    /// <summary>The screen array on the form the fields belong to.</summary>
    public string ScreenArray { get; init; } = string.Empty;

    /// <summary>The program array the rows are read from and written back to.</summary>
    public object? ProgramArray { get; init; }

    /// <summary>
    /// The values going out to the form.
    ///
    /// Generated code appends to this from its input binding, one Append call
    /// per field, in field order.
    /// </summary>
    public ASqlBinding InBind { get; } = new();

    /// <summary>
    /// The values coming back from the form.
    ///
    /// Generated code reads this in its output binding with the same GetData
    /// calls it uses for a database row - the shape is deliberately identical,
    /// because in 4GL a screen record and a table row are the same thing.
    /// </summary>
    public ASqlResult RSet { get; private set; } = new(FglRow.Empty);

    /// <inheritdoc/>
    protected override string UiType => "INPUT";

    /// <summary>4GL INPUT BY NAME field list.</summary>
    public void SetFields(params FormField[] fields) => _fields.AddRange(fields);

    /// <summary>Supplies the callback that fills <see cref="InBind"/>.</summary>
    public void SetInputBinding(Action fill) => _input = fill;

    /// <summary>Supplies the callback that reads <see cref="RSet"/> back.</summary>
    public void SetOutputBinding(Action read) => _output = read;

    /// <summary>4GL BEFORE FIELD name, name ... - one clause, several fields.</summary>
    public void BeforeField(int eventId, params FormField[] fields)
    {
        foreach (FormField f in fields) _beforeField[f.Name] = eventId;
    }

    /// <summary>4GL AFTER FIELD name, name ... - one clause, several fields.</summary>
    public void AfterField(int eventId, params FormField[] fields)
    {
        foreach (FormField f in fields) _afterField[f.Name] = eventId;
    }

    /// <summary>4GL BEFORE ROW.</summary>
    public void BeforeRow(int eventId) => _beforeRow = eventId;

    /// <summary>4GL AFTER ROW.</summary>
    public void AfterRow(int eventId) => _afterRow = eventId;

    /// <summary>4GL BEFORE INSERT.</summary>
    public void BeforeInsert(int eventId) => _beforeInsert = eventId;

    /// <summary>4GL AFTER INSERT.</summary>
    public void AfterInsert(int eventId) => _afterInsert = eventId;

    /// <summary>4GL BEFORE DELETE.</summary>
    public void BeforeDelete(int eventId) => _beforeDelete = eventId;

    /// <summary>4GL AFTER DELETE.</summary>
    public void AfterDelete(int eventId) => _afterDelete = eventId;

    /// <summary>4GL BEFORE INPUT - runs once, before the first field.</summary>
    public void BeforeInput(int eventId) => _beforeInput = eventId;

    /// <summary>4GL AFTER INPUT - runs once, after the dialog accepts.</summary>
    public void AfterInput(int eventId) => _afterInput = eventId;

    private int _beforeInput = NoEvent;
    private int _afterInput = NoEvent;
    private bool _beforeInputDone;

    /// <summary>
    /// 4GL GET_FLDBUF - the text currently in a field.
    ///
    /// This is what the user has typed, before it has been converted to the
    /// variable's type - which is the point of it: a program uses GET_FLDBUF to
    /// look at input that would not convert.
    /// </summary>
    public string UILib_getfldbuf(FormField field) =>
        Current?.ValueOf(field.Name) ?? string.Empty;

    /// <summary>4GL NEXT FIELD name - moves the cursor.</summary>
    public void Nextfield(FormField field) =>
        Ui.Send(new NextfieldMessage(Context, field.Name));

    /// <inheritdoc/>
    public override bool Run()
    {
        if (Finished) return false;

        if (!_beforeInputDone && _beforeInput != NoEvent)
        {
            // BEFORE INPUT runs before the fields are shown, so the program can
            // still set defaults or hide things.
            _beforeInputDone = true;
            EventId = _beforeInput;
            return true;
        }

        if (!_started)
        {
            _input?.Invoke();
            Ui.Send(new InputDialog(Context, Attribute, HelpNo,
                WithoutDefaults ? 1 : 0,
                new UiArray(_fields.Select(f => (UiPayload)new InputField(f.Name)).ToList()),
                new UiArray(EventSpecs())));
            _started = true;
        }

        UiEvent e = Wait();

        // Whatever the event, the client sends the current field values with
        // it, so the program's variables track the screen even mid-dialog -
        // that is what makes BEFORE FIELD able to see what was just typed.
        if (e.SyncValues.Count > 0)
        {
            RSet = new ASqlResult(FglRow.From(e.SyncValues));
            _output?.Invoke();
        }

        if (IsTerminal(e)) return false;

        EventId = Resolve(e);
        return true;
    }

    /// <summary>Maps an incoming event to the clause that claimed it.</summary>
    private int Resolve(UiEvent e)
    {
        int keyed = ResolveKey(e);
        if (keyed != NoEvent) return keyed;

        string field = e.InField ?? string.Empty;
        return e.Type switch
        {
            "BEFORE_FIELD" when _beforeField.TryGetValue(field, out int b) => b,
            "AFTER_FIELD" when _afterField.TryGetValue(field, out int a) => a,
            "BEFORE_INPUT" => _beforeInput,
            "AFTER_INPUT" => _afterInput,
            "BEFORE_ROW" => _beforeRow,
            "AFTER_ROW" => _afterRow,
            "BEFORE_INSERT" => _beforeInsert,
            "AFTER_INSERT" => _afterInsert,
            "BEFORE_DELETE" => _beforeDelete,
            "AFTER_DELETE" => _afterDelete,
            _ => NoEvent,
        };
    }

    /// <summary>The clauses this dialog wants the client to report.</summary>
    private List<UiPayload> EventSpecs()
    {
        var specs = new List<UiPayload>();
        foreach ((string f, int id) in _beforeField) specs.Add(new InputEventSpec("BEFORE_FIELD", f, id));
        foreach ((string f, int id) in _afterField) specs.Add(new InputEventSpec("AFTER_FIELD", f, id));
        if (_afterInput != NoEvent) specs.Add(new InputEventSpec("AFTER_INPUT", string.Empty, _afterInput));
        if (_beforeRow != NoEvent) specs.Add(new InputEventSpec("BEFORE_ROW", string.Empty, _beforeRow));
        if (_afterRow != NoEvent) specs.Add(new InputEventSpec("AFTER_ROW", string.Empty, _afterRow));
        if (_beforeInsert != NoEvent) specs.Add(new InputEventSpec("BEFORE_INSERT", string.Empty, _beforeInsert));
        if (_afterInsert != NoEvent) specs.Add(new InputEventSpec("AFTER_INSERT", string.Empty, _afterInsert));
        if (_beforeDelete != NoEvent) specs.Add(new InputEventSpec("BEFORE_DELETE", string.Empty, _beforeDelete));
        if (_afterDelete != NoEvent) specs.Add(new InputEventSpec("AFTER_DELETE", string.Empty, _afterDelete));
        return specs;
    }
}

/// <summary>
/// 4GL INPUT ARRAY.
///
/// Same dialog as INPUT with a current line on top, which the insert and delete
/// clauses act on. ARR_CURR and SCR_LINE report where the user is.
/// </summary>
public sealed class UILib_InputArray : UILib_Input
{
    internal UILib_InputArray(IUiChannel ui, int context, string attribute,
                              int helpNo, bool withoutDefaults)
        : base(ui, context, attribute, helpNo, withoutDefaults) { }

    /// <summary>4GL ARR_CURR - the array line the cursor is on.</summary>
    public int ArrCurr => int.TryParse(Current?["ARR_CURR"], out int n) ? n : 1;

    /// <summary>4GL SCR_LINE - the screen line the cursor is on.</summary>
    public int ScrLine => int.TryParse(Current?["SCR_LINE"], out int n) ? n : 1;

    /// <summary>4GL ARR_COUNT - how many rows the array holds.</summary>
    public int ArrCount => int.TryParse(Current?["ARR_COUNT"], out int n) ? n : 0;
}
