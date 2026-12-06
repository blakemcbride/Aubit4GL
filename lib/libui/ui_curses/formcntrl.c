/*
# +----------------------------------------------------------------------+
# | Aubit 4gl Language Compiler Version $.0                              |
# +----------------------------------------------------------------------+
# | Copyright (c) 2000-2005 Aubit Development Team (See Credits file)    |
# +----------------------------------------------------------------------+
# | This program is free software; you can redistribute it and/or modify |
# | it under the terms of one of the following licenses:                 |
# |                                                                      |
# |  A) the GNU General Public License as published by the Free Software |
# |     Foundation; either version 2 of the License, or (at your option) |
# |     any later version.                                               |
# |                                                                      |
# |  B) the Aubit License as published by the Aubit Development Team and |
# |     included in the distribution in the file: LICENSE                |
# |                                                                      |
# | This program is distributed in the hope that it will be useful,      |
# | but WITHOUT ANY WARRANTY; without even the implied warranty of       |
# | MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the        |
# | GNU General Public License for more details.                         |
# |                                                                      |
# | You should have received a copy of both licenses referred to here.   |
# | If you did not, or have any questions about Aubit licensing, please  |
# | contact licensing@aubit.com                                           |
# +----------------------------------------------------------------------+
#
# $Id: formcntrl.c 13015 2026-08-30 17:49:50Z mikeaubury $
#*/
#ifndef lint
static char const module_id[] __attribute__((unused)) = "$Id: formcntrl.c 13015 2026-08-30 17:49:50Z mikeaubury $";
#endif
/**
 * @file
 * Form movement control
 *
 */

/*
=====================================================================
		                    Includes
=====================================================================
*/


#include "a4gl_lib_ui_tui_int.h"
#include <errno.h>
#include <ctype.h>
//#define CONTROL_STACK_LENGTH 10
//void A4GL_fgl_die_with_msg(int n,char *s);

void A4GL_mja_set_field_buffer (FIELD * field, int nbuff, char *buff);
char *a_strchr (char *s, int c);
void A4GL_idraw_arr_all (struct s_inp_arr *inpa);

void reset_insovrmode(FORM *mform) ;
static int internal_A4GL_form_loop_v2 (void *vs, int init, void *vevt);

static int A4GL_has_something_on_control_stack (struct s_screenio *sio);
static void A4GL_add_to_control_stack (struct s_screenio *sio, enum e_formcontrol op,
				       FIELD * f, char *parameter, int extent, int line);
static void A4GL_newMovement (struct s_screenio *arr, int attrib);
static void A4GL_init_control_stack (struct s_screenio *sio, int malloc_data);
static int A4GL_proc_key_input (int a, FORM * mform, struct s_screenio *s);
static void do_key_move_fc (char lr, struct s_screenio *s, int a, int has_picture, char *picture);
char *A4GL_fld_data_ignore_format (struct struct_scr_field *fprop, char *fld_data);
static char *last_field_name;
static int last_key_code;
int A4GL_field_name_match (FIELD * f, char *s);
int construct_not_added = 0;
int construct_not_moved = 0;
//int A4GL_has_event(int a,struct aclfgl_event_list *evt) ;
//int A4GL_has_event_for_keypress(int a,struct aclfgl_event_list *evt) ;
//int A4GL_has_event_for_field(int cat,char *a,struct aclfgl_event_list *evt) ;
int A4GL_get_metric_for (struct s_form_dets *form, void *f);
int A4GL_construct_large (char *orig, struct aclfgl_event_list *evt, int init_key, int initpos, struct struct_scr_field *fprop,
			  char *newfieldval);
void A4GL_set_infield_from_parameter (long a);
int A4GL_do_after_field (FIELD * f, struct s_screenio *sio);
void A4GL_clr_field (FIELD * f);
void A4GL_make_window_with_this_form_current (void *form);
int A4GL_field_is_noentry (int doing_construct, struct struct_scr_field *f);
static int getFieldInDir (void **field_list, int nfields, int curr_attrib, char dir);
static int getNextAttribute (void **field_list, int nfields, int curr_attrib, char dir);

//int A4GL_get_curr_field_col(FORM *mform) ;
/*
=====================================================================
                    Variables definitions
=====================================================================
*/

struct s_movement
{
  int scr_line;
  int arr_line;
  int attrib_no;
};
int do_input_nowrap = 0;
extern WINDOW *currwin;
char m_delims[10] = "[]|";

char *ops[] = {
  "",
  "FORMCONTROL_BEFORE_FIELD",	//                1
  "FORMCONTROL_AFTER_FIELD",	//                 2
  "FORMCONTROL_BEFORE_INPUT",	//               3
  "FORMCONTROL_AFTER_INPUT",	//              4
  "FORMCONTROL_EXIT_INPUT_OK",	//            5
  "FORMCONTROL_EXIT_INPUT_ABORT",	//          6
  "FORMCONTROL_KEY_PRESS",	//          7
  "FORMCONTROL_BEFORE_INSERT",	//            8
  "FORMCONTROL_BEFORE_DELETE",	//            9
  "FORMCONTROL_AFTER_INSERT",	//            10
  "FORMCONTROL_AFTER_DELETE",	//            11
  "FORMCONTROL_BEFORE_ROW",	//            12
  "FORMCONTROL_AFTER_ROW",	//            13
  0
};



static char *removeCharAt(char *s, int n) {
	static char buff[20000];
	int a;
	int b=0;
	int sl;
	sl=strlen(s);
	for (a=0;a<sl;a++) {
		if (a!=n) buff[b++]=s[a];
	}
	return buff;
}

/* 
* This function adds a value to the control stack
* this is read to determine when to call before/after fields etc
*
*/
static void
A4GL_add_to_control_stack (struct s_screenio *sio, enum e_formcontrol op, FIELD * f, char *parameter, int extent, int line)
{
  char *field_name;
  int a;
  struct struct_scr_field *attr;




#ifdef DEBUG
  A4GL_debug ("add to control stack called with op=%d(%s) field=%p extent=%d line=%d cnt=%d",
	      op, ops[op], f, extent, line, sio->fcntrl_cnt);
#endif

  field_name = 0;

  if (f)
    {
      attr = (struct struct_scr_field *) field_userptr (f);
      field_name = attr->colname;
    }


  if (op == FORMCONTROL_KEY_PRESS)
    {
      if (A4GL_is_special_key (extent, A4GLKEY_ACCEPT))
	{
	  extent = A4GLKEY_ACCEPT;
	  A4GL_set_last_key (A4GLKEY_ACCEPT);
	}
    }


  a = sio->fcntrl_cnt;
  if (a >= 10)
    {
      A4GL_assertion (1, "Loop in formcntrl.c ?");
    }
  sio->fcntrl[a].op = op;
  sio->fcntrl[a].parameter = parameter;
  sio->fcntrl[a].field_name = field_name;
  sio->fcntrl[a].field_number = 0;	// This is reserved for future enhancement :)
  sio->fcntrl[a].extent = extent;
  sio->fcntrl[a].state = -1;
  sio->fcntrl_cnt++;

}




/* This function determines if there is something to do on the control stack */
static int
A4GL_has_something_on_control_stack (struct s_screenio *sio)
{
  if (sio->fcntrl_cnt)
    return 1;
  return 0;
}




/***************************************
	This function creates the control stack and can also be used for clearing it down (if malloc_data is set to 0)
****************************************/
static void
A4GL_init_control_stack (struct s_screenio *sio, int malloc_data)
{
  int a;

#ifdef DEBUG
  A4GL_debug ("init_control_stack - malloc_data = %d\n", malloc_data);
#endif
// Do we need to allocate the storage area ?
  if (malloc_data)
    {
      //sio->fcntrl = acl_malloc2 (sizeof (struct s_formcontrol) * 10);
      sio->fcntrl_cnt = 0;
    }



// Do we need to clear down any old data ?
  if (sio->fcntrl_cnt)
    {
      for (a = 0; a < sio->fcntrl_cnt; a++)
	{
	  // parameter is the only one that will be malloc'd
	  if (sio->fcntrl[a].parameter)
	    {
	      acl_free (sio->fcntrl[a].parameter);
	    }
	}
    }

// Go through each line and set everything to zero...
  for (a = 0; a < CONTROL_STACK_LENGTH; a++)
    {
      sio->fcntrl[a].op = 0;
      sio->fcntrl[a].parameter = 0;
      sio->fcntrl[a].field_number = 0;
      sio->fcntrl[a].state = -1;
      sio->fcntrl[a].extent = 0;

    }
  sio->fcntrl_cnt = 0;
}

static void
A4GL_trim_trailing_in_wordwrap_field_on_stack (int width, char *buff_src)
{
  char *a;
  char **buff = 0;
  int n;
  int c = 0;
  int l;
  int l2;
  char *a2;
  int last_ended_in_spaces = 0;

  a = A4GL_char_pop ();

  l = strlen (a);
  n = 0;

  while (c <= l)
    {
      n++;
      c += width;
    }
  l2 = n * width + 10;
  a2 = malloc (l2);
  memset (a2, 0, l2);
  strcpy (a2, a);
  buff = malloc (sizeof (char *) * (n + 1));

  for (c = 0; c <= n; c++)
    {
      //if (width*c>strlen(a)) {buff[c]=""; break;}
      buff[c] = malloc (width + 1);
      strncpy (buff[c], &a2[width * c], width);
      buff[c][width] = 0;
      A4GL_trim (buff[c]);
    }

#ifdef DEBUG
  A4GL_debug ("a=%s\n", a);
  A4GL_debug ("n=%d\n", n);
#endif

  strcpy (a, "");
  for (c = 0; c <= n; c++)
    {
      if (c)
	{
	  //char *ptr;

	  if (c <= n)
	    {
	      //ptr = buff[c];
	      //if (ptr[0]!=' ' ) {
	      //if (a[strlen(a)-1]!=' ') {
	      //strcat(a," ");
	      //}
	      //}
	      if (last_ended_in_spaces)
		strcat (a, " ");
	    }
	  else
	    {
	      strcat (a, " ");
	    }
	}
      strcat (a, buff[c]);
      if (strlen (buff[c]) == (size_t) width)
	last_ended_in_spaces = 0;
      else
	last_ended_in_spaces = 1;
#ifdef DEBUG
      A4GL_debug ("%s\n", buff[c]);
#endif
      free (buff[c]);
    }
#ifdef DEBUG
  A4GL_debug ("--->%s", a);
#endif
  if (buff_src)
    {
      strcpy (buff_src, a);
    }
  A4GL_push_char (a);
  free (buff);
}

int
A4GL_fprop_flag_get (FIELD * f, int flag)
{
  struct struct_scr_field *fprop;
  fprop = (struct struct_scr_field *) (field_userptr (f));
  if (fprop->flags & flag)
    return 1;
  return 0;
}

int
A4GL_fprop_flag_set (FIELD * f, int flag)
{
  struct struct_scr_field *fprop;
  fprop = (struct struct_scr_field *) (field_userptr (f));
  fprop->flags |= flag;
  return fprop->flags;
}

int
A4GL_fprop_flag_clear (FIELD * f, int flag)
{
  struct struct_scr_field *fprop;
  fprop = (struct struct_scr_field *) (field_userptr (f));
  fprop->flags -= (fprop->flags & flag);
  return fprop->flags;
}


/*
 *  Set up a record for a desired movement...
 */
