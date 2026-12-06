namespace Aubit4GL;

/// <summary>
/// A report aggregate - SUM, COUNT, AVG, MIN, MAX or PERCENT.
///
/// 4GL aggregates exist at two scopes at once: a GROUP one that resets at each
/// control break, and a report-wide one that does not. Both are the same
/// accumulator with a different reset point, which is why this is one type.
/// </summary>
public sealed class FglAggregate
{
    private decimal _sum;
    private long _values;      // non-null values seen, for SUM and AVG
    private long _rows;        // rows seen, for COUNT(*)
    private decimal? _min;
    private decimal? _max;
    private long _trueCount;

    /// <summary>Adds a value. NULL contributes to nothing, as in SQL.</summary>
    public void Add(decimal? value)
    {
        if (value is null) return;
        _sum += value.Value;
        _values++;
        if (_min is null || value < _min) _min = value;
        if (_max is null || value > _max) _max = value;
    }

    /// <summary>
    /// Counts a row, whether or not it had a value. COUNT(*) counts rows while
    /// SUM and AVG only see non-null values, so the two are tracked apart.
    /// </summary>
    public void AddRow() => _rows++;

    /// <summary>Records a condition for PERCENT(*).</summary>
    public void AddCondition(bool met)
    {
        _rows++;
        if (met) _trueCount++;
    }

    /// <summary>SUM.</summary>
    public decimal Sum => _sum;

    /// <summary>COUNT(*) - rows, not values.</summary>
    public long Count => _rows;

    /// <summary>How many non-null values were added.</summary>
    public long ValueCount => _values;

    /// <summary>AVG - null when nothing was counted, rather than a divide by zero.</summary>
    public decimal? Average => _values == 0 ? null : _sum / _values;

    /// <summary>MIN.</summary>
    public decimal? Min => _min;

    /// <summary>MAX.</summary>
    public decimal? Max => _max;

    /// <summary>PERCENT - the share of rows meeting the condition.</summary>
    public decimal? Percent => _rows == 0 ? null : _trueCount * 100m / _rows;

    /// <summary>Resets the accumulator, as a control break does to a GROUP aggregate.</summary>
    public void Clear()
    {
        _sum = 0;
        _values = 0;
        _rows = 0;
        _min = null;
        _max = null;
        _trueCount = 0;
    }
}
