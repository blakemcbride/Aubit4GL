#include <stdio.h>
#include <string.h>

#include "attr.h"

int isXML=1;

extern struct s_attr lexed_attr;
int A4GL_aubit_strcasecmp_internal(char *s1, char *s2);

//static char *inbuff=0;
//char *myinputptr_xxx;
//int myinputlim;
//#define attr_min(X,Y) (((X) < (Y)) ? (X) : (Y))

void dump_attr(struct s_attr *a) {
	int c;
	printf("ID=%s Data=%s Type=%s EnvelopeId=%s\n",a->id,a->data,a->type, a->envelopeId);
	printf("%d values\n",a->sync.nvalues);
	for (c=0;c<a->sync.nvalues;c++) {
		printf("%s\n",a->sync.vals[c].value);
	}

}

int atoiOrBool(char *s) {
if (A4GL_aubit_strcasecmp_internal(s,"true")==0) return 1;
if (A4GL_aubit_strcasecmp_internal(s,"false")==0) return 0;
return atoi(s);
}
