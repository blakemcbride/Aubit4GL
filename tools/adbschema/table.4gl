define mv_exprtext byte



define lv_colnames array[2000] of char(128) #in IDS varchar(128,0)
define mv_idx_cnt smallint
define lv_st record
	tabname char(128), 	#In IDS 9.x tabname (and most indentifiers) are varchar(128,0)
	owner char(32),		#char(32) in IDS
	tabid integer,
	tabtype char(1),
	partnum integer
end record
define dtparts array[10] of char(10)

define lv_sc record
	colname char(128),
	coltype integer,
	collength integer,
	colno integer,
	coldesc char(512)
end record

define lv_i record 
	idxname    char(128), 	# varchar(128,0) in IDS 9
	owner      char(8),		#char 32 in IDS
	tabid      integer,
	idxtype    char(1),
	clustered  char(1),
	part1      smallint,
	part2      smallint,
	part3      smallint,
	part4      smallint,
	part5      smallint,
	part6      smallint,
	part7      smallint,
	part8      smallint,
	part9      smallint,
	part10     smallint,
	part11     smallint,
	part12     smallint,
	part13     smallint,
	part14     smallint,
	part15     smallint,
	part16     smallint
end record
define mv_located integer
define mv_real_table char(64)
define mv_at_n integer			# entries loaded from sysattrtypes for one collection/row column
define mv_at_level array[200] of integer
define mv_at_name array[200] of char(128)
define mv_at_type array[200] of integer
define mv_at_len array[200] of integer
define mv_at_xtd array[200] of integer
define mv_at_declared smallint
define mv_json_tables integer	# -json: tables written so far (for commas)
define mv_json_cols integer	# -json: columns written so far in the current table


code
// Fixed error: implicit declaration of function
endcode

#main
	#call dump_table("w_reg_docs",0,0,0)
	#call dump_table("t_reg_docs",0,0,0)
	#call dump_table("ss1",0,0,0)
#end main

################################################################################
# -json output: {"database":"x","tables":[{"name":..,"owner":..,"type":"table|view","columns":[{"name":..,
#   "type":"CHAR(15)","datatype":0,"length":15,"notnull":true}, ...]}, ...]}
# "type" is the DDL type text (the same decoding as the CREATE TABLE output), "datatype"/"length" are the raw
# syscolumns coltype/collength.
################################################################################
################################################################################
# Type names for collection columns: SET / MULTISET / LIST / ROW(...) store their element types as a tree in
# sysattrtypes (one row per node, in pre-order, with a nesting level). Atomic types are named by base_desc().
################################################################################
function base_desc(lv_t, lv_len, lv_xtd)
define lv_t, lv_len, lv_xtd integer
define lv_d char(128)

	initialize lv_d to null
	case lv_t
		when 0 let lv_d="CHAR(",lv_len using "<<<<<<<",")"
		when 1 let lv_d="SMALLINT"
		when 2 let lv_d="INTEGER"
		when 3 let lv_d="FLOAT"
		when 4 let lv_d="SMALLFLOAT"
		when 5 let lv_d="DECIMAL(",decode_decimal(lv_len),")"
		when 6 let lv_d="SERIAL"
		when 7 let lv_d="DATE"
		when 8 let lv_d="MONEY(",decode_decimal(lv_len),")"
		when 10 let lv_d="DATETIME ",decode_datetime(lv_len)
		when 11 let lv_d="BYTE"
		when 12 let lv_d="TEXT"
		when 13 let lv_d="VARCHAR(",decode_varchar(lv_len) clipped,")"
		when 14 let lv_d=decode_interval(lv_len) clipped
		when 15 let lv_d="NCHAR(",lv_len using "<<<<<<<",")"
		when 16 let lv_d="NVARCHAR(",lv_len using "<<<<<<<",")"
		when 17 let lv_d="INT8"
		when 18 let lv_d="SERIAL8"
		when 43 let lv_d="LVARCHAR(",lv_len using "<<<<<<<",")"
		when 45 let lv_d="BOOLEAN"
		when 52 let lv_d="BIGINT"
		when 53 let lv_d="BIGSERIAL"
		otherwise
			# named row / distinct / opaque types: look the name up by type id
			if lv_xtd>0 then
				select name into lv_d from sysxtdtypes where extended_id=lv_xtd
			end if
	end case
	if lv_d is null then
		let lv_d="UNKNOWN_TYPE_",lv_t using "<<<<<<"
	end if
	return lv_d
end function


# Append the sysattrtypes tree of extended type lv_xid to the mv_at_ arrays (pre-order, one row per node).
function load_tree(lv_xid)
define lv_xid integer

	if mv_at_n>=190 then
		return
	end if
	if not mv_at_declared then
		prepare p_attr from "select levelno,fieldname,type,length,xtd_type_id from sysattrtypes where extended_id=? order by seqno"
		declare c_attr cursor for p_attr
		let mv_at_declared=1
	end if
	foreach c_attr using lv_xid into mv_at_level[mv_at_n+1],mv_at_name[mv_at_n+1],mv_at_type[mv_at_n+1],mv_at_len[mv_at_n+1],mv_at_xtd[mv_at_n+1]
		let mv_at_n=mv_at_n+1
		if mv_at_n>=200 then
			exit foreach
		end if
	end foreach
end function


