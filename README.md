# Libreria

A catalogue of the books at home that you use on your phone like an app. The data lives in a Google Sheet that stays yours. The interface is in Italian.

**App:** https://filmauri.github.io/libreria/ · **Try it without a sheet:** https://filmauri.github.io/libreria/?demo

![The library, a book's page and the loans on a phone](docs/telefono.png)

## What it does

You can add a book in four ways. You can hold its barcode up to the camera, even one book after another, and each one goes on the shelf you picked. You can photograph the back cover, type the ISBN or read it out loud. Title, author, publisher, year, language and subjects come from SBN, the union catalogue of Italian libraries, with Open Library and Google Books as fallbacks. If a book is in none of them, you fill in the details by hand.

You can browse the library as a grid of covers or as a list. You can sort it by author, title or date added, and filter it by shelf, language, and whether a book is at home or lent out. You can search by title, author, ISBN or shelf, with an A–Z index on the side. Every book has its own page that says where it belongs and who has it. From there you can take a book, put it back (the app suggests the shelf it came from), lend it with a return date, and mark it as read. You can also count copies and add a copy on a different shelf.

The Loans tab shows what is out of the house, who lent it to whom, and which loans are overdue. The People tab shows what each person has, has lent and has read. Each device remembers who is using it. The app works offline from the last copy it downloaded, and it can be added to the home screen like a real app.

![The library on a computer, in dark mode](docs/computer.png)

## How it works

The app is a static web page published with GitHub Pages. It has no build step, no dependencies and no server to look after. Its storage is a Google Sheet with four tabs: Libri (books), Prestiti (loans), Persone (people) and Scaffali (shelves). A Google Apps Script bound to the sheet acts as the server. It reads and writes rows, looks up ISBNs in the catalogues, and answers the app.

The app talks to the script through the URL of its web app deployment. Every request carries a secret key. The script generates the key the first time it runs, and only the connection link contains it. The key never appears in this repository.

```
index.html             the page
app.js                 all of the app's logic
style.css              the look, iOS style, light and dark
sw.js                  service worker: opens the app offline
manifest.webmanifest   name and icons for installing
icon.svg, icon-*.png   icons
apps-script/Code.gs    the script to paste into the sheet
docs/                  images for this README
```

## Use it for your own library

Anyone can use the app at https://filmauri.github.io/libreria/ for their own books, with nothing to install or host. The app itself holds no data: each library lives in its owner's Google Sheet, and each device remembers which sheet it is connected to. To start, follow [Setup](#setup) with your own Google account. The link your script generates already opens this app. Your books stay in your Google account, and requests go straight from your devices to your script, so neither the maintainer of this repository nor other users can see them.

The hosted app changes for everyone when this repository changes. If a change ever needs a newer script, the app says so with a notice at the top of the page, and updating the script takes a minute (see [Updating](#updating)).

If you would rather not depend on this copy, fork the repository and turn on GitHub Pages for your fork (Settings → Pages → Deploy from a branch, `main`, `/ (root)`). Before pasting the script into your sheet, change `APP_URL` at the top of `apps-script/Code.gs` to your fork's address, so that the link opens your copy.

## Setup

You do this once, on a computer, and it takes about ten minutes. The labels below are those of Google's English interface. The script's own menu is in Italian.

### 1. The sheet and the script

Create an empty Google Sheet and give it any name. Open Extensions → Apps Script. In the editor, delete the contents of `Code.gs`, paste in all of [`apps-script/Code.gs`](apps-script/Code.gs), and save.

In the toolbar, pick the `setup` function and click Run. Google asks you to authorise the script. Click "Review permissions" and choose your account. On the "Google hasn't verified this app" screen, click "Advanced", then "Go to … (unsafe)", then "Allow". The warning appears because the script is yours and has not been through Google's review: it only works on this sheet. The four tabs appear in the sheet, and the script stores its secret key.

### 2. Deploying it as a web app

Still in the editor, click Deploy → New deployment. Use the gear icon to choose the type "Web app". Leave "Execute as: Me", and set "Who has access" to "Anyone". Click Deploy, authorise again if asked, and copy the web app URL, the one ending in `/exec`.

"Anyone" means that the URL answers without a Google sign-in, which would get in the way on the household's phones. Without the secret key, though, the script reads and changes nothing.

### 3. Connecting the phones

Go back to the sheet and reload it: a Libreria menu appears. Choose "Link per collegare l'app" and paste in the URL you copied. Open the link it shows on every phone or computer in the house. The app connects by itself and remembers the connection. The script keeps the URL, so next time the link is ready straight away.

To install the app on an iPhone, open the link in Safari, tap Share, then "Add to Home Screen". On Android, open the link in Chrome and choose "Install app" from the menu. On first launch the app asks who you are. You can add the people at home and the shelves from the app (the Persone tab, and ⋯ → Scaffali), or in the sheet's tabs, one name per row.

The link contains the sheet's key, so only send it to the people you live with. On a device that is already connected, you can copy it again from ⋯ → Collegamento.

## Editing the sheet by hand

You can open and edit the sheet freely. Columns are recognised by their header, so you can reorder them or add your own. A row in Libri without an ID gets one the next time the app opens. In the "Letto da" (read by) column, separate names with commas. A loan is ongoing while its "Restituito" (returned) column is empty.

Each copy on a different shelf has its own row, while copies on the same shelf are counted in the Copie column. The Copertina column holds the address of a cover image, and you can paste one in by hand.

## Covers

The script uses the covers that the catalogues already point to, such as Open Library's. For books still without one, the app tries the Open Library, Amazon (via the 10-digit ISBN) and Google Books images directly from the browser. It skips Amazon's empty gif and Google's "image not available" placeholder, and saves the first good cover in the sheet. The search has a time limit, so a slow site never holds anything up.

## Updating

The app updates itself as soon as the files in this repository are published. When `apps-script/Code.gs` changes, paste the new version into the script editor and save. Then go to Deploy → Manage deployments, click the pencil, choose "New version" and deploy. The web app URL stays the same, so the phones stay connected. When the script in a sheet is older than the app needs, the app shows a notice with a link to these steps.

If a book is in neither SBN nor Open Library, the script tries Google Books, which often turns down anonymous requests. To make it work reliably, create a key for the Books API in the Google Cloud Console. Then save it in the script under Project Settings → Script Properties, with the name `GOOGLE_BOOKS_API_KEY`.

## Development

There is nothing to build. To try it locally, serve the folder with any web server, for example `python3 -m http.server`, and open `http://localhost:8000/?demo`. The `demo` parameter loads a sample library in memory that supports the same actions as the script, and nothing is saved.

Barcode reading uses the browser's `BarcodeDetector` where available, and [ZXing](https://github.com/zxing-js/library) otherwise, loaded on demand from jsDelivr. Dictation uses the Web Speech API, set to Italian.

## Credits

The idea and the feature list grew out of personal needs and conversations with [Tommaso Peritore](https://github.com/tommasoperitoree/). Book data comes from the [SBN catalogue](https://opac.sbn.it), [Open Library](https://openlibrary.org) and [Google Books](https://books.google.com).

## License

[MIT](LICENSE).
