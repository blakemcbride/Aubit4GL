CREATE TABLE "informix".customer (
   customer_num SERIAL  NOT NULL,
   fname CHAR(15),
   lname CHAR(15),
   company CHAR(20),
   address1 CHAR(20),
   address2 CHAR(20),
   city CHAR(15),
   state CHAR(2),
   zipcode CHAR(5),
   phone CHAR(18)
);


CREATE UNIQUE INDEX "informix". 100_1 ON "informix".customer (
   customer_num
);

CREATE INDEX "informix".zip_ix ON "informix".customer (
   zipcode
);

CREATE TABLE "informix".orders (
   order_num SERIAL  NOT NULL,
   order_date DATE,
   customer_num INTEGER  NOT NULL,
   ship_instruct CHAR(40),
   backlog CHAR(1),
   po_num CHAR(10),
   ship_date DATE,
   ship_weight DECIMAL(8,2),
   ship_charge MONEY(6,2),
   paid_date DATE
);


CREATE UNIQUE INDEX "informix". 102_3 ON "informix".orders (
   order_num
);

CREATE INDEX "informix". 102_4 ON "informix".orders (
   customer_num
);
CREATE TABLE "informix".manufact (
   manu_code CHAR(3)  NOT NULL,
   manu_name CHAR(15),
   lead_time INTERVAL DAY(3) TO DAY
);


CREATE UNIQUE INDEX "informix". 103_7 ON "informix".manufact (
   manu_code
);
CREATE TABLE "informix".stock (
   stock_num SMALLINT  NOT NULL,
   manu_code CHAR(3)  NOT NULL,
   description CHAR(15),
   unit_price MONEY(6,2),
   unit CHAR(4),
   unit_descr CHAR(15)
);


CREATE UNIQUE INDEX "informix". 104_8 ON "informix".stock (
   stock_num,
   manu_code
);

CREATE INDEX "informix". 104_9 ON "informix".stock (
   manu_code
);
CREATE TABLE "informix".items (
   item_num SMALLINT  NOT NULL,
   order_num INTEGER  NOT NULL,
   stock_num SMALLINT  NOT NULL,
   manu_code CHAR(3)  NOT NULL,
   quantity SMALLINT,
   total_price MONEY(8,2)
);


CREATE UNIQUE INDEX "informix". 105_10 ON "informix".items (
   item_num,
   order_num
);

CREATE INDEX "informix". 105_11 ON "informix".items (
   order_num
);

CREATE INDEX "informix". 105_12 ON "informix".items (
   stock_num,
   manu_code
);
CREATE TABLE "informix".state (
   code CHAR(2)  NOT NULL,
   sname CHAR(15)
);


CREATE UNIQUE INDEX "informix". 106_16 ON "informix".state (
   code
);
CREATE TABLE "informix".call_type (
   call_code CHAR(1)  NOT NULL,
   code_descr CHAR(30)
);


CREATE UNIQUE INDEX "informix". 107_17 ON "informix".call_type (
   call_code
);
CREATE TABLE "informix".cust_calls (
   customer_num INTEGER  NOT NULL,
   call_dtime DATETIME YEAR TO MINUTE        NOT NULL,
   user_id CHAR(32),
   call_code CHAR(1),
   call_descr CHAR(240),
   res_dtime DATETIME YEAR TO MINUTE,
   res_descr CHAR(240)
);


CREATE UNIQUE INDEX "informix". 108_18 ON "informix".cust_calls (
   customer_num,
   call_dtime
);

CREATE INDEX "informix". 108_19 ON "informix".cust_calls (
   customer_num
);

CREATE INDEX "informix". 108_20 ON "informix".cust_calls (
   call_code
);
CREATE TABLE "informix".catalog (
   catalog_num SERIAL  NOT NULL,
   stock_num SMALLINT  NOT NULL,
   manu_code CHAR(3)  NOT NULL,
   cat_descr TEXT,
   cat_picture BYTE,
   cat_advert VARCHAR(255,65)
);


CREATE UNIQUE INDEX "informix". 109_21 ON "informix".catalog (
   catalog_num
);

CREATE INDEX "informix". 109_22 ON "informix".catalog (
   stock_num,
   manu_code
);
CREATE TABLE "informix".sysblderrorlog (
   order SERIAL8  NOT NULL,
   bld_id CHAR(64),
   err_operation CHAR(32),
   err_expected CHAR(32),
   err_sql_stmt lvarchar,
   err_sql_state lvarchar
);

