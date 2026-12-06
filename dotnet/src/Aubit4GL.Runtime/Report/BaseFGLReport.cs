using System.Text;

namespace Aubit4GL;

/// <summary>
/// The report engine generated code drives.
///
/// A generated report is a class holding one of these, with its sections wired
/// to the events in the constructor. That inverts the usual arrangement - the
/// engine calls back into the report rather than the report deriving from the
/// engine - which is what lets a 4GL module declare several reports side by
/// side without a class hierarchy per report.
///
/// The page is laid out as the C runtime lays it out: TOP MARGIN blank lines,
/// the page header, the body, the page trailer, then blanks out to PAGE LENGTH.
/// A line that would run into the bottom margin or the trailer starts a new
/// page first.
/// </summary>
public sealed class BaseFGLReport : IDisposable
{
    // COLUMN n is concatenated into the line before Print ever sees it - the
    // generator emits Print(x + Column(26) + y) - so Column has to return
    // something Print can find again. These two characters cannot occur in 4GL
    // text, and the marker is stripped as the line is laid down.
    private const char ColumnMark = '\u0001';
    private const char ColumnEnd = '\u0002';

    private readonly StringBuilder _line = new();
    private readonly Stack<SectionFrame> _sections = new();
    private TextWriter? _out;
    private bool _ownsWriter;
    private bool _inPageBreak;

    private readonly record struct SectionFrame(char Why, int StartLine, int Ordinal);

    // -- The fields generated code assigns during startReport.

    /// <summary>TOP MARGIN.</summary>
    public int topMargin = 3;

    /// <summary>BOTTOM MARGIN.</summary>
    public int bottomMargin = 3;

    /// <summary>LEFT MARGIN.</summary>
    public int leftMargin = 5;

    /// <summary>RIGHT MARGIN.</summary>
    public int rightMargin = 132;

    /// <summary>PAGE LENGTH.</summary>
    public int pageLength = 66;

    /// <summary>The current page number, which is 4GL's PAGENO.</summary>
    public int pageNo;

    /// <summary>How many pages have actually been written out.</summary>
    public int printedPageNo;

    /// <summary>The line within the page, which is 4GL's LINENO.</summary>
    public int lineNo;

    /// <summary>The column the open line has reached.</summary>
    public int colNo;

    /// <summary>Where the report is going - a file name, or "stdout".</summary>
    public string outputLoc = "stdout";

    /// <summary>How to open <see cref="outputLoc"/>: F for a file, P for a pipe.</summary>
    public string outputMode = "F";

    /// <summary>TOP OF PAGE text, if the report set one.</summary>
    public string topOfPage = string.Empty;

    /// <summary>Lines held back to reprint at the top of each page.</summary>
    public List<string> header = new();

    /// <summary>Whether START REPORT has run.</summary>
    public bool isStarted;

    /// <summary>Whether any row has reached the report yet.</summary>
    public bool usedData;

    /// <summary>Non-zero once FINISH REPORT is running.</summary>
    public int finishing;

    /// <summary>How many nested sections are open.</summary>
    public int blocks;

    /// <summary>The high-water mark of <see cref="blocks"/>.</summary>
    public int nblocks;

    /// <summary>Which section is printing, for the page-break guard.</summary>
    public int printSection;

    /// <summary>The report's name, for diagnostics.</summary>
    public string repName = string.Empty;

    /// <summary>The module the report was declared in.</summary>
    public string modName = string.Empty;

    /// <summary>How many ORDER BY / GROUP levels the report has.</summary>
    public int acl_rep_ordcnt;

    /// <summary>
    /// Measured height of the page header, or -1 before it has been measured.
    ///
    /// The body cannot be laid out until the header and trailer heights are
    /// known, and the only reliable way to know them is to run them once and
    /// count, which is what the C runtime does as well.
    /// </summary>
    public int linesInHeader = -1;

    /// <summary>Measured height of the page trailer, or -1.</summary>
    public int linesInTrailer = -1;

