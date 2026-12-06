namespace Aubit4GL;

/// <summary>
/// A form field named by a 4GL statement.
///
/// The index is the array subscript for a screen array - 1 for a plain field -
/// and "orders.*" style names reach here intact, because it is the form that
/// knows how to expand them, not the generated code.
/// </summary>
/// <param name="Name">The field name as written in the 4GL source.</param>
/// <param name="Index">The screen-array subscript, 1 for a plain field.</param>
public sealed record FormField(string Name, int Index = 1)
{
    /// <summary>
    /// Names a field whose subscript came from a 4GL variable.
    ///
    /// The subscript is very often a SMALLINT - ARR_CURR assigned into one -
    /// and 4GL widens it without comment where C# will not. short? reaches
    /// this through the implicit widening to int?; an int literal still picks
    /// the primary constructor, so this adds no ambiguity. A null subscript
    /// means the first element, which is where 4GL starts.
    /// </summary>
    public FormField(string name, int? index)
        : this(name, index ?? 1) { }

    /// <summary>Whether the name is a wildcard covering a whole record.</summary>
    public bool IsWildcard => Name.EndsWith(".*", StringComparison.Ordinal);

    /// <inheritdoc/>
    public override string ToString() => Index > 1 ? $"{Name}[{Index}]" : Name;
}

/// <summary>
/// The keys a dialog clause is bound to.
///
/// ON KEY (F1, CONTROL-B) reaches the runtime as a list, and an empty list is
/// the common case - the generator emits <c>new UILib_keylist()</c> at every
/// menu command whether or not the source named a key.
/// </summary>
public sealed class UILib_keylist
{
    private readonly List<string> _keys = new();

    /// <summary>Creates an empty key list.</summary>
    public UILib_keylist() { }

    /// <summary>Creates a key list from key names.</summary>
    public UILib_keylist(params string[] keys) => _keys.AddRange(keys);

    /// <summary>The keys, in the order the source named them.</summary>
    public IReadOnlyList<string> Keys => _keys;

    /// <summary>Whether the list names no keys at all.</summary>
    public bool IsEmpty => _keys.Count == 0;

    /// <summary>Adds a key to the list.</summary>
    public UILib_keylist Add(string key)
    {
        _keys.Add(key);
        return this;
    }

    /// <summary>Whether this list contains the named key, ignoring case.</summary>
    public bool Contains(string key) =>
        _keys.Any(k => string.Equals(k, key, StringComparison.OrdinalIgnoreCase));

    /// <inheritdoc/>
    public override string ToString() => string.Join(",", _keys);
}

/// <summary>
/// One attribute from a WINDOW or DISPLAY ... ATTRIBUTE clause.
/// </summary>
/// <param name="Name">The attribute name, for example BORDER or REVERSE.</param>
/// <param name="Value">Its value, where the attribute takes one.</param>
public sealed record FglWindowAttribute(string Name, int Value = 1)
{
    /// <summary>
    /// The whole attribute set of a WINDOW or DISPLAY clause.
    ///
    /// The generator emits every attribute a window can carry in one call,
    /// filled in or zero, rather than only the ones the source named - so this
    /// takes them positionally in that order.
    /// </summary>
    public FglWindowAttribute(bool border, int formLine, int messageLine, int promptLine,
                              int menuLine, int commentLine, int errorLine,
                              string style, string text)
        : this("WINDOW", border ? 1 : 0)
    {
        Border = border;
        FormLine = formLine;
        MessageLine = messageLine;
        PromptLine = promptLine;
        MenuLine = menuLine;
        CommentLine = commentLine;
        ErrorLine = errorLine;
        Style = style;
        Text = text;
    }

    /// <summary>Whether the window is drawn with a border.</summary>
    public bool Border { get; init; }

    /// <summary>The FORM LINE, or 0 for the default.</summary>
    public int FormLine { get; init; }

    /// <summary>The MESSAGE LINE.</summary>
    public int MessageLine { get; init; }

    /// <summary>The PROMPT LINE.</summary>
    public int PromptLine { get; init; }

    /// <summary>The MENU LINE.</summary>
    public int MenuLine { get; init; }

    /// <summary>The COMMENT LINE.</summary>
    public int CommentLine { get; init; }

    /// <summary>The ERROR LINE.</summary>
    public int ErrorLine { get; init; }

    /// <summary>Presentation style, passed through to the client.</summary>
    public string Style { get; init; } = string.Empty;

    /// <summary>Window title text.</summary>
    public string Text { get; init; } = string.Empty;

    /// <inheritdoc/>
    public override string ToString() => Value == 1 ? Name : $"{Name}={Value}";
}

/// <summary>
/// The display attributes a 4GL statement can name.
///
/// These are emitted unqualified by the generator - DISPLAY ... ATTRIBUTE(RED,
/// REVERSE) becomes UI.Options("c", RED, REVERSE) - so they are surfaced as
/// constants with the values the wire protocol uses.
/// </summary>
public static class FglAttributes
{
    /// <summary>No attribute.</summary>
    public const int NORMAL = 0;

    /// <summary>Bold.</summary>
    public const int BOLD = 1;

    /// <summary>Dim.</summary>
    public const int DIM = 2;

    /// <summary>Underlined.</summary>
    public const int UNDERLINE = 4;

    /// <summary>Reverse video.</summary>
    public const int REVERSE = 8;

    /// <summary>Blinking.</summary>
    public const int BLINK = 16;

    /// <summary>Invisible.</summary>
    public const int INVISIBLE = 32;

    /// <summary>Black.</summary>
    public const int BLACK = 256;

    /// <summary>Blue.</summary>
    public const int BLUE = 512;

    /// <summary>Cyan.</summary>
    public const int CYAN = 768;

    /// <summary>Green.</summary>
    public const int GREEN = 1024;

    /// <summary>Magenta.</summary>
    public const int MAGENTA = 1280;

    /// <summary>Red.</summary>
    public const int RED = 1536;

    /// <summary>White.</summary>
    public const int WHITE = 1792;

    /// <summary>Yellow.</summary>
    public const int YELLOW = 2048;
}
