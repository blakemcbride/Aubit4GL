#include <stdio.h>
#include <string.h>
#include <gtk/gtk.h>

char * create_file_selection (char *fname, int is_save);

char *
create_file_selection (char *fname, int is_save)
{
  GtkWidget *file_selector;
  static char ifname[1024] = "";
  gint result;
  /* Create the selector */
  if (fname)
    strcpy (ifname, fname);

  file_selector = gtk_file_chooser_dialog_new (
      is_save ? "Please select a file to save." : "Please select a file for editing.",
      NULL,
      is_save ? GTK_FILE_CHOOSER_ACTION_SAVE : GTK_FILE_CHOOSER_ACTION_OPEN,
      "_Cancel", GTK_RESPONSE_CANCEL,
      is_save ? "_Save" : "_Open",   GTK_RESPONSE_ACCEPT,
      NULL);
  
  if (is_save) {
      gtk_file_chooser_set_do_overwrite_confirmation (GTK_FILE_CHOOSER (file_selector), TRUE);
  }

  if (strlen (ifname))
    {
      gtk_file_chooser_set_filename (GTK_FILE_CHOOSER (file_selector),
                                     ifname);
    }

  result = gtk_dialog_run (GTK_DIALOG (file_selector));

  printf ("result=%d\n", result);
  switch (result)
    {
    case GTK_RESPONSE_ACCEPT:
    case GTK_RESPONSE_OK:
      {
        char *chosen = gtk_file_chooser_get_filename (
            GTK_FILE_CHOOSER (file_selector));
        if (chosen)
          {
            strncpy (ifname, chosen, sizeof (ifname) - 1);
            ifname[sizeof (ifname) - 1] = '\0';
            g_free (chosen);
          }
        gtk_widget_destroy (file_selector);
        return ifname;
      }
    default:
      gtk_widget_destroy (file_selector);
      return 0;
    }

}
