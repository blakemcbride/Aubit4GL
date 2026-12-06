namespace Aubit4GL;

/// <summary>
/// 4GL PROMPT ... FOR.
///
/// The simplest dialog: it asks one question, hands the answer to the binding
/// the generated code supplied, and ends. The loop the generator emits around it
/// runs exactly once in the ordinary case, and more only when an ON KEY clause
/// keeps it alive.
/// </summary>
public sealed class UILib_Prompt : UILib_Dialog
{
    private readonly string _text;
    private readonly string _promptAttribute;
    private readonly string _fieldAttribute;
    private readonly bool _charMode;
    private readonly int _helpNo;
    private Action<string>? _output;
    private bool _asked;

    internal UILib_Prompt(IUiChannel ui, int context, string text,
                          string promptAttribute, string fieldAttribute,
                          bool charMode, int helpNo)
        : base(ui, context)
    {
        _text = text ?? string.Empty;
        _promptAttribute = promptAttribute ?? string.Empty;
        _fieldAttribute = fieldAttribute ?? string.Empty;
        _charMode = charMode;
        _helpNo = helpNo;
    }

    /// <inheritdoc/>
    protected override string UiType => "PROMPT";

    /// <summary>
    /// Where the answer goes.
    ///
    /// The generated code passes a lambda that assigns the 4GL variable, so the
    /// runtime never needs to know its name or type.
    /// </summary>
    public void SetOutputBinding(Action<string> output) => _output = output;

    /// <inheritdoc/>
    public override bool Run()
    {
        if (Finished) return false;

        if (!_asked)
        {
            Ui.Send(new PromptMessage(Context, _promptAttribute, _fieldAttribute,
                _text, _charMode ? 1 : 0, _helpNo, string.Empty, string.Empty, 0));
            _asked = true;
        }

        UiEvent e = Wait();
        if (IsTerminal(e))
        {
            // An interrupted PROMPT leaves the variable alone, which is what
            // lets a 4GL program test INT_FLAG and keep the previous value.
            return false;
        }

        _output?.Invoke(e.ValueOf("PROMPT") ?? e["VALUE"] ?? string.Empty);

        int keyed = ResolveKey(e);
        if (keyed != NoEvent)
        {
            EventId = keyed;
            return true;
        }

        // No clause claimed it: the answer is in, so the prompt is done. The
        // generated loop sees one turn with no case matching and falls out.
        EventId = NoEvent;
        Exit();
        return true;
    }
}