    /// <summary>Measured height of the first page header, or -1.</summary>
    public int linesInFirstHeader = -1;

    // -- The sections, wired up by the generated constructor.

    /// <summary>PAGE HEADER.</summary>
    public event Action? OnPageHeader;

    /// <summary>The header for page one, when the report declares its own.</summary>
    public event Action? OnFirstPageHeader;

    /// <summary>PAGE TRAILER.</summary>
    public event Action? OnPageTrailer;

    /// <summary>ON LAST ROW.</summary>
    public event Action? OnLastRow;

    /// <summary>BEFORE GROUP OF, by group level.</summary>
    public event Action<int>? OnBeforeGroup;

    /// <summary>AFTER GROUP OF, by group level.</summary>
    public event Action<int>? OnAfterGroup;

    /// <summary>
    /// Where output is going.
    ///
    /// Assigning this takes precedence over <see cref="outputLoc"/>, so a host
    /// program - or a test - can capture a report without touching the file
    /// system.
    /// </summary>
    public TextWriter? Writer
    {
        get => _out;
        set { _out = value; _ownsWriter = false; }
    }

    /// <summary>How many body lines fit before the trailer and bottom margin.</summary>
    private int BodyLimit => pageLength - bottomMargin - Math.Max(linesInTrailer, 0);

    // -- Printing.

    /// <summary>
    /// 4GL's COLUMN n.
    ///
    /// Returns a marker rather than moving anything, because the generator folds
    /// it into a concatenation that <see cref="Print"/> receives as one string.
    /// </summary>
    public string Column(object? n) =>
        string.Concat(ColumnMark, (Fgl.AsInt(n) ?? 1).ToString(), ColumnEnd);

    /// <summary>4GL PRINT - writes the text and ends the line.</summary>
    public void Print(string? text)
    {
        PrintNoNewLine(text);
        EndLine();
    }

    /// <summary>
    /// 4GL PRINT of a value that is not already text.
    ///
    /// PRINT takes any expression, and the generator does not always know what
    /// one produced, so a number or a date arrives here as itself. It is
    /// rendered the way DISPLAY renders it, so the two agree.
    /// </summary>
    public void Print(object? value) => Print(Fgl.AsString(value));

    /// <summary>4GL PRINT with nothing after it - writes a blank line.</summary>
    public void Print() => Print(string.Empty);

    /// <summary>4GL PRINT ... ; of a value that is not already text.</summary>
    public void PrintNoNewLine(object? value) => PrintNoNewLine(Fgl.AsString(value));

    /// <summary>4GL PRINT ... ; - writes the text and leaves the line open.</summary>
    public void PrintNoNewLine(string? text)
    {
        EnsureOpen();
        if (_line.Length == 0) _line.Append(' ', leftMargin);
        Expand(text ?? string.Empty);
        colNo = Math.Max(0, _line.Length - leftMargin) + 1;
    }

    /// <summary>
    /// Copies text into the open line, honouring any COLUMN markers in it.
    ///
    /// A COLUMN that has already been passed does not move backwards - it is
    /// ignored, rather than truncating what is already on the line.
    /// </summary>
    private void Expand(string text)
    {
        int i = 0;
        while (i < text.Length)
        {
            char ch = text[i];
            if (ch != ColumnMark) { _line.Append(ch); i++; continue; }

            int end = text.IndexOf(ColumnEnd, i + 1);
            if (end < 0) { _line.Append(ch); i++; continue; }

            int target = leftMargin + int.Parse(text[(i + 1)..end]) - 1;
            while (_line.Length < target) _line.Append(' ');
            i = end + 1;
        }
    }

    /// <summary>4GL SKIP n LINES.</summary>
    public void SkipLines(int n)
    {
        EndLine();
        for (int i = 0; i < n; i++)
        {
            EnsureOpen();
            WriteRaw(string.Empty);
        }
    }

    /// <summary>4GL SKIP TO TOP OF PAGE.</summary>
    public void SkipToTopOfPage()
    {
        EndLine();
        if (lineNo > 0 || pageNo == 0) NewPage();
    }

