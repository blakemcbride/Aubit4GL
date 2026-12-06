
#define DONTINCLUDEJSONLIB
#include <stdio.h>
#include <string.h>
#include "a4gl_libaubit4gl.h"
#include "libjson.h"
#include "readJsonForm.h"

typedef struct s_array s_array;	/* XX */
typedef struct s_property s_property;	/* XX */
typedef struct s_object s_object;	/* XX */

static void add_fields_array(struct_form *form, s_array *layout) ;
#define opaque void*
#include "form_json.xs.h"

static struct u_element *
new_element (int type)
{
  u_element *e;
  e = malloc (sizeof (u_element));
  e->element_type = type;
  return e;
}

static void *
new_object (void)
{
  u_element *e;
  e = new_element (ET_OBJECT);
  struct s_object *o;
  o = malloc (sizeof (s_object));
  o->name = 0;
  o->properties.properties_len = 0;
  o->properties.properties_val = 0;
  o->blah = 0;
  e->u_element_u.val_object = o;
  return e;
}

static void *
new_array (void)
{
  struct s_array *a;
  u_element *e;
  e = new_element (ET_ARRAY);
  a = malloc (sizeof (s_array));
  a->elements.elements_val = 0;
  a->elements.elements_len = 0;
  e->u_element_u.val_array = a;

  return e;
}



static struct u_element *
new_element_int (long i)
{
  u_element *n;
  n = new_element (ET_INT);
  n->u_element_u.val_int = i;
  return n;
}

static struct u_element *
new_element_float (float i)
{
  u_element *n;
  n = new_element (ET_FLOAT);
  n->u_element_u.val_float = i;
  return n;
}

static struct u_element *
new_element_string (const char *s, int l)
{
  u_element *n;
  n = new_element (ET_STRING);
  n->u_element_u.val_str = strdup (s);
  return n;
}


static void *
new_json_value (int type, const char *data, uint32_t length)
{

  switch (type)
    {
    case JSON_TRUE:
      return new_element (ET_TRUE);
    case JSON_FALSE:
      return new_element (ET_FALSE);
    case JSON_NULL:
      return new_element (ET_NULL);

    case JSON_FLOAT:
      return new_element_float (atof (data));
    case JSON_INT:
      return new_element_int (atol (data));
    case JSON_STRING:
      return new_element_string (data, length);
    default:
      printf ("Unhandled type : %d\n", type);
      break;
    }

  return 0;
}


static void *
tree_create_structure (int nesting, int is_object)
{
  if (is_object)
    return new_object ();
  else
    return new_array ();
}

static void *
tree_create_data (int type, const char *data, uint32_t length)
{
  switch (type)
    {
    case JSON_STRING:
    case JSON_INT:
    case JSON_FLOAT:
      return new_json_value (type, data, length);

    case JSON_NULL:
      return new_json_value (JSON_NULL, NULL, 0);
    case JSON_TRUE:
      return new_json_value (JSON_TRUE, NULL, 0);
    case JSON_FALSE:
      return new_json_value (JSON_FALSE, NULL, 0);

    default:
      printf ("Unhandled add data... %d", type);
    }
return NULL;
}


static void
append_object (s_object * o, char *key, uint32_t key_len, void *obj)
{

  o->properties.properties_len++;
  o->properties.properties_val = realloc (o->properties.properties_val,
					  sizeof (o->properties.properties_val[0]) * o->properties.properties_len);


  o->properties.properties_val[o->properties.properties_len - 1].name = strdup (key);
  o->properties.properties_val[o->properties.properties_len - 1].value = (struct u_element *) obj;
}


static void
append_array (s_array * a, void *obj)
{
  a->elements.elements_len++;
  a->elements.elements_val = realloc (a->elements.elements_val, sizeof (u_element *) * a->elements.elements_len);
  a->elements.elements_val[a->elements.elements_len - 1] = (struct u_element *) obj;
}

static int
tree_append (void *structure, char *key, uint32_t key_length, void *obj)
{
  if (key != NULL)
    {
      u_element *e;
      e = (u_element *) structure;
      if (e->element_type != ET_OBJECT)
	{
	  printf ("Expecting object?\n");
	  return 0;
	}
      s_object *object = e->u_element_u.val_object;
      append_object (object, key, key_length, obj);
    }
  else
    {
      u_element *e;
      e = (u_element *) structure;
      if (e->element_type != ET_ARRAY)
	{
	  printf ("Expecting array?\n");
	  return 0;
	}
      s_array *array = e->u_element_u.val_array;
      append_array (array, obj);
    }
return 1;
}




