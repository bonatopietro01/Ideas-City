# Review finale — Quartieri da una cartella (reviewer, 2026-11-26)

Esito: **CHANGES_REQUIRED**. Nessun BLOCKER. Controlli solo statici.

## Rilievi
1. **IMPORTANTE.** Falsi positivi di "stub": un file con 12 righe o meno, oppure qualsiasi file sotto `api/`, rende "no" il deploy della feature senza prove (C5.2).
   - Dove: `segnali.ts:218`, `progetto.ts:84`, `prompt-progetto.ts:336-340, 351`.
   - Owner: backend + ai-engineer.
   - Correzione: la brevità da sola non basta a segnare uno stub; il ruolo `route` vale solo per `app/**/route.*` e `pages/api/**`; il deploy diventa "no" solo con `ni>0` o con un segnale testuale di stub.
2. **IMPORTANTE.** `scripts/avvia.ps1` controlla `localhost`, ma il server ascolta solo su 127.0.0.1: su Windows `localhost` risolve prima su `::1`.
   - Owner: backend.
   - Modifica autorizzata dall'utente il 2026-11-27: `Test-Acceso` controlla `http://127.0.0.1:3000`, mentre il browser continua ad aprire `http://localhost:3000`.
3. **MINORE.** `costruisciConAI` cancella `analisi.lacune`.
   - Dove: `CittaView.tsx:35-39`.
   - Owner: frontend.
   - Correzione: `unisciLacune(p.analisi?.lacune ?? [], j.lacune)`.
4. **MINORE.** L'env del processo figlio potrebbe non bastare a uv.
   - Dove: `graphify.ts:31-34`.
   - Correzione: aggiungere per nome `SystemDrive`, `ComSpec`, `NUMBER_OF_PROCESSORS`, `PROCESSOR_ARCHITECTURE`, `USERNAME`.
5. **MINORE.** `cwd: radice` non serve.
   - Correzione: `cwd: os.tmpdir()` e `PYTHONSAFEPATH=1`.
6. **MINORE.** Lock e cache stanno in variabili di modulo.
   - Correzione: spostarli su `globalThis`.
7. **MINORE.** Se si supera il maxBuffer su Windows, il processo python resta orfano.
   - Dove: `graphify.ts:205-206`.
8. **MINORE.** Rianalisi: le tappe cancellate dall'utente ritornano, e le differenze segnalano anche cambi solo di stato.
   - Dove: `rianalisi.ts:143-166, 105-107`.
9. **Segnalazione.** Esposizione in LAN se l'app viene avviata senza `-H` (coerente con U1).
10. **Preesistente.** "Ripristina da .json" duplica gli id delle città.
    - Dove: `MondoView.tsx:129`.

## Requisiti (statico)
R1–R4, R6–R9: SODDISFATTO. R5 e R10: PARZIALE (rilievi 1, 2, 3; rischi 4, 6, 7).
Sicurezza C10.3, privacy C10.2, dati C10.4, C4.4 e firme tra pacchetti: nessun rilievo bloccante. Gli errori TypeScript segnalati dagli owner sono giudicati probabilmente puliti.

## Correzioni applicate (2026-11-27, una passata)
- **Backend:**
  - rilievo 1: `segnali.ts:204-224`, stub solo con testo segnaposto; `progetto.ts:84-85`, ruolo `route` ristretto;
  - rilievo 2: `avvia.ps1:5-8`, il controllo usa `127.0.0.1`;
  - rilievo 4: `graphify.ts:35`, chiavi env aggiunte;
  - rilievo 5: `graphify.ts:197` con `cwd` tmpdir e `:52` con `PYTHONSAFEPATH`;
  - rilievo 6: `graphify.ts:106-136`, stato su globalThis;
  - rilievo 7: `graphify.ts:189-245`, spawn con stdout ignorato e stderr accumulato in proprio;
  - rilievo 8: `types.ts:61` (`rifiutate?`), `mondo.ts:77-90` (`normTestoTappa`, `MAX_RIFIUTATE`), `rianalisi.ts:104-111, 145-155, 231, 242, 298-311` (`registraTappeRifiutate`).
- **ai-engineer:** rilievo 1 in `prompt-progetto.ts:78-79, 336-364`. Il deploy diventa "no" solo con una prova (`ni>0` o stub testuale); se c'è un segnale ma manca l'evidenza, diventa "non-determinabile"; le evidenze deterministiche vengono elencate per prime.
- **Frontend:**
  - rilievo 3: `CittaView.tsx:35`;
  - rilievo 10: `MondoView.tsx:129-136`;
  - rilievo 8: `CittaView.tsx:7, 175-179`, `registraTappeRifiutate` in `onSalva`.
- Rischio da verificare alla prima esecuzione reale: con `cwd` tmpdir, Graphify deve scrivere `graphify-out/` sotto la cartella passata come argomento.