static void
A4GL_newMovement (struct s_screenio *sio, int attrib)
{
  struct s_movement *ptr;
  void *last_field;
  void *next_field;
  struct struct_scr_field *f;




#ifdef DEBUG
  A4GL_debug ("newMovement %d ", attrib);
#endif

  if (attrib < 0)
    {
      // attempt to move too far to the left
#ifdef DEBUG
      A4GL_debug ("Too far to the left");
#endif
      // cc 2004.11.15 
      if (sio->currform->currentfield == sio->field_list[0] && A4GL_get_dbscr_inputmode () != 0)
	{
#ifdef DEBUG
	  A4GL_debug ("Wrap around from top to bottom");
#endif
	  A4GL_newMovement (sio, sio->nfields);
	  return;
	}
      // attempt to move too far to the left 
#ifdef DEBUG
      A4GL_debug ("Too far to the left");
#endif
      A4GL_newMovement (sio, 0);
      return;
    }


  if (attrib > sio->nfields)
    {

      // Too far over to the right - wrap to the left or possible exit - INPUT WRAP...
#ifdef DEBUG
      A4GL_debug ("Too far to the right");
#endif
      A4GL_newMovement (sio, -1);
      return;
    }



  ptr = acl_malloc2 (sizeof (struct s_movement));
  ptr->scr_line = -1;		// Not used for a normal input/construct
  ptr->arr_line = -1;		// Not used for a normal input/construct
  ptr->attrib_no = attrib;

  last_field = sio->currform->currentfield;

#ifdef DEBUG
  A4GL_debug ("last field was : %p", sio->currform->currentfield);
#endif
#ifdef DEBUG
  A4GL_debug ("field=%d %p\n", attrib, sio->field_list);
#endif
  next_field = sio->field_list[attrib];
  f = (struct struct_scr_field *) (field_userptr (next_field));

  if (A4GL_field_is_noentry ((sio->mode == MODE_CONSTRUCT), f) || (f->datatype == DTYPE_SERIAL && sio->mode != MODE_CONSTRUCT))
    {
      int dir = 0;
#ifdef DEBUG
      A4GL_debug ("Looking across ");
#endif
      while (1)
	{

	  if (dir == 0)
	    {
	      if (attrib >= sio->curr_attrib || sio->curr_attrib == sio->nfields)	// last field - wrap to the first
		{		// We want to move to the right..
		  dir = 1;
		}
	      else
		{
		  dir = -1;
		}
	    }
	  next_field = sio->field_list[attrib];
	  f = (struct struct_scr_field *) (field_userptr (next_field));

	  if (A4GL_field_is_noentry ((sio->mode == MODE_CONSTRUCT), f)
	      || (f->datatype == DTYPE_SERIAL && sio->mode != MODE_CONSTRUCT))
	    {
#ifdef DEBUG
	      A4GL_debug ("Looking across");
#endif
	      attrib += dir;
#ifdef DEBUG
	      A4GL_debug ("Looking across dir=%d attrib=%d nfields=%d", dir, attrib, sio->nfields);
#endif
	      if (attrib > sio->nfields)
		{

		  if (A4GL_get_dbscr_inputmode () == 0)
		    {
#ifdef DEBUG
		      A4GL_debug ("ACCEPT - EXIT_INPUT_OK last_field=%p next_field=%p\n", last_field, next_field);
#endif

		      A4GL_add_to_control_stack (sio, FORMCONTROL_EXIT_INPUT_OK, 0, 0, 0, __LINE__);
		      if (last_field)
			{
			  A4GL_add_to_control_stack (sio, FORMCONTROL_AFTER_FIELD, last_field, 0, 0, __LINE__);
			}
		      //sio->currentfield=0;
		      return;
		    }

		  attrib = 0;
		}

	      if (attrib < 0)
		{
		  attrib = sio->nfields;
		}
	    }
	  else
	    {
#ifdef DEBUG
	      A4GL_debug ("Found somewhere free...");
#endif
	      A4GL_newMovement (sio, attrib);	// So keep going...
	      return;
	    }
	}
    }






  if (last_field != next_field || 1)
    {

	// Reset the Insert/Overtype mode when we try to change fields..
	if (!A4GL_isno(acl_getenv("OLDA4GLOVRMODE"))) {
		reset_insovrmode(sio->currform->form);
	}


      A4GL_add_to_control_stack (sio, FORMCONTROL_BEFORE_FIELD, next_field,
				 A4GL_memdup (ptr, sizeof (struct s_movement)), 0, __LINE__);
      if (last_field)
	{
#ifdef DEBUG
	  A4GL_debug ("ADD AFTER FIELD <------------------------------------");
#endif
	  A4GL_add_to_control_stack (sio, FORMCONTROL_AFTER_FIELD, last_field, 0, 0, __LINE__);
	}
      acl_free (ptr);
    }
  else
    {
      acl_free (ptr);
    }

#ifdef DEBUG
  A4GL_debug ("Done newMovement - last_field was %p new_field is %p", last_field, new_field);
#endif
}

static int
check_for_construct_large_for_key (int a)
{
  if (a == '\t' || a == '\n' || a == '\r')
    return 0;
  if (a == A4GLKEY_DOWN)
    return 0;
  if (a == A4GLKEY_UP)
    return 0;
  if (a == A4GLKEY_RIGHT)
    return 1;
  if (a == A4GLKEY_LEFT)
    return 0;
  return 1;
}


///NormalMode_notSyncMode is true if being used in normal mode
// will be set to false if we're doing a sync_field to copy the 
// data to the current field 

static int
copyCurrentFieldDataToVariable (struct s_screenio *sio, int NormalMode_notSyncMode)
{
  int really_ok = 0;
  int attr;
  struct struct_scr_field *fprop = 0;
  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));

  char *picture;
  int field_no;
  char buff[10024];
  char *fld_b;
  field_no = sio->curr_attrib;

  if (NormalMode_notSyncMode && !A4GL_fprop_flag_get (sio->currentfield, FLAG_FIELD_TOUCHED)) return 1;
  if (sio->currentfield == 0)
    {
      A4GL_fgl_die_with_msg (1, "No current field");
    }
  fld_b = field_buffer (sio->currentfield, 0);
  if (fld_b == 0)
    {
      A4GL_fgl_die_with_msg (1, "No current field buffer");
    }
  strncpy (buff, fld_b, sizeof (buff));
  buff[10023] = 0;
  if (strlen (buff) >= 10023)
    {
      A4GL_fgl_die_with_msg (1, "Internal error or string too long");
    }


  if (A4GL_has_str_attribute (fprop, FA_S_PICTURE))
    {
      int a;
      int blank = 1;
      picture = A4GL_get_str_attribute (fprop, FA_S_PICTURE);
#ifdef DEBUG
      A4GL_debug ("HAS PICTURE MJA123");
#endif
      for (a = 0; a < (int)(strlen (buff)); a++)
	{
	  if (picture[a] == 'X' && buff[a] != ' ')
	    {
	      blank = 0;
	      break;
	    }
	  if (picture[a] == 'A' && buff[a] != ' ')
	    {
	      blank = 0;
	      break;
	    }
	  if (picture[a] == '#' && buff[a] != ' ')
	    {
	      blank = 0;
	      break;
	    }
	}
      if (blank)
	strcpy (buff, "");
    }


  if (A4GL_fprop_flag_get (sio->currentfield, FLAG_FIELD_TOUCHED))
    {
      fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));

      if (!A4GL_has_bool_attribute (fprop, FA_B_NOTNULL))
	{
	  A4GL_trim (buff);
	}
#ifdef DEBUG
      A4GL_debug ("Buff=%s FA_B_NOTNULL=%d", buff, A4GL_has_bool_attribute (fprop, FA_B_NOTNULL));
#endif

      if (strlen (buff) || A4GL_has_bool_attribute (fprop, FA_B_NOTNULL))
	{
	  char buff2[10024];
#ifdef DEBUG
	  A4GL_debug ("Field is not null");
#endif
	  if (strlen (buff) == 0)
	    {
	      strcpy (buff, "  ");
	    }
	  strcpy (buff2, A4GL_fld_data_ignore_format (fprop, buff));
	  strcpy (buff, buff2);
	  A4GL_push_char (buff);
	}
      else
	{
#ifdef DEBUG
	  A4GL_debug ("Field is null");
#endif
	  //if (A4GL_has_bool_attribute(fprop,FA_B_NOTNULL))  {
	  //A4GL_push_char(" ");
	  //} else {
	  A4GL_push_null (DTYPE_CHAR, 0);
	  //}
	}


#ifdef DEBUG
      A4GL_debug ("Calling A4GL_pop_var2 : %p dtype=%d size=%ld",
		  sio->vars[field_no].ptr, sio->vars[field_no].dtype, sio->vars[field_no].size);
#endif

      if ((sio->vars[field_no].dtype & DTYPE_MASK) == DTYPE_CHAR || (sio->vars[field_no].dtype & DTYPE_MASK) == DTYPE_VCHAR)
	{
	  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
	  if (A4GL_has_bool_attribute (fprop, FA_B_WORDWRAP) && !A4GL_has_bool_attribute (fprop, FA_B_WANTRETURNS))
	    {
	      if (!A4GL_isno (acl_getenv ("TRIMWORDWRAP")))
		{
		  A4GL_trim_trailing_in_wordwrap_field_on_stack (A4GL_get_field_width_w (sio->currentfield, 0), buff);
		}
	    }
	}



      if (A4GL_get_convfmts ()->ui_decfmt.decsep != '.' && A4GL_is_numeric_datatype (sio->vars[field_no].dtype))
	{
	  // its a A4GL_get_convfmts()->ui_decfmt.decsep separator not a '.' - lets convert it
	  A4GL_convert_ui_char_on_stack_decimal_sep ();
	}


      	A4GL_pop_param (sio->vars[field_no].ptr, sio->vars[field_no].dtype, sio->vars[field_no].size);


      if ((sio->vars[field_no].dtype & DTYPE_MASK) == DTYPE_CHAR)
	{
#ifdef DEBUG
	  A4GL_debug ("sio->vars[field_no].ptr=%s", (char *) sio->vars[field_no].ptr);
#endif
	}

      really_ok = 1;
      A4GL_trim (buff);
      if (strlen (buff) && A4GL_isnull (sio->vars[field_no].dtype, sio->vars[field_no].ptr))
	{
#ifdef DEBUG
	  A4GL_debug ("Not empty and var is null");
#endif
	  really_ok = 0;
	}

      if (!A4GL_conversion_ok (-1))
	{
#ifdef DEBUG
	  A4GL_debug ("CONVERSION ERROR");
#endif
	  really_ok = 0;
	}

      if ((sio->vars[field_no].dtype == DTYPE_INT || sio->vars[field_no].dtype == DTYPE_SMINT
	   || sio->vars[field_no].dtype == DTYPE_SERIAL))
	{
	  if (a_strchr (buff, A4GL_get_convfmts ()->ui_decfmt.decsep))
	    {
#ifdef DEBUG
	      A4GL_debug ("%c in an integer", A4GL_get_convfmts ()->ui_decfmt.decsep);
#endif
	      really_ok = 0;
	    }
	}


      if (really_ok == 0)
	{
	  if (NormalMode_notSyncMode)
	    {
	      // 
	      A4GL_error_nobox (acl_getenv ("FIELD_ERROR_MSG"), 0);
	      A4GL_comments (fprop);
#ifdef DEBUG
	      A4GL_debug ("Clear Flags");
#endif
	      if (A4GL_isyes (acl_getenv ("A4GL_CLR_FIELD_ON_ERROR")))
		{
		  A4GL_fprop_flag_clear (sio->currform->currentfield, FLAG_MOVED_IN_FIELD);
		  A4GL_fprop_flag_set (sio->currform->currentfield, FLAG_MOVING_TO_FIELD);
		  A4GL_clr_field (sio->currform->currentfield);
		}
	      else
		{
		  if (A4GL_isyes (acl_getenv ("FIRSTCOL_ONERR")))
		    {
		      A4GL_fprop_flag_clear (sio->currform->currentfield, FLAG_MOVED_IN_FIELD);
		      A4GL_fprop_flag_set (sio->currform->currentfield, FLAG_MOVING_TO_FIELD);
		      A4GL_int_form_driver (sio->currform->form, REQ_BEG_FIELD);
		    }
		}

		int rval;
	      rval=set_current_field (sio->currform->form, sio->currform->currentfield);
	  if (rval != E_OK)
	    {
		char buff[200];
		SPRINTF2(buff,"Unable to set current field[2]... rval=%d errno=%d", rval, errno);
	        A4GL_assertion (1, buff);
	    }
	      A4GL_init_control_stack (sio, 0);
	      return 0;
	    }
	  else
	    {
	      A4GL_push_null (DTYPE_CHAR, 0);
	      A4GL_pop_param (sio->vars[field_no].ptr, sio->vars[field_no].dtype, sio->vars[field_no].size);

	    }

	}


      if (NormalMode_notSyncMode)
	{

#ifdef DEBUG
	  A4GL_debug ("It would appear that '%s' could be put into my variable... type=%d size=%ld", buff,
		      sio->vars[field_no].dtype, sio->vars[field_no].size);
#endif

	  A4GL_push_char (buff);

#ifdef DEBUG
	  A4GL_debug ("Calling display_field_contents before : %s", field_buffer (sio->currform->currentfield, 0));
#endif
	  A4GL_display_field_contents (sio->currentfield, sio->vars[field_no].dtype + ENCODE_SIZE (sio->vars[field_no].size), sio->vars[field_no].size, sio->vars[field_no].ptr, sio->vars[field_no].dtype + ENCODE_SIZE (sio->vars[field_no].size));	// MJA 2306
#ifdef DEBUG
	  A4GL_debug ("Calling display_field_contents after  : %s", field_buffer (sio->currform->currentfield, 0));
#endif


	  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
	  attr = A4GL_determine_attribute (FGL_CMD_INPUT, sio->attrib, fprop, field_buffer (sio->currentfield, 0), -1);
	  if (attr != 0)
	    A4GL_set_field_attr_with_attr (sio->currentfield, attr, FGL_CMD_INPUT);
	}
    }

  return 1;
}