CREATE TABLE "informix".sysbldobjects (
   create_order SERIAL8  NOT NULL,
   bld_id CHAR(64)  NOT NULL,
   obj_kind INTEGER,
   obj_signature lvarchar,
   obj_owner CHAR(64),
   sequence INTEGER,
   create_sql sysbldsqltext,
   create_can_fail boolean,
   drop_sql lvarchar,
   drop_can_fail boolean,
   alter_sql lvarchar,
   alter_can_fail boolean,
   state CHAR(1),
   temp_state CHAR(1),
   final_state CHAR(1),
   metadata lvarchar,
   reserved1 VARCHAR(255),
   reserved2 INTEGER,
   reserved3 INTEGER
);


CREATE INDEX "informix".sysbldobjindex ON "informix".sysbldobjects (
   create_order
);
CREATE TABLE "informix".sysbldobjdepends (
   bld_id CHAR(64)  NOT NULL,
   obj_kind INTEGER,
   obj_signature lvarchar,
   obj_owner CHAR(64),
   need_obj_kind INTEGER,
   need_obj_signature lvarchar,
   need_obj_owner CHAR(64),
   state CHAR(1),
   temp_state CHAR(1),
   final_state CHAR(1),
   reserved1 VARCHAR(255),
   reserved2 INTEGER,
   reserved3 INTEGER
);

CREATE TABLE "informix".sysbldobjkinds (
   obj_kind INTEGER  NOT NULL,
   description VARCHAR(32),
   format VARCHAR(64)
);


CREATE UNIQUE INDEX "informix". 113_79 ON "informix".sysbldobjkinds (
   obj_kind
);
CREATE TABLE "informix".sysbldregistered (
   bld_id CHAR(64)  NOT NULL
);


CREATE UNIQUE INDEX "informix". 114_81 ON "informix".sysbldregistered (
   bld_id
);
CREATE TABLE "informix".sysbldiprovided (
   bldi_id CHAR(64)  NOT NULL,
   bld_id CHAR(64)  NOT NULL
);


CREATE UNIQUE INDEX "informix". 116_86 ON "informix".sysbldiprovided (
   bldi_id
);
create view "informix".bld_registered (bld_id) as select x0.bld_id from "informix".sysbldregistered x0 ;
create view "informix".bldi_provided (bldi_id,bld_id) as select x0.bldi_id ,x0.bld_id from "informix".sysbldiprovided x0 ;
CREATE TABLE "informix".calendarpatterns (
   cp_name VARCHAR(255)  NOT NULL,
   cp_pattern calendarpattern
);


CREATE UNIQUE INDEX "informix".calendarpatterns_name ON "informix".calendarpatterns (
   cp_name
);

create trigger "informix".calpattins insert on "informix".calendarpatterns referencing new as pattern
    for each row
        (
        execute procedure "informix".calnamecheck(pattern.cp_name ));

create trigger "informix".calpattnameupd update of cp_name on "informix".calendarpatterns referencing new as new_pattern
    for each row
        (
        execute procedure "informix".calnamecheck(new_pattern.cp_name ));
CREATE TABLE "informix".calendartable (
   c_id SERIAL  NOT NULL,
   c_version INTEGER  NOT NULL,
   c_refcount INTEGER  NOT NULL,
   c_name VARCHAR(255)  NOT NULL,
   c_calendar calendar
);


CREATE UNIQUE INDEX "informix".calendartable_id ON "informix".calendartable (
   c_id
);

CREATE UNIQUE INDEX "informix".calendartable_name ON "informix".calendartable (
   c_name
);

CREATE UNIQUE INDEX "informix". 126_144 ON "informix".calendartable (
   c_name,
   c_version
);

create trigger "informix".calendarins insert on "informix".calendartable referencing new as calendar
    for each row
        (
        execute procedure "informix".calnamecheck(calendar.c_name ));

create trigger "informix".calendardelete delete on "informix".calendartable referencing old as calendar
    for each row
        when (((calendar.c_refcount > 0 ) OR EXISTS (select x0.id from "informix".tsinstancetable x0 where (x0.cal_id = calendar.c_id ) ) ) )
            (
            execute procedure "informix".calendarerror('UTSA6' ,calendar.c_name ))
    after
        (
        execute procedure "informix".calendarcachedel());

