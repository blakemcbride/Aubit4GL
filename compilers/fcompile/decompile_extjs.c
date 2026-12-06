/*
 * Aubit4GL Form to ExtJS Panel Generator
 *
 * Generates ExtJS panel configuration (JSON-like output) for ExtJS 7.5+ classic mode
 * from a compiled Aubit4GL form (struct_form from form_x.x). Handles specific attributes:
 * - FA_S_WIDGETTYPE: Sets ExtJS xtype.
 * - FA_S_PIXELWIDTH/FA_S_PIXELHEIGHT: Sets width/height.
 * - FA_S_STYLE: Appends to cls.
 * - FA_S_INCLUDE: Adds validator for allowed values (newline-separated).
 * - FA_S_VALUEMIN/FA_S_VALUEMAX: Sets minValue/maxValue for numberfield.
 * - FA_B_UPSHIFT/FA_B_DOWNSHIFT: Uses fieldStyle and input listener for case transformation.
 * Includes all field attributes in 'attributes' property, maps attributes to
 * CSS classes, and dumps screen record definitions.
 * Adds fieldNo, tableName, columnName, and subscripts to each field.
 *
 * Compile with: gcc -o decompile_extjs decompile_extjs.c -I../../common/dataio -laubit4gl
 * Usage: ./decompile_extjs filename > panel.js
 *
 * Assumptions:
 * - a4gl_libaubit4gl.h and form_x.x.h provide struct_form, struct_metrics, struct_form_field, etc.
 * - Metrics x/y are character-based (cols/rows); converted to pixels (12px/col, 25px/row).
 * - FA_S_INCLUDE values are newline-separated; validator error message uses commas.
 * - FA_S_PIXELWIDTH/FA_S_PIXELHEIGHT are integer strings.
 * - FA_S_WIDGETTYPE matches ExtJS xtypes or falls back to datatype mapping.
 * - struct_form_field.metric is a struct with metric_val (int array) and metric_len.
 * - tableName from scr_field->tabname, columnName from scr_field->colname, subscripts from scr_field->subscripts (array of 3 integers).
 * - scr_field matched by field_no == field index.
 * - String attributes (e.g., FA_S_INCLUDE) are escaped in strAttribs dump.
 * - fieldStyle properties are consolidated to avoid overwriting.
 */

#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#include "a4gl_libaubit4gl.h"
#include "../../common/dataio/form_x.x.h"

/* Pixel conversion constants */
#define COL_WIDTH 12  /* Pixels per character column */
#define ROW_HEIGHT 25 /* Pixels per character row */

/* Function prototypes */
const char *map_datatype_to_xtype(int datatype);
const char *map_colour_to_css(long colour);
const char *map_bool_attribute(enum FIELD_ATTRIBUTES_BOOL attr);
const char *map_string_attribute(enum FA_ATTRIBUTES_STRING attr);
int has_bool_attribute(struct struct_scr_field *field, enum FIELD_ATTRIBUTES_BOOL attr);
const char *get_string_attribute(struct struct_scr_field *field, enum FA_ATTRIBUTES_STRING attr_type);
char *escape_js_string(const char *input);
void generate_include_validator(const char *include_values);
void generate_extjs_panel(struct struct_form *form);

/* Map Aubit4GL datatype to ExtJS xtype */
const char *map_datatype_to_xtype(int datatype) {
    switch (datatype) {
        case DTYPE_INT: /* INTEGER */
        case DTYPE_SMINT: /* SMALLINT */
        case DTYPE_DECIMAL: /* DECIMAL */
        case DTYPE_MONEY: /* MONEY */
        case DTYPE_FLOAT: /* FLOAT */
        case DTYPE_SMFLOAT: /* SMALLFLOAT */
        case DTYPE_SERIAL: /* SERIAL */
            return "numberfield";
        case DTYPE_CHAR: /* CHAR */
        case DTYPE_NCHAR: /* NCHAR */
        case DTYPE_VCHAR: /* VARCHAR */
        case DTYPE_NVCHAR: /* NVARCHAR */
        case DTYPE_LVARCHAR: /* LVARCHAR */
            return "textfield";
        case DTYPE_DATE: /* DATE */
            return "datefield";
        case DTYPE_DTIME: /* DATETIME */
            return "datetimefield";
        default:
            fprintf(stderr, "Warning: Unknown datatype %d, defaulting to textfield\n", datatype);
            return "textfield";
    }
}

