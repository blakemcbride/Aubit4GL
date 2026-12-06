using System.Data.Common;

namespace Aubit4GL;

/// <summary>
/// One running 4GL program's runtime state: its database, its status, and
/// (later) its UI channel.
///
/// This exists to replace the old runtime's static <c>SQL.</c> and <c>UI.</c>
/// entry points. Those made three things impossible that all matter here: a
/// second connection in one process, running two programs in one host, and
/// constructing a program in a test without a database or a screen attached.
/// Generated code reaches this through its module base, so the call sites are
/// no longer than they were.
/// </summary>
public sealed class FglSession : IDisposable
{
    /// <summary>Creates a session over a SQL driver and a UI channel.</summary>
    public FglSession(IFglSqlDriver driver, IUiChannel? ui = null)
    {
        Status = new FglStatus();
        Sql = new FglSql(Status, driver);
        Ui = ui ?? new NullUiChannel();
    }

    /// <summary>
    /// Creates a session using the driver A4GL_SQLTYPE names - the same
    /// selection the C runtime makes when it loads its SQL plug-in.
    /// </summary>
    public FglSession() : this(FglSqlDrivers.Resolve()) { }

    /// <summary>Creates a session over a bare connection factory.</summary>
    public FglSession(Func<string, DbConnection> connect, IUiChannel? ui = null)
    {
        Status = new FglStatus();
        Sql = new FglSql(Status, connect);
        Ui = ui ?? new NullUiChannel();
    }

    /// <summary>STATUS and SQLCA for this program.</summary>
    public FglStatus Status { get; }

    /// <summary>The database half of the session.</summary>
    public FglSql Sql { get; }

    /// <summary>
    /// Where UI messages go. Defaults to a null channel, so a batch program -
    /// or a test - needs no screen and no client attached.
    /// </summary>
    public IUiChannel Ui { get; }

    /// <summary>
    /// Where plain DISPLAY output goes. Console by default, which is what a
    /// program run without a UI client does; a test points it at a writer.
    /// </summary>
    public TextWriter Out { get; set; } = Console.Out;

    /// <inheritdoc/>
    public void Dispose() => Sql.Dispose();
}

/// <summary>
/// Base class for a generated 4GL module.
///
/// It carries the session rather than reaching for a global, so a module is
/// constructed with what it needs and can be exercised in isolation.
/// </summary>
public abstract partial class FglModule
{
    /// <summary>Creates the module against a session.</summary>
    protected FglModule(FglSession session) => Session = session;

    /// <summary>
    /// Creates the module with a default session.
    ///
    /// Generated code emits <c>: base()</c>, so this exists for it. The
    /// session is still a real object - it just has no database open and no UI
    /// client attached yet, which is exactly the state a program is in before
    /// its first DATABASE statement.
    /// </summary>
    protected FglModule()
        : this(new FglSession(_ => throw new FglSqlException(-349,
            "Database not selected yet - no DATABASE or CONNECT TO statement has run."))) { }

    /// <summary>The running program's session.</summary>
    protected FglSession Session { get; }

    /// <summary>Shorthand for the session's SQL layer.</summary>
    protected FglSql Sql => Session.Sql;

    /// <summary>Shorthand for STATUS and SQLCA.</summary>
    protected FglStatus Status => Session.Status;

    /// <summary>Shorthand for the session's UI channel.</summary>
    protected IUiChannel Ui => Session.Ui;

    // -- The names generated code uses.
    //
    // These are properties rather than statics so the connection and the status
    // area live on the session. Generated code writes SQL.Connect(...) and
    // sqlca.sqlerrd[1], which bind to these without the generator having to know
    // that a session exists at all.

    /// <summary>The SQL entry points, reached as <c>SQL</c> from generated code.</summary>
    protected ASql SQL => _sqlApi ??= new ASql(Session.Sql, Session.Status);

    /// <summary>The UI entry points, reached as <c>UI</c> from generated code.</summary>
    protected UiApi UI => _uiApi ??= new UiApi(Session.Ui);

    private UiApi? _uiApi;

    /// <summary>4GL SQLCA, whose SQLERRD[2] carries the last SERIAL value.</summary>
    protected FglStatus sqlca => Session.Status;

    /// <summary>4GL SQLCA.SQLCODE.</summary>
    protected int status => Session.Status.Value;

