namespace Aubit4GL;

/// <summary>
/// Process identity builtins - who the program is running as, and its pid.
///
/// These are the ones a 4GL program uses to ask about itself. They report
/// failure through a return value rather than an exception, because that is
/// what the calling 4GL expects to test.
/// </summary>
public static partial class Fgl
{
    /// <summary>The user the process is running as.</summary>
    public static string getuser() =>
        Environment.GetEnvironmentVariable("USER")
        ?? Environment.GetEnvironmentVariable("LOGNAME")
        ?? Environment.UserName;

    /// <summary>This process's id.</summary>
    public static int get_pid() => Environment.ProcessId;

    /// <summary>Reads an environment variable - the other spelling of FGL_GETENV.</summary>
    public static string get_envvar(object? name) => fgl_getenv(name);

    // -- The client/server call layer.
    //
    // Still unimplemented: it is the client half of a socket protocol whose
    // server side lives outside this tree, so it cannot be written blind. What
    // has changed is the shape - these signatures come from the prototypes
    // extracted from the C sources that define them, rather than the
    // params object?[] guesses that used to stand here. That matters even for
    // a stub: the generator emits "out" arguments for the values a function
    // returns, and a params array cannot take one.
    //
    // They throw rather than return a plausible value, because a silent no-op
    // here produces a program that appears to run and quietly never talks to
    // its server.

    private static Exception NoServerLayer(string what) =>
        new NotSupportedException(
            $"{what}: the 4GL client/server call layer is not implemented in this runtime. " +
            "It is the client half of a socket protocol whose server side lives outside " +
            "this tree, so it cannot be written blind. Implement it against that protocol " +
            "before running a program that uses it.");

    /// <summary>Not implemented - see the note above.</summary>
    public static void create_named_socket(object? name, int? port,
                                           out int? status, out int? socket) =>
        throw NoServerLayer(nameof(create_named_socket));

    /// <summary>Not implemented - see the note above.</summary>
    public static int? connect_to_server(int? socket, object? host) =>
        throw NoServerLayer(nameof(connect_to_server));

    /// <summary>Not implemented - see the note above.</summary>
    public static void setup_server_call(object? a, object? b) =>
        throw NoServerLayer(nameof(setup_server_call));

    /// <summary>Not implemented - see the note above.</summary>
    public static void init_server_call() =>
        throw NoServerLayer(nameof(init_server_call));

    /// <summary>Not implemented - see the note above.</summary>
    public static void push_server_call_arg(object? value) =>
        throw NoServerLayer(nameof(push_server_call_arg));

    /// <summary>Not implemented - see the note above.</summary>
    public static int? send_server_call_args(int? socket) =>
        throw NoServerLayer(nameof(send_server_call_args));

    /// <summary>Not implemented - see the note above.</summary>
    public static int? wait_for_results(int? socket) =>
        throw NoServerLayer(nameof(wait_for_results));

    /// <summary>Not implemented - see the note above.</summary>
    public static int? num_server_results() =>
        throw NoServerLayer(nameof(num_server_results));

    /// <summary>Not implemented - see the note above.</summary>
    public static string? pop_server_result() =>
        throw NoServerLayer(nameof(pop_server_result));

    /// <summary>Not implemented - see the note above.</summary>
    public static void tidy_socket(int? socket) =>
        throw NoServerLayer(nameof(tidy_socket));

    /// <summary>Not implemented - see the note above.</summary>
    public static void set_fgl_start_parms(object? a, int? b) =>
        throw NoServerLayer(nameof(set_fgl_start_parms));

    /// <summary>Not implemented - a terminal background-key hook.</summary>
    public static int? bgkeyaccept() => throw NoServerLayer(nameof(bgkeyaccept));

    /// <summary>Not implemented - a terminal background-key hook.</summary>
    public static int? bgkeynext() => throw NoServerLayer(nameof(bgkeynext));
}