/* Map FA_COLOUR to CSS color */
const char *map_colour_to_css(long colour) {
    switch (colour) {
        case FA_C_BLACK: return "black";
        case FA_C_RED: return "red";
        case FA_C_GREEN: return "green";
        case FA_C_YELLOW: return "yellow";
        case FA_C_BLUE: return "blue";
        case FA_C_MAGENTA: return "magenta";
        case FA_C_CYAN: return "cyan";
        case FA_C_WHITE: return "white";
        default: return "black";
    }
}

/* Map FIELD_ATTRIBUTES_BOOL to string for attributes object */
const char *map_bool_attribute(enum FIELD_ATTRIBUTES_BOOL attr) {
    switch (attr) {
        case FA_B_AUTONEXT: return "autonext";
        case FA_B_REVERSE: return "reverse";
        case FA_B_INVISIBLE: return "invisible";
        case FA_B_NOENTRY: return "noentry";
        case FA_B_VERIFY: return "verify";
        case FA_B_WORDWRAP: return "wordwrap";
        case FA_B_COMPRESS: return "compress";
        case FA_B_UPSHIFT: return "upshift";
        case FA_B_DOWNSHIFT: return "downshift";
        case FA_B_REQUIRED: return "required";
        case FA_B_NOUPDATE: return "noupdate";
        case FA_B_QUERYCLEAR: return "queryclear";
        case FA_B_ZEROFILL: return "zerofill";
        case FA_B_RIGHT: return "right";
        case FA_B_HIDDEN: return "hidden";
        case FA_B_SCROLL: return "scroll";
        case FA_B_WANTTABS: return "wanttabs";
        case FA_B_WANTNORETURNS: return "wantnoreturns";
        case FA_B_FONTPITCHFIXED: return "fontpitchfixed";
        case FA_B_FONTPITCHVARIABLE: return "fontpitchvariable";
        case FA_B_AUTOSCALE: return "autoscale";
        case FA_B_STRETCH_BOTH: return "stretchboth";
        case FA_B_STRETCH_Y: return "stretchy";
        case FA_B_SCROLLBARS_BOTH: return "scrollbarsboth";
        case FA_B_SCROLLBARS_VERTICAL: return "scrollbarsvertical";
        case FA_B_SCROLLBARS_HORIZONAL: return "scrollbarshorizontal";
        case FA_B_AUTOSIZE: return "autosize";
        case FA_B_NOTNULL: return "notnull";
        case FA_B_BORDER: return "border";
        case FA_B_UNHIDABLE: return "unhidable";
        case FA_B_WANTRETURNS: return "wantreturns";
        case FA_B_NOSHOW: return "noshow";
        case FA_B_NOHIDEMENU: return "nohidemenu";
        default: return "unknown";
    }
}

/* Map FA_ATTRIBUTES_STRING to string for attributes object */
const char *map_string_attribute(enum FA_ATTRIBUTES_STRING attr) {
    switch (attr) {
        case FA_S_INCLUDE: return "include";
        case FA_S_PICTURE: return "picture";
        case FA_S_FORMAT: return "format";
        case FA_S_DEFAULT: return "default";
        case FA_S_PROGRAM: return "program";
        case FA_S_WIDGET: return "widget";
        case FA_S_CONFIG: return "config";
        case FA_S_COMMENTS: return "comments";
        case FA_S_CLASS: return "class";
        case FA_S_ACTION: return "action";
        case FA_S_IMAGE: return "image";
        case FA_S_STYLE: return "style";
        case FA_S_WIDGETTYPE: return "widgettype";
        case FA_S_PIXELWIDTH: return "pixelwidth";
        case FA_S_PIXELHEIGHT: return "pixelheight";
        case FA_S_VALUEMIN: return "valuemin";
        case FA_S_VALUEMAX: return "valuemax";
        case FA_S_ITEMS: return "items";
        case FA_S_TEXT: return "text";
        case FA_S_OPTIONS: return "options";
        case FA_S_VALUECHECKED: return "valuechecked";
        case FA_S_VALUEUNCHECKED: return "valueunchecked";
        case FA_S_JUSTIFY: return "justify";
        case FA_S_TABINDEX: return "tabindex";
        case FA_S_HEADER: return "header";
        default: return "unknown";
    }
}

