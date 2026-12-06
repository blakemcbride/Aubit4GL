/* $Id: fgl.x,v 1.77 2015-12-03 10:04:01 mikeaubury Exp $ */
typedef string str<>;
typedef string sql_ident<>;
typedef struct s_plsql_packageEntries * s_plsql_packageEntries_ptr;
typedef struct s_plsql_exceptionHandler * s_plsql_exceptionHandler_ptr;
typedef struct s_plsql_specs * s_plsql_specs_ptr;
typedef struct s_plsql_parameter * s_plsql_parameter_ptr;
typedef struct s_plsql_caseEntry * s_plsql_caseEntry_ptr;
typedef struct s_plsql_defineStmt *s_plsql_defineStmt_ptr;


enum dt_display_type {
        DT_DISPLAY_TYPE_LINE,
        DT_DISPLAY_TYPE_AT,
        DT_DISPLAY_TYPE_MENUITEM,
        DT_DISPLAY_TYPE_MAIN_CAPTION,
        DT_DISPLAY_TYPE_FIELD_LIST,
        DT_DISPLAY_TYPE_FORM_FIELD,
        DT_DISPLAY_TYPE_FORM_CAPTION,
        DT_DISPLAY_TYPE_STATUSBOX
};

struct form_field {
                        str form;
                        struct fh_field_list *field_list;
} 
;

struct s_x_y {
          struct expr_str* y;
          struct expr_str* x;
};

struct s_full_col {
        str tab;
        str col;
};



struct s_exchange_clobber
{
  str origval;
  str newval;
  str important;
};


enum e_scope {
	E_SCOPE_NOTSET,
	E_SCOPE_LOCAL,
	E_SCOPE_REPORT_LOCAL,
	E_SCOPE_MODULE,
	E_SCOPE_IMPORTED_GLOBAL,
	E_SCOPE_EXPORTED_GLOBAL,
	E_SCOPE_SYSTEM,
	E_SCOPE_TYPE,
	E_SCOPE_CLASS,
	E_SCOPE_CLASS_PARENT
};

union dt_display switch ( enum dt_display_type dttype) {
		case DT_DISPLAY_TYPE_LINE: void;
		case DT_DISPLAY_TYPE_AT: s_x_y x_y;
                case DT_DISPLAY_TYPE_FORM_CAPTION: str caption;
                case DT_DISPLAY_TYPE_FIELD_LIST: struct fh_field_list *field_list;
		case DT_DISPLAY_TYPE_FORM_FIELD: form_field fldform_field;
		case DT_DISPLAY_TYPE_MAIN_CAPTION: void;
        	case DT_DISPLAY_TYPE_MENUITEM: void;
        	case DT_DISPLAY_TYPE_STATUSBOX: void;
};



enum cmd_type {
	E_CMD_ALLOC_ARR_CMD,
	E_CMD_AT_TERM_CMD,
	E_CMD_CALL_CMD,
	E_CMD_CANCEL_CMD,
	E_CMD_CASE_CMD,
	E_CMD_CHECK_MENU_CMD,
	E_CMD_CLEAR_CMD,
	E_CMD_CLOSE_CMD,
	E_CMD_CLOSE_SQL_CMD,
	E_CMD_CODE_CMD,
	E_CMD_CONNECT_CMD,
	E_CMD_CONSTRUCT_CMD,
	E_CMD_CONTINUE_CMD,
	E_CMD_CONVERT_CMD,
	E_CMD_CURRENT_WIN_CMD,
	E_CMD_DEALLOC_ARR_CMD,
	E_CMD_DECLARE_CMD,
	E_CMD_DEFER_CMD,
	E_CMD_DISABLE_MENU_CMD,
	E_CMD_DISPLAY_ARRAY_CMD,
	E_CMD_DISPLAY_B_N_CMD,
	E_CMD_DISPLAY_CMD,
	E_CMD_DISPLAY_FORM_CMD,
	E_CMD_ENABLE_MENU_CMD,
	E_CMD_ERROR_CMD,
	E_CMD_EXECUTE_CMD,
	E_CMD_EXECUTE_IMMEDIATE_CMD,
	E_CMD_EXIT_PROG_CMD,
	E_CMD_EXT_CMD,
	E_CMD_FINISH_CMD,
	E_CMD_FLUSH_CMD,
	E_CMD_FOREACH_CMD,
	E_CMD_FOR_CMD,
	E_CMD_FREE_CMD,
	E_CMD_FREE_BLOB_CMD,
	E_CMD_FREE_REP_CMD,
	E_CMD_GOTO_CMD,
	E_CMD_HIDE_CMD,
	E_CMD_HIDE_OPTION_CMD,
	E_CMD_IF_CMD,
	E_CMD_INIT_CMD,
	E_CMD_INPUT_ARRAY_CMD,
	E_CMD_INPUT_CMD,
	E_CMD_LABEL_CMD,
	E_CMD_LET_CMD,
	E_CMD_LOAD_CMD,
	E_CMD_LOCATE_CMD,
	E_CMD_MENU_CMD,
	E_CMD_MESSAGE_CMD,
	E_CMD_MOVE_CMD,
	E_CMD_MSG_BOX_CMD,
	E_CMD_NEED_CMD,
	E_CMD_NEXT_FIELD_CMD,
	E_CMD_NEXT_FORM_CMD,
	E_CMD_NEXT_OPTION_CMD,
	E_CMD_OPEN_CURSOR_CMD,
	E_CMD_OPEN_FORM_CMD,
	E_CMD_OPEN_FORM_GUI_CMD,
	E_CMD_OPEN_STATUSBOX_CMD,
	E_CMD_OPEN_WINDOW_CMD,
	E_CMD_OPTIONS_CMD,
	E_CMD_OUTPUT_CMD,
	E_CMD_PAUSE_CMD,
	E_CMD_PAUSE_SCREEN_OFF_CMD,
	E_CMD_PAUSE_SCREEN_ON_CMD,
	E_CMD_PREPARE_CMD,
	E_CMD_PRINT_CMD,
	E_CMD_PRINT_FILE_CMD,
	E_CMD_PRINT_IMG_CMD,
	E_CMD_PROMPT_CMD,
	E_CMD_PUT_CMD,
	E_CMD_RESIZE_ARR_CMD,
	E_CMD_RETURN_CMD,
	E_CMD_RUN_CMD,
	E_CMD_RUN_WAITING_FOR_CMD,
	E_CMD_SCROLL_CMD,
	E_CMD_SET_DATABASE_CMD,
	E_CMD_SHOW_CMD,
	E_CMD_SHOW_OPTION_CMD,
	E_CMD_SKIP_BY_CMD,
	E_CMD_SKIP_CMD,
	E_CMD_SKIP_TO_CMD,
	E_CMD_SKIP_TO_TOP_CMD,
	E_CMD_SLEEP_CMD,
	E_CMD_SELECT_CMD,
	E_CMD_SQL_BLOCK_CMD,
	E_CMD_SQL_CMD,
	E_CMD_SQL_DEBUG_FILE_CMD,
	E_CMD_SQL_TRANSACT_CMD,
	E_CMD_START_CMD,
	E_CMD_START_RPC_CMD,
	E_CMD_STOP_RPC_CMD,
	E_CMD_TERM_REP_CMD,
	E_CMD_UNCHECK_MENU_CMD,
	E_CMD_UNLOAD_CMD,
	E_CMD_VALIDATE_CMD,
	E_CMD_WHENEVER_CMD,
	E_CMD_SHOW_MENU_CMD, 
	E_CMD_WHILE_CMD,

	E_CMD_ENABLE_CMD,
	E_CMD_ENABLE_FORM_CMD,
	E_CMD_DISABLE_CMD,
	E_CMD_DISABLE_FORM_CMD,
	E_CMD_FETCH_CMD, 
	E_CMD_PDF_CALL_CMD,
	E_CMD_SET_SESSION_CMD,
        E_CMD_UPDATE_CMD,
        E_CMD_INSERT_CMD,
        E_CMD_DELETE_CMD,
	E_CMD_LINT_IGNORE_CMD,
	E_CMD_LINT_EXPECT_CMD,
	E_CMD_COPYBACK_CMD,
	E_CMD_SORT_CMD,

	/* SPL Specific commands */
	E_CMD_CREATE_PROCEDURE_CMD,
	E_CMD_SPL_SYSTEM_CMD,
	E_CMD_SPL_FOREACH_SELECT_CMD,
	E_CMD_SPL_FOREACH_EXECUTE_CMD,
	E_CMD_SPL_LET_CMD,
	E_CMD_SPL_RAISE_EXCEPTION_CMD,
	E_CMD_SPL_ON_EXCEPTION_CMD,
	E_CMD_SPL_IF_CMD,
	E_CMD_SPL_WHILE_CMD,
	E_CMD_SPL_FOR_CMD,
	E_CMD_SPL_CALL_CMD,
	E_CMD_SPL_TRACE_CMD,
E_CMD_SPL_RETURN_CMD,
E_CMD_SPL_BLOCK_CMD,
E_CMD_EXECUTE_PROCEDURE_CMD,
E_CMD_TODO_CMD,
E_CMD_DONE_CMD,
E_CMD_MLET_CMD,
E_CMD_ACCEPT_CMD, /* ACCEPT DIALOG */
E_CMD_WHENEVER_SIGNAL_CMD,
E_CMD_PLSQL_ASSIGN_CMD,
E_CMD_PLSQL_BLOCK_CMD,
E_CMD_PLSQL_CALL_CMD,
E_CMD_PLSQL_CASE_CMD,
E_CMD_PLSQL_EXIT_CMD,
E_CMD_PLSQL_FOR_CMD,
E_CMD_PLSQL_FOR_CURSOR_CMD,
E_CMD_PLSQL_LABEL_CMD,
E_CMD_PLSQL_LOOP_CMD,
E_CMD_PLSQL_NULL_CMD,
E_CMD_PLSQL_RETURN_CMD,
E_CMD_PLSQL_ROLLBACK_CMD,
E_CMD_PLSQL_SAVEPOINT_CMD,
E_CMD_PLSQL_WHILE_CMD,
E_CMD_PLSQL_EXECUTE_IMMEDIATE_CMD,
E_CMD_PLSQL_SELECT_CMD,
E_CMD_PLSQL_DELETE_CMD,
E_CMD_PLSQL_UPDATE_CMD,
E_CMD_PLSQL_INSERT_CMD,
E_CMD_PLSQL_IF_CMD,
E_CMD_PLSQL_BUSINESS_RULE_CMD,
E_CMD_FOREACH_WITH_SELECT_CMD,
E_CMD_DIALOG_CMD,
E_CMD_FOR_EVERY_PAGE_CMD,
E_CMD_ASSIGN_FROM_JSON_CMD,
E_CMD_LAST
};




struct str_list {
	str str_list_entry<>;
};


enum e_boolean {
	EB_FALSE,
	EB_TRUE,
	EB_NOTSET
};


struct field {
	str fieldname;
	str subscript;
};


struct attrib {
	int color;
	enum e_boolean nonewlines;
	enum e_boolean bold;
	enum e_boolean blink;
	enum e_boolean reverse;
	enum e_boolean dim;
	enum e_boolean invisible;
	enum e_boolean underline;
	enum e_boolean normal;
	struct expr_str *style_expr;
	struct expr_str *variable_str;

/* INPUT/DISPLAY Array.... */
	struct expr_str *currentrowdisplayexpr;
	struct expr_str *current_field_display;
	struct expr_str *count;
	struct expr_str *maxcount;
	enum e_boolean allow_insert;
	enum e_boolean allow_delete;
	enum e_boolean no_new_lines;

	enum e_boolean append_row;
	enum e_boolean auto_append;


/* Attributes that only apply to a WINDOW */
	enum e_boolean border;
	str text;
	str pad;
	str config;
	struct expr_str *comment_line;
	struct expr_str *form_line;
	struct expr_str *error_line;
	struct expr_str *menu_line;
	struct expr_str *message_line;
	struct expr_str *prompt_line;
	struct expr_str *var_attrib;
	
};



struct funcname_list {
	str name<>;
	str namespaces<>;
};


/* ***************************************************** */

struct struct_start_rpc_cmd  {
	struct expr_str *valid_port;
	funcname_list remote_func_list;
};


struct struct_lint_ignore_cmd {
	struct str_list *values;
};

struct struct_lint_expect_cmd {
	struct str_list *values;
};

struct struct_sort_cmd {
	struct expr_str *variable;
	struct expr_str *callback;
	struct expr_str *limit;
};


struct struct_copyback_cmd {
	struct expr_str *variable;
};
	
/* ***************************************************** */

enum cancel_type { CT_INSERT, CT_DELETE };

struct struct_cancel_cmd {
	enum cancel_type c;
};

/* ***************************************************** */

struct struct_update_cmd {
	struct expr_str *connid;
	str table;
	str_list *column_list;
	struct s_select_list_item_list *value_list;
	struct expr_str *where_clause;
};

struct s_update_pair {
		str column_name;
	        struct s_select_list_item *value;
};

struct struct_insert_cmd {
	struct expr_str *connid;
	str table;
	str_list *column_list;
	struct s_select_list_item_list *value_list;
	struct s_select *subselect;
};


struct struct_delete_cmd {
        struct expr_str *connid;
        str table;
        struct expr_str *where_clause;
};

/* ***************************************************** */

enum e_close_type_nosql {
	E_CT_WINDOW,
	E_CT_FORM,
	E_CT_STATUSBOX
};

enum e_close_type_withsql {
	E_CT_DATABASE,
	E_CT_SESSION,
	E_CT_CURS_OR_PREP
};


/* ***************************************************** */
struct struct_close_cmd {
	enum e_close_type_nosql cl_type;
	struct expr_str * ident;
};

struct struct_close_sql_cmd {
	enum e_close_type_withsql cl_type;
	struct expr_str * ident;
};


struct struct_free_cmd {
	struct expr_str *connid;
	struct expr_str *cursorname;
};

struct struct_free_blob_cmd {
	struct expr_str *var;
};


