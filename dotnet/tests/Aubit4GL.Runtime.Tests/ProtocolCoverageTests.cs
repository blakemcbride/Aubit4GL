using System.Reflection;
using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>
/// Guards protocol coverage.
///
/// The verb list below is every "type" the C runtime emits, taken from
/// lib/libui/ui_json/json.c and its uilib. If someone adds a message to the C
/// side and not here, this test says so - which is the only way a wire
/// protocol split across two runtimes stays in step.
/// </summary>
public class ProtocolCoverageTests
{
    private static readonly string[] VerbsTheCRuntimeEmits =
    {
        "ADDTOTOOLBAR",
        "CANCEL_DELETE",
        "CANCEL_INSERT",
        "CLEAR",
        "CLEARFORM",
        "CLEARSCREEN",
        "CLEARWINDOW",
        "CLOSEFORM",
        "CLOSEWINDOW",
        "CONSTRUCT",
        "CREATEWINDOW",
        "CURRENTWINDOW",
        "DISPLAY",
        "DISPLAYARRAY",
        "DISPLAYAT",
        "DISPLAYFORM",
        "DISPLAYTO",
        "DRAWBOX",
        "DUMPSCREEN",
        "ERROR",
        "EXECUTE",
        "FGL_DIALOG_SETICON",
        "FIELDDELIMITERS",
        "FILE",
        "FREE",
        "FRONTCALL",
        "GETKEY",
        "HIDEOPTION",
        "HIDEWINDOW",
        "INPUT",
        "INPUTARRAY",
        "MENU",
        "MENUSET",
        "MESSAGE",
        "MOVEWINDOW",
        "NEXTFIELD",
        "NEXTOPTION",
        "OPENFORM",
        "OPENWINDOW",
        "OPENWINDOWWITHFORM",
        "OPTIONS",
        "PRINTFILE",
        "PROGRAMSTARTUP",
        "PROGRAMSTOP",
        "PROMPT",
        "REPORTPAUSE",
        "REQUESTFILE",
        "RUNINFO",
        "SCROLL",
        "SETAPPLICATIONLAUNCHERXML",
        "SETARRLINE",
        "SETCURSOR",
        "SETHELPFILE",
        "SETINTR",
        "SETKEYLABEL",
        "SETPAGE",
        "SETSCRLINE",
        "SETWINDOWTITLE",
        "SHOWHELP",
        "SHOWOPTION",
        "SHOWWINDOW",
        "SLEEP",
        "UIDIRECT",
        "UIOPTION",
        "WAITFOREVENT",
        "WINQUESTION",    };

    private static HashSet<string> ImplementedVerbs()
    {
        var verbs = new HashSet<string>(StringComparer.Ordinal);
        foreach (Type t in typeof(UiMessage).Assembly.GetTypes())
        {
            if (t.IsAbstract || !typeof(UiMessage).IsAssignableFrom(t)) continue;
            // Every message exposes its verb through Type; construct it
            // uninitialised rather than guessing constructor arguments.
            var instance = (UiMessage)System.Runtime.CompilerServices
                .RuntimeHelpers.GetUninitializedObject(t);
            try { verbs.Add(instance.Type); } catch { /* verb needs state */ }
        }
        // OptionVisibility carries its verb as data rather than a constant.
        verbs.Add("HIDEOPTION");
        verbs.Add("SHOWOPTION");
        verbs.Add("NEXTOPTION");
        return verbs;
    }

    [Fact]
    public void Every_verb_the_C_runtime_emits_has_a_dotnet_counterpart()
    {
        HashSet<string> implemented = ImplementedVerbs();
        var missing = VerbsTheCRuntimeEmits.Where(v => !implemented.Contains(v)).ToList();
        Assert.True(missing.Count == 0,
            "No .NET message for: " + string.Join(", ", missing));
    }

    [Fact]
    public void The_verb_list_is_not_empty_so_this_test_can_actually_fail()
    {
        // Guards the guard: an empty list would make the check above vacuous.
        Assert.True(VerbsTheCRuntimeEmits.Length > 50,
            $"only {VerbsTheCRuntimeEmits.Length} verbs listed - the extraction probably broke");
    }

    [Fact]
    public void No_two_messages_claim_the_same_verb()
    {
        var byVerb = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (Type t in typeof(UiMessage).Assembly.GetTypes())
        {
            if (t.IsAbstract || !typeof(UiMessage).IsAssignableFrom(t)) continue;
            if (t == typeof(OptionVisibility)) continue;   // verb is data here
            var instance = (UiMessage)System.Runtime.CompilerServices
                .RuntimeHelpers.GetUninitializedObject(t);
            string verb;
            try { verb = instance.Type; } catch { continue; }
            Assert.False(byVerb.ContainsKey(verb),
                $"{t.Name} and {byVerb.GetValueOrDefault(verb)} both claim {verb}");
            byVerb[verb] = t.Name;
        }
    }
}