    /// <summary>4GL NEED n LINES - breaks the page if this many will not fit.</summary>
    public void NeedLines(int n)
    {
        EnsureOpen();
        if (lineNo + n > BodyLimit) NewPage();
    }

    /// <summary>
    /// Runs BEFORE GROUP OF for a level.
    ///
    /// The control break itself is detected in generated code, which knows the
    /// group expressions - the engine only owns the page. This is here so the
    /// handler the generated constructor wires up has a way in, and so the two
    /// halves of a control break are raised through the same object.
    /// </summary>
    public void RaiseBeforeGroup(int level) => OnBeforeGroup?.Invoke(level);

    /// <summary>Runs AFTER GROUP OF for a level.</summary>
    public void RaiseAfterGroup(int level) => OnAfterGroup?.Invoke(level);

    /// <summary>
    /// 4GL PAUSE.
    ///
    /// Only meaningful when the report is going to a screen; to a file or a
    /// pipe there is nobody to wait for, so it does nothing.
    /// </summary>
    public void Pause() { }

    /// <summary>
    /// 4GL PAUSE "message".
    ///
    /// Same as <see cref="Pause()"/> - there is nobody to wait for when the
    /// report is going to a file or a pipe - but the message is still worth
    /// carrying, so a screen backend can show it.
    /// </summary>
    public void Pause(string? message) => PauseMessage = message ?? string.Empty;

    /// <summary>The text of the last PAUSE.</summary>
    public string PauseMessage { get; private set; } = string.Empty;

    // -- Section bracketing.

    /// <summary>
    /// Opens a report section.
    ///
    /// The generator brackets every section with this so the engine can measure
    /// how tall the header and trailer turn out to be, and so a PRINT inside a
    /// trailer does not recursively trigger another page break.
    /// </summary>
    public void pushReportSection(int sourceLine, char why, string name, int ordinal)
    {
        _sections.Push(new SectionFrame(why, lineNo, ordinal));
        blocks++;
        if (blocks > nblocks) nblocks = blocks;
        printSection = ordinal;
    }

    /// <summary>Closes the section opened by <see cref="pushReportSection"/>.</summary>
    public void popReportSection(int ordinal)
    {
        if (_sections.Count == 0) return;
        SectionFrame frame = _sections.Pop();
        blocks--;

        EndLine();
        int used = lineNo - frame.StartLine;
        if (used < 0) used = lineNo;

        switch (frame.Why)
        {
            case 'p': if (linesInHeader < 0) linesInHeader = used; break;
            case 'P': if (linesInFirstHeader < 0) linesInFirstHeader = used; break;
            case 'T': if (linesInTrailer < 0) linesInTrailer = used; break;
        }

        printSection = _sections.Count > 0 ? _sections.Peek().Ordinal : 0;
    }

    // -- Page and line mechanics.

    private void EnsureOpen()
    {
        Open();
        if (pageNo == 0) NewPage();
        else if (!_inPageBreak && lineNo >= BodyLimit) NewPage();
    }

    private void EndLine()
    {
        if (_line.Length == 0) return;
        WriteRaw(_line.ToString().TrimEnd());
        _line.Clear();
        colNo = 0;
    }

    private void WriteRaw(string text)
    {
        Open();
        _out!.WriteLine(text);
        lineNo++;
    }

    /// <summary>
    /// Starts a page: closes the previous one with its trailer, lays down the
    /// top margin, then runs the header.
    ///
    /// The trailer and header print through the same path as everything else,
    /// so the guard stops them breaking the page they are themselves building.
    /// </summary>
    private void NewPage()
    {
        if (_inPageBreak) return;
        _inPageBreak = true;
        try
        {
            if (pageNo > 0)
            {
                EndLine();
                RunTrailer();
            }

            pageNo++;
            printedPageNo++;
            lineNo = 0;
            for (int i = 0; i < topMargin; i++) WriteRaw(string.Empty);

            if (pageNo == 1 && OnFirstPageHeader is not null) OnFirstPageHeader.Invoke();
            else OnPageHeader?.Invoke();
            EndLine();

            MeasureTrailer();

            foreach (string held in header) { Expand(held); EndLine(); }
        }
        finally { _inPageBreak = false; }
    }

