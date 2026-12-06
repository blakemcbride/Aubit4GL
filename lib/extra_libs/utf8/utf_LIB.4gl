
code
#include <unicase.h>
#include <unistr.h>
#include "uniconv.h"
#include "uninorm.h"
endcode

{
======
README
======

# 1 libunistring-dev is REQUIRED

# 2 --------------------------------------------------------------------------------
2.1
This library code is a A4GL wrapper for
(a) unicode case-change functions in 'C', and
(b) simple unicode string-splitting (ie [1,n])
using the unistring library.
It also provides a UTF character length function, necessary for the above.

It is designed to be used within a library (libPLUTO.4gl)
The calls to C functions u8_* may be modified to be u16_* or u32_* calls, depending on the locale,
	hence the name of this wrapper is not specific.

	When incorporated into a system library (eg libPLUTO.4gl in the original development context),
	further processing will be desirable, to modify title-case forms for short words and different languages.

This module needs to be linked into that existing library using (for example)
4glpc libPLUTO.4gl utf_ccLIB.4gl -o libPLUTO.so -lunistring
- the main library name will need to be reviewed in the light of local circumstances.

2.2
Test modules, utf_cc.4gl and utf_cut.4gl, are also provided, to test this utf_LIB.4gl
They needs to be compiled as (for example)
4glpc utf_cc.4gl utf_ccLIB.4gl -o utc_cc -lunistring
and then run as 
utf_cc "soMe tesT striNg with áccents"
or
utf_cut "égalitée" 8		(where on byte 8 the normal [1,8] will take only the first byte of the multibyte character "é")
							(and yes, I know the word is not "correct"!)

2.3
Normalisation of title-case usage is not done here, since that is dependent on the current locale;
	the development locale, for example, is british english, but non-UK names and addresses need their own rules.
The function mc() (mixed case) in libPLUTO calls tc() here, and then applies suitable rules for short words and common abbreviations,
	depending in part on whether the strings being processed are names, address lines, or book titles.
This module is purely functional, and is not designed for literary use.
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
# -------------------------------------------------------------------------------------------------------------

# 4  WARNING:  
u8_totitle fails on a dot-separator (eg mr a.b.smith, gives Mr A.b.smith)
It also fails to recognize the colon (:) and the underscore (_) as separators,
and more importantly, fails to recognize the apostrophe ('),
	which is ok for abbreviations (adam's, can't), but NOT for o'Hara, O'Donovan, M de l'Isle ...
but u8_totitle is ok with the other separators used in libPLUTO.mc (- .,'"()/), and for all the other non-alpha ascii keys

This is logged with Ubuntu as a bug.
# -------------------------------------------------------------------------------------------------------------
}


# to return upper case
function uc(uc_txt)				# uc_
	define uc_txt varchar(2048)

code
	uint8_t *result ;
	size_t length;
	const char *iso639_language = NULL ;
	uninorm_t nf = NULL ;
	result = u8_toupper (uc_txt, strlen(uc_txt), iso639_language, nf, NULL, &length);
	strncpy(uc_txt,result,length);				// copy the result back over the original
	uc_txt[length]=0;							// add the string terminator
	free(result);								// free memory
end code

	return uc_txt								# and return the case-changed string
	end function


# to return lower case
function lc(lc_txt)				# lc_
	define lc_txt varchar(2048)

code
	uint8_t *result ;
	size_t length;
	const char *iso639_language = NULL ;
	uninorm_t nf = NULL ;
	result = u8_tolower (lc_txt, strlen(lc_txt), iso639_language, nf, NULL, &length);
	strncpy(lc_txt,result,length);
	lc_txt[length]=0;
	free(result);
end code

	return lc_txt
	end function


# to return title case
function tc(tc_txt)				# tc_
	define tc_txt varchar(2048)
	define tc_rpl varchar(4)
	define tc_flg smallint

	let tc_rpl=' '
	let tc_flg=0

	if tc_txt matches "*.[A-Za-z]*" then			# u8_totitle doesn't handle dots as separators
		let tc_flg=1
		#display tc_txt
		#display 'match'
		case
			when tc_txt NOT matches "*#*"			# single-character replacements to be preferred
				let tc_rpl='#'; exit case
			when tc_txt NOT matches "*|*"
				let tc_rpl='|'; exit case
			when tc_txt NOT matches "*~*"
				let tc_rpl='~'; exit case
			when tc_txt NOT matches "*@*"
				let tc_rpl='@'; exit case

			when tc_txt NOT matches "*#_*"			# try 2-char units
				let tc_rpl='#_'; exit case
			when tc_txt NOT matches "*!_*"
				let tc_rpl='!_'; exit case
			when tc_txt NOT matches "*!_*"
				let tc_rpl='!_'; exit case
			when tc_txt NOT matches "*^|*"
				let tc_rpl='^|'; exit case

			when tc_txt NOT matches "*^_*"			# 3-char units are desperate;  the underescore fails to separate by itself, but is ok with other non-alpha chars
				let tc_rpl='^_' ; exit case
			when tc_txt NOT matches "*$_*"
				let tc_rpl='$_' ; exit case
			when tc_txt NOT matches "*#$_*"
				let tc_rpl='#$_' ; exit case
			when tc_txt NOT matches "*#^_*"
				let tc_rpl='#^_' ; exit case
			end case
		let tc_txt=aclfgl_replace_in_string(tc_txt,'.',tc_rpl)
		end if


code
	uint8_t *result ;
	size_t length;
	const char *iso639_language = NULL ;
	uninorm_t nf = NULL ;
	result = u8_totitle (tc_txt, strlen(tc_txt), iso639_language, nf, NULL, &length);
	strncpy(tc_txt,result,length);
	tc_txt[length]=0;
	free(result);
end code

	# ------------------------------------------------------------------------------------
	# WARNING:  u8_totitle fails on a dot-separator (eg mr a.b.smith, giving Mr A.b.smith)
	# but is ok with all the other separators used (- ,'"()/)
	# ------------------------------------------------------------------------------------

	if tc_flg=1 then
		let tc_txt=aclfgl_replace_in_string(tc_txt,tc_rpl,'.')
		end if
	#display tc_txt

	return tc_txt
	end function


# to return no of utf8 characters
function utf_len(ul_txt)				# ul_
	define ul_txt varchar(2048)
	define ul_n integer

code
	ul_n = u8_mbsnlen(ul_txt, strlen(ul_txt)) ;
end code

	return ul_n
	end function


# to return utf-safe right trim ([1,n])
function u8cut(ut_txt,ut_n)				# ut_		# Utf, cuT (uc_ already in use for case shifting)
	define ut_txt varchar(2048)
	define ut_n,ut_p smallint

	# check arguments
	if length(ut_txt)=0 then
		display "u8cut: ERROR:  text needed as first argument "
		return 'NO TEXT'
		end if
	if ut_n is null then let ut_n=0   end if
	if ut_n=0 then
		display "u8cut:  positive length required as second argument"
		let ut_n=5									# to give query marks plus 2 chars of text
		let ut_txt='?? ',ut_txt
		end if
	let ut_n=abs(ut_n)								# just in case ...

	# check length of string to detect multibyte characters
	if utf_len(ut_txt)=length(ut_txt) then			# no multibyte characters at all
		return (ut_txt[1,ut_n] clipped)				# clipped - for added safety
		end if

	# process for multibyte characters
	let ut_p=ut_n									# set the pointer to the required length, as the starting point for assessing change
	while 1
		let ut_p=ut_p+1								# increase the pointer (we know already there are multibyte characters)
		if utf_len(ut_txt[1,ut_p])>ut_n then		# we've overreached the target, and are started on a new character
			let ut_p=ut_p-1							# so step back one character
			exit while								# and quit the WHILE loop
			end if
		end while

	return (ut_txt[1,ut_p] clipped)					# clipped - for added safety
	end function
