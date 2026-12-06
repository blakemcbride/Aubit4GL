class square extends rect
private
	define unused_marker integer

	# this.setsize() is inherited from rect - one level up.
	function setside(a)
	define a integer
		call this.setsize(a,a)
	end function
end class