    /// <summary>
    /// Runs the page trailer into a buffer and returns its lines.
    ///
    /// The trailer is a piece of the report like any other, so the only way to
    /// learn what it produces is to run it. Output is captured rather than
    /// written, and the line counter is put back afterwards, so measuring a
    /// trailer costs nothing on the page.
    /// </summary>
    private string[] RenderTrailer()
    {
        if (OnPageTrailer is null) return Array.Empty<string>();

        TextWriter? saved = _out;
        int savedLine = lineNo;
        var buffer = new StringWriter();

        _out = buffer;
        try
        {
            OnPageTrailer.Invoke();
            EndLine();
        }
        finally
        {
            _out = saved;
            lineNo = savedLine;
        }

        return buffer.ToString()
            .Split('\n')
            .SkipLast(1)          // the trailing newline does not start a line
            .Select(l => l.TrimEnd('\r'))
            .ToArray();
    }

    /// <summary>
    /// Works out how tall the page trailer is, before the body is laid out.
    ///
    /// The body's limit depends on the trailer's height, and the trailer does
    /// not run until the page is already full - so on the first page it has to
    /// be measured ahead of time, or the page takes one row too many and the
    /// break lands in the wrong place.
    /// </summary>
    private void MeasureTrailer()
    {
        if (linesInTrailer >= 0) return;
        linesInTrailer = RenderTrailer().Length;
    }

    /// <summary>
    /// Runs the page trailer and places it against the bottom margin.
    ///
    /// 4GL puts the trailer at the foot of the page, not directly under the
    /// last body line - so the gap between them varies with how full the page
    /// is. The trailer's height is not known until it has run, and it is the
    /// report that decides what to print, so it is run into a buffer first and
    /// the padding worked out from the result.
    /// </summary>
    private void RunTrailer()
    {
        if (OnPageTrailer is null)
        {
            while (lineNo < pageLength) WriteRaw(string.Empty);
            return;
        }

        string[] trailer = RenderTrailer();

        int start = pageLength - bottomMargin - trailer.Length;
        while (lineNo < start) WriteRaw(string.Empty);
        foreach (string l in trailer) WriteRaw(l);
        while (lineNo < pageLength) WriteRaw(string.Empty);
    }

    // -- Lifecycle.

    private void Open()
    {
        if (_out is not null) return;

        string where = (outputLoc ?? "stdout").Trim();
        if (where.Length == 0 || where.Equals("stdout", StringComparison.OrdinalIgnoreCase))
        {
            _out = Console.Out;
            _ownsWriter = false;
            return;
        }

        _out = new StreamWriter(where, append: false);
        _ownsWriter = true;
    }

    /// <summary>
    /// 4GL FINISH REPORT.
    ///
    /// Runs ON LAST ROW and any groups still open, closes the last page with
    /// its trailer, and pads out to a whole page - the C runtime leaves a
    /// complete final page, so a report piped to a printer does not leave the
    /// next job starting on the same sheet.
    /// </summary>
    public void finishUp()
    {
        if (!isStarted || finishing != 0) return;
        finishing = 1;
        try
        {
            if (usedData)
            {
                for (int level = acl_rep_ordcnt; level >= 1; level--) OnAfterGroup?.Invoke(level);
                OnLastRow?.Invoke();
            }

            EndLine();
            if (pageNo > 0) RunTrailer();

            _out?.Flush();
        }
        finally
        {
            isStarted = false;
            finishing = 0;
            if (_ownsWriter) { _out?.Dispose(); _out = null; _ownsWriter = false; }
        }
    }

    /// <inheritdoc/>
    public void Dispose() => finishUp();
}
