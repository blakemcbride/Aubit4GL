namespace Aubit4GL;

/// <summary>
/// Base for the report aggregates generated code accumulates into.
///
/// A 4GL report can total a column at several levels at once - a group total
/// and a grand total over the same expression - so each aggregate is its own
/// object with its own reset point. AFTER GROUP OF clears the group-level ones;
/// the report-level ones are cleared only at START REPORT.
///
/// An aggregate over no rows is NULL rather than zero, except COUNT, which is
/// 0. That is what Informix does and what a report footer relies on to
/// distinguish "nothing matched" from "the total came to nothing".
/// </summary>
public abstract class ReportAggregate
{
    /// <summary>How many values have been accumulated.</summary>
    protected int Rows;

    /// <summary>Resets the aggregate at its control break.</summary>
    public virtual void Clear() => Rows = 0;

    /// <summary>The aggregate's current value.</summary>
    public abstract decimal? getValue();
}

/// <summary>4GL COUNT(*).</summary>
public sealed class aggCount : ReportAggregate
{
    /// <summary>Counts one row.</summary>
    public void Increment() => Rows++;

    /// <inheritdoc/>
    public override decimal? getValue() => Rows;
}

/// <summary>
/// 4GL PERCENT(*).
///
/// This one needs both halves of the ratio: how many rows matched, and how many
/// were considered. The generator calls Increment with whether the row matched,
/// so the object counts both.
/// </summary>
public sealed class aggPercent : ReportAggregate
{
    private int _matched;

    /// <summary>Counts a row, recording whether it matched the WHERE clause.</summary>
    public void Increment(bool matched = true)
    {
        Rows++;
        if (matched) _matched++;
    }

    /// <inheritdoc/>
    public override void Clear()
    {
        base.Clear();
        _matched = 0;
    }

    /// <inheritdoc/>
    public override decimal? getValue() =>
        Rows == 0 ? null : 100m * _matched / Rows;
}

/// <summary>4GL SUM(expr).</summary>
public sealed class aggSum : ReportAggregate
{
    private decimal _total;

    /// <summary>Adds a value; a NULL contributes nothing, as in SQL.</summary>
    public void sumAdd(object? value)
    {
        decimal? v = Fgl.AsDecimal(value);
        if (v is null) return;
        _total += v.Value;
        Rows++;
    }

    /// <inheritdoc/>
    public override void Clear()
    {
        base.Clear();
        _total = 0;
    }

    /// <inheritdoc/>
    public override decimal? getValue() => Rows == 0 ? null : _total;
}

/// <summary>4GL AVG(expr).</summary>
public sealed class aggAvg : ReportAggregate
{
    private decimal _total;

    /// <summary>Adds a value; a NULL is not counted, so it cannot drag the mean down.</summary>
    public void avgAdd(object? value)
    {
        decimal? v = Fgl.AsDecimal(value);
        if (v is null) return;
        _total += v.Value;
        Rows++;
    }

    /// <inheritdoc/>
    public override void Clear()
    {
        base.Clear();
        _total = 0;
    }

    /// <inheritdoc/>
    public override decimal? getValue() => Rows == 0 ? null : _total / Rows;
}

/// <summary>4GL MIN(expr).</summary>
public sealed class aggMin : ReportAggregate
{
    private decimal? _best;

    /// <summary>Offers a value, keeping it if it is the smallest so far.</summary>
    public void chkValue(object? value)
    {
        decimal? v = Fgl.AsDecimal(value);
        if (v is null) return;
        Rows++;
        if (_best is null || v < _best) _best = v;
    }

    /// <inheritdoc/>
    public override void Clear()
    {
        base.Clear();
        _best = null;
    }

    /// <inheritdoc/>
    public override decimal? getValue() => _best;
}

/// <summary>4GL MAX(expr).</summary>
public sealed class aggMax : ReportAggregate
{
    private decimal? _best;

    /// <summary>Offers a value, keeping it if it is the largest so far.</summary>
    public void chkValue(object? value)
    {
        decimal? v = Fgl.AsDecimal(value);
        if (v is null) return;
        Rows++;
        if (_best is null || v > _best) _best = v;
    }

    /// <inheritdoc/>
    public override void Clear()
    {
        base.Clear();
        _best = null;
    }

    /// <inheritdoc/>
    public override decimal? getValue() => _best;
}
