using System.Text.Json;
using Aubit4GL;
using Xunit;

namespace Aubit4GL.Tests;

/// <summary>The commands in the reference menu, named rather than numbered.</summary>
public enum MainMenu
{
    /// <summary>Customer maintenance.</summary>
    Customer,
    /// <summary>Order maintenance.</summary>
    Orders,
    /// <summary>Leave the program.</summary>
    Exit,
}

/// <summary>
/// Checked against what the C runtime actually emits for
///
///   MENU "MAIN"
///     COMMAND "Customer" "Enter and maintain customer data"
///
/// which is:
///
///   {"type":"MENU", "CONTEXT":0,"TITLE":"MAIN","COMMENT":"","STYLE":"","IMAGE":"",
///    "MenuCommands":[
///      {"CONTEXT":0,"KEYS":"","ID":1,"TEXT":"Customer","DESCRIPTION":"...","HELPNO":0},
///      null]}
/// </summary>
public class MenuTests
{
    private static (RecordingUiChannel Ui, FglMenu<MainMenu> Menu) NewMenu()
    {
        var ui = new RecordingUiChannel();
        var menu = ui.CreateMenu<MainMenu>("MAIN")
            .Add(MainMenu.Customer, "Customer", "Enter and maintain customer data")
            .Add(MainMenu.Orders, "Orders", "Enter and maintain orders")
            .Add(MainMenu.Exit, "Exit", "Leave the program");
        return (ui, menu);
    }

    [Fact]
    public void The_menu_message_matches_the_C_runtimes_shape()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("INTERRUPT");
        menu.Run();

        Menu sent = ui.OfType<Menu>().Single();
        using JsonDocument doc = JsonDocument.Parse(JsonUiChannel.Serialise(sent));
        JsonElement r = doc.RootElement;

        Assert.Equal("MENU", r.GetProperty("type").GetString());
        Assert.Equal(JsonValueKind.Number, r.GetProperty("CONTEXT").ValueKind);
        Assert.Equal("MAIN", r.GetProperty("TITLE").GetString());
        foreach (string f in new[] { "COMMENT", "STYLE", "IMAGE", "MenuCommands" })
            Assert.True(r.TryGetProperty(f, out _), $"missing {f}");
    }

    [Fact]
    public void Nested_commands_carry_no_type_and_are_numbered_from_one()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("INTERRUPT");
        menu.Run();

        using JsonDocument doc = JsonDocument.Parse(
            JsonUiChannel.Serialise(ui.OfType<Menu>().Single()));
        JsonElement cmds = doc.RootElement.GetProperty("MenuCommands");

        // three commands plus the null terminator the C writes
        Assert.Equal(4, cmds.GetArrayLength());
        Assert.Equal(JsonValueKind.Null, cmds[3].ValueKind);

        for (int i = 0; i < 3; i++)
        {
            Assert.False(cmds[i].TryGetProperty("type", out _),
                         "nested commands must not carry a type field");
            Assert.Equal(i + 1, cmds[i].GetProperty("ID").GetInt32());
            foreach (string f in new[] { "CONTEXT", "KEYS", "ID", "TEXT", "DESCRIPTION", "HELPNO" })
                Assert.True(cmds[i].TryGetProperty(f, out _), $"missing {f}");
        }
        Assert.Equal("Customer", cmds[0].GetProperty("TEXT").GetString());
        Assert.Equal("Enter and maintain customer data",
                     cmds[0].GetProperty("DESCRIPTION").GetString());
    }

    [Fact]
    public void The_menu_is_sent_once_however_many_times_the_loop_turns()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("COMMAND", ("ID", "1"));
        ui.Reply("COMMAND", ("ID", "2"));
        ui.Reply("INTERRUPT");

        int turns = 0;
        while (menu.Run()) turns++;

        Assert.Equal(2, turns);
        Assert.Single(ui.OfType<Menu>());                  // sent once
        Assert.Equal(3, ui.OfType<WaitForEventIn>().Count()); // waited three times
    }

    [Fact]
    public void A_selection_comes_back_as_the_named_command()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("COMMAND", ("ID", "2"));                  // 1-based on the wire
        Assert.True(menu.Run());
        Assert.Equal(MainMenu.Orders, menu.Selected);      // not "case 1:"
    }

    [Fact]
    public void A_client_that_answers_with_the_option_text_also_works()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("COMMAND", ("TEXT", "Exit"));
        Assert.True(menu.Run());
        Assert.Equal(MainMenu.Exit, menu.Selected);
    }

    [Fact]
    public void An_interrupt_ends_the_loop_rather_than_spinning()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("INTERRUPT");
        Assert.False(menu.Run());
    }

    [Fact]
    public void An_unrecognised_reply_ends_the_loop_rather_than_spinning()
    {
        // A reply naming no known command must not leave the program looping
        // forever waiting for a good one.
        var (ui, menu) = NewMenu();
        ui.Reply("COMMAND", ("ID", "99"));
        Assert.False(menu.Run());
    }

    [Fact]
    public void Disposing_frees_the_dialog_context()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("INTERRUPT");
        menu.Run();
        menu.Dispose();

        FreeDialog free = ui.OfType<FreeDialog>().Single();
        Assert.Equal("MENU", free.UiType);
    }

    [Fact]
    public void Commands_cannot_be_added_once_the_menu_is_running()
    {
        var (ui, menu) = NewMenu();
        ui.Reply("INTERRUPT");
        menu.Run();
        Assert.Throws<InvalidOperationException>(
            () => menu.Add(MainMenu.Exit, "Late", "too late"));
    }

    [Fact]
    public void The_generated_dispatch_reads_in_the_4GLs_own_vocabulary()
    {
        // What the generator emits, versus the 2012 output's
        //   switch (menu.GetEventID()) { case 0: /* COMMAND */ ... }
        var (ui, menu) = NewMenu();
        ui.Reply("COMMAND", ("ID", "1"));
        ui.Reply("COMMAND", ("ID", "3"));
        ui.Reply("INTERRUPT");

        var visited = new List<string>();
        while (menu.Run())
        {
            switch (menu.Selected)
            {
                case MainMenu.Customer: visited.Add("customer"); break;
                case MainMenu.Orders: visited.Add("orders"); break;
                case MainMenu.Exit: visited.Add("exit"); break;
            }
        }
        Assert.Equal(new[] { "customer", "exit" }, visited);
    }
}

