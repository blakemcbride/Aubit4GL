ls *.4ae | awk '
BEGIN {
print "["
first=0
print "{\"name\":\"fgldemo/fgldemo\", \"path\":\"fgldemo/fgldemo.4ae\"}"
}
END {
print "]"
}

{
gsub(".4ae","")
if (first) {
	first=0
} else {
	print ","
}
if ($1=="customer") {
print "{\"name\": \"" $1 "\", \"ssh\": { \"host\": \"192.168.2.104\", \"path\": \"/home/aubit4gl/aubit4glsrc/node/baseProgs/customer.4ae\" }  }"
} else {
print "{\"name\": \"" $1 "\"}"
}
}' > applications.json