/* 
* process any waiting actions 
*
*/
static int
process_control_stack_internal (struct s_screenio *sio, struct aclfgl_event_list *evt)
{
  int a = 0;
  int rval;
  int new_state;
  struct s_movement *ptr_movement;

  rval = -1;
  new_state = 99;
  A4GL_assertion (sio->fcntrl_cnt <= 0, "Bad sio->fcntrl_cnt");

  a = sio->fcntrl_cnt - 1;
#ifdef DEBUG
  A4GL_debug ("process control stack - op=%d state=%d\n", sio->fcntrl[a].op, sio->fcntrl[a].state);
#endif

  if (sio->fcntrl[a].op == FORMCONTROL_BEFORE_INPUT)
    {
      if (sio->fcntrl[a].state == 99)
	{
	  new_state = 50;
	  rval = A4GL_EVENT_BEFORE_INP;
	}

      if (sio->fcntrl[a].state == 50)
	{
	  int c;
	  if (A4GL_isyes (acl_getenv ("CLRFIELDSTATUS")))
	    {
	      for (c = 0; c <= sio->nfields; c++)
		{
		  FIELD *p;
		  //struct struct_scr_field *fprop = 0;
		  p = sio->field_list[c];
		  //fprop = (struct struct_scr_field *) (field_userptr (p));
#ifdef DEBUG
		  A4GL_debug ("Flags=0");
#endif
		  A4GL_fprop_flag_clear (p, 0xff);	// ALL FLAGS
		}
	    }
	  new_state = 0;
	  rval = -1;
	}
    }

  if (sio->fcntrl[a].op == FORMCONTROL_AFTER_INPUT)
    {
      if (sio->fcntrl[a].state == 99)
	{
	  new_state = 50;
	  rval = A4GL_EVENT_AFTER_INP;	// Do any AFTER INPUT section
	}

      if (sio->fcntrl[a].state == 50)
	{
	  new_state = 0;
	  rval = A4GL_EVENT_AFTER_INP_CLEAN;	// CLEANUP
	}
    }


  if (sio->fcntrl[a].op == FORMCONTROL_EXIT_INPUT_OK)
    {
      A4GL_comments (0);

      if (sio->fcntrl[a].state == 99)
	{
#ifdef DEBUG
	  A4GL_debug ("ADD AFTER FIELD <------------------------------------");
#endif
	  ////if ( sio->currentfield) {
	  //A4GL_add_to_control_stack (sio, FORMCONTROL_AFTER_FIELD, sio->currentfield, 0, 0,__LINE__);
	  //}
	  new_state = 60;
	  rval = -1;
	}

      if (sio->fcntrl[a].state == 60)
	{
	  int a;

	  a = chk_all_fields (sio);
	  if (a >= 0)
	    {
	      new_state = 0;
	      A4GL_init_control_stack (sio, 0);
	      A4GL_newMovement (sio, a);
	    }
	  else
	    {
	      new_state = 50;
	    }
	  rval = -1;
	}


      if (sio->fcntrl[a].state == 50)
	{
	  A4GL_add_to_control_stack (sio, FORMCONTROL_AFTER_INPUT, 0, 0, 0, __LINE__);
	  new_state = 10;
	  rval = -1;
	}


      if (sio->fcntrl[a].state == 10)
	{
	  new_state = 0;
	  rval = -1;
	}


    }


  if (sio->fcntrl[a].op == FORMCONTROL_EXIT_INPUT_ABORT)
    {
      if (sio->fcntrl[a].state == 99)
	{
	  A4GL_comments (0);
#ifdef DEBUG
	  A4GL_debug ("FORM ABORT..");
#endif
	  int_flag = 1;
	  A4GL_add_to_control_stack (sio, FORMCONTROL_AFTER_INPUT, 0, 0, 0, __LINE__);
	  rval = -1;
	  new_state = 10;
	}

      if (sio->fcntrl[a].state == 10)
	{
	  if (sio->mode == MODE_CONSTRUCT)
	    {
	      sio->processed_onkey = A4GLKEY_INTERRUPT;
	    }
	  new_state = 0;
	}
    }




  if (sio->fcntrl[a].op == FORMCONTROL_KEY_PRESS)
    {

      if (sio->fcntrl[a].state == 99)
	{


	  if (!A4GL_has_event_for_keypress (sio->fcntrl[a].extent, evt)
	      && A4GL_is_special_key (sio->fcntrl[a].extent, A4GLKEY_HELP))
	    {
	      if (sio->help_no)
		{
		  int hlp;
		  hlp = sio->help_no;
		  A4GL_push_int (hlp);
		  aclfgli_show_help (1);
		}

	      rval = -1;
	      new_state = 0;
	    }
	  else
	    {

	      construct_not_added = 1;
	      new_state = 75;
	      if (sio->mode == MODE_CONSTRUCT && last_key_code != A4GLKEY_CANCEL)
		{
		  if (A4GL_has_event_for_keypress (sio->fcntrl[a].extent, evt))
		    {		// We should be a litle worried...
		      if (!A4GL_do_after_field (sio->currform->currentfield, sio))
			{
			  new_state = 0;
			}
		    }
		}

	      if (new_state != 0)
		{
		  last_key_code = sio->fcntrl[a].extent;
		  rval = A4GL_EVENT_KEY_PRESS;
		}
	    }
	}


      if (sio->fcntrl[a].state == 75)
	{
	  new_state = 50;
	  rval = -1;
	  if (sio->processed_onkey != 0)
	    {
	      struct struct_scr_field *fprop = 0;
	      int r;
	      fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
	      r = A4GL_proc_key_input (sio->fcntrl[a].extent, sio->currform->form, sio);
	      if (fprop->datatype == DTYPE_BYTE || fprop->datatype == DTYPE_TEXT)
		{
		  if (r == 0)
		    {
		      new_state = 0;
		    }
		}

		if (A4GL_check_event_list_for_any_key(evt)) {
			rval=A4GL_EVENT_ANYKEY_PRESS;
		}
	    } else {
		new_state=0;
		}
	}


      if (sio->fcntrl[a].state == 50)
	{
	  struct struct_scr_field *fprop = 0;

	  int has_picture = 0;
	  char *picture = 0;
	  int ok = 0;
	  new_state = 10;

	  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));

	  A4GL_debug_print_field_opts (sio->currentfield);

#ifdef DEBUG
	  A4GL_debug ("Checking key state.. %d", sio->fcntrl[a].extent);
#endif
	  if (A4GL_has_str_attribute (fprop, FA_S_PICTURE))
	    {
	      has_picture = 1;
	      picture = A4GL_get_str_attribute (fprop, FA_S_PICTURE);
	    }
	  if (sio->mode == MODE_CONSTRUCT)
	    has_picture = 0;



	  if (sio->fcntrl[a].extent >= 0 && sio->fcntrl[a].extent <= 255
	      && ((a_isprint (sio->fcntrl[a].extent) || sio->fcntrl[a].extent == 1 || sio->fcntrl[a].extent == 4)))
	    {
	      int use_dtype;
	      if (sio->mode == MODE_CONSTRUCT)
		{
		  use_dtype = fprop->datatype & DTYPE_MASK;
		}
	      else
		{
		  use_dtype = sio->vars[sio->curr_attrib].dtype & DTYPE_MASK;
		}
#ifdef DEBUG
	      A4GL_debug ("fprop=%p fprop->Flags=%d curcol=%d\n", fprop, fprop->flags,
			  A4GL_get_curr_field_col (sio->currform->form));
#endif

	      if (A4GL_get_curr_field_col (sio->currform->form) == 0 && !has_picture
		  && !A4GL_fprop_flag_get (sio->currentfield, FLAG_MOVED_IN_FIELD))
		{
		  switch (use_dtype)
		    {
		    case DTYPE_SMINT:
		    case DTYPE_INT:
		    case DTYPE_SERIAL:
		    case DTYPE_FLOAT:
		    case DTYPE_DATE:
		    case DTYPE_SMFLOAT:
		    case DTYPE_DECIMAL:
		    case DTYPE_MONEY:
		      A4GL_int_form_driver (sio->currform->form, REQ_CLR_EOF);
		      if (sio->mode == MODE_CONSTRUCT)
			{
			  if (sio->constr[sio->curr_attrib].value)
			    {
			      free (sio->constr[sio->curr_attrib].value);
			      sio->constr[sio->curr_attrib].value = 0;
			    }
			}

#ifdef DEBUG
		      A4GL_debug ("Clear to end of field because of datatype");
#endif
		    }
		}
#ifdef DEBUG
	      A4GL_debug ("SETTING FLAGS ");
#endif

#ifdef DEBUG
	      A4GL_debug ("Flags|=FLAG_FIELD_TOUCHED fpropt=%p", fprop);
#endif
	      A4GL_fprop_flag_set (sio->currentfield, FLAG_FIELD_TOUCHED);



	      if (has_picture)
		{
		  int i;
		  int key;
		  FORM *mform;
		  mform = sio->currform->form;
#ifdef DEBUG
		  A4GL_debug ("curcol");
#endif
		  i = A4GL_get_curr_field_col (mform);
#ifdef DEBUG
		  A4GL_debug ("curcol");
#endif
		  ok = 1;
		  key = sio->fcntrl[a].extent;

		  if (picture[i] == 'A')
		    {
		      if (a4gl_isalpha (key))
			ok = 1;
		      else
			ok = 0;
		    }
		  if (picture[i] == '#')
		    {
		      if (isdigit (key))
			ok = 1;
		      else
			ok = 0;
		    }
		  if (picture[i] == 'X')
		    {
		      ok = 1;
		    }
		  if (picture[i] != 'X' && picture[i] != '#' && picture[i] != 'A')
		    {
		      ok = 0;
		    }

		}
	      else
		{
		  ok = 1;
                 if (A4GL_has_str_attribute (fprop, FA_S_ALLOWEDCHARS) && sio->mode != MODE_CONSTRUCT) {
		  int key;
		  key = sio->fcntrl[a].extent;
                        char *chars = A4GL_get_str_attribute (fprop, FA_S_ALLOWEDCHARS);
                        if (strchr(chars, key)==0) {
                                ok=0;
                        }
                 }
		}


	      if (ok == 1)
		{
		  //int n;
		  char fb[2000];
		  int last_place = 0;
		  int this_place = 0;
		  //FORM *mform;
		  construct_not_added = 0;
		  construct_not_moved = 0;
#ifdef DEBUG
		  A4GL_debug ("Here...\n");
#endif
		  //mform = sio->currform->form;
		  strcpy (fb, field_buffer (sio->currentfield, 0));
		  //A4GL_int_form_driver (sio->currform->form, REQ_VALIDATION);
		  last_place = A4GL_get_curr_field_col (sio->currform->form);

//-- FIXME HERE
		if (A4GL_isyes(acl_getenv("OVERWRITELASTCHAR"))) { 
		  	A4GL_int_form_driver (sio->currform->form, sio->fcntrl[a].extent);
		} else {
		  	A4GL_int_form_driver (sio->currform->form, sio->fcntrl[a].extent);
			// Need some fixup here 
			//
			/*
		  	this_place = A4GL_get_curr_field_col (sio->currform->form);
			A4GL_debug("MJA %d %d %d %c\n", last_place, this_place, A4GL_get_field_width(sio->currentfield), sio->fcntrl[a].extent);
			if (this_place==last_place && false) {
		  		A4GL_mja_set_field_buffer (sio->currentfield, 0,fb);
				A4GL_dobeep();
			}
			*/
		}
		  //A4GL_int_form_driver (sio->currform->form, REQ_VALIDATION);
		  this_place = A4GL_get_curr_field_col (sio->currform->form);

		  if (strcmp (fb, field_buffer (sio->currentfield, 0)) == 0)
		    {		// its the same !
#ifdef DEBUG
		      A4GL_debug ("No difference : %s %s\n", fb, field_buffer (sio->currentfield, 0));
#endif
		      if (sio->fcntrl[a].extent != ' ')
			{
			  construct_not_added = 1;
			}
		    }

		  if (this_place == last_place)
		    {
		      construct_not_moved = 1;
		    }
#ifdef DEBUG
		  A4GL_debug ("Now : %s construct_not_added=%d\n", field_buffer (sio->currentfield, 0), construct_not_added);
#endif
		}


	      if (has_picture && ok)
		{
		  FORM *mform;
		  mform = sio->currform->form;
		  int n;
		  n = A4GL_get_curr_field_col (mform);
#ifdef DEBUG
		  A4GL_debug ("curcol");
#endif
		  if (a_strchr ("A#X", picture[n]) == 0 && picture[n])
		    do_key_move_fc ('R', sio, sio->fcntrl[a].extent, has_picture, picture);
		}

	    }
#ifdef DEBUG
	  A4GL_debug ("Clr because of %d Flag=%d", sio->fcntrl[a].extent, fprop->flags);
#endif


	  //if (fprop->flags&FLAG_FIELD_TOUCHED ||  sio->fcntrl[a].extent==A4GLKEY_RIGHT) { 

	  if (A4GL_fprop_flag_get (sio->currentfield, FLAG_MOVING_TO_FIELD))
	    {
	      // This is the first bit - this key stroke has moved us to this field..
	      A4GL_fprop_flag_clear (sio->currentfield, FLAG_MOVING_TO_FIELD);
	    }
	  else
	    {
	      A4GL_fprop_flag_set (sio->currentfield, FLAG_MOVED_IN_FIELD);
	    }

	  rval = -1;
	}


      if (sio->fcntrl[a].state == 10)
	{
	  struct struct_scr_field *fprop;
	  new_state = 5;

	  rval = -1;


	  if (sio->fcntrl[a].extent >= 28 && sio->fcntrl[a].extent <= 255)
	    {
	      fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
	      if (sio->mode!=MODE_CONSTRUCT && A4GL_has_bool_attribute (fprop, FA_B_AUTONEXT) && !A4GL_has_bool_attribute (fprop, FA_B_WORDWRAP))
		{
		  FORM *curses_form;
		  curses_form = sio->currform->form;

		  if (current_field (curses_form) != sio->currentfield || A4GL_get_curr_field_col (curses_form) == 0)
		    {
		      if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (sio, sio->currentfield))
			{
			  A4GL_add_to_control_stack (sio, FORMCONTROL_EXIT_INPUT_OK, 0, 0, 0, __LINE__);
			  A4GL_add_to_control_stack (sio, FORMCONTROL_AFTER_FIELD, sio->currentfield, 0, 0, __LINE__);
			}
		      else
			{
			int rval;
			  rval=set_current_field (curses_form, sio->currentfield);
	  if (rval != E_OK)
	    {
		char buff[200];
		SPRINTF2(buff,"Unable to set current field[3]... rval=%d errno=%d", rval, errno);
	        A4GL_assertion (1, buff);
	    }
			  A4GL_newMovement (sio, sio->curr_attrib + 1);
			}
		    }

		}
	    }

	}

      if (sio->fcntrl[a].state == 5)
	{
#ifdef DEBUG
	  A4GL_debug ("abort_pressed=%d last_key_code=%d extent=%d", abort_pressed, last_key_code, sio->fcntrl[a].extent);
#endif
	  if (sio->mode == MODE_CONSTRUCT && last_key_code != A4GLKEY_CANCEL)
	    {
	      struct s_form_dets *form;
	      char rbuff[1024];
	      FIELD *xw;
	      int w;
	      FORM *mform;
	      form = sio->currform;
	      mform = form->form;
	      xw = current_field (mform);


	      if (sio->currentfield != xw)
		{
#ifdef DEBUG
		  A4GL_debug ("Wrong current field?");
#endif
		}
	      memset (rbuff, 0, sizeof (rbuff));

	      if (sio->constr[sio->curr_attrib].value)
		{
		  strcpy (rbuff, sio->constr[sio->curr_attrib].value);
#ifdef DEBUG
		  A4GL_debug ("Has construct value '%s'", rbuff);
#endif
		}
	      else
		{
		  strcpy (rbuff, field_buffer (sio->currentfield, 0));
#ifdef DEBUG
		  A4GL_debug ("No construct value - using field buffer : %s", rbuff);
#endif
		}

	      A4GL_trim (rbuff);
	      w = form->fileform->metrics.metrics_val[A4GL_get_metric_for (form, form->currentfield)].w;

#ifdef DEBUG
	      A4GL_debug ("CONSTRUCT - do we need a large window : '%s' gfw=%d strlen=%zu w=%d", rbuff,
			  A4GL_get_field_width (sio->currentfield), strlen (rbuff), w);
#endif

	      if (strlen (rbuff) >= (size_t) w)
		{
		  if (check_for_construct_large_for_key (sio->fcntrl[a].extent))
		    {
		      struct struct_scr_field *fprop;
		      int k;
		      int lm;
		      int this_place;
		      FIELD *cf;
		      char rval[10000];
		      strcpy (m_delims, form->fileform->delim);
#ifdef DEBUG
		      A4GL_debug ("curcol movement 1");
#endif

		      lm = A4GL_get_curr_field_col (mform);
		      set_field_buffer (sio->currentfield, 0, rbuff);

		      while (A4GL_get_curr_field_col (mform) < lm)
			{
			  A4GL_int_form_driver (mform, REQ_NEXT_CHAR);
			  A4GL_int_form_driver (mform, REQ_VALIDATION);
			}
		      cf = sio->currentfield;

		      fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
		      strcpy (rval, "");
		      //A4GL_int_form_driver (mform, REQ_VALIDATION);
		      this_place = mform->curcol + construct_not_moved;
#ifdef DEBUG
		      A4GL_debug ("this_place=%d curcol=%d construct_not_moved=%d", this_place, mform->curcol, construct_not_moved);
#endif
		      k = A4GL_construct_large (rbuff, evt, sio->fcntrl[a].extent, this_place, fprop, rval);
		      construct_not_moved = 0;
		      A4GL_int_form_driver (mform, REQ_BEG_FIELD);
		      A4GL_int_form_driver (mform, REQ_VALIDATION);

		      if (k == A4GLKEY_CANCEL)
			{
			  A4GL_add_to_control_stack (sio, FORMCONTROL_EXIT_INPUT_ABORT, 0, 0, k, __LINE__);
			}
		      else
			{
#ifdef DEBUG
			  A4GL_debug ("A4GL_construct_large returns %s", rval);
#endif
			  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
			  if (A4GL_has_bool_attribute (fprop, FA_B_DOWNSHIFT) && a4gl_isupper (k) && a4gl_isalpha (k))
			    {
			      k = a4gl_tolower (k);
			    }
			  if (A4GL_has_bool_attribute (fprop, FA_B_UPSHIFT) && a4gl_islower (k) && a4gl_isalpha (k))
			    {
			      k = a4gl_toupper (k);
			    }

			  // This isn't right....
			  // the keypress will already have been mostly actioned...
			  if (!a_isprint (k))
			    A4GL_add_to_control_stack (sio, FORMCONTROL_KEY_PRESS, 0, 0, k, __LINE__);

			  // Do we already have an extended value ? 
			  if (sio->constr[sio->curr_attrib].value)
			    {
			      // get rid...
			      free (sio->constr[sio->curr_attrib].value);
			      sio->constr[sio->curr_attrib].value = 0;
			    }

			  if (strlen (rval) >= (size_t) w)
			    {
#ifdef DEBUG
			      A4GL_debug ("Its too long for a normal buffer - setting value");
#endif
			      // Its too long for a normal buffer...
			      sio->constr[sio->curr_attrib].value = strdup (rval);
			      A4GL_mja_set_field_buffer (sio->currentfield, 0, rval);
			    }
			  else
			    {
#ifdef DEBUG
			      A4GL_debug ("It fits into normal buffer - using that %s", rbuff);
#endif
			      // It fits in a normal buffer...
			      A4GL_mja_set_field_buffer (sio->currentfield, 0, rval);
			    }
			}
		      sio->currentfield = cf;
		    }
		}
	      else
		{
		  if (sio->constr[sio->curr_attrib].value)
		    {
		      // get rid...
		      free (sio->constr[sio->curr_attrib].value);
		      sio->constr[sio->curr_attrib].value = 0;
		    }
		}
	    }
	  new_state = 2;
	  rval = -1;
	}


      if (sio->fcntrl[a].state == 2)
	{
	  if (sio->mode == MODE_CONSTRUCT)
	    {
	      if (sio->constr[sio->curr_attrib].value)
		{
#ifdef DEBUG
		  A4GL_debug ("Field now : %s Extended value : %s", field_buffer (sio->currentfield, 0),
			      sio->constr[sio->curr_attrib].value);
#endif
		}
	      else
		{
#ifdef DEBUG
		  A4GL_debug ("Field now : %s", field_buffer (sio->currentfield, 0));
#endif
		}
	    }
	  else
	    {
#ifdef DEBUG
	      A4GL_debug ("Field now : %s", field_buffer (sio->currentfield, 0));
#endif
	    }
	  rval = -1;
	  new_state = 0;
	}





    }


  if (sio->fcntrl[a].op == FORMCONTROL_BEFORE_FIELD)
    {
      struct struct_scr_field *fprop;
      int attr;
#ifdef DEBUG
      A4GL_debug ("FORM_BEFORE_FIELD - state=%d fieldname=%s", sio->fcntrl[a].state, sio->fcntrl[a].field_name);
#endif
      if (sio->fcntrl[a].state == 99)
	{
	  new_state = 50;
	  ptr_movement = (struct s_movement *) sio->fcntrl[a].parameter;
	  sio->curr_attrib = ptr_movement->attrib_no;


	  last_field_name = sio->fcntrl[a].field_name;
	  A4GL_set_infield_from_parameter ((long) sio->field_list[sio->curr_attrib]);
#ifdef DEBUG
	  A4GL_debug ("Setting rval to A4GL_EVENT_BEFORE_FIELD_1");
#endif
	  rval = A4GL_EVENT_BEFORE_FIELD_1;
	  acl_free ((struct s_movement *) sio->fcntrl[a].parameter);
	  sio->fcntrl[a].parameter = 0;
	}

      if (sio->fcntrl[a].state == 50)
	{
	  int rval;
	  sio->currentfield = sio->field_list[sio->curr_attrib];
#ifdef DEBUG
	  A4GL_debug_print_field_opts (sio->currentfield);
#endif
	  rval = set_current_field (sio->currform->form, sio->currentfield);
	  if (rval != E_OK)
	    {
		char buff[200];
		SPRINTF2(buff,"Unable to set current field... rval=%d errno=%d", rval, errno);
	        A4GL_assertion (1, buff);
	    }
	  sio->currform->currentfield = sio->currentfield;
	  A4GL_mja_pos_form_cursor (sio->currform->form);
#ifdef DEBUG
	  A4GL_debug ("Processed after users 'BEFORE FIELD'");
#endif
	  A4GL_mja_pos_form_cursor (sio->currform->form);
	  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));

	if (sio->current_field_display) {
	  attr = A4GL_determine_attribute (FGL_CMD_INPUT, sio->current_field_display, fprop, field_buffer (sio->currentfield, 0),-1);
	} else {
	  attr = A4GL_determine_attribute (FGL_CMD_INPUT, sio->attrib, fprop, field_buffer (sio->currentfield, 0),-1);
	}

	  if (attr != 0)
	    {
#ifdef DEBUG
	      A4GL_debug ("ATTR!=0");
#endif
	      A4GL_set_field_attr_with_attr (sio->currentfield, attr, FGL_CMD_INPUT);
	    }
	  else
	    {
#ifdef DEBUG
	      A4GL_debug ("ATTR==0");
#endif
	    }

	  if (sio->mode != MODE_CONSTRUCT)
	    {
	      char *picture = 0;
	      int has_picture = 0;
	      if (A4GL_has_str_attribute (fprop, FA_S_PICTURE))
		{
		  char *ptr;
		  int a;
		  int w;

		  A4GL_set_init_value (sio->currentfield,
				       sio->vars[sio->curr_attrib].ptr,
				       sio->vars[sio->curr_attrib].dtype + ENCODE_SIZE (sio->vars[sio->curr_attrib].size),
				       sio->vars[sio->curr_attrib].dtype + ENCODE_SIZE (sio->vars[sio->curr_attrib].size));

#ifdef DEBUG
		  A4GL_debug ("Set value to '%s'", field_buffer (sio->currentfield, 0));
#endif
		  w = A4GL_get_field_width (sio->currentfield);
		  has_picture = 1;
		  picture = A4GL_get_str_attribute (fprop, FA_S_PICTURE);
		  ptr = acl_malloc2 (w + 1);

		  strcpy (ptr, field_buffer (sio->currentfield, 0));
		  ptr[w] = 0;

		  for (a = 0; a < (int)(strlen (picture)); a++)
		    {
		      if (a > w)
			break;

		      if (picture[a] == 'A')
			{
			  if (!a4gl_isalpha ((int) ptr[a]))
			    ptr[a] = ' ';
			  continue;
			}

		      if (picture[a] == '#')
			{
			  if (!isdigit ((int) ptr[a]))
			    ptr[a] = ' ';
			  continue;
			}
		      if (picture[a] == 'X')
			{
			  if (ptr[a] == 0)
			    ptr[a] = ' ';
			  continue;
			}

		      ptr[a] = picture[a];
		    }

		  A4GL_set_init_value (sio->currentfield, ptr, 0, 0);
		  if (picture[0] != '9' && picture[0] != '#' && picture[0] != 'X')
		    {
		      if (strchr (&picture[1], '9') || strchr (&picture[1], '#') || strchr (&picture[1], 'X'))
			{
			  // Theres no point in moving across if theres
			  // nothing to move to
			  do_key_move_fc ('R', sio, 0, 1, picture);
			}
		    }

#ifdef DEBUG
		  A4GL_debug ("XYX Set field : %s", ptr);
#endif
		  acl_free (ptr);
		}
	      else
		{
		  A4GL_set_init_value (sio->currentfield,
				       sio->vars[sio->curr_attrib].ptr,
				       sio->vars[sio->curr_attrib].dtype + ENCODE_SIZE (sio->vars[sio->curr_attrib].size),
				       sio->vars[sio->curr_attrib].dtype + ENCODE_SIZE (sio->vars[sio->curr_attrib].size));
		}

	      if (has_picture)
		{
		  A4GL_int_form_driver (sio->currform->form, REQ_OVL_MODE);	// Always in overwrite mode in a picture...
		}


	    }

	  A4GL_comments (fprop);

