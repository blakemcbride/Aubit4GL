namespace Aubit4GL;

/// <summary>
/// 4GL MENU.
///
/// The options are added first, each carrying the clause id its COMMAND body
/// was given, then the menu runs until something exits it. Option text is
/// trimmed on the way out because a COMMAND name is very often a CHAR variable,
/// and its blank padding must not reach the client.
///
/// SHOW, HIDE and NEXT OPTION address an option by its text rather than its
/// position, which is what 4GL does - the program says NEXT OPTION "Query", not
/// NEXT OPTION 2.
/// </summary>
public sealed class UILib_Menu : UILib_Dialog
{
    private readonly List<UiPayload> _wire = new();
    private readonly List<(string Text, int EventId)> _options = new();
    private bool _shown;

    internal UILib_Menu(IUiChannel ui, int context, string title)
        : base(ui, context) => Title = title;

    /// <summary>
    /// SHOW OPTION ALL / HIDE OPTION ALL.
    ///
    /// 4GL lets a program show or hide every option at once, so the option name
    /// carries this sentinel rather than the statement being a different one.
    /// </summary>
    public const string MenuAll = "*";

    /// <summary>The menu title.</summary>
    public string Title { get; private set; }

    /// <summary>The comment line shown alongside the menu.</summary>
    public string Comment { get; private set; } = string.Empty;

    /// <inheritdoc/>
    protected override string UiType => "MENU";

    /// <summary>4GL MENU "title".</summary>
    public void SetTitle(string title) => Title = title ?? string.Empty;

    /// <summary>Sets the comment line.</summary>
    public void SetComment(string comment) => Comment = comment ?? string.Empty;

    /// <summary>
    /// 4GL COMMAND - adds an option.
    /// </summary>
    /// <param name="index">The option's position, as the generator counted it.</param>
    /// <param name="text">The option name shown to the user.</param>
    /// <param name="description">The help line shown with it.</param>
    /// <param name="eventId">The clause id to report when it is chosen.</param>
    /// <param name="keys">Keys bound to the option, usually empty.</param>
    public void AddMenuCommand(int index, string? text, string? description,
                               int eventId, UILib_keylist keys)
    {
        if (_shown)
        {
            throw new InvalidOperationException(
                "MENU options must all be added before the menu first runs.");
        }

        string name = (text ?? string.Empty).TrimEnd();
        _options.Add((name, eventId));
        _wire.Add(new MenuCommand(Context, _options.Count, name,
            (description ?? string.Empty).TrimEnd()));

        if (!keys.IsEmpty) OnKey(eventId, keys);
    }

    /// <summary>
    /// Adds a menu action, which is what EXIT MENU compiles to.
    /// </summary>
    public void OnAction(int cmdNoTimeout, string action)
    {
        _wire.Add(new MenuAction(Context, _wire.Count + 1, action, cmdNoTimeout));
    }

    /// <summary>4GL EXIT MENU.</summary>
    public void ExitMenu() => Exit();

    /// <summary>4GL NEXT OPTION "text" - moves the highlight.</summary>
    public void NextOption(string? text) =>
        Ui.Send(new MenuSet(Context, IndexOf(text), Trim(text), string.Empty));

    /// <summary>4GL SHOW OPTION "text".</summary>
    public void ShowOption(string? text) =>
        Ui.Send(new OptionVisibility("SHOW", Context, Trim(text)));

    /// <summary>4GL HIDE OPTION "text".</summary>
    public void HideOption(string? text) =>
        Ui.Send(new OptionVisibility("HIDE", Context, Trim(text)));

    /// <summary>
    /// 4GL BEFORE MENU - reports the clause once, before the first wait.
    ///
    /// It runs before the menu is ever shown, so the program can hide options
    /// that do not apply yet.
    /// </summary>
    public void BeforeMenu(int eventId) => _beforeMenu = eventId;

    private int _beforeMenu = NoEvent;
    private bool _beforeMenuDone;

    private static string Trim(string? text) => (text ?? string.Empty).TrimEnd();

    private int IndexOf(string? text)
    {
        string want = Trim(text);
        for (int i = 0; i < _options.Count; i++)
        {
            if (string.Equals(_options[i].Text, want, StringComparison.OrdinalIgnoreCase))
                return i + 1;
        }
        return 0;
    }

    /// <inheritdoc/>
    public override bool Run()
    {
        if (Finished) return false;

        if (_options.Count == 0)
            throw new InvalidOperationException("A MENU needs at least one COMMAND.");

        if (!_beforeMenuDone && _beforeMenu != NoEvent)
        {
            // BEFORE MENU runs before the menu is displayed, so the program can
            // still change which options it shows.
            _beforeMenuDone = true;
            EventId = _beforeMenu;
            return true;
        }

        if (!_shown)
        {
            Ui.Send(new Menu(Context, Title, Comment, string.Empty, string.Empty, _wire));
            _shown = true;
        }

        UiEvent e = Wait();
        if (IsTerminal(e)) return false;

        int keyed = ResolveKey(e);
        if (keyed != NoEvent) { EventId = keyed; return true; }

        int? index = ResolveIndex(e);
        if (index is null || index < 0 || index >= _options.Count) return false;

        EventId = _options[index.Value].EventId;
        return true;
    }

    /// <summary>
    /// Works out which option the client chose.
    ///
    /// Clients report it either by position or by name, so both are accepted;
    /// the position arrives one-based, as the wire numbers the commands.
    /// </summary>
    private int? ResolveIndex(UiEvent e)
    {
        string? id = e["ID"] ?? e["OPTION"] ?? e["COMMAND"];
        if (id is null) return null;

        if (int.TryParse(id, out int n)) return n - 1;

        for (int i = 0; i < _options.Count; i++)
        {
            if (string.Equals(_options[i].Text, id.TrimEnd(), StringComparison.OrdinalIgnoreCase))
                return i;
        }
        return null;
    }
}
