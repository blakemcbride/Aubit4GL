using Aubit4GL;

// The .NET side of the REPORT probe, matching report.4gl. This is the shape
// the generator should emit for a REPORT: a subclass with one method per
// section and the row values held as fields.

var report = new SalesReport();
report.Start(Console.Out);
report.Row("aaa", 10.50m);
report.Row("aaa", 20.25m);
report.Row("bbb", 5.00m);
report.Finish();

/// <summary>What the generator should produce for REPORT r(code, amt).</summary>
internal sealed class SalesReport : FglReport
{
    private string _code = string.Empty;
    private decimal _amt;

    public SalesReport() => Totals["amt"] = new FglAggregate();

    /// <summary>OUTPUT TO REPORT r(code, amt).</summary>
    public void Row(string code, decimal amt)
    {
        _code = code;
        _amt = amt;
        BeginRow();
        Totals["amt"].Add(amt);
        Totals["amt"].AddRow();
        OnEveryRow();
    }

    protected override void PageHeader()
    {
        Column(1); PrintPartial("Code");
        Column(12); Print("Amount");
        Print("----------------------");
    }

    private void OnEveryRow()
    {
        // code is CHAR(6) in the 4GL, so it reaches the page padded
        Column(1); PrintPartial(FglChar.Char(6).Assign(_code));
        Column(10); Print(FglUsing.Format(_amt, "###,###.##"));
    }

    protected override void OnLastRow()
    {
        Print("Total: ", FglUsing.Format(Totals["amt"].Sum, "###,###.##"));
        Print("Rows:  ", FglUsing.Format(Totals["amt"].Count, "###"));
    }
}