#ifdef DEBUG
	  A4GL_debug ("Clear field touched");
#endif
	  A4GL_fprop_flag_clear (sio->currentfield, FLAG_MOVED_IN_FIELD);
	  A4GL_fprop_flag_set (sio->currentfield, FLAG_MOVING_TO_FIELD);
	  //fprop->flags-=(fprop->flags&FLAG_MOVED_IN_FIELD);
	  //fprop->flags|=FLAG_MOVING_TO_FIELD;

#ifdef DEBUG
	  A4GL_debug ("Clear Flags : %d (%p)", fprop->flags, fprop);
#endif
	  new_state = 0;
#ifdef DEBUG
	  A4GL_debug ("Setting rval to -1");
#endif
	}



    }


  if (sio->fcntrl[a].op == FORMCONTROL_AFTER_FIELD)
    {

      int ffc_rval;

#ifdef DEBUG
      A4GL_debug ("AFTER FIELD - mode=%d (construct=%d)", sio->mode, MODE_CONSTRUCT);
#endif

      if (sio->mode != MODE_CONSTRUCT)
	ffc_rval = A4GL_form_field_chk (sio, -1);
      else
	{
	  int daf;
	  ffc_rval = A4GL_form_field_constr (sio, -1);
	  daf = A4GL_do_after_field (sio->currentfield, sio);
	  if (!daf)
	    ffc_rval = -4;
	}


#ifdef DEBUG
      A4GL_debug ("form_Field_chk returns %d\n", ffc_rval);
#endif

      if (ffc_rval != -4)
	{
	  new_state = 0;
	  //fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
	  if (sio->mode != MODE_CONSTRUCT)
	    {
		//
		if (!copyCurrentFieldDataToVariable(sio,1)) {
			return -1;
		}
	    }
      if (sio->current_field_display) {
          int attr;
      	  struct struct_scr_field *fprop;
	  fprop = (struct struct_scr_field *) (field_userptr (sio->currentfield));
	  attr = A4GL_determine_attribute (FGL_CMD_INPUT, sio->attrib, fprop, field_buffer (sio->currentfield, 0),-1);
	  A4GL_set_field_attr_with_attr (sio->currentfield, attr, FGL_CMD_INPUT);
      }

	  A4GL_set_infield_from_parameter ((long) sio->currentfield);
	  last_field_name = sio->fcntrl[a].field_name;

	  rval = A4GL_EVENT_AFTER_FIELD_1;
	}
      else
	{
	  if (A4GL_isyes (acl_getenv ("FIRSTCOL_ONERR_INCL")))
	    {
	      A4GL_int_form_driver (sio->currform->form, REQ_BEG_FIELD);
	    }

	  A4GL_init_control_stack (sio, 0);
	  return -1;
	}
    }



  if (new_state != 0 && sio->fcntrl[a].op != 0)
    {
      if (sio->fcntrl[a].state == new_state)
	{
#ifdef DEBUG
	  A4GL_debug ("internal error - state=%d op=%d (%s) @ %d", new_state, sio->fcntrl[a].op, ops[sio->fcntrl[a].op], a);
#endif
	  A4GL_exitwith ("Internal error - no change in state ");
	  return -1;
	}
#ifdef DEBUG
      A4GL_debug ("Setting input control state to %d", new_state);
#endif
      sio->fcntrl[a].state = new_state;
    }
  else
    {
#ifdef DEBUG
      A4GL_debug ("Popping type %d (%s) off control stack @ %d", sio->fcntrl[a].op, ops[sio->fcntrl[a].op], a);
#endif
      sio->fcntrl_cnt--;
      if (sio->fcntrl[a].parameter)
	{
	  acl_free (sio->fcntrl[a].parameter);
	}
    }
