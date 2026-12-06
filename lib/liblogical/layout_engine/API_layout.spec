LIBRARY LOGREP
VARIABLE LOGREP
* Include the API header first in API_layout.c, so A4GLLOGREP_initlib has a
* prototype before its definition; the header pulls in the core declarations.
HEADER_FILE "API_layout.h"
#include "a4gl_libaubit4gl_int.h"

LR_default_file void* report void* rbx int rbs -> void
LR_preview_file void* report -> void
LR_show_layout_rest void* report void* vbox void* rbx int rbs -> void
LR_setup_entry void* report int b int e void* evt void* label -> void
LR_setup_block void* report int b void* evt void* label -> void
LR_save_file void* report FILE* fout void* rbx int rbs -> int
LR_load_file void* report FILE* fin void* rbx int rbs -> int
LR_process_file void* report FILE* fout FILE* filter -> int
LR_setup_callback void* ptr -> void