# Description of node i of a loaded tree whose last node is lv_end (recursive: SET(ROW(a INTEGER, b SET(...)))).
# lv_root: the node is the root of its tree - its own NOT NULL flag belongs to whoever refers to the tree.
function attr_desc(i, lv_end, lv_root)
define i, lv_end, lv_root integer
define lv_r char(512)
define lv_part char(512)
define lv_t integer
define lv_nn char(10)
define j, k, lv_base, lv_newend integer

	let lv_t=mv_at_type[i]
	let lv_nn=""
	if lv_t>255 then
		if lv_t-256<255 then
			let lv_t=lv_t-256
			let lv_nn=" NOT NULL"
		end if
	end if
	if lv_root then
		let lv_nn=""
	end if

	if lv_t<19 or lv_t>22 then
		let lv_r=base_desc(lv_t, mv_at_len[i], mv_at_xtd[i]) clipped
		let lv_r=lv_r clipped,lv_nn
		return lv_r
	end if

	# An element that is itself an unnamed row/collection type is stored as a tree of its own
	if mv_at_xtd[i]>0 and not lv_root then
		let lv_base=mv_at_n+1
		call load_tree(mv_at_xtd[i])
		let lv_newend=mv_at_n
		if lv_newend>=lv_base then
			let lv_r=attr_desc(lv_base, lv_newend, 1)
			let lv_r=lv_r clipped,lv_nn
			return lv_r
		end if
	end if

	case lv_t
		when 19 let lv_r="SET("
		when 20 let lv_r="MULTISET("
		when 21 let lv_r="LIST("
		otherwise let lv_r="ROW("
	end case

	# direct children: the following nodes one level deeper, skipping each child's own subtree
	let j=i+1
	let k=0
	while j<=lv_end and mv_at_level[j]>mv_at_level[i]
		if mv_at_level[j]=mv_at_level[i]+1 then
			if k>0 then
				let lv_r=lv_r clipped,", "
			end if
			let k=k+1
			let lv_part=attr_desc(j, lv_end, 0)
			if lv_t=22 and mv_at_name[j] is not null then
				let lv_r=lv_r clipped,mv_at_name[j] clipped," ",lv_part clipped
			else
				let lv_r=lv_r clipped,lv_part clipped
			end if
		end if
		let j=j+1
	end while
	let lv_r=lv_r clipped,")",lv_nn
	return lv_r
end function


function collection_desc(lv_tabid, lv_colno)
define lv_tabid, lv_colno integer
define lv_xid integer

	let mv_at_n=0
	select extended_id into lv_xid from syscolumns where tabid=lv_tabid and colno=lv_colno
	if lv_xid is null or sqlca.sqlcode!=0 then
		return "UNKNOWN_COLLECTION"
	end if
	call load_tree(lv_xid)
	if mv_at_n=0 then
		return "UNKNOWN_COLLECTION"
	end if
	return attr_desc(1, mv_at_n, 0)
end function


function json_esc(lv_s)
define lv_s char(520)
define lv_r char(1100)
define a, b, lv_len integer

	let lv_len=length(lv_s)
	let lv_r=" "
	let b=1
	for a=1 to lv_len
		if lv_s[a]="\"" or lv_s[a]="\\" then
			let lv_r[b]="\\"
			let b=b+1
		end if
		let lv_r[b]=lv_s[a]
		let b=b+1
	end for
	if b=1 then
		return ""
	end if
	return lv_r[1,b-1]
end function


function json_table_start(lv_name, lv_owner, lv_tabtype)
define lv_name, lv_owner char(128)
define lv_tabtype char(1)
define lv_str char(600)
define lv_kind char(5)
define lv_e1, lv_e2 char(1100)

	if mv_json_tables>0 then
		call outstr(",")
	end if
	let mv_json_tables=mv_json_tables+1
	let mv_json_cols=0
	let lv_kind="table"
	if lv_tabtype="V" then
		let lv_kind="view"
	end if
	let lv_e1=json_esc(lv_name)
	let lv_e2=json_esc(lv_owner)
	let lv_str="{\"name\":\"",lv_e1 clipped,"\",\"owner\":\"",lv_e2 clipped,"\",\"type\":\"",lv_kind clipped,"\",\"columns\":["
	call outstr(lv_str)
end function


function json_column(lv_name, lv_desc, lv_ctype, lv_clen)
define lv_name char(128)
define lv_desc char(512)
define lv_ctype, lv_clen integer
define lv_str char(1400)
define lv_d char(512)
define lv_n char(5)
define lv_dlen integer
define lv_e1, lv_e2 char(1100)

	# the DDL text ends with NOT NULL for non-nullable columns: split that off into its own field
	let lv_n="false"
	let lv_d=lv_desc
	let lv_dlen=length(lv_d)
	if lv_dlen>=8 then
		if lv_d[lv_dlen-7,lv_dlen]="NOT NULL" then
			let lv_n="true"
			if lv_dlen>8 then
				let lv_d=lv_d[1,lv_dlen-8]
			else
				let lv_d=" "
			end if
		end if
	end if

	if mv_json_cols>0 then
		call outstr(",")
	end if
	let mv_json_cols=mv_json_cols+1
	let lv_e1=json_esc(lv_name)
	let lv_e2=json_esc(lv_d)
	let lv_str="{\"name\":\"",lv_e1 clipped,"\",\"type\":\"",lv_e2 clipped,"\",\"datatype\":",lv_ctype using "<<<<<&",",\"length\":",lv_clen using "<<<<<<<<&",",\"notnull\":",lv_n clipped,"}"
	call outstr(lv_str)
end function


function json_table_end()
	call outstr("]}")
end function


################################################################################
function dump_table(lv_t,lv_systables,lv_prefix_idx,lv_no_owner)
define lv_t, lv_owner_i_str, lv_owner_t_str char(64) #In IDS all varchar(128,0)
define lv_str char(256)
define lv_bigstr char(32000)
define lv_l char(1)
define lv_es,lv_ns  integer
define lv_stid integer,
       lv_stname,lv_so char(64)
define lv_txt CHAR(256)
define lv_c1,lv_c2 integer
define lv_nn char(10)
define lv_servname char(64)
define lv_fulldb char(256)
define lv_dbname char(64)
DEFINE lv_systables integer	#true or false, process Informix sys* tables (default=0)
DEFINE lv_prefix_idx smallint  #true or false, add prefic to index names (default=false)
DEFINE lv_no_owner smallint
define lv_qry char(80)
define lv_c integer
define lv_localdb char(64)
define a integer
define lv_ncols integer


