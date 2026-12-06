#define fgldate long
#include "a4gl_incl_4glhdr.h"
#include "m1.h"
static char *_module_name="m1.4gl";
extern long int_flag ; 
extern long quit_flag ; 
extern long a4gl_status ; 
extern struct {
long sqlcode ; 
char sqlerrm [72+1];
char sqlerrp [8+1];
long sqlerrd[6] ; 
char sqlawarn [8+1];
char sqlstate [9+1];
} a4gl_sqlca;
extern fgldate today ; 
extern char fgl_user [8+1];
extern long pageno ; 
extern long lineno ; 
extern long usrtime ; 
extern long curr_hwnd ; 
extern long curr_form ; 
extern char err_file_name [32+1];
extern long err_file_no ; 
extern char curr_file_name [32+1];
extern long curr_line_no ; 
extern long err_status ; 
extern long aiplib_status ; 
static int _done_init_module_variables=1;
A4GL_INTERNAL_FUNCTION static void init_module_variables(void) {
   if (_done_init_module_variables==0) return;
   _done_init_module_variables=0;
   A4GL_check_version(_module_name,"1.00",10);
// Print nullify
}



A4GL_MAIN int main(int argc,char *argv[]) {
char *_paramnames[1]={""};
int _nargs=0;
static char *_functionName = "MAIN";
   long a ; 
   char b[10] [10+1];
   A4GLSTK_setCurrentLine(0,0);
   A4GL_fgl_start(argc,argv);

   init_module_variables();
   // Print nullify
   a=0;
   {int _fglcnt_0;
   for (_fglcnt_0=0;_fglcnt_0<10;_fglcnt_0++) { /* 2 */
   A4GL_setnull(0,&b[_fglcnt_0],0xa);
   } /* End init for */
   }
   A4GLSTK_initFunctionCallStack();
   A4GLSTK_setCurrentLine(_module_name,2);
   A4GLSTK_pushFunction(_functionName,_paramnames,_nargs);

   aclfgli_clr_err_flg(); //7 
   A4GL_push_char("Hello World");
   A4GL_push_int(-1);
   A4GL_push_int(-1);
   A4GL_display_at(1,0);
   // ERR CHK FOR 20
   ERR_CHK_SQLERROR  { A4GL_chk_err(7,_module_name); }
   ERR_CHK_ERROR  { A4GL_chk_err(7,_module_name); }
   A4GL_fgl_end_4gl_0();
   return 0;
}