create trigger "informix".calendarnameupd update of c_name,c_calendar on "informix".calendartable referencing old as old_calendar new as new_calendar
    for each row
        when (((old_calendar.c_refcount > 0 ) OR EXISTS (select x0.id from "informix".tsinstancetable x0 where (x0.cal_id = old_calendar.c_id ) ) ) )
            (
            execute procedure "informix".calendarerror('UTSA7' ,old_calendar.c_name )),
        (
        execute procedure "informix".calnamecheck(new_calendar.c_name ))
    after
        (
        execute procedure "informix".calendarcachedel());

create trigger "informix".calendarrefupd update of c_refcount on "informix".calendartable referencing old as origcalendar new as newcalendar
    for each row
        when ((((origcalendar.c_refcount > 0 ) AND (origcalendar.c_refcount != (newcalendar.c_refcount + 1 ) ) ) AND (origcalendar.c_refcount != (newcalendar.c_refcount - 1 ) ) ) )
            (
            execute procedure "informix".calendarerror('UTSA7' ,origcalendar.c_name ));
CREATE TABLE "informix".tsinstancetable (
   id BIGSERIAL  NOT NULL,
   cal_id INTEGER,
   flags SMALLINT,
   vers SMALLINT,
   container_name VARCHAR(128,1),
   ref_count INTEGER
);


CREATE UNIQUE INDEX "informix".tsinstancetable_id ON "informix".tsinstancetable (
   id
);

create trigger "informix".tsinstancedelete delete on "informix".tsinstancetable referencing old as instance
    for each row
        when ((instance.ref_count > 0 ) )
            (
            execute procedure "informix".calendarerror('UTSDA' ,instance.container_name ));

create trigger "informix".tsinstancenameupd update of container_name on "informix".tsinstancetable referencing old as instance
    for each row
        (
        execute procedure "informix".calendarerror('UTSDB' ,instance.container_name ));

create trigger "informix".tsinstancerefupd update of ref_count on "informix".tsinstancetable referencing old as originstance new as newinstance
    for each row
        when ((((originstance.ref_count > 0 ) AND (originstance.ref_count != (newinstance.ref_count + 1 ) ) ) AND (originstance.ref_count != (newinstance.ref_count - 1 ) ) ) )
            (
            execute procedure "informix".calendarerror('UTSDC' ,originstance.container_name ));
CREATE TABLE "informix".tscontainertable (
   name VARCHAR(128,1)  NOT NULL,
   subtype VARCHAR(128,1)  NOT NULL,
   partitiondesc UNKNOWN_TYPE_10536,
   flags INTEGER  NOT NULL,
   pool VARCHAR(128,1)
);


CREATE UNIQUE INDEX "informix".tscontainertable_pk ON "informix".tscontainertable (
   name
);

create trigger "informix".tscontainerupd update of name,subtype on "informix".tscontainertable referencing old as container
    for each row
        (
        execute procedure "informix".calendarerror('UTSD0' ,container.name ::lvarchar(2048) ));

create trigger "informix".tscontainerdel delete on "informix".tscontainertable referencing old as container
    for each row
        when (EXISTS (select x0.id from "informix".tsinstancetable x0 where (x0.container_name = container.name ) ) )
            (
            execute procedure "informix".calendarerror('UTSDA' ,container.name ::lvarchar(2048) ));

create trigger "informix".tscontainerins insert on "informix".tscontainertable referencing new as new
    for each row
        (
        execute procedure "informix".tsl_inscontainercache(new.subtype ,new.name ,new.flags ,"informix".getpartitiondesc(new.partitiondesc )));

create trigger "informix".tscontainerupdpf update of partitiondesc,flags on "informix".tscontainertable referencing new as new
    for each row
        (
        execute procedure "informix".tsl_inscontainercache(new.subtype ,new.name ,new.flags ,"informix".getpartitiondesc(new.partitiondesc )));
CREATE TABLE "informix".tscontainerusageactivewindowvti (
   name VARCHAR(128,1)  NOT NULL,
   windowinterval VARCHAR(8),
   activewindowsize INTEGER,
   dormantwindowsize INTEGER,
   windowspaces lvarchar,
   tstamp DATETIME YEAR TO FRACTION(5),
   partition tspartitiondesc_t,
   container_size INTEGER,
   container_grow INTEGER,
   windowcontrol INTEGER
);

