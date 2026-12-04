.PHONY: help init dev dev-fe dev-be stop destroy test test-docker

# ── Local Kind config ─────────────────────────────────────────────────────────
CLUSTER_NAME   = journalist
BACKEND_PORT   = 8001
FRONTEND_PORT  = 3001

# Read Clerk publishable key from frontend/.env.local for Docker builds
CLERK_PK       = $(shell grep NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY frontend/.env.local 2>/dev/null | cut -d= -f2)

#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# COMMANDS
#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## help: Show available commands
help:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "Journalist - Development Commands"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo ""
	@echo "  Local (Kind)"
	@echo "   make init         → First time local setup"
	@echo "   make dev          → Rebuild both services + deploy locally"
	@echo "   make dev-fe       → Rebuild frontend only (faster)"
	@echo "   make dev-be       → Rebuild backend only (faster)"
	@echo "   make stop         → Stop port forwarding"
	@echo "   make destroy      → Delete local Kind cluster"
	@echo ""
	@echo "  Testing"
	@echo "   make test         → Run backend tests locally (fast)"
	@echo "   make test-docker  → Run tests in Docker (mirrors CI)"
	@echo ""

#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# LOCAL (Kind)
#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## init: First-time local setup (run once)
init:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "🎬 First Time Setup"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@$(MAKE) --no-print-directory _create-cluster
	@$(MAKE) --no-print-directory _build-local-images
	@$(MAKE) --no-print-directory _load-images
	@$(MAKE) --no-print-directory _helm-deploy-local
	-@$(MAKE) --no-print-directory _port-forward
	@echo ""
	@echo "✅ Ready!"
	@echo "   Frontend: http://localhost:$(FRONTEND_PORT)"
	@echo "   Backend:  http://localhost:$(BACKEND_PORT)"
	@echo "   API docs: http://localhost:$(BACKEND_PORT)/docs"
	@echo ""

## dev: Rebuild both services and deploy locally
dev:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "🚀 Starting Dev Environment"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@$(MAKE) --no-print-directory _check-cluster
	@$(MAKE) --no-print-directory _build-local-images
	@$(MAKE) --no-print-directory _load-images
	@$(MAKE) --no-print-directory _helm-deploy-local
	@$(MAKE) --no-print-directory _restart-pods
	-@$(MAKE) --no-print-directory _port-forward
	@echo ""
	@echo "✅ Frontend: http://localhost:$(FRONTEND_PORT)"
	@echo "✅ Backend:  http://localhost:$(BACKEND_PORT)"
	@echo "✅ API docs: http://localhost:$(BACKEND_PORT)/docs"
	@echo ""

## dev-fe: Rebuild frontend only
dev-fe:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "🎨 Rebuilding Frontend"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@$(MAKE) --no-print-directory _check-cluster
	@echo "🔨 Building frontend image..."
	@docker build --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$(CLERK_PK) -t journalist-frontend:latest ./frontend
	@echo "✓ Image built"
	@echo "📤 Loading image into cluster..."
	@kind load docker-image journalist-frontend:latest --name $(CLUSTER_NAME)
	@echo "✓ Image loaded"
	@echo "🔄 Restarting frontend pod..."
	@kubectl rollout restart deployment/frontend
	@kubectl rollout status deployment/frontend --timeout=60s
	-@$(MAKE) --no-print-directory _port-forward
	@echo ""
	@echo "✅ Frontend: http://localhost:$(FRONTEND_PORT)"
	@echo ""

## dev-be: Rebuild backend only
dev-be:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "⚙️  Rebuilding Backend"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@$(MAKE) --no-print-directory _check-cluster
	@echo "🔨 Building backend image..."
	@docker build -t journalist-backend:latest ./backend
	@echo "✓ Image built"
	@echo "📤 Loading image into cluster..."
	@kind load docker-image journalist-backend:latest --name $(CLUSTER_NAME)
	@echo "✓ Image loaded"
	@echo "🔄 Restarting backend pod..."
	@kubectl rollout restart deployment/backend
	@kubectl rollout status deployment/backend --timeout=60s
	-@$(MAKE) --no-print-directory _port-forward
	@echo ""
	@echo "✅ Backend:  http://localhost:$(BACKEND_PORT)"
	@echo "✅ API docs: http://localhost:$(BACKEND_PORT)/docs"
	@echo ""

