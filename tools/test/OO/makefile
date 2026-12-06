all: test_oo test_inherit

test_oo:  fglobject.4gl obj2.4gl test_obj.4gl
	4glpc -Wall -g fglobject.4gl obj2.4gl test_obj.4gl -o test_oo

test_inherit: shape.4gl rect.4gl square.4gl test_inherit.4gl
	4glpc -Wall -g shape.4gl rect.4gl square.4gl test_inherit.4gl -o test_inherit

clean:
	rm fglobject.ao fglobject.c obj2.ao obj2.c test_obj.ao test_obj.c test_oo *.err || true
	rm shape.ao shape.c rect.ao rect.c square.ao square.c test_inherit.ao test_inherit.c test_inherit || true
