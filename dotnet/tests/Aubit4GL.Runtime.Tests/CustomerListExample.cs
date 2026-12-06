using Aubit4GL;

namespace Aubit4GL.Examples;

/// <summary>
/// What the generator should emit for customer_list.4gl.
///
/// Hand-written, so that the target shape is settled before the generator is
/// pointed at it. Every choice here is one the generator can make mechanically
/// from the 4GL parse tree - nothing needs judgement at generation time.
///
/// Compare the 2012 output for the equivalent program:
///
///   SQL.Connect("stores7");                        // static, one connection
///   ASqlBinding InBind = SQL.BuildBinding(...);    // by value
///   RSet.GetData(out G_p_customer.fname, 1, 15);   // out + magic index+width
///   public unknown_8 unit_price;                   // MONEY had no type
///   switch (menu.GetEventID()) { case 0: ... }     // magic integers
/// </summary>
public sealed partial class CustomerList : FglModule
{
    /// <summary>Creates the module against a session.</summary>
    public CustomerList(FglSession session) : base(session) { }

    /// <summary>
    /// DEFINE p_customer RECORD. A class rather than a struct: 4GL records are
    /// mutable and passed around by name, and a mutable struct in C# is a
    /// well-known way to lose writes.
    /// </summary>
    public sealed class CustomerRecord
    {
        /// <summary>customer_num INTEGER. Nullable, because 4GL INTEGER can be NULL.</summary>
        public int? CustomerNum;

        /// <summary>fname CHAR(15). The width travels with the value.</summary>
        public FglChar Fname = FglChar.Char(15);

        /// <summary>balance MONEY(8,2). This is what used to emit "unknown_8".</summary>
        public decimal? Balance;
    }

    private readonly CustomerRecord _pCustomer = new();
    private decimal? _total;
    private int? _n;

    /// <summary>MAIN.</summary>
    public void MainEntry()
    {
        Sql.Connect("stores7");

        Ui.Send(new CreateWindow("w_list", X: 3, Y: 2, W: 40, H: 10,
            FormLine: 255, ErrorLine: 255, PromptLine: 255, MenuLine: 255,
            CommentLine: 255, MessageLine: 255, Border: 0, Attribute: 0));

        // LET total = 0 / LET n = 1. MONEY(8,2) rounds to its declared scale
        // on assignment, half away from zero, matching the C runtime.
        _total = FglNumber.Scale(0m, 8, 2);
        _n = 1;

        using FglCursor cCust = Sql.Declare("c_cust",
            "SELECT customer_num, fname, balance FROM customer ORDER BY customer_num");

        // FOREACH ... INTO p_customer.*
        foreach (FglRow row in cCust.ForEach())
        {
            _pCustomer.CustomerNum = row.GetInt(0);
            _pCustomer.Fname = _pCustomer.Fname.Assign(row.GetString(1));
            _pCustomer.Balance = row.GetDecimal(2);

            // IF p_customer.balance IS NOT NULL
            if (_pCustomer.Balance is not null)
                _total = FglNumber.Scale((_total ?? 0m) + _pCustomer.Balance.Value, 8, 2);

            // DISPLAY ... AT n, 1 - the wire carries X as the column and Y as
            // the row, so 4GL's "AT row, column" is transposed here.
            Ui.Send(new DisplayAt(X: 1, Y: _n ?? 0, Attribute: 0,
                                  Data: _pCustomer.Fname.ToString()));
            _n += 1;
        }

        Ui.Send(new DisplayAt(X: 1, Y: _n ?? 0, Attribute: 0, Data: "Total: " + _total));

        // SELECT ... INTO, where finding nothing is a status and not a failure.
        FglRow? one = Sql.SelectOne(
            "SELECT fname FROM customer WHERE customer_num = ?", 999);
        if (one is not null)
            _pCustomer.Fname = _pCustomer.Fname.Assign(one.GetString(0));

        // IF STATUS = NOTFOUND
        if (Status.Value == FglStatus.NotFound)
            Ui.Send(new DisplayAt(X: 1, Y: (_n ?? 0) + 1, Attribute: 0,
                                  Data: "no such customer"));

        Ui.Send(new CloseWindow("w_list"));
    }

    /// <summary>Reads the running total, for tests.</summary>
    public decimal? Total => _total;

    /// <summary>
    /// Reads the record, for tests.
    ///
    /// Named CurrentRecord rather than Current: FglModule now carries a
    /// Current of its own, for 4GL's CURRENT, and a program member of the same
    /// name hides it.
    /// </summary>
    public CustomerRecord CurrentRecord => _pCustomer;
}
