namespace Aubit4GL;

// The remaining protocol verbs.
//
// Field names and their order were transcribed from the format strings in
// lib/libui/ui_json, so what goes out matches what the C runtime writes and
// the existing clients already parse. Names that are TitleCase here - Page,
// FileName, HelpId - are spelt that way in the C too, and are left alone.
//
// This was mechanically derived once and is ordinary source from here on:
// it is maintained by hand, not regenerated.

/// <summary>ADDTOTOOLBAR.</summary>
public sealed record AddtotoolbarMessage(string Tag, string Button, string Image, string Tooltip, string Keyval, int Alwaysshow) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "ADDTOTOOLBAR";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("TAG", Tag), F("BUTTON", Button), F("IMAGE", Image), F("TOOLTIP", Tooltip), F("KEYVAL", Keyval), F("ALWAYSSHOW", Alwaysshow)];
}

/// <summary>CANCEL_DELETE - carries no fields.</summary>
public sealed record CancelDeleteMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CANCEL_DELETE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>CANCEL_INSERT - carries no fields.</summary>
public sealed record CancelInsertMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CANCEL_INSERT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>CLEAR.</summary>
public sealed record ClearMessage(int Todefault) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CLEAR";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("TODEFAULT", Todefault)];
}

/// <summary>CLEARFORM.</summary>
public sealed record ClearformMessage(int Todefaults) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CLEARFORM";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("TODEFAULTS", Todefaults)];
}

/// <summary>CLEARSCREEN - carries no fields.</summary>
public sealed record ClearscreenMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "CLEARSCREEN";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>DISPLAY - carries no fields.</summary>
public sealed record DisplayMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DISPLAY";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

// DISPLAYTO is declared in UiMessage.cs as DisplayTo. The stub generated here
// carried its values as one opaque string; the real message sends the field
// list and the values as two parallel arrays, so the accurate one replaced it.

/// <summary>DUMPSCREEN - carries no fields.</summary>
public sealed record DumpscreenMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "DUMPSCREEN";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>ERROR.</summary>
public sealed record ErrorMessage(string Attribute) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "ERROR";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("ATTRIBUTE", Attribute)];
}

/// <summary>EXECUTE - carries no fields.</summary>
public sealed record ExecuteMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "EXECUTE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>FGL_DIALOG_SETICON.</summary>
public sealed record FglDialogSeticonMessage(string Icon, string Text, string CommandOrKey) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "FGL_DIALOG_SETICON";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("ICON", Icon), F("TEXT", Text), F("COMMAND_OR_KEY", CommandOrKey)];
}

/// <summary>FIELDDELIMITERS.</summary>
public sealed record FielddelimitersMessage(string Delims) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "FIELDDELIMITERS";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("DELIMS", Delims)];
}

/// <summary>FILE.</summary>
public sealed record FileMessage(string Name, string Clientname) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "FILE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("NAME", Name), F("CLIENTNAME", Clientname)];
}

/// <summary>FRONTCALL.</summary>
public sealed record FrontcallMessage(string Module, string Name, int Expect) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "FRONTCALL";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("MODULE", Module), F("NAME", Name), F("EXPECT", Expect)];
}

/// <summary>GETKEY - carries no fields.</summary>
public sealed record GetkeyMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "GETKEY";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>MESSAGE.</summary>
public sealed record MessageMessage(string Attribute, int Wait) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "MESSAGE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("ATTRIBUTE", Attribute), F("WAIT", Wait)];
}

/// <summary>NEXTFIELD.</summary>
public sealed record NextfieldMessage(int Context, string Field) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "NEXTFIELD";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("CONTEXT", Context), F("FIELD", Field)];
}

/// <summary>OPENWINDOW.</summary>
public sealed record OpenwindowMessage(string Window, int X, int Y, int Rows, int Columns, string Attribute) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "OPENWINDOW";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("WINDOW", Window), F("X", X), F("Y", Y), F("ROWS", Rows), F("COLUMNS", Columns), F("ATTRIBUTE", Attribute)];
}

