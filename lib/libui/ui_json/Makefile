ROOT=../../..

#All stuff common to more then one Aubit compiler make file is there:
include ${ROOT}/incl/Makefile-common

ifneq "${COMSPEC}" ""
        LINKLIBS        =-lwsock32
endif

ifeq "${TARGET_OS}" "darwin"
      LINKLIBS+=-liconv
endif



CFLAGS+=-I$(ROOT)/incl -I. -I./uilib  -I./aubit4gl -Wall

XGENEXE			=${ROOT}/bin/xgen


all: ${PLUGINDIR}/libUI_JSON${SO_EXT} $(PROXY)


# readJsonForm.c includes form_json.xs.h, which xgen generates from the
# form_json.x definition (same pattern as common/dataio). Only .xs.h is
# consumed, but xgen writes the whole set in one go, so declare them together.
form_json.xs.h form_json.x.h form_json.xi.c form_json.xio.c form_json.xo.c: form_json.x ${XGENEXE}
	${XGENEXE} $< form

readJsonForm.o: readJsonForm.c form_json.xs.h

${XGENEXE}:
	${MAKE} -C ${ROOT}/compilers/xgen


${PLUGINDIR}/libUI_JSON${SO_EXT}: json.o uilib/libuilib.a  $(ROOT)/lib/libpacker/formxml/formjson.o libjson.o readJsonForm.o
	${LD} ${SO_LDFLAGS} ${CFLAGS} -o $@  json.o $(ROOT)/lib/libpacker/formxml/formjson.o -Bstatic  -Luilib -luilib -L../.. -laubit4gl $(LINKLIBS) libjson.o readJsonForm.o



uilib/libuilib.a: uilib/comms.c uilib/uilib.c uilib/attr.c pipe.c debug.c uilib/jsonlib.c
	cd uilib && make -f Makefile libuilib.a


clean:
	${RM} ${PLUGINDIR}/libUI_JSON${SO_EXT} `aubit-config DEFAULT_PLUGINDIR`/libUI_JSON${SO_EXT} *.o
	${RM} form_json.xs.h form_json.x.h form_json.xi.c form_json.xio.c form_json.xo.c
	cd uilib && make clean 