    private ASql? _sqlApi;

    /// <summary>
    /// Records a caught SQL failure into STATUS and SQLCA.
    ///
    /// Generated code calls this from the catch block it emits for WHENEVER
    /// ERROR CONTINUE. The underlying layer has already set the status when the
    /// statement failed; this exists so the value survives a handler that means
    /// to swallow the error and carry on, which is what CONTINUE asks for.
    /// </summary>
    protected void ASqlSetError(ASqlException e) => Session.Status.Failure(e.SqlCode, e.Message);

    /// <summary>
    /// The program's entry point. Generated code overrides this for MAIN.
    /// </summary>
    public virtual void mainEntry() { }

    /// <summary>
    /// Runs a program, and returns the status the process should exit with.
    ///
    /// The generator emits a one-line <c>Main</c> calling this from whichever
    /// module holds the 4GL MAIN, so startup and shutdown policy lives here
    /// rather than in generated source.
    ///
    /// EXIT PROGRAM does not come back through here - it ends the process
    /// itself, having told the UI first. This is the other path: MAIN ran to
    /// its end, so the client is told the program is finishing and the session
    /// is closed. An exception escaping MAIN is reported rather than swallowed,
    /// because a 4GL program that dies silently with status 0 is much harder to
    /// diagnose than one that says what happened.
    /// </summary>
    public static int Run<T>() where T : FglModule, new()
    {
        T module = new();
        try
        {
            module.mainEntry();
        }
        catch (Exception e)
        {
            Console.Error.WriteLine($"Program terminated: {e.Message}");
            return 1;
        }
        finally
        {
            module.Session.Ui.Send(new ProgramStop(0, 0));
            module.Session.Dispose();
        }
        return 0;
    }

    /// <summary>Renders a value at its declared DISPLAY width.</summary>
    protected static string Disp(object? value, int width) => Fgl.Disp(value, width);

    /// <summary>4GL IS NULL. Generated code calls this unqualified.</summary>
    protected static bool IsNull(object? value) => Fgl.IsNull(value);

    /// <summary>
    /// 4GL FGL_LASTKEY - the key that ended the last dialog.
    ///
    /// Read from the session, which the UI layer updates as events arrive, so
    /// a program that tests it after an INPUT sees what the user pressed.
    /// </summary>
    protected int fgl_lastkey() => LastKeyPressed;

    /// <summary>
    /// 4GL FGL_KEYVAL - the numeric code for a key name.
    ///
    /// Returns 0 for a name that is not recognised, which is what a 4GL
    /// program comparing against FGL_LASTKEY expects rather than an exception.
    /// </summary>
    protected static int fgl_keyval(object? name) => Fgl.KeyVal(name);

    /// <summary>
    /// 4GL INTERVAL literal. Generated code calls this unqualified, so it is
    /// surfaced on the module as well as on Fgl.
    /// </summary>
    protected static FglInterval? Interval(object? value, FglIntervalQualifier qualifier) =>
        Fgl.Interval(value, qualifier);

    /// <summary>4GL IS NOT NULL. Generated code calls this unqualified.</summary>
    protected static bool IsNotNull(object? value) => Fgl.IsNotNull(value);

    /// <summary>4GL MATCHES. Generated code calls this unqualified.</summary>
    protected static FglBool Matches(object? value, object? pattern) =>
        Fgl.Matches(value, pattern);

    /// <summary>4GL NOT MATCHES. Generated code calls this unqualified.</summary>
    protected static FglBool NotMatches(object? value, object? pattern) =>
        Fgl.NotMatches(value, pattern);

    /// <summary>4GL SHOWHELP - asks the client to show a help topic.</summary>
    protected void showhelp(int? topic) =>
        Session.Ui.Send(new ShowhelpMessage(topic ?? 0));

    // -- The screen statements and built-in variables 4GL offers unqualified.

    /// <summary>4GL MESSAGE - writes to the message line.</summary>
    protected void Message(object? text) =>
        Session.Ui.Send(new MessageMessage(Fgl.AsString(text) ?? string.Empty, 0));

    /// <summary>4GL ERROR - writes to the error line.</summary>
    protected void Error(object? text) =>
        Session.Ui.Send(new ErrorMessage(Fgl.AsString(text) ?? string.Empty));