## stop: Stop port forwarding
stop:
	@echo "🛑 Stopping..."
	@pkill -f "kubectl port-forward service/backend" 2>/dev/null || true
	@pkill -f "kubectl port-forward service/frontend" 2>/dev/null || true
	@echo "✅ Stopped (cluster and data preserved)"

## destroy: Delete local Kind cluster (⚠️  deletes all data)
destroy:
	@echo "⚠️  This will delete the local Kind cluster and all data"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		kind delete cluster --name $(CLUSTER_NAME); \
		echo "✅ Cluster destroyed"; \
	else \
		echo "❌ Cancelled"; \
	fi

#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# TESTING
#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## test: Run backend tests locally (fast, for TDD)
test:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "🧪 Running Backend Tests"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@cd backend && pytest
	@echo ""

## test-docker: Run tests in Docker (mirrors CI)
test-docker:
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "🐳 Running Backend Tests in Docker"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@docker build --target test --tag journalist-backend-test ./backend
	@echo ""
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo "🏭 Verifying Production Build"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@docker build --target production --tag journalist-backend:latest ./backend
	@echo "✅ Production image built successfully"
	@echo ""

#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# INTERNAL HELPERS
#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

_check-cluster:
	@if ! kind get clusters 2>/dev/null | grep -q "^$(CLUSTER_NAME)$$"; then \
		echo "❌ Local cluster not found — run 'make init' first"; \
		exit 1; \
	fi
	@if [ "$$(kubectl config current-context)" != "kind-$(CLUSTER_NAME)" ]; then \
		echo "🔀 Switching kubectl context to kind-$(CLUSTER_NAME)..."; \
		kubectl config use-context kind-$(CLUSTER_NAME); \
	fi

_create-cluster:
	@if kind get clusters 2>/dev/null | grep -q "^$(CLUSTER_NAME)$$"; then \
		echo "✓ Cluster already exists"; \
	else \
		echo "📦 Creating cluster..."; \
		kind create cluster --name $(CLUSTER_NAME); \
		echo "✓ Cluster created"; \
	fi
	@if [ "$$(kubectl config current-context)" != "kind-$(CLUSTER_NAME)" ]; then \
		echo "🔀 Switching kubectl context to kind-$(CLUSTER_NAME)..."; \
		kubectl config use-context kind-$(CLUSTER_NAME); \
	fi

_build-local-images:
	@echo "🔨 Building images..."
	@docker build -t journalist-backend:latest ./backend
	@docker build --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$(CLERK_PK) -t journalist-frontend:latest ./frontend
	@echo "✓ Images built"

_load-images:
	@echo "📤 Loading images into cluster..."
	@kind load docker-image journalist-backend:latest --name $(CLUSTER_NAME)
	@kind load docker-image journalist-frontend:latest --name $(CLUSTER_NAME)
	@echo "✓ Images loaded"

_helm-deploy-local:
	@echo "⚙️  Deploying..."
	@helm upgrade --install journalist ./journalist \
		--values ./journalist/values.secret.yaml \
		--set backend.image=journalist-backend \
		--set backend.tag=latest \
		--set backend.imagePullPolicy=IfNotPresent \
		--set frontend.image=journalist-frontend \
		--set frontend.tag=latest \
		--set frontend.imagePullPolicy=IfNotPresent
	@echo "✓ Deployed"

_restart-pods:
	@echo "🔄 Restarting pods to pick up new images..."
	@kubectl rollout restart deployment/backend deployment/frontend
	@kubectl rollout status deployment/backend --timeout=180s
	@kubectl rollout status deployment/frontend --timeout=180s
	@echo "✓ Pods updated"

_port-forward:
	@echo "🔌 Starting port forwarding..."
	@chmod +x scripts/port-forward.sh
	@BACKEND_PORT=$(BACKEND_PORT) FRONTEND_PORT=$(FRONTEND_PORT) ./scripts/port-forward.sh
	@sleep 2 || true
	@if pgrep -f "kubectl port-forward" >/dev/null 2>&1; then \
		echo "✓ Port forwarding active"; \
	else \
		echo "⚠️  Port forwarding check: run 'make status' to verify"; \
	fi