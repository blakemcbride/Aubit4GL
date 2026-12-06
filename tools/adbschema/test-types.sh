#!/bin/sh
# Creates a scratch table with the extended Informix types, checks adbschema's DDL, drops it.
# Usage: DB=test1 ./test-types.sh   (needs INFORMIXDIR/INFORMIXSERVER and AUBITDIR set)
DB=${DB:-test1}
T=zz_adbschema_types
ADB=${AUBITDIR:?set AUBITDIR}/bin/adbschema
dbaccess $DB - <<SQL >/dev/null 2>&1
drop table if exists $T;
create table $T (id serial8, b boolean, bi bigint, lv lvarchar(500),
 n1 list(row(a integer, b set(char(3) not null)) not null),
 n2 set(row(x smallint, y varchar(10)) not null) not null);
SQL
out=$($ADB -q -noperms -d $DB -t $T 2>&1)
dbaccess $DB - <<SQL >/dev/null 2>&1
drop table $T;
SQL
fail=0
for want in "SERIAL8" "BIGINT" \
  "LIST(ROW(a INTEGER,b SET(CHAR(3) NOT NULL)) NOT NULL)" \
  "SET(ROW(x SMALLINT,y VARCHAR(10)) NOT NULL) NOT NULL"; do
  echo "$out" | grep -qF "$want" || { echo "MISSING: $want"; fail=1; }
done
echo "$out" | grep -qi " boolean" || { echo "MISSING: boolean"; fail=1; }
echo "$out" | grep -qi " lvarchar" || { echo "MISSING: lvarchar"; fail=1; }
echo "$out" | grep -q UNKNOWN && { echo "UNKNOWN type in output"; fail=1; }
[ $fail = 0 ] && echo "adbschema types OK" || { echo "$out"; exit 1; }
