# 🦝 Monopoli dei Procioni — Multiplayer online

Guida passo passo per mettere il gioco su internet **gratis** con Render,
così voi 4 potete giocare ognuno dalla sua postazione con **un solo link**.

Tempo necessario: circa 15 minuti. Serve solo il PC e una email.
Non serve carta di credito. Non devi installare niente sul PC.

---

## Prima di iniziare: cosa hai in mano

Hai ricevuto un file `monopoli-multiplayer.zip`. Dentro ci sono:

- `server.js` — il "cervello" del gioco (tiene la partita e sincronizza tutti)
- `package.json` — la carta d'identità del programma
- `public/index.html` — il gioco che si vede nel browser (tavolo da bisca, dadi di legno, telecamera)
- `README-DEPLOY.md` — questa guida

**Perché passiamo da GitHub?** Render non accetta lo zip diretto: vuole il
codice su GitHub (un sito dove si conservano i programmi). Quindi la strada è:
zip → GitHub → Render → link da condividere. È più facile di come sembra:
sono solo caricamenti e clic, niente comandi.

---

## PASSO 1 — Scompatta lo zip sul PC

1. Trova `monopoli-multiplayer.zip` (probabilmente in **Download**).
2. Clicca col **tasto destro** sul file → **Estrai tutto…** → **Estrai**.
3. Si crea una cartella `monopoli-multiplayer`. Aprila e controlla di vedere
   `server.js`, `package.json`, la cartella `public` e questa guida.
   Lasciala aperta: ti serve tra poco.

## PASSO 2 — Crea l'account GitHub (se non ce l'hai già)

1. Vai su **github.com** e clicca **Sign up** (in alto a destra).
2. Scrivi la tua email, inventa una password, scegli un nome utente
   (es. `fabri2bls`) e segui le schermate fino in fondo.
3. GitHub ti manda una email con un codice: copialo nella pagina per confermare.

> Se hai già un account GitHub, fai solo **Sign in** e vai al passo 3.

## PASSO 3 — Crea il "contenitore" del codice su GitHub

1. Su GitHub, in alto a destra, clicca il **+** → **New repository**.
2. In **Repository name** scrivi: `monopoli-procioni`
3. Lascia selezionato **Public** (il codice del gioco non ha segreti,
   e così Render lo legge senza problemi).
4. **Non** spuntare nessuna casella sotto (niente README, niente .gitignore).
5. Clicca il pulsante verde **Create repository**.

## PASSO 4 — Carica i file del gioco su GitHub

1. Nella pagina che si apre, cerca la frase
   *"uploading an existing file"* e cliccala.
   (Se non la vedi: pulsante **Add file** → **Upload files**.)
2. Apri la cartella `monopoli-multiplayer` scompattata al passo 1.
3. Seleziona **il contenuto** della cartella — cioè `server.js`,
   `package.json`, la cartella `public` e `README-DEPLOY.md` —
   e **trascinalo** nella finestra di GitHub.

   ⚠️ **Attenzione, è l'errore più comune:** devi trascinare i file
   *dentro* la cartella, **non** la cartella `monopoli-multiplayer` intera.
   Su GitHub, alla fine, devi vedere `server.js` direttamente nella lista.
4. Aspetta che il caricamento finisca, poi clicca il pulsante verde
   **Commit changes** in basso.
5. Controllo finale: nella pagina del repository vedi `server.js`,
   `package.json`, `public` e `README-DEPLOY.md`. Se li vedi, è fatta. ✅

## PASSO 5 — Crea l'account Render

1. Vai su **render.com** e clicca **Get Started** (o **Sign Up**).
2. Scegli **Sign up with GitHub**: è la strada più semplice, usa
   l'account che hai appena creato e collega già tutto.
3. GitHub ti chiede di autorizzare Render: clicca **Authorize**.
   Se ti chiede a quali repository dare accesso, scegli
   **Only select repositories** → spunta `monopoli-procioni` → **Install / Save**.
4. Render potrebbe chiederti il nome del tuo "workspace": lascia quello
   proposto e vai avanti. Nessuna carta di credito.

## PASSO 6 — Crea il servizio del gioco su Render

1. Nella pagina principale di Render (la "Dashboard"), clicca
   **New +** in alto a destra → **Web Service**.
2. Nella lista dei repository GitHub, trova `monopoli-procioni` e clicca
   **Connect** accanto al suo nome.
   (Se non lo vedi: clicca **Configure account** / il link per collegare
   GitHub e autorizza il repository, poi torna indietro.)