/* ***************************************************** */
enum e_block_cmd {
	EBC_WHILE, EBC_FOR, EBC_INPUT, EBC_FOREACH, EBC_CONSTRUCT, EBC_DISPLAY, EBC_MENU,EBC_PROMPT, EBC_CASE, EBC_TODO, EBC_DIALOG,
	EBC_SPL_FOR, EBC_SPL_WHILE, EBC_SPL_FOREACH
};

struct struct_continue_cmd {
	enum e_block_cmd what;
	int block_id;
	int sio_id;
};

struct struct_ext_cmd {
	enum e_block_cmd what;
	int block_id;
};


/* ***************************************************** */
enum e_defer {EDEFER_QUIT, EDEFER_INTERRUPT};

struct struct_defer_cmd  {
	enum e_defer what;
};


struct struct_code_cmd {
	str contents;
};


struct struct_disable_menu_cmd {
	str_list*  strlist;
};

struct struct_enable_menu_cmd {
	str_list* strlist;
};

struct struct_check_menu_cmd {
	str_list* strlist;
};

struct struct_uncheck_menu_cmd {
	str_list* strlist;
};

struct struct_goto_cmd {
	str label;
};



struct struct_error_cmd {
	struct expr_str_list* expr_list;
	enum e_boolean wait_for_key;
	attrib *attributes;
};

struct struct_execute_cmd {
	struct expr_str *connid;
	struct expr_str_list* inbind;
	struct expr_str_list* outbind;
	struct expr_str *sql_stmtid;
};



struct struct_execute_immediate_cmd {
	struct expr_str * connid;
	struct expr_str *sql_stmt;
};

struct struct_flush_cmd {
	struct expr_str * connid;
	struct expr_str * cursorname;
};


struct struct_sleep_cmd {
	struct expr_str* sleep_expr;
};


struct struct_move_cmd {
	struct expr_str * windowname;
	struct expr_str* x;
	struct expr_str* y;
	enum e_boolean relative;
};

struct struct_show_menu_cmd {
	str menuname;
	str menuhandler;
	struct expr_str* mn_file;
};

struct struct_show_cmd {
	struct expr_str * windowname;
};

struct struct_hide_cmd {
	struct expr_str * windowname;
};

enum run_mode {
	ERM_NOT_SET,
	ERM_LINE_MODE,
	ERM_FORM_MODE
};

struct struct_run_cmd {
	struct expr_str* run_string;
	enum e_boolean wait;
	enum run_mode run_mode;
	struct expr_str *returning; /* Can only return a single variable */
};


struct struct_run_waiting_for_cmd {
	struct expr_str* run_string;
	struct expr_str* sleep;
	struct expr_str* msg_repeat_every;
	struct expr_str *msg_text;
	int msg_type;
};

enum e_direction {
	E_UP,
	E_DOWN
};

struct struct_scroll_cmd {
	struct fh_field_list *srec;
	struct expr_str* val;
};
	
struct struct_exit_prog_cmd {
	struct expr_str* exit_val;
};


typedef struct command * command_ptr;

struct s_commands {
	command_ptr cmds<>;
	int first_lineno;
	int last_lineno;
};

struct struct_return_cmd {
	struct expr_str_list* retvals;
	int with_resume;
};


struct struct_prepare_cmd {
	struct expr_str *connid;
	struct expr_str *stmtid;
	struct expr_str *sql;
	
};


enum e_location {
	E_LOC_FILE,
	E_LOC_MEMORY
};

union locate_pos switch (enum e_location where) {
	case E_LOC_FILE: 	struct expr_str *filename;
	case E_LOC_MEMORY : 	void;
};

struct struct_locate_cmd {
	struct expr_str_list* variables;
	locate_pos where;
};


struct struct_message_cmd {
	struct expr_str_list* message_expr;
	attrib *attributes;
	enum e_boolean wait;
};

struct struct_init_cmd {
	struct expr_str_list* varlist;
	/* struct expr_str_list* expanded_varlist; */
	str_list* tablist;
	struct expr_str_list *init_like_exprlist;
	int tonull;
};


struct struct_next_field_cmd {
	int rel;
	struct fh_field_entry* nextfield;
	int sio;
};


struct struct_at_term_cmd {
	str funcname;
};


struct struct_next_option_cmd {
	struct expr_str *menuoption;
};

struct struct_show_option_cmd {
	struct expr_str_list*  menuoptions;
};

struct struct_hide_option_cmd {
	struct expr_str_list* menuoptions;
};

struct struct_dialog_cmd {
        s_commands *cmds;
};

struct struct_for_cmd {
	struct expr_str* var;
	struct expr_str* start;
	struct expr_str* end;
	struct expr_str* step;
	s_commands *for_commands;
	int block_id;
};

struct struct_assign_from_json_cmd {
	struct expr_str *variable;
	struct expr_str *value;
};


struct struct_for_every_page_cmd {
	s_commands *commands;
	struct expr_str* var;
	int block_id;
};

struct struct_display_form_cmd {
	struct expr_str *formname;
	attrib *attributes;
};

typedef struct expr_str * expr_str_ptr; 

struct s_call_list {
	command_ptr calls_by_call<>;
	expr_str_ptr calls_by_expr<>;
};

struct struct_call_cmd {
	struct expr_str* fcall;
	struct expr_str_list* returning;
};

struct struct_pdf_call_cmd {
	struct expr_str* fcall;
	struct expr_str_list* returning;
};

struct if_cond {
	int lineno;
	struct expr_str* test_expr;
	s_commands *whentrue;
};

struct if_conds {
	if_cond conditions<>;
};

struct struct_if_cmd {
	if_conds truths;
	int lineno;
	int else_lineno;
	s_commands *whenfalse;
};

struct struct_foreach_cmd {
	struct expr_str *connid;
	struct expr_str * cursorname;
	struct expr_str_list* inputvals;
	struct expr_str_list* outputvals;
	s_commands *foreach_commands;
	int block_id;
};

struct struct_foreach_with_select_cmd {
	struct expr_str *connid;
	struct s_select * select;
	s_commands *foreach_commands;
	int block_id;
};

struct single_option {
	str option;
	str value;
	struct expr_str *expr;
	int isKey;
};

typedef struct single_option * single_option_ptr;

struct manyoptions {
	single_option_ptr options<>;
};

struct struct_options_cmd {
	manyoptions* options;
};

struct startrep {
	char towhat;
	struct expr_str* s1;
        struct expr_str* page_length_e;
        struct expr_str* left_margin_e;
        struct expr_str* right_margin_e;
        struct expr_str* top_margin_e;
        struct expr_str* bottom_margin_e;
        str top_of_page;


	/* Helper stuff for the compiler..  Not used after AST generation */
	int lines_in_header;
	int lines_in_first_header;
	int lines_in_trailer;
	char output_mode;
	struct expr_str *output_loc;
};

enum bluebar_style {
	E_BLUEBAR_NONE,
	E_BLUEBAR_RECTANGLE,
	E_BLUEBAR_5LINE
};


struct bluebar {
	enum bluebar_style style;
	double r;
	double g;
	double b;
};

struct pdf_startrep {
	char towhat;
	struct expr_str* s1;
        struct expr_str* page_length_e;
        struct expr_str* left_margin_e;
        struct expr_str* right_margin_e;
        struct expr_str* top_margin_e;
        struct expr_str* bottom_margin_e;
        struct expr_str* page_width_e;
	str font_name;
	double font_size;
	int paper_size;
	double pageheadersize;
	double firstpageheadersize;
	double pagetrailersize;
	enum e_boolean isdefault;
	enum e_boolean ascii_height;
	enum e_boolean ascii_width;
	struct bluebar bluebar;


	/* Helper stuff for the compiler..  Not used after AST generation */
	int lines_in_header;
	int lines_in_first_header;
	int lines_in_trailer;
	char output_mode;
	struct expr_str *output_loc;

}
;





struct convert {
	char towhat;
	struct expr_str *s1;
	struct expr_str *conv_type;
	struct expr_str *filter;
	struct expr_str *emailAddress;
};

struct struct_convert_cmd {
	str repname;
	str n_namespace;
	struct convert *conv_c;
};

struct struct_finish_cmd {
	str repname;
	str n_namespace;
	struct convert *conv_c;
};

struct struct_start_cmd {
	str repname;
	str n_namespace;
	struct startrep *sc_c;
};

struct struct_let_cmd {
	struct expr_str_list* vars;
	struct expr_str_list* vals;
};

struct struct_mlet_cmd {
	struct expr_str_list* vars;
	struct expr_str* val;
};

struct rowscols  {
	struct expr_str* rows;
	struct expr_str* columns;
};

enum e_wintype {
	EWT_FORM,
	EWT_ROWSCOLS
};

union windowtype switch (enum e_wintype wintype) {
	case EWT_FORM: struct expr_str* formfilename;
	case EWT_ROWSCOLS: struct rowscols rowscols;
};

	
struct struct_open_window_cmd {
	struct expr_str * windowname;
	struct expr_str* x;
	struct expr_str* y;
	windowtype wt;
	struct attrib *attributes;
};




struct s_fetch_place {
        long ab_rel;
        struct expr_str* fetch_expr;
};

struct s_fetch {
        struct expr_str *cursorname;
        struct s_fetch_place *fp;
};

struct struct_fetch_cmd {
	struct expr_str * connid;
	struct s_fetch* fetch;
	struct expr_str_list* outbind;
};


struct struct_open_form_cmd {
	struct expr_str* formname;
	struct expr_str* form_filename;
};

struct struct_open_form_gui_cmd {
	struct expr_str *form;
	struct expr_str *y; 
	struct expr_str *x; 
	struct expr_str *like; 
	int disable;
	str formhandler;
};


struct struct_unload_cmd {
	struct expr_str * connid;
	struct expr_str * sql;
	struct expr_str* filename;
	struct expr_str* delimiter;
};



struct struct_load_cmd {
	struct expr_str * connid;
	struct expr_str* filename;
	struct expr_str* delimiter;
	struct expr_str *sqlvar; /* We'll use either sqlvar or tabname/collist */
	str tabname;
	str_list*  collist;
};

struct struct_connect_cmd {
	struct expr_str *conn_dbname;
	struct expr_str *conn_name;
	struct expr_str *username;
	struct expr_str *password;
	struct expr_str *sqltype;
};
	
enum report_blocks {
	RB_FIRST_PAGE_HEADER,
	RB_PAGE_HEADER,
	RB_PAGE_TRAILER,
	RB_ON_EVERY_ROW,
	RB_ON_LAST_ROW,
	RB_BEFORE_GROUP_OF,
	RB_AFTER_GROUP_OF,
	RB_FORMAT_EVERY_ROW
};

union report_block_data switch (enum report_blocks rb) {
	case RB_FIRST_PAGE_HEADER: 	void;
	case RB_PAGE_HEADER: 		void;
	case RB_PAGE_TRAILER: 		void;
	case RB_ON_EVERY_ROW: 		void;
	case RB_ON_LAST_ROW: 		void;

	case RB_FORMAT_EVERY_ROW: 	struct expr_str_list *variables;

	case RB_BEFORE_GROUP_OF: 	/*! struct expr_str *f_variable; !*/
	case RB_AFTER_GROUP_OF:  	struct expr_str *f_variable;

};

struct report_format_section_entry {
	report_block_data rb_block;
	s_commands* rep_sec_commands;
        int lineno;
	int orderby_var_no;
};

typedef struct report_format_section_entry* report_format_section_entry_ptr;

struct report_format_section {
	report_format_section_entry_ptr entries<>;
        int lines_in_header ;
        int lines_in_first_header ;
        int lines_in_trailer;
};

enum e_report_orderby {
	REPORT_ORDERBY_IMPLICIT,
	REPORT_ORDERBY_EXTERNAL,
	REPORT_ORDERBY
};

struct s_report_orderby_section  {
	enum e_report_orderby rord_type;
	struct expr_str_list* variables;
	/* str asc_desc; */
};

struct struct_display_cmd {
	struct expr_str_list* exprs;
	dt_display* where;
	enum e_boolean by_name;
	attrib *attributes;
};



struct struct_display_b_n_cmd { /* Gets converted to a display_cmd ? */
	struct expr_str_list* vars;
	attrib *attributes;
};



struct struct_open_cursor_cmd {
	char cursor_type;
	struct expr_str *connid;
	struct expr_str *cursorname;
	struct expr_str_list* using_bind;
};



struct struct_put_cmd {
	struct expr_str * connid;
	struct expr_str * cursorname;
	struct expr_str_list *values;
};


struct s_cur_def {
        str forUpdate;
        struct struct_insert_cmd *insert_cmd;
        struct expr_str *ident;
        struct s_select *select;
        struct expr_str_list *sql_block;
} ;

struct struct_declare_cmd {
	struct expr_str *connid;
	struct expr_str *cursorname;
	struct s_cur_def *declare_dets;
	e_boolean with_hold;
	e_boolean scroll;
	e_boolean isstmt;
	char cursor_type;
};




struct  struct_validate_cmd {
	struct expr_str_list*  list;
	struct expr_str_list*  validate_list;
	str_list* tablist;
	
};

struct struct_while_cmd {
	struct expr_str* while_expr;
	s_commands *while_commands;
	int block_id;
};


struct struct_current_win_cmd {
	struct expr_str * windowname;
};


struct when {
	int lineno;
	int colno;
	struct expr_str* when_expr;
	s_commands *when_commands;
	
};


typedef struct when* when_ptr;

struct whens {
	when_ptr whens<>;
};

struct struct_case_cmd  {
	struct expr_str* case_expr;
	struct whens *whens;
	s_commands *otherwise;
	int block_id;
};


struct struct_todo_cmd  {
	struct expr_str* todo_expr;
	struct whens *whens;
	s_commands *always;
	int block_id;
};

struct struct_output_cmd {
	str repname;
	str n_namespace;
	struct expr_str_list* expressions;
};



struct struct_term_rep_cmd {
	str repname;
	str n_namespace;
};


