# Alpine, with ncurses laid out the way macOS has it: ONE set of libraries
# (-lncurses -lpanel -lform) that already has wide-character support, and no
# libncursesw / ncursesw.pc at all.
#
# Alpine's ncurses is wide-only (libncursesw is the real library and the
# unsuffixed names are linker scripts), so removing the "w" names and pointing
# the plain names at the same objects reproduces the situation a Mac user sees.
# configure must then find wide support through its link probe rather than
# through pkg-config ncursesw, and still build libUI_TUI_wide.
FROM alpine:3.20

RUN apk add --no-cache build-base bash perl libtool bison flex pkgconf \
        ncurses-dev readline-dev libltdl zlib-dev \
    && cd /usr/lib \
    && rm -f pkgconfig/ncursesw.pc pkgconfig/panelw.pc pkgconfig/formw.pc \
             libncursesw.so libpanelw.so libformw.so \
    && ln -sf libncursesw.so.6 libncurses.so \
    && ln -sf libpanelw.so.6 libpanel.so \
    && ln -sf libformw.so.6 libform.so

WORKDIR /src
