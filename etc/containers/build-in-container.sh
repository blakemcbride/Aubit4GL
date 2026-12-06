#!/bin/sh
# Build Aubit in a container, from a clean export of the working copy.
#
#   ./etc/containers/build-in-container.sh              # alma8, no rpcgen
#   ./etc/containers/build-in-container.sh alma8-rpcgen # alma8, with rpcgen
#
# It exports rather than mounting the working copy, so generated files and
# object files from a host build cannot mask a missing dependency - which is
# the whole point of building somewhere else.
#
# It then checks two things, because they fail differently:
#
#   in-tree     compile and run a 4GL program from the source tree
#   installed   make install to a prefix, verify what actually landed, and
#               compile and run again using ONLY the installed tree
#
# The second matters because `make install` has repeatedly reported success
# while producing a tree nothing could be built against - a missing aubitrc,
# missing generated headers, a plug-in built and then left behind. None of
# that is visible to anyone working in the source tree.
#
# Uses podman if it is there, docker otherwise. podman needs no daemon and no
# group membership, so it is the one that works out of the box.
set -e

image=${1:-alma8}
[ $# -gt 0 ] && shift    # anything after the image name goes to ./configure

here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)

if command -v podman >/dev/null 2>&1; then
    oci=podman
elif command -v docker >/dev/null 2>&1; then
    oci=docker
else
    echo "need podman or docker" >&2
    exit 1
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

echo "== exporting a clean tree"
svn export --quiet "$root" "$work/src"
cp "$here/checks.sh" "$work/checks.sh"

echo "== building the $image image"
$oci build -q -t "aubit-$image" -f "$here/$image.Containerfile" "$here" >/dev/null

$oci run --rm -v "$work:/w:z" "aubit-$image" sh /w/checks.sh "$@"

echo "== $image OK"