#ifdef DEBUG
  A4GL_debug ("Returning %d\n", rval);
#endif
  return rval;
}

static int
process_control_stack (struct s_screenio *sio, struct aclfgl_event_list *evt)
{
  int rval;
  rval = process_control_stack_internal (sio, evt);
#ifdef DEBUG
  A4GL_debug ("Got rval as : %d", rval);
#endif
  switch (rval)
    {
    case A4GL_EVENT_BEFORE_FIELD_1:
      if (A4GL_has_event_for_field (A4GL_EVENT_BEFORE_FIELD, last_field_name, evt))
	{
	  return A4GL_has_event_for_field (A4GL_EVENT_BEFORE_FIELD, last_field_name, evt);
	}
      rval = -1;
      break;
    case A4GL_EVENT_AFTER_FIELD_1:
      if (A4GL_has_event_for_field (A4GL_EVENT_AFTER_FIELD, last_field_name, evt))
	{
	  return A4GL_has_event_for_field (A4GL_EVENT_AFTER_FIELD, last_field_name, evt);
	}
      rval = -1;
      break;
    case A4GL_EVENT_KEY_PRESS:
      if (A4GL_has_event_for_keypress (last_key_code, evt))
	{
	  sio->processed_onkey = 0;
	  return A4GL_has_event_for_keypress (last_key_code, evt);
	}
      rval = A4GL_check_event_list_for_special_key (evt, last_key_code);
      if (rval != 0)
	{
	  sio->processed_onkey = 0;
	  return rval;
	}
      rval = -1;
      break;
    case A4GL_EVENT_BEFORE_INP:
      if (A4GL_has_event (A4GL_EVENT_BEFORE_INP, evt))
	return A4GL_has_event (A4GL_EVENT_BEFORE_INP, evt);
      rval = -1;
      break;
    case A4GL_EVENT_AFTER_INP:
      if (A4GL_has_event (A4GL_EVENT_AFTER_INP, evt))
	return A4GL_has_event (A4GL_EVENT_AFTER_INP, evt);
      rval = -1;
      break;

    case A4GL_EVENT_ANYKEY_PRESS:
      if (A4GL_has_event (A4GL_EVENT_ANYKEY_PRESS, evt))
	return A4GL_has_event (A4GL_EVENT_ANYKEY_PRESS, evt);
      rval = -1;
      break;
    case A4GL_EVENT_AFTER_INP_CLEAN:
      if (A4GL_has_event (A4GL_EVENT_AFTER_INP_CLEAN, evt))
	return A4GL_has_event (A4GL_EVENT_AFTER_INP_CLEAN, evt);
      rval = -1;
      break;

    }
  if (rval >= 0 || rval == -1)
    return -1;


#ifdef DEBUG
  A4GL_debug ("Code : %d\n", rval);
#endif
  A4GL_exitwith ("Unhandled code...");
  exit (1);
}

int
UILIB_A4GL_req_field_input (void *sv, char type, va_list * ap)
{
  struct s_screenio *s;
/* fieldname + = next - = previous */
  int a;
  FIELD **ptr;
  s = sv;



  if (type == '+')
    {				// Next field next
      A4GL_init_control_stack (s, 0);
      s->currform->currentfield = 0;
      A4GL_newMovement (s, s->curr_attrib + 1);
      return 1;
    }

  if (type == '-')
    {				// Next field previous
      A4GL_init_control_stack (s, 0);
      s->currform->currentfield = 0;
	
	if (s->curr_attrib==0)  {
		// We're on the first field and they want an NEXT FIELD PREVIOUS....
		int nextfield=s->nfields;
  		while (1) {
			FIELD *next_field;
			struct struct_scr_field *f;
	  		next_field = s->field_list[nextfield];
	  		f = (struct struct_scr_field *) (field_userptr (next_field));

			// Find the first editable field ...
			if (!A4GL_field_is_noentry ((s->mode == MODE_CONSTRUCT), f) || (f->datatype == DTYPE_SERIAL && s->mode != MODE_CONSTRUCT)) {
				break;
			}
			nextfield--;
			if (nextfield==0) break; // Looped all the way..
		}

      		A4GL_newMovement (s, nextfield);
	} else {
      		A4GL_newMovement (s, s->curr_attrib - 1);
	}
      return 1;
    }

  if (type == '0')
    {				// Next field 'current' - used internally
      A4GL_init_control_stack (s, 0);
      return 1;
    }


#ifdef DEBUG
  A4GL_debug ("req_field");
#endif


  for (a = 0; a <= s->nfields; a++)
    {
      struct struct_scr_field *fprop;
      fprop = (struct struct_scr_field *) (field_userptr (s->field_list[a]));
      if (fprop)
	{
#ifdef DEBUG
	  A4GL_debug ("%s %s\n", fprop->tabname, fprop->colname);
#endif
	}
    }

  a = A4GL_gen_field_list (&ptr, s->currform, 1, ap, 0);

  if (a >= 0)
    {
      for (a = 0; a <= s->nfields; a++)
	{

	  if (s->field_list[a] == ptr[0])
	    {
	      A4GL_init_control_stack (s, 0);
	      // How risky is this ?
	      s->currform->currentfield = 0;
	      A4GL_newMovement (s, a);
	      free (ptr);
	      return 1;
	    }
	}

      /* if we get to here - it wasn't found explicitly.. */
      /* this could be because we're in an subscript of a screen array */
      for (a = 0; a <= s->nfields; a++)
	{
	  struct struct_scr_field *fprop;
	  fprop = (struct struct_scr_field *) (field_userptr (ptr[0]));
	  if (A4GL_field_name_match ((FIELD *) s->field_list[a], fprop->colname))
	    {
	      // I think they mean this one...
	      A4GL_init_control_stack (s, 0);
	      // How risky is this ?
	      s->currform->currentfield = 0;
	      A4GL_newMovement (s, a);
	      free (ptr);
	      return 1;

	    }
	}



      free (ptr);
      A4GL_exitwith ("Field not found");
      return 0;
    }
  else
    {
      A4GL_exitwith ("Field not found");
      return 0;
    }
}




int
UILIB_A4GL_form_loop_v2 (void *vs, int init, void *vevt)
{
  int a;
  int cnt;
  struct s_screenio *s;
  s = vs;
  a = -1;
  if (s->mode == MODE_CONSTRUCT)
    {
      if (init)
	{
	  for (cnt = 0; cnt <= s->nfields; cnt++)
	    {
	      s->constr[cnt].fldbuf = 0;
	    }
	}
      else
	{
	  for (cnt = 0; cnt <= s->nfields; cnt++)
	    {
	      if (s->constr[cnt].fldbuf == 0)
		continue;
	      if (strcmp (s->constr[cnt].fldbuf, field_buffer (s->field_list[cnt], 0)) != 0)
		{		// They've change the field buffer..
		  if (s->constr[cnt].value)
		    {
		      free (s->constr[cnt].value);
		      s->constr[cnt].value = 0;
		    }
		}
	      free (s->constr[cnt].fldbuf);
	    }
	}
    }

  while (1)
    {

      if (A4GL_isyes (acl_getenv ("RESETARRVARS")))
	{			/* Fixup for Pavel Navrkal */
	  A4GL_set_arr_curr (1);
	  A4GL_set_scr_line (1);
	}

      a = internal_A4GL_form_loop_v2 (vs, init, vevt);
      if (init || a != -1)
	break;
    }

  if (s->mode == MODE_CONSTRUCT)
    {
      for (cnt = 0; cnt <= s->nfields; cnt++)
	{
	  s->constr[cnt].fldbuf = strdup (field_buffer (s->field_list[cnt], 0));
	}
    }
  return a;
}


/**
 * 4GL CALL
 * @todo Describe function
 */
