# Find all .4gl files in the current directory
4GL_FILES := $(wildcard *.4gl)
PER_FILES := $(wildcard *.per)
# Generate corresponding .4ae file names
4AE_FILES := $(4GL_FILES:.4gl=.4ae)
AFR_FILES := $(PER_FILES:.per=.afr.dat)

# Default target: compile all .4gl files into .4ae files
all: $(4AE_FILES) ${AFR_FILES} applications.json


applications.json: $(4AE_FILES)
	sh makeApplicationsJson.sh

# Pattern rule to compile a .4gl file into a .4ae file
%.4ae: %.4gl
	4glpc $< -o $@

%.afr.dat: %.per
	fcompile $< -o $@

# Clean target to remove generated .4ae files
clean:
	rm -f $(4AE_FILES)

# Phony targets (not associated with files)
.PHONY: all clean
