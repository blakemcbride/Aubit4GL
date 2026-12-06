using System.Globalization;
using System.Text;

namespace Aubit4GL;

/// <summary>
/// A 4GL REPORT.
///
/// The state this carries - page and line numbers, the four margins, page
/// length, how many lines the header and trailer occupy - follows the shape of
/// BaseFGLReport in the original C# library, which had the data model right
/// even though the behaviour was never written.
///
/// The defaults are Informix's and were read out of the generated C rather
/// than guessed: page length 66, margins top 3, bottom 3, left 5, right 132.
/// A report with no OUTPUT section therefore starts three blank lines down and
/// indents every line by five.
///
/// Generated code subclasses this and overrides the sections it needs.
/// </summary>
public abstract class FglReport : IDisposable
{
    private TextWriter? _out;
    private readonly StringBuilder _line = new();
    private bool _finished;
    private bool _anyRow;

    /// <summary>Lines per page - 4GL PAGE LENGTH.</summary>
    public int PageLength { get; set; } = 66;

    /// <summary>Blank lines before the first printed line of a page.</summary>
    public int TopMargin { get; set; } = 3;

    /// <summary>Lines kept clear at the foot of a page.</summary>
    public int BottomMargin { get; set; } = 3;

    /// <summary>Columns every line is indented by.</summary>
    public int LeftMargin { get; set; } = 5;

    /// <summary>The rightmost column - 4GL RIGHT MARGIN.</summary>
    public int RightMargin { get; set; } = 132;

    /// <summary>Current page - 4GL PAGENO.</summary>
    public int PageNo { get; private set; }

    /// <summary>Current line within the page - 4GL LINENO.</summary>
    public int LineNo { get; private set; }

    /// <summary>The column the next PRINT will start at, 1-based.</summary>
    public int ColNo => _line.Length - LeftMargin + 1;

    /// <summary>Report-wide aggregates, keyed by whatever the caller names them.</summary>
    protected Dictionary<string, FglAggregate> Totals { get; } = new();

    /// <summary>Aggregates that reset at each control break.</summary>
    protected Dictionary<string, FglAggregate> GroupTotals { get; } = new();

    /// <summary>4GL START REPORT.</summary>
    public void Start(TextWriter output)
    {
        _out = output;
        PageNo = 0;
        LineNo = 0;
        _finished = false;
        _anyRow = false;
    }

    /// <summary>
    /// 4GL OUTPUT TO REPORT. Call this once per row; the subclass reads the
    /// row's values from wherever it stored them.
    /// </summary>
    protected void BeginRow()
    {
        if (_out is null)
            throw new InvalidOperationException("START REPORT must run before OUTPUT TO REPORT.");
        if (PageNo == 0) NewPage();
        _anyRow = true;
    }

    /// <summary>4GL FINISH REPORT.</summary>
    public void Finish()
    {
        if (_out is null || _finished) return;
        if (_anyRow) OnLastRow();
        FlushLine();
        // pad out to a whole page, as the C runtime does
        while (LineNo < PageLength) WriteRaw(string.Empty);
        _out.Flush();
        _finished = true;
    }

    // -- printing

    /// <summary>
    /// 4GL PRINT. Items are concatenated; a null renders as blanks, matching
    /// how DISPLAY treats it.
    /// </summary>
    protected void Print(params object?[] items)
    {
        EnsureRoom();
        foreach (object? item in items) Append(item);
        FlushLine();
    }

    /// <summary>4GL PRINT with no newline - the row stays open for more.</summary>
    protected void PrintPartial(params object?[] items)
    {
        EnsureRoom();
        foreach (object? item in items) Append(item);
    }

    /// <summary>
    /// 4GL's COLUMN n. Pads to that column, 1-based and measured from the left
    /// margin rather than from the page edge.
    /// </summary>
    protected void Column(int n)
    {
        EnsureRoom();
        int target = LeftMargin + n - 1;
        while (_line.Length < target) _line.Append(' ');
    }

    /// <summary>4GL SKIP n LINES.</summary>
    protected void Skip(int lines)
    {
        FlushLine();
        for (int i = 0; i < lines; i++)
        {
            EnsureRoom();
            WriteRaw(string.Empty);
        }
    }

    /// <summary>4GL SKIP TO TOP OF PAGE.</summary>
    protected void SkipToTopOfPage()
    {
        FlushLine();
        NewPage();
    }

    /// <summary>4GL NEED n LINES - starts a page if this many will not fit.</summary>
    protected void Need(int lines)
    {
        if (LineNo + lines > PageLength - BottomMargin) SkipToTopOfPage();
    }

    private void Append(object? item)
    {
        if (_line.Length == 0) _line.Append(' ', LeftMargin);
        _line.Append(Render(item));
    }

    private static string Render(object? item) => item switch
    {
        null => string.Empty,
        FglChar c => c.ToString(),
        decimal d => d.ToString(CultureInfo.InvariantCulture),
        double d => d.ToString(CultureInfo.InvariantCulture),
        DateOnly d => Fgl.FormatDate(d),
        bool b => b ? "1" : "0",
        _ => item.ToString() ?? string.Empty,
    };

    private void EnsureRoom()
    {
        if (PageNo == 0) NewPage();
        else if (LineNo >= PageLength - BottomMargin) NewPage();
    }

    private void FlushLine()
    {
        if (_line.Length == 0) return;
        WriteRaw(_line.ToString().TrimEnd());
        _line.Clear();
    }

    private void WriteRaw(string text)
    {
        _out!.WriteLine(text);
        LineNo++;
    }

    private void NewPage()
    {
        if (PageNo > 0)
        {
            FlushLine();
            PageTrailer();
            while (LineNo < PageLength) WriteRaw(string.Empty);
        }
        PageNo++;
        LineNo = 0;
        for (int i = 0; i < TopMargin; i++) WriteRaw(string.Empty);
        PageHeader();
    }

    // -- sections a generated report overrides

    /// <summary>4GL PAGE HEADER.</summary>
    protected virtual void PageHeader() { }

    /// <summary>4GL PAGE TRAILER.</summary>
    protected virtual void PageTrailer() { }

    /// <summary>4GL ON LAST ROW.</summary>
    protected virtual void OnLastRow() { }

    /// <inheritdoc/>
    public void Dispose() => Finish();
}
