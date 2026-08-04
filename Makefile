# Convenience wrappers for the full stack.
.PHONY: up down logs build ps e2e backend-test frontend-test verify

up:            ## Build + start the whole stack (http://localhost:8080)
	docker compose up --build -d
down:          ## Stop and remove containers
	docker compose down
logs:          ## Tail logs
	docker compose logs -f
build:         ## Build images only
	docker compose build
ps:            ## Show container status
	docker compose ps
e2e:           ## Run the end-to-end smoke test against the running stack
	node scripts/e2e-smoke.mjs
backend-test:  ## Backend unit/integration suite
	cd backend && npm test
frontend-test: ## Frontend unit/component suite
	cd frontend && npm test
verify: backend-test frontend-test  ## Run both test suites