static int
internal_A4GL_form_loop_v2 (void *vs, int init, void *vevt)
{
  struct s_form_dets *form;
  struct aclfgl_event_list *evt;
  int a;
  struct s_screenio *s;
  struct struct_scr_field *fprop;
  struct struct_metrics *metrics;
  FORM *mform;
  int blk;
  evt = vevt;
  s = vs;
  if (init == 1)
    {
#ifdef DEBUG
      A4GL_debug ("------------------------------------------------------");
#endif
      s->currform->currentfield = 0;
      abort_pressed = 0;
    }
  form = s->currform;
  A4GL_set_abort (0);
#ifdef DEBUG
  A4GL_debug ("form_loop0..  currentfield=%p ZZFIELD status = %d", form->currentfield, field_status (form->currentfield));
#endif

  if (form != UILIB_A4GL_get_curr_form (0))
    {

      A4GL_make_window_with_this_form_current (form);
    }

  if (form != UILIB_A4GL_get_curr_form (0))
    {
      A4GL_exitwith ("Input form is not the current form!");
      return 0;
    }

  mform = form->form;






  A4GL_mja_wrefresh (currwin);

  if (init)
    {
      A4GL_init_control_stack (s, 1);
      s->curr_attrib = 0;
      s->currentfield = 0;
      A4GL_newMovement (s, 0);
      A4GL_clr_evt_timeouts (evt);
      A4GL_add_to_control_stack (s, FORMCONTROL_BEFORE_INPUT, 0, 0, 0, __LINE__);
    }

  if (A4GL_has_something_on_control_stack (s))
    {
      int rval;
      rval = process_control_stack (s, evt);

#ifdef DEBUG
      A4GL_debug ("Control stack - he say %d", rval);
#endif
      return rval;
    }



  fprop = (struct struct_scr_field *) field_userptr (current_field (mform));
  metrics = &form->fileform->metrics.metrics_val[A4GL_get_curr_metric (form)];

  if (metrics && (long) metrics != -1)
    {
      set_form_page (mform, metrics->scr - 1);
    }

  A4GL_mja_set_current_field (mform, form->currentfield);
  A4GL_mja_pos_form_cursor (mform);

  while (1)
    {

      blk = A4GL_has_evt_timeout (evt);
      if (blk)
	{
	  return blk;
	}


      // cc 2004.09.14 fprop may have been changed, always read it again
      fprop = (struct struct_scr_field *) field_userptr (current_field (mform));
// Wait for a key..


      a = A4GL_getch_win ();
      if (abort_pressed)
	{
	  a = A4GLKEY_INTERRUPT;
	}



      if (a != 0 && a != -1)
	{
	  A4GL_evt_not_idle (evt);
	  break;
	}

      if (abort_pressed)
	{
	  A4GL_evt_not_idle (evt);
	  a = A4GLKEY_INTERRUPT;
	  break;
	}
    }


  if (a != 0)
    {
      s->processed_onkey = a;
      A4GL_set_last_key (a);
#ifdef DEBUG
      A4GL_debug ("Current fields options : ");
#endif
      A4GL_debug_print_field_opts (form->currentfield);
#ifdef DEBUG
      A4GL_debug ("setting last key : %d", a);
#endif
      A4GL_set_last_key (a);
#ifdef DEBUG
      A4GL_debug ("set : %d", a);
#endif
      A4GL_clr_error_nobox ("A4GL_form_loop");


#ifdef DEBUG
      A4GL_debug ("form_loop1..  currentfield=%p ZZFIELD status = %d", form->currentfield, field_status (form->currentfield));
#endif

// Process the key..


#ifdef DEBUG
      A4GL_debug ("process");
#endif
      if (fprop != 0)
	{
#ifdef DEBUG
	  A4GL_debug ("Downshift?");
#endif
	  if (A4GL_has_bool_attribute (fprop, FA_B_DOWNSHIFT) && a4gl_isupper (a) && a4gl_isalpha (a))
	    {
	      a = a4gl_tolower (a);
	    }
#ifdef DEBUG
	  A4GL_debug ("Upshift ?");
#endif
	  if (A4GL_has_bool_attribute (fprop, FA_B_UPSHIFT) && a4gl_islower (a) && a4gl_isalpha (a))
	    {
	      a = a4gl_toupper (a);
	    }
	}



#ifdef DEBUG
      A4GL_debug ("Got a key press - %d\n", a);
#endif
      if (a)
	{
	  A4GL_add_to_control_stack (s, FORMCONTROL_KEY_PRESS, 0, 0, a, __LINE__);
	}
    }
  return -1;
}




static void
do_key_move_fc (char lr, struct s_screenio *s, int some_a, int has_picture, char *picture)
{
  int at_last = 0;
  int at_first = 0;
  FIELD *f;
  FORM *mform;
  mform = s->currform->form;
  f = s->currentfield;

#ifdef DEBUG
  A4GL_debug ("curcol");
#endif
  if (A4GL_get_curr_field_col (mform) == 0)
    {
      at_first = 1;
    }

#ifdef DEBUG
  A4GL_debug ("curcol");
#endif
  if (mform->curcol == A4GL_get_field_width (current_field (mform)) - 1)

    {
      at_last = 1;
#ifdef DEBUG
      A4GL_debug ("AT LAST..... XYXYXY");
#endif
    }

  if (lr == 'L')
    {
      if (at_first)
	{
	  //A4GL_newMovement (s, s->curr_attrib - 1);       //  go to previous field
	  A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'L'));
	  return;

	}
      else
	{
	  A4GL_int_form_driver (mform, REQ_PREV_CHAR);	// go to previous character
	}
    }

  if (lr == 'R')
    {
      if (at_last)
	{			// Acts like KEY_DOWN at last position in the field
#ifdef DEBUG
	  A4GL_debug ("AT LAST");
#endif
	  if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (s, f))
	    {
#ifdef DEBUG
	      A4GL_debug ("AT LAST <-----------------------------------------");
#endif
	      A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, some_a, __LINE__);
	      A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
	      return;
	    }
	  else
	    {
	      //getNextAttribute(
	      A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'R'));
	      return;
	    }
	}
      else
	{
	  A4GL_int_form_driver (mform, REQ_NEXT_CHAR);
	}
    }
  A4GL_int_form_driver (s->currform->form, REQ_VALIDATION);


  if (has_picture)
    {
      int newpos;
      FORM *mform;
      mform = s->currform->form;
      newpos = A4GL_get_curr_field_col (mform);
#ifdef DEBUG
      A4GL_debug ("curcol");
#endif
      if (a_strchr ("A#X", picture[newpos]))
	return;
      do_key_move_fc (lr, s, some_a, has_picture, picture);
    }
  return;

}

/**
 *
 * @todo Describe function
 */
int
A4GL_proc_key_input (int a, FORM * mform, struct s_screenio *s)
{
  FIELD *f;
  struct s_form_attr *form;
  struct struct_scr_field *fprop;
  struct s_form_dets *fd;
  int has_picture = 0;
  char *picture = 0;
  int isWordWrap = 0;

  int isBlob = 0;

  //int at_first = 0;
  //int at_last = 0;

#ifdef DEBUG
  A4GL_debug ("curcol");
#endif
  if (A4GL_get_curr_field_col (mform) == 0)
    {
      //at_first = 1;
    }

#ifdef DEBUG
  A4GL_debug ("curcol");
#endif
  if (A4GL_get_curr_field_col (mform) == A4GL_get_field_width (current_field (mform)) - 1)
    {
#ifdef DEBUG
      A4GL_debug ("AT LAST");
#endif
      //at_last = 1;
    }

  fd = A4GL_getfromform (mform);
  form = &fd->form_details;
  do_input_nowrap = 0;

  f = current_field (mform);
  fprop = (struct struct_scr_field *) (field_userptr (f));
#ifdef DEBUG
  A4GL_debug ("proc_key .... %d", a);
#endif
#ifdef DEBUG
  A4GL_debug ("Current field=%p\n", f);
#endif

  if (fprop->datatype == DTYPE_BYTE || fprop->datatype == DTYPE_TEXT)
    {
      isBlob = 1;
    }

  if (a != 10)
    {
#ifdef DEBUG
      A4GL_debug ("Getting fprop");
#endif
#ifdef DEBUG
      A4GL_debug ("fprop=%p\n", fprop);
#endif

      if (fprop != 0)
	{


	  if (A4GL_has_str_attribute (fprop, FA_S_PICTURE))
	    {
	      has_picture = 1;
	      picture = A4GL_get_str_attribute (fprop, FA_S_PICTURE);
	    }
	  if (s->mode == MODE_CONSTRUCT)
	    has_picture = 0;	/* We don't use the picture in a construct... */


#ifdef DEBUG
	  A4GL_debug ("Downshift?");
#endif
	  if (A4GL_has_bool_attribute (fprop, FA_B_DOWNSHIFT) && a4gl_isupper (a) && a4gl_isalpha (a))
	    {
	      a = a4gl_tolower (a);
	    }
#ifdef DEBUG
	  A4GL_debug ("Upshift ?");
#endif
	  if (A4GL_has_bool_attribute (fprop, FA_B_UPSHIFT))
	    {
	      int x_islower = 0;
	      int x_isalpha = 0;
	      x_islower = a4gl_islower (a);
	      x_isalpha = a4gl_isalpha (a);
	      if (x_islower && x_isalpha)
		{
		  a = a4gl_toupper (a);
		}
	    }
	}

    }

  if (isBlob)
    {
      char buff[1024];
      char filename[2000] = "blah";
      int reloadblob = 0;
      struct fgl_int_loc *blob;

      blob = s->vars[s->curr_attrib].ptr;
      if (blob->where != 'F' && blob->where != 'M')
	{
	  A4GL_exitwith ("Blob not located");
	  return 0;
	}

      if (blob->where != 'F')
	{
	  FILE *fwr;
	  A4GL_tmpnam (filename);
	  fwr = fopen (filename, "w");
	  fwrite (blob->ptr, blob->memsize, 1, fwr);
	  fclose (fwr);
	  reloadblob = 1;
	}
      else
	{
	  strcpy (filename, blob->filename);
	}

      if (a == '!')
	{
	  char *program = 0;
	  // start program...
	  if (A4GL_has_str_attribute (fprop, FA_S_PROGRAM))
	    {
	      program = A4GL_get_str_attribute (fprop, FA_S_PROGRAM);
	    }
	  if (program == 0)
	    program = "vi";
	  if (strstr (program, "%s"))
	    {
	      SPRINTF1 (buff, program, filename);
	    }
	  else
	    {
	      SPRINTF2 (buff, "%s %s", program, filename);
	    }
	  UILIB_A4GL_gotolinemode ();
	  system (buff);
	  A4GL_chkwin ();
	  if (reloadblob)
	    {
	      int fl;
	      FILE *fre;
	      fre = fopen (filename, "r");
	      free (blob->ptr);
	      blob->ptr = 0;
	      fseek (fre, 0, SEEK_END);
	      fl = ftell (fre);
	      rewind (fre);
	      blob->ptr = malloc (fl + 1);
	      blob->memsize = fl;
	      fread (blob->ptr, 1, fl, fre);
	      unlink (filename);
	      //blob->ptr[fl]=0;
	      //ptr->isnull='N';
	    }
	  blob->isnull = 'N';
	  return 0;
	}
      else
	{
	  if (a >= 32 && a < 255)
	    {
	      A4GL_error_nobox (acl_getenv ("FIELD_BLOB_PLING_MSG"), 0);
	      return 0;
	    }
	}
    }

  if (A4GL_is_special_key (a, A4GLKEY_ACCEPT))
    {
      A4GL_set_last_key (A4GLKEY_ACCEPT);
#ifdef DEBUG
      A4GL_debug ("ACCEPT - EXIT_INPUT_OK\n");
#endif
      A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, a, __LINE__);
      A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
      return -1;
    }



  if (A4GL_has_bool_attribute (fprop, FA_B_WORDWRAP))
    {
      if (isBlob)
	isWordWrap = 0;
      else
	isWordWrap = 1;
    }

  switch (a)
    {
    case 18:
      clearok (curscr, 1);
      A4GL_mja_refresh ();
      break;

    case A4GLKEY_INTERRUPT:
      A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_ABORT, 0, 0, a, __LINE__);
      break;



    case 127:
    case 8:
    case A4GLKEY_DL:
    case A4GLKEY_BACKSPACE:
      if (!isBlob)
	{
	  if (!has_picture)
	    {
	      A4GL_int_form_driver (mform, REQ_DEL_PREV);
#ifdef DEBUG
	      A4GL_debug ("Flags|=FLAG_FIELD_TOUCHED");
#endif
	      A4GL_fprop_flag_set (f, FLAG_FIELD_TOUCHED);	// Set the field status flag
	    }
	  else
	    {			// Just like A4GLKEY_LEFT.....
	      do_key_move_fc ('L', s, a, has_picture, picture);
	    }
	}
      break;

    case A4GLKEY_DC:
    case 24:
      if (!isBlob)
	{
	  if (!has_picture)
	    {
  		if (A4GL_has_bool_attribute (fprop, FA_B_WANTRETURNS) && isWordWrap) {
			 int pos;
			 pos=A4GL_get_curr_field_col(mform);
			 A4GL_debug("FIeld Buffer : col=%d row=%d %s", pos, mform->currow, field_buffer (f, 0));
			int a;
			int w;
			int spacesToDelete=0;
			char *fld;
			fld=field_buffer(f,0);
			int hasAfters=0;
			w=A4GL_get_field_width_w(f,0);
			for (a=pos;a<w;a++) {
				int b;
				b=(mform->currow*w)+a;
				if (fld[b]!=' ') {
					hasAfters=1;
				}
				spacesToDelete++;
			}

			if (hasAfters) {
			    	A4GL_int_form_driver (mform, REQ_DEL_CHAR);
			} else {
				int cline;
				char buff1[20000];
				strcpy(buff1,fld);
				cline=mform->currow;
				while (spacesToDelete) {
					char buff2[20000];
					strcpy(buff2,  removeCharAt(buff1,(mform->currow*w)+pos));
					strcpy(buff1,buff2);
					spacesToDelete--;
				}
				//strcpy(fld,buff1);
				set_field_buffer(f,0, buff1);
				A4GL_debug("Setting field buffer to : %s", buff1);
	      			while (mform->currow < cline)
				{
		  			A4GL_int_form_driver (mform, REQ_NEXT_LINE);
				}
	      			while (mform->curcol < pos)
				{
		  			A4GL_int_form_driver (mform, REQ_NEXT_CHAR);
				}
			}
		
		} else {
	      		A4GL_int_form_driver (mform, REQ_DEL_CHAR);
		}
#ifdef DEBUG
	      A4GL_debug ("Flags|=FLAG_FIELD_TOUCHED");
#endif
	      A4GL_fprop_flag_set (f, FLAG_FIELD_TOUCHED);	// Set the field status flag
	    }
	  else
	    {
	      A4GL_error_nobox (acl_getenv ("FIELD_PICTURE_MSG"), 0);
	    }
	}
      break;

    case A4GLKEY_SHTAB:
    case A4GLKEY_UP:
      if (isWordWrap)
	{
	  int cHeight;
	  //int curPos;
	  int r;
	  cHeight = mform->currow;
	  r = A4GL_get_curr_field_col (mform);
	  if (cHeight > 0)
	    {
	      A4GL_int_form_driver (mform, REQ_PREV_LINE);
	      while (mform->curcol < r)
		{
		  A4GL_int_form_driver (mform, REQ_NEXT_CHAR);
		}
	      break;
	    }
	}