define lv_systab_name char(128)
define lv_syscolumns_name char(128)
define lv_syssyntable_name char(128)
define lv_sysviews_name char(128)
define lv_q1 char(512)
define lv_len integer

	call locate_blob()

	let lv_systab_name="systables"
	let lv_syscolumns_name="syscolumns"
	let lv_syssyntable_name="syssyntable"
	let lv_sysviews_name="sysviews"

	let lv_t=downshift(lv_t)

	if lv_t matches "*:*" then
		let lv_localdb=lv_t
		for a=1 to length(lv_localdb)
			if lv_localdb[a]=":" then
				let lv_t=lv_localdb[a+1,64]
				let lv_localdb=lv_localdb[1,a-1]
				let lv_systab_name=lv_localdb clipped,":systables"
				let lv_syscolumns_name=lv_localdb clipped,":syscolumns"
				let lv_syssyntable_name=lv_localdb clipped,":syssyntables"
				let lv_sysviews_name=lv_localdb clipped,":sysviews"
				exit for
			end if
		end for
	end if
	
	if lv_t="all" then
		let mv_idx_cnt = 0
		if lv_systables = 1 then
				let lv_qry="select tabname,tabid from ",lv_systab_name clipped," order by 2"
		else
				let lv_qry="select tabname,tabid from ",lv_systab_name clipped," where tabid>99 order by 2"
		end if
		
		prepare p_get_tables from lv_qry
			declare c_get_tables cursor for p_get_tables

		foreach c_get_tables into lv_t
			call dump_table(lv_t,lv_systables,lv_prefix_idx,lv_no_owner)
		end foreach
		return
	end if
        if is_online() then
                # Get our basic table information for online
		let lv_q1=" select tabid,owner,tabtype,partnum from ",lv_systab_name," where tabname='",lv_t clipped,"'"
		
	        prepare p_q1 from lv_q1
		declare c_q1 cursor for p_q1 open c_q1 fetch c_q1 into lv_st.tabid,lv_st.owner,lv_st.tabtype ,lv_st.partnum 
        else
                # Get our basic table information for SE
                let lv_st.partnum=-1
		let lv_q1=" select tabid,owner,tabtype from ", lv_systab_name clipped, " where tabname='",lv_t clipped,"'"
	        prepare p_q2 from lv_q1 declare c_q2 cursor for p_q2 open c_q2 fetch c_q2 into lv_st.tabid,lv_st.owner,lv_st.tabtype 
        end if

	
	if sqlca.sqlcode=100 then
		if get_mode()!=3 then
			DISPLAY "Table ",lv_t clipped," not found"
		end if
		return
	end if
	
	
	
	IF lv_st.tabtype="S" THEN
		# create synonym "aubit4gl".stab2 for test1@mike_2:"informix".systables;
		initialize lv_so to null

		let lv_q1="select servername, dbname, btabid,tabname,owner from ", 
				lv_syssyntable_name clipped, " where tabid=",lv_st.tabid
		#display lv_q1
		prepare p_syn from  lv_q1
		execute p_syn into lv_servname, lv_dbname, lv_stid, lv_stname,lv_so  

		
		if lv_stid is not null  then
			let lv_q1="select tabname,owner from ",lv_systab_name," where tabid=",lv_stid
			prepare p_so from  lv_q1
			execute p_so into lv_stname,lv_so 
		else 
			#
		end if
		if lv_dbname is null then let lv_dbname=" " end if
		if lv_servname is null then let lv_servname=" " end if
		let lv_fulldb=lv_dbname

		if length(lv_servname) then
			let lv_fulldb=lv_dbname clipped, "@",lv_servname
		end if

		if length(lv_fulldb) then
			let lv_fulldb=lv_fulldb clipped,":"
		end if

		if get_mode()=0 then

			call outstr(" ")
			let lv_str="CREATE SYNONYM"
			if lv_no_owner is not null then
				let lv_str=lv_str clipped, " ", lv_stname clipped
			else
				let lv_str=lv_str clipped, " \"",lv_st.owner CLIPPED,"\".",lv_stname clipped
			end if

			let lv_str=lv_str clipped, " FOR ", lv_fulldb clipped, "\"",lv_so clipped,
				"\".",lv_stname clipped,";"
			call outstr(lv_str)
			call outstr(" ")
		else
			if get_mode()=1 then
				call dump_synonym_fileschema(lv_t,lv_fulldb, lv_stname);
			end if
		end if
	
		RETURN
	END IF
	
	
	IF lv_st.tabtype="V" and get_mode()!=1 and get_mode()!=3 THEN
		SELECT collength into lv_len FROM syscolumns,systables where tabname=lv_sysviews_name and colname="viewtext"
		let lv_q1="SELECT viewtext,seqno FROM ",lv_sysviews_name clipped," WHERE tabid=",lv_st.tabid," ORDER BY seqno"
		prepare p_sv from  lv_q1
		DECLARE c_get_view CURSOR FOR p_sv
		LET lv_bigstr=" "