    /// <summary>
    /// Names a form, window or screen array in a statement.
    ///
    /// 4GL writes these as bare identifiers rather than strings, so the
    /// generator wraps them to keep them out of the expression grammar. There
    /// is nothing to resolve at runtime - the name is the name.
    /// </summary>
    protected static string FGLIdent(string name) => name;

    /// <summary>4GL DRAW BOX.</summary>
    protected void fgl_drawbox(int rows, int columns, int row, int column, int? colour = null) =>
        UI.DrawBox(rows, columns, row, column, colour);

    /// <summary>4GL ARR_CURR - the array line the cursor is on.</summary>
    protected int arr_curr() => (UI.CurrentContext as UILib_InputArray)?.ArrCurr
        ?? (UI.CurrentContext as UILib_DisplayArray)?.ArrCurr ?? 1;

    /// <summary>4GL SCR_LINE - the screen line the cursor is on.</summary>
    protected int scr_line() => (UI.CurrentContext as UILib_InputArray)?.ScrLine
        ?? (UI.CurrentContext as UILib_DisplayArray)?.ScrLine ?? 1;

    /// <summary>4GL ARR_COUNT - how many rows the array holds.</summary>
    protected int arr_count() => (UI.CurrentContext as UILib_InputArray)?.ArrCount ?? _setCount;

    /// <summary>4GL SET_COUNT - tells the next array dialog how many rows there are.</summary>
    protected void set_count(int? rows) => _setCount = rows ?? 0;

    private int _setCount;

    /// <summary>
    /// 4GL STATUS.
    ///
    /// Generated code compares it against 0 and 100, so it reports SQLCODE:
    /// 0 for success, 100 for NOTFOUND, negative for a failure.
    /// </summary>
    /// Assignable because LET STATUS = 0 is ordinary 4GL: a program clears the
    /// status after handling an error so a later test does not see the old one.
    protected int A4GLStatus
    {
        get => Session.Status.SqlCode;
        set => Session.Status.Set(value);
    }

    /// <summary>4GL INT_FLAG - set when the user interrupted.</summary>
    protected int? int_flag { get; set; }

    /// <summary>The key that ended the last dialog, for FGL_LASTKEY.</summary>
    protected int LastKeyPressed { get; set; }

    /// <summary>
    /// 4GL EXIT PROGRAM.
    ///
    /// Tells the client the program is finishing before leaving, so a UI that
    /// is holding a screen open knows to let go, then ends the process with the
    /// status the program asked for.
    /// </summary>
    protected void ExitProgram(int? code)
    {
        int status = code ?? 0;
        Session.Ui.Send(new ProgramStop(status, 0));
        Session.Dispose();
        Environment.Exit(status);
    }

    /// <summary>
    /// 4GL STARTLOG - opens the error log.
    ///
    /// Everything ERRORLOG writes goes here. The file is appended to rather
    /// than truncated, because a log that a program reopens on every run is not
    /// much of a log.
    /// </summary>
    protected void startlog(string? fileName) => Session.Status.StartLog(fileName);

    /// <summary>4GL QUIT_FLAG.</summary>
    protected int? quit_flag { get; set; }

    // -- 4GL's implicit conversions.
    //
    // 4GL is happy with LET lv_char = lv_int; C# is not. The generator emits
    // one of these at every assignment where the declared types differ, which
    // is why it needs a first pass to learn what those types are. They are
    // surfaced here unqualified because that is how generated code calls them.

    /// <summary>Converts to CHAR text.</summary>
    protected static string? AsChar(object? value) => Fgl.AsChar(value);

    /// <summary>Converts to text.</summary>
    protected static string? AsString(object? value) => Fgl.AsString(value);

    /// <summary>Converts to INTEGER, truncating toward zero.</summary>
    protected static int? AsInt(object? value) => Fgl.AsInt(value);

    /// <summary>Converts to SMALLINT.</summary>
    protected static short? AsSmallInt(object? value) => Fgl.AsSmallInt(value);

    /// <summary>Converts to INT8.</summary>
    protected static long? AsBigInt(object? value) => Fgl.AsBigInt(value);

    /// <summary>Converts to DECIMAL or MONEY.</summary>
    protected static decimal? AsDecimal(object? value) => Fgl.AsDecimal(value);