static u_element *
find_property (s_object * o, char *name)
{
  int a;
  if (!o)
    return NULL;
  for (a = 0; a < (int)(o->properties.properties_len); a++)
    {
      if (strcmp (o->properties.properties_val[a].name, name) == 0)
	{
	  return o->properties.properties_val[a].value;
	}
    }
  return NULL;
}


static float
find_property_float (s_object * o, char *name)
{
  u_element *u;
  u = find_property (o, name);
  if (!u)
    {
      fprintf (stderr, "(not found)");
      return -1;
    }

  if (u->element_type != ET_FLOAT)
    {
      fprintf (stderr, "(not a float)\n");
      return -1;
    }
  return u->u_element_u.val_float;
}

static s_object *
find_property_object (s_object * o, char *name)
{
  u_element *u;
  u = find_property (o, name);
  if (!u)
    {
      fprintf (stderr, "(not found)\n");
      return NULL;
    }

  if (u->element_type != ET_OBJECT)
    {
      fprintf (stderr, "(not a object)\n");
      return NULL;
    }

  return u->u_element_u.val_object;
}


static s_array *
find_property_array (s_object * o, char *name)
{
  u_element *u;
  u = find_property (o, name);
  if (!u)
    {
      fprintf (stderr, "(not found)");
      return NULL;
    }

  if (u->element_type != ET_ARRAY)
    {
      fprintf (stderr, "(not a object)");
      return NULL;
    }
  return u->u_element_u.val_array;
}

static int
find_property_int (s_object * o, char *name)
{
  u_element *u;
  u = find_property (o, name);
  if (!u)
    {
      fprintf (stderr, "(not found)");
      return -1;
    }



  if (u->element_type != ET_INT)
    {
      fprintf (stderr, "(not a int)");
      return -1;
    }
  return u->u_element_u.val_int;
}

// Checks if we have a boolean value with the name and specified value
//
static int find_property_bool(s_object * o, char *name,int type) {
	u_element *u;
	u=find_property(o,name);
	if (u==NULL) return 0;
	if ((int) (u->element_type) == type) return 1;
	return 0;
}

static char *
find_property_string (s_object * o, char *name)
{
  u_element *u;
  u = find_property (o, name);
  if (!u)
    return "(not found)";
  if (u->element_type != ET_STRING)
    {
      return "(not a string)";
    }
  return u->u_element_u.val_str;
}

static int decode_sqlType(char *sqlType) {
                if (strstr(sqlType, "VARCHAR")) {
                        return DTYPE_VCHAR;
                }
                if (strstr(sqlType, "NCHAR")) {
                        return DTYPE_NCHAR;
                }
                if (strstr(sqlType, "CHAR")) {
                        return DTYPE_CHAR;
                }
                if (strstr(sqlType, "SMALLINT")) {
                        return DTYPE_SMINT;
                }
                if (strstr(sqlType, "INTEGER")) {
                        return DTYPE_INT;
                }
                if (strstr(sqlType, "FLOAT")) {
                        return DTYPE_FLOAT;
                }
                if (strstr(sqlType, "SMALLFLOAT")) {
                        return DTYPE_SMFLOAT;
                }
                if (strstr(sqlType, "DECIMAL")) {
                        return DTYPE_DECIMAL;
                }
                if (strstr(sqlType, "SERIAL")) {
                        return DTYPE_SERIAL;
                }
                if (strstr(sqlType, "DATETIME")) {
                        return DTYPE_DTIME;
                }
                if (strstr(sqlType, "DATE")) {
                        return DTYPE_DATE;
                }
                if (strstr(sqlType, "MONEY")) {
                        return DTYPE_MONEY;
                }
                if (strstr(sqlType, "BYTE")) {
                        return DTYPE_BYTE;
                }
                if (strstr(sqlType, "TEXT")) {
                        return DTYPE_TEXT;
                }
                if (strstr(sqlType, "INTERVAL")) {
                        return DTYPE_INTERVAL;
                }
                if (strstr(sqlType, "INT8")) {
                        return DTYPE_INT8;
                }
                if (strstr(sqlType, "SERIAL8")) {
                        return DTYPE_INT8;
                }

	return 0;
}

