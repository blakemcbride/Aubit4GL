# AlmaLinux 8 with rpcgen, to exercise the generating path as well as the
# fallback. rpcgen is in PowerTools, which has to be enabled first - the reason
# "dnf install rpcgen" on its own does not work on this family.
FROM almalinux:8

RUN dnf -y install dnf-plugins-core >/dev/null \
    && dnf config-manager --set-enabled powertools \
    && dnf -y install --setopt=install_weak_deps=False --nodocs \
        gcc make libtool pkgconf-pkg-config bison flex \
        rpcgen libtirpc-devel \
        libtool-ltdl-devel ncurses-devel readline-devel \
        postgresql-devel zlib-devel \
    && dnf clean all

WORKDIR /src
