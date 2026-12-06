namespace Aubit4GL;

/// <summary>
/// Base for the interactive dialogs generated code drives.
///
/// Every 4GL interactive statement lowers to the same shape:
///
///   using (var d = UI.CreateX(...)) {
///       ...configure...
///       while (d.Run()) {
///           switch (d.GetEventID()) { case 3: ... }
///       }
///   }
///
/// <see cref="Run"/> performs one turn and reports whether the dialog is still
/// live; <see cref="GetEventID"/> says which of the source's clauses fired. The
/// ids are allocated by the generator as it walks the clauses, so this class
/// only has to hand back the one that matched.
///
/// An id of -1 means "the client did something no clause claimed", which the
/// generated switch falls through on - the same as 4GL, where an unhandled key
/// simply does nothing.
/// </summary>
public abstract class UILib_Dialog : IDisposable
{
    /// <summary>Id reported when no clause in the source claimed the event.</summary>
    protected const int NoEvent = -1;

    /// <summary>
    /// 4GL CONTINUE INPUT / CONSTRUCT / DISPLAY / MENU.
    ///
    /// Ends the current clause and goes back to the dialog, which is what the
    /// generated loop does anyway when a clause falls out of its body - so this
    /// records the intent rather than changing the flow. It is on the base
    /// because 4GL spells it for every kind of dialog.
    /// </summary>
    public void Continue() { }

    private readonly List<(string Key, int Id)> _keyBindings = new();
    private bool _finished;

    /// <summary>Creates the dialog against a channel and context number.</summary>
    protected UILib_Dialog(IUiChannel ui, int context)
    {
        Ui = ui;
        Context = context;
    }

    /// <summary>Where messages go.</summary>
    protected IUiChannel Ui { get; }

    /// <summary>The dialog's context number on the wire.</summary>
    public int Context { get; }

    /// <summary>The event the last <see cref="Run"/> resolved.</summary>
    protected UiEvent? Current { get; private set; }

    /// <summary>The clause id the last <see cref="Run"/> matched.</summary>
    protected int EventId { get; set; } = NoEvent;

    /// <summary>The 4GL name of the UI object, used in the FREE message.</summary>
    protected abstract string UiType { get; }

    /// <summary>Which clause the last turn fired, for the generated switch.</summary>
    public int GetEventID() => EventId;

    /// <summary>The key the user last pressed - 4GL's LASTKEY.</summary>
    public string LastKey => Current?.LastKey ?? string.Empty;

    /// <summary>The field the cursor was in - 4GL's INFIELD.</summary>
    public string InFieldName => Current?.InField ?? string.Empty;

    /// <summary>
    /// 4GL ON KEY (...) - binds a key to a clause.
    /// </summary>
    public void OnKey(int eventId, string key) => _keyBindings.Add((key, eventId));

    /// <summary>4GL ON KEY (...) with several keys bound to one clause.</summary>
    public void OnKey(int eventId, UILib_keylist keys)
    {
        foreach (string k in keys.Keys) _keyBindings.Add((k, eventId));
    }

    /// <summary>
    /// Whether the cursor is in the named field - 4GL's INFIELD(name).
    /// </summary>
    public bool Infield(FormField field) =>
        string.Equals(Current?.InField, field.Name, StringComparison.OrdinalIgnoreCase);

    /// <summary>Ends the dialog, so the next <see cref="Run"/> reports false.</summary>
    public void Exit() => _finished = true;

    /// <summary>Whether something has asked the dialog to stop.</summary>
    protected bool Finished => _finished;

    /// <summary>
    /// Resolves an incoming event to a clause id.
    ///
    /// A key event is matched against the ON KEY bindings; anything else is left
    /// to the subclass, which knows its own clause kinds.
    /// </summary>
    protected int ResolveKey(UiEvent e)
    {
        string? key = e.LastKey;
        if (string.IsNullOrEmpty(key)) return NoEvent;

        foreach ((string k, int id) in _keyBindings)
        {
            if (string.Equals(k, key, StringComparison.OrdinalIgnoreCase)) return id;
        }
        return NoEvent;
    }

    /// <summary>Waits for the client's next event and remembers it.</summary>
    protected UiEvent Wait()
    {
        Ui.Send(new WaitForEventIn(Context));
        UiEvent e = Ui.Receive();
        Current = e;
        return e;
    }

    /// <summary>
    /// Whether an event ends the dialog.
    ///
    /// These three are the client saying the user left, and none of them can be
    /// claimed by a clause - a 4GL program tests INT_FLAG afterwards instead.
    /// </summary>
    protected static bool IsTerminal(UiEvent e) =>
        e.Type is "INTERRUPT" or "EXIT" or "CANCEL";

    /// <summary>Runs one turn of the dialog.</summary>
    public abstract bool Run();

    /// <summary>
    /// Releases the dialog on the client.
    ///
    /// Generated code always wraps a dialog in <c>using</c>, so this is where
    /// the FREE goes - the client keeps per-context state, and leaking a
    /// context leaks it there rather than here.
    /// </summary>
    public virtual void Dispose() => Ui.Send(new FreeDialog(UiType, Context));
}