/* Check if a boolean attribute is set in the field */
int has_bool_attribute(struct struct_scr_field *field, enum FIELD_ATTRIBUTES_BOOL attr) {
    for (int i = 0; i < field->bool_attribs.bool_attribs_len; i++) {
        if (field->bool_attribs.bool_attribs_val[i] == attr) {
            return 1;
        }
    }
    return 0;
}

/* Get string attribute value */
const char *get_string_attribute(struct struct_scr_field *field, enum FA_ATTRIBUTES_STRING attr_type) {
    for (int i = 0; i < field->str_attribs.str_attribs_len; i++) {
        if (field->str_attribs.str_attribs_val[i].type == attr_type) {
            return field->str_attribs.str_attribs_val[i].value;
        }
    }
    return NULL;
}

/* Escape string for JavaScript output */
char *escape_js_string(const char *input) {
    if (!input) return strdup("");
    size_t len = strlen(input);
    char *output = malloc(len * 4 + 1); /* Allow space for escaping */
    size_t j = 0;
    for (size_t i = 0; input[i]; i++) {
        switch (input[i]) {
            case '\n': output[j++] = '\\'; output[j++] = 'n'; break;
            case '\r': output[j++] = '\\'; output[j++] = 'r'; break;
            case '\t': output[j++] = '\\'; output[j++] = 't'; break;
            case '\\': output[j++] = '\\'; output[j++] = '\\'; break;
            case '\'': output[j++] = '\\'; output[j++] = '\''; break;
            case '"':  output[j++] = '\\'; output[j++] = '"'; break;
            default: output[j++] = input[i]; break;
        }
    }
    output[j] = '\0';
    return output;
}

/* Generate validator for FA_S_INCLUDE */
void generate_include_validator(const char *include_values) {
    if (!include_values) return;
    /* Split newline-separated values and create array */
    char *values = strdup(include_values);
    char *error_values = strdup(include_values); /* For error message */
    /* Replace newlines with commas in error_values */
    for (char *p = error_values; *p; p++) {
        if (*p == '\n') *p = ',';
    }
    char *token = strtok(values, "\n");
    printf("            validator: function(value) {\n");
    printf("                var allowed = [");
    int first = 1;
    while (token) {
        /* Trim whitespace from token */
        while (*token == ' ') token++;
        char *end = token + strlen(token) - 1;
        while (end > token && *end == ' ') end--;
        *(end + 1) = '\0';
        /* Escape single quotes for JavaScript */
        char *escaped = escape_js_string(token);
        if (!first) printf(",");
        printf("'%s'", escaped);
        free(escaped);
        first = 0;
        token = strtok(NULL, "\n");
    }
    printf("];\n");
    printf("                return allowed.indexOf(value) !== -1 ? true : 'Value must be one of %s';\n", error_values);
    printf("            },\n");
    free(values);
    free(error_values);
}

