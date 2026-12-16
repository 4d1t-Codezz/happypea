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

**Announce the next event.** In `content/site.json`, change `"nextEvent": null` to the lines below. A strip appears on the home page and goes away by itself after the date.

```
"nextEvent": { "title": "Sunset yoga", "date": "2027-01-16", "time": "5 to 6 pm", "place": "Evelyn's Park", "link": "https://..." }
```

**Add an article.** Copy any article in `content/health-in-teens-blog/`, rename the file (the file name becomes the address) and edit it. The top part holds the title, author, summary and photo. Below that, write normally: `## Heading`, `**bold**`, `[link text](https://...)`.

**Add photos.** Run `npm run photo -- ~/Downloads/picture.jpg`. It prints an id such as `a062e7133757`. Use the id as the `image` of an article, inside `photos` of an event, or in the text as `![What it shows](/img/a062e7133757.webp)`. Add `--flyer` for posters.

**Add a chapter event.** In `content/chapters/<chapter>.md`, add an entry at the start of `events`. Include the year in `when`. It also shows up on the Events page.

**Team, prices, sponsors, press, links, the pea picker.** All in `content/site.json`.

## Special lines you can use in a page

| Line | What it does |
|---|---|
| `{{button https://... Label}}` | A button |
| `{{youtube VIDEO_ID}}` | A YouTube video |
| `{{post PHOTO_ID https://instagram.com/...}}` | A link to a post with its picture |
| `{{embed https://docs.google.com/...}}` | An embedded Google file or form |

## Where things are

- `content/` text and data, `assets/` photos and fonts
- `build.mjs` page layouts, `src/styles.css` the look, `src/main.js` search, quiz, pea picker, photo viewer
- `check.mjs` the checker, `content/old-urls.json` every address from the Google Sites version
- `content/photo-credits.json` where the added article photos came from
