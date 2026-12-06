{ Example set of functions exported over REST (tools/rest). No database needed. }

function add(a, b)
define a, b integer
return a + b
end function

function greet(name)
define name char(40)
return "hello, " || name clipped || "!"
end function

function divide(a, b)
define a, b float
define r float
{ fglproto works out return types from the RETURN expression: return a variable, not a bare NULL }
let r = NULL
if b != 0 then
    let r = a / b
end if
return r
end function

function describe(n, label, ratio)
define n smallint
define label char(30)
define ratio float
define big smallint
display "describe called with ", n, " ", label clipped, " ", ratio     { goes to stderr, never the protocol }
let big = (n > 10)
return n * 2, label clipped, ratio * 2, big
end function

function slow(secs)
define secs integer
sleep secs
return secs
end function

function crash()
display "about to die"
exit program 3
end function

function nothing()
end function