#ifdef DEBUG
      A4GL_debug ("MJA Try to move to previous field : %d\n", s->curr_attrib - 1);
#endif
      //A4GL_newMovement (s, s->curr_attrib - 1);
      A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'U'));
      break;

    case 2:
#ifdef DEBUG
      A4GL_debug ("FIELD OPTS : ");
#endif
      A4GL_debug_print_field_opts (s->currentfield);
      break;






    case '\t':
      if (isWordWrap)
	{
	  // strange handling...
	  int w;
	  int r;
	  int cnt;
	  int cHeight;
	  w = A4GL_get_field_width_w (f, 0);

	  r = A4GL_get_curr_field_col (mform) + 1;
	  while (r % 8 != 0)
	    r++;
	  cHeight = mform->currow;
	  if (r > w)
	    {
	      int fieldHeight;
	      fieldHeight = A4GL_get_field_height (f);
#ifdef DEBUG
	      A4GL_debug ("fieldHeight=%d cHeight=%d", fieldHeight, cHeight);
#endif
	      if (cHeight + 1 < fieldHeight)
		{
		  A4GL_int_form_driver (mform, REQ_NEXT_LINE);
		}
	      else
		{
		  if (A4GL_isyes (acl_getenv ("WAITENDOFWORDWRAP")))
		    {
		      r = w - 1;
		      for (cnt = A4GL_get_curr_field_col (mform); cnt < r; cnt++)
			{
			  do_key_move_fc ('R', s, a, has_picture, picture);
			}
		    }
		  else
		    {
		      if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (s, f))
			{
			  A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, a, __LINE__);
			  A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
			  return 0;
			}
#ifdef DEBUG
		      A4GL_debug ("MJA Try to move to next field : %d\n", s->curr_attrib + 1);
#endif


		      A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'R'));
		    }
		}
	    }
	  else
	    {
	      for (cnt = A4GL_get_curr_field_col (mform); cnt < r; cnt++)
		{
		  do_key_move_fc ('R', s, a, has_picture, picture);
		}
	    }
	  break;

	}
      else
	{
	  // Exactly the same as 13 or 10 
	  if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (s, f))
	    {
#ifdef DEBUG
	      A4GL_debug ("ACCEPT - EXIT_INPUT_OK\n");
#endif
	      A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, a, __LINE__);
	      A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
	      return 0;
	    }
#ifdef DEBUG
	  A4GL_debug ("MJA Try to move to next field : %d\n", s->curr_attrib + 1);
#endif
	  //A4GL_newMovement (s, s->curr_attrib + 1);
	  A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'R'));
	}
      break;


    case 13:
  if (A4GL_has_bool_attribute (fprop, FA_B_WANTRETURNS) && isWordWrap) {
		// Insert a new line instead...
	  int oldmode=form->insmode;
	  if (!form->insmode) {
	  	A4GL_int_form_driver (mform, REQ_INS_MODE);
	  }
	  A4GL_int_form_driver (mform, REQ_NEW_LINE);
	  if (oldmode!=REQ_INS_MODE) {
	  	A4GL_int_form_driver (mform, REQ_OVL_MODE);
	  }
	} else {
      if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (s, f))
	{
#ifdef DEBUG
	  A4GL_debug ("ACCEPT - EXIT_INPUT_OK\n");
#endif
	  A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, a, __LINE__);
	  A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
	  return 0;
	}
#ifdef DEBUG
      A4GL_debug ("MJA Try to move to next field : %d\n", s->curr_attrib + 1);
#endif
      //A4GL_newMovement (s, s->curr_attrib + 1);
      A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'R'));
	}
      break;


    case 10:
      if (isWordWrap)
	{
	  A4GL_int_form_driver (mform, REQ_INS_MODE);
	  while (1)
	    {
	      A4GL_int_form_driver (mform, ' ');
	      A4GL_int_form_driver (mform, REQ_VALIDATION);
	      if (A4GL_get_curr_field_col (mform) <= 1)
		break;
	    }

	  if (!form->insmode)
	    {
	      A4GL_int_form_driver (mform, REQ_OVL_MODE);
	    }
	}
      else
	{
	  if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (s, f))
	    {
#ifdef DEBUG
	      A4GL_debug ("ACCEPT - EXIT_INPUT_OK\n");
#endif
	      A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, a, __LINE__);
	      A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
	      return 0;
	    }
#ifdef DEBUG
	  A4GL_debug ("MJA Try to move to next field : %d\n", s->curr_attrib + 1);
#endif
	  //A4GL_newMovement (s, s->curr_attrib + 1);
	  A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'R'));
	}
      break;

    case A4GLKEY_DOWN:
      if (isWordWrap)
	{
	  int fieldHeight;
	  int cHeight;
	  int r;
	  cHeight = mform->currow;
	  r = A4GL_get_curr_field_col (mform);
	  fieldHeight = A4GL_get_field_height (f);
#ifdef DEBUG
	  A4GL_debug ("fieldHeight=%d cHeight=%d", fieldHeight, cHeight);
#endif
	  if (cHeight + 1 < fieldHeight)
	    {
	      A4GL_int_form_driver (mform, REQ_NEXT_LINE);
	      while (A4GL_get_curr_field_col (mform) < r)
		{
		  A4GL_int_form_driver (mform, REQ_NEXT_CHAR);
		}
	      break;
	    }

	}

      if (A4GL_get_dbscr_inputmode () == 0 && A4GL_curr_metric_is_used_last_s_screenio (s, f))
	{
#ifdef DEBUG
	  A4GL_debug ("ACCEPT - EXIT_INPUT_OK\n");
#endif
	  A4GL_add_to_control_stack (s, FORMCONTROL_EXIT_INPUT_OK, 0, 0, a, __LINE__);
	  A4GL_add_to_control_stack (s, FORMCONTROL_AFTER_FIELD, s->currentfield, 0, 0, __LINE__);
	  return 0;
	}
#ifdef DEBUG
      A4GL_debug ("MJA Try to move to next field : %d\n", s->curr_attrib + 1);
#endif
      //A4GL_newMovement (s, s->curr_attrib + 1);
      A4GL_newMovement (s, getNextAttribute (s->field_list, s->nfields, s->curr_attrib, 'D'));
      break;

    case A4GLKEY_HOME:
      A4GL_int_form_driver (mform, REQ_BEG_FIELD);
      break;
    case A4GLKEY_END:
      A4GL_int_form_driver (mform, REQ_END_FIELD);
      break;

    case A4GLKEY_LEFT:
      if (!isBlob)
	{
	  do_key_move_fc ('L', s, a, has_picture, picture);
	}
      break;

    case A4GLKEY_RIGHT:
      if (!isBlob)
	{
	  do_key_move_fc ('R', s, a, has_picture, picture);
	}
      break;

    case 4:			// Control - D
      if (!has_picture)
	{
	  A4GL_int_form_driver (mform, REQ_CLR_EOF);
#ifdef DEBUG
	  A4GL_debug ("Flags|=FLAG_FIELD_TOUCHED");
#endif
	  A4GL_fprop_flag_set (f, FLAG_FIELD_TOUCHED);	// Set the field status flag
	}
      else
	{
	  A4GL_error_nobox (acl_getenv ("FIELD_PICTURE_MSG"), 0);
	}
      break;


    case 1:			// Control - A
      if (!has_picture)
	{
	  form->insmode = form->insmode ? 0 : 1;
	  if (form->insmode)
	    {
	      A4GL_int_form_driver (mform, REQ_INS_MODE);
	      break;
	    }
	  else
	    {
	      A4GL_int_form_driver (mform, REQ_OVL_MODE);
	      break;
	    }
	}
      else
	{
	  A4GL_error_nobox (acl_getenv ("FIELD_PICTURE_MSG"), 0);
	}
      break;

    }


  return -1;
}

int
A4GL_construct_large (char *orig, struct aclfgl_event_list *evt, int init_key, int initpos, struct struct_scr_field *fprop,
		      char *newfieldval)
{
  char rbuff[1024];
  FIELD *buff[4];
  WINDOW *cwin;
  WINDOW *drwin = 0;
  FORM *f;
  int ins_ovl = 'o';
  int looping = 1;
  int fl = 0;			// comment line...
  int fwidth;
  int a;
  char m_d1[2];
  char m_d2[2];
  int moved;
  int x = 0;
  memset (rbuff, 0, sizeof (rbuff));
#ifdef DEBUG
  A4GL_debug ("In construct_large orig=%s init_key=%d initpos=%d construct_not_added=%d", orig, init_key, initpos,
	      construct_not_added);
#endif

  strcpy (rbuff, orig);

#ifdef DEBUG
  A4GL_debug ("rbuff=%s\n", rbuff);
#endif

  if (m_delims[0] == ' ')
    {
      m_delims[1] = ' ';
      m_delims[2] = ' ';
      m_delims[3] = 0;
    }
  m_d1[0] = m_delims[0];
  m_d2[0] = m_delims[1];
  m_d1[1] = 0;
  m_d2[1] = 0;

  strcpy (newfieldval, "");
  fwidth = UILIB_A4GL_get_curr_width ();
  if (fwidth > 80)
    fwidth = 80;
  cwin = (WINDOW *) A4GL_get_currwin ();




  // Construct normally drops to the comment line...
  fl = A4GL_getcomment_line ();

  if (fl == 0)
    {
      fl = UILIB_A4GL_get_curr_height ();
    }

  if (UILIB_A4GL_iscurrborder ())
    {
      fl++;
      x++;
    }

  if (fl > UILIB_A4GL_get_curr_height ())
    fl = UILIB_A4GL_get_curr_height ();
  drwin = derwin (cwin, 1, fwidth, fl - 1, x);

  buff[0] = A4GL_make_label (0, 0, m_d1);
  buff[1] = A4GL_make_field (0, 1, 1, fwidth - 2);
  local_field_opts_on (buff[1], O_ACTIVE);
  local_field_opts_on (buff[1], O_EDIT);
  //local_field_opts_on (buff[1], O_BLANK);
  local_field_opts_off (buff[1], O_AUTOSKIP);
  local_field_opts_off (buff[1], O_WRAP);
  local_field_opts_off (buff[1], O_STATIC);

  set_max_field (buff[1], 0);

  buff[2] = A4GL_make_label (0, fwidth - 1, m_d2);
  buff[3] = 0;

  f = new_form (buff);

  set_form_win (f, cwin);
  set_form_sub (f, drwin);
  a = post_form (f);
#ifdef DEBUG
  A4GL_debug ("construct - post_form = %d", a);
#endif

  if (a_isprint (init_key) && init_key >= 0 && init_key <= 255)
    {
      if (construct_not_added)
	{
	  char smbuff[2];
	  smbuff[0] = init_key;
	  smbuff[1] = 0;
	  strcat (rbuff, smbuff);
#ifdef DEBUG
	  A4GL_debug ("rbuff=%s\n", rbuff);
#endif
	}
      else
	{
	  char smbuff[2000];
	  if (initpos <= 1)
	    {
	      int use_dtype;
	      use_dtype = fprop->datatype & DTYPE_MASK;
	      switch (use_dtype)
		{
		case DTYPE_SMINT:
		case DTYPE_INT:
		case DTYPE_SERIAL:
		case DTYPE_FLOAT:
		case DTYPE_DATE:
		case DTYPE_SMFLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  smbuff[0] = init_key;
		  smbuff[1] = 0;
		  break;
		default:
		  strcpy (smbuff, orig);
		  smbuff[0] = init_key;
		  break;
		}

	      //smbuff[0]=init_key;
	      //smbuff[1]=0;
	      strcpy (rbuff, smbuff);
#ifdef DEBUG
	      A4GL_debug ("rbuff=%s\n", rbuff);
#endif
	    }


	}
    }
#ifdef DEBUG
  A4GL_debug ("rbuff=%s\n", rbuff);
#endif

  set_field_buffer (buff[1], 0, rbuff);


  A4GL_int_form_driver (f, REQ_OVL_MODE);

  if (initpos >= 1 && (init_key <= 255 || init_key == A4GLKEY_RIGHT))
    {
      while (A4GL_get_curr_field_col (f) < initpos)
	{
	  A4GL_int_form_driver (f, REQ_NEXT_CHAR);
	  A4GL_int_form_driver (f, REQ_VALIDATION);
	}
    }

  A4GL_int_form_driver (f, REQ_VALIDATION);


  moved = 0;
  while (looping)
    {
      A4GL_mja_pos_form_cursor (f);
      //A4GL_mja_refresh ();
      while (1)
	{
	  a = A4GL_real_getch_swin (drwin);
	  if (a)
	    break;
	}

      if (A4GL_is_special_key (a, A4GLKEY_ACCEPT))
	a = A4GLKEY_ACCEPT;

      A4GL_mja_refresh ();
      if (abort_pressed || a == A4GLKEY_INTERRUPT || a == A4GLKEY_CANCEL)
	{
#ifdef DEBUG
	  A4GL_debug ("Abort Pressed!");
#endif
	  break;

	}

      if (A4GL_has_event_for_keypress (a, evt))
	{
	  if (a == A4GLKEY_ACCEPT || 1)
	    {
	      // still need to copy in the value..
	      A4GL_int_form_driver (f, REQ_VALIDATION);
	      strcpy (newfieldval, field_buffer (buff[1], 0));
	      A4GL_trim (newfieldval);
	    }
	  return a;
	}

      if (A4GL_has_bool_attribute (fprop, FA_B_DOWNSHIFT))
	{
	  if (a4gl_isupper (a) && a4gl_isalpha (a))
	    {
	      a = a4gl_tolower (a);
	    }
	}
      if (A4GL_has_bool_attribute (fprop, FA_B_UPSHIFT))
	{
	  if (a4gl_islower (a) && a4gl_isalpha (a))
	    {
	      a = a4gl_toupper (a);
	    }
	}


      switch (a)
	{

	case 4:
	  moved++;
	  A4GL_int_form_driver (f, REQ_CLR_EOF);
	  break;
	case 1:
	  moved++;
	  if (ins_ovl == 'o')
	    {
	      ins_ovl = 'i';
	      A4GL_int_form_driver (f, REQ_INS_MODE);
	    }
	  else
	    {
	      ins_ovl = 'o';
	      A4GL_int_form_driver (f, REQ_OVL_MODE);
	    }
	  break;
	case 27:
	case A4GLKEY_ACCEPT:
	case A4GLKEY_DOWN:
	case A4GLKEY_UP:
	case A4GLKEY_ENTER:
	case '\t':
	  moved++;
	  looping = 0;
	  break;

	case A4GLKEY_LEFT:
	  moved++;
#ifdef DEBUG
	  A4GL_debug ("curcol");
#endif
	  if (A4GL_get_curr_field_col (f) == 0)
	    {
	      looping = 0;
	      break;
	    }
	  A4GL_int_form_driver (f, REQ_PREV_CHAR);
	  break;

	case 127:
	case 8:
	case A4GLKEY_DL:
	case A4GLKEY_BACKSPACE:
	  moved++;
	  A4GL_int_form_driver (f, REQ_DEL_PREV);
	  break;

	case A4GLKEY_DC:
	case 24:
	  moved++;
	  A4GL_int_form_driver (f, REQ_DEL_CHAR);
	  break;
	case A4GLKEY_RIGHT:
	  moved++;
	  A4GL_int_form_driver (f, REQ_NEXT_CHAR);
	  break;
	default:

	  if (moved == 0 && 0)
	    {
	      int use_dtype;
	      use_dtype = fprop->datatype & DTYPE_MASK;
	      switch (use_dtype)
		{
		case DTYPE_SMINT:
		case DTYPE_INT:
		case DTYPE_SERIAL:
		case DTYPE_FLOAT:
		case DTYPE_DATE:
		case DTYPE_SMFLOAT:
		case DTYPE_DECIMAL:
		case DTYPE_MONEY:
		  A4GL_int_form_driver (f, REQ_CLR_EOF);
#ifdef DEBUG
		  A4GL_debug ("Clear to end of field because of datatype");
#endif
		}
	    }
	  A4GL_int_form_driver (f, a);
	  break;
	}

    }

  A4GL_int_form_driver (f, REQ_VALIDATION);
  strcpy (newfieldval, field_buffer (buff[1], 0));
  A4GL_trim (newfieldval);



#ifdef DEBUG
  A4GL_debug ("Unpost and delete. : %s", newfieldval);
#endif
  unpost_form (f);
  delwin (drwin);
#ifdef DEBUG
  A4GL_debug ("delwin : %p", drwin);
#endif
  A4GL_mja_refresh ();
  A4GL_comments (0);
  return a;
}