enum e_clear {
	E_CLR_SCREEN,
	E_CLR_WINDOW,
	E_CLR_STATUS,
	E_CLR_FORM,
	E_CLR_FORM_DEFAULTS,
	E_CLR_FIELDS,
	E_CLR_FIELDS_TO_DEFAULT
	
};


union clear_data switch (enum e_clear clr_type) 
{
	case E_CLR_SCREEN: void;
	case E_CLR_FORM_DEFAULTS: void;
	case E_CLR_FORM: void;

	case E_CLR_WINDOW: /*! struct expr_str * window; !*/
	case E_CLR_STATUS: struct expr_str * window;

	case E_CLR_FIELDS: /*! struct fh_field_list *fields; !*/
	case E_CLR_FIELDS_TO_DEFAULT: struct fh_field_list *fields;
};

struct struct_clear_cmd {
	clear_data clr_data;
	enum e_boolean todefaults;
};


struct struct_sql_cmd {
	struct expr_str * connid;
	str sql;
};
struct struct_sql_debug_file_cmd {
	struct expr_str * connid;
	struct expr_str * debugfile;
};



struct struct_select_cmd {
	struct expr_str * connid;
	struct s_select *sql;
	str forupdate;
};

struct struct_skip_cmd {
	struct expr_str *skip_amt;
};

struct struct_skip_by_cmd {
	struct expr_str *skip_amt;
};

struct struct_skip_to_cmd {
	struct expr_str *skip_amt;
};

struct struct_sql_transact_cmd {
	struct expr_str * connid;
	int trans;
};

struct struct_set_database_cmd {
	struct expr_str* set_dbname;
	enum e_boolean exclusive_mode;
	struct expr_str *sqltype;
};

struct struct_whenever_cmd {
	int whencode;
	str whento;
};


struct struct_sql_block_cmd {
	struct expr_str *connid;
	struct expr_str_list* list;
	int convert;
};



struct struct_need_cmd {
	struct expr_str* expr;
};


struct struct_print_cmd {
	struct expr_str_list* print_expr;
	enum e_boolean semi;
};


struct struct_print_file_cmd {
	struct expr_str *filename;
	enum e_boolean semi;
};


struct struct_print_img_cmd {
	struct expr_str *var;
	struct expr_str* scale_x;
	struct expr_str* scale_y;
	str img_type;
	enum e_boolean semi;	
};


struct struct_pause_cmd {
	struct expr_str *pause_msg;
};


enum e_event {
	EVENT_BEF_ROW,
	EVENT_AFT_ROW,
	EVENT_BEFORE_DELETE,
	EVENT_AFTER_DELETE,
	EVENT_BEFORE_INSERT,
	EVENT_AFTER_INSERT,
	EVENT_BEFORE_INSERT_DELETE,
	EVENT_AFTER_INSERT_DELETE,
	EVENT_ON_IDLE,
	EVENT_ON_INTERVAL,
	EVENT_ON_TIME,
	EVENT_KEY_PRESS,
	EVENT_ANYKEY_PRESS,
	EVENT_ON_ACTION,
	EVENT_AFTER_INPUT,
	EVENT_BEFORE_INPUT,
	EVENT_BEFORE_FIELD,
	EVENT_AFTER_DISPLAY,
	EVENT_BEFORE_DISPLAY,
	EVENT_AFTER_CONSTRUCT,
	EVENT_BEFORE_CONSTRUCT,
	EVENT_BEFORE_MENU,
	EVENT_AFTER_FIELD,
	EVENT_MENU_COMMAND,

/* formhandler events */
	EVENT_BEFORE_OPEN_FORM,
	EVENT_AFTER_EVENT,
	EVENT_BEFORE_CLOSE_FORM,
	EVENT_BEFORE_ANY,
	EVENT_AFTER_ANY,
	EVENT_BEFORE,
	EVENT_AFTER,
	EVENT_BEFORE_EVENT,
	EVENT_ON,
	EVENT_ON_CHANGE,
	EVENT_AFTER_INP_CLEAN,
	EVENT_BEFORE_DIALOG,
	EVENT_AFTER_DIALOG,
	EVENT_BEFORE_PROMPT
};

struct s_onaction {
	str actionName;
	str_list *key_list;
};

struct menuoption {
	str_list *keys;
	int helpno;
	struct expr_str*  shortname;
	struct expr_str* longname;
};

union event_data switch (enum e_event event_type) {
	case EVENT_BEF_ROW: void;
	case EVENT_AFT_ROW: void;
	case EVENT_BEFORE_DELETE: void;
	case EVENT_AFTER_DELETE: void;
	case EVENT_BEFORE_INSERT: void;
	case EVENT_AFTER_INSERT: void;
	case EVENT_BEFORE_OPEN_FORM: void;
	case EVENT_BEFORE_INSERT_DELETE: void;
	case EVENT_AFTER_INSERT_DELETE: void;
	case EVENT_AFTER_INP_CLEAN: void;
	case EVENT_ANYKEY_PRESS: void;

	case EVENT_BEFORE_DIALOG: void;
	case EVENT_AFTER_DIALOG: void;
	case EVENT_BEFORE_PROMPT: void;

	case EVENT_ON_IDLE: int idle_n;
	case EVENT_ON_INTERVAL: int interval_n;
	case EVENT_ON_TIME: int time_n;

	case EVENT_ON_ACTION: struct s_onaction *on_action_s;

	case EVENT_AFTER_INPUT: void;
	case EVENT_BEFORE_INPUT:  void;

	case EVENT_AFTER_DISPLAY: void;
	case EVENT_BEFORE_DISPLAY:  void;
	case EVENT_AFTER_CONSTRUCT: void;
	case EVENT_BEFORE_CONSTRUCT:  void;
	case EVENT_BEFORE_MENU:  void;

	case EVENT_BEFORE_EVENT: void;
	case EVENT_BEFORE_FIELD: /*! struct fh_field_list *before_after_field; !*/
	case EVENT_ON_CHANGE: /*! struct fh_field_list *before_after_field; !*/
	case EVENT_AFTER_FIELD: struct fh_field_list *before_after_field;

	case EVENT_MENU_COMMAND : menuoption *mnoption;
	case EVENT_AFTER_EVENT: void;
	case EVENT_BEFORE_CLOSE_FORM: void;
	case EVENT_BEFORE_ANY: void;
	case EVENT_AFTER_ANY: void;

	case EVENT_ON:  /*! str_list *slist; !*/ /* str_list *on; */
	case EVENT_KEY_PRESS: 	/*! str_list *slist; !*/ /* key; */
	case EVENT_BEFORE: 	/*! str_list *slist;  !*/   /* before; */
	case EVENT_AFTER: 	str_list *slist; /* after; */
};


struct on_event {
	event_data evt_data;
	s_commands *on_event_commands;
	int lineno;
	int colno;
};


typedef struct on_event* on_event_ptr;

struct on_events {
	on_event_ptr event<>;
};

struct struct_menu_cmd {
	struct expr_str *menu_title;
	struct attrib *menu_attrib;
	struct on_events* events;
	int sio;
	int blockid;
	struct expr_str *menu_attrib_comment;
	struct expr_str *menu_attrib_style;
	struct expr_str *menu_attrib_image;
	struct expr_str *menu_attrib_normal;
	struct expr_str *menu_attrib_highlight;
};


struct struct_prompt_cmd {
	struct expr_str_list*prompt_str;
	struct attrib *prompt_str_attrib;
	struct attrib *prompt_fld_attrib;
	enum e_boolean for_char;
	struct expr_str* promptvar;
	int helpno;
	struct on_events* events;
	int sio;
	int blockid;
};

struct struct_display_array_cmd {
	struct expr_str * srec;
	struct expr_str * arrayname;
	struct attrib *attributes;
        struct on_events* events;
	struct fh_field_entry* scroll_using;
	int helpno;
	int sio;
	int blockid;
	str slice;
	int slice_start;
	int slice_end;
};


struct struct_input_cmd {
	struct expr_str_list* variables;
	struct fh_field_list* field_list;
        struct on_events* events;
	struct attrib *attributes;
	enum e_boolean by_name;
	enum e_boolean without_defaults;
	int helpno;
	int sio;
	int blockid;
};

struct cons_list_entry {
	str tabname;
	str colname;
};


typedef struct cons_list_entry* cons_list_entry_ptr;
struct cons_list {
	cons_list_entry_ptr list<>;
};




struct struct_input_array_cmd {
	struct expr_str *srec;
	struct expr_str *arrayname;
	struct attrib *attributes;
	struct on_events *events;
	e_boolean without_defaults;
	int helpno;
	int sio;
	int blockid;
	str slice;
	int slice_start;
	int slice_end;
};


struct struct_construct_cmd {
	enum e_boolean by_name;
	struct expr_str* constr_var;
	cons_list* con_columns;
	struct fh_field_list* list;
        struct on_events* events;
	struct attrib *attributes;
	enum e_boolean without_defaults;
	int helpno;
	int sio;
	int blockid;
	struct expr_str* callback_function;
};

/* *********************************** */


struct user_details {
	struct expr_str *username;
	struct expr_str *password;
};

struct struct_free_rep_cmd {
	str repname;
	str n_namespace;
};



struct struct_alloc_arr_cmd {
	struct expr_str *variable;
};

struct struct_dealloc_arr_cmd {
	struct expr_str *variable;
};

struct struct_resize_arr_cmd {
	struct expr_str *variable;
};

struct struct_enable_cmd {
	struct fh_field_list *srec;
};

struct struct_enable_form_cmd {
	struct expr_str* formname;
	struct fh_field_list *srec;
};

struct struct_disable_cmd {
	struct fh_field_list *srec;
};

struct struct_disable_form_cmd {
	struct expr_str* formname;
	struct fh_field_list *srec;
};

struct struct_msg_box_cmd {
	struct expr_str_list *msg;
	struct expr_str_list *caption;
	int icon;
	int buttons;
	int default_button;
	int disable;
	struct expr_str *returning;
};

struct struct_next_form_cmd {
	str form;
	str field;
};

struct struct_call_shared_cmd {
	str niy;
};


/*
struct struct_gui_prompt_cmd {
	str niy;
};
*/

struct struct_open_statusbox_cmd {
	str name;
	struct expr_str *at_x;
	struct expr_str *at_y;
	struct expr_str *sz_width;
	struct expr_str *sz_height;
};




struct struct_set_session_cmd {
	str session_type;
	struct expr_str *s1;
	struct expr_str *s2;
	struct expr_str *s3;
};

struct vname {
	str name;
	str alias;
};

struct vname_name_list { /* NAMELIST */
	vname names<>;
};

enum e_constant_type {
		CONST_TYPE_CHAR  ,
		CONST_TYPE_FLOAT ,
		CONST_TYPE_INTEGER,
		CONST_TYPE_IDENT
};

union constant_data switch (enum e_constant_type consttype) {
	case CONST_TYPE_CHAR: 	str data_c;
	case CONST_TYPE_IDENT: 	str data_ident;
	case CONST_TYPE_INTEGER: int data_i;
	case CONST_TYPE_FLOAT: double data_f;
};

struct linked_variable
{
  str tabname;
  struct vname_name_list col_list;
};


typedef struct variable* variable_ptr;


struct assoc_array_variable
{
  variable_ptr variable;
  int size;
  int char_size;
};



struct simple_variable
 {
  int datatype;                 /* Integer data type */
  int dimensions[2];            /* Size - eg char(5), or decimal(16,2) */
  struct expr_str *defaultvalue;
};


struct record_variable
{
  variable_ptr variables<>;  		/* List of pointers to the variables */
  int record_alloc;             		/* Number of slots allocated */
  struct linked_variable *linked;       	/* Link to any table + pk or 0 */
  str user_ptr;
};


struct object_variable {
	str class_name;
	variable_ptr definition;
};



struct assoc_subscript {
	str subscript_string;	
	struct expr_str *subscript_value;
};


enum e_variable_type {
        VARIABLE_TYPE_SIMPLE   ,
        VARIABLE_TYPE_RECORD    ,
        VARIABLE_TYPE_ASSOC     ,
        VARIABLE_TYPE_CONSTANT  ,
        VARIABLE_TYPE_FUNCTION_DECLARE  ,
        VARIABLE_TYPE_OBJECT    ,
	VARIABLE_TYPE_TYPE_DECLARATION,
	VARIABLE_TYPE_USERDTYPE
};

union variable_data switch ( enum e_variable_type variable_type) {
        case VARIABLE_TYPE_SIMPLE   		: struct simple_variable v_simple;
        case VARIABLE_TYPE_RECORD    		: struct record_variable v_record;
        case VARIABLE_TYPE_ASSOC     		: struct assoc_array_variable v_assoc;
        case VARIABLE_TYPE_CONSTANT  		: constant_data v_const;
        case VARIABLE_TYPE_FUNCTION_DECLARE  	: void;
        case VARIABLE_TYPE_OBJECT 		: struct object_variable v_object;
	case VARIABLE_TYPE_TYPE_DECLARATION	: struct variable *type_declaration;
	case VARIABLE_TYPE_USERDTYPE		: str datatypeName;

};

struct variable
{
  struct vname_name_list names;
  str defsrc;
  char user_system;
  enum e_scope escope;
  int is_static;
  int is_extern;
  int arr_subscripts<>;
  variable_data var_data;
  str src_module;
  int usage;
  int assigned;
  int flags;
  int lineno;
};


struct lint_warning {
	int lineno;
	str warning;
};


struct variable_list {
	variable_ptr variables<>;
	int sorted_list;
};


/* Stored Procedure (SPL language) data 

 Also -  struct s_spl_block  is defined a little later...
*/

struct s_create_proc_data_p {
	variable_ptr parameters<>;
};
struct s_create_proc_data_r {
	variable_ptr returning<>;
};


struct create_proc_data {
	str funcname;
	struct s_create_proc_data_p params;
	struct s_create_proc_data_r returning;
	struct s_spl_block *block;
	struct expr_str_list *document;
	struct expr_str *listing;
	enum e_boolean isDBA;
};

	

struct struct_create_proc_cmd {
	struct expr_str *connid;
	struct create_proc_data *create_proc;
};


