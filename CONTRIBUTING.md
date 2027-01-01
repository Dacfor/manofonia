# Contribuire / Contributing

## Italiano

Per un problema o un’idea, apri una issue in italiano o inglese. Per modifiche estese, discuti prima la proposta. Non allegare riprese personali, brani protetti o dati sensibili.

1. Crea un fork e un ramo da `main`. Per avviare l’app segui il [README](README.md#avvio-rapido).
2. Limita la modifica a un problema. Aggiorna entrambe le lingue in `src/ui/it.ts` e `src/ui/en.ts` se cambi l’interfaccia. Per i gesti preferisci test con coordinate sintetiche.
3. Esegui i controlli qui sotto. Apri una pull request verso `main` indicando cosa cambia, come provarlo e quali dispositivi hai effettivamente usato.

## English

Open an issue in Italian or English for a bug or idea. Discuss large changes first. Do not attach personal footage, copyrighted tracks or sensitive data.

1. Fork the repository and branch from `main`. Follow the [README](README.md#quick-start) to run the app.
2. Keep each change focused. Update both `src/ui/it.ts` and `src/ui/en.ts` for interface changes. Prefer synthetic coordinates for gesture tests.
3. Run the checks below. Open a pull request against `main` describing the change, how to try it and which devices you actually tested.

## Controlli / Checks

```sh
npm ci
npm run typecheck
npm test
npm run build
```

`npm run typecheck` segnala anche variabili e parametri inutilizzati; non c’è un linter separato. / `npm run typecheck` also reports unused variables and parameters; there is no separate linter.

Per provare la build locale / To try the local build: `npm run preview`.
