using System.Text;

namespace Aubit4GL;

/// <summary>
/// 4GL LOAD and UNLOAD - the delimited-file transfer statements.
///
/// The file format is Informix's: one line per row, fields separated by the
/// delimiter and a trailing delimiter before the newline, so "a|b|" is a row of
/// two fields. A NULL is written as nothing at all, which is why an empty field
/// reads back as NULL rather than as an empty string. A delimiter, newline or
/// backslash inside a value is escaped with a backslash, and reading reverses
/// that - without it a value containing the delimiter would silently split into
/// two fields on the way back in.
/// </summary>
public sealed partial class ASql
{
    private const string DefaultDelimiter = "|";

    private static string DelimiterOf(object? delimiter)
    {
        string d = Fgl.AsString(delimiter) ?? string.Empty;
        return d.Length == 0 ? DefaultDelimiter : d[..1];
    }

    /// <summary>
    /// 4GL UNLOAD TO file - runs the statement and writes its rows.
    /// </summary>
    public void Unload(string statement, ASqlBinding? binding, object? path,
                       object? delimiter = null)
    {
        string file = Fgl.AsString(path)?.TrimEnd() ?? string.Empty;
        string d = DelimiterOf(delimiter);
        long rows = 0;

        try
        {
            using var writer = new StreamWriter(file, false);
            ASqlCursor cursor = binding is null
                ? BuildCursor(ASqlCursorType.Cursor, statement)
                : BuildCursor(ASqlCursorType.Cursor, statement, binding);
            using (cursor)
            {
                cursor.Open();
                var sb = new StringBuilder();
                while (cursor.Fetch() is { } row)
                {
                    sb.Clear();
                    for (int i = 0; i < row.Count; i++)
                    {
                        // Every field is followed by the delimiter, including
                        // the last - that trailing one is part of the format.
                        sb.Append(Escape(Fgl.AsString(row.Row.GetRaw(i)), d)).Append(d);
                    }
                    writer.WriteLine(sb.ToString());
                    rows++;
                }
            }
            _status.Success(rows);
        }
        catch (Exception e)
        {
            throw new ASqlException(-1, $"UNLOAD TO {file} failed: {e.Message}");
        }
    }

    /// <summary>
    /// 4GL LOAD FROM file INSERT INTO table - reads the file and inserts it.
    ///
    /// The column list may be empty, in which case the row's fields are taken
    /// to be every column of the table in order, as 4GL does.
    /// </summary>
    public void Load(object? path, object? delimiter, string table, params string[] columns)
    {
        string file = Fgl.AsString(path)?.TrimEnd() ?? string.Empty;
        string d = DelimiterOf(delimiter);
        int ncols = columns.Length;

        try
        {
            foreach (string[] fields in ReadRows(file, d))
            {
                int n = ncols > 0 ? ncols : fields.Length;
                string cols = ncols > 0 ? $" ({string.Join(",", columns)})" : string.Empty;
                string marks = string.Join(",", Enumerable.Repeat("?", n));
                var binding = new ASqlBinding();
                for (int i = 0; i < n; i++)
                    binding.Append(i < fields.Length ? fields[i] : null);
                ASqlExecute($"INSERT INTO {table}{cols} VALUES ({marks})", binding);
            }
        }
        catch (ASqlException) { throw; }
        catch (Exception e)
        {
            throw new ASqlException(-1, $"LOAD FROM {file} failed: {e.Message}");
        }
    }

    /// <summary>4GL LOAD FROM file, where the INSERT is given as a statement.</summary>
    public void LoadStatement(object? path, object? delimiter, string statement)
    {
        string file = Fgl.AsString(path)?.TrimEnd() ?? string.Empty;
        string d = DelimiterOf(delimiter);
        try
        {
            foreach (string[] fields in ReadRows(file, d))
            {
                var binding = new ASqlBinding();
                foreach (string? f in fields) binding.Append(f);
                ASqlExecute(statement, binding);
            }
        }
        catch (ASqlException) { throw; }
        catch (Exception e)
        {
            throw new ASqlException(-1, $"LOAD FROM {file} failed: {e.Message}");
        }
    }

    /// <summary>Splits one file into rows of unescaped fields.</summary>
    private static IEnumerable<string[]> ReadRows(string file, string d)
    {
        foreach (string line in File.ReadLines(file))
        {
            if (line.Length == 0) continue;
            yield return SplitRow(line, d[0]);
        }
    }

    /// <summary>
    /// Splits a line on the delimiter, honouring backslash escapes and dropping
    /// the trailing empty field the format's final delimiter produces.
    /// </summary>
    private static string[] SplitRow(string line, char d)
    {
        var fields = new List<string>();
        var sb = new StringBuilder();
        for (int i = 0; i < line.Length; i++)
        {
            char c = line[i];
            if (c == '\\' && i + 1 < line.Length)
            {
                char next = line[++i];
                sb.Append(next switch { 'n' => '\n', 't' => '\t', _ => next });
            }
            else if (c == d)
            {
                fields.Add(sb.ToString());
                sb.Clear();
            }
            else sb.Append(c);
        }
        // A line ends with the delimiter, so the last split leaves an empty
        // remainder; anything else means the final field had no delimiter.
        if (sb.Length > 0) fields.Add(sb.ToString());
        return fields.ToArray();
    }

    /// <summary>Escapes the delimiter, backslash and newlines within a value.</summary>
    private static string Escape(string? value, string d)
    {
        if (value is null) return string.Empty;      // NULL writes as nothing
        var sb = new StringBuilder(value.Length);
        foreach (char c in value)
        {
            if (c == '\\' || c == d[0]) sb.Append('\\').Append(c);
            else if (c == '\n') sb.Append("\\n");
            else sb.Append(c);
        }
        return sb.ToString();
    }
}
