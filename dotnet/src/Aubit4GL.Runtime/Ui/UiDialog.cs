namespace Aubit4GL;

/// <summary>
/// One command inside a MENU's MenuCommands array.
///
/// A bare payload, not a message: the C runtime writes these with no "type"
/// field. Ids are 1-based, as the C numbers them.
/// </summary>
public sealed record MenuCommand(
    int Context, int Id, string Text, string Description,
    string Keys = "", int HelpNo = 0) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("KEYS", Keys), F("ID", Id),
        F("TEXT", Text), F("DESCRIPTION", Description), F("HELPNO", HelpNo),
    ];
}

/// <summary>
/// A menu action entry, such as the one the C emits for EXIT MENU:
/// {"CONTEXT":0,"ID":4,"ACTION":"fgl_exit_menu","CMD_NO_TIMEOUT":3}
/// </summary>
public sealed record MenuAction(
    int Context, int Id, string Action, int CmdNoTimeout) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("ID", Id),
        F("ACTION", Action), F("CMD_NO_TIMEOUT", CmdNoTimeout),
    ];
}

/// <summary>
/// MENUSET - changes an option on a menu that is already running. Distinct
/// from <see cref="MenuCommand"/>, which builds the menu in the first place.
/// </summary>
public sealed record MenuSet(int Context, int Id, string Text, string Description) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "MENUSET";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("CONTEXT", Context), F("ID", Id), F("TEXT", Text), F("DESCRIPTION", Description)];
}

/// <summary>
/// MENU. Its commands are nested in a MenuCommands array, matching what
/// uilib.c streams out between opening the array and closing it with a null.
/// </summary>
public sealed record Menu(
    int Context, string Title, string Comment, string Style, string Image,
    IReadOnlyList<UiPayload> MenuCommands) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "MENU";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("CONTEXT", Context), F("TITLE", Title), F("COMMENT", Comment),
        F("STYLE", Style), F("IMAGE", Image), F("MenuCommands", MenuCommands),
    ];
}

/// <summary>
/// HIDEOPTION / SHOWOPTION / NEXTOPTION.
///
/// All three name the option by its TEXT rather than by position, because 4GL
/// writes HIDE OPTION with the option's name - and that name is frequently a
/// variable, so it is only known at run time.
/// </summary>
public sealed record OptionVisibility(string Type_, int Context, string Option) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => Type_;
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("CONTEXT", Context), F("OPTION", Option)];
}

/// <summary>
/// WAITFOREVENT - hands control to the client and waits for a reply.
///
/// The C emits this in two forms: bare, and carrying CONTEXT and CACHED when
/// a dialog is waiting. One type covers both, omitting the fields rather than
/// sending nulls, so the bytes match whichever form is meant.
/// </summary>
public sealed record WaitForEventIn(int? Context = null, int Cached = 0) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "WAITFOREVENT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        Context is null
            ? []
            : [F("CONTEXT", Context.Value), F("CACHED", Cached)];
}

/// <summary>FREE - tears down a dialog context.</summary>
public sealed record FreeDialog(string UiType, int Context) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "FREE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("UITYPE", UiType), F("CONTEXT", Context)];
}

/// <summary>
/// A running MENU.
///
/// The 2012 output drove this with integer event ids and a comment explaining
/// what each number meant:
///
///     switch (menu_2.GetEventID()) { case 0: /* COMMAND */ customer(); ... }
///
/// Here the option is identified by a caller-supplied enum, so the generated
/// switch reads in the 4GL's own vocabulary. The generator knows the option
/// names, so emitting an enum costs it nothing.
/// </summary>
/// <typeparam name="TCommand">An enum naming the menu's commands.</typeparam>
public sealed class FglMenu<TCommand> : IDisposable where TCommand : struct, Enum
{
    private readonly IUiChannel _ui;
    private readonly int _context;
    private readonly List<UiPayload> _commands = new();
    private readonly List<TCommand> _ids = new();
    private bool _shown;
    private TCommand _selected;

    internal FglMenu(IUiChannel ui, int context, string title,
                     string comment = "", string style = "", string image = "")
    {
        _ui = ui;
        _context = context;
        Title = title;
        Comment = comment;
        Style = style;
        Image = image;
    }

    /// <summary>The menu title.</summary>
    public string Title { get; }
    /// <summary>The comment line shown with the menu.</summary>
    public string Comment { get; }
    /// <summary>Presentation style, passed through to the client.</summary>
    public string Style { get; }
    /// <summary>Image name, passed through to the client.</summary>
    public string Image { get; }

    /// <summary>The command the last <see cref="Run"/> selected.</summary>
    public TCommand Selected => _selected;

    /// <summary>4GL COMMAND - adds an option.</summary>
    public FglMenu<TCommand> Add(TCommand command, string text, string description = "")
    {
        Guard();
        _ids.Add(command);
        // The text is trimmed because the C runtime trims it: a COMMAND name is
        // very often a CHAR variable, and its blank padding must not reach the
        // wire or the client would show "Customer            ".
        _commands.Add(new MenuCommand(
            _context, _ids.Count, text.TrimEnd(), (description ?? "").TrimEnd()));
        return this;
    }

    private void Guard()
    {
        if (_shown)
            throw new InvalidOperationException(
                "Menu commands must all be added before the menu is first run.");
    }

