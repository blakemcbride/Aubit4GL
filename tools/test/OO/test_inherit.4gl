# Exercises the three-level inheritance chain shape <- rect <- square:
# method lookup up the chain, castTo, and object lifetime/refcounting.

main
define s object(square)
define r object(rect)
define i integer

	display "--- method resolution up a 3-level chain ---"
	let s = square.new()
	call s.setside(4)
	# setside is square's own, setsize/area come from rect,
	# setname/describe come from shape.
	call s.setname("a 4x4 square")
	display "  s.area()     = ", s.area()        # rect.area, 1 level up
	display "  s.describe() = ", s.describe()    # shape.describe, 2 levels up

	display "--- castTo: view the same object as its parent ---"
	let r = s.castTo("rect")
	display "  r.area()     = ", r.area()

	display "--- refcounts: a square holds its rect, which holds its shape ---"
	call aclfgl_dump_objects()

	display "--- lifetime: 500 chains built and dropped in a sub-scope ---"
	call churn(500)
	display "  heap after they all went out of scope:"
	call aclfgl_dump_objects()
end main

function churn(n)
define n,i integer
define t object(square)
	for i = 1 to n
		let t = square.new()
		call t.setside(i)
		if t.area() != i*i then
			display "  MISMATCH at ",i
			exit program 1
		end if
	end for
end function
