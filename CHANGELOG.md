# Changelog

## 1.6.2

- New account name: the author is now called noekk-werft on GitHub, and the coffee link has moved. No change in behavior.

## 1.6.1

- Code cleanup for the automated review: the layout worker calls its timers through the worker scope. No change in behavior.

## 1.6.0

- The layout now runs in a background worker. Large vaults no longer stall the graph while the stars settle: camera, hover and effects stay smooth from the first second, and the layout keeps settling at full speed even when the frame rate is low. If the worker cannot start, the layout runs as before.
- Keyboard flight: W A S D to move, Q and E for down and up, Shift for triple speed. F flies to the selected note, R returns to the overview. Keys only act while the graph tab is active and no text field has focus.
- Search syntax: `path:Daily/`, `file:Index`, `-` to exclude (`-path:Archive`), `"exact phrase"`, several terms must all match. The search shows the number of matches, and **Matches only** hides everything else.
- Legend switches to hide orphan notes and dark matter (links to notes that do not exist yet).

## 1.5.1

- The "Folder colors" setting now explains that colors picked in the legend take precedence, and how to reset them. README has a new "Folder colors" section on the order of precedence.

## 1.5.0

- New setting "Folder colors": one line per folder (`Projects = #ff8800`), stored in the plugin's `data.json`, so colors sync with your vault and can be set up in advance. An entry also covers its subfolders, the most specific one wins. Colors picked in the legend still take precedence, and the palette fills in the rest.
- New button "Import colors from Obsidian's graph": copies the core graph's color groups that use a `path:` query, so the 3D graph can match your existing color groups. (#1, thanks @Arraazzii)

## 1.4.1

- Code cleanup: fixed two type warnings in the alias title lookup. No change in behavior.

## 1.4.0

- New setting "Folder depth" (default 1 = previous behavior). It sets which folder level drives folder colors, the legend, the nebulae and the Groups force. With depth 2, notes are grouped by their second-level folder, which helps vaults whose top level holds only a few container folders. Subfolder star clusters start below the chosen depth. (#1)

## 1.3.0

- Groups button: gently pulls the notes toward their top-level folder, so each folder forms its own cloud. Links between different folders hold only loosely while it is on. Together with Expansion, older folders sit further out and fresher ones further in. The state is remembered with the view.
- Notes can show their first frontmatter alias instead of the file name (new setting "Alias as title", on by default). Without an alias the file name is used. Search matches both.
- The search list now scrolls and holds up to 80 results. A new setting sets how many rows are visible before it scrolls.

## 1.2.0

- Real night sky as background: bright stars with their true colors, the Milky Way band, Andromeda and the Magellanic Clouds. Constellation lines with their names can be switched on in the settings. The Milky Way has a warm bright core and dark dust lanes.

## 1.1.0

- The settings page now uses the declarative settings API of Obsidian 1.13, so the settings show up in the Obsidian settings search. This raises the minimum Obsidian version to 1.13.0. Older versions stay on 1.0.3.

## 1.0.3

- Cleaner code for the automated review: typed forces and no `any` in the layout code, fewer unnecessary type assertions, promises handled explicitly in the settings.
- Release files are now built by a GitHub Actions workflow and carry an artifact attestation, so everyone can verify that they come from this repository.

## 1.0.2

- Fixes from the automated review: minimum Obsidian version is now 1.8.7 (revealLeaf, local storage API), the graph view is no longer detached when the plugin unloads, the settings heading uses the Setting API, inline styles replaced by CSS classes, and smaller code cleanups.
- The remembered view state is now stored with the Obsidian local storage API.

## 1.0.1

- The plugin id is now `stellar-graph` to follow the manifest rules (lowercase letters and hyphens only). Folder name for manual installs: `stellar-graph`.

## 1.0.0

First public version.

- 3D galaxy view of the vault graph with glow, star dust, folder nebulae, comets along links and shooting stars
- Search, fly-to, focus mode, hover cards, minimap, clickable legend with custom folder colors
- Time travel (by creation order), age colors, expansion layout, rotating spiral with tilt and spin sliders
- Route between two notes, tag constellations, cinema mode, photo and video recording
- Dark matter (links to missing notes), moons (open tasks), planets (attachments), black holes with gravitational lensing
- Live updates, remembered view, settings page, English and German interface
- Optional ambient sound, performance mode and automatic throttling