code
if (lv_len < 0 || (size_t) lv_len>=sizeof(lv_txt)) {
	printf("Internal error - length of buffer is too small for viewtext\n");
}
endcode
		let lv_c1=1 
		let lv_c2=lv_len
	
		FOREACH c_get_view INTO lv_txt
			LET lv_bigstr[lv_c1,lv_c2]=lv_txt
			let lv_c1=lv_c1+lv_len
			let lv_c2=lv_c2+lv_len
		END FOREACH
	
		if get_mode()=0 then
			CALL outstr(lv_bigstr)
		end if
	
		RETURN
	END IF
	
	
	
	
	IF lv_st.tabtype="T" OR (lv_st.tabtype="V" and (get_mode()=1 or get_mode()=3)) THEN
		# Generate out CREATE TABLE line
	
		if get_mode()=0 then
			let lv_str= "CREATE TABLE"
			if lv_no_owner then
				let lv_str=lv_str clipped," ",lv_t clipped," ("
			else
				let lv_str=lv_str clipped," \"",lv_st.owner clipped,"\".",lv_t clipped," ("			
			end if
			
			call outstr(lv_str clipped)
		else
			if get_mode()=1 then
				if length(mv_real_table)>0 then
				let lv_str="[",mv_real_table clipped," ",lv_st.tabid using "<<<<<<<<<<"," ",lv_st.partnum using "<<<<<<<<<<<<","]"
				else
				let lv_str="[",lv_t clipped," ",lv_st.tabid using "<<<<<<<<<<"," ",lv_st.partnum using "<<<<<<<<<<<<","]"
				end if
				call outstr(lv_str clipped)
			end if
		end if
		
		
		if get_mode()=3 then
			call json_table_start(lv_t, lv_st.owner, lv_st.tabtype)
		end if

 		let lv_q1=" select colname,coltype,collength,colno,'' from ",
				lv_syscolumns_name clipped," where tabid=",lv_st.tabid ," order by colno"
		prepare p_scols from lv_q1
 		declare c2 cursor for  p_scols

		
		let lv_ncols=0
		foreach c2 into lv_sc.*
			let lv_ncols=lv_ncols+1
		end foreach
		
		# Now process each bit of column information
		let lv_str=" "
		foreach c2 into lv_sc.*
			let lv_c=lv_sc.colno
			let lv_colnames[lv_c]=lv_sc.colname
		
	
			case get_mode()
			when 0 
				if lv_str!=" " then 
					let lv_str=lv_str clipped,"," 
					call outstr(lv_str) 
					let lv_str= " " 
				end if
			when 1
				let lv_str=lv_sc.colname clipped," ",lv_sc.coltype using "<<<<<&"," ",decode_collength(lv_sc.coltype, lv_sc.collength) using "<<<<<&"
				call outstr(lv_str) 
				let lv_str= " "
			when 2
				if lv_sc.colno<lv_ncols then
					let lv_str=get_prefix(),".",lv_sc.colname clipped,","
				else
					let lv_str=get_prefix(),".",lv_sc.colname clipped
				end if
				call outstr(lv_str) 
				let lv_str= " "
			end case
				
		
			if lv_sc.coltype>255 then
				let lv_sc.coltype=lv_sc.coltype-256
				if lv_sc.coltype<255 then
					let lv_nn=" NOT NULL"
				else
					# Its some extended type
					let lv_sc.coltype=lv_sc.coltype+256
				end if
			else
				let lv_nn=""
			end if
	
	
			case lv_sc.coltype
				when 0 let lv_sc.coldesc="CHAR(",lv_sc.collength using "<<<<<<<",")"," ",lv_nn
				when 1 let lv_sc.coldesc="SMALLINT"," ",lv_nn
				when 2 let lv_sc.coldesc="INTEGER"," ",lv_nn
				when 3 let lv_sc.coldesc="FLOAT"," ",lv_nn
				when 4 let lv_sc.coldesc="SMALLFLOAT"," ",lv_nn
	
				when 5 let lv_sc.coldesc="DECIMAL(",decode_decimal(lv_sc.collength),")"," ",lv_nn
	
				when 6 let lv_sc.coldesc="SERIAL"," ",lv_nn
				when 7 let lv_sc.coldesc="DATE"," ",lv_nn
				when 8 let lv_sc.coldesc="MONEY(",decode_decimal(lv_sc.collength),")"," ",lv_nn
				when 9 let lv_sc.coldesc="---"
				when 10 let lv_sc.coldesc="DATETIME ",decode_datetime(lv_sc.collength)," ",lv_nn
				when 11 let lv_sc.coldesc="BYTE"," ",lv_nn
				when 12 let lv_sc.coldesc="TEXT"," ",lv_nn
				when 13 let lv_sc.coldesc="VARCHAR(",decode_varchar(lv_sc.collength) clipped,")"," ",lv_nn
				when 14 let lv_sc.coldesc=decode_interval(lv_sc.collength) clipped," ",lv_nn
				when 15 let lv_sc.coldesc="NCHAR(",lv_sc.collength using "<<<<<<<",")"," ",lv_nn
				when 16 let lv_sc.coldesc="NVARCHAR(",lv_sc.collength using "<<<<<<<",")"," ",lv_nn
				when 17 let lv_sc.coldesc="INT8"," ",lv_nn
				when 18 let lv_sc.coldesc="SERIAL8"," ",lv_nn
				when 19 let lv_sc.coldesc=collection_desc(lv_st.tabid,lv_sc.colno)
				when 20 let lv_sc.coldesc=collection_desc(lv_st.tabid,lv_sc.colno)
				when 21 let lv_sc.coldesc=collection_desc(lv_st.tabid,lv_sc.colno)
				when 22 let lv_sc.coldesc=collection_desc(lv_st.tabid,lv_sc.colno)
				when 43 let lv_sc.coldesc="LVARCHAR(",lv_sc.collength using "<<<<<<<",")"," ",lv_nn
				when 45 let lv_sc.coldesc="BOOLEAN"," ",lv_nn
				when 52 let lv_sc.coldesc="BIGINT"," ",lv_nn
				when 53 let lv_sc.coldesc="BIGSERIAL"," ",lv_nn
	#Andrej mod
				#This is just a hack to allow us to retrive Informix sys* tables info
				#and is higly unlikely to be used in 4GL code anyway
	
				#40=indexkeyarray (Used in Informix sys* tables like sysindices)
				#when 40 let lv_sc.coldesc="CHAR(",10 using "<<<<<<<",")"," ",lv_nn
				#41=rtnparamtypes (Used in sysprocedures)
				#when 41 let lv_sc.coldesc="CHAR(",10 using "<<<<<<<",")"," ",lv_nn

	#Andrej mod end.			


				otherwise

					initialize lv_sc.coldesc to null
					#whenever error continue
					
				#display " searching for  select name from sysxtdtypes where type=",lv_sc.coltype
					select name into lv_sc.coldesc from sysxtdtypes , syscolumns
						where type=lv_sc.coltype and sysxtdtypes.extended_id=syscolumns.extended_id
						and syscolumns.colno=lv_sc.colno and syscolumns.tabid=lv_st.tabid
				#display "sqlca.sqlcode=",sqlca.sqlcode, " searching for  select name from sysxtdtypes where type=",lv_sc.coltype
			
					#whenever error stop
					if get_mode()=0 or get_mode()=3 then
						if  lv_sc.coldesc is null then
							# Don't stop the whole dump for one column type we cannot name: keep the column
							# (its name is what tools like editors need) and say what we could not decode.
							let lv_sc.coldesc="UNKNOWN_TYPE_",lv_sc.coltype using "<<<<<<"
						end if
						if get_mode()=3 and lv_sc.coldesc="lvarchar" then
							let lv_sc.coldesc="lvarchar(",lv_sc.collength using "<<<<<<<",")"," ",lv_nn
						end if
					else
						let lv_sc.coldesc=" "
					end if
			end case
			if get_mode()=3 then
				call json_column(lv_sc.colname, lv_sc.coldesc, lv_sc.coltype, lv_sc.collength)
			end if
			let lv_str="   ",lv_sc.colname clipped," ",lv_sc.coldesc
		end foreach
		
	
	
		if get_mode()=3 then
			call json_table_end()
		end if

		if get_mode()=0 then
			if lv_str!=" " then 
				call outstr(lv_str) 
			end if
		end if
	
	
		# Any server specific stuff ?
		if is_ss() then
			#  Do the server specific stuff..
			if get_mode()=0 then





				select locklevel,fextsize,nextsize into lv_l, lv_es,lv_ns from systables where tabid=lv_st.tabid

				let lv_str=") ", frag_info(lv_st.tabid)
				call outstr(lv_str)

				let lv_str=" EXTENT SIZE ",lv_es using "<<<<<"," NEXT SIZE ",lv_ns using "<<<<<<" 
				if lv_l="P" then
						let lv_str=lv_str clipped," LOCK MODE PAGE"
				Else
						let lv_str=lv_str clipped," LOCK MODE ROW"
				end if
				let lv_str=lv_str clipped,";"
				call outstr(lv_str)
			end if
		else
			if get_mode()=0 then
				let lv_str=");"
				call outstr(lv_str)
			end if
	
		end if
	
	end if
	
	if get_mode()=0 then
		call outstr(" ")
		if get_perms() then
			let lv_str="REVOKE ALL ON \"",lv_st.owner clipped,"\".",
				lv_t clipped," FROM \"public\";"
		call outstr(lv_str)
		end if
	end if
	
	let lv_str=""
	
	
	
	# We don't need to worry about dumping indexes for 
	# fileschema mode
	if get_mode()>=1 then
		return
	end if

	
	###########################################
	# Indexes....
	###########################################
	
	declare c3 cursor for 
		select * from sysindexes where tabid=lv_st.tabid
	
	
	initialize lv_i.* to null
	
	######################
	foreach c3 into lv_i.*
	######################
	
		if lv_prefix_idx then
		 	{
			PG:
			The system uses no more than NAMEDATALEN-1 characters of an 
			identifier; longer names can be written in commands, but they 
			will be truncated. By default, NAMEDATALEN is 64 so the maximum 
			identifier length is 63. If this limit is problematic, it can be 
			raised by changing the NAMEDATALEN constant in src/include/postgres_ext.h.
			
			But some version of Informix database are limited to char(18)
			
			In most RDBMS systems  SQL identifiers and key words must begin with a letter
			
			Problem: trunckating to 16 chars can make index names non-unique
			
			This hack with counter will make sure up to 999 indexes in one 
			database, but it can still happen we get a duplicate name.
			Better sollution is needed
			}
			
			#Some version of Informix RDBMS allow index name to begin 
			#with a space, so we muct get rid of this
			let lv_i.idxname = subst_spaces(lv_i.idxname)
			
			
			let mv_idx_cnt= mv_idx_cnt + 1
			let lv_i.idxname = "I", mv_idx_cnt using "&&&",lv_i.idxname clipped
		end if
		
		let lv_str="Unhandled : '",lv_i.idxtype,"' '",lv_i.clustered,"'"
	
		if lv_no_owner then
			let lv_owner_i_str=""
			let lv_owner_t_str=""
		else
			let lv_owner_i_str="\"",lv_i.owner CLIPPED,"\"."
			let lv_owner_t_str="\"",lv_st.owner CLIPPED,"\"."
		end if
		
		if lv_i.idxtype="U" and (lv_i.clustered="-"  or lv_i.clustered=" ") then
			let lv_str="CREATE UNIQUE INDEX ",lv_owner_i_str clipped,
				lv_i.idxname clipped," ON ",lv_owner_t_str clipped,lv_t clipped," ("
		end if
	
		if lv_i.idxtype="U" and lv_i.clustered="C" then
			let lv_str="CREATE UNIQUE CLUSTER INDEX ",lv_owner_i_str clipped,
				lv_i.idxname clipped," ON ",lv_owner_t_str clipped,lv_t clipped," ("
		end if
	
		if (lv_i.idxtype="-" or lv_i.idxtype="D")  and lv_i.clustered="C" then
			let lv_str="CREATE CLUSTER INDEX ",lv_owner_i_str clipped,
				lv_i.idxname clipped," ON ",lv_owner_t_str clipped,lv_t clipped," ("
		end if
	
		if (lv_i.idxtype="-" or lv_i.idxtype="D") and (lv_i.clustered="-" or lv_i.clustered=" ")  then
			let lv_str="CREATE INDEX ",lv_owner_i_str clipped,
				lv_i.idxname clipped," ON ",lv_owner_t_str clipped,lv_t clipped," ("
		end if
	
		call outstr(" ")
	
		call outstr(lv_str)
	
		if lv_i.part1!=0 then
		  let lv_str=get_column(lv_st.tabid,lv_i.part1)
		  if lv_i.part2!=0 then	
			let lv_str=lv_str clipped,","
			call outstr(lv_str)
			let lv_str=get_column(lv_st.tabid,lv_i.part2)
			if lv_i.part3!=0 then	
			  let lv_str=lv_str clipped,","
			  call outstr(lv_str)
			  let lv_str=get_column(lv_st.tabid,lv_i.part3)
			  if lv_i.part4!=0 then	
				let lv_str=lv_str clipped,","
				call outstr(lv_str)
				let lv_str=get_column(lv_st.tabid,lv_i.part4)
				if lv_i.part5!=0 then	
				  let lv_str=lv_str clipped,","
				  call outstr(lv_str)
				  let lv_str=get_column(lv_st.tabid,lv_i.part5)
				  if lv_i.part6!=0 then	
					let lv_str=lv_str clipped,","
					call outstr(lv_str)
					let lv_str=get_column(lv_st.tabid,lv_i.part6)
					if lv_i.part7!=0 then	
					  let lv_str=lv_str clipped,","
					  call outstr(lv_str)
					  let lv_str=get_column(lv_st.tabid,lv_i.part7)
					  if lv_i.part8!=0 then	
						let lv_str=lv_str clipped,","
						call outstr(lv_str)
						let lv_str=get_column(lv_st.tabid,lv_i.part8)
						if lv_i.part9!=0 then	
						  let lv_str=lv_str clipped,","
						  call outstr(lv_str)
						  let lv_str=get_column(lv_st.tabid,lv_i.part9)
						  if lv_i.part10!=0 then	
							let lv_str=lv_str clipped,","
							call outstr(lv_str)
							let lv_str=get_column(lv_st.tabid,lv_i.part10)
							if lv_i.part11!=0 then	
							  let lv_str=lv_str clipped,","
							  call outstr(lv_str)
							  let lv_str=get_column(lv_st.tabid,lv_i.part11)
							  if lv_i.part12!=0 then	
								let lv_str=lv_str clipped,","
								call outstr(lv_str)
								let lv_str=get_column(lv_st.tabid,lv_i.part12)
								if lv_i.part13!=0 then	
								  let lv_str=lv_str clipped,","
								  call outstr(lv_str)
								  let lv_str=get_column(lv_st.tabid,lv_i.part13)
								  if lv_i.part14!=0 then	
									let lv_str=lv_str clipped,","
									call outstr(lv_str)
									let lv_str=get_column(lv_st.tabid,lv_i.part14)
									if lv_i.part15!=0 then	
									  let lv_str=lv_str clipped,","
									  call outstr(lv_str)
									  let lv_str=get_column(lv_st.tabid,lv_i.part15)
									  if lv_i.part16!=0 then	
										let lv_str=lv_str clipped,","
										call outstr(lv_str)
										let lv_str=get_column(lv_st.tabid,lv_i.part16)
									  else
										call outstr(lv_str)
									  end if
									else
									  call outstr(lv_str)
									end if
								  else
								call outstr(lv_str)
								  end if
								else
							  call outstr(lv_str)
								end if
							  else
							call outstr(lv_str)
							  end if
							else
						  call outstr(lv_str)
							end if
						  else
						call outstr(lv_str)
						  end if
						else
					  call outstr(lv_str)
						end if
					  else
					  call outstr(lv_str)
					  end if
					else
				  call outstr(lv_str)
					end if
				  else
				call outstr(lv_str)
				  end if
				else
			  call outstr(lv_str)
				end if
			  else
				call outstr(lv_str)
			  end if
			else
			  call outstr(lv_str)
			end if
		  else
			call outstr(lv_str)
		  end if
		else
			call outstr(generateComplexIndex(lv_st.tabid, lv_i.idxname))
		end if
		call outstr(");")
	end foreach

	CALL print_triggers(lv_st.tabid)

