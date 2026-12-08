# Libreria

Il catalogo dei libri di casa, da usare sul telefono come un'app. I dati stanno in un Google Sheet che resta tuo.

**App:** https://filmauri.github.io/libreria/ · **Prova senza foglio:** https://filmauri.github.io/libreria/?demo

![La libreria, la scheda di un libro e i prestiti sul telefono](docs/telefono.png)

## Cosa fa

Un libro si aggiunge in quattro modi. Si può passare il codice a barre davanti alla fotocamera, anche uno dopo l'altro, e ogni libro letto finisce nello scaffale scelto. Si può fotografare il retro del libro, scrivere l'ISBN oppure dettarlo a voce. Titolo, autore, editore, anno, lingua e argomenti arrivano dal catalogo SBN delle biblioteche italiane, con Open Library e Google Books come riserva. Se un libro non è in nessun catalogo, i dati si scrivono a mano.

La libreria si sfoglia per copertine o come elenco. Si ordina per autore, titolo o data di aggiunta, e si filtra per scaffale, lingua e libri in casa o prestati. Si cerca per titolo, autore, ISBN o scaffale, con un indice dalla A alla Z sul lato. Ogni libro ha una scheda che dice dove sta e chi lo ha in mano. Dalla scheda lo si prende, lo si rimette a posto (l'app propone lo scaffale da cui viene), lo si presta con una data di rientro e lo si segna come letto. Si possono contare le copie e aggiungerne una in un altro scaffale.

La scheda Prestiti mostra cosa è fuori casa, chi l'ha prestato e a chi, e segnala i ritardi. La scheda Persone raccoglie quello che ognuno ha in mano, ha prestato e ha letto. Ogni dispositivo ricorda chi lo usa. L'app funziona anche senza rete, mostrando l'ultima copia scaricata, e si installa sulla schermata Home come un'app vera.

![La libreria sul computer, in modalità scura](docs/computer.png)

## Come funziona

L'app è una pagina web statica pubblicata con GitHub Pages: niente build, niente dipendenze, niente server da mantenere. Come archivio usa un Google Sheet con quattro schede: Libri, Prestiti, Persone e Scaffali. Uno script Google Apps Script collegato al foglio fa da server. Legge e scrive le righe, cerca gli ISBN nei cataloghi e risponde all'app.

L'app parla con lo script attraverso l'indirizzo della sua pubblicazione come app web. Ogni richiesta porta con sé una chiave segreta, che lo script genera la prima volta e che solo il link di collegamento contiene. La chiave non compare mai nel codice di questa repo.

```
index.html             la pagina
app.js                 tutta la logica dell'app
style.css              l'aspetto, in stile iOS, chiaro e scuro
sw.js                  service worker: apre l'app anche offline
manifest.webmanifest   nome e icone per l'installazione
icon.svg, icon-*.png   icone
apps-script/Code.gs    lo script da incollare nel foglio
docs/                  immagini di questo README
```

## Installazione

Si fa una volta sola, dal computer, e richiede una decina di minuti.

### 1. Il foglio e lo script

Crea un Google Sheet vuoto e dagli un nome qualsiasi. Dal menu Estensioni apri Apps Script. Nell'editor cancella il contenuto di `Codice.gs`, incolla tutto [`apps-script/Code.gs`](apps-script/Code.gs) e salva.

Nella barra in alto scegli la funzione `setup` e premi Esegui. Google chiede di autorizzare lo script. Premi «Rivedi autorizzazioni» e scegli il tuo account. Alla schermata «Google non ha verificato questa app» premi «Avanzate», poi «Vai a … (non sicuro)», infine «Consenti». L'avviso compare perché lo script è tuo e non è passato da una verifica di Google: lavora solo su questo foglio. Nel foglio compaiono le quattro schede, e lo script si salva la chiave segreta.

### 2. La pubblicazione come app web

Sempre nell'editor premi «Esegui il deployment», poi «Nuovo deployment». Con l'ingranaggio scegli il tipo «Applicazione web». Lascia «Esegui come: Me» e in «Utenti autorizzati ad accedere» scegli «Chiunque». Premi «Esegui il deployment», autorizza di nuovo se richiesto e copia l'URL dell'app web, quello che finisce con `/exec`.

«Chiunque» vuol dire che quell'indirizzo risponde senza un login Google, che sui telefoni di casa sarebbe un ostacolo. Senza la chiave segreta, però, lo script non legge e non modifica niente.

### 3. Il collegamento dei telefoni

Torna al foglio e ricaricalo: compare il menu Libreria. Scegli «Link per collegare l'app» e incolla l'URL copiato. Il link che compare va aperto su ogni telefono o computer di casa: l'app si collega da sola e lo ricorda. L'URL resta salvato nello script, quindi la volta dopo il link è già pronto.

Per installarla, su iPhone apri il link in Safari, premi Condividi e poi «Aggiungi alla schermata Home». Su Android apri il link in Chrome e scegli «Installa app» dal menu. Al primo avvio l'app chiede chi sei. Le persone di casa e gli scaffali si aggiungono dall'app (scheda Persone e menu ⋯ → Scaffali) oppure nelle schede del foglio, un nome per riga.

Il link contiene la chiave del foglio: mandalo solo a chi vive in casa. Da un dispositivo già collegato lo si ricopia con il menu ⋯ → Collegamento.

## Il foglio a mano

Il foglio si può aprire e correggere liberamente. Le colonne si riconoscono dal nome dell'intestazione, quindi si possono riordinare o aggiungere colonne proprie. Una riga di Libri senza ID riceve un ID alla prima apertura dell'app. Nella colonna «Letto da» i nomi vanno separati da virgole. Un prestito è in corso finché la colonna «Restituito» è vuota.

Ogni copia che sta su uno scaffale diverso ha la sua riga, mentre più copie sullo stesso scaffale si contano nella colonna Copie. La colonna Copertina contiene l'indirizzo di un'immagine, e se ne può incollare uno a mano.

## Copertine

Lo script usa le copertine che i cataloghi indicano già, come quelle di Open Library. Per i libri che ne restano senza, l'app prova direttamente dal browser le immagini di Open Library, di Amazon (con l'ISBN a 10 cifre) e di Google Libri. Scarta la gif vuota di Amazon e il segnaposto «immagine non disponibile» di Google, e salva nel foglio la prima copertina buona. La ricerca ha un tempo massimo, così un sito lento non blocca niente.

