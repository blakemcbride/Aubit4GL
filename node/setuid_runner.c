#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/types.h>
#include <pwd.h>
#include <string.h>

int main(int argc, char *argv[]) {

FILE *log = fopen("/tmp/setuid_runner.log", "a");
fprintf(log, "Running as uid %d, euid %d, user %s, program %s\n", getuid(), geteuid(), argv[1], argv[2]);
fclose(log);

    if (argc < 2) {
        fprintf(stderr, "Usage: %s <username> <program>\n", argv[0]);
        return 1;
    }
    uid_t uid = getpwnam(argv[1])->pw_uid;
    if (setuid(uid) != 0) {
        perror("setuid failed");
        return 1;
    }

   char *exec_args[] = {
        "runProgram.sh",  // argv[0]: program name
        argv[2],          // argv[1]: program to run (e.g., testportal)
        NULL              // NULL terminator
    };
    execv("baseProgs/runProgram.sh", exec_args);
    perror("execv failed");
    return 1;
}
