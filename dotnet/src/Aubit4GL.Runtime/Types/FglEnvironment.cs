using System.Diagnostics;

namespace Aubit4GL;

/// <summary>
/// The environment, process and file builtins.
///
/// These are the ones a 4GL program uses to reach outside itself: the
/// environment, the command line, another program, a file. They report failure
/// through a return value rather than an exception, because that is what the
/// calling 4GL expects to test.
///
/// They are static, and generated code names them Fgl.X. Putting them on the
/// module base class instead would mean a 4GL program could not have a
/// function called - say - Current or ExecuteCmd without hiding one.
/// </summary>
public static partial class Fgl
{
    private static readonly Dictionary<int, FileStream> OpenFiles = new();
    private static int _nextFileHandle = 1;

    /// <summary>4GL FGL_GETENV - reads an environment variable.</summary>
    public static string fgl_getenv(object? name) =>
        Environment.GetEnvironmentVariable(Fgl.AsString(name)?.TrimEnd() ?? string.Empty)
        ?? string.Empty;

    /// <summary>4GL NUM_ARGS - how many command-line arguments the program got.</summary>
    public static int num_args() => Math.Max(0, Environment.GetCommandLineArgs().Length - 1);

    /// <summary>
    /// 4GL ARG_VAL(n) - one command-line argument, counting from 1.
    ///
    /// ARG_VAL(0) is the program name, matching 4GL, and an index past the end
    /// gives an empty string rather than throwing.
    /// </summary>
    public static string arg_val(int? n)
    {
        string[] argv = Environment.GetCommandLineArgs();
        int i = n ?? 0;
        return i >= 0 && i < argv.Length ? argv[i] : string.Empty;
    }

    /// <summary>
    /// 4GL RUN - runs a command and waits for it.
    ///
    /// Returns the exit status, which is what a 4GL program tests. The command
    /// goes through the shell because 4GL RUN strings routinely contain pipes
    /// and redirection.
    /// </summary>
    public static int ExecuteCmd(object? command)
    {
        string cmd = Fgl.AsString(command)?.TrimEnd() ?? string.Empty;
        if (cmd.Length == 0) return 0;

        try
        {
            using var p = Process.Start(new ProcessStartInfo
            {
                FileName = "/bin/sh",
                ArgumentList = { "-c", cmd },
                UseShellExecute = false,
            });
            if (p is null) return -1;
            p.WaitForExit();
            return p.ExitCode;
        }
        catch (Exception)
        {
            // A command that cannot be started is a failure the program tests
            // for, not something to unwind the stack over.
            return -1;
        }
    }

    /// <summary>Whether a file exists.</summary>
    public static int f_exists(object? path) =>
        File.Exists(Fgl.AsString(path)?.TrimEnd() ?? string.Empty) ? 1 : 0;

    /// <summary>Deletes a file, reporting success rather than throwing.</summary>
    public static int f_remove(object? path)
    {
        try
        {
            File.Delete(Fgl.AsString(path)?.TrimEnd() ?? string.Empty);
            return 0;
        }
        catch (Exception) { return -1; }
    }

    /// <summary>
    /// Opens a file, yielding a handle and a status.
    ///
    /// Two results, because the C entry point this replaces returns two: the
    /// handle the 4GL holds on to, and a status it tests. The handle is an int
    /// and the stream itself stays here; on failure the handle is -1 and the
    /// status non-zero, rather than an exception the 4GL would not catch.
    /// </summary>
    public static void f_open(object? path, object? mode, out int? handle, out int? status)
    {
        string p = Fgl.AsString(path)?.TrimEnd() ?? string.Empty;
        string m = (Fgl.AsString(mode)?.TrimEnd() ?? "r").ToLowerInvariant();
        try
        {
            FileStream fs = m switch
            {
                "w" or "write" => File.Create(p),
                "a" or "append" => new FileStream(p, FileMode.Append, FileAccess.Write),
                _ => File.OpenRead(p),
            };
            handle = _nextFileHandle++;
            OpenFiles[handle.Value] = fs;
            status = 0;
        }
        catch (Exception)
        {
            handle = -1;
            status = -1;
        }
    }

    /// <summary>Closes a handle returned by <see cref="f_open"/>.</summary>
    public static int f_close(int? handle)
    {
        if (handle is null || !OpenFiles.TryGetValue(handle.Value, out FileStream? fs)) return -1;
        fs.Dispose();
        OpenFiles.Remove(handle.Value);
        return 0;
    }

    /// <summary>
    /// 4GL CREATE TEMP-style unique file name.
    ///
    /// Returns a name in the temp directory that does not yet exist. The file
    /// is not created - the caller opens it.
    /// </summary>
    public static string bmktemp(object? prefix)
    {
        string p = Fgl.AsString(prefix)?.TrimEnd() ?? "a4gl";
        return Path.Combine(Path.GetTempPath(), $"{p}{Environment.ProcessId}_{_nextFileHandle++}");
    }

    /// <summary>
    /// Writes one line to a handle opened by <see cref="f_open"/>.
    ///
    /// Returns a status rather than throwing, matching the C entry point it
    /// replaces and what the calling 4GL tests. The newline is added here: the
    /// 4GL passes the line without one.
    /// </summary>
    public static int writeln(int? handle, object? line)
    {
        if (handle is null || !OpenFiles.TryGetValue(handle.Value, out FileStream? fs)) return -1;
        try
        {
            byte[] b = System.Text.Encoding.UTF8.GetBytes((Fgl.AsString(line) ?? string.Empty) + "\n");
            fs.Write(b, 0, b.Length);
            fs.Flush();
            return 0;
        }
        catch (Exception) { return -1; }
    }

    /// <summary>
    /// Reads one line from a handle opened by <see cref="f_open"/>.
    ///
    /// Two results again: the line, and a status that is non-zero at end of
    /// file - which is how the calling 4GL discovers it has run out of input,
    /// since an empty line and no line are otherwise indistinguishable.
    /// </summary>
    public static void readln(int? handle, out string? line, out int? status)
    {
        line = string.Empty;
        status = -1;
        if (handle is null || !OpenFiles.TryGetValue(handle.Value, out FileStream? fs)) return;

        // Read a byte at a time: the handle is shared with whatever else holds
        // it, so a buffering reader would swallow input the caller still owns.
        var sb = new System.Text.StringBuilder();
        int c, n = 0;
        while ((c = fs.ReadByte()) >= 0)
        {
            n++;
            if (c == '\n') break;
            if (c != '\r') sb.Append((char) c);
        }
        if (n == 0) return;          // nothing read at all: end of file
        line = sb.ToString();
        status = 0;
    }

}
