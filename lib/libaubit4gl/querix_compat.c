#include "a4gl_libaubit4gl.h"

int aclfgl_fgl_file_to_client(int n) {
	A4GL_assertion(1,"Not implemented");
	return 0;
}

int aclfgl_fgl_message_box(int n) {
int okToProcess=1;
int _ni=3;
struct BINDING _ibind[3]={
    {NULL,0,0,0,0,0,NULL},
    {NULL,0,0,0,0,0,NULL},
    {NULL,0,0,0,0,0,NULL}
};
int _no=1;
struct BINDING _obind[1]={
    {NULL,0,0,0,0,0,NULL}
};
long rval_0;
char *title=NULL;
char *text=NULL;
long buttons;

/* END OF DEFINE SECTION */


  if (n!=3) {
    A4GL_pop_args(n);
    okToProcess=0;
  }

  // Set up input binding for our parameters
  if (okToProcess) {

    buttons=A4GL_pop_long();
    _ibind[2].ptr=&buttons;
    _ibind[2].size=4;
    _ibind[2].dtype=DTYPE_INT;

    text=A4GL_char_pop();
    _ibind[1].ptr=text;
    _ibind[1].size=strlen(text);
    title=A4GL_char_pop();
    _ibind[0].ptr=title;
    _ibind[0].size=strlen(title);
  }

  // Set up output binding for our parameters
  if (okToProcess) {
    _obind[0].ptr=&rval_0;
    _obind[0].size=4;
    _obind[0].dtype=DTYPE_INT;
  }

  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.messagebox",_ibind,_ni,_obind,_no );
  }


  // Set up output binding for our parameters
    if (title ) {
        free(title);
    }
    if (text ) {
        free(text);
    }
  if (!okToProcess) {
    A4GL_push_null(DTYPE_INT,0);
  } else {
    A4GL_push_int(rval_0);
  }
  return 1;
}
