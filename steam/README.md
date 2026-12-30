# First Citizen on Steam

Everything for the store page is in this folder. Work down the list; each step says which file goes where.

## 1. Before you can make the page (only you can do this)

1. Sign up at partner.steamgames.com with the name you want to be paid under, and fill in the bank and tax forms. The tax check can take up to 30 days, so do this first.
2. Pay the $100 fee for the game. You get it back once the game has earned $1,000. The game can't be released until 21 days after the fee is paid.
3. The studio name is **Night Geese**, used as both developer and publisher. It comes from the sacred geese whose noise woke the Romans when the Gauls climbed the Capitol at night (Livy 5.47). Buyers see this name. Steamworks also asks for a legal name, which must match your bank and tax papers: that is your own name unless you register a company.
4. Make a support email address for players. It is shown in public, so don't use your private one.
5. Search the names "First Citizen" and "Night Geese" on Steam and at the US trademark office (tmsearch.uspto.gov). A web search found no game called First Citizen and no game studio called Night Geese, only a small music project of that name in Wichita. It was not a legal check.

### The studio logo

`logo/` holds four designs for Night Geese. `logo/contact_sheet.png` shows them side by side, large and small. Pick one and delete the rest.

1. **Red moon:** one goose calling in front of a red moon. It stays clear at the smallest size, so it is the best one for avatars.
2. **Rooftop:** a temple front with geese standing where its roof ornaments go.
3. **Coin:** a goose on a silver coin with the name round the edge.
4. **Procession:** three geese in a row over the name; the one in front has heard something. Best for a banner or a title screen.

Each comes square (800 x 800) and wide (1460 x 400), on light, on dark and with no background, as SVG (sharp at any size) and PNG. Steam uses the square one for the studio's page and its developer avatar.

## 2. Fill in the page

| In Steamworks | Use |
|---|---|
| Short description | `text/short_description.txt` |
| About this game | `text/about_this_game.txt` (paste it whole, the codes in brackets are Steam's own) |
| Pictures inside "About this game" | the four files in `gifs/`, uploaded as extra assets with the same names |
| Tags, genre, features, languages, system needs, price | `text/form_answers.md` |
| Content survey and AI questions | `text/content_survey.md` |
| Store pictures | `store/` (each file name says which slot and size) |
| Screenshots | `screenshots/`, in number order |
| Trailer | `trailer/first_citizen_trailer_1080p.mp4`, with `trailer/trailer_thumbnail_1920x1080.png` as its picture |
| Library pictures | `library/` |
| App icon / shortcut icon | `icons/app_icon_184x184.jpg` / `icons/shortcut_icon.ico` (`mac_icon.icns` only if there is a Mac version) |
| Event and announcement pictures | `event/` |

Mark these screenshots as suitable for all ages (Steam wants at least four): 02, 03, 05, 06, 08, 09, 10, 11 and 12.

## 3. Send it for review

1. Press "Mark as ready for review" on the store page. Valve usually answers in 3 to 5 working days. No finished build is needed for this.
2. Put the page up as "Coming soon". It must be up for at least two weeks before release. Longer is better, because wishlists are what drive the first week.

## 4. Before the game can be sold

These do not stop the page from going up.

- **A Windows version.** The game runs in a browser today. Steam needs a program it can start, and Valve checks it (1 to 5 working days).
- **The licence.** The code is public and marked MIT, which lets anyone copy it and sell it. Change this and make the repository private before you sell. Copies already taken under MIT stay legal.
- **The free link.** The whole game is free to play on the web. Turn it into a short demo before launch.
- **Achievement pictures.** The game has 90 achievements. The 30 for Conquest have pictures (`docs/steam/honours`). The 60 for a life do not yet.
- **The paused fixes.** See `docs/paused/README.md`.

## Making the pictures again

`make/art.mjs` draws every store, library and event picture from the game's title screen. `make/icons.mjs` and then `make/icons.py` make the icons. `make/trailer/` keeps the scripts for the trailer: its cut list, its music and the recorder. They are kept for reference and need their paths set before they will run elsewhere.
