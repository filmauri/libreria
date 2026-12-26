# Libreria

A catalogue of the books at home, used on the phone like an app. Your data stays in your own Google Sheet. The interface is in Italian.

**[Open the app](https://filmauri.github.io/libreria/)** · **[Try it with sample books](https://filmauri.github.io/libreria/?demo)** · **[Set up your own](#get-started)** · **[Guida in italiano](https://filmauri.github.io/libreria/guida.html)**

![The library, a book's page and the loans on a phone](docs/telefono.png)

## What it does

You add a book by scanning its barcode, photographing the back cover, or typing or dictating the ISBN. Title, author, publisher, year and cover are filled in from the Italian library catalogue (SBN), Open Library and Google Books.

Then you can browse by cover or as a list, search, and filter by shelf or category. Categories (classics, adventure and so on) are yours to add, rename and remove from ⋯ → **Categorie**, and a book can belong to more than one. For each book you can see who has it, lend it with a return date, mark it as read, rate it and keep reading notes. You can also keep a to-read list and what you're reading (with dates), undo a change, check a shelf by scanning it, record digital, borrowed or given-away books, import your Goodreads shelves and paste an Amazon link into the wishlist. Simple changes made offline are sent when the connection is back. The sheet's owner can turn on email reminders for overdue loans (off by default, at most three per loan). A Loans tab flags overdue books, and a People tab shows what each person has, has lent and has read. A Wishes tab keeps the books you'd like to buy, each with a link to Amazon; when one comes home, it moves to the library with one tap. You can also share a read-only link: whoever opens it sees your books and your wishes, but not the people at home, who has what, or your loans. The app works offline and installs on the home screen.

## Get started

It takes about five minutes on a computer, with a Google account.

**1. Copy the sheet.** Open [this link](https://docs.google.com/spreadsheets/d/1MNL4gboGGXN6w9dKFh9nJ0DjmMZ1LzCon_qVi22sQZw/copy) and click "Make a copy". The sheet and its script end up in your Google Drive.

**2. Prepare it.** In your copy, open the **Libreria** menu and choose **Prepara il foglio**. Google asks you to authorise the script. Choose your account, then click "Advanced" → "Go to Libreria (unsafe)" → "Allow". The warning appears only because the script hasn't been through Google's review: it is your own copy and only touches this sheet.

**3. Publish the script.** A window lists the steps. In the script editor, click **Deploy → New deployment**, choose the type **Web app**, and set "Execute as" to **Me** and "Who has access" to **Anyone**. Click Deploy and copy the URL that ends in `/exec`.

**4. Connect your phones.** Paste that URL into the window. It gives you a link: open it on every phone in the house. To install the app, tap Share → "Add to Home Screen" in Safari, or ⋮ → "Install app" in Chrome.

The link contains your sheet's secret key, so only share it with people you live with. You can find it again under Libreria → Link per collegare l'app, or in the app under ⋯ → Collegamento.

## How it works

The app is a static page on GitHub Pages. It stores nothing itself. Your sheet has six tabs: Libri (books), Prestiti (loans), Persone (people), Scaffali (shelves), Categorie (categories) and Desideri (wishes), plus Impostazioni (settings). The script bound to the sheet reads and writes them and looks up ISBNs. Your devices talk straight to your script, so nobody else can see your books, including whoever runs this repository.

```
index.html, app.js, style.css    the app
sw.js, manifest.webmanifest      offline use and installing
apps-script/Code.gs              the sheet's script
```

## Security

Your sheet's secret key is in the connection link and on each connected device. If a link ends up with someone who shouldn't have it, choose **Libreria → Cambia chiave** in the sheet: every old link stops working at once, and you get a new one for your phones.

The script can only open the sheet it lives in, not the rest of your Drive. The key travels in the body of each request, not in the address. Text that starts with `=` is always saved as text, never as a formula. The app runs under a strict Content Security Policy, and the barcode library is checked against a fixed hash before it runs.

**Sharing.** In the app, ⋯ → **Condividi la libreria** creates a second, read-only key with its own link. It can only read titles, authors, shelves, covers and wishes; it never reads who holds or has read a book, private notes, borrowers or people, and it cannot write. The owner chooses in the app whether it also shows wishes (on by default), ratings, reading notes and which books are out on loan. **Cambia link** replaces it and **Smetti di condividere** turns it off.

## Good to know

**Editing the sheet by hand.** You can edit the sheet freely: columns are matched by their header. Separate several names in "Letto da" with commas. A loan is open while "Restituito" is empty. Copies on different shelves get separate rows.

**Covers.** If a catalogue has no cover, the app looks for one on Open Library, Amazon and Google Books and saves it. You can also paste an image address into the Copertina column.

**Google Books key (optional).** Google Books often refuses requests without a key. To use it reliably, add an API key as the script property `GOOGLE_BOOKS_API_KEY` (Project Settings → Script Properties).

## Updating

The app updates itself, and from script version 9 new features normally don't need a new script: the script has a generic `write` action that creates the columns and sheets it is asked for. Owners of an older sheet update it once, following [aggiorna.html](https://filmauri.github.io/libreria/aggiorna.html) (in Italian). A new script is only needed for things the server itself must do, such as sending email or deciding what a read-only link may see.

## Run your own copy

Fork this repository and turn on GitHub Pages for it (Settings → Pages → `main`, `/ (root)`). Then change `APP_URL` at the top of `apps-script/Code.gs` to your fork's address, so that the connection link opens your copy. There is nothing to build. To try changes locally, run `python3 -m http.server` and open `http://localhost:8000/?demo`.

## Credits

The idea and the feature list grew out of personal needs and conversations with [Tommaso Peritore](https://github.com/tommasoperitoree/). Book data comes from the [SBN catalogue](https://opac.sbn.it), [Open Library](https://openlibrary.org) and [Google Books](https://books.google.com). Barcode reading uses [ZXing](https://github.com/zxing-js/library) where the browser can't do it itself.

## License

[MIT](LICENSE)