struct struct_execute_procedure_cmd {
	struct expr_str *connid;
	str funcname;
	struct s_select_list_item_list* parameters;
};

struct struct_spl_system_cmd {
	struct expr_str *cmd;
};


struct  struct_spl_let_cmd {
	struct str_list *vars;
        struct expr_str_list *values;
};

struct  struct_spl_raise_exception_cmd {
	struct expr_str *sql_err;
	struct expr_str *isam_err;
	struct expr_str *err_text;
};


struct spl_if_cond {
	struct expr_str* test_expr;
	struct s_spl_block *commands;
};

struct spl_if_conds {
	spl_if_cond conditions<>;
};

struct  struct_spl_if_cmd {
	spl_if_conds conditions;
};

struct  struct_spl_while_cmd {
	struct expr_str *condition;
	struct s_spl_block *block;
};


struct  struct_spl_return_cmd {
	struct expr_str_list *rvals;	
	int withResume;
};

struct struct_spl_block_cmd {
	struct s_spl_block *block;
};

struct  struct_spl_trace_cmd {
	struct expr_str *trace_expr;
};

struct  struct_spl_for_cmd {
	str vname;
	struct expr_str_list *value_list;
	struct s_spl_block *block;
};

struct  struct_spl_on_exception_cmd {
	struct list_of_integers *exception_list;
	struct str_list * set_list;
	struct s_spl_block *block;
	int resume;

};


struct  struct_spl_foreach_select_cmd {
	int withHold;
	str cursorName;
	struct s_select *select_stmt;
	struct s_spl_block *block;
};


struct s_spl_execute {
	str proc_name;
	struct expr_str_list *parameters;
};

struct  struct_spl_call_cmd {
	struct s_spl_execute *fcall;
	str_list *return_variables;
};

struct  struct_spl_foreach_execute_cmd {
	struct s_spl_execute *fcall;
	str_list *into_vars;
	struct s_spl_block *block;
};

struct struct_whenever_signal_cmd {

	str function_name;
	int sigtype;

};


/* -- PLSQL START */

/*
 s_plsql_defineStmt_ptr define<>;
 command_ptr cmds<>;
 s_plsql_exceptionHandler_ptr exceptions<>;
*/
struct s_plsql_defineStmt_table {
	str typeName;
	str typeSpec;
	str index;
};


struct s_plsql_select_cmd {
	struct s_select *sql;
};

struct s_plsql_update_cmd {
 	struct expr_str *connid;
        str table;
        str_list *column_list;
        struct s_select_list_item_list *value_list;
        struct expr_str *where_clause;
};

struct s_plsql_delete_cmd {
	str table;
        struct expr_str *where_clause;
};

struct s_plsql_insert_cmd {
        str table;
        str_list *column_list;
        struct s_select_list_item_list *value_list;
        struct s_select *subselect;
};

struct s_plsql_caseEntry {
	struct s_select_list_item *condition;
	s_commands commands;
};

struct s_plsql_execute_immediate_cmd {
	struct s_select_list_item *sql;
	str usingBlock;
};

struct s_plsql_assign_cmd {
	struct s_select_list_item *variable;
	struct s_select_list_item *value;
};


struct s_plsql_call_cmd {
	str call;
	struct s_select_list_item_list *parameters;
};


struct s_plsql_case_cmd {
	struct s_select_list_item *masterCondition;
	s_plsql_caseEntry_ptr entries<>;
	s_commands elseEntryCommands;
};

struct s_plsql_rollback_cmd {
	str savePointName;
};

struct s_plsql_savepoint_cmd {
	str savePointName;
};

struct s_plsql_while_cmd {
	struct s_select_list_item *condition;
	s_commands commands;
};



struct s_plsql_defineStmt_record {
	str typeName;
	s_plsql_specs_ptr specs<>;
};

struct s_plsql_defineStmt_subtype {
	str typeName;
	struct s_plsql_specs *spec;
};


struct s_plsql_defineStmt_define {
	str name;
	str dtype;
	int isConstant;
	struct s_select_list_item *initialValue;
};

struct s_plsql_defineStmt_cursor {
	str name;
	struct s_select *selectStmt;
	s_plsql_parameter_ptr parameters<>;
};

enum s_plsql_defineStmt_types {
	EDS_TYPETABLE,
	EDS_TYPERECORD,
	EDS_SUBTYPE,
	EDS_DEFINE,
	EDS_CURSOR
};

union s_plsql_defineStmt switch (enum s_plsql_defineStmt_types type) {

	case EDS_TYPETABLE:
		struct s_plsql_defineStmt_table table;

	case EDS_TYPERECORD:
		struct s_plsql_defineStmt_record record;

	case EDS_SUBTYPE:
		struct s_plsql_defineStmt_subtype subtype;

	case EDS_DEFINE:
		struct s_plsql_defineStmt_define define;

	case EDS_CURSOR:
		struct s_plsql_defineStmt_cursor cursor;
};



struct s_plsql_block_cmd {
	s_plsql_defineStmt_ptr define<>;
	s_commands commands;
	s_plsql_exceptionHandler_ptr exceptions<>;
};


struct s_plsql_if_cond {
	struct s_select_list_item* test_expr;
	s_commands commands;
};

struct s_plsql_if_conds {
	s_plsql_if_cond conditions<>;
};

struct  s_plsql_if_cmd {
	s_plsql_if_conds conditions;
};


struct struct_label_cmd {
	str label;
};

struct s_plsql_package {
	str packageName;
 	int isBody;
	s_plsql_defineStmt_ptr define<>;
	s_plsql_packageEntries_ptr entries<>;
};







struct s_plsql_exceptionHandler {
	str names;
	s_commands commands;
};




enum s_plsql_packageEntries_type {
	PE_FUNCTION,
	PE_PROCEDURE,
	PE_DEFINE,
	PE_CMD
};

struct s_plsql_function_body {
	s_plsql_defineStmt_ptr define<>;
	s_commands commands;
	s_plsql_exceptionHandler_ptr exceptions<>;
};

struct s_plsql_function {
	str functionName;
	s_plsql_parameter_ptr parameters<>;
	str returnDtype;
	s_plsql_function_body *functionBody;
};


union s_plsql_packageEntries switch (enum s_plsql_packageEntries_type type) {
	case PE_FUNCTION:
		 /*!  struct s_plsql_function function; !*/

	case PE_PROCEDURE:
		 struct s_plsql_function function;

	case PE_DEFINE:
		struct s_plsql_defineStmt *define;

	case PE_CMD:
		struct command *cmd;
	
};

struct s_plsql_dtypeAndDefault  {
	str dtype;
	struct s_select_list_item *defaultValue;
};

struct s_plsql_parameter {
	str name;
	str inOut;
	struct s_plsql_dtypeAndDefault *dtypeAndDefault;
};






struct s_plsql_specs {
	str name;
	str dataType;
	struct s_select_list_item * initialValue;
};

struct s_plsql_business_rule_cmd {
	str comment_text;
};

struct s_plsql_exit_cmd {
	str label;
	struct s_select_list_item *exit_condition;
};

struct s_plsql_return_cmd {
	struct s_select_list_item_list *rvals;
};

struct s_plsql_label_cmd {
	str name;
	s_plsql_defineStmt_ptr define<>;
	s_commands commands;
	s_plsql_exceptionHandler_ptr exceptions<>;
};


struct s_plsql_loop_cmd {
	str name;
	struct s_select_list_item *condition;
	s_commands commands;
};

struct s_plsql_for_cmd {
	str variable;
	struct s_select_list_item *from;
	struct s_select_list_item *to;
	s_commands commands;
};

struct s_plsql_for_cursor_cmd {
	str variable;
	str cursorname;
	struct s_select_list_item_list *parameters;
	s_commands commands;
};



union command_data switch (enum cmd_type type) {
	case E_CMD_STOP_RPC_CMD: void;
	case E_CMD_PAUSE_SCREEN_ON_CMD: void;
	case E_CMD_PAUSE_SCREEN_OFF_CMD: void;
	case E_CMD_SKIP_TO_TOP_CMD: void;
	case E_CMD_DONE_CMD: void;
	case E_CMD_ACCEPT_CMD: void;
	case E_CMD_PLSQL_NULL_CMD: void;

	case E_CMD_LAST: void;
	
	case E_CMD_START_RPC_CMD: struct_start_rpc_cmd start_rpc_cmd;
	case E_CMD_CALL_CMD: struct_call_cmd call_cmd;
	case E_CMD_CANCEL_CMD: struct_cancel_cmd cancel_cmd;
	case E_CMD_CASE_CMD: struct_case_cmd case_cmd;
	case E_CMD_CLOSE_CMD: struct_close_cmd close_cmd;
	case E_CMD_CLOSE_SQL_CMD: struct_close_sql_cmd close_sql_cmd;
	case E_CMD_SQL_DEBUG_FILE_CMD: struct_sql_debug_file_cmd sql_debug_file_cmd;
	case E_CMD_CODE_CMD: struct_code_cmd code_cmd;
	case E_CMD_CONSTRUCT_CMD: struct_construct_cmd construct_cmd;
	case E_CMD_DEFER_CMD: struct_defer_cmd defer_cmd;
	case E_CMD_DISPLAY_B_N_CMD: struct_display_b_n_cmd display_b_n_cmd;
	case E_CMD_DISPLAY_CMD: struct_display_cmd display_cmd;
	case E_CMD_DISPLAY_FORM_CMD: struct_display_form_cmd display_form_cmd;
	case E_CMD_DISPLAY_ARRAY_CMD: struct_display_array_cmd display_array_cmd;
	case E_CMD_ALLOC_ARR_CMD: struct_alloc_arr_cmd alloc_arr_cmd;
	case E_CMD_DEALLOC_ARR_CMD: struct_dealloc_arr_cmd dealloc_arr_cmd;
	case E_CMD_RESIZE_ARR_CMD: struct_resize_arr_cmd resize_arr_cmd;
	case E_CMD_ERROR_CMD: struct_error_cmd error_cmd;
	case E_CMD_EXT_CMD: struct_ext_cmd ext_cmd;
	case E_CMD_CONTINUE_CMD: struct_continue_cmd continue_cmd;
	case E_CMD_EXIT_PROG_CMD: struct_exit_prog_cmd exit_prog_cmd;
	case E_CMD_FOR_CMD: struct_for_cmd for_cmd;
	case E_CMD_FOR_EVERY_PAGE_CMD: struct_for_every_page_cmd for_every_page_cmd;
	case E_CMD_ASSIGN_FROM_JSON_CMD: struct_assign_from_json_cmd assign_from_json_cmd;
	case E_CMD_FOREACH_CMD: struct_foreach_cmd foreach_cmd;
	case E_CMD_FOREACH_WITH_SELECT_CMD: struct_foreach_with_select_cmd foreach_with_select_cmd;
	case E_CMD_FREE_CMD: struct_free_cmd free_cmd;
	case E_CMD_FREE_BLOB_CMD: struct_free_blob_cmd free_blob_cmd;
	case E_CMD_GOTO_CMD: struct_goto_cmd goto_cmd;
	case E_CMD_CHECK_MENU_CMD: struct_check_menu_cmd check_menu_cmd;
	case E_CMD_UNCHECK_MENU_CMD: struct_uncheck_menu_cmd uncheck_menu_cmd;
	case E_CMD_DISABLE_MENU_CMD: struct_disable_menu_cmd disable_menu_cmd;
	case E_CMD_ENABLE_MENU_CMD: struct_enable_menu_cmd enable_menu_cmd;
	case E_CMD_MSG_BOX_CMD: struct_msg_box_cmd msg_box_cmd;
	case E_CMD_IF_CMD: struct_if_cmd if_cmd;
	case E_CMD_INIT_CMD: struct_init_cmd init_cmd;
	case E_CMD_NEXT_FIELD_CMD: struct_next_field_cmd next_field_cmd;
	case E_CMD_NEXT_FORM_CMD: struct_next_form_cmd next_form_cmd;
	case E_CMD_INPUT_CMD: struct_input_cmd input_cmd;
	case E_CMD_INPUT_ARRAY_CMD: struct_input_array_cmd input_array_cmd;
	case E_CMD_SCROLL_CMD: struct_scroll_cmd scroll_cmd;
	case E_CMD_LABEL_CMD: struct_label_cmd label_cmd;
	case E_CMD_LET_CMD: struct_let_cmd let_cmd;
	case E_CMD_MLET_CMD: struct_mlet_cmd mlet_cmd;
	case E_CMD_LOCATE_CMD: struct_locate_cmd locate_cmd;
	case E_CMD_AT_TERM_CMD: struct_at_term_cmd at_term_cmd;
	case E_CMD_RETURN_CMD: struct_return_cmd return_cmd;
	case E_CMD_MENU_CMD: struct_menu_cmd menu_cmd;
	case E_CMD_NEXT_OPTION_CMD: struct_next_option_cmd next_option_cmd;
	case E_CMD_SHOW_OPTION_CMD: struct_show_option_cmd show_option_cmd;
	case E_CMD_HIDE_OPTION_CMD: struct_hide_option_cmd hide_option_cmd;
	case E_CMD_MESSAGE_CMD: struct_message_cmd message_cmd;
	case E_CMD_OPEN_WINDOW_CMD: struct_open_window_cmd open_window_cmd;
	case E_CMD_OPEN_STATUSBOX_CMD: struct_open_statusbox_cmd open_statusbox_cmd;
	case E_CMD_OPEN_FORM_CMD: struct_open_form_cmd open_form_cmd;
	case E_CMD_OPEN_FORM_GUI_CMD: struct_open_form_gui_cmd open_form_gui_cmd;
	case E_CMD_OPEN_CURSOR_CMD: struct_open_cursor_cmd open_cursor_cmd;
	case E_CMD_CONNECT_CMD: struct_connect_cmd connect_cmd;
	case E_CMD_OPTIONS_CMD: struct_options_cmd options_cmd;
	case E_CMD_PREPARE_CMD: struct_prepare_cmd prepare_cmd;
	case E_CMD_EXECUTE_CMD: struct_execute_cmd execute_cmd;
	case E_CMD_EXECUTE_IMMEDIATE_CMD: struct_execute_immediate_cmd execute_immediate_cmd;
	case E_CMD_PROMPT_CMD: struct_prompt_cmd prompt_cmd;
	case E_CMD_START_CMD: struct_start_cmd start_cmd;
	case E_CMD_CONVERT_CMD: struct_convert_cmd convert_cmd;
	case E_CMD_FREE_REP_CMD: struct_free_rep_cmd free_rep_cmd;
	case E_CMD_OUTPUT_CMD: struct_output_cmd output_cmd;
	case E_CMD_FINISH_CMD: struct_finish_cmd finish_cmd;
	case E_CMD_TERM_REP_CMD: struct_term_rep_cmd term_rep_cmd;
	case E_CMD_NEED_CMD: struct_need_cmd need_cmd;
	case E_CMD_SKIP_CMD: struct_skip_cmd skip_cmd;
	case E_CMD_SKIP_BY_CMD: struct_skip_by_cmd skip_by_cmd;
	case E_CMD_SKIP_TO_CMD: struct_skip_to_cmd skip_to_cmd;
	case E_CMD_PRINT_CMD: struct_print_cmd print_cmd;
	case E_CMD_PRINT_FILE_CMD: struct_print_file_cmd print_file_cmd;
	case E_CMD_PRINT_IMG_CMD: struct_print_img_cmd print_img_cmd;
	case E_CMD_PAUSE_CMD: struct_pause_cmd pause_cmd;
	case E_CMD_RUN_CMD: struct_run_cmd run_cmd;
	case E_CMD_RUN_WAITING_FOR_CMD: struct_run_waiting_for_cmd run_waiting_for_cmd;
	case E_CMD_SLEEP_CMD: struct_sleep_cmd sleep_cmd;
	case E_CMD_SQL_BLOCK_CMD: struct_sql_block_cmd sql_block_cmd;
	case E_CMD_VALIDATE_CMD: struct_validate_cmd validate_cmd;
	case E_CMD_WHENEVER_CMD: struct_whenever_cmd whenever_cmd;
	case E_CMD_WHILE_CMD: struct_while_cmd while_cmd;
	case E_CMD_CLEAR_CMD: struct_clear_cmd clear_cmd;
	case E_CMD_CURRENT_WIN_CMD: struct_current_win_cmd current_win_cmd;
	case E_CMD_SHOW_CMD: struct_show_cmd show_cmd;
	case E_CMD_HIDE_CMD: struct_hide_cmd hide_cmd;
	case E_CMD_MOVE_CMD: struct_move_cmd move_cmd;
	case E_CMD_PUT_CMD: struct_put_cmd put_cmd;
	case E_CMD_UNLOAD_CMD: struct_unload_cmd unload_cmd;
	case E_CMD_LOAD_CMD: struct_load_cmd load_cmd;
	case E_CMD_SQL_CMD: struct_sql_cmd sql_cmd;
	case E_CMD_SQL_TRANSACT_CMD: struct_sql_transact_cmd sql_transact_cmd;
	case E_CMD_SELECT_CMD: struct_select_cmd select_cmd;
	case E_CMD_PLSQL_SELECT_CMD: s_plsql_select_cmd plsql_select_cmd;
	case E_CMD_PLSQL_UPDATE_CMD: s_plsql_update_cmd plsql_update_cmd;
	case E_CMD_PLSQL_INSERT_CMD: s_plsql_insert_cmd plsql_insert_cmd;
	case E_CMD_PLSQL_DELETE_CMD: s_plsql_delete_cmd plsql_delete_cmd;
	case E_CMD_FLUSH_CMD: struct_flush_cmd flush_cmd;
	case E_CMD_DECLARE_CMD: struct_declare_cmd declare_cmd;
	case E_CMD_SET_DATABASE_CMD: struct_set_database_cmd set_database_cmd;
	case E_CMD_FETCH_CMD: struct_fetch_cmd fetch_cmd;
	case E_CMD_SHOW_MENU_CMD : struct_show_menu_cmd show_menu_cmd;
	case E_CMD_ENABLE_CMD: struct_enable_cmd enable_cmd;