CREATE TABLE "informix".tscontainerusagedormantwindowvti (
   name VARCHAR(128,1)  NOT NULL,
   windowinterval VARCHAR(8),
   activewindowsize INTEGER,
   dormantwindowsize INTEGER,
   windowspaces lvarchar,
   tstamp DATETIME YEAR TO FRACTION(5),
   partition tspartitiondesc_t,
   container_size INTEGER,
   container_grow INTEGER,
   windowcontrol INTEGER
);

CREATE TABLE "informix".tscontainerwindowtable (
   name VARCHAR(128,1)  NOT NULL,
   windowinterval VARCHAR(8),
   activewindowsize INTEGER,
   dormantwindowsize INTEGER,
   windowspaces lvarchar,
   activewindow UNKNOWN_TYPE_4136,
   dormantwindow UNKNOWN_TYPE_4136,
   container_size INTEGER,
   container_grow INTEGER,
   windowcontrol INTEGER,
   windowdordestroycount INTEGER
);


CREATE UNIQUE INDEX "informix".tscontainerwindowtable_pk ON "informix".tscontainerwindowtable (
   name
);
CREATE TABLE "informix".ts_data (
   loc_esi_id CHAR(20)  NOT NULL,
   measure_unit VARCHAR(10)  NOT NULL,
   direction CHAR(1)  NOT NULL,
   multiplier UNKNOWN_TYPE_4136,
   raw_reads UNKNOWN_TYPE_4136
);


CREATE UNIQUE INDEX "informix". 136_178 ON "informix".ts_data (
   loc_esi_id,
   measure_unit,
   direction
);
CREATE TABLE "informix".customer_ts_data (
   loc_esi_id CHAR(20)  NOT NULL,
   measure_unit VARCHAR(10)  NOT NULL,
   direction CHAR(1)  NOT NULL,
   customer_num INTEGER  NOT NULL,
   meter_type CHAR(1)  NOT NULL
);


CREATE INDEX "informix". 137_182 ON "informix".customer_ts_data (
   customer_num
);

CREATE INDEX "informix". 137_183 ON "informix".customer_ts_data (
   loc_esi_id,
   measure_unit,
   direction
);
CREATE TABLE "informix".ts_data_v (
   loc_esi_id CHAR(20)  NOT NULL,
   measure_unit VARCHAR(10)  NOT NULL,
   direction CHAR(1)  NOT NULL,
   tstamp DATETIME YEAR TO FRACTION(5),
   value DECIMAL(14,3)
);

CREATE TABLE "informix".ts_data_multiplier_v (
   loc_esi_id CHAR(20)  NOT NULL,
   measure_unit VARCHAR(10)  NOT NULL,
   direction CHAR(1)  NOT NULL,
   tstamp DATETIME YEAR TO FRACTION(5),
   value DECIMAL(14,3)
);

CREATE TABLE "sde".spatial_references (
   srid INTEGER  NOT NULL,
   description VARCHAR(64),
   auth_name VARCHAR(255),
   auth_srid INTEGER,
   falsex FLOAT  NOT NULL,
   falsey FLOAT  NOT NULL,
   xyunits FLOAT  NOT NULL,
   falsez FLOAT  NOT NULL,
   zunits FLOAT  NOT NULL,
   falsem FLOAT  NOT NULL,
   munits FLOAT  NOT NULL,
   srtext CHAR(2048)  NOT NULL
);


CREATE UNIQUE INDEX "sde". 143_283 ON "sde".spatial_references (
   srid
);

create trigger "informix".se_sprefinstrig insert on "sde".spatial_references referencing new as spref
    for each row
        (
        execute procedure "informix".se_sprefinstrigger(spref.srid ,spref.description ,spref.auth_name ,spref.auth_srid ,spref.falsex ,spref.falsey ,spref.xyunits ,spref.falsez ,spref.zunits ,spref.falsem ,spref.munits ,spref.srtext ));

create trigger "informix".se_sprefupdtrig update on "sde".spatial_references referencing old as old_spref new as new_spref
    for each row
        (
        execute procedure "informix".se_sprefupdtrigger(old_spref.srid ,new_spref.srid ,new_spref.description ,new_spref.auth_name ,new_spref.auth_srid ,new_spref.falsex ,new_spref.falsey ,new_spref.xyunits ,new_spref.falsez ,new_spref.zunits ,new_spref.falsem ,new_spref.munits ,new_spref.srtext ));