/* Generate ExtJS panel from struct_form */
void generate_extjs_panel(struct struct_form *form) {
    /*Same 32 bit pattern in a long field as in the pcode runner - compare the
      low 32 bits rather than the sign extended value.*/
    if (!form || (unsigned int) form->magic != (unsigned int) FCOMILE_XDR_MAGIC || form->fcompile_version != FCOMILE_XDR_VERSION) {
        fprintf(stderr, "Error: Invalid form structure or version\n");
        return;
    }

    /* Start panel configuration */
    printf("{\n");
    printf("    xtype: 'panel',\n");
    printf("    title: '%s',\n", form->snames.snames_val[0].name ? form->snames.snames_val[0].name : "Untitled Form");
    printf("    layout: 'absolute',\n");
    printf("    padding: 10,\n");
    printf("    width: %d,\n", (form->maxcol + 10) * COL_WIDTH);
    printf("    height: %d,\n", (form->maxline + 2) * ROW_HEIGHT);
    printf("    items: [\n");

    int first_item = 1;

    /* Process labels */
    for (int i = 0; i < form->metrics.metrics_len; i++) {
        struct struct_metrics *metric = &form->metrics.metrics_val[i];
        if (metric->label && metric->label[0] != '\0') {
            if (!first_item) printf(",\n");
            first_item = 0;
            printf("        {\n");
            printf("            xtype: 'label',\n");
            printf("            x: %d,\n", metric->x * COL_WIDTH);
            printf("            y: %d,\n", metric->y * ROW_HEIGHT);
            char *escaped_label = escape_js_string(metric->label);
            printf("            text: '%s',\n", escaped_label);
            free(escaped_label);
            printf("            cls: 'form-label'\n");
            printf("        }");
        }
    }

    /* Process fields */
    for (int i = 0; i < form->fields.fields_len; i++) {
        struct struct_form_field *field = &form->fields.fields_val[i];
        /* Check if metric array is valid and has at least one element */
        if (field->metric.metric_len == 0 || !field->metric.metric_val || field->metric.metric_val[0] < 0 || field->metric.metric_val[0] >= form->metrics.metrics_len) {
            fprintf(stderr, "Warning: Invalid metric index for field %s (len=%u)\n", field->tag, field->metric.metric_len);
            continue;
        }
        int metric_idx = field->metric.metric_val[0]; /* Use first metric index */
        struct struct_metrics *metric = &form->metrics.metrics_val[metric_idx];

        /* Find corresponding scr_field for attributes using field_no */
        struct struct_scr_field *scr_field = NULL;
        for (int j = 0; j < form->attributes.attributes_len; j++) {
            if (form->attributes.attributes_val[j].field_no == i) {
                scr_field = &form->attributes.attributes_val[j];
                break;
            }
        }

        if (!first_item || metric->label[0] != '\0') printf(",\n");
        first_item = 0;

        /* Determine xtype */
        const char *widget_type = scr_field ? get_string_attribute(scr_field, FA_S_WIDGETTYPE) : NULL;
        const char *xtype = widget_type ? widget_type : (scr_field ? map_datatype_to_xtype(scr_field->datatype) : "textfield");

        /* Determine width and height */
        const char *pixel_width = scr_field ? get_string_attribute(scr_field, FA_S_PIXELWIDTH) : NULL;
        const char *pixel_height = scr_field ? get_string_attribute(scr_field, FA_S_PIXELHEIGHT) : NULL;
        int width = pixel_width ? atoi(pixel_width) : metric->w * COL_WIDTH;
        int height = pixel_height ? atoi(pixel_height) : ROW_HEIGHT;

        /* Collect classes */
        char cls_buffer[256] = "";
        if (scr_field) {
            if (has_bool_attribute(scr_field, FA_B_REQUIRED) || has_bool_attribute(scr_field, FA_B_NOTNULL)) {
                strcat(cls_buffer, "required-field ");
            }
            if (has_bool_attribute(scr_field, FA_B_NOENTRY)) {
                strcat(cls_buffer, "noentry-field ");
            }
            const char *style = get_string_attribute(scr_field, FA_S_STYLE);
            if (style) {
                strcat(cls_buffer, style);
                strcat(cls_buffer, " ");
            }
        }

        /* Consolidate fieldStyle */
        char field_style[256] = "";
        if (scr_field) {
            if (has_bool_attribute(scr_field, FA_B_UPSHIFT) && has_bool_attribute(scr_field, FA_B_DOWNSHIFT)) {
                fprintf(stderr, "Warning: Both UPSHIFT and DOWNSHIFT set for field %s; using UPSHIFT\n", field->tag);
            }
            if (has_bool_attribute(scr_field, FA_B_UPSHIFT)) {
                strcat(field_style, "text-transform: uppercase;");
            } else if (has_bool_attribute(scr_field, FA_B_DOWNSHIFT)) {
                strcat(field_style, "text-transform: lowercase;");
            }
            if (has_bool_attribute(scr_field, FA_B_RIGHT)) {
                if (field_style[0]) strcat(field_style, " ");
                strcat(field_style, "text-align: right;");
            }
            if (scr_field->colours.colours_len > 0) {
                if (field_style[0]) strcat(field_style, " ");
                char color_style[64];
                snprintf(color_style, sizeof(color_style), "color: %s;", map_colour_to_css(scr_field->colours.colours_val[0].colour));
                strcat(field_style, color_style);
            }
        }

        /* Generate field */
        printf("        {\n");
        printf("            xtype: '%s',\n", xtype);
        printf("            x: %d,\n", metric->x * COL_WIDTH);
        printf("            y: %d,\n", metric->y * ROW_HEIGHT);
        printf("            width: %d,\n", width);
        printf("            height: %d,\n", height);
        printf("            name: '%s',\n", field->tag);
        char *escaped_label = escape_js_string(metric->label[0] ? metric->label : field->tag);
        printf("            fieldLabel: '%s',\n", escaped_label);
        free(escaped_label);
        printf("            labelWidth: 100,\n");
        printf("            fieldNo: %d,\n", i); /* Add field number */
        printf("            tableName: '%s',\n", scr_field && scr_field->tabname ? scr_field->tabname : (form->dbname ? form->dbname : ""));
        printf("            columnName: '%s',\n", scr_field && scr_field->colname ? scr_field->colname : field->tag);
        printf("            subscripts: [%d, %d, %d],\n", 
               scr_field ? scr_field->subscripts[0] : 0,
               scr_field ? scr_field->subscripts[1] : 0,
               scr_field ? scr_field->subscripts[2] : 0);

        /* Apply ExtJS properties based on attributes */
        if (scr_field) {
            if (has_bool_attribute(scr_field, FA_B_REQUIRED) || has_bool_attribute(scr_field, FA_B_NOTNULL)) {
                printf("            allowBlank: false,\n");
            }
            if (has_bool_attribute(scr_field, FA_B_NOENTRY)) {
                printf("            readOnly: true,\n");
            }
            /* Handle UPSHIFT and DOWNSHIFT with input listener */
            if (has_bool_attribute(scr_field, FA_B_UPSHIFT)) {
                printf("            listeners: { input: function(field) { field.setRawValue(field.getRawValue().toUpperCase()); } },\n");
            } else if (has_bool_attribute(scr_field, FA_B_DOWNSHIFT)) {
                printf("            listeners: { input: function(field) { field.setRawValue(field.getRawValue().toLowerCase()); } },\n");
            }
            const char *format = get_string_attribute(scr_field, FA_S_FORMAT);
            if (format) {
                char *escaped_format = escape_js_string(format);
                printf("            format: '%s',\n", escaped_format);
                free(escaped_format);
            }
            const char *default_val = get_string_attribute(scr_field, FA_S_DEFAULT);
            if (default_val) {
                char *escaped_default = escape_js_string(default_val);
                printf("            value: '%s',\n", escaped_default);
                free(escaped_default);
            }
            const char *include_vals = get_string_attribute(scr_field, FA_S_INCLUDE);
            if (include_vals) {
                generate_include_validator(include_vals);
            }
            if (strcmp(xtype, "numberfield") == 0) {
                const char *min_val = get_string_attribute(scr_field, FA_S_VALUEMIN);
                const char *max_val = get_string_attribute(scr_field, FA_S_VALUEMAX);
                if (min_val) {
                    char *endptr;
                    double min_num = strtod(min_val, &endptr);
                    if (*endptr == '\0') {
                        printf("            minValue: %g,\n", min_num);
                    } else {
                        fprintf(stderr, "Warning: Invalid FA_S_VALUEMIN '%s' for %s\n", min_val, field->tag);
                    }
                }
                if (max_val) {
                    char *endptr;
                    double max_num = strtod(max_val, &endptr);
                    if (*endptr == '\0') {
                        printf("            maxValue: %g,\n", max_num);
                    } else {
                        fprintf(stderr, "Warning: Invalid FA_S_VALUEMAX '%s' for %s\n", max_val, field->tag);
                    }
                }
            }
            if (field_style[0]) {
                char *escaped_field_style = escape_js_string(field_style);
                printf("            fieldStyle: '%s',\n", escaped_field_style);
                free(escaped_field_style);
            }
            if (cls_buffer[0]) {
                char *escaped_cls = escape_js_string(cls_buffer);
                printf("            cls: '%s',\n", escaped_cls);
                free(escaped_cls);
            }
        }

        /* Dump all attributes into attributes object */
        printf("            attributes: {\n");
        if (scr_field) {
            printf("                boolAttribs: {\n");
            for (int j = 0; j < scr_field->bool_attribs.bool_attribs_len; j++) {
                printf("                    '%s': true%s\n",
                       map_bool_attribute(scr_field->bool_attribs.bool_attribs_val[j]),
                       j < scr_field->bool_attribs.bool_attribs_len - 1 ? "," : "");
            }
            printf("                },\n");

            printf("                strAttribs: {\n");
            for (int j = 0; j < scr_field->str_attribs.str_attribs_len; j++) {
                char *escaped_value = escape_js_string(scr_field->str_attribs.str_attribs_val[j].value);
                printf("                    '%s': '%s'%s\n",
                       map_string_attribute(scr_field->str_attribs.str_attribs_val[j].type),
                       escaped_value,
                       j < scr_field->str_attribs.str_attribs_len - 1 ? "," : "");
                free(escaped_value);
            }
            printf("                },\n");

            printf("                colours: [\n");
            for (int j = 0; j < scr_field->colours.colours_len; j++) {
                printf("                    { colour: '%s', whereexpr: %s }%s\n",
                       map_colour_to_css(scr_field->colours.colours_val[j].colour),
                       scr_field->colours.colours_val[j].whereexpr ? "'conditional'" : "null",
                       j < scr_field->colours.colours_len - 1 ? "," : "");
            }
            printf("                ]\n");
        } else {
            printf("                boolAttribs: {},\n");
            printf("                strAttribs: {},\n");
            printf("                colours: []\n");
        }
        printf("            }\n");
        printf("        }");
    }

    printf("\n    ],\n");

    /* Dump screen records */
    printf("    screenRecords: [\n");
    for (int i = 0; i < form->records.records_len; i++) {
        struct struct_screen_record *rec = &form->records.records_val[i];
        printf("        {\n");
        printf("            name: '%s',\n", rec->name ? rec->name : "");
        printf("            dim: %d,\n", rec->dim);
        printf("            attribs: [");
        for (int j = 0; j < rec->attribs.attribs_len; j++) {
            printf("%d%s", rec->attribs.attribs_val[j], j < rec->attribs.attribs_len - 1 ? "," : "");
        }
        printf("]\n");
        printf("        }%s\n", i < form->records.records_len - 1 ? "," : "");
    }
    printf("    ]\n");

    printf("}\n");
}

int main(int argc, char **argv) {
    if (argc < 2) {
        printf("Usage: %s filename\n", argv[0]);
        exit(1);
    }

    struct struct_form the_form;
    char form[1024];
    strcpy(form, argv[1]);
    strcat(form, ".afr");

    if (A4GL_read_data_from_file("struct_form", &the_form, form)) {
        generate_extjs_panel(&the_form);
    } else {
        fprintf(stderr, "Error: Failed to read form file %s\n", form);
        return 1;
    }

    return 0;
}