	case E_CMD_UPDATE_CMD: struct_update_cmd update_cmd;
	case E_CMD_INSERT_CMD: struct_insert_cmd insert_cmd;
	case E_CMD_DELETE_CMD: struct_delete_cmd delete_cmd;

	case E_CMD_ENABLE_FORM_CMD: struct_enable_form_cmd enable_form_cmd;
	case E_CMD_DISABLE_CMD: struct_disable_cmd disable_cmd;
	case E_CMD_DISABLE_FORM_CMD: struct_disable_form_cmd disable_form_cmd;
	case E_CMD_PDF_CALL_CMD: struct_pdf_call_cmd pdf_call_cmd;
	case E_CMD_SET_SESSION_CMD: struct_set_session_cmd set_session_cmd;

	case E_CMD_LINT_IGNORE_CMD: struct_lint_ignore_cmd lint_ignore_cmd;
	case E_CMD_LINT_EXPECT_CMD: struct_lint_expect_cmd lint_expect_cmd;
	case E_CMD_COPYBACK_CMD: struct_copyback_cmd copyback_cmd;
	case E_CMD_SORT_CMD: struct_sort_cmd sort_cmd;
	case E_CMD_CREATE_PROCEDURE_CMD : struct_create_proc_cmd create_proc_cmd;
	case E_CMD_SPL_SYSTEM_CMD: struct_spl_system_cmd spl_system_cmd;
	case E_CMD_SPL_FOREACH_SELECT_CMD: struct_spl_foreach_select_cmd spl_foreach_select_cmd ;

	case E_CMD_SPL_FOREACH_EXECUTE_CMD: struct_spl_foreach_execute_cmd spl_foreach_execute_cmd;
	case E_CMD_SPL_LET_CMD: struct_spl_let_cmd spl_let_cmd;
	case E_CMD_SPL_RAISE_EXCEPTION_CMD: struct_spl_raise_exception_cmd spl_raise_exception_cmd;
	case E_CMD_SPL_ON_EXCEPTION_CMD: struct_spl_on_exception_cmd spl_on_exception_cmd;
	case E_CMD_SPL_IF_CMD: struct_spl_if_cmd spl_if_cmd;
	case E_CMD_SPL_WHILE_CMD: struct_spl_while_cmd spl_while_cmd;
	case E_CMD_SPL_FOR_CMD: struct_spl_for_cmd spl_for_cmd ;
	case E_CMD_SPL_CALL_CMD: struct_spl_call_cmd spl_call_cmd ;
	case E_CMD_SPL_TRACE_CMD: struct_spl_trace_cmd spl_trace_cmd ;
	case E_CMD_SPL_RETURN_CMD: struct_spl_return_cmd spl_return_cmd ;
	case E_CMD_SPL_BLOCK_CMD: struct_spl_block_cmd spl_block_cmd ;
	case E_CMD_EXECUTE_PROCEDURE_CMD: struct_execute_procedure_cmd execute_procedure_cmd ;
	case E_CMD_TODO_CMD: struct_todo_cmd todo_cmd;


	case E_CMD_DIALOG_CMD: struct_dialog_cmd dialog_cmd;

	case E_CMD_WHENEVER_SIGNAL_CMD: struct_whenever_signal_cmd whenever_signal_cmd ;

	case E_CMD_PLSQL_BUSINESS_RULE_CMD: s_plsql_business_rule_cmd plsql_business_rule;
	case E_CMD_PLSQL_EXIT_CMD: s_plsql_exit_cmd plsql_exit;
	case E_CMD_PLSQL_IF_CMD: s_plsql_if_cmd plsql_if;
	case E_CMD_PLSQL_RETURN_CMD: s_plsql_return_cmd plsql_return;
	case E_CMD_PLSQL_LABEL_CMD: s_plsql_label_cmd plsql_label;
	case E_CMD_PLSQL_LOOP_CMD: s_plsql_loop_cmd plsql_loop;
	case E_CMD_PLSQL_FOR_CMD: s_plsql_for_cmd plsql_for;
	case E_CMD_PLSQL_FOR_CURSOR_CMD: s_plsql_for_cursor_cmd plsql_for_cursor;
	case E_CMD_PLSQL_EXECUTE_IMMEDIATE_CMD: s_plsql_execute_immediate_cmd plsql_execute_immediate;

	case E_CMD_PLSQL_ASSIGN_CMD: s_plsql_assign_cmd plsql_assign;
	case E_CMD_PLSQL_BLOCK_CMD: s_plsql_block_cmd plsql_block;
	case E_CMD_PLSQL_CALL_CMD: s_plsql_call_cmd plsql_call;
	case E_CMD_PLSQL_CASE_CMD: s_plsql_case_cmd plsql_case;
	case E_CMD_PLSQL_ROLLBACK_CMD: s_plsql_rollback_cmd plsql_rollback;
	case E_CMD_PLSQL_SAVEPOINT_CMD: s_plsql_savepoint_cmd plsql_savepoint;
	case E_CMD_PLSQL_WHILE_CMD: s_plsql_while_cmd plsql_while;

};



struct fgl_comment {
	int lineno;
	int colno;
	int printed;
	str comment;
	char type;
};

struct cmd_int_list {
	int int_vals<>;
};

struct command {
	command_data cmd_data; /* defined later */
	str comment;
	int lineno;
	int colno;
	str module;
	struct cmd_int_list *ignore_error_list;
};




enum flist_type {
        FLIST_NORMAL,
        FLIST_SPECIAL
};


struct flist {
        str name;
        enum flist_type type;
        str special;
};


struct file_description {
        str name;
        struct flist list<>;
};



typedef struct module_entry* module_entry_ptr;


struct s_module_entry_ptr_list  {
	module_entry_ptr module_entry_ptr_list<>; 
};

struct s_module_variables {
	variable_list variables;
};
struct s_imported_global_variables {
	variable_list variables;
};
struct s_exported_global_variables {
	variable_list variables;
};


struct s_two_strings {
	str string1;
	str string2;
};

enum e_pragmas {
	E_PRAGMA_SYSTEM_4GL,
	E_PRAGMA_SQL_FEATURE,
	E_PRAGMA_EMULATE_INSERT_CURSOR_FOR,
	E_PRAGMA_COLUMN_IS_SERIAL,
	E_PRAGMA_REPLACE_STRING,
	E_PRAGMA_STOP_REPLACE_STRING,
	E_PRAGMA_IGNORE_FUNCTION,
	E_PRAGMA_FORCE_UI,
	E_PRAGMA_DEBUG_FILE,
	E_PRAGMA_NOSQLCLOBBER,
	E_PRAGMA_NOCLOBBER,
	E_PRAGMA_ALWAYSSQLCLOBBER,
	E_PRAGMA_ALWAYSCLOBBER,
	E_PRAGMA_LINTMODULEISLIBRARY,
	E_PRAGMA_SET_POSTGRESQL_SEARCH_PATH
};


union u_pragmas switch (enum e_pragmas pragma_type) {
        case E_PRAGMA_SYSTEM_4GL:  /*! void; !*/
        case E_PRAGMA_NOSQLCLOBBER:  /*! void; !*/
        case E_PRAGMA_NOCLOBBER:  /*! void; !*/
        case E_PRAGMA_ALWAYSSQLCLOBBER:  /*! void; !*/
        case E_PRAGMA_ALWAYSCLOBBER:  /*! void; !*/
        case E_PRAGMA_LINTMODULEISLIBRARY: void;

        case E_PRAGMA_SQL_FEATURE: /*! str string_value; !*/
        case E_PRAGMA_EMULATE_INSERT_CURSOR_FOR: /*! str string_value; !*/
        case E_PRAGMA_STOP_REPLACE_STRING: /*! str string_value; !*/
        case E_PRAGMA_IGNORE_FUNCTION: /*! str string_value; !*/
        case E_PRAGMA_FORCE_UI: /*! str string_value; !*/
        case E_PRAGMA_DEBUG_FILE: /*! str string_value; !*/
        case E_PRAGMA_SET_POSTGRESQL_SEARCH_PATH: str string_value;

        case E_PRAGMA_REPLACE_STRING: /*! struct s_two_strings string_value; !*/
        case E_PRAGMA_COLUMN_IS_SERIAL:  struct s_two_strings two_string_value; 
		
};



struct globals_definition {
	str mod_dbname;
        str hash;
	str external_datatypes<>;
	u_pragmas pragmas<>;
	str used_object_types<>;
	enum e_boolean schema_only;
	long compiled_time;
	struct s_exported_global_variables  exported_global_variables;
	
};


struct s_dependant_tables {
	str tabname;
	str checksuminfo;
};

struct s_source_code {
	str lines<>;
};


struct module_definition {
	str mod_dbname;
        str hash;
	str n_namespace;
	str force_ui;
	str debug_filename;
	str external_datatypes<>;
	str compile_time_sqltype;
	u_pragmas pragmas<>;
	str used_object_types<>;
	struct fgl_comment comment_list<>;
	struct file_description imported_files<>;
	enum e_boolean schema_only;
	enum e_boolean genStackInfo;
	str module_name;
	long compiled_time;
	struct str_list *global_files;
	struct s_exchange_clobber clobberings<>;
	struct s_dependant_tables dependant_tables<>;
	struct s_module_variables module_variables;
	struct s_imported_global_variables  imported_global_variables;
	struct s_exported_global_variables  exported_global_variables;
	struct str_list imported_global_files_hashes;
	module_entry_ptr module_entries<>;
	str full_path_filename;
	struct s_source_code source_code;
	long moduleIsInLibrary;
};


struct s_unexpanded_list {
	 expr_str_ptr list<>;
};


struct expr_str_list {
        expr_str_ptr list<>;
   	struct s_unexpanded_list unexpanded_list;
};


struct s_expr_op {
        struct expr_str *left;
        struct expr_str *right;
        struct expr_str *escape;
};


struct s_spl_block {
	variable_list variables;
	s_commands *commands;
};



struct s_expr_function_call {
        str functionname;
	str n_namespace;
        struct expr_str_list *parameters;
        str module;
        int line;
};