end function

function generateComplexIndex(p_tabid, p_idxname)
define p_tabid integer
define p_idxname char(128)
define lv_i char(4000)
define lv_procId char(128)
define lv_cols ARRAY[20] OF CHAR(128)
define a integer
define lv_mode INTEGER
define lv_rval CHAR(4000)
define lv_procname char(128)


let lv_procId=" "
for a=1 to 20 
	let lv_cols[a]=" "
end for
prepare p1_ComplexIndex from " select indexkeyarray_out(indexkeys) from SYSINDICES where idxname=?"
DECLARE C1_ComplexIndex cursor for P1_ComplexIndex
OPEN C1_ComplexIndex USING p_idxname
FETCH C1_ComplexIndex into lv_i

# Internal representation of the index keys. Column can have up to three fields, in the format: procid, (col1,col2, . . . , coln), opclassid where 1 < n < 341
# eg. <553>(2, 3)
LET lv_mode=0

FOR a=1 to length(lv_i) 
if lv_i[a]="<" THEN CONTINUE FOR END IF
if lv_i[a]=">" THEN CONTINUE FOR END IF
if lv_i[a]=="(" THEN LET lv_mode=1 CONTINUE FOR END IF
if lv_i[a]=")" THEN exit FOR END IF
if lv_i[a]="," THEN LET lv_mode=lv_mode+1 CONTINUE FOR END IF
if lv_mode=0 THEN 
	let lv_procID=lv_procId clipped, lv_i[a]
