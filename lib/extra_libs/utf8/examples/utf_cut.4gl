

code
#include <wchar.h>
#include <unicase.h>
#include <unistr.h>
#include "uniconv.h"
#include "uninorm.h"
endcode

main
	define txt varchar(1024)
	define rtn varchar(1024)
	define stmt varchar(1024)
	define n,p,q,s,t smallint


	let n=num_args()

	if n!=2 then
		display "ERROR:  u8cut <STRING> <LENGTH>"
		exit program 1
		end if

	let txt=arg_val(1)
	let t=arg_val(2)
	let t=abs(t)

	display txt[1,t],'   normal subscripting'
	let txt=u8cut(txt,t)
	display txt,'   utf8 subscripting'
	exit program

	end main


# to return utf-safe right trim ([1,n])
function u8cut(ut_txt,ut_n)				# ut_		# Utf, cuT (uc_ already in use for case shifting)
	define ut_txt varchar(2048)
	define ut_n,ut_t smallint

	if length(ut_txt)=0 then
		display "u8cut: ERROR:  text needed as first argument "
		return 'NO TEXT'
		#exit program 1
		end if
	if ut_n is null then let ut_n=0   end if
	if ut_n=0 then
		display "u8cut:  positive length required as second argument"
		let ut_n=5									# to give query marks plus 2 chars of text
		let ut_txt='?? ',ut_txt
		#exit program 1
		end if
	let ut_n=abs(ut_n)

	if utf_len(ut_txt)=length(ut_txt) then			# no multibyte characters at all
		return ut_txt[1,ut_n]
		end if

	let ut_t=ut_n									# the starting point for assessing change
	while 1
		let ut_t=ut_t+1
		if utf_len(ut_txt[1,ut_t])>ut_n then		# we've reached the target, so quit the WHILE loop
			#if utf_len(ut_txt[1,ut_t])=ut_n then		# we've reached the target, so quit the WHILE loop
			let ut_t=ut_t-1
			exit while
			end if
		#let ut_t=ut_t+1
		end while

	return ut_txt[1,ut_t]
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