struct s_expr_pdf_function_call {
        str functionname;
	str n_namespace;
        struct expr_str_list *parameters;
        str module;
        int line;
};

struct s_expr_shared_function_call {
        str lib;
        str functionname;
	str n_namespace;
        struct expr_str_list *parameters;
        str module;
        int line;
};


struct s_expr_infield {
                int sio_id;
                struct fh_field_list *field_list;
                str module;
                int line;
};

struct s_expr_syncfields {
	int sio_id;
	str mode;
        str module;
        int line;
};


struct s_expr_get_fldbuf {
        int sio_id;
        struct fh_field_list *field_list;
        str module;
        int line;
};

struct s_expr_form_is_compiled {
	struct expr_str *formname;
	struct expr_str_list *params;
        str module;
        int line;
};

struct s_expr_field_touched {
        int sio_id;
        struct fh_field_list *field_list;
        str module;
        int line;
};

struct s_expr_wordwrap {
        struct expr_str *expr;
        struct expr_str * wrap_at;
};


struct s_expr_member_function_call_n {
	struct expr_str *var_usage_ptr;
	str funcName;
	str objectType;
	str n_namespace;
	int datatype;
        expr_str_list *parameters;
        str module;
        int line;
};

struct s_expr_dynarr_function_call_n {
	struct expr_str *var_usage_ptr;
	str funcName;
	str n_namespace;
        expr_str_list *parameters;
        str module;
        int line;
};

struct s_expr_extend {
        struct expr_str *expr;
        int to;
};


struct s_expr_external_call {
        str host;
        str func;
        struct expr_str * port;
        str n_namespace;

        struct expr_str_list *parameters;
        int without_waiting;
        str module;
        int line;
};


struct s_expr_current {
        int from;
        int to;
};


struct s_expr_in {
        struct expr_str *expr;
        struct expr_str_list *elist;
};


struct s_expr_datetime {
        str dtval;
        int extend;
};

struct s_expr_tmp {
        str s_str;
        int dtype;
};

struct s_expr_interval {
        str intval;
        int extend;
};

struct s_expr_exists_sq {
	struct s_select *subquery;
};

struct s_expr_in_sq {
        struct expr_str *expr;
	struct s_select *subquery;
};

struct s_expr_cast {
                struct expr_str *expr;
                int target_dtype;
                int src_dtype;
                int notnull;
                int force;
};

struct s_expr_bound_fcall {
        str lib;
	str n_namespace;
        str functionname;
        str module;
        int line;
	struct expr_str_list *values;
};

struct s_expr_agg {
        char agg_type;
        int expr_num;
        int in_group;
	struct expr_str *agg_expr;
	struct expr_str *expr_where;
	int blockid;
	int blockid_always;
	int lineno;
};

struct s_expr_dynarr_extent {
        struct expr_str *var;
        int n;
};


struct s_func {
	str funcname;
	str n_namespace;
};

struct  s_named_param {
	str param_name;
	struct expr_str *param_value;
};


struct s_email_report {
	str report_name;
	struct expr_str *email_addr;
};

enum e_expr_type {
                ET_EXPR_EXPR_LIST,
                ET_EXPR_BINDING,
                ET_EXPR_STRING,
                ET_EXPR_TODAY,
                ET_EXPR_TIME,
                ET_EXPR_LINENO,
                ET_EXPR_PAGENO,
                ET_EXPR_TIME_EXPR,
                ET_EXPR_DATE_EXPR,
                ET_EXPR_NULL,
                ET_EXPR_TRUE,
                ET_EXPR_FALSE,
                ET_EXPR_NOT,
                ET_EXPR_UPSHIFT,
                ET_EXPR_DOWNSHIFT,
                ET_EXPR_EXTEND,
                ET_EXPR_ASCII,
                ET_EXPR_MM,
                ET_EXPR_POINTS,
                ET_EXPR_INCHES,
                ET_EXPR_CURRENT,
                ET_EXPR_OP_MULT,
                ET_EXPR_OP_DIV,
                ET_EXPR_OP_POWER,
                ET_EXPR_OP_ADD,
                ET_EXPR_OP_SUB,
                ET_EXPR_OP_EQUAL,
                ET_EXPR_OP_NOT_EQUAL,
                ET_EXPR_OP_MOD,
                ET_EXPR_OP_USING,
                ET_EXPR_OP_LIKE,
                ET_EXPR_OP_NOT_LIKE,
                ET_EXPR_OP_IN,
                ET_EXPR_OP_NOT_IN,
                ET_EXPR_OP_CONCAT,
                ET_EXPR_OP_MATCHES,
                ET_EXPR_OP_NOT_MATCHES,
                ET_EXPR_OP_CLIP,
                ET_EXPR_OP_LESS_THAN,
                ET_EXPR_OP_LESS_THAN_EQ,
                ET_EXPR_OP_GREATER_THAN,
                ET_EXPR_OP_GREATER_THAN_EQ,
                ET_EXPR_OP_YEAR,
                ET_EXPR_OP_MONTH,
                ET_EXPR_OP_DAY,
                ET_EXPR_OP_HOUR,
                ET_EXPR_OP_MINUTE,
                ET_EXPR_OP_SECOND,
                ET_EXPR_OP_ISNULL,
                ET_EXPR_OP_ISNOTNULL,
                ET_EXPR_OP_SPACES,
                ET_EXPR_OP_AND,
                ET_EXPR_OP_OR,
                ET_EXPR_NEG,
                ET_EXPR_FCALL,
                ET_EXPR_PDF_FCALL,
                ET_EXPR_SHARED_FCALL,
                ET_EXPR_MEMBER_FCALL_NEW,
                ET_EXPR_DYNARR_FCALL_NEW,
                ET_EXPR_COLUMN,
                ET_EXPR_REPORT_EMAIL_NEW,
                ET_EXPR_REPORT_PRINTER,
                ET_EXPR_REPORT_UI,
                ET_EXPR_QUOTED_STRING,
                ET_EXPR_TRANSLATED_STRING,
                ET_EXPR_LITERAL_DOUBLE_STR,
                ET_EXPR_LITERAL_LONG,
                ET_EXPR_LITERAL_STRING, /* original is already quoted.... */
                ET_EXPR_LITERAL_EMPTY_STRING, /* original is already quoted.... */

                ET_EXPR_REDUCED,
                ET_EXPR_EXTERNAL,
                ET_EXPR_GET_FLDBUF,
                ET_EXPR_FORM_IS_COMPILED,
                ET_EXPR_WORDWRAP,
                ET_EXPR_NOT_EXISTS_SUBQUERY,
                ET_EXPR_EXISTS_SUBQUERY,
                ET_EXPR_OP_IN_SUBQUERY,
                ET_EXPR_OP_NOTIN_SUBQUERY,

                ET_EXPR_CAST,
                ET_EXPR_CONCAT_LIST,
                ET_EXPR_YEAR_FUNC,
                ET_EXPR_MONTH_FUNC,
                ET_EXPR_DAY_FUNC,
                ET_EXPR_DATE_FUNC,
                ET_EXPR_TIME_FUNC,
                ET_EXPR_DTVAL,
                ET_EXPR_INFIELD,
                ET_EXPR_SYNCFIELDS,
                ET_EXPR_FIELD_TOUCHED,
                ET_EXPR_NOT_FIELD_TOUCHED,
                ET_EXPR_IVAL_VAL,
                ET_EXPR_TEMP,
                ET_EXPR_BOUND_FCALL,
                ET_EXPR_AGGREGATE,
                ET_EXPR_FGL_SIZEOF,
                ET_EXPR_FGL_ADDRESSOF,
                ET_EXPR_FGL_ISDYNARR_ALLOCATED,
                ET_EXPR_FGL_DYNARR_EXTENTSIZE,
                ET_EXPR_FIELDTOWIDGET,
                ET_EXPR_ID_TO_INT,
		ET_EXPR_FIELDNAME, 
                ET_EXPR_MODULE_FUNC,
		ET_EXPR_IDENTIFIER,
		ET_EXPR_PARAMETER,
		ET_EXPR_VARIABLE_IDENTIFIER,
		ET_EXPR_CACHED, 
		ET_EXPR_MENU_ALL,
		ET_EXPR_VARIABLE_USAGE,
		ET_EXPR_VARIABLE_USAGE_WITH_ASC_DESC,

		ET_EXPR_SQLBLOCK,
		ET_EXPR_SQLBLOCK_TEXT,
		ET_EXPR_SQLBLOCK_INTO,
		ET_EXPR_SELECT_LIST_ITEM,
		ET_EXPR_BRACKET,

	ET_E_V_OR_LIT_VAR,
	ET_E_V_OR_LIT_INT,
	ET_E_V_OR_LIT_STRING,
	ET_E_V_OR_LIT_VAR_AS_STRING,
	ET_E_V_OR_LIT_IDENT,
	ET_E_V_OR_LIT_NOVALUE,
                ET_EXPR_THROUGH,
		ET_EXPR_WHERE_CURRENT_OF, 
		ET_EXPR_ASSOC,

		ET_EXPR_CURSOR_NAME_FUNCTION,
		ET_EXPR_REFERENCE,
		ET_EXPR_PDF_X,
		ET_EXPR_PDF_Y,
		ET_EXPR_PDF_CURRENT_X,
		ET_EXPR_PDF_CURRENT_Y,
                ET_EXPR_CM,
		ET_EXPR_FUNC,
		ET_EXPR_RIGHT_ALIGNED,
		ET_EXPR_TAG,
                ET_EXPR_RETURN_NULL,
		ET_EXPR_SQLERRMESSAGE,

		ET_EXPR_OP_EQUAL_ALL,
		ET_EXPR_OP_LESS_THAN_ALL,
		ET_EXPR_OP_GREATER_THAN_ALL,
		ET_EXPR_OP_NOT_EQUAL_ALL,
		ET_EXPR_OP_LESS_THAN_EQ_ALL,
		ET_EXPR_OP_GREATER_THAN_EQ_ALL,
		ET_EXPR_OP_EQUAL_ANY,
		ET_EXPR_OP_LESS_THAN_ANY,
		ET_EXPR_OP_GREATER_THAN_ANY,
		ET_EXPR_OP_NOT_EQUAL_ANY,
		ET_EXPR_OP_LESS_THAN_EQ_ANY,
		ET_EXPR_OP_GREATER_THAN_EQ_ANY,
		ET_EXPR_SPL_TRACE_ON,
		ET_EXPR_SPL_TRACE_OFF,
		ET_EXPR_SPL_TRACE_PROCEDURE,
		ET_EXPR_SPL_TRACE_EXPR,
		ET_EXPR_NAMED_PARAM,

		ET_EXPR_SPL_FOR_ITEM,
		ET_EXPR_SPL_VARIABLE_USAGE,
		ET_EXPR_SELECT,
		ET_EXPR_JSON, 
                ET_EXPR_LAST /* NOT USED - just there so the above can all have a trailing ',' !!! (and possibly checking later...) */
	
};

struct s_expr_aligned {
	struct expr_str *print_text;
	struct expr_str *print_to;
};


struct s_expr_json {
	struct expr_str *json;
	struct expr_str *root;
};


struct s_expr_tag	{
	struct expr_str *print_text;
	struct expr_str *tag;
};

struct s_expr_cached {
	int cache_num;
	int ref_cnt;
};

struct s_expr_parameter {
	  enum e_boolean isReference;
          str  expr_string;
	struct expr_str *default_value;
};

/*
	 Use for a stored procedure for a FOR list - 
	 eg FOR a = 1 TO 20 STEP 2
	 Also - FOR a in (1,2,3) 
	 would have 3 items - each with s NULL for 'end' and 'step' - and just 'start' populated.
	 Another example ; 
	 for a in (1, 4 to 40, 100 to 1000 step 10)
	 would have 3 items : 
	       start=1, end=NULL, STEP=NULL
	       start=3, end=40, STEP=NULL
	       start=100, end=1000, STEP=10
*/
struct s_spl_for_item  {
	struct expr_str *start;
	struct expr_str *end;
	struct expr_str *step;
};
typedef struct s_spl_for_item *spl_for_item_ptr; 


union expr_str switch ( enum e_expr_type expr_type) {
	case ET_EXPR_RETURN_NULL: /*! void; !*/
	case ET_EXPR_TODAY: /*! void; !*/
	case ET_EXPR_TIME: /*! void; !*/
	case ET_EXPR_LINENO: /*! void; !*/
	case ET_EXPR_PAGENO: /*! void; !*/
	case ET_EXPR_NULL: /*! void; !*/
	case ET_EXPR_TRUE: /*! void; !*/
	case ET_EXPR_FALSE: /*! void; !*/
	case ET_EXPR_REDUCED: /*! void; !*/
	case ET_EXPR_REPORT_PRINTER: /*! void; !*/
	case ET_EXPR_REPORT_UI: /*! void; !*/
	case ET_EXPR_STRING: /*! void; !*/
	case ET_EXPR_LITERAL_EMPTY_STRING: /*! void; !*/
	case ET_EXPR_DATE_EXPR: /*! void; !*/
	case ET_EXPR_TIME_EXPR: /*! void; !*/
	case ET_EXPR_MENU_ALL: /*! void; !*/
	case ET_E_V_OR_LIT_NOVALUE: /*!		void; !*/
	case ET_EXPR_MODULE_FUNC: /*!         void; !*/
	case ET_EXPR_PDF_CURRENT_X: /*! void; !*/
	case ET_EXPR_PDF_CURRENT_Y: /*! void; !*/
	case ET_EXPR_SQLERRMESSAGE: /*! void; !*/
	case ET_EXPR_SPL_TRACE_ON: /*! void; !*/
	case ET_EXPR_SPL_TRACE_OFF: /*! void; !*/
	case ET_EXPR_SPL_TRACE_PROCEDURE: /*! void; !*/
	case ET_EXPR_LAST:
		void;

        case ET_EXPR_SYNCFIELDS: 
		struct s_expr_syncfields *expr_syncfields;

	case ET_EXPR_PARAMETER:
		struct s_expr_parameter  expr_param;