/// <summary>
/// A MENU whose option names come from variables rather than literals, which
/// is what "COMMAND opt1 desc1" compiles to. Verified against the C runtime,
/// which emits the resolved text with its CHAR padding trimmed.
/// </summary>
public class VariableMenuOptionTests
{
    private enum Dynamic { First, Second, Literal }

    [Fact]
    public void Option_text_may_come_from_a_variable_at_run_time()
    {
        // What the generator emits for COMMAND opt1 desc1: the variables are
        // ordinary values by the time Add is called.
        FglChar opt1 = FglChar.Char(20).Assign("Customer");
        FglChar opt2 = FglChar.Char(20).Assign("Orders");
        FglChar desc1 = FglChar.Char(40).Assign("chosen at run time");

        var ui = new RecordingUiChannel();
        var menu = ui.CreateMenu<Dynamic>("Dynamic")
            .Add(Dynamic.First, opt1.ToString(), desc1.ToString())
            .Add(Dynamic.Second, opt2.ToString())
            .Add(Dynamic.Literal, "Literal", "a hard coded one");

        ui.Reply("INTERRUPT");
        menu.Run();

        var cmds = ui.OfType<Menu>().Single().MenuCommands.OfType<MenuCommand>().ToList();
        // The C runtime sends "Customer", not "Customer            " - a CHAR
        // variable's padding must not reach the client.
        Assert.Equal("Customer", cmds[0].Text);
        Assert.Equal("chosen at run time", cmds[0].Description);
        Assert.Equal("Orders", cmds[1].Text);
        Assert.Equal("Literal", cmds[2].Text);
        Assert.All(cmds, c => Assert.DoesNotContain("  ", c.Text));
    }

    [Fact]
    public void Dispatch_still_works_when_the_text_was_never_a_literal()
    {
        // The enum names the COMMAND clause, not the text. The clause count is
        // fixed by the source even when every name is a variable, so dispatch
        // is unaffected by what the text turns out to be.
        FglChar opt = FglChar.Char(20).Assign("Whatever");
        var ui = new RecordingUiChannel();
        var menu = ui.CreateMenu<Dynamic>("t")
            .Add(Dynamic.First, opt.ToString())
            .Add(Dynamic.Second, "b");

        ui.Reply("COMMAND", ("ID", "1"));
        Assert.True(menu.Run());
        Assert.Equal(Dynamic.First, menu.Selected);
    }

    [Fact]
    public void An_option_can_be_matched_by_its_runtime_text()
    {
        FglChar opt = FglChar.Char(20).Assign("Customer");
        var ui = new RecordingUiChannel();
        var menu = ui.CreateMenu<Dynamic>("t").Add(Dynamic.First, opt.ToString());

        ui.Reply("COMMAND", ("TEXT", "Customer"));
        Assert.True(menu.Run());
        Assert.Equal(Dynamic.First, menu.Selected);
    }

    [Fact]
    public void Hide_show_and_next_option_name_the_option_by_text()
    {
        // 4GL: HIDE OPTION opt1 - where opt1 is a variable.
        FglChar opt1 = FglChar.Char(20).Assign("Customer");
        var ui = new RecordingUiChannel();
        var menu = ui.CreateMenu<Dynamic>("t").Add(Dynamic.First, opt1.ToString());
        ui.Reply("INTERRUPT");
        menu.Run();

        menu.Hide(opt1.ToString());
        menu.Show(opt1.ToString());
        menu.NextOption(opt1.ToString());

        var sent = ui.OfType<OptionVisibility>().ToList();
        Assert.Equal(new[] { "HIDEOPTION", "SHOWOPTION", "NEXTOPTION" },
                     sent.Select(m => m.Type));
        // padding trimmed here too, or the client could not match the option
        Assert.All(sent, m => Assert.Equal("Customer", m.Option));
    }

    [Fact]
    public void The_text_of_a_command_can_be_read_back()
    {
        FglChar opt = FglChar.Char(20).Assign("Customer");
        var ui = new RecordingUiChannel();
        var menu = ui.CreateMenu<Dynamic>("t").Add(Dynamic.First, opt.ToString());
        // so a caller can hide an option it only knows by enum
        menu.Hide(menu.TextOf(Dynamic.First));
        Assert.Equal("Customer", ui.OfType<OptionVisibility>().Single().Option);
    }
}