int
A4GL_get_metric_for (struct s_form_dets *form, void *f)
{
  int a;

#ifdef DEBUG
  A4GL_debug ("In curr metric");
#endif
  for (a = 0; a < (int)(form->fileform->metrics.metrics_len); a++)
    {
      if (f == (void *) form->fileform->metrics.metrics_val[a].field)
	{
#ifdef DEBUG
	  A4GL_debug ("Returning %d\n", a);
#endif
	  return a;
	}
    }
#ifdef DEBUG
  A4GL_debug ("NO current metric !");
#endif
  return -1;
}



void
UILIB_A4GL_finish_screenio (void *sio, char *siotype)
{
#ifdef DEBUG
  A4GL_debug ("finish_screenio");
#endif
  if (strcmp (siotype, "s_inp_arr") == 0)
    {
      A4GL_comments (0);
    }

  if (strcmp (siotype, "s_screenio") == 0)
    {
      struct s_screenio *s;
      int cnt;
      s = (struct s_screenio *) sio;

      A4GL_comments (0);
      if (s->mode == MODE_CONSTRUCT)
	{
	  for (cnt = 0; cnt <= s->nfields; cnt++)
	    {
	      acl_free (s->constr[cnt].fldbuf);
	    }
	}

      //if (s->fcntrl) { acl_free(s->fcntrl); }
    }

}



void
UILIB_A4GL_reset_state_for (void *sio, char *siotype)
{

  if (strcmp (siotype, "s_inp_arr") == 0)
    {

      //static void *last_sio = 0;
      struct s_inp_arr *s;
      static struct struct_screen_record *last_srec = 0;

      s = sio;
      if (last_srec != s->srec)
	{
	  // May need to do a full redraw..

	  if (s->srec && last_srec)
	    {
#ifdef DEBUG
	      A4GL_debug ("ptr for sio=%p", s->srec);
	      A4GL_debug ("ptr for last_sio=%p", last_srec);
#endif
	      if (s->srec == last_srec)
		{
		  A4GL_idraw_arr_all (s);
		}
	    }
	  //last_sio = sio;
	  last_srec = s->srec;
	}

      if (s)
	{
	  if (!A4GL_isyes(acl_getenv("UIARRAYCOMPATMODE")))  {
			// It seems informix doesnt reset these
			// but it probably should...
	  		A4GL_set_arr_curr (s->arr_line);
	  		A4GL_set_scr_line (s->scr_line);
	  		A4GL_set_arr_count (s->no_arr);
		}
	}

    }

  if (strcmp (siotype, "s_disp_arr") == 0)
    {
      /*static void* last_sio=0; */
      struct s_disp_arr *s;
      s = sio;

      if (s)
	{
	  if (!A4GL_isyes(acl_getenv("UIARRAYCOMPATMODE")))  {
			// It seems informix doesnt reset these
			// but it probably should...
	  		A4GL_set_arr_curr (s->arr_line);
	  		A4GL_set_scr_line (s->scr_line);
	  		A4GL_set_arr_count (s->no_arr);
		}
	}

    }

  if (strcmp (siotype, "s_screenio") == 0)
    {
      struct s_screenio *s;
      FIELD *f;
      s = sio;
      f = s->field_list[s->curr_attrib];
      A4GL_set_fields_sio (s);

      s->currform->currentfield = f;
      s->currentfield = f;
      A4GL_mja_set_current_field (s->currform->form, f);

      //pos_form_cursor (s->currform->form);
    }

}



int
A4GL_field_is_noentry (int doing_construct, struct struct_scr_field *f)
{
#ifdef DEBUG
  A4GL_debug ("A4GL_field_is_noentry %d %p", doing_construct, f);
#endif

  if (A4GL_has_bool_attribute (f, FA_B_NOENTRY))
    {
      if (doing_construct)
	{
#ifdef DEBUG
	  A4GL_debug ("A4GL_field_is_noentry returns 0");
#endif
	  return 0;
	}
#ifdef DEBUG
      A4GL_debug ("A4GL_field_is_noentry returns 1");
#endif
      return 1;
    }


// It would appear that the NOUPDATE allows entry to a field on a 'construct' but not
// an input...
  if (doing_construct)
    {
#ifdef DEBUG
      A4GL_debug ("A4GL_field_is_noentry returns 0");
#endif
      return 0;
    }
  if (A4GL_has_bool_attribute (f, FA_B_NOUPDATE))
    {
#ifdef DEBUG
      A4GL_debug ("No UPDATE");
#endif
#ifdef DEBUG
      A4GL_debug ("A4GL_field_is_noentry returns 1");
#endif
      return 1;
    }
#ifdef DEBUG
  A4GL_debug ("OK");
  A4GL_debug ("A4GL_field_is_noentry returns 0");
#endif
  return 0;
}




int
A4GL_input_required_handling (void)
{
  static int input_required_type = REQUIRED_TYPE_UNSET;

  if (input_required_type == REQUIRED_TYPE_UNSET)
    {
      char *ptr;
      //input_required_type = REQUIRED_TYPE_FIELD;
      input_required_type = REQUIRED_TYPE_INPUT;
      ptr = acl_getenv ("INPUTREQUIREDTYPE");
      if (ptr == 0)
	ptr = "";
      if (A4GL_aubit_strcasecmp (ptr, "FIELD") == 0)
	{
	  input_required_type = REQUIRED_TYPE_FIELD;
	}
      if (A4GL_aubit_strcasecmp (ptr, "INPUT") == 0)
	{
	  input_required_type = REQUIRED_TYPE_INPUT;
	}
    }

  return input_required_type;
}


int
A4GL_get_curr_field_col (FORM * mform)
{
  form_driver (mform, REQ_VALIDATION);
  return mform->curcol;
}


int
UILIB_aclfgl_aclfgl_set_application_xml (int nargs)
{
  A4GL_drop_param ();
  return 0;
}




int
getFieldInDir (void **field_list, int nfields, int curr_attrib, char dir)
{
  //struct struct_scr_field *fprop;
  //struct struct_scr_field *fprop_srch;
  int best_diff = -1;
  int best_attrib = -1;
  int diff;
  int a;

  int h1, w1, y1, x1, nr1, nb1;
  int h2, w2, y2, x2, nr2, nb2;

  field_info ((FIELD *) field_list[curr_attrib], &h1, &w1, &y1, &x1, &nr1, &nb1);



  for (a = 0; field_list[a] && a <= nfields; a++)
    {

      if (a == curr_attrib)
	continue;

      field_info (field_list[a], &h2, &w2, &y2, &x2, &nr2, &nb2);


      if (dir == 'U' && y2 >= y1)
	continue;
      if (dir == 'D' && y2 <= y1)
	continue;

      if (dir == 'L' && x2 >= x1)
	continue;
      if (dir == 'R' && x2 <= x1)
	continue;


      if (dir == 'L' || dir == 'R')
	{
	  // Must be on the same line
	  if (y2 != y1)
	    continue;
	  best_diff = x1 - x2;
	  if (diff < 0)
	    diff = 0 - diff;
	  if (diff < best_diff || best_diff == -1)
	    {
	      best_diff = diff;
	      best_attrib = a;
	    }
	}


      if (dir == 'U' || dir == 'D')
	{
	  int field_start;
	  int field_end;
	  int field_start2;
	  int field_end2;

	  // Must overlap horizontally...
	  field_start = x1;
	  field_end = x1 + w1;
	  field_start2 = x2;
	  field_end2 = x2 + w2;

	  if ((field_start2 >= field_start && field_start2 <= field_end) || (field_end2 >= field_start && field_end2 <= field_end))
	    {
	      diff = y2 - y1;
	      if (diff < 0)
		diff = 0 - diff;
	      if (diff < best_diff || best_diff == -1)
		{
		  best_diff = diff;
		  best_attrib = a;
		}
	    }

	}
    }

  return best_attrib;
}


static int
getNextAttribute (void **field_list, int nfields, int curr_attrib, char dir)
{
  int attrib;

  if (A4GL_get_option_value ('f') == 0)
    {
      if (dir == 'L' || dir == 'U')
	return curr_attrib - 1;
      return curr_attrib + 1;
    }

  attrib = getFieldInDir (field_list, nfields, curr_attrib, dir);
  if (attrib != -1)
    return attrib;
  if (dir == 'L')
    return curr_attrib - 1;
  if (dir == 'U')
    return curr_attrib - 1;
  if (dir == 'D')
    return curr_attrib + 1;
  if (dir == 'R')
    return curr_attrib + 1;
  A4GL_assertion (1, "Invalid direction");
  return -1;
}

void reset_insovrmode(FORM *mform) {
  struct s_form_attr *form;
  struct s_form_dets *fd;
  fd = A4GL_getfromform (mform);
  form = &fd->form_details;
  form->insmode=0;
  A4GL_int_form_driver (mform, REQ_OVL_MODE);
}

void UILIB_A4GL_sync_fields(void *sio) {
        copyCurrentFieldDataToVariable(sio,0);
}