	case ET_EXPR_TRANSLATED_STRING:
                /*! str                                    expr_string; !*/
	case ET_EXPR_LITERAL_DOUBLE_STR:
                /*! str                                    expr_string; !*/
	case ET_EXPR_QUOTED_STRING:
                /*! str                                    expr_string; !*/
	case ET_EXPR_LITERAL_STRING:
                /*! str                                    expr_string; !*/
	case ET_EXPR_FGL_ADDRESSOF:
                /*! str                                    expr_string; !*/
	case ET_EXPR_FGL_SIZEOF:
                /*! str                                    expr_string; !*/
	case ET_EXPR_IDENTIFIER:
                /*! str                                    expr_string; !*/
	case ET_EXPR_SQLBLOCK_TEXT: 	
               str                                    expr_string; 

	case ET_EXPR_REPORT_EMAIL_NEW:
                struct s_email_report            expr_email_report;

	case ET_EXPR_LITERAL_LONG:
                long                                    expr_long;
	case ET_EXPR_CACHED:
                struct s_expr_cached                    expr_cached; 

	case ET_EXPR_EXTEND:
                struct s_expr_extend                      *expr_extend;


	case ET_EXPR_SQLBLOCK:		
                /*! struct expr_str_list                    *expr_list; !*/

	case ET_EXPR_SQLBLOCK_INTO:		
                /*! struct expr_str_list                    *expr_list; !*/
	case ET_EXPR_THROUGH:
                /*! struct expr_str_list                    *expr_list; !*/
        case ET_EXPR_BINDING:
                /*! struct expr_str_list                    *expr_list; !*/
	case ET_EXPR_EXPR_LIST:
                /*! struct expr_str_list                    *expr_list; !*/
	case ET_EXPR_CONCAT_LIST:
                struct expr_str_list                    *expr_list;

	case ET_EXPR_FCALL:
                struct s_expr_function_call               *expr_function_call;
	case ET_EXPR_PDF_FCALL:
                struct s_expr_pdf_function_call           *expr_pdf_function_call;
	case ET_EXPR_SHARED_FCALL:
                struct s_expr_shared_function_call        *expr_shared_function_call;
	case ET_EXPR_MEMBER_FCALL_NEW:
                struct s_expr_member_function_call_n        *expr_member_function_call_n;
	case ET_EXPR_DYNARR_FCALL_NEW:
                struct s_expr_dynarr_function_call_n        *expr_dynarr_function_call_n;
	case ET_EXPR_EXTERNAL:
                struct s_expr_external_call               *expr_external_call;

	case ET_EXPR_OP_ADD:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_AND:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_CONCAT:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_DIV:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_EQUAL:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_GREATER_THAN:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_GREATER_THAN_EQ:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_LESS_THAN:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_LESS_THAN_EQ:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_LIKE:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_MATCHES:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_MOD:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_MULT:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_NOT_EQUAL:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_NOT_LIKE:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_NOT_MATCHES:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_OR:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_POWER:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_SUB:
                /*! struct s_expr_op                          *expr_op; !*/
	case ET_EXPR_OP_USING:
                struct s_expr_op                          *expr_op;

	case ET_EXPR_CURRENT:
                struct s_expr_current                     *expr_current;


	case ET_EXPR_GET_FLDBUF:
                struct s_expr_get_fldbuf                  *expr_get_fldbuf;
	case ET_EXPR_FORM_IS_COMPILED:
                struct s_expr_form_is_compiled                  *expr_form_is_compiled;
	case ET_EXPR_INFIELD:
                struct s_expr_infield                     *expr_infield;
	case ET_EXPR_WORDWRAP:
                struct s_expr_wordwrap                    *expr_wordwrap;

	case ET_EXPR_OP_IN:
                /*! struct s_expr_in                          *expr_in; !*/
	case ET_EXPR_OP_NOT_IN:
                struct s_expr_in                          *expr_in;

	case ET_EXPR_NOT_EXISTS_SUBQUERY:
                /*! struct s_expr_exists_sq                   *expr_exists_sq; !*/
	case ET_EXPR_EXISTS_SUBQUERY:
                struct s_expr_exists_sq                   *expr_exists_sq;



                case ET_EXPR_OP_EQUAL_ALL:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_LESS_THAN_ALL:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_GREATER_THAN_ALL:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_NOT_EQUAL_ALL:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_LESS_THAN_EQ_ALL:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_GREATER_THAN_EQ_ALL:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_EQUAL_ANY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_LESS_THAN_ANY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_GREATER_THAN_ANY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_NOT_EQUAL_ANY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_LESS_THAN_EQ_ANY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
                case ET_EXPR_OP_GREATER_THAN_EQ_ANY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/

	case ET_EXPR_OP_IN_SUBQUERY:
                /*! struct s_expr_in_sq                       *expr_in_sq; !*/
	case ET_EXPR_OP_NOTIN_SUBQUERY:
                struct s_expr_in_sq                       *expr_in_sq;
	case ET_EXPR_CAST:
                struct s_expr_cast                        *expr_cast;
	case ET_EXPR_DTVAL:
                struct s_expr_datetime                    *expr_datetime;
	case ET_EXPR_IVAL_VAL:
                struct s_expr_interval                    *expr_interval;

	case ET_EXPR_FIELD_TOUCHED:
                /*! struct s_expr_field_touched               *expr_field_touched; !*/
	case ET_EXPR_NOT_FIELD_TOUCHED:
                struct s_expr_field_touched               *expr_field_touched;

	case ET_EXPR_TEMP:
                struct s_expr_tmp                         *expr_tmp;

	case ET_EXPR_BOUND_FCALL: 
		struct s_expr_bound_fcall                 *expr_bound_fcall;

	case ET_EXPR_AGGREGATE:
                struct s_expr_agg                         *expr_agg;

	case ET_EXPR_FGL_DYNARR_EXTENTSIZE:
                struct s_expr_dynarr_extent               *expr_dynarr_extent;


	case ET_EXPR_ID_TO_INT:
                /*! struct fh_field_entry                   *expr_field_entry; !*/
	case ET_EXPR_FIELDNAME:
                /*! struct fh_field_entry                   *expr_field_entry; !*/
	case ET_EXPR_FIELDTOWIDGET:
                struct fh_field_entry                   *expr_field_entry;

	case ET_EXPR_ASSOC:
		struct assoc_subscript *expr_assoc_subscript;
	case ET_EXPR_SPL_TRACE_EXPR:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_FGL_ISDYNARR_ALLOCATED:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_BRACKET:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_TIME_FUNC:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_MONTH_FUNC:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_DAY_FUNC:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_YEAR_FUNC:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_UPSHIFT:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_CURSOR_NAME_FUNCTION:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_DOWNSHIFT:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_ASCII:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_POINTS:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_CM:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_MM:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_INCHES:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_DATE_FUNC:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_COLUMN:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_SPACES:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_ISNULL:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_ISNOTNULL:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_NOT:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_CLIP:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_YEAR:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_MONTH:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_DAY:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_HOUR:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_MINUTE:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_VARIABLE_IDENTIFIER:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_OP_SECOND:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_WHERE_CURRENT_OF:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_EXPR_REFERENCE:
                /*! struct expr_str                         *expr_expr; !*/
        case ET_EXPR_PDF_X:
                /*! struct expr_str                         *expr_expr; !*/
        case ET_EXPR_PDF_Y:
                /*! struct expr_str                         *expr_expr; !*/
	case ET_E_V_OR_LIT_VAR: 		
                /*! struct expr_str                         *expr_expr; !*/

	case ET_EXPR_NEG:
                struct expr_str                         *expr_expr;

	case ET_EXPR_JSON: 
                struct s_expr_json                         *expr_json;

	case ET_EXPR_VARIABLE_USAGE:
		/*! struct variable_usage 			*expr_variable_usage; !*/
	case ET_EXPR_SPL_VARIABLE_USAGE:
		struct variable_usage 			*expr_variable_usage;
	case ET_EXPR_VARIABLE_USAGE_WITH_ASC_DESC:
		struct variable_usage_with_asc_desc 			*expr_variable_usage_with_asc_desc;
	case ET_EXPR_SELECT_LIST_ITEM: 
		struct s_select_list_item *sl_item;

	case ET_EXPR_RIGHT_ALIGNED:
		struct s_expr_aligned	*expr_aligned;

	case ET_EXPR_TAG:
		struct s_expr_tag	*expr_tag;

	case ET_E_V_OR_LIT_INT: 		int i;
	case ET_E_V_OR_LIT_STRING: 		str s;
	case ET_E_V_OR_LIT_VAR_AS_STRING: 	str sv;
	case ET_E_V_OR_LIT_IDENT: 		str si;
	case ET_EXPR_NAMED_PARAM: struct s_named_param *expr_named_param;
	case ET_EXPR_FUNC:	struct s_func expr_func; /* This is just to store a function name+namespace - its used for load filters..  Its not the same as a function call!!!!!*/
	case ET_EXPR_SPL_FOR_ITEM: struct s_spl_for_item *expr_spl_for_item; /* item in the SPL 'FOR' commands list of items */

	case ET_EXPR_SELECT: struct s_select *select_stmt;

}; 







struct s_fh_field_entry_field {
	struct expr_str *field;
};

struct s_fh_field_entry_fieldsub {
	struct expr_str *fieldsub;
};


struct fh_field_entry {
	/* Split these out so we can produce nice XML... */
	/* instead of just using expr_str - which would be ambiguous... */
        struct s_fh_field_entry_field field;
	struct s_fh_field_entry_fieldsub fieldsub;
};

struct fh_field_list {
        struct fh_field_entry field_list_entries<>;
};


struct variable_usage_with_asc_desc {
	struct variable_usage *var_usage;
	char asc_desc;
};

struct s_substring_start {
        expr_str *substrings_start;
};

struct s_substring_end {
        expr_str *substrings_end;
};

struct variable_usage {
        str variable_name;
        expr_str_ptr subscripts<>;
        struct s_substring_start substrings_start;
        struct s_substring_end substrings_end;
        int variable_id;
	str object_type;
	int datatype;
	int datatype_length;
        enum e_scope escope;
        struct variable_usage *next;
};


enum subtype {
        ST_INT,
        ST_EXPR,
        ST_VAR
};





/* -- PLSQL END */

enum e_sli {
        E_SLI_CHAR,
        E_SLI_COLUMN,
        E_SLI_SUBQUERY_EXPRESSION,
        E_SLI_BUILTIN_CONST_TRUE,
        E_SLI_BUILTIN_CONST_FALSE,
        E_SLI_BUILTIN_CONST_USER,
        E_SLI_BUILTIN_CONST_TODAY,
        E_SLI_BUILTIN_CONST_STAR,
        E_SLI_BUILTIN_CONST_COUNT_STAR,
        E_SLI_BUILTIN_CONST_CURRENT,
        E_SLI_BUILTIN_CONST_ROWID,
        E_SLI_BUILTIN_FUNC_YEAR,
        E_SLI_BUILTIN_FUNC_MONTH,
        E_SLI_BUILTIN_FUNC_DAY,
        E_SLI_BUILTIN_FUNC_MDY,
        E_SLI_BUILTIN_FUNC_WEEKDAY,
        E_SLI_BUILTIN_FUNC_DOW,
        E_SLI_BUILTIN_FUNC_DATE,
        E_SLI_BUILTIN_AGG_AVG,
        E_SLI_BUILTIN_AGG_MAX,
        E_SLI_BUILTIN_AGG_MIN,
        E_SLI_BUILTIN_AGG_SUM,
        E_SLI_BUILTIN_AGG_COUNT,
        E_SLI_BRACKET_EXPR,
        E_SLI_UNITS_YEAR,
        E_SLI_UNITS_MONTH,
        E_SLI_UNITS_DAY,
        E_SLI_UNITS_HOUR,
        E_SLI_UNITS_MINUTE,
        E_SLI_UNITS_SECOND,
        E_SLI_OP,
        E_SLI_BETWEEN,
        E_SLI_NOT_BETWEEN,
        E_SLI_DATETIME,
        E_SLI_INTERVAL,
        E_SLI_EXTEND,
        E_SLI_LITERAL,
        E_SLI_IN_VALUES,
        E_SLI_IN_SELECT,
        E_SLI_NOT_IN_VALUES,
        E_SLI_NOT_IN_SELECT,
        E_SLI_ISNULL,
        E_SLI_ISNOTNULL,
        E_SLI_NOT,
        E_SLI_REGEX_LIKE,
        E_SLI_REGEX_NOT_LIKE,
        E_SLI_REGEX_MATCHES,
        E_SLI_REGEX_NOT_MATCHES,
        E_SLI_REGEX_ILIKE,
        E_SLI_REGEX_NOT_ILIKE,
        E_SLI_FCALL,
        E_SLI_ASC,
        E_SLI_DESC,
        E_SLI_IBIND,
        E_SLI_COLUMN_NOT_TRANSFORMED,
        E_SLI_VARIABLE,
        E_SLI_QUERY,
        E_SLI_SUBQUERY,
        E_SLI_QUERY_PLACEHOLDER,
        E_SLI_JOIN,
        E_SLI_CASE,
        E_SLI_CASE_ELEMENT,
        E_SLI_COLUMN_ORDERBY,
        E_SLI_VAR_REPLACE,
        E_SLI_BUILTIN_CONST_TIME,
        E_SLI_BUILTIN_CONST_NULL,
	E_SLI_VARIABLE_USAGE,
	E_SLI_VARIABLE_USAGE_IN_SELECT_LIST,
	E_SLI_VARIABLE_USAGE_LIST,
        E_SLI_CAST_EXPR

};

enum sq_expression_type {
        E_SQE_DONT_CARE,
        E_SQE_ALL,
        E_SQE_ANY,
        E_SQE_SOME,
        E_SQE_EXISTS,
        E_SQE_NOT_EXISTS

};


typedef struct s_select_list_item *elements_ptr;


struct s_select_list_item_list  {
                elements_ptr list<>;
};

struct s_sli_case {
        struct s_select_list_item *master_condition;
	elements_ptr elements<>;
};

