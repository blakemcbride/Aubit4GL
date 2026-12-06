using System.Data.Common;

namespace Aubit4GL;

/// <summary>Where a FETCH moves to - the 4GL FETCH directions.</summary>
public enum FetchDirection
{
    /// <summary>FETCH NEXT, and the default.</summary>
    Next,
    /// <summary>FETCH PREVIOUS - scroll cursors only.</summary>
    Previous,
    /// <summary>FETCH FIRST - scroll cursors only.</summary>
    First,
    /// <summary>FETCH LAST - scroll cursors only.</summary>
    Last,
    /// <summary>FETCH CURRENT - scroll cursors only.</summary>
    Current,
    /// <summary>FETCH RELATIVE n - scroll cursors only.</summary>
    Relative,
    /// <summary>FETCH ABSOLUTE n - scroll cursors only.</summary>
    Absolute,
}

/// <summary>
/// A 4GL cursor.
///
/// The two kinds are genuinely different and are implemented differently
/// rather than pretending otherwise. A plain cursor streams from a
/// <see cref="DbDataReader"/>, which is forward-only and holds one row at a
/// time. A SCROLL cursor has to answer FETCH PREVIOUS and FETCH ABSOLUTE, which
/// a reader cannot do, so its rows are read into memory when it is opened -
/// the same trade the C runtime makes.
/// </summary>
public sealed class FglCursor : IDisposable
{
    private readonly FglSql _sql;
    private readonly FglStatus _status;
    private readonly string _sqlText;

    private DbCommand? _command;
    private DbDataReader? _reader;
    private List<FglRow>? _buffered;      // SCROLL cursors only
    private Dictionary<string, int> _names = new();
    private int _position = -1;           // 0-based; -1 is before the first row

    internal FglCursor(string name, string sqlText, FglSql sql, FglStatus status, bool scroll)
    {
        Name = name;
        _sqlText = sqlText;
        _sql = sql;
        _status = status;
        IsScroll = scroll;
    }

    /// <summary>The cursor's 4GL name.</summary>
    public string Name { get; }

    /// <summary>True for a SCROLL cursor, which buffers its rows.</summary>
    public bool IsScroll { get; }

    /// <summary>True between OPEN and CLOSE.</summary>
    public bool IsOpen { get; private set; }

    /// <summary>Rows held, for a SCROLL cursor. Zero until it is opened.</summary>
    public int RowCount => _buffered?.Count ?? 0;

    /// <summary>4GL OPEN cursor [USING ...].</summary>
    public void Open(params object?[] args)
    {
        Close();
        try
        {
            _command = _sql.NewCommand(_sqlText, args);
            _reader = _command.ExecuteReader();
            _names = FglSql.NameMap(_reader);

            if (IsScroll)
            {
                _buffered = new List<FglRow>();
                while (_reader.Read()) _buffered.Add(FglRow.From(_reader, _names));
                _reader.Dispose();
                _reader = null;
            }

            _position = -1;
            IsOpen = true;
            _status.Success();
        }
        catch (Exception ex)
        {
            Close();
            _sql.Fail(ex, $"OPEN {Name} failed");
        }
    }

    /// <summary>
    /// 4GL PUT - writes one row through an insert cursor.
    ///
    /// The cursor was declared FOR INSERT, so its statement is the INSERT and
    /// this runs it with the row's values. 4GL buffers these and writes the
    /// buffer on FLUSH or CLOSE; running each row as it arrives reaches the
    /// same end state, and keeps a failure attached to the PUT that caused it
    /// rather than surfacing at some later FLUSH.
    /// </summary>
    public int Put(params object?[] args)
    {
        try
        {
            using DbCommand cmd = _sql.NewCommand(_sqlText, args);
            int n = cmd.ExecuteNonQuery();
            _status.Success(n);
            return n;
        }
        catch (Exception ex)
        {
            _sql.Fail(ex, $"PUT {Name} failed");
            return 0;
        }
    }

    /// <summary>
    /// 4GL FETCH. Returns the row, or null at end of data - which also sets
    /// STATUS to NOTFOUND (100), the condition FOREACH and WHILE loops test.
    /// </summary>
    public FglRow? Fetch(FetchDirection direction = FetchDirection.Next, int offset = 0)
    {
        if (!IsOpen)
        {
            _status.Failure(-501, $"Cursor {Name} is not open.");
            return null;
        }
        if (direction != FetchDirection.Next && !IsScroll)
        {
            _status.Failure(-509,
                $"FETCH {direction} needs a SCROLL cursor; {Name} was not declared SCROLL.");
            return null;
        }

        try
        {
            return IsScroll ? FetchBuffered(direction, offset) : FetchStreaming();
        }
        catch (Exception ex)
        {
            _sql.Fail(ex, $"FETCH {Name} failed");
            return null;
        }
    }

    private FglRow? FetchStreaming()
    {
        if (_reader is null || !_reader.Read())
        {
            _status.SetNotFound();
            return null;
        }
        _position++;
        FglRow row = FglRow.From(_reader, _names);
        _status.Success(1);
        return row;
    }

    private FglRow? FetchBuffered(FetchDirection direction, int offset)
    {
        List<FglRow> rows = _buffered!;
        int target = direction switch
        {
            FetchDirection.Next => _position + 1,
            FetchDirection.Previous => _position - 1,
            FetchDirection.First => 0,
            FetchDirection.Last => rows.Count - 1,
            FetchDirection.Current => _position,
            FetchDirection.Relative => _position + offset,
            // ABSOLUTE is 1-based in 4GL, as the row number a person would say.
            FetchDirection.Absolute => offset - 1,
            _ => _position + 1,
        };

        if (target < 0 || target >= rows.Count)
        {
            // Stay put rather than moving to an invalid position, so a FETCH
            // PREVIOUS off the front leaves the cursor where it was.
            _status.SetNotFound();
            return null;
        }

        _position = target;
        _status.Success(1);
        return rows[target];
    }

    /// <summary>
    /// Iterates the cursor the way 4GL FOREACH does: open, fetch until there
    /// are no more rows, close. Written as an iterator so the caller can break
    /// out early and still have the cursor closed.
    /// </summary>
    public IEnumerable<FglRow> ForEach(params object?[] args)
    {
        Open(args);
        try
        {
            while (true)
            {
                FglRow? row = Fetch();
                if (row is null) yield break;
                yield return row;
            }
        }
        finally
        {
            Close();
        }
    }

    /// <summary>4GL CLOSE cursor.</summary>
    public void Close()
    {
        _reader?.Dispose();
        _reader = null;
        _command?.Dispose();
        _command = null;
        _buffered = null;
        _position = -1;
        IsOpen = false;
    }

    /// <inheritdoc/>
    public void Dispose() => Close();
}
