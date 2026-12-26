# pdf-maker

# PDF Page Picker (private, backendless)

A static web app for choosing PDF pages and exporting them into a new PDF.

## Privacy
- The selected PDF is read and processed locally in your browser.
- There is no app server, database, upload endpoint, or account.
- The app loads PDF.js and pdf-lib from public CDNs. The PDF itself is not sent to those CDNs.
- For fully offline use, download the referenced library files and update `index.html` and `app.js` to point to local copies.

## Run locally
1. Extract the ZIP.
2. Open `index.html` in a modern browser. If the browser blocks worker loading from `file://`, use a static server:
   `python3 -m http.server 8000`
3. Visit `http://localhost:8000`.

## Use on iPhone
Host the folder as a static site on a private-access hosting service, or serve it from a computer on your network and open the address in Safari. Choose a PDF from Files, tap page thumbnails/range selection, and export. Safari may save the resulting PDF to Files or Downloads depending on your settings.

## Private hosting note
A static website has no built-in login. For internet hosting, protect the site with an access-control layer (for example, Cloudflare Access) or use a private network/VPN. Do not rely on an obscure URL as access control.

## Libraries
- PDF.js 3.11.174 (preview rendering)
- pdf-lib 1.17.1 (copy pages into output PDF)