struct s_sli_case_element  {
        struct s_select_list_item *condition;
        struct s_select_list_item *response;
};

struct s_sli_cast {
        struct s_select_list_item *expr;
	str datatype;
};

struct sql_statement {
        int stmt_type;
        str sql_string;
        struct expr_str_list *ibind;
        struct expr_str_list *obind;
        int nibind;
        int nobind;
};

struct s_table_list_element {
        str tabname;
        str alias;
        /* int ncolumns; */
        str columns<>;
};


typedef struct s_table_list_element *s_table_list_element_ptr;
struct s_table_list {
	struct s_table_list_element tables<>;
};

enum e_outer_type {
	E_OUTER_NONE,
	E_OUTER_NORMAL,
	E_OUTER_LEFT_OUTER,
	E_OUTER_RIGHT_OUTER,
	E_INNER
};

struct s_table {
                str tabname;
                str alias;
                struct s_table *next;

		e_outer_type outer_type;
                struct s_table *outer_next;
	 	struct s_select_list_item *outer_join_condition;
};



struct s_select_finish {
                struct s_select_list_item_list *order_by;
                str into_temp;
                str insert_into;
                int nolog;
};

struct sq_subquery {
        char aud[20];
        struct s_select_list_item_list *list;
};

struct s_limit {
        long start;
        long end;
        long offset;
};


struct list_of_integers {
        int list<>;
};


struct ilist {
                int i0;
                int i1;
                int i2;
                int i3;
                int i4;
                int i5;
} ;


struct s_select {
                str modifier; /* ALL/DISTINCT/UNIQUE */
		struct s_limit limit;
                int ncolumns;

                /* Our select list itself */
                struct s_select_list_item_list *select_list;
                struct s_select_list_item_list list_of_items;

		struct s_select_list_item_list * bulk_into; /* plsql */
                /* Pointer to first table */
                struct s_table *first;

                /* A flat list of tables (generated from the previous structure) */
                struct s_table_list table_elements;

                /* The group by clause */
                struct s_select_list_item       *where_clause;
                struct s_select_list_item_list  *group_by;
                struct s_select_list_item       *having;

                struct s_select                 *next;
                struct s_select_finish          *sf;
                struct expr_str_list *into;
                str union_op;
		str extra_statement;

};



struct s_select_list_item_column {
                        str tabname;
                        str colname;
                        struct ilist subscript;
};

struct s_select_list_item_sq_expression {
                        enum sq_expression_type type;
                        struct s_select_list_item *sq;

};

struct s_select_list_item_complex_expr {
                        struct s_select_list_item *left;
                        struct s_select_list_item *right;
                        char op[10];
};

struct s_select_list_item_between_expr {
                        struct s_select_list_item *val;
                        struct s_select_list_item *from;
                        struct s_select_list_item *to;

};
struct s_select_list_item_sli_expr {
                        struct s_select_list_item *left;
                        struct s_select_list_item *right;
};
struct s_select_list_item_slil_expr {
                       struct s_select_list_item *left;
                        struct s_select_list_item_list *right_list;
};
struct s_select_list_item_agg_expr {
                        char  aud[20]; /* All/unique/distinct */
                        struct s_select_list_item *expr;
};
struct s_select_list_item_builtin_fcall {
                        char functionname[128];
                        struct s_select_list_item_list *params;
};

struct s_select_list_item_fcall {
                        char functionname[128];
                        struct s_select_list_item_list *params;
};

struct s_select_list_item_extend {
                struct s_select_list_item *expr;
                char from[20];
                char to[20];
};

struct s_select_list_item_regex {
                       struct s_select_list_item *val;
                        struct s_select_list_item *regex;
                        char escape[20];
};





union s_select_list_item_data switch (enum e_sli type) {

        case E_SLI_IBIND:
                /*! str expression; !*/
        case E_SLI_VARIABLE:
                /*! str expression; !*/
        case E_SLI_DATETIME:
                /*! str expression; !*/
        case E_SLI_INTERVAL:
                /*! str expression; !*/
        case E_SLI_COLUMN_NOT_TRANSFORMED:
                /*! str expression; !*/
	case E_SLI_LITERAL:
                /*! str expression; !*/
        case E_SLI_CHAR: /* USED ? */
                /*! str expression; !*/
        case E_SLI_VAR_REPLACE:
                str expression;

        case E_SLI_BUILTIN_CONST_COUNT_STAR:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_CURRENT:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_FALSE:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_ROWID:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_STAR:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_TIME:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_TODAY:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_TRUE:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_USER:
		/*! void; !*/
        case E_SLI_BUILTIN_CONST_NULL:
		/*! void; !*/
        case E_SLI_QUERY_PLACEHOLDER:
		void;

        case E_SLI_CAST_EXPR:
		struct s_sli_cast casting; 

        case E_SLI_ASC:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_DESC:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_NOT:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_BRACKET_EXPR:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_UNITS_YEAR:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_UNITS_DAY:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_UNITS_HOUR:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_UNITS_MINUTE:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_UNITS_MONTH:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_UNITS_SECOND:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_ISNOTNULL:
		/*! struct s_select_list_item *expr; !*/
        case E_SLI_ISNULL:
		struct s_select_list_item *expr;

        case E_SLI_BUILTIN_FUNC_DATE:
		/*! struct s_select_list_item_builtin_fcall builtin_fcall; !*/
        case E_SLI_BUILTIN_FUNC_DAY:
		/*! struct s_select_list_item_builtin_fcall builtin_fcall; !*/
        case E_SLI_BUILTIN_FUNC_DOW:
		/*! struct s_select_list_item_builtin_fcall builtin_fcall; !*/
        case E_SLI_BUILTIN_FUNC_MDY:
		/*! struct s_select_list_item_builtin_fcall builtin_fcall; !*/
        case E_SLI_BUILTIN_FUNC_MONTH:
		/*! struct s_select_list_item_builtin_fcall builtin_fcall; !*/
        case E_SLI_BUILTIN_FUNC_WEEKDAY:
		/*! struct s_select_list_item_builtin_fcall builtin_fcall; !*/
        case E_SLI_BUILTIN_FUNC_YEAR:
		struct s_select_list_item_builtin_fcall builtin_fcall;


        case E_SLI_BUILTIN_AGG_AVG:
		/*!  struct s_select_list_item_agg_expr agg_expr; !*/
        case E_SLI_BUILTIN_AGG_COUNT:
		/*!  struct s_select_list_item_agg_expr agg_expr; !*/
        case E_SLI_BUILTIN_AGG_MAX:
		/*!  struct s_select_list_item_agg_expr agg_expr; !*/
        case E_SLI_BUILTIN_AGG_MIN:
		/*!  struct s_select_list_item_agg_expr agg_expr; !*/
        case E_SLI_BUILTIN_AGG_SUM:
		struct s_select_list_item_agg_expr agg_expr;

        case E_SLI_COLUMN:
		/*! struct s_select_list_item_column column; !*/
        case E_SLI_COLUMN_ORDERBY:
		struct s_select_list_item_column column;
        case E_SLI_EXTEND:
		struct s_select_list_item_extend extend;


        case E_SLI_FCALL:
		struct s_select_list_item_fcall fcall;

        case E_SLI_CASE:
		struct s_sli_case sqlcase;

        case E_SLI_REGEX_ILIKE:
		/*! struct s_select_list_item_regex regex; !*/
        case E_SLI_REGEX_LIKE:
		/*! struct s_select_list_item_regex regex; !*/
        case E_SLI_REGEX_MATCHES:
		/*! struct s_select_list_item_regex regex; !*/
        case E_SLI_REGEX_NOT_ILIKE:
		/*! struct s_select_list_item_regex regex; !*/
        case E_SLI_REGEX_NOT_LIKE:
		/*! struct s_select_list_item_regex regex; !*/
        case E_SLI_REGEX_NOT_MATCHES:
		struct s_select_list_item_regex regex;


        case E_SLI_BETWEEN:
		/*! struct s_select_list_item_between_expr  between_expr; !*/
        case E_SLI_NOT_BETWEEN:
		struct s_select_list_item_between_expr  between_expr;

        case E_SLI_CASE_ELEMENT:
                struct s_sli_case_element sqlcaseelement;
		
        case E_SLI_JOIN:
		/*! struct s_select_list_item_complex_expr complex_expr; !*/
        case E_SLI_OP: 
		struct s_select_list_item_complex_expr complex_expr;


        case E_SLI_IN_SELECT:
		/*! struct s_select_list_item_sli_expr sli_expr; !*/
        case E_SLI_NOT_IN_SELECT:
		struct s_select_list_item_sli_expr sli_expr;



        case E_SLI_IN_VALUES:
		/*! struct s_select_list_item_slil_expr slil_expr; !*/
        case E_SLI_NOT_IN_VALUES:
		struct s_select_list_item_slil_expr slil_expr;

        case E_SLI_QUERY:
		/*! struct s_select *subquery; !*/
        case E_SLI_SUBQUERY:
		struct s_select *subquery;

        case E_SLI_SUBQUERY_EXPRESSION:
		struct s_select_list_item_sq_expression sq_expression;

	case E_SLI_VARIABLE_USAGE_IN_SELECT_LIST : 
		/*! struct variable_usage *var_usage; !*/

	case E_SLI_VARIABLE_USAGE : 
		struct variable_usage *var_usage;

	case E_SLI_VARIABLE_USAGE_LIST: 
		/* used for record.* */
		struct s_select_list_item_list *var_usage_list; 

};

struct s_select_list_item {
	struct s_select_list_item_data data;
	str alias;
        int sign;
};

enum e_function_type {
	E_FTYPE_NORMAL,
	E_FTYPE_STATIC,
	E_FTYPE_OBJECT
};

struct s_function_definition {
	str funcname;
	str n_namespace;
	enum e_function_type function_type;
	struct expr_str_list expression_list;
	struct expr_str_list* parameters;
	struct expr_str_list* expanded_parameters;
	str module;
	int lineno;
	int lastlineno;
	s_call_list call_list;
	variable_list variables;
	s_commands* func_commands;
	lint_warning extra_warnings<>;
	str comment;
};



struct s_report_definition {
	str funcname;
	str n_namespace;
	enum e_function_type function_type;
	struct expr_str_list expression_list;
	variable_list variables;
	struct expr_str_list* parameters;
	struct expr_str_list* expanded_parameters;
	startrep *report_output_section;
	s_report_orderby_section *report_orderby_section;
	report_format_section *reportFormatSection;
	struct expr_str_list aggregates;
	str module;
	int lineno;
	int colno;
	int lastlineno;
	s_call_list call_list;

	lint_warning extra_warnings<>;
	str comment;
};


struct s_pdf_report_definition {
	str funcname;
	str n_namespace;
	enum e_function_type function_type;
	struct expr_str_list expression_list;
	variable_list variables;
	struct expr_str_list* parameters;
	struct expr_str_list* expanded_parameters;
	pdf_startrep *report_output_section;
	s_report_orderby_section *report_orderby_section;
	report_format_section *reportFormatSection;
	struct expr_str_list aggregates;
	str module;
	int lineno;
	int colno;
	int lastlineno;
	s_call_list call_list;
	lint_warning extra_warnings<>;
	str comment;
};

enum module_entry_type {
	E_MET_FUNCTION_DEFINITION,
	E_MET_MAIN_DEFINITION,
	E_MET_REPORT_DEFINITION,
	E_MET_PDF_REPORT_DEFINITION,
	E_MET_CMD,
	E_MET_IMPORT_FUNCTION_DEFINITION,
	E_MET_IMPORT_LEGACY_DEFINITION,
	E_MET_FORMHANDLER_DEFINITION,
	E_MET_CLASS_DEFINITION,
	E_MET_IMPORT_DATATYPE,
	E_MET_IMPORT_PACKAGE
};


struct s_class_definition {
	str classname; 
	str parentname; 

	struct expr_str_list expression_list;
	/* variable_list public_variables; */      /* Should we have public variables ? */
	variable_list private_variables;
	module_entry_ptr class_entries<>;
};


struct s_import_function_definition {
	str funcname;
	int nparam;
	str module;
	int lineno;
	int colno;
};

struct s_import_legacy_definition {
	str funcname;
	str module;
	int lineno;
	int colno;
};


struct s_import_datatype {
	str dtype_name;
	int usedDtypeNumber;
	str module;
	int lineno;
};
struct s_import_package {
	str package_name;
	str module;
	int lineno;
};

struct s_formhandler_definition {
	str formhandler_name;
	struct on_events *before_events;
	struct on_events *after_events;
	struct on_events *field_op_events;
	variable_list variables;
	struct expr_str_list* input_vars;
	str_list  *fields;
	lint_warning extra_warnings<>;
};

union module_entry switch (enum module_entry_type met_type)  {

	case E_MET_IMPORT_FUNCTION_DEFINITION: 	struct s_import_function_definition import_function_definition;
	case E_MET_IMPORT_LEGACY_DEFINITION: 	struct s_import_legacy_definition  	import_legacy_definition;
	case E_MET_IMPORT_DATATYPE: 	struct s_import_datatype  	import_datatype_definition;
	case E_MET_IMPORT_PACKAGE: 	struct s_import_package  	import_package_definition;

	/* The following is a fake comment so xgen_new can process it - DO NOT REMOVE THAT COMMENT! */
	case E_MET_MAIN_DEFINITION:   	/*! struct s_function_definition    function_definition; !*/
	case E_MET_FUNCTION_DEFINITION:   	struct s_function_definition 	function_definition;

	case E_MET_FORMHANDLER_DEFINITION:   	struct s_formhandler_definition 	formhandler_definition;

	case E_MET_REPORT_DEFINITION:		struct s_report_definition 	report_definition;
	case E_MET_PDF_REPORT_DEFINITION: 	struct s_pdf_report_definition 	pdf_report_definition;
	case E_MET_CLASS_DEFINITION: 		struct s_class_definition 	class_definition;
	
	case E_MET_CMD: 	struct command *cmd;

};


struct program_definition {
	struct module_definition  modules<>;
};



