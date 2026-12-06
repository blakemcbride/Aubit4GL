class rect extends shape
private
	define w,h integer

	function setsize(a,b)
	define a,b integer
		let w=a
		let h=b
	end function

	function area()
		return w*h
	end function
end class
