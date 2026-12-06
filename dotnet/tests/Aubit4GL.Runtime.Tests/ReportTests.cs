using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

public class FglAggregateTests
{
    [Fact]
    public void Null_contributes_to_nothing_as_in_sql()
    {
        var a = new FglAggregate();
        a.Add(10m); a.Add(null); a.Add(20m);
        Assert.Equal(30m, a.Sum);
        Assert.Equal(2, a.ValueCount);       // the null was not a value
        Assert.Equal(15m, a.Average);        // and did not drag the average down
    }

    [Fact]
    public void Count_counts_rows_while_sum_and_avg_see_only_values()
    {
        // COUNT(*) is 3 even though only two rows carried a number.
        var a = new FglAggregate();
        a.AddRow(); a.Add(10m);
        a.AddRow(); a.Add(null);
        a.AddRow(); a.Add(20m);
        Assert.Equal(3, a.Count);
        Assert.Equal(2, a.ValueCount);
        Assert.Equal(15m, a.Average);
    }

    [Fact]
    public void Average_of_nothing_is_null_rather_than_a_divide_by_zero()
    {
        Assert.Null(new FglAggregate().Average);
        Assert.Null(new FglAggregate().Percent);
    }

    [Fact]
    public void Min_and_max_ignore_nulls()
    {
        var a = new FglAggregate();
        a.Add(null); a.Add(5m); a.Add(-3m); a.Add(null); a.Add(9m);
        Assert.Equal(-3m, a.Min);
        Assert.Equal(9m, a.Max);
    }

    [Fact]
    public void Clear_resets_everything_as_a_control_break_does()
    {
        var a = new FglAggregate();
        a.AddRow(); a.Add(10m);
        a.Clear();
        Assert.Equal(0m, a.Sum);
        Assert.Equal(0, a.Count);
        Assert.Null(a.Min);
    }

    [Fact]
    public void Percent_is_the_share_of_rows_meeting_the_condition()
    {
        var a = new FglAggregate();
        a.AddCondition(true); a.AddCondition(false);
        a.AddCondition(true); a.AddCondition(true);
        Assert.Equal(75m, a.Percent);
    }
}

/// <summary>
/// The layout defaults were read out of the generated C, not guessed: page
/// length 66, margins top 3, bottom 3, left 5, right 132. The report probe
/// checks the whole thing against the C runtime line for line.
/// </summary>
public class FglReportTests
{
    private sealed class Simple : FglReport
    {
        public void Row(string text)
        {
            BeginRow();
            Column(1);
            Print(text);
        }
        protected override void PageHeader() => Print("HEADER");
    }

    private static string Run(Action<Simple> body)
    {
        var w = new StringWriter();
        var r = new Simple();
        r.Start(w);
        body(r);
        r.Finish();
        return w.ToString();
    }

    [Fact]
    public void The_defaults_match_Informix()
    {
        var r = new Simple();
        Assert.Equal(66, r.PageLength);
        Assert.Equal(3, r.TopMargin);
        Assert.Equal(3, r.BottomMargin);
        Assert.Equal(5, r.LeftMargin);
        Assert.Equal(132, r.RightMargin);
    }

    [Fact]
    public void A_page_opens_with_the_top_margin_then_the_header()
    {
        string[] lines = Run(r => r.Row("a")).Split('\n');
        Assert.Equal(string.Empty, lines[0].TrimEnd());
        Assert.Equal(string.Empty, lines[1].TrimEnd());
        Assert.Equal(string.Empty, lines[2].TrimEnd());
        Assert.Contains("HEADER", lines[3]);
    }

    [Fact]
    public void Every_line_is_indented_by_the_left_margin()
    {
        string[] lines = Run(r => r.Row("abc")).Split('\n');
        string row = lines.First(l => l.Contains("abc"));
        Assert.StartsWith("     abc", row);       // five spaces
    }

    [Fact]
    public void Column_positions_from_the_left_margin_not_the_page_edge()
    {
        var w = new StringWriter();
        var r = new ColumnProbe();
        r.Start(w);
        r.Emit();
        r.Finish();
        string line = w.ToString().Split('\n').First(l => l.Contains("X"));
        // COLUMN 10 means ten columns past the margin, so index 5+9
        Assert.Equal('X', line[5 + 9]);
    }

    private sealed class ColumnProbe : FglReport
    {
        public void Emit()
        {
            BeginRow();
            Column(10);
            Print("X");
        }
    }

    [Fact]
    public void The_report_is_padded_out_to_a_whole_page()
    {
        string output = Run(r => r.Row("a"));
        Assert.Equal(66, output.Split('\n').Length - 1);
    }

    [Fact]
    public void Output_to_report_before_start_report_fails_loudly()
    {
        var r = new Simple();
        Assert.Throws<InvalidOperationException>(() => r.Row("a"));
    }
}
