# Guide PDF per artisti e agenti

`build.py` genera le dieci guide (artisti fai da te e agenti, in italiano, inglese, francese, tedesco e spagnolo) che si scaricano dall'area riservata. Italiano e inglese sono in `build.py`; le altre tre lingue sono in `bodies/`. I PDF finiscono in `public/guide/`.

Per rigenerarle: copiare accanto a `build.py` i caratteri Karla (`npm pack @fontsource/karla`, estratto in `package/`), `public/fonts/shamgod-bold-webfont.woff2`, `public/TAGTALES-logo-nero-medium.png` e `public/spruzzo-arancio.webp`, poi `python3 build.py` (serve Playwright con Chromium) e copiare `out/*.pdf` in `public/guide/`.

I testi riassumono i contratti `docs/contratti/artista-0.1.md` e `agente-0.3.md`. Il piè di pagina di ogni PDF indica quella versione. Se cambiano i contratti, i formati o le quote, vanno aggiornati anche qui.
