using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// 4GL's implicit conversions, checked against the C runtime by the
/// convert.4gl end-to-end probe. These pin the corners.
/// </summary>
public class ConversionTests
{
    /// <summary>
    /// Why these are hand-written rather than delegating to System.Convert.
    ///
    /// Convert.* is the obvious thing to reach for and is wrong in exactly the
    /// three places that matter for 4GL. Each assertion below is a case where
    /// following .NET's conversion would silently produce different answers
    /// from the C runtime.
    /// </summary>
    [Fact]
    public void System_Convert_has_the_wrong_semantics_for_all_three_corners()
    {
        // 1. Rounding. 4GL truncates toward zero; Convert rounds (to even).
        Assert.Equal(8, Convert.ToInt32(7.9));
        Assert.Equal(7, Fgl.AsInt(7.9));
        Assert.Equal(-8, Convert.ToInt32(-7.9));
        Assert.Equal(-7, Fgl.AsInt(-7.9));
        Assert.Equal(2, Convert.ToInt32(2.5));       // banker's rounding
        Assert.Equal(2, Fgl.AsInt(2.5));

        // 2. NULL. 4GL propagates it; Convert turns it into zero.
        Assert.Equal(0, Convert.ToInt32((object?)null));
        Assert.Null(Fgl.AsInt(null));

        // 3. Unparseable text. 4GL yields NULL; Convert throws.
        Assert.Throws<FormatException>(() => Convert.ToInt32("abc"));
        Assert.Null(Fgl.AsInt("abc"));
    }

    [Theory]
    [InlineData("7.9", 7)]
    [InlineData("-7.9", -7)]
    [InlineData("123", 123)]
    [InlineData("  42  ", 42)]
    [InlineData("", null)]
    [InlineData("abc", null)]
    [InlineData(null, null)]
    public void AsInt_truncates_toward_zero_and_yields_null_for_nonsense(
        string? text, int? expected) =>
        Assert.Equal(expected, Fgl.AsInt(text));

    [Fact]
    public void Every_conversion_propagates_null_rather_than_defaulting()
    {
        Assert.Null(Fgl.AsInt(null));
        Assert.Null(Fgl.AsString(null));
        Assert.Null(Fgl.AsDecimal(null));
        Assert.Null(Fgl.AsFloat(null));
        Assert.Null(Fgl.AsDate(null));
        Assert.Null(Fgl.AsBool(null));
        Assert.Null(Fgl.AsSmallInt(null));
        Assert.Null(Fgl.AsBigInt(null));
    }

    [Fact]
    public void Char_to_number_and_back()
    {
        Assert.Equal(123, Fgl.AsInt("123"));
        Assert.Equal("42", Fgl.AsString(42));
        decimal? parsed = Fgl.AsDecimal("12.345");
        Assert.NotNull(parsed);
        Assert.Equal(12.35m, FglNumber.Scale(parsed!.Value, 2));
    }

    [Fact]
    public void A_date_converts_to_and_from_its_day_number()
    {
        DateOnly d = new(2024, 12, 25);
        Assert.Equal(FglDate.ToDayNumber(d), Fgl.AsInt(d));
        Assert.Equal(d, Fgl.AsDate(FglDate.ToDayNumber(d)));
    }

    [Fact]
    public void A_date_reads_and_writes_through_DBDATE()
    {
        Assert.Equal(new DateOnly(2024, 12, 25), Fgl.AsDate("12/25/2024"));
        Assert.Equal("12/25/2024", Fgl.AsString(new DateOnly(2024, 12, 25)));
        Assert.Null(Fgl.AsDate("not a date"));
    }

    [Fact]
    public void A_null_still_occupies_its_display_width()
    {
        // The C runtime prints a NULL INTEGER as eleven blanks, not as
        // nothing - a boxed null carries no type, so the generator passes the
        // width.
        Assert.Equal(new string(' ', 11), Fgl.Disp(null, 11));
        Assert.Equal("         42", Fgl.Disp(42, 11));
    }

    [Fact]
    public void Numbers_right_align_and_text_left_aligns()
    {
        Assert.Equal("         42", Fgl.Disp(42, 11));
        Assert.Equal("ab        ", Fgl.Disp(FglChar.Char(10).Assign("ab"), 10));
    }

    [Fact]
    public void A_value_wider_than_its_field_is_not_truncated_by_Disp()
    {
        // Truncation is the assignment's job, not the display's.
        Assert.Equal("123456", Fgl.Disp(123456, 3));
    }
}
