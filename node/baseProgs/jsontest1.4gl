{ Minimal DB-free INPUT test for the JSON UI pipeline (JSON_PIPELINE_PLAN.md) }
main
define fname char(20)
define lname char(20)

open window w1 at 2,2 with form "jsontest1" attribute (border)
input by name fname, lname
display "got:", fname clipped, "/", lname clipped
end main
