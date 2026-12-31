# happypea.org

The PEA website. Every page is built from the text files in `content/`.

## Build it

You need [Node](https://nodejs.org) 20 or newer.

```
npm install        # first time only
npm run check      # builds the site into dist/ and checks every link, photo and old address
```

Upload the `dist` folder to any web host. To build it for a sub-folder, such as a GitHub Pages preview, use `BASE=/folder-name npm run check`.

## Things you'll change most

**Announce the next event.** In `content/site.json`, change `"nextEvent": null` to the lines below. A strip appears on the home page and a ticket at the top of the Events page. Both go away by themselves after the date.

```
"nextEvent": { "title": "Sunset yoga", "date": "2027-01-16", "time": "5 to 6 pm", "place": "Evelyn's Park", "link": "https://..." }
```

**Add an article.** Copy any article in `content/health-in-teens-blog/`, rename the file (the file name becomes the address) and edit it. The top part holds the title, author, summary and photo. Below that, write normally: `## Heading`, `**bold**`, `[link text](https://...)`.

**Add photos.** Run `npm run photo -- ~/Downloads/picture.jpg`. It prints an id such as `a062e7133757`. Use the id as the `image` of an article, inside `photos` of an event, or in the text as `![What it shows](/img/a062e7133757.webp)`. Add `--flyer` for posters.

**Add a chapter event.** In `content/chapters/<chapter>.md`, add an entry at the start of `events`. Include the year in `when`. It also shows up on the Events page.

**Team, prices, sponsors, press, links.** All in `content/site.json`.

**The pea picker.** Under `moods` in `content/site.json`. Each pea has a list of articles in `reads`; the page shuffles them and shows three at a time, changing every 8 seconds and on every pick, so add as many as you like (at least six). The peas are photos of PEA's crocheted stress balls (`assets/img/mood-*.webp`). Happy and Sad are real ones; Stressed, Tired and Angry are the real peas with the face restitched in a photo editor.

**The rotating photos behind the headline.** `heroPhotos` in `content/site.json`. Use wide, sharp ones (at least 1,300 pixels across), describe each in `alt`, and keep the faces in the top half, because the headline covers the rest. The glass lines at the bottom are made from this list, one per photo.

**The brochures.** `brochures` in `content/site.json`. `inside` and `outside` are the pictures shown on the page; the PDF is what people download.

**The pea plant on the home page.** Drawn by `src/main.js` from wherever the sections happen to be, so it adjusts itself when you add or remove one. It ends at the pea in the Donate section. The leaves, flower and pods are the five `assets/img/vine-*.webp` pictures (AI-generated, transparent). To change one, keep its stalk pointing left and update its line in `PIECES`.

**The picture that shows when you text the home page link.** `assets/root/share.jpg`, 1200 by 630. To change it, edit `share-card.html`, open it in a browser, and save a screenshot of the card at that size.

**Photos in frames** always show the whole picture, whatever its shape.

**Photos on the landing page and at the top of Events.** `homePhotos` and `eventCollage` in `content/site.json`. Each one has to be a photo from an event, because its caption comes from there. A chapter's tile uses its newest event photo; add `cover: "PHOTO_ID"` to the chapter's file to choose another.

## Capitalization

Titles, headings, menu items, buttons, tabs, photo notes and short labels use Title Case, sentences don't, every list item starts with a capital, and times look like `6–7:30 PM`. The site applies this by itself (`text.mjs`), so type headings however you like. If it gets an abbreviation wrong, add the word to `FIXED` in that file. `npm run check` reports anything that doesn't match.

## Special lines you can use in a page

| Line | What it does |
|---|---|
| `{{button https://... Label}}` | A button |
| `{{youtube VIDEO_ID}}` | A YouTube video |
| `{{post PHOTO_ID https://instagram.com/...}}` | A link to a post with its picture |
| `{{embed https://docs.google.com/...}}` | An embedded Google file or form |

## Where things are

- `content/` text and data, `assets/` photos and fonts
- `build.mjs` page layouts, `src/styles.css` the look, `src/main.js` menu, search, quiz, pea picker, photo viewer
- `art.mjs` and `src/art.css` the art (pea picker, pod, cassette, doodles) and how they move
- `text.mjs` capitalization and time rules, tested by `npm test`
- `check.mjs` the checker, `content/old-urls.json` every address from the Google Sites version
- `content/photo-credits.json` where the added article photos came from