ELSE
	LET lv_cols[lv_mode]=lv_cols[lv_mode] clipped, lv_i[a]
END IF
END FOR

SELECT procname INTO lv_procname FROM sysprocedures where procid=lv_procId
LET lv_rval=lv_procname clipped,"("

FOR a=1 to 20
	IF lv_cols[a]!=" " THEN
		SELECT colname INTO lv_cols[a] FROM SYSCOLUMNS WHERE tabid=p_tabid AND colno=lv_cols[a]
		IF a>1 THEN
			LET lv_rval=lv_rval clipped,",",lv_cols[a]
		ELSE 
			LET lv_rval=lv_rval clipped,lv_cols[a]
		END IF
	END IF
END FOR
LET lv_rval=lv_rval clipped,")"

RETURN  lv_rval clipped


END FUNCTION




################################################################################
function get_column(lv_tid,lv_colno)
define lv_tid integer
define lv_colno integer
define lv_asc char(1)
if lv_colno<0 then
	let lv_colno=0-lv_colno 
	return "   "||lv_colnames[lv_colno] clipped || " DESC"
else
	return "   "||lv_colnames[lv_colno]
end if
end function



################################################################################
function decode_decimal(a)
define a integer
define lv_str char(20)
define m integer
	let m=a mod 256
	let a=(a-m)/256
	
	#NOTE: must use '&' so that we dont get empyt output when zero
	
	if m=255 then
		let lv_str=a using "<<<<&"
	else
		let lv_str=a using "<<<<&", ",", m using "<<<<&"
	end if
	
	return lv_str clipped
end function


################################################################################
function decode_interval(a)
define a integer
define pt1,pt2 integer
define lv_part1,lv_part2 char(20)
define lv_str char(40)
define fr1,fr2 integer
define p1,p2 integer

	call set_dtparts()

        let p1 = (a / 16) MOD 16;
	if p1 <= 10 then
		let pt1=  (p1 / 2) 
	else 
		let pt1= 6
	end if

        let fr2 = (a MOD 16) - 10;

        let p2 = a MOD 16;

	if (p2 <= 10) then
		let pt2= (p2 / 2) 
	else 
		let pt2= 6
	end if

        if pt1 != 6 then
            	let fr1 = (a / 256) + p1 - p2
		if fr1!=2 then
			let lv_part1=dtparts[pt1+1] clipped,"(",fr1 using "<<<<<",")"
		else
			let lv_part1=dtparts[pt1+1] clipped,"(",fr1 using "<<<<<",")"
		end if
        else
		let lv_part1=dtparts[pt1+1];
	end if

        if pt2 = 6  then
		let lv_part2=dtparts[pt2+1] clipped,"(",fr2 using "<<<<<",")"
        else
		let lv_part2=dtparts[pt2+1]
	end if

	let lv_str= "INTERVAL ", lv_part1 clipped, " TO ", lv_part2 ;

	return lv_str
