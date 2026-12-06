#include "a4gl_libaubit4gl_int.h"
struct _data {
	char data[256];
};
 
static int new_obj(char *newData) {
struct sObject *obj;
struct _data *data;
obj=new_object("os.path");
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
 
 
 
 
static int os_path_create(long *objectID_IgnoredAsAlways0,int n) {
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
      A4GL_ui_frontcall("INTERNAL","os.path.create",NULL,0,_obind,_no );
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
 
 
 
 
static int os_path_chrwx(long *objectID_IgnoredAsAlways0,int n) {
int okToProcess=1;
int _ni=2;
struct BINDING _ibind[2]={
    {NULL,0,0,0,0,0,NULL},
    {NULL,0,0,0,0,0,NULL}
};
char *fname=NULL;
char *perm=NULL;
 
/* END OF DEFINE SECTION */
 
 
  if (n!=2) { 
    A4GL_pop_args(n);
    okToProcess=0;
  }
 
  // Set up input binding for our parameters
  if (okToProcess) {
 
    perm=A4GL_char_pop();
    _ibind[1].ptr=perm;
    _ibind[1].size=strlen(perm);
    fname=A4GL_char_pop();
    _ibind[0].ptr=fname;
    _ibind[0].size=strlen(fname);
  }
 
  if (okToProcess) {
      A4GL_ui_frontcall("INTERNAL","os.path.chrwx",_ibind,_ni,NULL,0 );
  }
 
 
  // Set up output binding for our parameters
    if (fname ) {
        free(fname);
    }
    if (perm ) {
        free(perm);
    }
  return 0;
}
 
void add_os_path_support(void) {
A4GL_add_object_type("os.path");
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":os.path.create", (void *)  os_path_create);
  A4GL_add_datatype_function_i (DTYPE_OBJECT, ":os.path.chrwx", (void *)  os_path_chrwx);
}
