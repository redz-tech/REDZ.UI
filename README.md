# REDZ.UI

The interface library of the REDZ products: plain CSS and small JavaScript on the browser platform - no framework, no
build step.

**Status:** 0.63.1 (2026-12-29) - see [Releases](#releases). Three demo screens in `reference/demo/` -
a list, a resource page and a settings form - show it in light and dark themes, left-to-right and right-to-left.

**Site:** [redz-tech.github.io/REDZ.UI](https://redz-tech.github.io/REDZ.UI/) - documentation and the demo screens of
the latest release at the root, of the main branch under `next/`, and of every release from 0.17.0 under its version.

**Why:** [why our own library instead of Bootstrap 5.3 or 6](docs/why.md) · [по-русски](docs/why.ru.md).

## What it is
- Tokens, a reset, cascade layers, components and utilities with Bootstrap 5's names, written as plain CSS files. The
  utilities are generated from one vocabulary file (`tools/vocabulary.json`, `php tools/build.php`) and committed, so
  nothing is built where the library is used.
- Behavior of the widgets that the platform does not give by itself - menus and tabs by keyboard, notices, a
  confirmation, busy buttons, a dialog closed by a click outside it - as small JavaScript modules that attach by
  delegation (see [Scripts](#scripts)).
- Two files a project serves, made by our own PHP tool (`tools/min.php`) and committed: `dist/css/redz-ui.min.css`, the
  stylesheets in one, squeezed, and `dist/js/redz-ui.min.js`, the modules as one ES module with short local names; each
  package's files beside them, `dist/css/redz-ui-charts.min.css` and the rest. `dist/` is the folder a project receives,
  as it is. Each pass proves its result, the probes run what `dist/` holds in every engine, and `css/`, `js/` and the
  packages' folders stay in the repository to read.
- Light, dark and system themes; left-to-right and right-to-left from one stylesheet; WCAG 2.2 AA in both themes.
- Documentation with a page per component, and every component in every state on one page, `docs/all.html` - the
  fixture checked in real engines, with its Arabic twin (see [Documentation](#documentation)).
- Two agent skills in `skills/`: building screens with REDZ.UI, and moving a project from Bootstrap 5.3 with a scan
  and a map of every Bootstrap class (see [Skills](#skills)).
- Budgets held on every commit: the stylesheet at most 43 KB and the script 75 KB, gzipped - the two files a project
  serves.

## How it reads
One rule for every class:
- A component, its variant, its size and its parts are one class each: `btn btn-primary btn-sm`, `card-header`.
  Bootstrap 5's names, and Bootstrap 6's where it moved onto the platform (`dialog`, `drawer`, `menu`, `check`,
  `switch`).
- A utility is `property-value`, with Bootstrap 5's names: `d-flex`, `justify-content-between`, `text-muted`.
- A condition is a prefix: `md:cols-2`, `touch:d-none`, `print:d-none`. A width prefix measures the region the element
  sits in - a column, a dialog, a card - not the window; a page without the shell marks its own with the class `region`.
- The number is the value: `p-16` is 16 px, `rounded-8` is 8 px, `w-50` is 50 %, `cols-3` is three columns.
- The parent sets the grid: `grid md:cols-2 gap-16`; a child spans with `span-full` or `lg:span-8`.
- A state is an HTML attribute: `aria-current`, `aria-pressed`, `disabled`, `[open]`. A button opens a dialog with the
  browser's own command: `commandfor="edit" command="show-modal"`.
- Tokens are `--redz-` plus the same words: `--redz-text-muted`, `--redz-space-16`.

## Icons
[Bootstrap Icons](https://icons.getbootstrap.com/) 1.13.2, one SVG file per icon in `icons/`, under their own class
names. `css/icons.min.css` delivers each icon as a CSS mask over its file, so an icon takes the color of the text around it
and needs no font, no JavaScript and no build. They are a pack of their own, released apart under the tag `icons-1.13.2`:
a project keeps it in a folder of its own, and a new release of the library leaves it alone.

```html
<link rel="stylesheet" href="redz-ui/css/redz-ui.min.css">
<link rel="stylesheet" href="redz-ui-icons/css/icons.min.css">

<i class="bi bi-pencil" aria-hidden="true"></i>
```

Such an icon follows the system colors in forced-colors mode and prints, from your own server or from a CDN that sends
`Access-Control-Allow-Origin` on `.svg`: a browser fetches a mask in CORS mode, and without that header every icon is blank.

## Scripts
One file beside the stylesheet carries them all - `js/redz-ui.min.js`, the modules of `js/index.js` as one; each
attaches by delegation on `document`, so nothing is set up per element and markup added later works the same:

```html
<script type="module" src="js/redz-ui.min.js"></script>
<script type="application/json" id="redz-ui-text">{"close": "Close", "confirm.ok": "OK", "confirm.cancel": "Cancel", "confirm.phrase": "Type “{phrase}” to confirm", "busy": "Loading…", "remove": "Remove {label}", "found.one": "{count} result", "found.other": "{count} results", "create": "Create “{label}”", "strength.short": "Too short", "strength.fair": "Fair", "strength.good": "Good", "strength.strong": "Strong", "moved": "Moved to {position} of {count}", "moved.into": "Moved to {list}, {position} of {count}", "more": "More", "breadcrumb.more": "Show the levels in between", "handoff.copied": "Link copied: open your browser and paste it", "toast.more.one": "{count} more", "toast.more.other": "{count} more", "toast.fewer": "Show fewer", "toast.close_all": "Close all", "slide": "{position} of {count}", "file.type": "{name} is not a kind of file this takes", "file.size": "{name} is larger than {size}"}</script>
```

- **Menus** (`role="menu"` on a `popover` opened by its button): the arrow keys move through the items, Home and End go
  to the ends, a letter to the next item it starts; Tab and Escape close the menu; the down and up arrows on its
  button open it on the first or the last item (`js/menu.js`).
- **Tabs** (`role="tablist"`): the arrow keys select the next tab and show its panel - mirrored right to left - Home
  and End the first and the last; only the selected tab takes Tab. With `data-activation="manual"` - panels that load
  from the server - the keys move the focus only, and Enter or Space selects. Before a person's choice selects a tab,
  the tablist fires the cancelable `redz:select` (`tab`, `from`), which a page answers to ask first (`js/tabs.js`).
- **Nav overflow** (`nav-overflow` around a nav): the links that do not fit the wrapper's own box hide from the end
  into a "More" menu after the nav, the current link and `nav-overflow-keep` ones staying in the row; a plain click on
  an item clicks the hidden link itself; a link that opens a menu folds as a group of its items. It watches the
  wrapper's size and the nav's links, and takes up a wrapper added later (`js/nav-overflow.js`).
- **Scrolling navs:** a nav or a tab list wider than its box scrolls, the edge it goes on past fades (`data-more`:
  start, end), and its current item is scrolled into its view when it loads (`js/nav-scroll.js`).
- **Navbars** (`navbar` with a `navbar-toggler` and a `<nav class="drawer" popover>`): below its `navbar-expand` width
  the toggler opens the links as a panel, which closes when a link in it is followed, when the focus leaves it for the
  page and when the header grows wide enough for its row (`js/navbar.js`).
- **Regions:** a button with `command="--toggle"` opens and closes the element its `aria-controls` names, closed as
  `hidden="until-found"`, so the browser's find in page still reaches its words and opens it; every button for the
  region says the state in `aria-expanded` (`js/toggle.js`); a table's row closes as plain `hidden`. It takes no
  `commandfor`, which WebKit would expose as collapsed whatever `aria-expanded` says. An accordion needs no script: it
  is `<details name>`.
- **Carousels:** the slides of a `carousel-inner` scroll and snap by the browser; buttons with `command="--prev"` or
  `"--next"` and `aria-controls` move a slide round the ends, an empty `carousel-indicators` fills with a button per
  slide, and `command="--play"` plays them while pressed - never for less motion, paused on hover and focus; a slide a
  person moves to is told politely (`js/carousel.js`).
- **The folded rail:** a header button with `command="--fold"` and `aria-controls` naming `app-sidebar` folds it into
  a rail of icons on a wide window and back (`aria-pressed`, `data-folded`); `redz:fold` tells the page, which keeps the
  choice (`js/fold.js`).
- **Groups of the side navigation:** `<details class="app-group">` with its `<summary class="app-section">` opens and
  closes, printed by the server as the person left it; the group of the current page opens as the page loads, a
  person's open or close is told in `redz:group` (`detail.open`), and the rail opens every group while folded.
  `data-scroll="keep"` or `"current"` on `app-sidebar` places it as a page loads: where this tab left it, or at the
  current link (`js/app-sidebar.js`).
- **Changing pages:** the header and the side navigation stand still while the rest cross-fades, where the browser has
  cross-document view transitions. `data-transition` on `<html>` is `fade`, the default, `instant`, `busy` - the main
  column under the busy overlay while the next page comes, where the browser has the Navigation API - or `none`
  (`js/transition.js`). `js/floor.min.js`, first in the head, opts the page in before its stylesheet comes, so a first
  visit changes the same way (`js/transition-head.js`).
- **A white label:** `data-brand` derives the primary tone of one colour, also on a region set after load; `REDZ.ui.brand(colour)`
  answers what it paints in each theme - the tone, the words on it, the links, the focus ring and the ground, with their
  contrast ratios - for a settings screen that lets a person choose the colour.
- **Notices:** `REDZ.ui.toast({title, text, tone, action, persistent, group})` shows a toast in the live regions of
  `.toast-container` - `role="status"`, `role="alert"` for `danger` - or in an open modal dialog's own. Success and info
  leave after 8 seconds unless the pointer or the focus rests on them; an error and a notice with an action stay until
  closed. A stack shows three - the newest, errors first, the focused one always - and folds the rest behind its bar,
  `toast-bar`, whose buttons open the whole stack (texts `toast.more`, `toast.fewer`) and close every toast
  (`toast.close_all`); a toast of a `group` takes the place of its group's toast before it (`js/toast.js`).
- **Confirmation:** `await REDZ.ui.confirm({title, text, note, sections, ok, cancel, tone, phrase})` asks in a modal
  alert dialog and answers `true` or `false`; the focus starts on cancel. A `note` in a tone and `sections` - a title
  over a list, such as what goes and what stays - say what a deletion takes with it, all of it text. With a `phrase`
  the person types it first: the confirming button waits for it and the focus starts in its field (`js/confirm.js`).
- **Busy:** `REDZ.ui.busy(element, promise)` marks the element `aria-busy` until the promise settles. A button is also
  `aria-disabled`, which keeps its focus and swallows its clicks - as on every button, check, radio or switch so
  marked; its leading icon turns into a spinner, and `data-busy` gives the words it shows and says while it waits. A
  region - a card, its body, a dialog's or a drawer's body, any `region` - turns `inert` under an overlay that
  shows after 400 ms and stays at least 400 ms; once it shows, one polite message says so, and a focus the region
  dropped comes back to the same element or its namesake in the new content (`js/busy.js`).
- **Dialogs:** `closedby="any"` closes a modal dialog by a click outside it; a modal dialog locks the page's scroll by
  CSS alone (`js/dialog.js` stands in for `closedby` where the browser lacks it).
- **Comboboxes** (a search field `role="combobox"` controlling a `listbox`): typing filters the list - case and accents
  aside, every word found, the best first - the arrow keys move the active option while the focus stays in the field,
  Enter takes it, and once the typing pauses that option is said politely, or the count when nothing is found. In a form, a `combobox-toggle` button shows the value and opens
  the panel, and the value lives in hidden fields named by the list's `data-name`; a page that searches its server
  cancels `redz:search` and puts the options in. A list with `data-create` offers “Create …” for words no option has:
  the new label goes into the hidden field `data-create` names, or the page makes it through `redz:create`. The
  command palette is the same search in a `<dialog>`, its options links and buttons (`js/combobox.js`).
- **Chips for typed values:** a `chip-input` box draws the values of its hidden field as chips before its entry, a
  `form-ghost` of any type; Enter, the separator or a `command="--add"` button takes the entry by its own rules, a value
  held already or past `data-chips-max` is refused under the box, words left in the entry are taken as the person leaves
  it or saves - `REDZ.ui.settle(form)` for a page's own save -, `data-chips-order` sorts them, and each chip's remove
  button takes Delete and Backspace - Backspace in the entry never removes a chip (`js/chip-input.js`).
- **Inline edit:** a button with `command="--edit"` opens a form of class `inline-edit-form` in place of the value it
  names, or as a popover beside the button; Enter saves, Escape puts the field back. Its submit fires `redz:save`,
  which a page that saves answers with a promise: the Save button is busy, a refusal's words show as the field's error
  (`js/inline-edit.js`).
- **Tracked forms:** `data-track` on a form marks what changed since it loaded, on the field, its tab and a save bar
  the library builds from the page's texts; Save fires `redz:save` with the changed fields and the values the person
  saw, a refusal marks the fields it names - a conflict offers Keep mine and Take saved, a hidden value is marked on the
  page's own group that writes it, and what no field shows is said by the bar -, Discard offers Undo, and leaving with
  changes asks first. `REDZ.ui.track` saves, discards and reads them from code; the passport's
  `contracts.track` names what a page's probes may rely on (`js/track.js`).
- **Redrawn regions:** `REDZ.ui.swap(region, source)` puts new content - nodes or a `TrustedHTML`, never a string -
  into a region once no open menu, dialog, changed tracked form or composition in what it replaces holds it, nor a
  press that waits for its click, and carries the person's filter, search, sort, selection, tab, open parts, scroll and
  focus over by id; parts the server sent unchanged stay alive (`js/swap.js`).
- **Passwords:** a button with `command="--reveal"` shows a password field's text and hides it again, `aria-pressed`
  saying which; elements with `data-strength` naming the field show its level as it is typed - by its length and its
  kinds of characters - a meter at once, the words after a pause (`js/password.js`).
- **Trees:** a list of class `tree` opens its groups by `--toggle` buttons; a group with `data-lazy` asks the page for
  its items by `redz:load` on its first opening, and `--expand-all` / `--collapse-all` open and close a whole tree
  (`js/tree.js`).
- **Reordering:** a list, a table's `tbody`, a grid or a tree with `data-reorder` moves its items by a `drag-handle` -
  a button opening the list's menu of moves (up, down, first, last; in and out in a tree) - or by the pointer dragging
  it, down a column or, in a grid or a row, before or after the item under the pointer; the move is said, then
  `redz:move` lets the page save it or refuse it, which undoes it, and hidden fields hold the order (`js/reorder.js`).
  Lists with one `data-reorder-group` are a board: an item is dragged from list to list, an empty one included, or
  moved by the menu's `data-move="to"`.
- **PIN pads:** a `pin` around one numeric password field draws its dots and a keypad whose keys never take the focus;
  when the PIN is whole it asks the page in `redz:pin` and is busy while the page checks, a wrong one cleared and
  marked; left alone it submits its form (`js/pin.js`).
- **Cooldowns:** a button with `data-cooldown="N"` waits N seconds, `aria-disabled`, the seconds left after its words,
  then wakes; setting the attribute again starts it again (`js/cooldown.js`).
- **Views:** buttons with `command="--view"`, `aria-controls` and a `value` put the value in the list's `data-view` -
  tiles or rows - press the one that shows and tell the page in `redz:view`, which keeps the choice (`js/view.js`).
- **Highlights:** elements that share a `data-highlight` key light together on hover and focus - a chart's lane and its
  row in a table (`js/highlight.js`).
- **Uploads:** an `upload` takes files chosen, dropped on its `upload-zone` or pasted, checks each against `accept` and
  `data-max-size`, gives each a row from the page's `<template>` and sends each by `redz:files`, with its own progress
  and its own error; an input without `multiple` holds one file, a new one taking the place of the last;
  `upload-thumbs` shows images as thumbnails, `data-max-files` caps the count, and a page may answer with a prepared
  file that the form then sends (`js/upload.js`).
- **The page's answers:** a moment only the page can carry out is a cancelable `redz:*` event on the widget; the page
  that takes it calls `event.preventDefault()` and `event.detail.respondWith(promise)`, and the widget waits for the
  promise (`js/answer.js`).
- **Shortcuts:** a button or link whose `aria-keyshortcuts` names a combination with Control, Meta or Alt is pressed by
  it - `Meta+K Control+K` answers ⌘K on Apple's systems and Ctrl K elsewhere (`js/shortcuts.js`).
- **Scrollspy:** in a nav or list group with `data-scrollspy`, the link to the section in view says so in
  `aria-current="location"` (`js/scrollspy.js`).
- **Tooltips from titles:** inside an element with `data-tooltips` (`<html>` for the whole page) an element's own
  `title` shows as the library's tooltip after a short hover and on a keyboard's focus; Escape hides it, and the
  browser's own is held back meanwhile (`js/tooltips.js`).

The library has no words of its own: every word it shows comes from the caller or from the page's island
`#redz-ui-text`, and a missing one is named in the console.

**Types for an editor.** `js/redz-ui.d.ts` beside the script declares `REDZ.ui` - each call with its options and its
answer - and every `redz:*` event with its `detail`, as `document`, `window` and an element hear it; the editor's and
the QR codes', the QR scanner's and the crop's packages have theirs, `js/redz-ui-editor.d.ts`, `js/redz-ui-qr.d.ts`,
`js/redz-ui-qr-scan.d.ts` and `js/redz-ui-crop.d.ts`. A browser never loads them and a
project needs no TypeScript: PhpStorm and VS Code read a declaration file in the project as it is and type what a plain
script writes - `await REDZ.ui.confirm(...)` is a boolean, `REDZ` and `window.REDZ` alike. VS Code types a listener's
event from the event's name; PhpStorm reads it from the listener's annotation,
`/** @param {RedzEventMap['redz:save']} event */`, so the names `RedzEventMap` and `RedzSaveDetail` stay. Each is a global
script with no import or export: a project gives `REDZ` and `REDZ.ui` its own members in a file of its own by declaring
`interface Redz` or `interface RedzUi` again. The build holds them to the scripts: every member `js/index.js` and a
package put in `REDZ.ui`, and every event a script fires, is declared, and the options a call reads by name in its own
signature are the ones typed for it.

## The editor

A package of the release, linked apart: `css/redz-ui-editor.min.css` and the module `js/redz-ui-editor.min.js`,
built from `editor/` as the main two are from `css/` and `js/`. The module sets
`REDZ.ui.editor(host, {value, ids, rights, placeholder, lang, dir, styles, scripts, sites, languages, source, facts, onFact,
ai, onBatch, person, blocks, images, embed, grid, onChange, onReady})` and answers `getHTML()`, `setHTML(html)`, `setRights(rights)`, `focus()`, `destroy()`. It
edits REDZ.UI markup only: prose in place, and every other top element a block with a stable id, closed to the browser, its
words fields. What can be changed on an element comes from the catalog, `tools/catalog.json`, also the passport's
`editor.catalog`, which the build holds against the stylesheets, so nobody needs HTML; an expert may have it, under a
right. A price or a date is a live fact, `<data value>`, written once. The AI is the host's, `options.ai`, no key is ever in a
page: a suggestion is drawn word by word and taken or left, what it writes passes through the catalog, and a translation
stands beside its source, row by row, so only the block that changed goes stale. Rights only hide controls: the server decides on every save. The text lives in a frame whose own
Content-Security-Policy runs no script, and every value is parsed inert and cleaned, so nothing in a stored body or on
the clipboard runs. On a page that requires Trusted Types it makes one policy, `redz-editor`, which the page names in its
`trusted-types` directive; no other package needs one. Its words are the island's `editor.*` texts, which the passport's `editor.texts` lists apart from the
library's, those that take a count in `editor.plurals`; its soft ceilings are 70 KB of script and 8 KB of styles, gzipped.

## Charts, calendars, document frames, the document window, the media library, QR codes, the QR scanner and the crop

Eight more packages, linked on the screens that show them, listed in the passport's `packages` - each built into
`dist/` from its folder, `charts/`, `calendar/`, `frame/`, `document/`, `media/`, `qr/` and `crop/`, which stay to read:
- `css/redz-ui-charts.min.css` and the module `js/redz-ui-charts.min.js` - a chart is the table of its numbers
  drawn by CSS: columns stacked by day (`chart`), a row's sparkline of runs (`spark`), a board of lanes over a time
  window (`lanes`). The numbers are `data-v`, `data-at`, `data-from`, `data-to`, `data-median` and `data-now`, shares
  from 0 to 1, which the module hands to the stylesheet through the CSSOM - a strict CSP that refuses `style`
  attributes allows it - and a chart table keeps its table roles for screen readers.
- `css/redz-ui-calendar.min.css` - a month of days (`calendar`) and days across things (`schedule`), which need no
  script; with the module `js/redz-ui-calendar.min.js`, picking dates: a field over `input type="date"` that opens its
  months, or is typed in the page's pattern (`date-input`), a day and its time over `input type="datetime-local"`, and
  months to pick a day, a period or several days from (`date-pick`), by the page's regional settings - its patterns of
  the date and the time, first day of the week, Buddhist or Gregorian year and zone - and the box's rules of the days
  that can be picked.
- `css/redz-ui-frame.min.css` and the module `js/redz-ui-frame.min.js` - a document of the site's own, a letter or an
  invoice, shown whole on a tray (`frame` around a same-origin `iframe`): `data-width` pixels wide or `fill`, as tall as
  the document as it loads and grows, scaled down where the room is narrower; a btn-group of radios switches its width.
- `css/redz-ui-document.min.css` and the module `js/redz-ui-document.min.js` - a PDF opened over the page, never in
  place of it: a link with `data-document`, the address of the server's door that answers its pages as pictures
  (`{name, pages: [{src, width, height}], total}`), and `data-document-pdf`, the PDF's address, its `href` the
  document's own page. The pages in a column, zoomed by buttons and fingers; Share hands the page in view or all pages
  as pictures, or the PDF, to the device's share sheet, and downloads them where it has none; Download and Print end
  where the device can take them - through the share sheet in an app on an iPhone's Home Screen, where a link to a file
  has no way back and `print()` may do nothing; on a computer Print prints the PDF itself from a frame, at its own size;
  a door that draws several formats (`format`, `formats: [{format, door, pdf}]`, a page's `mm`) gets a strip of paper
  sizes and turns, and a choice fires `redz:document-format` on the link; the device's Back closes the window. A press made before the script is
  alive is held from the head (`js/hold-head.js`, in `js/floor.min.js`) and opens the same window. A link with
  `data-document-only="app"` - an uploaded file with no pages drawn - opens the window only inside an app, on an
  iPhone's Home Screen or in an Android app's WebView; a browser opens it as written, `target="_blank"` included. The window GETs
  only what the link declares, of the same origin.
- `css/redz-ui-media.min.css` - a folder of images as tiles or rows (`media-grid`, `media-tile`); its view switch is
  `--view` and its reordering `data-reorder`, both in the main script.
- the module `js/redz-ui-qr.min.js` - draws the QR code of a text into a `qr` tile as one SVG path: `data-qr` in the
  markup, or `REDZ.ui.qr(element, text)` for a text such as a secret that should sit in no attribute.
- `css/redz-ui-qr-scan.min.css` and the module `js/redz-ui-qr-scan.min.js`, also from `qr/` - a QR code read by the
  device's camera: an empty `<div class="qr-scan">` shows the picture with a frame, and a code read fires `redz:scan`
  (`{text, from}`) on it, which the page cancels for a code it does not take. The camera starts in view - by itself
  where it is already allowed, else on a press - and stops out of view; the back camera first, or the front one by
  `data-qr-scan="front"`, a person's switch kept on the device; a flashlight and a slight zoom where the camera has
  them; a photo where the camera is refused, missing or busy, each said with its way out. The browser's
  `BarcodeDetector` reads where it reads QR codes, the library's own reader elsewhere - in Safari, on every iPhone and
  iPad, in Firefox -, and `REDZ.ui.qrRead(image)` reads a picture. Nothing leaves the device.
- `css/redz-ui-message.min.css` and the module `js/redz-ui-message.min.js` - a translator's field for one ICU message:
  a `message-input` box holds the textarea of the message in its target language (`lang`, `dir`) and names the source
  in `data-message-source`. A field for each whole sentence - each plural category of the target language by
  `Intl.PluralRules`, labelled with its numbers, each `=N`, each select case -, the source's sentence over it, values,
  `#` and paired tags (`data-message-tags`) as marks inserted by buttons, a preview at a number of each form. The
  textarea stays the truth: the whole message goes back into it only after an edit, each switch as it was spaced, an
  empty form left out; a text it does not read opens as it is and is never rewritten. Warnings never stop a save;
  `data-message-strict` makes the language's forms, values, tags and cases errors.
- `css/redz-ui-translation.min.css` and the module `js/redz-ui-translation.min.js` - the translation mode: a person who
  may edit the product's words clicks a text on any screen and gets the editor of its string. The server wraps each
  string it reads in characters of no width and lists what it read in `<script type="application/json"
  data-translation>`; the script takes the marks out, lights the text a click would open, asks the page for its editor
  by `redz:translate` and shows it in a dialog, lists the strings of the screen in a panel, and puts a saved text in its
  places by `REDZ.ui.translation.saved(key, renew)`. The keyboard acts as always, and "Press" in the dialog does what
  the press would have done. Linked by the page only while the mode is on.
- `css/redz-ui-crop.min.css` and the module `js/redz-ui-crop.min.js` - a photo framed in the browser before it is
  sent: a paper straightened from four corners, an avatar under a circle, a photo in a frame of a ratio;
  `data-crop`, `data-crop="avatar"` or `data-crop="photo"` on an `input type="file"`, or `REDZ.ui.crop(file, options)`;
  an `upload` whose input has `data-crop` frames each file before it takes it, and an SVG logo is drawn sharp.

Their budgets, gzipped: charts 3 KB of styles and 2 KB of script, the calendar 4 KB of styles and 14 KB of script, the
frame 1 KB of each, the document window 2 KB of styles and 8 KB of script, the media library 2 KB, QR codes 4 KB of
script, the QR scanner 2 KB of styles and 12 KB of script, the message editor 2 KB of styles and 10 KB of script, the translation mode 1 KB of styles and 8 KB of script, the crop 2 KB of styles and 11 KB of script, the sign-in 2 KB of styles and 8 KB of script, the proof 2 KB of
script.

A page may leave the calendar, the frame, the document window, the charts, the QR codes, the QR scanner, the message
editor and the media library to the main script instead:
`data-packages` on `<html>` names the release's folder, `data-NAME-src` and `data-NAME-href` one package's files, and
the script links a package the first time its markup is on the page, the stylesheet first - never on a page without
it, never a second copy, and nothing the page did not name. Markup shown at the first paint is better linked by the
page: on demand it is drawn without its package for the moment the package takes. A package's stylesheet that comes
after the page's first style - linked on demand, or by the page inside its body - restyles the whole page, as its
rules are in a cascade layer: on a page of 11,000 elements 130 ms in WebKit and 39 ms in Chrome each. A page known to
hold a package links its stylesheet in `<head>`, and the script links it no second time.

## Sign-in

The browser's side of a sign-in, for REDZ.ID and any product that signs people in: the page fetches every option,
ticket and task and posts every answer, as the library holds no network code and no words.
- the module `js/redz-ui-signin.min.js`, linked after the main script, from `signin/` - `REDZ.ui.passkey`: `probe()`
  (passkeys here, the device's own authenticator, the field hint, the quiet creation, the Signal API, the app whose
  browser it is, and the verdict), `create` and `get` by the WebAuthn Level 3 JSON forms (read by the browser where it
  can, by the library where not; the answer exactly `credential.toJSON()`'s, built member by member where a password
  manager's credential breaks it), `autofill` (the field hint, standing aside for an explicit call), `upgrade` (the quiet
  creation after a password) and `signal`; each answers `{ok: true, response}` or `{ok: false, code, name}` - the codes
  `unsupported`, `in_app`, `cancelled`, `exists`, `blocked`, `aborted`, `failed`. `[data-open-browser]` shows in an app's
  own browser - LINE, Facebook, Instagram, Telegram, WeChat and the rest by their marks, any other Android WebView, and
  one a call finds by a refusal faster than a person acts - once the page gives it a ticket by `redz:handoff`, and its
  press copies the address and leaves by the app's way. `REDZ.ui.solve(task, {worker})` runs a proof of work.
  `REDZ.ui.phoneWait(box, {ask, proved, refused, keep})` draws REDZ.ID's state of a code sent to a phone into the
  page's markup - the line of the state, the call to make (on a computer a QR of its `tel:` link), the code field, the
  ways without a code, "the code did not come" - and asks the state while it waits; `REDZ.ui.away(kind, url, keep,
  {busy})` and `REDZ.ui.returned()` carry a sign-in elsewhere there and back, the pressed button busy until the page is
  gone, the return page `[data-return]` asking the page to post the service's answer by `redz:return`.
- `css/redz-ui-signin.min.css`, from `signin/` - the frame of a button that signs in at another service (`btn-service`,
  its mark `btn-service-mark`, its square with `btn-icon`): the mark at the start in a square as tall as the button, the
  page's words centred, a column one width; each service's look is the page's, by `--redz-service-*` properties, as the
  services' rules and their marks are theirs. `icon-tile-service` is the light tile of a service's mark in a row.
- the classic script `js/redz-ui-proof.min.js`, from `proof/`, the passport's `packages.proof.script` - the family's one
  proof-of-work solver, alone: no other file of the library, no markup. A worker answers `{at, task, width}` with
  `{at, found}` and ends a walk on `{at, stop: true}`; a script tag gives `solve(task, {width, signal})` in the event
  `redz:solver`. Its types are `js/redz-ui-proof.d.ts`.

Their budgets, gzipped: the sign-in package 2 KB of styles and 8 KB of script, the proof file 2 KB.

## Documentation
`docs/` on the site: getting started, layout, utilities, tokens, icons, the move from Bootstrap 5.3, and a page per
component - examples whose code is printed from the same markup, every state as a named grid, keyboard and
accessibility, the tokens the component reads and its rows of the Bootstrap map. `php tools/docs.php` writes them from
their sources in `docs/src/` inside one shell, with `docs/all.html` - every example and state of every page on one
page - the Arabic twins of that page and of the demo screens (`docs/ar.tsv`, a row for every text they show and none
other), a Markdown twin of every page, and `llms.txt` with `llms-full.txt`; `--check` holds them to their sources on
every commit. States the pointer or the keys
make - `:hover`, `:focus-visible`, `:focus` - are shown by the docs' own script, which copies those rules under
`[data-docs-state]`; the library's stylesheets carry no classes for the docs.

## Skills
Two skills in the open [Agent Skills](https://agentskills.io/) format, released with the library:
- `skills/redz-ui` - building screens: the rules, the page, and a reference per component;
- `skills/redz-ui-from-bootstrap-5` - moving a project from Bootstrap 5.3, file by file: `scripts/scan.sh` reports every
  Bootstrap class, `data-bs-*` attribute and `bootstrap.*` call left with its REDZ.UI form, and every class REDZ.UI does
  not have; the agent rewrites each file whole and scans again until nothing is left.

Both carry `assets/map.tsv` - every class of Bootstrap 5.3.9 and its REDZ.UI form, written by `php tools/map.php` from
Bootstrap's own stylesheet and `tools/map/rules.tsv` - and `assets/classes.txt`, every class of the library. Install
them with `npx skills add redz-tech/REDZ.UI`, or copy the folders into `.agents/skills/`.

## Browsers
The floor: Chrome and Edge 130+, Firefox 132+, Safari 18+ (macOS and iOS) - the browsers of autumn 2024. Bootstrap 6 set
the same floor in its first alpha and raised its own to Chrome 138, Firefox 147 and Safari 26 in the second; REDZ.UI
keeps 130, 132 and 18. What must work rests on features of the floor. Invoker commands, anchor positioning and
`closedby` are enhancements: the library writes them, and its scripts stand in below them and where an engine gets them
wrong - `js/commands.js` hands a command to the browser's own `popovertarget` or calls the dialog, `js/menu-place.js`
places a menu the engine did not put beside its button, `js/dialog.js` closes a dialog by a click outside it. Nothing is
written for older browsers.

**The floor gate.** `php tools/floor.php check` reads every stylesheet, page and script of the library and checks each
property, value, function, unit, selector, at-rule, media feature, element, attribute and script API against MDN's
[browser-compat-data](https://github.com/mdn/browser-compat-data) at those versions - on every commit and in the Check
workflow here. A block is checked only for the browsers that can apply it: `@media (forced-colors: active)` and
`@supports (…)` narrow them. A vendor form beside a property covers the browsers that need it, as
`-webkit-print-color-adjust` does for Chrome 130-135. Every exception is in `tools/floor/rules.json` with its reason,
and so is every repair of an engine bug with the first versions that fixed it: when the floor passes those versions, the
gate asks for the exception or the repair to be removed. Your own files go through the release's checker, `floor.php`
of [the tools](#tools-for-a-project), the same code the gate runs.

`floor.json` lists every name the gate knows - `property:print-color-adjust`, `value:display:grid`, `unit:dvh`,
`selector:has`, `media:forced-colors`, `attribute:button:commandfor` - with `"ok"` or its BCD key and, per browser,
what the floor lacks, and for each vendor form the browsers that take it; then the exceptions, each with its scope:
`any` for an engine's own fact, such as Safari having no forced colors, `library` where the library's own code stands
in. Its data is a pinned version of browser-compat-data in `tools/floor/bcd.tsv`, fetched and checked against its
sha512 by `php tools/floor.php refresh`.

**Checks in real engines.** `php tools/probe.php` opens the all-components page, the demo screens and the landing in
the installed Chrome, Firefox and Safari, in the floor's Chrome 130, Firefox 132 and Safari 18 in the iOS simulator, and
in Chrome 136 and Safari 26 in the simulator, whose bugs `js/menu-place.js` repairs - at 1440, 1024, 390 and 320 px,
light left-to-right and dark right-to-left, the right-to-left cells on the pages' Arabic twins. It looks for overflow,
icons without a mask, width prefixes outside a region, cut labels, `aria-busy` on live regions and errors; opens every
menu and dialog and checks where it lands; walks every menu, combobox, modal dialog and tab list by real keys - and a
dialog with `closedby` by a click outside it - against the WAI-ARIA patterns, and sends two notices; holds the docs' copies of
`:hover` and `:focus-visible` against the real pointer and Tab; has Chrome name the fonts of the Arabic text; runs
axe-core; checks forced colors and print where the engine has them; and runs the minifier's scripts of `tools/min/` as
written and minified, and the release's stylesheet as written and squeezed, which must agree. Every docs page runs in the current Chrome,
Firefox and Safari at 1440 and 390 px. Older engines are fetched once into `~/Library/Caches/redz-ui` and checked
against their checksums. The screen readers go through the speech steps of every widget that speaks, against the words
each step must hold: `voiceover` hears VoiceOver in Safari; `nvda-chrome` and `nvda-firefox` hear NVDA 2026.3 in Chrome
and Firefox on Windows - a portable copy made from its official installer, its speech and keys through NVDA's own
Remote Access, so it meets a page in browse mode as a user does - and NVDA also reads each of those pages whole by its
quick navigation (headings, landmarks, form fields) against what the page holds. The sheet of shots and findings is
written to `.dev/probes/`; the Probes workflow runs it on every commit in nine parts - joined by `php tools/probe.php
merge` - on macOS 15, VoiceOver also on macOS 26, NVDA on Windows Server 2025, with a pinned Chrome for Testing build as
the current Chrome, as the images' own lag; every release carries its sheet, and the site shows the latest under `checks/`. On a Mac the
engines run at once, a process each (the engines `safaridriver` drives, Safari, VoiceOver and the simulators, one after
another; `--serial` runs them all so), `--pages=docs/menu.html,…` checks only those pages, as the workflow's `pages` input does for a lab
run, and `--behave=NAME,…` runs the named behaviour checks alone, on `docs/all.html`. CI checks only what changed since the nearest commit that passed (`php tools/probe.php affected BASE` says what and
why: nothing for texts and tools, the changed pages alone, or everything; a bundle of `dist/` and the entries that only
import a new file follow their sources), a commit that passed runs nothing again, and a run whose job GitHub
never placed on a runner runs its failed jobs once more by itself.

## Tools for a project
`redz-ui-tools-<version>.zip` holds two tools a project runs on its own server, never serves, each the very file the
release was built and checked with: PHP 8.4 or newer with no extension, no network. Its passport `redz-ui-tools.json`
names the PHP they need, the file of each tool and the sha256 of every file.

**The floor checker**, `floor.php` with its list `floor.json`, judges your stylesheets, pages and scripts by the floor
of the release you took - a script's browser APIs and the few forms of syntax the floor lacks, unless the script tests
for them by `in`, `typeof`, `?.` or a truthiness test; it reads scripts with `min.php`, which stays beside it:

```sh
php floor.php check [--allow=FILE] [--json] FILE…
```

A finding a line on standard output - `site.css:12  property:field-sizing (css.properties.field-sizing) - firefox 132
none, from 152, …` -, the summary on standard error; exit 0 clean, 1 findings, 2 a wrong call or anything it cannot
read or prove. A script's member of one plain word - `data.bytes`, `job.sync` - is as often your own data as a browser
API, so its gap is a note to check by hand on standard error that fails nothing. `--json` prints the findings as
objects - `file`, `line`, `name`, `key`, `browsers`, `text`, `hand` - and the notes the same way under `hand`. It proves
itself on its samples before it judges, and it applies the release's exceptions of scope `any` only: one the library's
own scripts stand in for does not hold for your code. An exception of your own needs its reason, and one that allows
nothing is a finding. A comment covers its names on its own lines and the next one:

```css
/* floor-allow property:field-sizing, value:field-sizing:content -- rows stay fixed below the floor */
.note { field-sizing: content; }
```

and `--allow=FILE` reads exceptions for a whole set of files:
`{"allow": [{"name": "selector:open", "browsers": ["firefox", "firefox_android"], "reason": "…"}]}`.

**The minifier**, `min.php`, is a library of functions; nothing runs when it is included:
- `MIN__CssSafe($css)` - a stylesheet squeezed, and proved: squeezing it again changes nothing, and only comments and
  white space are gone;
- `MIN__JsSafe($js)` - a script squeezed onto one line, proved by its tokens; a newline that is the only separator is
  refused;
- `MIN__JsNamesSafe($min)` - a squeezed script with short local names, proved token by token. It reads `const`, `let`,
  `var`, arrows, functions and their parameters, `arguments`, classes, generators and labels, and refuses `eval`,
  `with`, a function declared right under a statement or a label, a function declared in a block and read outside it,
  and a `var` within the reach of a `let`, `const`, `class` or `catch` of its name: keep the squeezed text where it
  refuses. A `var` or a function declared at the script's top level keeps its name, as a script shares it; a renamed
  function's or class's `name` property answers its short name;
- `MIN__JsBlocks([$label => $js, …])` - classic scripts joined, each in a block of its own, for one ES module a page
  links with `type="module"`. It refuses what reads otherwise there: a static `import` or `export`, a `var` or a
  function declared outside any function, `this` outside any function but an arrow, `with`, an HTML-like comment, a
  legacy octal number or escape, a function declared in a block and read outside it, and a name another script of the
  call declares at its top level, whatever their order - "b.js: total is declared at the top of a.js, and a block does
  not share it - share it through a name both read, such as window.NAME.total at byte N, line L";
- `MIN__SelfTest()` - the samples it proves itself on that misfire, none when it holds.

A refusal of the input is a `RuntimeException`: `REASON at byte N, line L: …the code around it…`, the byte as its code;
`MIN__JsBlocks` puts the script's label first. A `LogicException` is a fault of the minifier's own proof: report it.

Outside judges hold the minifier on every commit: `php tools/judge.php` has Lightning CSS reprint each stylesheet as
written and as squeezed - the library's and the [css-tokenizer-tests](https://github.com/romainmenke/css-tokenizer-tests)
corpus - which must read the same, and esbuild parse every script it writes for the browser floor; both are native
binaries from npm, pinned by version and sha512.

## Releases
Every release is an [immutable GitHub release](https://github.com/redz-tech/REDZ.UI/releases): once it is out, neither
its tag nor its files can change, and GitHub signs an attestation of both. A tag `v*` becomes a release only when the
probes are clean in every engine; the release carries three files:
- `redz-ui-<version>.zip` - `dist/` of the tag, the folder a project serves as it is: `css/` and `js/` with minified
  files and [the declaration files](#scripts) an editor reads, the license files and the passport `redz-ui.json`: the version, the floor, the files to link, every
  class, custom property, command and text key of the library, the hooks - the classes its scripts write on a page or
  read from it that no stylesheet names, which a check of unstyled classes leaves alone - and the sha256 of every file
  in the SRI form.
  `php tools/build.php` writes the folder, and `--check` holds it current on every commit. The sources and the docs
  stay in the repository and in the tag's source archive;
- `redz-ui-tools-<version>.zip` - `tools/dist/` of the tag, [the tools](#tools-for-a-project) a project runs on its own
  server and never serves, with their passport `redz-ui-tools.json`; from 0.19.0 on;
- `checks.zip` - the sheet of the probes the release passed; the site shows the latest release's under `checks/`.

The icons are a release of their own, under a tag `icons-<version>` that follows Bootstrap Icons: `redz-ui-icons-<version>.zip`
holds `css/icons.min.css`, `icons/` and the pack's passport `redz-ui-icons.json`. The library's passport names in `icons`
the version it needs. `php tools/build.php --check` refuses icons that changed under a published version.

```sh
gh release download v0.63.1 --repo redz-tech/REDZ.UI --pattern 'redz-ui-*.zip'
gh release verify-asset v0.63.1 redz-ui-0.63.1.zip --repo redz-tech/REDZ.UI
gh release download icons-1.13.2 --repo redz-tech/REDZ.UI --pattern 'redz-ui-icons-*.zip'
gh release verify-asset icons-1.13.2 redz-ui-icons-1.13.2.zip --repo redz-tech/REDZ.UI
```

jsDelivr serves a release by its tag: `https://cdn.jsdelivr.net/gh/redz-tech/REDZ.UI@v0.63.1/dist/css/redz-ui.min.css`
and `https://cdn.jsdelivr.net/gh/redz-tech/REDZ.UI@icons-1.13.2/css/icons.min.css`. Versions
follow Semantic Versioning: a class, token, attribute or JavaScript call removed or renamed is a major release, one
added is a minor release, a fix is a patch; while the version is 0.x, a removal or a rename is a minor release.

## License
The library is under MIT, see [LICENSE](LICENSE). The editor is under [PolyForm Strict 1.0.0](editor/LICENSE) from 0.17.0: noncommercial use only, no changes, no redistribution; versions up to 0.16.0 stay under MIT. See [LICENSING.md](LICENSING.md). Pieces taken from other MIT-licensed projects are listed with their notices in `NOTICE`.
