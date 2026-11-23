IMAGE := qreader-backend
TEST_ENV := .env.test
APP_ENV := .env

.PHONY: build test check start

# Build the Docker image
build:
	docker build -t $(IMAGE) .

# Run all backend tests
test:
	docker run --rm \
		--env-file $(TEST_ENV) \
		$(IMAGE) \
		python -m pytest -c pytest.ini tests/ -v

# Build first, then run tests
check:
	$(MAKE) build
	$(MAKE) test

# Start FastAPI only if tests pass
start:
	$(MAKE) check
	docker run --rm \
		--name qreader-backend \
		-p 8000:8000 \
		--env-file $(APP_ENV) \
		$(IMAGE)
