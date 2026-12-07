# ARTIFICIAL RELEVANCE

Art is subjective. The art world isn't.

An independent contemporary art studio for research, concept development and physical production. The studio includes an Art Radar demonstration, a six-block artistic laboratory and a dossier with local worksheets and an optional private Workers AI proposal workflow.

## Run / Запуск

Open `index.html` directly for an offline session. Serve the repository over HTTP for reliable preference persistence and browser testing.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open `http://127.0.0.1:3000/index.html`. Run the command from the repository root.

Для офлайн-роботи відкрийте `index.html` у браузері. Для перевірки збереження налаштувань запустіть команду з кореня репозиторію й відкрийте `http://127.0.0.1:3000/index.html`.

English and Ukrainian are fully available. Interface language, research region and brief language are independent. The project saves choices, locks and brief settings in local browser storage. Export the current brief as UTF-8 text or use **Print / PDF** and the browser’s PDF destination.

The Art Radar directory is demonstration content. Research dimensions and five future modules describe planned capabilities. The membership comparison displays proposed plans. The worksheet runs entirely in the browser. AI proposals require a configured Worker and a studio access key. The homepage illustration is a generated installation study.

## Tests

Run the browser suite with Python Playwright and Chromium. The suite creates a temporary loopback HTTP server. It uses the system `chromium` when available. Set `CHROMIUM_PATH` for another compatible executable. If managed browser policy blocks `file://`, the direct-file check is skipped and the HTTP tests continue.

```sh
python3 -m unittest discover -s tests -v
node --test tests/artwork-worker.test.mjs
```

For a machine without Playwright or Chromium, install the test-only tools in a virtual environment.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
python -m unittest discover -s tests -v
```

## Workers AI and static hosting

To enable generation on an existing Cloudflare Worker, follow the [Workers AI setup](docs/WORKERS_AI.md). The sample Wrangler configuration keeps generation disabled.

The table below records the optional static-only Pages configuration from Task 001. It can serve worksheets and the other local features. Keep the existing Worker as the deployment target for AI.

| Setting | Value |
| --- | --- |
| Repository | `bonevers-hub/artificial-relevance` |
| Production branch | `main` |
| Framework preset | **None** |
| Root directory | Leave blank to use the repository root |
| Build command | `mkdir -p dist && cp index.html dist/ && cp -R assets src dist/` |
| Build output directory | `dist` |
| Environment variables and bindings | None required |

The build command assembles `dist/` from the public HTML, CSS, image and JavaScript files. To prepare an upload locally, run the same command from a fresh checkout and select the resulting `dist/` folder. The homepage is available at `/` and `/index.html`. The archived v0.2 snapshot is available in `artificial-relevance-v0.2.zip` in the repository.

## Documentation

- [Roadmap](ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Internationalization](docs/I18N.md)
- [Data sources](docs/DATA_SOURCES.md)
- [Product specification](docs/PRODUCT_SPEC.md)
- [Development rules](AGENTS.md)
