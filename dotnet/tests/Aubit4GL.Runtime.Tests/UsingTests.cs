using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// All of these agree with the C runtime through the USING probe. The tests
/// exist to pin the rules that are surprising if you come to 4GL from another
/// language, so nobody "fixes" them later.
/// </summary>
public class UsingTests
{
    [Fact]
    public void Zero_is_a_LITERAL_not_a_digit_placeholder()
    {
        // This is the big one. "###,##0.00" is a valid mask in Oracle or Java
        // and means something entirely different in 4GL: the 0s are literal
        // characters, so 1234.5 comes out as 12,340.00 rather than 1,234.50.
        // The zero-fill character in 4GL is &, not 0.
        Assert.Equal("500", FglUsing.Format(50m, "##0"));
        Assert.Equal(" 50", FglUsing.Format(50m, "###"));
    }

    [Theory]
    [InlineData(1234.5, "###,###.##", "  1,234.50")]
    [InlineData(1234.5, "###,##&.&&", "  1,234.50")]
    [InlineData(1234.5, "&&&&&.&&", "01234.50")]
    [InlineData(42, "#####", "   42")]
    [InlineData(42, "&&&&&", "00042")]
    [InlineData(42, "*****", "***42")]
    [InlineData(3.14159, "##.##", " 3.14")]
    public void Common_masks_render_as_the_C_runtime_renders_them(
        double value, string mask, string expected) =>
        Assert.Equal(expected, FglUsing.Format((decimal)value, mask));

    [Fact]
    public void A_zero_integer_part_is_blank_under_hash_but_shown_under_ampersand()
    {
        // Nothing in the integer part is significant, so # leaves it empty.
        Assert.Equal("   ", FglUsing.Format(0m, "###"));
        Assert.Equal("000", FglUsing.Format(0m, "&&&"));
        Assert.Equal("       .00", FglUsing.Format(0m, "###,###.##"));
        Assert.Equal("      0.00", FglUsing.Format(0m, "###,##&.&&"));
    }

    [Fact]
    public void Fill_is_per_position_not_per_field()
    {
        // One & does not zero-fill the whole mask: in "##&" only the last
        // position zero-fills, and it is the one holding the digit anyway.
        Assert.Equal("  7", FglUsing.Format(7m, "##&"));
        Assert.Equal("007", FglUsing.Format(7m, "&&&"));
    }

    [Fact]
    public void A_single_sign_is_fixed_but_a_run_of_them_floats()
    {
        // "-##,###.##" keeps the minus hard against the left edge;
        // "-----" lets it float up against the first digit.
        Assert.Equal("- 1,234.50", FglUsing.Format(-1234.5m, "-##,###.##"));
        Assert.Equal("  -42", FglUsing.Format(-42m, "-----"));
        Assert.Equal("   42", FglUsing.Format(42m, "-----"));
    }

    [Fact]
    public void Currency_floats_the_same_way_a_sign_does()
    {
        Assert.Equal(" $12.50", FglUsing.Format(12.5m, "$$$$.##"));
        Assert.Equal("$ 12.50", FglUsing.Format(12.5m, "$###.##"));
    }

    [Fact]
    public void Sign_and_currency_characters_occupy_digit_positions()
    {
        // "-----" is five positions, not a decoration on a zero-width field.
        // Treating them as decoration makes the value overflow to asterisks.
        Assert.DoesNotContain("*", FglUsing.Format(-42m, "-----"));
        Assert.DoesNotContain("*", FglUsing.Format(12.5m, "$$$$.##"));
    }

    [Fact]
    public void Parentheses_wrap_a_negative_and_never_hold_a_digit()
    {
        Assert.Equal("( 1,234.50)", FglUsing.Format(-1234.5m, "(##,###.##)"));
        // and are blanked for a positive
        Assert.DoesNotContain("(", FglUsing.Format(1234.5m, "(##,###.##)"));
    }

    [Fact]
    public void A_value_too_wide_for_its_mask_fills_the_field_with_asterisks()
    {
        Assert.Equal("******", FglUsing.Format(1234567.8m, "###.##"));
    }

    [Fact]
    public void Left_justify_trims_the_field()
    {
        Assert.Equal("42", FglUsing.Format(42m, "<<<<<"));
    }

    [Fact]
    public void A_separator_only_shows_when_a_digit_sits_to_its_left()
    {
        Assert.Equal("  999", FglUsing.Format(999m, "#,###"));
        Assert.Equal("1,000", FglUsing.Format(1000m, "#,###"));
    }

    [Fact]
    public void Null_renders_as_a_field_of_blanks()
    {
        Assert.Equal(new string(' ', 10), FglUsing.Format((decimal?)null, "###,###.##"));
    }
}
