namespace Aubit4GL;

/// <summary>
/// The builtins that need the running program.
///
/// Everything that can be static lives on <see cref="Fgl"/> and is named
/// Fgl.X by generated code, so a 4GL program is free to have functions of the
/// same names. These few cannot: they read the session's status area or its UI,
/// so they are members of the module base class and generated code calls them
/// unqualified. That is a small, deliberate reservation of names rather than
/// the whole builtin surface.
/// </summary>
public abstract partial class FglModule
{
    /// <summary>
    /// The text of a SQL error code.
    ///
    /// 4GL passes the status it is holding and expects the message back; an
    /// unknown code gives an empty string rather than an invented message.
    /// </summary>
    protected string err_get(int? code)
    {
        int c = code ?? Session.Status.SqlCode;
        if (c == 0) return string.Empty;
        if (c == FglStatus.NotFound) return "No rows found.";
        return Session.Status.SqlErrm.Length > 0
            ? Session.Status.SqlErrm
            : $"SQL error {c}";
    }

    /// <summary>
    /// The last key the user pressed - 4GL's LASTKEY, as a builtin call.
    ///
    /// Reports what the current dialog last saw; zero when no dialog has run.
    /// </summary>
    protected int lastkeypress() =>
        int.TryParse((UI.CurrentContext?.LastKey) ?? string.Empty, out int k) ? k : 0;

    /// <summary>4GL ERRORLOG - appends a line to the log STARTLOG opened.</summary>
    protected void errorlog(object? text) =>
        Session.Status.ErrorLog(Fgl.AsString(text)?.TrimEnd());
}
