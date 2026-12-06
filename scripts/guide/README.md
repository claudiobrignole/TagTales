# Guide PDF per artisti e agenti

`build.py` genera le quattro guide (artisti fai da te e agenti, in italiano e in inglese) che si scaricano dall'area riservata. I PDF finiscono in `public/guide/`.

Per rigenerarle: copiare accanto a `build.py` i caratteri Karla (`npm pack @fontsource/karla`, estratto in `package/`), `public/fonts/shamgod-bold-webfont.woff2`, `public/TAGTALES-logo-nero-medium.png` e `public/spruzzo-arancio.webp`, poi `python3 build.py` (serve Playwright con Chromium) e copiare `out/*.pdf` in `public/guide/`.

I testi riassumono i contratti `docs/contratti/artista-0.1.md` e `agente-0.2.md`: se cambiano i contratti, i formati o le quote, vanno aggiornati anche qui.
