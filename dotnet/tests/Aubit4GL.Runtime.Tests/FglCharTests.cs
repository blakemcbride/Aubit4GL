using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// These pin the three CHAR rules. They are written against 4GL behaviour,
/// not against the implementation, so they stay valid if the implementation
/// is rewritten.
/// </summary>
public class FglCharTests
{
    [Fact]
    public void Assign_pads_to_the_declared_width()
    {
        var c = FglChar.Char(10).Assign("abc");
        Assert.Equal("abc       ", c.Value);
        Assert.Equal(10, c.Value!.Length);
    }

    [Fact]
    public void Assign_truncates_what_does_not_fit()
    {
        var c = FglChar.Char(3).Assign("abcdef");
        Assert.Equal("abc", c.Value);
    }

    [Fact]
    public void Null_is_not_the_same_as_blanks()
    {
        var declared = FglChar.Char(5);
        var blanks = FglChar.Char(5).Assign("");
        Assert.True(declared.IsNull);
        Assert.False(blanks.IsNull);
        Assert.Equal("     ", blanks.Value);
        Assert.NotEqual(declared.Value, blanks.Value);
    }

    [Fact]
    public void Comparison_ignores_trailing_blanks_across_widths()
    {
        var wide = FglChar.Char(20).Assign("Ludwig");
        var narrow = FglChar.Char(8).Assign("Ludwig");
        Assert.True(wide == narrow);
        Assert.Equal(0, wide.CompareTo(narrow));
    }

    [Fact]
    public void Comparison_still_respects_leading_and_interior_blanks()
    {
        Assert.False(FglChar.Char(10).Assign(" ab") == FglChar.Char(10).Assign("ab"));
        Assert.False(FglChar.Char(10).Assign("a b") == FglChar.Char(10).Assign("ab"));
    }

    [Fact]
    public void Assigning_to_an_undeclared_value_fails_loudly()
    {
        // default(FglChar) has no width; silently discarding data here is the
        // bug this guard exists to prevent.
        var ex = Assert.Throws<InvalidOperationException>(() => default(FglChar).Assign("data"));
        Assert.Contains("must be initialised", ex.Message);
    }

    // -- multi-byte. CHAR and NCHAR are the same type: both count characters.

    [Fact]
    public void Char_capacity_counts_characters_not_bytes()
    {
        // "ééé" is 3 characters and 6 bytes. A character-counted CHAR(3)
        // holds all three. The C runtime counts bytes here and keeps only
        // "é" plus a stray C3 - half a character, and invalid UTF-8.
        var c = FglChar.Char(3).Assign("ééé");
        Assert.Equal("ééé", c.Value);
        Assert.Equal(3, Utf8.Chars(c.Value!));
        Assert.Equal(6, Utf8.Bytes(c.Value!));   // the byte count is incidental
    }

    [Fact]
    public void Char_and_NChar_are_the_same_type()
    {
        Assert.Equal(FglChar.Char(5).Assign("ééé"), FglChar.NChar(5).Assign("ééé"));
        Assert.Equal(FglChar.Char(5).Assign("ééé").Value, FglChar.NChar(5).Assign("ééé").Value);
    }

    [Fact]
    public void Padding_is_counted_in_characters()
    {
        var c = FglChar.Char(5).Assign("éé");
        Assert.Equal("éé   ", c.Value);          // 2 characters + 3 blanks
        Assert.Equal(5, Utf8.Chars(c.Value!));
    }

    [Fact]
    public void Truncation_never_leaves_a_partial_character()
    {
        var c = FglChar.Char(2).Assign("ééé");
        Assert.Equal("éé", c.Value);
        // The real guarantee: whatever comes out is always valid UTF-8 that
        // round-trips through an encode/decode unchanged.
        var bytes = System.Text.Encoding.UTF8.GetBytes(c.Value!);
        Assert.Equal(c.Value, System.Text.Encoding.UTF8.GetString(bytes));
    }

    [Fact]
    public void Truncation_never_splits_a_surrogate_pair()
    {
        var c = FglChar.NChar(1).Assign("😀😀");   // one char, two UTF-16 units
        Assert.Equal("😀", c.Value);
        Assert.Equal(1, Utf8.Chars(c.Value!));
    }

    [Fact]
    public void Length_reports_characters_and_ignores_trailing_blanks()
    {
        var c = FglChar.Char(10).Assign("ééé");
        Assert.Equal(3, c.Length);        // LENGTH(): characters, blanks excluded
        Assert.Equal(10, Utf8.Chars(c.Value!));   // the field is 10 characters wide
        Assert.Equal(13, c.ByteLength);   // and 13 bytes: 3 x 2 for the accents + 7 blanks
    }
}

public class Utf8Tests
{
    [Theory]
    [InlineData("abc", 3, 3, 3)]
    [InlineData("éé", 4, 2, 2)]        // 2 bytes each, 1 column each
    [InlineData("日本", 6, 2, 4)]       // 3 bytes each, 2 columns each
    public void Bytes_chars_and_columns_are_three_different_quantities(
        string s, int bytes, int chars, int columns)
    {
        Assert.Equal(bytes, Utf8.Bytes(s));
        Assert.Equal(chars, Utf8.Chars(s));
        Assert.Equal(columns, Utf8.Columns(s));
    }

    [Fact]
    public void Combining_marks_occupy_no_column()
    {
        // "e" + combining acute: two characters, three bytes, one column.
        const string s = "é";
        Assert.Equal(2, Utf8.Chars(s));
        Assert.Equal(3, Utf8.Bytes(s));
        Assert.Equal(1, Utf8.Columns(s));
    }
}