create trigger "informix".se_sprefdeltrig delete on "sde".spatial_references referencing old as spref
    for each row
        (
        execute procedure "informix".se_sprefdeltrigger(spref.srid ));
CREATE TABLE "sde".geometry_columns (
   f_table_catalog VARCHAR(32)  NOT NULL,
   f_table_schema VARCHAR(32)  NOT NULL,
   f_table_name VARCHAR(128)  NOT NULL,
   f_geometry_column VARCHAR(128)  NOT NULL,
   storage_type INTEGER,
   geometry_type INTEGER  NOT NULL,
   coord_dimension INTEGER,
   srid INTEGER  NOT NULL
);


CREATE UNIQUE INDEX "sde". 144_293 ON "sde".geometry_columns (
   f_table_catalog,
   f_table_schema,
   f_table_name,
   f_geometry_column
);

CREATE INDEX "sde". 144_294 ON "sde".geometry_columns (
   srid
);
create view "sde".spatial_ref_sys (srid,auth_name,auth_srid,srtext) as select x0.srid ,x0.auth_name ,x0.auth_srid ,x0.srtext from "sde".spatial_references x0 ;
CREATE TABLE "sde".st_units_of_measure (
   unit_name VARCHAR(128)  NOT NULL,
   unit_type VARCHAR(16)  NOT NULL,
   conversion_factor FLOAT  NOT NULL,
   description VARCHAR(255)
);


CREATE UNIQUE INDEX "informix". 147_301 ON "sde".st_units_of_measure (
   unit_name
);

create trigger "informix".se_uominstrig insert on "sde".st_units_of_measure referencing new as uom
    for each row
        (
        execute procedure "informix".se_uominstrigger(uom.unit_name ,uom.unit_type ,uom.conversion_factor ,uom.description ));

create trigger "informix".se_uomupdtrig update on "sde".st_units_of_measure referencing old as old_uom new as new_uom
    for each row
        (
        execute procedure "informix".se_uomupdtrigger(old_uom.unit_name ,new_uom.unit_name ,new_uom.unit_type ,new_uom.conversion_factor ,new_uom.description ));

create trigger "informix".se_uomdeltrig delete on "sde".st_units_of_measure referencing old as uom
    for each row
        (
        execute procedure "informix".se_uomdeltrigger(uom.unit_name ));
CREATE TABLE "informix".se_metadatatable (
   smd se_metadata
);

CREATE TABLE "informix".se_views (
   view_name VARCHAR(128)  NOT NULL,
   view_col VARCHAR(128)  NOT NULL,
   real_tabname VARCHAR(128)  NOT NULL,
   real_colname VARCHAR(128)  NOT NULL
);

create view "sde".spatial_references_expand (srid,description,auth_name,auth_srid,falsex,falsey,xyunits,falsez,zunits,falsem,munits,srtext) as select x0.srid ,x0.description ,x0.auth_name ,x0.auth_srid ,x0.falsex ,x0.falsey ,x0.xyunits ,x0.falsez ,x0.zunits ,x0.falsem ,x0.munits ,CASE WHEN (x0.srtext IN ('PROJCS' ,'GEOGCS' ))  THEN se_createsrtext(x0.srid ,x0.srtext )::char(2048)  ELSE x0.srtext  END from "sde".spatial_references x0 ;
CREATE TABLE "informix".ts_data_location (
   loc_esi_id CHAR(20)  NOT NULL,
   longlat st_point
);


CREATE UNIQUE INDEX "informix". 151_309 ON "informix".ts_data_location (
   loc_esi_id
);

CREATE INDEX "informix".ts_data_location_spix ON "informix".ts_data_location (
Err:Program adbschema stopped at 'table.4gl', line number 671.
Error status number -1213.
A character to numeric conversion process failed.

4gl function call stack :
    table.4gl (Line 624) calls  generatecomplexindex(p_tabid=151,p_idxname=ts_data_location_spix)
    table.4gl (Line 130) calls  dump_table(lv_t=ts_data_location,lv_systables=0,lv_prefix_idx=0,lv_no_owner=0)
    adbschema.4gl (Line 189) calls  dump_table(lv_t=all,lv_systables=0,lv_prefix_idx=0,lv_no_owner=0)
    MAIN