static int decode_sqlType_size(char *sqlType) {
		char buff[200];
	int dtype;
	dtype=decode_sqlType(sqlType);
	char *brkt=strchr(sqlType,'(');
	int l1=-1;
	int l2=-1;
	if (brkt) {
		char *ptr;
		char *ptrc;
		brkt++;
		strcpy(buff,brkt);
		ptr=strchr(buff,',');
		ptrc=strchr(buff,')');
	
		// remove close bracket
		if (ptrc) {
			*ptrc=0;
		}
		// Do we have a comma ?
		if (ptr) {
			*ptr=0;
			l1=atol(buff);
			ptr++;
			l2=atol(ptr);
		} else {
			l1=atol(buff);
		}
	}
	switch (dtype) {
	 		case  DTYPE_SMINT:
                        case  DTYPE_INT:
                        case  DTYPE_FLOAT:
                        case  DTYPE_SMFLOAT:
                        case  DTYPE_SERIAL:
                        case  DTYPE_INT8:
                        case  DTYPE_SERIAL8:
                        case  DTYPE_DATE:
                        case  DTYPE_BYTE:
                        case  DTYPE_TEXT:
                                return 0;

			case  DTYPE_CHAR:
                        case  DTYPE_VCHAR:
                        case  DTYPE_NCHAR:
				return l1;

			case DTYPE_DTIME:
                                if (strstr(sqlType,"DAY TO DAY")) { return 0x33;}
                                if (strstr(sqlType,"DAY TO FRACTION")) { return 0x38;}
                                if (strstr(sqlType,"DAY TO HOUR")) { return 0x34;}
                                if (strstr(sqlType,"DAY TO MINUTE")) { return 0x35;}
                                if (strstr(sqlType,"DAY TO SECOND")) { return 0x36;}
                                if (strstr(sqlType,"HOUR TO FRACTION")) { return 0x48;}
                                if (strstr(sqlType,"HOUR TO HOUR")) { return 0x44;}
                                if (strstr(sqlType,"HOUR TO MINUTE")) { return 0x45;}
                                if (strstr(sqlType,"HOUR TO SECOND")) { return 0x46;}
                                if (strstr(sqlType,"MINUTE TO FRACTION")) { return 0x58;}
                                if (strstr(sqlType,"MINUTE TO MINUTE")) { return 0x55;}
                                if (strstr(sqlType,"MINUTE TO SECOND")) { return 0x56;}
                                if (strstr(sqlType,"MONTH TO DAY")) { return 0x23;}
                                if (strstr(sqlType,"MONTH TO FRACTION")) { return 0x28;}
                                if (strstr(sqlType,"MONTH TO HOUR")) { return 0x24;}
                                if (strstr(sqlType,"MONTH TO MINUTE")) { return 0x25;}
                                if (strstr(sqlType,"MONTH TO MONTH")) { return 0x22;}
                                if (strstr(sqlType,"MONTH TO SECOND")) { return 0x26;}
                                if (strstr(sqlType,"SECOND TO FRACTION")) { return 0x68;}
                                if (strstr(sqlType,"SECOND TO SECOND")) { return 0x66;}
                                if (strstr(sqlType,"YEAR TO DAY")) { return 0x13;}
                                if (strstr(sqlType,"YEAR TO FRACTION")) { return 0x18;}
                                if (strstr(sqlType,"YEAR TO HOUR")) { return 0x14;}
                                if (strstr(sqlType,"YEAR TO MINUTE")) { return 0x15;}
                                if (strstr(sqlType,"YEAR TO MONTH")) { return 0x12;}
                                if (strstr(sqlType,"YEAR TO SECOND")) { return 0x16;}
                                if (strstr(sqlType,"YEAR TO YEAR")) { return 0x11;}

	}

	return 20;
}

static void add_bool_attrib(struct_scr_field *attr, int boolAttr) {
	attr->bool_attribs.bool_attribs_len++;
        attr->bool_attribs.bool_attribs_val= realloc(attr->bool_attribs.bool_attribs_val, attr->bool_attribs.bool_attribs_len*sizeof(attr->bool_attribs.bool_attribs_val[0]));
attr->bool_attribs.bool_attribs_val[attr->bool_attribs.bool_attribs_len-1]=boolAttr;

}

