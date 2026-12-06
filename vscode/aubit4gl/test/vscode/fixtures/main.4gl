main
  define total integer
  define name char(10)
  let total = 1
  call show(total)
  display name
end main

function show(p)
  define p integer
  define loc smallint
  let loc = p + 1
  display loc
end function
