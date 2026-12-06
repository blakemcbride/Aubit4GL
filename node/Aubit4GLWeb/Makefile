all:
	sencha app build testing
	sencha app build production
	sencha app build development
	cp -r build/testing/Aubit4GLWeb/* ../html
	(cd ..; tar cvzf  Aubit4GLWeb.tgz  Aubit4GLWeb)
