# Test delle regole Firestore

Verificano i permessi del modello ad agenti (fase B2). Girano sull'emulatore Firestore, mai sul database vero.

```bash
mkdir -p /tmp/rulestest && cd /tmp/rulestest
npm init -y && npm i firebase-tools @firebase/rules-unit-testing firebase vitest
cp <repo>/firestore.rules <repo>/tests/rules/firestore.rules.test.mjs .
echo '{ "firestore": { "rules": "firestore.rules" }, "emulators": { "firestore": { "port": 8085 } } }' > firebase.json
echo 'export default { test: { include: ["firestore.rules.test.mjs"], testTimeout: 20000, hookTimeout: 60000 } };' > vitest.config.mjs
npx firebase emulators:exec --only firestore --project demo-tt "npx vitest run"
```

Serve Java installato. Il 3 dicembre 2026: 11 test su 11 passati.