static void add_field(struct_form *form, u_element *element) {
  char *type;
	s_object *obj;
	if (element->element_type!=ET_OBJECT) {
		printf("Expecting fields as objects\n");
		return;
	}
	obj=element->u_element_u.val_object;

  type=find_property_string (obj, "type");
  if (type && (strcmp(type,"Screen")==0) ) {
	s_array *a;
	a=find_property_array(obj,"items");
	if (a) {
		add_fields_array(form,a);
	}
  }
  if (type && strcmp(type,"FormField")==0) {
	//attr=malloc(sizeof(struct_scr_field));
  	form->attributes.attributes_len++;
  	form->attributes.attributes_val=realloc( form->attributes.attributes_val, sizeof( form->attributes.attributes_val[0])* form->attributes.attributes_len);
	struct_scr_field *attr;

	attr=& form->attributes.attributes_val[form->attributes.attributes_len-1];

	attr->field_no=form->attributes.attributes_len-1;
	attr->colname= find_property_string (obj, "colName");
	attr->tabname= find_property_string (obj, "sqlTabName");
	attr->subscripts[0]=0;
	attr->subscripts[1]=0;
	attr->subscripts[2]=0;
	if (find_property_bool(obj, "notNull",ET_TRUE)) {
		attr->not_null=1;
	} else{
		attr->not_null=0;
	}
	attr->str_attribs.str_attribs_len=0;
	attr->str_attribs.str_attribs_val=0;
	attr->bool_attribs.bool_attribs_len=0;
	attr->bool_attribs.bool_attribs_val=0;

	if (find_property_bool(obj, "noEntry",ET_TRUE)) {
		add_bool_attrib(attr, FA_B_NOENTRY);
        }
	attr->colours.colours_val=0;
	attr->colours.colours_len=0;

	attr->dynamic=0;
	attr->general_ptr=0;
	attr->flags=0;
	attr->lookup.lookups.lookups_len=0;
	attr->lookup.lookups.lookups_val=0;

	
	attr->datatype=decode_sqlType(find_property_string (obj, "sqlType"));
	attr->dtype_size=decode_sqlType_size(find_property_string (obj, "sqlType"));

	// "include"


        //struct s_all_lookups lookup;

  }
	
}

static void add_fields_array(struct_form *form, s_array *layout) {
	int a;
	for (a=0;a<(int)(layout->elements.elements_len); a++) {
		add_field(form,layout->elements.elements_val[a]);
	}
}

int readJsonForm(char *buff, int l, struct_form **f)
{
  //FILE *f;
  //long l;
  json_parser parser;
  json_parser_dom helper;
struct_form *form;

  int ret;
  form=malloc(sizeof(struct_form));
  form->tables.tables_val=0;
  form->tables.tables_len=0;
  form->attributes.attributes_len=0;
  form->attributes.attributes_val=0;
  form->metrics.metrics_len=0;
  form->metrics.metrics_val=0;

  json_parser_dom_init (&helper, tree_create_structure, tree_create_data, tree_append);
  json_parser_init (&parser, NULL, json_parser_dom_callback, &helper);
  ret=json_parser_string (&parser, buff, l, NULL);
  if (ret) {
	return 0;
  }
  u_element *result;
  result = (u_element *) (helper.root_structure);

  if (!result)
    {
      printf ("Bad json?\n");
      return 0;
    }
  json_parser_free (&parser);
json_parser_dom_free(&helper);

  if (result->element_type != ET_OBJECT)
    {
      printf ("Expecting an object\n");
      return 0;
    }
  s_object *top_obj = result->u_element_u.val_object;
  form->dbname=find_property_string (top_obj, "sqlDbName");

  s_array *layout=find_property_array (top_obj, "layout");
  if (layout==0) {
		printf("Expected a layout\n");
		return 0;
  } else {
	add_fields_array(form, layout);
  }

  

  //A4GL_debug ("dbname=%s\n", find_property_string (top_obj, "sqlDbName"));
  s_array *rec = find_property_array (top_obj, "Records");

  if (rec)
    {
      int a;
      for (a = 0; a < (int)(rec->elements.elements_len); a++)
	{
	  u_element *e;
	  s_object *o;
	  e = rec->elements.elements_val[a];
	  if (e->element_type != ET_OBJECT)
	    {
	      printf ("Expected an object\n");
	      continue;
	    }
	  o = e->u_element_u.val_object;

	  if (o)
	    {
	      //A4GL_debug ("Table: %s\n", find_property_string (o, "tabName"));
		form->tables.tables_len++;
  		form->tables.tables_val=realloc(form->tables.tables_val, sizeof(form->tables.tables_val[0])*form->tables.tables_len);
		char *ptr;
		ptr=find_property_string (o, "tabName");
  		form->tables.tables_val[form->tables.tables_len-1].tabname=ptr;
  		form->tables.tables_val[form->tables.tables_len-1].alias=NULL;
	    }
	}
    } else {
	return 0;
    }
  *f=form;
//A4GL_pause_execution();
return 1;

}