## Aggiornare

L'app si aggiorna da sola: basta pubblicare i file in questa repo. Quando cambia `apps-script/Code.gs`, incolla la nuova versione nell'editor dello script e salva. Poi vai su «Esegui il deployment» → «Gestisci deployment», premi la matita, scegli «Nuova versione» e pubblica. L'indirizzo dell'app web non cambia, quindi i telefoni restano collegati.

Se un libro non è né in SBN né in Open Library, lo script prova Google Books, che però rifiuta spesso le richieste anonime. Per usarlo davvero crea una chiave per la Books API nella Google Cloud Console. Salvala poi nello script, in Impostazioni progetto → Proprietà script, con il nome `GOOGLE_BOOKS_API_KEY`.

## Sviluppo

Non c'è niente da compilare. Per provare in locale basta servire la cartella con un server qualsiasi, per esempio `python3 -m http.server`, e aprire `http://localhost:8000/?demo`. Il parametro `demo` carica una libreria d'esempio in memoria, con le stesse azioni dello script, e le modifiche non vengono salvate.

La lettura dei codici a barre usa il `BarcodeDetector` del browser dove c'è, altrimenti [ZXing](https://github.com/zxing-js/library), caricato al momento da jsDelivr. La dettatura usa la Web Speech API, in italiano.

## Crediti

L'idea e l'elenco delle funzioni vengono da esigenze personali e a delle chiacchierate con [Tommaso Peritore](https://github.com/tommasoperitoree/). I dati dei libri vengono dal [catalogo SBN](https://opac.sbn.it), da [Open Library](https://openlibrary.org) e da [Google Books](https://books.google.com).
