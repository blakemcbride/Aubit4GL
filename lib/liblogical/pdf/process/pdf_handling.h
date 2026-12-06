// Fake music score rule
#define STYLE_NONE 0
#define STYLE_5BAR 1
#define STYLE_RECTANGLE 2

void setupPageSize(int w);
void start_pdf_page (PDF * p, int w, int h);
int select_font_for(PDF *p, int block,int entry) ;
void output_page (PDF * p, int w, int h, char **lines);
enum e_style {
	FONT_STYLE_NORMAL,
	FONT_STYLE_BOLD,
	FONT_STYLE_ITALIC
};
int set_font_style(PDF *p, enum e_style type);
float get_eachline(void);
