using Aubit4GL;

// The .NET side of the protocol probe: the same sequence of UI operations as
// ui.4gl, emitted through the JSON channel.

var ui = new JsonUiChannel(Console.Out, new StringReader(""));

ui.Send(new CreateWindow("w1", X: 3, Y: 2, W: 40, H: 10,
    FormLine: 255, ErrorLine: 255, PromptLine: 255, MenuLine: 255,
    CommentLine: 255, MessageLine: 255, Border: 0, Attribute: 65535));
// 4GL writes "AT row, column" but the wire carries X=column, Y=row, so the
// two are transposed here: AT 1,1 and AT 2,1 become (X:1,Y:1) and (X:1,Y:2).
ui.Send(new DisplayAt(X: 1, Y: 1, Attribute: -1, Data: "Ludwig"));
ui.Send(new DisplayAt(X: 1, Y: 2, Attribute: -1, Data: "Carole"));
ui.Send(new CurrentWindow("w1"));
ui.Send(new ClearWindow("w1"));
ui.Send(new CloseWindow("w1"));

// DISPLAY nm, n TO fname, num - the fields and the values travel as two
// parallel arrays, and the CHAR keeps the blank padding of its declared width.
ui.Send(new DisplayTo(-1,
    new UiArray([new DisplayField("fname"), new DisplayField("num")], false),
    new UiArray([new DisplayValue(FglDtype.Char, Fgl.Pad("Ada", 10) ?? ""),
                 new DisplayValue(FglDtype.Int, "42")], false)));

// The MENU, matching the 4GL above. Only the message the program sends is
// compared, so no reply is scripted.
var menu = ui.CreateMenu<ProbeMenu>("MAIN")
    .Add(ProbeMenu.Customer, "Customer", "Enter and maintain customer data")
    .Add(ProbeMenu.Orders, "Orders", "Enter and maintain orders")
    // EXIT MENU in each COMMAND body compiles to this action entry.
    .AddAction("fgl_exit_menu", 2);
menu.Run();

internal enum ProbeMenu { Customer, Orders }
