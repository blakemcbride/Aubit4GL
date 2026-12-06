# Root of the sample inheritance chain: shape <- rect <- square.
# Nothing here extends anything, so a shape has no parent object.
class shape
private
	define name char(20)

	function setname(a)
	define a char(20)
		let name=a
	end function

	function describe()
		if name is null or name=" " then
			return "a shape"
		end if
		return name clipped
	end function

	# Overridden by rect - calling area() on a square resolves to
	# rect.area() two levels up the chain.
	function area()
		return 0
	end function
end class