3. Ora compila la scheda così, campo per campo:
   - **Name:** `monopoli-procioni` *(questo diventerà il link del gioco)*
   - **Region:** `Frankfurt (EU Central)` *(il più vicino all'Italia)*
   - **Branch:** `main` *(già selezionato)*
   - **Runtime:** `Node` *(di solito lo riconosce da solo)*
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type / Plan:** `Free` ← **importantissimo: Free, gratis**
4. Scorri in fondo e clicca **Create Web Service**.
5. Render ora costruisce e accende il gioco: vedrai scorrere delle scritte
   (i "log"). Aspetta 2–4 minuti, finché in alto compare la scritta
   **Live** con un pallino verde. 🟢

## PASSO 7 — Il link del gioco: condividilo!

In alto nella pagina del servizio trovi il link, fatto così:

```
https://monopoli-procioni.onrender.com
```

*(Se il nome era già preso da qualcun altro, Render aggiunge qualche
lettera/numero: usa sempre il link che vedi scritto nella tua pagina.)*

1. Apri il link tu per primo e controlla che il gioco si carichi.
   **La prima apertura può metterci anche 1 minuto**: è normale, vedi sotto.
2. Manda il link ai tuoi 3 compagni (WhatsApp va benissimo).
3. **Entra tu per primo** scrivendo il tuo nome: sei l'ospite 👑 con la
   pedina rossa 🦝 e sei tu a far partire la partita.
4. Quando nella sala d'attesa vedete tutti e 4 i nomi, premi
   **▶ Inizia partita**. Buona bisca! 🍻

---

## Come si gioca (regole della stanza)

- **Max 4 giocatori.** Il quinto che apre il link guarda la partita da spettatore.
- Ognuno entra scrivendo **il suo nome**. Il primo entrato è l'ospite (rosso)
  e preme "Inizia partita" quando siete tutti dentro (servono almeno 2 giocatori).
- **Tocca a uno solo alla volta**: chi è di turno ha i pulsanti attivi,
  gli altri guardano dadi e pedina muoversi in diretta. I dadi li tira il
  server, quindi sono uguali per tutti e nessuno può barare.
- Se la pagina si ricarica o cade la connessione: riapri il link e rientra
  con **lo stesso nome** — ritrovi il tuo posto, i tuoi tappi e le tue proprietà.
- L'ospite ha il pulsante **🔄 Nuova partita** per azzerare e ricominciare
  con gli stessi giocatori.
- In sala d'attesa chi ha sbagliato nome può premere **Esci dalla stanza**
  e rientrare con quello giusto.

## ⚠️ Le due cose da sapere sul piano gratuito

1. **Il gioco "dorme" dopo 15 minuti** che nessuno lo usa. La prima persona
   che riapre il link deve aspettare circa **30–60 secondi** che si svegli:
   la pagina sembra caricare a vuoto, ma è tutto normale. Aspetta, non
   ricaricare di continuo.
2. **La partita vive nella memoria del server.** Se il gioco si addormenta
   (15 minuti di pausa totale) o Render lo riavvia, la stanza si azzera e
   bisogna rientrare e ricominciare. Quindi: giocate la partita in una
   sessione sola, senza pause lunghissime. Finché qualcuno tiene la pagina
   aperta e gioca, non si addormenta.

## Se qualcosa va storto

| Problema | Soluzione |
|---|---|
| Il link carica per un minuto | Normale: il gioco si sta svegliando. Aspetta. |
| Su Render il deploy è **Failed** (rosso) | Quasi sempre i file sono dentro una cartella di troppo su GitHub. Controlla il passo 4: `server.js` deve stare nella lista principale del repository. |
| Su Render non vedo il repository | Passo 5.3: autorizza Render su GitHub per il repository `monopoli-procioni`, poi ricarica la pagina. |
| "Stanza piena" ma siamo in 3 | Qualcuno è entrato con due nomi diversi, oppure una vecchia partita è rimasta in memoria. L'ospite preme **🔄 Nuova partita**; se non basta, aspettate che il gioco si addormenti (15 min) e rientrate. |
| Ho sbagliato nome | In sala d'attesa: **Esci dalla stanza** e rientra. A partita iniziata, rientra col nome giusto: quello sbagliato resta come posto occupato finché l'ospite non azzera. |
| I pulsanti sono tutti spenti | Non è il tuo turno: guarda "Turno di…" in alto nel pannello. Se è il tuo turno ma restano spenti, ricarica la pagina e rientra col tuo nome. |

## Aggiornare il gioco in futuro

Se un domani cambiamo il codice: carichi i file nuovi su GitHub
(**Add file → Upload files**, stessi nomi, **Commit changes**) e Render
aggiorna il gioco da solo in un paio di minuti. Il link resta lo stesso.
