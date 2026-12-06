#include "a4gl_libaubit4gl_int.h"
struct _data {
	char data[256];
};
 

/*
static int new_obj(char *newData) {
struct sObject *obj;
struct _data *data;
obj=new_object("ui.extjs");
if (obj==NULL) {
        A4GL_push_objectID(0);
        return 1;
}
data=malloc(sizeof(struct _data));
strcpy(data->data,newData);
obj->objData=data;
A4GL_push_objectID(obj->objHeapId);
return 1;
 
}
*/
 
 
 
 
static int ui_extjs_executejavascript(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=1;
struct BINDING _ibind[1]={
    {NULL,0,0,0,0,0,NULL}
};
int _no=1;
struct BINDING _obind[1]={
    {NULL,0,0,0,0,0,NULL}
};
char rval_0[512];
char *string=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=1) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
    string=A4GL_char_pop();
    _ibind[0].ptr=string;
    _ibind[0].size=strlen(string);
  }
 
  // Set up output binding for our parameters
  if (okToProcess) {
    _obind[0].ptr=&rval_0;
    _obind[0].size=512;
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.executejavascript",_ibind,_ni,_obind,_no );
  }
 
 
  // Set up output binding for our parameters
    if (string ) {
        free(string);
    }
  if (!okToProcess) {
    A4GL_push_null(DTYPE_CHAR,1);
  } else {
    A4GL_push_char(rval_0);
  }
  return 1;
}
 
 
 
 
static int ui_extjs_setapplicationname(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=1;
struct BINDING _ibind[1]={
    {NULL,0,0,0,0,0,NULL}
};
char *string=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=1) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
    string=A4GL_char_pop();
    _ibind[0].ptr=string;
    _ibind[0].size=strlen(string);
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.setapplicationname",_ibind,_ni,NULL,0 );
  }
 
 
  // Set up output binding for our parameters
    if (string ) {
        free(string);
    }
  return 0;
}
 
 
 
 
static int ui_extjs_setscreenname(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=1;
struct BINDING _ibind[1]={
    {NULL,0,0,0,0,0,NULL}
};
char *windowtitle=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=1) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
    windowtitle=A4GL_char_pop();
    _ibind[0].ptr=windowtitle;
    _ibind[0].size=strlen(windowtitle);
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.setscreenname",_ibind,_ni,NULL,0 );
  }
 
 
  // Set up output binding for our parameters
    if (windowtitle ) {
        free(windowtitle);
    }
  return 0;
}
 
 
 
 
static int ui_extjs_setgetkeymessage(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=1;
struct BINDING _ibind[1]={
    {NULL,0,0,0,0,0,NULL}
};
char *message=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=1) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
    message=A4GL_char_pop();
    _ibind[0].ptr=message;
    _ibind[0].size=strlen(message);
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.setgetkeymessage",_ibind,_ni,NULL,0 );
  }
 
 
  // Set up output binding for our parameters
    if (message ) {
        free(message);
    }
  return 0;
}
 
 
 
 
static int ui_extjs_setwindowname(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=2;
struct BINDING _ibind[2]={
    {NULL,0,0,0,0,0,NULL},
    {NULL,0,0,0,0,0,NULL}
};
char *windowname=NULL;
char *windowtitle=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=2) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
 
    windowtitle=A4GL_char_pop();
    _ibind[1].ptr=windowtitle;
    _ibind[1].size=strlen(windowtitle);
    windowname=A4GL_char_pop();
    _ibind[0].ptr=windowname;
    _ibind[0].size=strlen(windowname);
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.setwindowname",_ibind,_ni,NULL,0 );
  }
 
 
  // Set up output binding for our parameters
    if (windowname ) {
        free(windowname);
    }
    if (windowtitle ) {
        free(windowtitle);
    }
  return 0;
}
 
 
 
 
static int ui_extjs_messagebox(long *objectID_IgnoredAsAlways0,int n) {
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
 
 
 
 
static int ui_extjs_prompt(long *objectID_IgnoredAsAlways0,int n) {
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
char rval_0[512];
char *title=NULL;
char *text=NULL;
char *value=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=3) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
 
    value=A4GL_char_pop();
    _ibind[2].ptr=value;
    _ibind[2].size=strlen(value);
 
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
    _obind[0].size=512;
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","ui.extjs.prompt",_ibind,_ni,_obind,_no );
  }
 
 
  // Set up output binding for our parameters
    if (title ) {
        free(title);
    }
    if (text ) {
        free(text);
    }
    if (value ) {
        free(value);
    }
  if (!okToProcess) {
    A4GL_push_null(DTYPE_CHAR,1);
  } else {
    A4GL_push_char(rval_0);
  }
  return 1;
}
 
void add_ui_extjs_support(void) {
A4GL_add_object_type("ui.extjs");
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.executejavascript", (void *)  ui_extjs_executejavascript);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.setapplicationname", (void *)  ui_extjs_setapplicationname);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.setscreenname", (void *)  ui_extjs_setscreenname);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.setgetkeymessage", (void *)  ui_extjs_setgetkeymessage);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.setwindowname", (void *)  ui_extjs_setwindowname);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.messagebox", (void *)  ui_extjs_messagebox);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":ui.extjs.prompt", (void *)  ui_extjs_prompt);
}
