.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara724 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara724 demo

grafico:
	./bin/ara724 grafico > assets/grafico.svg

serve:
	./bin/ara724 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara724 grafico > /tmp/ara724-grafico-check.svg
	diff assets/grafico.svg /tmp/ara724-grafico-check.svg
	./bin/ara724 demo > /dev/null

clean:
	rm -rf node_modules dist