end function



################################################################################
function decode_varchar(a)
define a integer
define lv_str char(20)
if ((a / 256) MOD 256) then
let lv_str=(a MOD 256) using "<<<<",",",((a / 256) MOD 256) USING "<<<<"
else
let lv_str=(a MOD 256) using "<<<<"
end if

return lv_str clipped
end function



################################################################################
function decode_datetime(a)
define a integer
define pt1,pt2 integer
define lv_part1,lv_part2 char(20)
define lv_str char(20)
define fr2 integer
call set_dtparts()
if ((a/16) MOD 16) <= 10  THEN 
  	let pt1=(((a / 16) MOD 16) / 2) 
else 
	let pt1=6;
end if

let lv_part1=dtparts[pt1+1]



if (a MOD 16) <= 10 then
	let pt2= ((a MOD 16) / 2) 
	let lv_part2=dtparts[pt2+1] clipped
else 
	let pt2=6
	let fr2 = (a mod 16) - 10
	let lv_part2=dtparts[pt2+1] clipped,"(", fr2  using "<<<<<",")"
end if

let lv_str= lv_part1 clipped," TO ",lv_part2 
return lv_str
end function









################################################################################
function set_dtparts()
if dtparts[1] is null then
	let dtparts[1]="YEAR"
	let dtparts[2]="MONTH"
	let dtparts[3]="DAY"
	let dtparts[4]="HOUR"
	let dtparts[5]="MINUTE"
	let dtparts[6]="SECOND"
	let dtparts[7]="FRACTION"
end if
end function


function dump(lv_type,lv_t,lv_systables) 
define lv_t char(128) #table name - In IDS 9.x tabname (and most indentifiers) are varchar(128,0)
define lv_type char(1)	#type of statement to dump: (L)OAD or (U)NLOAD
DEFINE lv_systables integer	#true or false, process Informix sys* tables (default=0)
define lv_serial_colname char(128) #name of the colums that is defines as SERIAL type
define lv_tmp_string char(128)
define lv_qry char(256)

	let lv_t=downshift(lv_t)
	
	if lv_t="all" then
		if lv_systables = 1 then
				let lv_qry="select tabname,created,tabid from systables order by created,tabid"
		else
				let lv_qry="select tabname,created,tabid from systables where tabid>99 order by created,tabid"
		end if
		
		prepare p_get_tables2 from lv_qry
			declare c_get_tables2 cursor for p_get_tables2
		foreach c_get_tables2 into lv_t
			call dump(lv_type,lv_t,lv_systables)
		end foreach
		return
	end if

	#Filter-out (skip) table names that begin with user specified prefix
	if get_filter_out_table_prefix() is not null then
		let lv_tmp_string = get_filter_out_table_prefix() clipped, "*"
		if lv_t matches lv_tmp_string then
			#DISPLAY "LOAD/UNLOAD: Filtering out ", lv_t clipped
			return
		end if
	end if
	
	#must make sure we unload/load only tables not views or synonyms
	select tabtype,tabid into lv_st.tabtype, lv_st.tabid
		from systables 
			where tabname = lv_t
	
	if lv_st.tabtype = "" or lv_st.tabtype IS NULL then
		DISPLAY "Error: cannot get tabtype for ",lv_t clipped
		exit program 1
	end if

	select colname into lv_serial_colname
		from syscolumns
			where tabid=lv_st.tabid
				and coltype = 6 #SERIAL
	
	if status = notfound then
		initialize lv_serial_colname to null
	end if 
				
	if lv_st.tabtype = "T" then
		case lv_type
			when "U" call outstr("UNLOAD TO '"||lv_t clipped||".unl' SELECT * FROM "||lv_t clipped||";")
			when "L" call outstr("LOAD FROM '"||lv_t clipped||".unl' INSERT INTO "||lv_t clipped||";")
{				
issue - when loading data using LOAD FROM .... INSERT INTO ...
that contains SERIAL column, data will be loaded, but associated sequence will 
not get updated. So the first INSERT of 0 (zero) to that SERAIL column will fail,
because the sequence does not "know" that there are rows allready in that table.

Sollution: 
identify tables using SERIAL in adbschemma before printing LOAD FROM stmt;
Add this stmt after every LOAD FROM statement:
	SELECT setval('tablename_colname_seq', max(colname)) FROM tablename;
}				
				if lv_serial_colname is not NULL then
					call outstr( "IF dbms_dialect()='POSTGRESQL' THEN")
					call outstr( "	let lv = \"SELECT setval('"|| lv_t clipped||"_"||lv_serial_colname clipped||"_seq', max("||lv_serial_colname clipped||")) FROM "||lv_t clipped||";\"")
					call outstr( "	PREPARE cur1 FROM lv")
					call outstr( "	EXECUTE cur1")
					call outstr( "END IF")
				end if
				
			otherwise
				DISPLAY "Operation >",lv_type, "< on table >", lv_t clipped, 
					"< not implemented yet"
				exit program 1
		end case
	end if
	
end function

#Substiture spaces in string with underline symbol
function subst_spaces(lv_string)
define 
	lv_string char (128),
	lv_length, cnt smallint
	
	let lv_length = length(lv_string)
	
	for cnt = 1 to lv_length
		if lv_string[cnt] = " " then
			let lv_string[cnt] = "_"
		end if
	end for
	
	return lv_string
	
end function



function frag_info(lv_tid) 
define lv_tid integer
define lv_str char(2048)
define lv_rec record
	lv_ftype char(1),
	indexname char(128),
	strat char(1),
	evalpos integer,
	dbspace char(128)
end record
	
whenever error stop
call locate_blob()


