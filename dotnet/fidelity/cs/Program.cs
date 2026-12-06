using Aubit4GL;

// The .NET side of the fidelity probe. Hand-written for now; once the
// generator is retargeted this file becomes generated output from fid.4gl
// and the diff then tests the generator as well as the runtime.

static void Emit(string key, object? value) =>
    Console.WriteLine($"{key}|{value}");

Emit("round.2.5", FglNumber.Scale(2.5m, 0));
Emit("round.3.5", FglNumber.Scale(3.5m, 0));
Emit("round.-2.5", FglNumber.Scale(-2.5m, 0));
Emit("round.1.005", FglNumber.Scale(1.005m, 2));
Emit("round.1.0149", FglNumber.Scale(1.0149m, 2));

Emit("date.diff", FglDate.Subtract(new DateOnly(2026, 2, 1), new DateOnly(2026, 1, 1)));
Emit("date.epoch", FglDate.FromDayNumber(1).ToString("MM/dd/yyyy"));

Emit("interval.neg", FglInterval.DayToSecond(-(TimeSpan.FromDays(1)
        + TimeSpan.FromHours(2) + TimeSpan.FromMinutes(35) + TimeSpan.FromSeconds(3))));
Emit("interval.pos", FglInterval.DayToSecond(TimeSpan.FromDays(1)
        + TimeSpan.FromHours(2) + TimeSpan.FromMinutes(35) + TimeSpan.FromSeconds(3)));
Emit("interval.ym", FglInterval.Months(27));
Emit("interval.ym.neg", FglInterval.Months(-27));

var c = FglChar.Char(10).Assign("abc");
Emit("char.length", c.Length);

// builtin functions
Emit("fn.length", Fgl.Length("Hello World"));
Emit("fn.length.blanks", Fgl.Length("   "));
Emit("fn.clipped", Fgl.Clipped("Hello World   "));
Emit("fn.upshift", Fgl.Upshift("Hello World"));
Emit("fn.downshift", Fgl.Downshift("Hello World"));
Emit("fn.ord", Fgl.Ord("A"));
Emit("fn.substr.1_5", Fgl.Substring("Hello World", 1, 5));
Emit("fn.substr.7_11", Fgl.Substring("Hello World", 7, 11));
var leap = Fgl.Mdy(2, 29, 2024);
Emit("fn.date.leap", Fgl.FormatDate(leap));
Emit("fn.day", Fgl.Day(leap));
Emit("fn.month", Fgl.Month(leap));
Emit("fn.year", Fgl.Year(leap));
Emit("fn.weekday", Fgl.Weekday(leap));
Emit("fn.daynumber", FglDate.ToDayNumber(leap));
Emit("char.blankcmp", c == FglChar.Char(3).Assign("abc") ? "yes" : "no");
