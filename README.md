# Stellar Graph 3D

A 3D graph view for [Obsidian](https://obsidian.md) that looks like a galaxy. Notes are stars, links are comets' paths, folders are nebulae.

<a href="https://buymeacoffee.com/noekkwerft"><img src="docs/buy-me-a-coffee.svg" alt="Buy me a coffee" width="200"></a>

![A vault as a galaxy: folders are colored star clusters, hubs are bright cores](docs/hero.jpg)

Time travel: watch the vault grow note by note, from the first note to today.

![Time travel through a vault of 2,600 notes](docs/timelapse.gif)

The biggest hubs turn into black holes with an accretion disk and gravitational lensing. Folders appear as nebulae in their own colors.

![A vault of 780 notes with three black holes](docs/black-holes.jpg)

Galaxy mode (expansion layout with age colors): the oldest notes sit outside in red, the freshest ones glow in the core.

![Expansion layout with age colors](docs/galaxy-mode.jpg)

![The real night sky behind the galaxy, with constellation names](docs/night-sky.jpg)

*All images show a fictional demo vault.*

## Features

**Look**
- Glowing stars sized by link count, star dust, folder nebulae that clear when you zoom in
- Comets running along links, shooting stars, black holes with an accretion disk and gravitational lensing for the biggest hubs
- Recently edited notes pulse, unlinked notes drift on the outer rim
- A real night sky in the background: about 2,000 of the brightest stars with their true colors, our Milky Way, the Andromeda galaxy and the Magellanic Clouds, optionally with constellation lines

**Navigation**
- Search with fly-to, focus mode, hover cards with a preview, minimap
- Search syntax: `path:Daily/`, `file:Index`, `-path:Archive` to exclude, `"exact phrase"`; **Matches only** hides the rest
- Keyboard flight: W A S D, Q/E for down/up, Shift for speed, F flies to the selected note, R back to the overview
- Legend switches to hide orphan notes and dark matter
- Clickable legend: filter folders, pick your own folder colors
- Folder colors from the settings (`Projects = #ff8800`), or imported from the color groups of Obsidian's own graph
- Route: shortest link path between two notes
- Constellations: type `#tag` in the search to draw a tag as a constellation
- Cinema mode: an automatic camera tour without any controls

**Time and shape**
- Time travel: watch your vault grow note by note, with adjustable speed
- Age colors (fresh = blue-white, dusty = red) and an expansion layout (oldest notes outside, freshest in the core)
- Spiral mode: flattens the graph into a rotating spiral galaxy with tilt and spin sliders

**Living vault**
- Live updates: new notes appear as new stars, edits flash, deleted notes fade out in a small supernova
- Dark matter: links to notes that do not exist yet appear as violet ghost points. Click one to create the note
- Moons: open tasks (`- [ ]`) orbit their note. Planets: linked attachments such as images and PDFs
- Photo (PNG) and video (WebM) capture, including a one-click time travel timelapse
- Optional soft ambient sound

Click a button's tooltip or press `?` in the graph for a quick guide.

## Installation

Stellar Graph 3D is available in Obsidian's community plugin list ([plugin page](https://community.obsidian.md/plugins/stellar-graph)):

1. Open *Settings → Community plugins* and turn off *Restricted mode* if it is still on.
2. Click **Browse**, search for **Stellar Graph** and click **Install**.
3. Click **Enable**.
4. Open the graph from the ribbon icon or the command **Open 3D graph**.

Updates arrive through Obsidian's normal plugin updates.

### Manual installation

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/noekk-werft/stellar-graph-3d/releases/latest).
2. Put them in `<your vault>/.obsidian/plugins/stellar-graph/`.
3. Reload Obsidian and enable **Stellar Graph 3D** under *Settings → Community plugins*.

Desktop only (it needs WebGL).

## Compatibility

Developed and tested on **Windows** with the Obsidian desktop app. **macOS and Linux have not been tested yet.** The plugin only uses standard web technology (WebGL, the Canvas API and the Obsidian plugin API), so it should work there, but I cannot promise it. Photo and video capture and the optional sound rely on browser features of Obsidian's Electron runtime and may behave differently on other systems. If something does not work on your system, please open an issue and mention your operating system and Obsidian version.

Not supported: Obsidian mobile.

The ⚙ button in the graph uses an internal Obsidian function to open the settings. If a future Obsidian version changes it, open the settings the usual way (*Settings → Community plugins → Stellar Graph 3D*).

## Settings

Language, start view, spin direction, color palette (including a color-blind safe one), folder colors (with import from the core graph's `path:` color groups), age measure, hidden folders, pulse period, glow, nebula opacity, comet count, black hole threshold, time travel duration, and switches for the extra effects, performance mode, automatic throttling, a dense bright core for expansion layout and sound. The ⚙ button in the graph opens them directly.

### Folder colors

Each folder's color comes from the first of these that has one:

1. **A color picked in the legend** (click the dot next to a folder). It is saved with the view on this device only.
2. **The "Folder colors" setting**: one line per folder, e.g. `Projects = #ff8800`. An entry also covers its subfolders, the most specific one wins. It is stored in `data.json` and syncs with your vault. *Import colors from Obsidian's graph* fills it from the core graph's color groups that use a `path:` query.
3. **The color palette**, for every folder without a color from 1 or 2.

> **Setting doesn't seem to apply?** A color picked earlier in the legend wins over the setting. Click **Reset colors** at the top of the legend to drop those picks, then the colors from the settings show.

## Performance

Everything runs locally in your vault. Vaults with a few thousand notes run smoothly on a desktop GPU (a fictional test vault with about 2,600 notes stayed above 60 frames per second, one with about 4,800 notes above 35). The layout runs in a background worker, so even while a large vault settles the graph stays responsive. On slower machines turn on *Performance mode*, or leave *Throttle effects automatically* on: the plugin lowers its effects when the frame rate stays low. *Show frame rate* in the settings displays the current numbers.

## Privacy

Stellar Graph 3D makes no network requests and collects no data. It stores your view (camera, selected folders, colors) in the app's local storage and your settings in the plugin's `data.json`. Photos and videos are saved to your Downloads folder only when you press the buttons.

## Development

```bash
npm install
npm run build        # writes main.js into the project folder
# optional: copy into a vault after each build
STELLAR_GRAPH_VAULT="/path/to/vault" npm run dev
```

Built with TypeScript, [three.js](https://threejs.org) and [d3-force-3d](https://github.com/vasturiano/d3-force-3d).

## Support

Stellar Graph 3D is free and open source. If it makes exploring your notes more fun, you can [buy me a coffee](https://buymeacoffee.com/noekkwerft). Thank you!

## Credits and licenses

- three.js, MIT License
- d3-force-3d, MIT License
- Star positions and constellation lines come from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause), based on the Hipparcos and Yale Bright Star catalogues
- This plugin was created with the help of an AI assistant (Claude by Anthropic) and directed and tested by a human author.

Released under the [MIT License](LICENSE).
