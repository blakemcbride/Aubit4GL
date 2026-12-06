#ifndef MYSQL_COMPAT_H
#define MYSQL_COMPAT_H

#include <mysql.h>
#include <stdbool.h>   // for bool/_Bool


/* 
 * Compatibility for my_bool
 * Old MySQL: my_bool is already defined as char
 * New MySQL: my_bool removed; map it to bool
 */

#if !defined(my_bool)
	//typedef bool my_bool;
#endif

/* Optional: macro to assign old char flags to _Bool safely */
#define MY_BOOL_ASSIGN(dst, src) (*(dst) = !!(src))
#define MYSQL_LENGTH_ASSIGN(dst, src) ((dst) = (unsigned long *)&(src))

#endif /* MYSQL_COMPAT_H */

