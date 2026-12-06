using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// All of these were checked against the C runtime through the fidelity probe;
/// these tests pin the edge cases the probe does not cover.
/// </summary>
public class BuiltinTests
{
    [Theory]
    [InlineData("Hello World", 11)]
    [InlineData("   ", 0)]                 // all blanks is zero, not three
    [InlineData("", 0)]
    [InlineData(null, 0)]
    [InlineData("ab   ", 2)]
    [InlineData(" ab", 3)]                 // leading blanks DO count
    public void Length_excludes_trailing_blanks_only(string? s, int expected) =>
        Assert.Equal(expected, Fgl.Length(s));

    [Fact]
    public void Length_counts_characters_not_bytes()
    {
        Assert.Equal(3, Fgl.Length("ééé"));       // 6 bytes, 3 characters
        Assert.Equal(1, Fgl.Length("😀"));         // 4 bytes, 1 character
    }

    [Theory]
    [InlineData(1, 5, "Hello")]
    [InlineData(7, 11, "World")]
    [InlineData(1, 1, "H")]                // 1-based and inclusive at both ends
    [InlineData(1, 99, "Hello World")]     // an over-long bound is clamped
    [InlineData(0, 5, "Hello")]            // as is one below the start
    [InlineData(5, 1, "")]                 // an inverted range is empty
    public void Substring_bounds_are_1_based_and_inclusive(int from, int to, string expected) =>
        Assert.Equal(expected, Fgl.Substring("Hello World", from, to));

    [Fact]
    public void Substring_steps_in_characters_not_utf16_units()
    {
        // A surrogate pair is one character, so [1,1] takes the whole emoji
        // rather than half of it - which would be an unpaired surrogate.
        Assert.Equal("😀", Fgl.Substring("😀b", 1, 1));
        Assert.Equal("b", Fgl.Substring("😀b", 2, 2));
        Assert.Equal("éé", Fgl.Substring("ééé", 1, 2));
    }

    [Fact]
    public void Clipped_removes_trailing_blanks_and_null_clips_to_empty()
    {
        Assert.Equal("Hello World", Fgl.Clipped("Hello World   "));
        Assert.Equal(" ab", Fgl.Clipped(" ab  "));      // leading blanks kept
        Assert.Equal(string.Empty, Fgl.Clipped(null));
        Assert.Equal(string.Empty, Fgl.Clipped("    "));
    }

    [Fact]
    public void Ord_and_ascii_are_inverses()
    {
        Assert.Equal(65, Fgl.Ord("A"));
        Assert.Equal("A", Fgl.Ascii(65));
        Assert.Equal(0, Fgl.Ord(""));                   // empty is zero, not a throw
        Assert.Equal(string.Empty, Fgl.Ascii(-1));
    }

    [Fact]
    public void Weekday_is_zero_for_sunday()
    {
        // The C runtime gives 4 for 29 February 2024, a Thursday.
        Assert.Equal(4, Fgl.Weekday(new DateOnly(2024, 2, 29)));
        Assert.Equal(0, Fgl.Weekday(new DateOnly(2024, 3, 3)));   // Sunday
        Assert.Equal(6, Fgl.Weekday(new DateOnly(2024, 3, 2)));   // Saturday
    }

    [Fact]
    public void Mdy_takes_month_day_year_in_that_order()
    {
        // MDY(2,29,2024) is 29 February, not 2 December - the argument order
        // is the one thing about this function that is easy to get wrong.
        DateOnly d = Fgl.Mdy(2, 29, 2024);
        Assert.Equal(2, d.Month);
        Assert.Equal(29, d.Day);
        Assert.Equal(2024, d.Year);
        Assert.Equal(45350, FglDate.ToDayNumber(d));    // as the C reports it
    }

    [Theory]
    [InlineData("MDY4/", "02/29/2024")]
    [InlineData("DMY4/", "29/02/2024")]
    [InlineData("YMD4-", "2024-02-29")]
    [InlineData("MDY2/", "02/29/24")]
    public void Date_formatting_follows_DBDATE(string dbdate, string expected) =>
        Assert.Equal(expected, Fgl.FormatDate(new DateOnly(2024, 2, 29), dbdate));

    [Fact]
    public void Upshift_and_downshift_handle_accented_letters()
    {
        Assert.Equal("ÉÉÉ", Fgl.Upshift("ééé"));
        Assert.Equal("ééé", Fgl.Downshift("ÉÉÉ"));
    }
}

/// <summary>
/// Fgl.Pad and Fgl.CompareString exist for generated code: a 4GL CHAR is fixed
/// width but maps to a C# string, which has no width, so the generator wraps
/// every CHAR assignment in Pad with the declared width.
/// </summary>
public class GeneratedCodeHelperTests
{
    [Theory]
    [InlineData("hello", 10, "hello     ")]
    [InlineData("hello", 5, "hello")]
    [InlineData("toolongvalue", 6, "toolon")]
    [InlineData("", 3, "   ")]
    public void Pad_fills_or_truncates_to_the_declared_width(
        string value, int width, string expected) =>
        Assert.Equal(expected, Fgl.Pad(value, width));

    [Fact]
    public void Pad_leaves_null_as_null_rather_than_blanks()
    {
        // 4GL distinguishes a NULL CHAR from one full of spaces.
        Assert.Null(Fgl.Pad(null, 10));
    }

    [Fact]
    public void Pad_never_cuts_a_character_in_half()
    {
        Assert.Equal("éé", Fgl.Pad("ééé", 2));
        Assert.Equal(2, Utf8.Chars(Fgl.Pad("ééé", 2)!));
    }

    [Theory]
    [InlineData("abc", "abc", "=", 1)]
    [InlineData("abc   ", "abc", "=", 1)]      // trailing blanks not significant
    [InlineData("abc", "abd", "=", 0)]
    [InlineData("abc", "abd", "<", 1)]
    [InlineData("abd", "abc", ">", 1)]
    [InlineData("abc", "abc", "<=", 1)]
    [InlineData("abc", "abd", "!=", 1)]
    public void CompareString_ignores_trailing_blanks(
        string a, string b, string op, int expected) =>
        Assert.Equal(expected, Fgl.CompareString(a, b, op));

    [Fact]
    public void A_comparison_involving_null_is_false_even_against_null()
    {
        Assert.Equal(0, Fgl.CompareString(null, "abc", "="));
        Assert.Equal(0, Fgl.CompareString("abc", null, "="));
        Assert.Equal(0, Fgl.CompareString(null, null, "="));   // not 1
        Assert.Equal(0, Fgl.CompareString(null, null, "!="));  // nor this
    }

    [Fact]
    public void An_unknown_operator_is_rejected_rather_than_guessed_at()
    {
        Assert.Throws<ArgumentException>(() => Fgl.CompareString("a", "b", "~"));
    }
}
