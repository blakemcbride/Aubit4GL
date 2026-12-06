namespace Aubit4GL;

/// <summary>
/// The string builtins the generator emits unqualified.
///
/// 4GL substrings are 1-based and inclusive at both ends - <c>s[1,3]</c> is the
/// first three characters - and every one of these propagates NULL rather than
/// throwing, because a 4GL program tests its variables afterwards instead of
/// catching anything.
/// </summary>
public static partial class Fgl
{
    /// <summary>
    /// 4GL <c>s[from,to]</c> - reads a substring, 1-based and inclusive.
    ///
    /// A range that runs off the end of the string is not an error: 4GL returns
    /// what there is, and NULL when the start is past the end entirely.
    /// </summary>
    public static string? GetSubstring(object? value, int? from, int? to)
    {
        string? s = Fgl.AsString(value);
        if (s is null || from is null || to is null) return null;

        int start = from.Value - 1;          // 1-based on the way in
        if (start < 0) start = 0;
        if (start >= s.Length) return null;

        int end = to.Value - 1;              // inclusive on the way out
        if (end >= s.Length) end = s.Length - 1;
        if (end < start) return null;

        return s.Substring(start, end - start + 1);
    }

    /// <summary>
    /// 4GL <c>LET s[from,to] = value</c> - writes into a substring and returns
    /// the whole string back.
    ///
    /// The target is padded with blanks when the write starts beyond its
    /// current end, and the replacement is itself padded or truncated to the
    /// width of the range, so the string's length never changes.
    /// </summary>
    public static string? WriteSubstring(object? target, int? from, int? to, object? value)
    {
        string? s = Fgl.AsString(target);
        string? v = Fgl.AsString(value);
        if (from is null || to is null) return s;

        int start = from.Value - 1;
        int end = to.Value - 1;
        if (start < 0 || end < start) return s;

        s ??= string.Empty;
        v ??= string.Empty;

        int width = end - start + 1;
        // Pad the replacement to the width of the range - a shorter value is
        // blank-filled, a longer one is cut. The range's size is what governs.
        string fill = v.Length >= width ? v[..width] : v.PadRight(width);

        // And pad the target if the range starts past its end.
        if (s.Length < start) s = s.PadRight(start);

        string head = s[..Math.Min(start, s.Length)];
        string tail = s.Length > end + 1 ? s[(end + 1)..] : string.Empty;
        return head + fill + tail;
    }

    /// <summary>
    /// Trims trailing blanks.
    ///
    /// This is what the generator emits where 4GL needs a CHAR compared or
    /// concatenated without its padding. Leading blanks are significant in 4GL
    /// and are kept.
    /// </summary>
    public static string? SwitchTrim(object? value)
    {
        string? s = Fgl.AsString(value);
        return s?.TrimEnd();
    }
}
