#include "a4gl_libaubit4gl_int.h"
struct _data {
	char data[256];
};
 
static int new_obj(char *newData) {
struct sObject *obj;
struct _data *data;
obj=new_object("util.regex");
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
 
 
 
 
static int util_regex_create(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _no=1;
struct BINDING _obind[1]={
    {NULL,0,0,0,0,0,NULL}
};
char data[256];
 
/* END OF DEFINE SECTION */
 
 
  if (n!=0) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
 
  // Set up output binding for our parameters
  if (okToProcess) {
    _obind[0].ptr=&data;
    _obind[0].size=255;
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","util.regex.create",NULL,0,_obind,_no );
  }
 
  if (!okToProcess) {
    A4GL_push_objectID(0);
  } else {
    if (strlen(data)) {
        A4GL_trim(data);
        return new_obj(data);
    } else {
        A4GL_push_objectID(0);
    }
  }
  return 1;
}
 
 
 
 
static int util_regex_search(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=2;
struct BINDING _ibind[2]={
    {NULL,0,0,0,0,0,NULL},
    {NULL,0,0,0,0,0,NULL}
};
char *str=NULL;
char *regex=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=2) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
 
    regex=A4GL_char_pop();
    _ibind[1].ptr=regex;
    _ibind[1].size=strlen(regex);
    str=A4GL_char_pop();
    _ibind[0].ptr=str;
    _ibind[0].size=strlen(str);
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","util.regex.search",_ibind,_ni,NULL,0 );
  }
 
 
  // Set up output binding for our parameters
    if (str ) {
        free(str);
    }
    if (regex ) {
        free(regex);
    }
  return 0;
}
 
void add_util_regex_support(void) {
A4GL_add_object_type("util.regex");
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":util.regex.create", (void *)  util_regex_create);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":util.regex.search", (void *)  util_regex_search);
}
