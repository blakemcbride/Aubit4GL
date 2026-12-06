#!/bin/bash

echo "runProgram.sh - 1=$1 2=$2" >> /tmp/runProgram.log
# This directory (node/baseProgs), whatever the current directory is
HERE=$(cd "$(dirname "$0")" && pwd)
# Where Aubit is: the environment's AUBITDIR if the server passed one, else the tree this script lives in
AUBITDIR=${AUBITDIR:-$(cd "$HERE/../.." && pwd)}
export AUBITDIR
# Database client settings: from the environment; the defaults are the development server's
export INFORMIXDIR=${INFORMIXDIR:-/home/informix}
export INFORMIXSERVER=${INFORMIXSERVER:-ol_informix1210}

export PATH=$PATH:$AUBITDIR/bin
export LD_LIBRARY_PATH=$LD_LIBRARY_PATH:$AUBITDIR/lib:$INFORMIXDIR/lib:$INFORMIXDIR/lib/esql
cd "$HERE"
export A4GL_UI=${A4GL_UI:-JSON}
export ALWAYSUSEXMLFORMS=N
unset CALLERRHOOK
unset A4GL_GDB_ATTACH
export DUMP_CORE=Y
export LOGPROXY=Y
#env >> /tmp/env.out

if [ "$1" = "" ]
then
	exit 2
	#echo ./prog.4ae
	#./prog.4ae
	echo "Nothing to do ..." >>  /tmp/baseProgs.log
else
	b=`dirname $1.4ae`
	# We only run code from this directory - but paths can be set for the forms etc
	if [ $b != "." ]
	then
	
		echo "Running $HERE/$1.4ae"  >> /tmp/baseProgs.log
		#env >>  /tmp/baseProgs.log
		DBPATH="$DBPATH:$b" "$HERE/$1.4ae"
	else
		echo "Running $HERE/$1.4ae"  >> /tmp/baseProgs.log
		#env >>  /tmp/baseProgs.log
		"$HERE/$1.4ae"
	fi
fi

