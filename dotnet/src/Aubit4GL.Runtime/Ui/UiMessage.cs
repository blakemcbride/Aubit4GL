namespace Aubit4GL;

/// <summary>
/// One message on the UI wire.
///
/// The runtime does not draw anything. It speaks the same protocol
/// lib/libui/ui_json already speaks, so the clients that exist - the Angular
/// front end, the desktop client, the Java and QT ones - keep working against
/// a .NET program without changing.
///
/// Field names are given explicitly rather than derived from property names,
/// because the C runtime is not consistent about them: DISPLAYAT writes "X"
/// and "Y" while MOVEWINDOW writes "x" and "y". Deriving them would produce a
/// protocol that looks right and is not.
/// </summary>
public abstract record UiPayload
{
    /// <summary>Fields in wire order, named exactly as the C runtime writes them.</summary>
    public abstract IEnumerable<KeyValuePair<string, object?>> Fields { get; }

    /// <summary>Helper for building the field list.</summary>
    protected static KeyValuePair<string, object?> F(string name, object? value) => new(name, value);
}

/// <summary>
/// A nested array of payload objects.
///
/// Termination is per-array, not a global rule: the C runtime writes MENU's
/// MenuCommands and INPUT's Events with a trailing null, but INPUT's Fields
/// without one. Getting that wrong produces JSON a client will either reject
/// or silently mis-count.
/// </summary>
/// <param name="Items">The objects in the array.</param>
/// <param name="NullTerminated">Whether a trailing null is written.</param>
public sealed record UiArray(IReadOnlyList<UiPayload> Items, bool NullTerminated = true);

/// <summary>
/// A top-level protocol message. Unlike a bare <see cref="UiPayload"/> nested
/// inside one, it carries a "type" naming the verb.
/// </summary>
public abstract record UiMessage : UiPayload
{
    /// <summary>The protocol verb, as it appears in the "type" field.</summary>
    public abstract string Type { get; }
}

// -- windows

/// <summary>CREATEWINDOW.</summary>
public sealed record CreateWindow(
    string Name, int X, int Y, int W, int H,
    int FormLine, int ErrorLine, int PromptLine, int MenuLine,
    int CommentLine, int MessageLine, int Border, int Attribute,
    string Style = "", string Text = "", string Config = "") : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CREATEWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
    [
        F("NAME", Name), F("X", X), F("Y", Y), F("W", W), F("H", H),
        F("FORM_LINE", FormLine), F("ERROR_LINE", ErrorLine),
        F("PROMPT_LINE", PromptLine), F("MENU_LINE", MenuLine),
        F("COMMENT_LINE", CommentLine), F("MESSAGE_LINE", MessageLine),
        F("BORDER", Border), F("ATTRIBUTE", Attribute),
        F("STYLE", Style), F("TEXT", Text), F("CONFIG", Config),
    ];
}

/// <summary>CLOSEWINDOW.</summary>
public sealed record CloseWindow(string Window) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CLOSEWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("WINDOW", Window)];
}

/// <summary>CURRENTWINDOW.</summary>
public sealed record CurrentWindow(string Window) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CURRENTWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("WINDOW", Window)];
}

/// <summary>CLEARWINDOW.</summary>
public sealed record ClearWindow(string Window) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CLEARWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("WINDOW", Window)];
}

/// <summary>MOVEWINDOW.</summary>
public sealed record MoveWindow(string Window, int X, int Y, int Absolute) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "MOVEWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("WINDOW", Window), F("X", X), F("Y", Y), F("ABSOLUTE", Absolute)];
}

/// <summary>
/// OPTIONS - sets a program option such as the menu or message line.
///
/// The name is OPTION rather than TYPE because "type" already carries the
/// message verb in this protocol, and two fields differing only by case would
/// collide the moment anything normalises them.
/// </summary>
public sealed record Options(char Option, int Value) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "OPTIONS";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("OPTION", Option.ToString()), F("VALUE", Value)];
}

/// <summary>SHOWWINDOW.</summary>
public sealed record ShowWindow(string Window) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SHOWWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("WINDOW", Window)];
}

/// <summary>HIDEWINDOW.</summary>
public sealed record HideWindow(string Window) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "HIDEWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("WINDOW", Window)];
}

// -- forms

/// <summary>OPENFORM.</summary>
public sealed record OpenForm(string FormName, string Source, string Form = "") : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "OPENFORM";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("FORMNAME", FormName), F("SOURCE", Source), F("Form", Form)];
}

/// <summary>CLOSEFORM.</summary>
public sealed record CloseForm(string FormName) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CLOSEFORM";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("FORMNAME", FormName)];
}

/// <summary>DISPLAYFORM.</summary>
public sealed record DisplayForm(string FormName, int Attribute) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DISPLAYFORM";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("FORMNAME", FormName), F("ATTRIBUTE", Attribute)];
}

/// <summary>OPENWINDOWWITHFORM.</summary>
public sealed record OpenWindowWithForm(string Window, int X, int Y, int Attribute, string Source)
    : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "OPENWINDOWWITHFORM";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("WINDOW", Window), F("X", X), F("Y", Y), F("ATTRIBUTE", Attribute), F("SOURCE", Source)];
}