    /// <summary>Converts to FLOAT.</summary>
    protected static double? AsFloat(object? value) => Fgl.AsFloat(value);

    /// <summary>Converts to SMALLFLOAT.</summary>
    protected static float? AsSmallFloat(object? value) => Fgl.AsSmallFloat(value);

    /// <summary>
    /// Converts to a condition.
    ///
    /// This is the cast the generator emits for IF lv_int THEN, so it yields a
    /// plain bool: 4GL treats NULL as false in a condition, and C# will not
    /// take a bool? as one. <see cref="Fgl.AsBool"/> stays nullable, because a
    /// NULL column read out of a row really is null and the difference matters
    /// there.
    /// </summary>
    protected static bool AsBool(object? value) => Fgl.AsBool(value) ?? false;

    /// <summary>Converts to DATE.</summary>
    protected static DateOnly? AsDate(object? value) => Fgl.AsDate(value);

    /// <summary>Converts to DATETIME.</summary>
    protected static FglDateTime? AsDateTime(object? value) => Fgl.AsDateTime(value);

    /// <summary>Converts to a year-month INTERVAL.</summary>
    protected static FglInterval? AsMonthSpan(object? value) => Fgl.AsMonthSpan(value);

    /// <summary>Converts to a day-time INTERVAL.</summary>
    protected static FglInterval? AsTimeSpan(object? value) => Fgl.AsTimeSpan(value);

    /// <summary>
    /// 4GL string comparison. Generated code calls this unqualified, so it is
    /// surfaced on the module as well as on Fgl.
    /// </summary>
    protected static FglBool CompareString(string? left, string? right, string op) =>
        Fgl.CompareString(left, right, op);

    /// <summary>
    /// The same comparison where a side is not a string - a DATE against a
    /// literal, most often.
    ///
    /// This forwarder has to exist alongside the string one: a member declared
    /// on the module hides every overload of the same name on Fgl, so without
    /// it an unqualified call with a DATE argument fails to compile rather
    /// than picking up the object overload.
    /// </summary>
    protected static FglBool CompareString(object? left, object? right, string op) =>
        Fgl.CompareString(left, right, op);

    /// <summary>
    /// 4GL TODAY.
    ///
    /// Note that the generator currently uses this to INITIALISE a DATE
    /// variable, where 4GL leaves one NULL until it is assigned. That is worth
    /// revisiting in the generator; it is not something to paper over here.
    /// </summary>
    protected static DateOnly Today => Fgl.Today;

    /// <summary>
    /// 4GL DISPLAY, without an AT clause: one line to the program's output.
    /// A null renders as nothing, as 4GL renders it.
    /// </summary>
    protected void Display(params object?[] items) =>
        Session.Out.WriteLine(string.Concat(items.Select(Render)));

    /// <summary>
    /// Renders one DISPLAY item at its type's default width.
    ///
    /// 4GL right-aligns a number in a fixed field rather than printing it
    /// bare: an INTEGER occupies 11 columns, a SMALLINT 6, an INT8 20, a
    /// FLOAT 14 and a DATE 10. String literals pass through untouched, and a
    /// CHAR arrives already padded to its own width. The widths were measured
    /// against the C runtime.
    /// </summary>
    private static string Render(object? item)
    {
        var inv = System.Globalization.CultureInfo.InvariantCulture;
        return item switch
        {
            null => string.Empty,
            string s => s,                                   // a literal, as written
            FglChar c => c.ToString(),                       // already its own width
            bool b => b ? "1" : "0",
            short v => v.ToString(inv).PadLeft(6),
            int v => v.ToString(inv).PadLeft(11),
            long v => v.ToString(inv).PadLeft(20),
            float v => v.ToString("0.00", inv).PadLeft(14),
            double v => v.ToString("0.00", inv).PadLeft(14),
            DateOnly d => Fgl.FormatDate(d),                 // always 10
            // An INTERVAL is right-aligned in the width its own qualifier
            // gives it, so YEAR(4) TO MONTH occupies more columns than
            // YEAR(2) TO MONTH holding the same value. The value carries the
            // qualifier, so nothing has to be passed in alongside it.
            FglInterval iv => iv.ToString().PadLeft(iv.Qualifier.DisplayWidth),
            decimal v => v.ToString(inv),
            _ => item.ToString() ?? string.Empty,
        };
    }
}