    /// <summary>
    /// Runs one turn of the menu loop. Sends the menu the first time, then
    /// waits for the client to choose. Returns false when the dialog ends -
    /// on EXIT, an interrupt, or a reply that names no known command - so the
    /// caller's loop terminates rather than spinning.
    /// </summary>
    public bool Run()
    {
        if (_commands.Count == 0)
            throw new InvalidOperationException("A MENU needs at least one command.");

        if (!_shown)
        {
            _ui.Send(new Menu(_context, Title, Comment, Style, Image, _commands));
            _shown = true;
        }

        _ui.Send(new WaitForEventIn(_context));
        UiEvent e = _ui.Receive();

        if (e.Type is "INTERRUPT" or "EXIT" or "CANCEL") return false;

        int? index = ResolveIndex(e);
        if (index is null || index < 0 || index >= _ids.Count) return false;

        _selected = _ids[index.Value];
        return true;
    }

    /// <summary>
    /// Adds a menu action entry, which is what EXIT MENU compiles to:
    /// {"CONTEXT":0,"ID":3,"ACTION":"fgl_exit_menu","CMD_NO_TIMEOUT":2}
    ///
    /// The C emits one of these alongside the commands, so a menu built
    /// without it is not the same menu on the wire.
    /// </summary>
    public FglMenu<TCommand> AddAction(string action, int cmdNoTimeout)
    {
        Guard();
        _commands.Add(new MenuAction(_context, _commands.Count + 1, action, cmdNoTimeout));
        return this;
    }

    /// <summary>
    /// 4GL HIDE OPTION. The option is named by its text, which may have come
    /// from a variable, so this takes a string rather than the enum.
    /// </summary>
    public void Hide(string option) =>
        _ui.Send(new OptionVisibility("HIDEOPTION", _context, option.TrimEnd()));

    /// <summary>4GL SHOW OPTION.</summary>
    public void Show(string option) =>
        _ui.Send(new OptionVisibility("SHOWOPTION", _context, option.TrimEnd()));

    /// <summary>4GL NEXT OPTION - moves the highlight to a named option.</summary>
    public void NextOption(string option) =>
        _ui.Send(new OptionVisibility("NEXTOPTION", _context, option.TrimEnd()));

    /// <summary>
    /// The text an option currently shows, by command. Useful when the text
    /// came from a variable and the caller needs it back to hide or show it.
    /// </summary>
    public string TextOf(TCommand command)
    {
        int i = _ids.IndexOf(command);
        return i >= 0 && _commands[i] is MenuCommand mc ? mc.Text : string.Empty;
    }

    /// <summary>
    /// Works out which command an event names. The client may answer with the
    /// option's index (ID) or its text, so both are accepted.
    /// </summary>
    private int? ResolveIndex(UiEvent e)
    {
        // The wire numbers commands from 1; the caller's list is 0-based.
        string? id = e["ID"] ?? e["VALUE"];
        if (id is not null && int.TryParse(id, out int n)) return n - 1;

        string? text = e["TEXT"] ?? e["OPTION"];
        if (text is not null)
        {
            int i = _commands.FindIndex(
                c => c is MenuCommand mc
                     && string.Equals(mc.Text, text, StringComparison.OrdinalIgnoreCase));
            if (i >= 0) return i;
        }
        return null;
    }

    /// <inheritdoc/>
    public void Dispose()
    {
        if (_shown) _ui.Send(new FreeDialog("MENU", _context));
    }
}

/// <summary>Creates dialogs on a channel, handing each one its own context id.</summary>
public static class UiDialogs
{
    // The C runtime numbers dialog contexts from 0, and clients key on the
    // value, so this starts below zero and pre-increments to match.
    private static int _nextContext = -1;

    /// <summary>4GL DISPLAY ARRAY.</summary>
    public static FglArrayDialog<TEvent> CreateDisplayArray<TEvent>(
        this IUiChannel ui, string attribute = "-1") where TEvent : struct, Enum =>
        new(ui, Interlocked.Increment(ref _nextContext), attribute, editable: false);

    /// <summary>4GL INPUT ARRAY.</summary>
    public static FglArrayDialog<TEvent> CreateInputArray<TEvent>(
        this IUiChannel ui, string attribute = "-1") where TEvent : struct, Enum =>
        new(ui, Interlocked.Increment(ref _nextContext), attribute, editable: true);

    /// <summary>4GL CONSTRUCT.</summary>
    public static FglConstruct<TEvent> CreateConstruct<TEvent>(
        this IUiChannel ui, string attribute = "-1", bool wrap = false)
        where TEvent : struct, Enum =>
        new(ui, Interlocked.Increment(ref _nextContext), attribute, wrap);

    /// <summary>4GL INPUT.</summary>
    public static FglInput<TEvent> CreateInput<TEvent>(
        this IUiChannel ui, string attribute = "-1",
        bool withoutDefaults = false, bool wrap = false) where TEvent : struct, Enum =>
        new(ui, Interlocked.Increment(ref _nextContext), attribute, withoutDefaults, wrap);

    /// <summary>4GL MENU.</summary>
    public static FglMenu<TCommand> CreateMenu<TCommand>(
        this IUiChannel ui, string title, string comment = "",
        string style = "", string image = "") where TCommand : struct, Enum =>
        new(ui, Interlocked.Increment(ref _nextContext), title, comment, style, image);
}