/// <summary>PRINTFILE.</summary>
public sealed record PrintfileMessage(string Name, int Pagelength, string Mode) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "PRINTFILE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("NAME", Name), F("PAGELENGTH", Pagelength), F("MODE", Mode)];
}

/// <summary>PROGRAMSTARTUP.</summary>
public sealed record ProgramstartupMessage(string Programname, int Id) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "PROGRAMSTARTUP";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("PROGRAMNAME", Programname), F("ID", Id)];
}

/// <summary>PROMPT.</summary>
public sealed record PromptMessage(int Context, string Promptattribute, string Fieldattribute, string Text, int Charmode, int Helpno, string AttribStyle, string AttribText, int DtypeHint) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "PROMPT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("CONTEXT", Context), F("PROMPTATTRIBUTE", Promptattribute), F("FIELDATTRIBUTE", Fieldattribute), F("TEXT", Text), F("CHARMODE", Charmode), F("HELPNO", Helpno), F("ATTRIB_STYLE", AttribStyle), F("ATTRIB_TEXT", AttribText), F("DTYPE_HINT", DtypeHint)];
}

/// <summary>REPORTPAUSE - carries no fields.</summary>
public sealed record ReportpauseMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "REPORTPAUSE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>REQUESTFILE.</summary>
public sealed record RequestfileMessage(string Fileid) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "REQUESTFILE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("FILEID", Fileid)];
}

/// <summary>RUNINFO.</summary>
public sealed record RuninfoMessage(int Mode, string Cmd, int Runcnt, int Startstop) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "RUNINFO";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("MODE", Mode), F("CMD", Cmd), F("RUNCNT", Runcnt), F("STARTSTOP", Startstop)];
}

/// <summary>SCROLL.</summary>
public sealed record ScrollMessage(int By, string Array) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SCROLL";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("BY", By), F("ARRAY", Array)];
}

/// <summary>SETAPPLICATIONLAUNCHERXML.</summary>
public sealed record SetapplicationlauncherxmlMessage(string File) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETAPPLICATIONLAUNCHERXML";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("FILE", File)];
}

/// <summary>SETARRLINE.</summary>
public sealed record SetarrlineMessage(int Line) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETARRLINE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("LINE", Line)];
}

/// <summary>SETHELPFILE.</summary>
public sealed record SethelpfileMessage(string FileName) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETHELPFILE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("FileName", FileName)];
}

/// <summary>SETINTR - carries no fields.</summary>
public sealed record SetintrMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETINTR";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>SETPAGE.</summary>
public sealed record SetpageMessage(int Page) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETPAGE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("Page", Page)];
}

/// <summary>SETSCRLINE.</summary>
public sealed record SetscrlineMessage(int Line) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETSCRLINE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("LINE", Line)];
}

/// <summary>SETWINDOWTITLE.</summary>
public sealed record SetwindowtitleMessage(string Text) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SETWINDOWTITLE";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("TEXT", Text)];
}

/// <summary>SHOWHELP.</summary>
public sealed record ShowhelpMessage(int HelpId) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SHOWHELP";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("HelpId", HelpId)];
}

/// <summary>SLEEP.</summary>
public sealed record SleepMessage(int Pause) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "SLEEP";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("PAUSE", Pause)];
}

/// <summary>UIDIRECT - carries no fields.</summary>
public sealed record UidirectMessage : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "UIDIRECT";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields => [];
}

/// <summary>UIOPTION.</summary>
public sealed record UioptionMessage(string Name, string Value) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "UIOPTION";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("NAME", Name), F("VALUE", Value)];
}

/// <summary>WINQUESTION.</summary>
public sealed record WinquestionMessage(string Title, string Text, string Default, string Pos, string Icon, int Danger, int Button) : UiMessage
{
    /// <inheritdoc/>
    public override string Type => "WINQUESTION";
    /// <inheritdoc/>
    public override IEnumerable<KeyValuePair<string, object?>> Fields =>
        [F("TITLE", Title), F("TEXT", Text), F("DEFAULT", Default), F("POS", Pos), F("ICON", Icon), F("DANGER", Danger), F("BUTTON", Button)];
}