DECLARE frags CURSOR FOR 
SELECT exprtext,fragtype,  indexname, strategy, evalpos,  dbspace 
into 
mv_exprtext, lv_rec.lv_ftype , lv_rec.indexname , lv_rec.strat , lv_rec.evalpos ,  lv_rec.dbspace 
FROM sysfragments 
WHERE tabid = lv_tid AND fragtype = 'T' 
ORDER BY evalpos


call locate_blob()
foreach  frags

	if lv_rec.evalpos=0 then
		if lv_rec.strat="R" then
			let lv_str="FRAGMENT BY ROUND ROBIN IN ",lv_rec.dbspace
		end if

		if lv_rec.strat="E" then
                         let lv_str="FRAGMENT BY EXPRESSION ",aclfgl_byte_as_str(mv_exprtext)," IN ",lv_rec.dbspace
		end if
	else
		let lv_str=lv_str clipped,","
		if lv_rec.strat="R" then
			let lv_str=lv_str clipped," ",lv_rec.dbspace
		end if
		if lv_rec.strat="E" then
                         let lv_str=lv_str clipped," ",aclfgl_byte_as_str(mv_exprtext)," IN ",lv_rec.dbspace
		end if
	
	end if
end foreach
#display "lv_str=",lv_str clipped
return lv_str

END FUNCTION



function locate_blob()


if mv_Exprtext is null then
	let mv_located=0
end if
	
if mv_located is null or mv_located=0 then
        locate  mv_exprtext in memory
        let mv_located=1
end if

end function


function is_online()
define a integer

let a=0
select 1 into a from syscolumns
where colname="partnum" and tabid=1
if sqlca.sqlcode=100 then
        return 0
end if

return a

end function



function print_triggers(lv_tabid)
DEFINE lv_tabid INTEGER
DEFINE lv_trigname CHAR(128)
DEFINE lv_t record
   trigid INTEGER,
   trigname CHAR(18),
   owner CHAR(8),
   tabid INTEGER,
   event CHAR(1),
   old CHAR(18),
   new CHAR(18),
   mode CHAR(1)
END RECORD
DEFINE lv_s RECORD
   trigid INTEGER,
   datakey CHAR(1),
   seqno INTEGER,
   data CHAR(256)
END RECORD
DEFINE lv_x CHAR(20000)
DEFINE lv_lastname CHAR(128)
LET lv_lastname="-"
DECLARE trigs CURSOR FOR
	SELECT * from systriggers WHERE tabid=lv_tabid

FOREACH trigs into lv_t.*
	CALL outstr("")
	DECLARE trigdata CURSOR FOR
        	SELECT stb.*
        	FROM  systrigbody stb
        	WHERE lv_t.trigid = stb.trigid
        	AND datakey in ( 'D', 'A' )
        	ORDER BY datakey desc, seqno

	FOREACH trigdata INTO lv_s.*
		if length(lv_s.data)=256 THEN
			CALL outstr_n256(lv_s.data)
		ELSE
			CALL outstr(lv_s.data)
		END IF
	END FOREACH
END FOREACH
END FUNCTION


FUNCTION dump_synonym_fileschema(p_tabname,p_fulldb, p_stname)
define p_tabname, p_fulldb, p_stname char(200)
let mv_real_table=p_tabname
let p_stname=p_fulldb clipped, p_stname clipped
call dump_table(p_stname,0,0,0)
let mv_real_table=""
END FUNCTION


code

#ifndef DTYPE_DECIMAL
#define DTYPE_DECIMAL 5
#endif

#ifndef DTYPE_MONEY
#define DTYPE_MONEY 8
#endif

#ifndef DTYPE_DTIME
#define DTYPE_DTIME 10
#endif

#ifndef DTYPE_INTERVAL
#define DTYPE_INTERVAL 14
#endif

#define TU_END(qual) (qual & 0xf)
#define TU_START(qual) ((qual>>4) & 0xf)
#define TU_LEN(qual) ((qual>>8) & 0xff)


#define TU_YEAR 0
#define TU_MONTH 2
#define TU_DAY 4
#define TU_HOUR 6
#define TU_MINUTE 8
#define TU_SECOND 10
#define TU_FRAC 12
#define TU_F1 11
#define TU_F2 12
#define TU_F3 13
#define TU_F4 14
#define TU_F5 15


static int
Infx_dt_to_A4gl_dt (int n)
{
  switch (n)
    {
    case TU_YEAR:
      return 1;
    case TU_MONTH:
      return 2;
    case TU_DAY:
      return 3;
    case TU_HOUR:
      return 4;
    case TU_MINUTE:
      return 5;
    case TU_SECOND:
      return 6;
    case TU_F1:
      return 7;
    case TU_F2:
      return 8;
    case TU_F3:
      return 9;
    case TU_F4:
      return 10;
    case TU_F5:
      return 11;
    }
  // Shouldn't get to here
  return 3;
}


static long
fixlength (int dtype, int length)
{
  int n1, n2,n3;
  int decPrec=-1;

  if (dtype > 255)
    dtype -= 256;

  A4GL_debug ("Got datatype : %d length %d\n", dtype, length);


  if  (dtype==DTYPE_DECIMAL||dtype==DTYPE_MONEY) {
	if (decPrec==-1) {
		decPrec=atol(acl_getenv("A4GL_DEFDECPREC"));
	}
        int a1,a2;
        a1=length&0xff;
        a2=length>>8;
        if (a1==0xff && decPrec!=255) {
                a1=decPrec; a2+=5;
                if (a2>32) a2=32;
                length=(a2<<8)+a1;
                return length;
        }

  }


  if (dtype == DTYPE_DTIME)
    {
      n1 = Infx_dt_to_A4gl_dt (TU_START (length));
      n2 = Infx_dt_to_A4gl_dt (TU_END (length));
      return (n1 * 16) + n2;
    }

  if (dtype == DTYPE_INTERVAL)
    {
      n1 = Infx_dt_to_A4gl_dt (TU_START (length));
      n2 = Infx_dt_to_A4gl_dt (TU_END (length));
      n3 = length>>8;

      return (n3<<8)+(n1 * 16) + n2;
    }

  return length;
}
endcode

function decode_collength(lv_t, lv_l) 
define lv_t,lv_l integer
code
lv_t=fixlength (lv_t,lv_l);
endcode
return lv_t
end function

