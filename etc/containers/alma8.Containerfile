# AlmaLinux 8 - the oldest platform we support, and the one that catches the
# most.
#
# It is worth building on because it differs from a current Debian in ways that
# hide real bugs on a developer's machine:
#
#   glibc 2.28   libdl.so.2 is still its own object. glibc 2.34 merged it into
#                libc, so a missing -ldl links fine on Debian and fails here.
#   gcc 8.5      no C17-by-default, stricter about some warnings we allow.
#   autoconf 2.69  older than configure.ac needs (2.71+), so this image
#                deliberately does NOT install autoconf: it builds with the
#                configure script that ships in the tree, which is what
#                somebody installing a release actually does.
#   rpcgen       lives in PowerTools, which is not enabled by default. Left out
#                on purpose so the pre-generated files in tools/cygwin get
#                exercised.
#   PostgreSQL   PGDG installs under /usr/pgsql-NN with nothing on the default
#                PATH or PKG_CONFIG_PATH.
FROM almalinux:8

RUN dnf -y install --setopt=install_weak_deps=False --nodocs \
        gcc make libtool pkgconf-pkg-config bison flex \
        libtool-ltdl-devel ncurses-devel readline-devel \
        postgresql-devel zlib-devel unixODBC-devel \
    && dnf clean all

WORKDIR /src
