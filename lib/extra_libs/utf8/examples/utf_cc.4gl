
{
======
README
======

# 1 libunistring-dev is REQUIRED

# 2 --------------------------------------------------------------------------------
This program is simply a test wrapper for the library file utf_CCLIB.4gl
which contains unicode (currently UTF-8) case-change functions in 'C'

This test wrapper takes a quoted string argument which may contain multibyte UTF-8 characters,
and displays the lower-case, upper-case, and title-case forms.
	When incorporated into a system library (libPLUTO), further processing will be wanted,
	to modify title-case forms for short words and different languages.

The run-time call will be
utf_cc "soMe variable text ooh là lÀ"			# where 'unicode_cc' may be replaced by the chosen <executable-name>
	The quotation marks around the string are not required, but reduce the processing,
	and will render the inter-word spacings precisely, rather than transform them into uniform space-characters.

In AUBIT 4GL (A4GL) it needs to be compiled in the form
4glpc utf_cc.4gl utf_ccLIB.4gl -o utf_cc -lunistring
	where utf_cc (without any suffix, following local protocol) is the executable name
# ----------------------------------------------------------------------------------

# 3 the libunistring library
The 'libunistring' library implements Unicode strings (in the UTF-8, UTF-16, and UTF-32 encodings),
together with functions for Unicode characters (character names, classifications, properties)
and functions for string processing (formatted output, width, word breaks, line breaks, normalization,
case folding, regular expressions).

The library is available in Cygwin and MinGW (Minimalist GNU for Windows)

# 3.1 libunistring2 package
This package contains the shared library.

For FILES, see:
https://ubuntu.pkgs.org/20.10/ubuntu-main-arm64/libunistring2_0.9.10-4_arm64.deb.html

# 3.2 libunistring-dev
This package contains the development support files needed to compile and link against libunistring,
as well as the documentation in Info and HTML format.

For FILES, see:
https://ubuntu.pkgs.org/20.10/ubuntu-main-arm64/libunistring-dev_0.9.10-4_arm64.deb.html

NOTE that u8_totitle fails on a dot-separator:  mr a.b.smith -> Mr A.b.smith
}


main
	define txt varchar(1024)
	define rtn varchar(1024)
	define n,p,q smallint
	#define rpl varchar(4)

	let n=num_args()
	#let rpl=' '

	if n=0 then
		display "ERROR:  quoted text required as argument to program call"
		exit program 1
		end if

	{
	let q= arg_val(n)
	if q>0 then let n=n-1   end if
	}

	if n=1 then
		let txt=arg_val(1)
		end if
		
	if n>1 then
		let txt=arg_val(1)
		let p=2
		while p<=n
			let txt=txt,' ',arg_val(p)
			let p=p+1
			end while
		end if


	if length(txt)=0 then
		display "ERROR:  quoted text required as argument to program call"
		exit program 1
		end if

#	if txt matches "*.[A-Za-z]*" then
#		display txt
#		display 'match'
#		case
#			when txt NOT matches "*#*"			# single-character replacements to be preferred
#				let rpl='#'; exit case
#			when txt NOT matches "*|*"
#				let rpl='|'; exit case
#			when txt NOT matches "*~*"
#				let rpl='~'; exit case
#			when txt NOT matches "*@*"
#				let rpl='@'; exit case
#
#			when txt NOT matches "*#_*"			# try 2-char units
#				let rpl='#_'; exit case
#			when txt NOT matches "*!_*"
#				let rpl='!_'; exit case
#			when txt NOT matches "*!_*"
#				let rpl='!_'; exit case
#			when txt NOT matches "*^|*"
#				let rpl='^|'; exit case
#
#			when txt NOT matches "*^_*"			# 3-char units are desperate;  the underscore fails to separate by itself, but is ok with other non-alpha chars
#				let rpl='^_' ; exit case
#			when txt NOT matches "*$_*"
#				let rpl='$_' ; exit case
#			when txt NOT matches "*#$_*"
#				let rpl='#$_' ; exit case
#			when txt NOT matches "*#^_*"
#				let rpl='#^_' ; exit case
#			end case
#		let txt=aclfgl_replace_in_string(txt,'.',rpl)
#		end if

	{
	let n=length(txt)
	for p=1 to n
		if ord(txt[p])>127
			then display "Is UTF" ; exit program
			end if
		let p=p+1
		end for
	display 'Not UTF' ; exit program
	}

	display "Input      :  ",txt
	display ""
	display "Upper case :  ",uc(txt)
	display "Lower case :  ",lc(txt)
	display "Title case :  ",tc(txt)
	display ""
	display "No of chars:  ",utf_len(txt)				# will be a (non-small) integer
	display "Byte count :  ",length(txt)

#	let txt=aclfgl_replace_in_string(tc(txt),rpl,'.')
#	display txt

	{
	if q>0 then
	display 'main function again:  ',utf_ss(txt,q)
	end if
	}

	end main