// -- output

/// <summary>
/// DISPLAYAT.
///
/// X is the COLUMN and Y is the ROW. 4GL writes "DISPLAY x AT row, column",
/// so the two are transposed when generating this - getting it the wrong way
/// round puts every line of output in the wrong place, and only shows up when
/// the row and column happen to differ.
/// </summary>
public sealed record DisplayAt(int X, int Y, int Attribute, string Data) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DISPLAYAT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("X", X), F("Y", Y), F("ATTRIBUTE", Attribute), F("Data", Data)];
}

/// <summary>DRAWBOX, in its four-argument form.</summary>
public sealed record DrawBox(int Arg1, int Arg2, int Arg3, int Arg4, int? Arg5 = null) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DRAWBOX";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields
    {
        get
        {
            var f = new List<KeyValuePair<string, object?>>
            {
                F("arg1", Arg1), F("arg2", Arg2), F("arg3", Arg3), F("arg4", Arg4),
            };
            if (Arg5 is not null) f.Add(F("arg5", Arg5));
            return f;
        }
    }
}

/// <summary>SETCURSOR.</summary>
public sealed record SetCursor(int Position) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETCURSOR";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [F("POSITION", Position)];
}

/// <summary>SETKEYLABEL.</summary>
public sealed record SetKeyLabel(string Dialog, string Label, string Text) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETKEYLABEL";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("DIALOG", Dialog), F("LABEL", Label), F("TEXT", Text)];
}

// -- program lifecycle

/// <summary>PROGRAMSTOP.</summary>
public sealed record ProgramStop(int ExitCode, int Id) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "PROGRAMSTOP";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("EXITCODE", ExitCode), F("ID", Id)];
}

/// <summary>One field named in a DISPLAY ... TO field list.</summary>
/// <param name="Name">The form field's name, with any subscript applied.</param>
public sealed record DisplayField(string Name) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("Name", Name)];
}

/// <summary>
/// One value in a DISPLAY ... TO value list.
///
/// The 4GL type travels with the value because the client formats by type - a
/// DATE and a CHAR holding the same characters are not shown the same way. The
/// text is already rendered, blank padding and all: a CHAR(10) goes out at its
/// declared width, which is what the field on the form expects.
/// </summary>
/// <param name="Type_">The 4GL type code - see <see cref="FglDtype"/>.</param>
/// <param name="Text">The value, rendered.</param>
public sealed record DisplayValue(int Type_, string Text) : UiPayload
{
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("TYPE", Type_), F("Text", Text)];
}

/// <summary>
/// 4GL DISPLAY ... TO field, field ... .
///
/// The fields and the values are two parallel arrays. Neither is
/// null-terminated, unlike most arrays in this protocol, and the attribute is a
/// number - -1 when the statement named none.
/// </summary>
/// <param name="Attribute">The ATTRIBUTE clause, or -1 for none.</param>
/// <param name="FieldList">The fields being displayed to.</param>
/// <param name="Values">The values, in the same order.</param>
public sealed record DisplayTo(int Attribute, UiArray FieldList, UiArray Values) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DISPLAYTO";

    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("ATTRIBUTE", Attribute), F("Fields", FieldList), F("Values", Values)];
}

/// <summary>
/// The 4GL type codes that travel on the wire.
///
/// These are the DTYPE_ values from a4gl_libaubit4gl.h; the client switches on
/// them, so they are part of the protocol rather than an internal detail.
/// </summary>
public static class FglDtype
{
    /// <summary>CHAR.</summary>
    public const int Char = 0;
    /// <summary>SMALLINT.</summary>
    public const int SmallInt = 1;
    /// <summary>INTEGER.</summary>
    public const int Int = 2;
    /// <summary>FLOAT.</summary>
    public const int Float = 3;
    /// <summary>SMALLFLOAT.</summary>
    public const int SmallFloat = 4;
    /// <summary>DECIMAL.</summary>
    public const int Decimal = 5;
    /// <summary>SERIAL.</summary>
    public const int Serial = 6;
    /// <summary>DATE.</summary>
    public const int Date = 7;
    /// <summary>MONEY.</summary>
    public const int Money = 8;
    /// <summary>DATETIME.</summary>
    public const int DateTime = 10;
    /// <summary>VARCHAR.</summary>
    public const int VarChar = 13;
    /// <summary>INTERVAL.</summary>
    public const int Interval = 14;
    /// <summary>INT8.</summary>
    public const int BigInt = 17;

    /// <summary>
    /// The type code for a runtime value.
    ///
    /// 4GL is typeless enough that the generator does not always know what an
    /// expression produced, so the code is taken from the value itself - which
    /// is what the C runtime does too, reading the type off its stack.
    /// </summary>
    public static int Of(object? value) => value switch
    {
        null => Char,
        short => SmallInt,
        int => Int,
        long => BigInt,
        float => SmallFloat,
        double => Float,
        decimal => Decimal,
        DateOnly => Date,
        FglDateTime => DateTime,
        FglInterval => Interval,
        _ => Char,
    };
}
