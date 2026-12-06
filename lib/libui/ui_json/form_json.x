typedef string str<>;

enum e_element_type {
	ET_ARRAY,
	ET_OBJECT,
	ET_STRING,
	ET_FLOAT,
	ET_INT,
	ET_NULL,
	ET_TRUE,
	ET_FALSE
};

union u_element switch (enum e_element_type element_type) {
	case ET_ARRAY:  s_array *val_array;
	case ET_OBJECT:  s_object *val_object;
	case ET_STRING: string val_str;
	case ET_INT: long val_int;
	case ET_FLOAT: float val_float;
	case ET_NULL: void;
	case ET_TRUE: void;
	case ET_FALSE: void;
};

struct s_array {
	u_element *elements<>;
};

struct s_property {
	str name;
	u_element *value;
};

struct s_object {
	str name;
	s_property properties<>;
	opaque  blah;
};


/*
struct items {
 str colName;
 int fieldIdRef;
};

struct Records {
	str tabName;
	struct items items<>;
};

struct layoutItem { 
	str type;
};


struct form {
	str name;
	str sqlDbName;
	int width;
	int height;
	str delimiters;
	str encoding;
	struct layoutItem items<>;
	struct Records Records<>;
};
*/

/* =============================== EOF =============================== */
