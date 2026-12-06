setuid_runner: setuid_runner.c
	gcc -o setuid_runner setuid_runner.c
	sudo chown root setuid_runner
	sudo chmod u+s setuid_runner

copy:
	tar cvzf Aubit4GLWeb.tgz Aubit4GLWeb
	scp Aubit4GLWeb.tgz pgmr@199.188.209.100:/tmp
	scp server.js pgmr@199.188.209.100:/tmp

# Angular service targets
build-angular:
	@echo "Building Angular application..."
	cd Aubit4GLWebAngular && npm run build

start-angular:
	@echo "Starting Angular service on port 8080 (PRODUCTION)..."
	NODE_ENV=production node server-angular.js 8080 &

start-angular-dev:
	@echo "Starting Angular service on port 8080 (DEVELOPMENT - with source maps)..."
	NODE_ENV=development node server-angular.js 8080 &

stop-angular:
	@echo "Stopping Angular service..."
	@# [.] in the pattern stops pkill -f matching this recipe's own shell
	@pkill -f "node server-angular[.]js" || true
	@sleep 1
	@# A half-started instance can hold the TCP callback port (1234) without
	@# holding 8080, so check both and escalate to -9 for any stragglers.
	@if ss -tlnp 2>/dev/null | grep -qE ':8080|:1234'; then \
		echo "Ports still bound - force killing stragglers..."; \
		pkill -9 -f "node server-angular[.]js" || true; \
		sleep 1; \
	fi
	@if ss -tlnp 2>/dev/null | grep -E ':8080|:1234'; then \
		echo "ERROR: ports 8080/1234 still in use by another process:"; \
		ss -tlnp 2>/dev/null | grep -E ':8080|:1234'; \
		exit 1; \
	else \
		echo "Stopped - ports 8080 and 1234 are free."; \
	fi

restart-angular: stop-angular
	@sleep 1
	$(MAKE) start-angular

restart-angular-dev: stop-angular
	@sleep 1
	$(MAKE) start-angular-dev

.PHONY: setuid_runner copy build-angular start-angular start-angular-dev stop-angular restart-angular restart-angular-dev

