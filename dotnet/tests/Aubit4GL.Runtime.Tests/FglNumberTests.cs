using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

public class FglNumberTests
{
    [Theory]
    [InlineData(2.5, 0, 3)]        // .NET's default would give 2 here
    [InlineData(3.5, 0, 4)]        // ...and 4 here, so the bug hides on even values
    [InlineData(-2.5, 0, -3)]
    [InlineData(1.005, 2, 1.01)]
    [InlineData(1.0149, 2, 1.01)]
    public void Rounding_is_half_away_from_zero_not_bankers(double v, int scale, double expected)
    {
        Assert.Equal((decimal)expected, FglNumber.Scale((decimal)v, scale));
    }

    [Fact]
    public void Bankers_rounding_would_have_given_a_different_answer()
    {
        // Guards the choice itself: if someone "simplifies" Scale to Math.Round
        // with default options, this is the test that catches it.
        Assert.Equal(2m, Math.Round(2.5m));                  // .NET default
        Assert.Equal(3m, FglNumber.Scale(2.5m, 0));          // 4GL
    }

    [Fact]
    public void Decimal_is_exact_where_double_is_not()
    {
        decimal sum = 0m;
        for (int i = 0; i < 10; i++) sum += 0.1m;
        Assert.Equal(1.0m, sum);

        double dsum = 0d;
        for (int i = 0; i < 10; i++) dsum += 0.1d;
        Assert.NotEqual(1.0d, dsum);   // why MONEY must never be a double
    }

    [Fact]
    public void Values_too_wide_for_the_declared_precision_are_rejected()
    {
        Assert.Equal(99.99m, FglNumber.Scale(99.99m, 4, 2));
        Assert.Throws<FglOverflowException>(() => FglNumber.Scale(100.00m, 4, 2));
    }

    [Theory]
    [InlineData("$.", "$", "", '.')]
    [InlineData("DM,", "DM", "", ',')]
    [InlineData(",DM", "", "DM", ',')]
    [InlineData("£.", "£", "", '.')]
    [InlineData("", "$", "", '.')]        // unset falls back to the Informix default
    public void DBMONEY_splits_into_front_separator_and_back(
        string dbmoney, string front, string back, char sep)
    {
        var f = FglMoneyFormat.Parse(dbmoney);
        Assert.Equal(front, f.Front);
        Assert.Equal(back, f.Back);
        Assert.Equal(sep, f.DecimalSeparator);
    }
}

public class FglTemporalTests
{
    [Fact]
    public void Informix_day_one_is_the_first_of_January_1900()
    {
        Assert.Equal(1, FglDate.ToDayNumber(new DateOnly(1900, 1, 1)));
        Assert.Equal(new DateOnly(1900, 1, 1), FglDate.FromDayNumber(1));
    }

    [Fact]
    public void Date_minus_date_is_a_count_of_days()
    {
        Assert.Equal(31, FglDate.Subtract(new DateOnly(2026, 2, 1), new DateOnly(2026, 1, 1)));
        Assert.Equal(-31, FglDate.Subtract(new DateOnly(2026, 1, 1), new DateOnly(2026, 2, 1)));
    }

    [Fact]
    public void A_qualifier_keeps_only_the_fields_it_covers()
    {
        var full = new DateTime(2026, 9, 1, 14, 35, 27, 500);

        Assert.Equal("2026-09-01 14:35:27",
            new FglDateTime(full, FglTimeUnit.Year, FglTimeUnit.Second).ToString());
        Assert.Equal("14:35",
            new FglDateTime(full, FglTimeUnit.Hour, FglTimeUnit.Minute).ToString());
        Assert.Equal("2026-09",
            new FglDateTime(full, FglTimeUnit.Year, FglTimeUnit.Month).ToString());
    }

    [Fact]
    public void Fractional_seconds_keep_the_requested_number_of_digits()
    {
        var v = new DateTime(2026, 9, 1, 14, 35, 27).AddTicks(5_000_000);   // .5s
        Assert.Equal("2026-09-01 14:35:27.500",
            new FglDateTime(v, FglTimeUnit.Year, FglTimeUnit.Fraction3).ToString());
    }

    [Fact]
    public void An_inverted_qualifier_is_rejected()
    {
        Assert.Throws<ArgumentException>(() =>
            new FglDateTime(DateTime.Now, FglTimeUnit.Second, FglTimeUnit.Year));
    }

    // -- the regression that produced "-1 -02:-35:-3" in the C runtime (r13035)

    [Fact]
    public void A_negative_interval_signs_the_whole_value_not_each_field()
    {
        var iv = FglInterval.DayToSecond(-(TimeSpan.FromDays(1)
                    + TimeSpan.FromHours(2) + TimeSpan.FromMinutes(35) + TimeSpan.FromSeconds(3)));
        Assert.Equal("-1 02:35:03", iv.ToString());
        Assert.DoesNotContain("-0", iv.ToString());
    }

    [Fact]
    public void Positive_and_negative_intervals_differ_only_by_the_sign()
    {
        var span = TimeSpan.FromDays(1) + TimeSpan.FromHours(2);
        Assert.Equal("1 02:00:00", FglInterval.DayToSecond(span).ToString());
        Assert.Equal("-1 02:00:00", FglInterval.DayToSecond(-span).ToString());
    }

    [Fact]
    public void Year_month_and_day_time_intervals_cannot_be_mixed()
    {
        // INTERVAL MONTH TO DAY is meaningless: a month has no fixed day count.
        var ex = Assert.Throws<ArgumentException>(() =>
            new FglInterval(0, FglTimeUnit.Month, FglTimeUnit.Day));
        Assert.Contains("does not allow", ex.Message);
    }

    [Fact]
    public void Year_to_month_intervals_render_as_years_and_months()
    {
        Assert.Equal("2-03", FglInterval.Months(27).ToString());
        Assert.Equal("-2-03", FglInterval.Months(-27).ToString());
    }
}
