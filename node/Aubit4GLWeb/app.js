/*
 * This file launches the application by asking Ext JS to create
 * and launch() the Application class.
 */
Ext.application({
    extend: 'Aubit4GLWeb.Application',
    name: 'Aubit4GLWeb',
    requires: [
	"Aubit4GLWeb.Store.Applications",
	"Aubit4GLWeb.Model.Applications",
	'Aubit4GLWeb.CustomToolbar',



     'Aubit4GLWeb.Commands.ClearForm',
        'Aubit4GLWeb.Commands.Clear',
        'Aubit4GLWeb.Commands.ClearWindow',
        'Aubit4GLWeb.Commands.CloseWindow',
        'Aubit4GLWeb.Commands.Construct',
        'Aubit4GLWeb.Commands.CreateWindow',
        'Aubit4GLWeb.Commands.CurrentWindow',
        'Aubit4GLWeb.Commands.DisplayArray',
        'Aubit4GLWeb.Commands.DisplayAt',
        'Aubit4GLWeb.Commands.DisplayForm',
        'Aubit4GLWeb.Commands.Display',
        'Aubit4GLWeb.Commands.DisplayTo',
        'Aubit4GLWeb.Commands.DrawBox',
        'Aubit4GLWeb.Commands.Error',
        'Aubit4GLWeb.Commands.FieldDelimiters',
        'Aubit4GLWeb.Commands.Free',
        'Aubit4GLWeb.Commands.FrontCall',
        'Aubit4GLWeb.Commands.GetKey',
        'Aubit4GLWeb.Commands.HideOption',
        'Aubit4GLWeb.Commands.Input',
        'Aubit4GLWeb.Commands.Menu',
        'Aubit4GLWeb.Commands.Message',
        'Aubit4GLWeb.Commands.NextField',
        'Aubit4GLWeb.Commands.NextOption',
        'Aubit4GLWeb.Commands.OpenForm',
        'Aubit4GLWeb.Commands.OpenWindowWithForm',
        'Aubit4GLWeb.Commands.Options',
        'Aubit4GLWeb.Commands.ProgramStartup',
        'Aubit4GLWeb.Commands.ProgramStop',
        'Aubit4GLWeb.Commands.Prompt',
        'Aubit4GLWeb.Commands.ReportPause',
        'Aubit4GLWeb.Commands.SetHelpFile',
        'Aubit4GLWeb.Commands.ShowHelp',
        'Aubit4GLWeb.Commands.ShowOption',
        'Aubit4GLWeb.Commands.Sleeping',
        'Aubit4GLWeb.Commands.Slept',
        'Aubit4GLWeb.Commands.WaitForEvent',
        'Aubit4GLWeb.Commands.RunInfo',
        'Aubit4GLWeb.Convert',
        'Aubit4GLWeb.extensionString',
        
        'Aubit4GLWeb.FGLConstruct',
        'Aubit4GLWeb.FGLContextType',
        'Aubit4GLWeb.FGLKeyEvent',
        'Aubit4GLWeb.FGLUsing',
        'Aubit4GLWeb.FGLUtils',
        'Aubit4GLWeb.client',
        'Aubit4GLWeb.FGLUtility.FGLDataTypes',
        'Aubit4GLWeb.ROW',
        'Aubit4GLWeb.showMode',
        'Aubit4GLWeb.V','Aubit4GLWeb.Helpers.Application',
'Aubit4GLWeb.view.main.Main'
    ],

    // The name of the initial view to create.
    mainView:'Aubit4GLWeb.view.main.Main'
});
