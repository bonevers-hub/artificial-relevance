# ARTIFICIAL RELEVANCE — v0.2

## Run / Запуск
Open `index.html` in a browser. The complete application is embedded in that file; no installation, API key, account or network is required for the core features. External source links need internet. For GitHub upload the files to the repository root, replacing the previous index and README.

Відкрийте `index.html` у браузері. Для локального конструктора не потрібні інтернет, ключі API чи встановлення програм. Для GitHub завантажте файли в корінь репозиторію, замінивши попередні версії.

## Features
- English and Ukrainian complete prototype localization; nine additional locale IDs registered but inactive (de, fr, it, es, ja, zh-Hans, ko, pl, pt). No Russian locale.
- Separate interface language, brief/statement language, and research region. Default interface follows Ukrainian browser preference, otherwise English. Explicit output language does not change with interface language.
- Stable canonical IDs for concept choices, budgets and regions; translations do not alter them. Locking and recombination, local preference persistence where browser storage permits it, UTF-8 text export, browser print/PDF.
- Editorial seed directory, six-block concept engine, rule-based brief and draft statement. No live trend data, AI, regional research, 3D, subscriptions or payments.

## Localization architecture
The single-file build deliberately embeds `LOCALES`, `LANGUAGES`, `GROUPS` and UI logic so opening the HTML directly needs no fetch or build process. `data-t` keys bind static interface text; group options use canonical IDs with translated display labels. To add a language, provide a complete dictionary with the same keys and array lengths/order as English, then set its registry entry `active:true`. Validate all copy, script rendering, print and layout before activation. Future refactor may extract dictionaries into separate modules with a bundled standalone output. Keep regional research IDs independent of locales and retain original source language and citations when a research backend is implemented.

## Verification
Chromium rendered the actual HTML using Playwright's set_content method: tested both active locales, registry, independent region/output, lock/shuffle, dirty export guard, UTF-8 download, print action/styles and no horizontal overflow at widths 320–1440px. No JavaScript errors observed. Direct file and localhost navigation were blocked by the test environment, so reload persistence and real hosted deployment were not verified. Browser storage is guarded against failure. Other browsers are not yet tested.
