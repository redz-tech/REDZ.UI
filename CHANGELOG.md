# REDZ.UI - Changelog

All notable changes of the library. Newest first. Versions follow Semantic Versioning: a class, token, attribute
or JavaScript call removed or renamed is a major release, one added is a minor release, a fix is a patch. While the
version is 0.x, a removal or a rename is a minor release, as Semantic Versioning allows, and its section says so.

## 0.63.3 - 2026-12-29

### Fixed
- A press on a toast over a phone's side menu, or over a drawer that is a popover, closed the menu too, on the toast's words,
  its action and its close button: to the browser it was a press beside the menu. It stays open now. For that the page's
  `toast-container`, with a toast in it, is a child of the open menu or drawer until that closes: a script that looks for it
  as a child of `body` finds it by its class instead.
- A toast closed after the window was left and come back to gives the focus back to the part it came from: it went nowhere.
- A toast of `role="status"` stood 8px higher than one of `role="alert"`: a live region with nothing in it takes no gap now.
- A toast in a dialog or a drawer whose text has a color of its own takes the theme's `--redz-text`, as its background does.

## 0.63.2 - 2026-12-29

### Fixed
- `REDZ.ui.swap()` lost a press that was down as it came, in every browser: a button it took out, one in a part that stays,
  and one anywhere under the region, moved from under the pointer as the content above it grew, got no click. Now a swap
  waits until the press has given its click, or ended without one, and so it does while Space is held on a control of the
  region. A slider dragged outside the region goes on with its swaps.
- In Safari a press on a button or a link with a ticking `time` in it was lost where the time was written meanwhile: every
  second with `data-elapsed`, and with any of the three as another time came to the page. The words go into the same text now.
- The editor on a page whose Content Security Policy sends `style-src 'self'`: the colors in its color menu and in a block's
  card were not painted, and in the side-by-side view the blocks of the two languages did not stand level. The policy refused
  the style attributes and the `<style>` element they came in; they are set by script now.
- Over a phone's on-screen keyboard, in a modal dialog or drawer, the first press on a button, a link or a check partly out
  of sight under the edge of the body was lost on Android: the body scrolled it whole into sight as it took the focus,
  between the press and its release. It stays where the finger found it now, and a field of words comes into sight after
  its click.
- A press on a button under a `chip-input` left with words in its entry was lost in every browser: the chip they became, or the line
  of a refusal, moved the button away before the release. They are taken as the press ends, before the page hears its click.
- A page that takes no view transition, come to from one of the site that asks for it - for a person who wants less motion -
  left an unhandled rejection in the console: "ViewTransition opt-in disabled". `js/floor.min.js` catches it in Chrome 142
  and later, where a page can reach that transition.
- A toast docked in a modal dialog or drawer covered the last buttons of its body, and with no `dialog-footer` nothing could
  bring them out from under it: it stands in a strip of its own now, and the body is that much shorter while it stands. In a
  window under 480px high a dialog shows one toast, the others fold: three covered its close button. A toast that comes or
  leaves while a button is pressed waits for that press.
- The page's toasts covered the last button of a page scrolled to its end, the footer of a drawer that is a popover and the
  last links of a phone's side menu. The page is as much longer now while they stand, and over such a drawer they stand
  above its footer in a strip of their own.
- On an iPhone, Safari 26 and later, the last 16px of the room over the on-screen keyboard belong to its floating address: a
  tap on a part of a dialog there did nothing. A `dialog`, a `drawer`, a `palette` and a combobox's sheet end above them.
- A `table-stack` in a `table-scroll` left "ResizeObserver loop completed with undelivered notifications" in the page's log
  as it turned from cards into a table, on a phone turned on its side; a `frame` left the same in Chrome as its document
  loaded.
- A service's key of one line, `<textarea rows="1" data-secret>`, was a pixel lower than an input beside it on a screen with
  1.875 pixels to a px.
- The page of the dialog says what `closedby="none"` does over another dialog: <kbd>Esc</kbd> or Android's Back may close the
  one under it, so a question over a form takes `closedby="closerequest"`.

### Changed
- Over a phone's on-screen keyboard a `dialog` takes the whole room left: the strip of the page above it and the grab bar
  go, and the header and the footer of a `dialog` and a `drawer` are thinner. On a 384 by 659 phone the body has 273px of
  the 374, not 201.
- The size limits, gzipped: 44 KB for `redz-ui.min.css`, 76 KB for `redz-ui.min.js`.

### Added
- The passport's `contracts.swap.holds` names `pointerdown`.

## 0.63.1 - 2026-12-29

### Fixed
- In Safari the first press on Save in the save bar was lost, on a Mac and on an iPhone, while the field typed in still had
  the focus: its change put the button's words anew between the press and its release, and Safari makes no click then. New in
  0.63.0; 0.62.0 and earlier are right, and so are the other browsers.
- A service's key of one line, `<textarea rows="1" data-secret>`, in a `form-floating` is an input there too: its label
  stands in the middle until there is a value or the focus, its letters on the line of an input's, and the box is no higher
  than the field, so a button beside it in an `input-group` is not 5px lower. Every `textarea` in a `form-floating` left that
  room under itself.
- A button or a `btn-group` in a `stat` keeps the width of its words: in a narrow tile they stood outside it, and in a wide
  one it was stretched. A bare icon keeps its size too.
- A number too long to stand beside the icon tile in a narrow `stat`, such as a sum in one of two tiles a row on a phone, ran
  over the tile's border: the icon tile stands above it there, and a `stat-meta` or a button takes the next row where it
  finds no room. A `text-truncate` line in a `stat` counts for no width: in a tile as wide as its content it is cut to the
  width of the other words.

## 0.63.0 - 2026-12-29

### Added
- `REDZ.ui.track.leave()` asks a link's question - Save and go, Discard, Stay - for a script that leaves the page, before
  it does what cannot be undone, such as signing out: `true` at once with nothing changed and once the changes are saved
  or discarded, `false` for Stay and a refused save.
- A button the page puts in the placeholder of its save bar, `<div class="save-bar" data-track hidden>`, stays there,
  after Save: "Save and next". While a `btn-primary` of the page shows, Save is a plain button; where the buttons do not
  fit one row Save is its icon alone, and where that is not enough the words take the row above.
- `REDZ.ui.track.save(form, button)` saves by a button of the page's: that button shows it is busy and is the `submitter`
  in `redz:save`.
- The image viewer (`data-zoom`) under a finger or a pen: the image goes along, left or right to its neighbor in the set,
  which stands beside it, up or down to close, the page showing through. A move far enough or a quick flick carries on, a
  short slow one lets the image back; a pinch zooms as before. The buttons and the arrow keys glide to the image too, not
  under reduced motion, and the images before and after the shown one are loaded once it is there.
- `data-secret` on a `textarea` is a service's key, which Chrome and Safari do not offer to save as a password, as Chrome
  does over an `input type="password"` and Safari over any input with hidden letters: its letters are hidden, `--reveal`,
  `--clear` and the save bar work as with a password. With `rows="1"` it looks and answers as an input, with more it takes a key of
  several lines. An `input type="password"` with `data-secret` works as before.
- The passport names the editor's texts that take a count in `editor.plurals`, beside `editor.texts` and `editor.args`, as
  `plurals` does for the library's.

### Changed
- `.save-bar` on a phone: with less than 30rem inside the bar the words take the first row and the buttons stand together
  at the end of the second, where Save fell alone to the start of a second row; at rest there is one row, without
  Discard. A bar written by hand gets the rows too, and hides its Discard at rest where it has
  `data-track-action="discard"`.
- `.save-bar` is a size container and takes the width of its place: a bar that is an item of a row needs `flex-fill`.
- The words of a wide `.save-bar` give way to its buttons down to 5rem, where one of three buttons fell into a second row.
- On a phone the page is dimmed behind an open `.app-sidebar`, as behind a drawer, and does not scroll.
- Under a finger a row of a check, a radio or a switch, `form-check`, is 36px high, from the height of its words, and answers
  in 4px more above and below: rows in a `vstack gap-8` answer in 44px each and leave nothing between them that does not,
  where a row answered in 20px and the gap in none. A list of eleven is 476px long, from 300. Nothing changes under a mouse.
- The script's budget is 75 KB gzipped, from 71.

### Fixed
- **Security: the editor's cleaner let through markup that runs once an application prints the value without a cleaner of
  its own on the server.** A `script` or a `style` inside an `svg` or a `math`; an address with a tab or a line break in
  its scheme or a control character before it, which a browser reads as `javascript:`; an `animate` or a `set` that gives
  a link of an `svg` its address. Nothing of it ran in the editor itself, whose frame runs no script. What is cleaned is
  also read once more as it is written out, since a browser may read it another way than what came in. The source's note
  of what was removed names all of it.
- A press beside a phone's side navigation, a drawer that is a popover, a site's menu, and the sheet of a combobox or a
  date closed it and pressed what lay under the finger as well, dimmed though the page was: now it only closes the layer,
  as beside a modal dialog, over a frame too, and the focus goes back to the layer's button. A sheet opened in a dialog
  with `closedby="any"` no longer takes the dialog with it as it closes. So for every popover whose `::backdrop` has a
  color, a page's own too, but `popover="manual"`; a menu and a small popover close as the browser has it, the press the
  page's.
- On an iPhone a dialog or a popover whose first focus is a `<select>` or a native date opened that field's own menu by
  itself, and the first tap elsewhere only closed it; Safari 26 lost the focus instead. The field gets the focus a moment
  later, when nothing opens. So do a row added by `--add`, the field a refused save brings into view and every other
  focus the library moves within a tap.
- The words of an `.alert` with `flex-fill` fell under the icon where they did not fit one line, at any width, and a
  button after them under the words: they stay beside the icon, as words without it do.
- On iOS 26 a toast over an open side navigation, or over a drawer that is a popover, was stretched to half the screen and
  stood at its top: it keeps its size and its place.
- While an image of the viewer was loading, the one before it stood under the new caption: its place is empty until it is
  there. A caption of several lines in a low window makes the image smaller, where the viewer had to be scrolled.
- A save bar that grew at an edit covered the edited field right above it: the page goes up by what the bar newly covers.
- A tracked form its page saves in its own `submit` switched the guard of the whole page off for good: links asked nothing
  and the browser neither. A dialog's form with `method="dialog"` did too.
- Save and go of a changed form in a dialog that is left to the browser went on to the link while the form was being sent,
  which could stop it: now the browser goes to that form's answer, as with a form of the page.
- A question, a prompt or a dialog that a menu item's script opened lost the focus as it closed: the browser gives it back
  to the item, gone with the menu. The menu's button takes it, as it does after an item with `command="show-modal"`.
- In Safari a menu, a list or a date's panel that was open as a script opened a dialog closed without its `beforetoggle`
  and `toggle` (WebKit 334957), and its button went on telling a screen reader it is open: the library sends them.
- In Firefox a field reached by Tab could stand 3px under the save bar: it leaves a field less than half hidden by the
  scroll padding where it is. The room over the bar is 24px now, from 12px.
- Undo in the save bar took the focus with it as its ten seconds ended: Save gets it.
- On an iPhone, after a field was typed in and the keyboard closed, the first tap on Save went to the field under the bar
  and opened the keyboard again: Safari kept the place the bar had over the keyboard. On some pages it also went on
  painting the bar there, in the middle of the screen, and the header not at all. It now takes the new places of all
  the stuck parts of a page, a header or a bar of the page's own too, as the keyboard goes.
- Under a finger the check of a file in a `media-grid` with `data-view="list"` answered in the whole row: a press of the
  row's buttons, Delete too, ticked the file. It answers in 44px around it, as elsewhere. A check with a place of its own,
  such as a tile's in the grid or `position: absolute` of the page's, keeps it under a finger: the tile's took a line of
  its own above the picture.
- On Android a second Back in a row closed a dialog that waits for its page - a confirm with `run`, a form's save - while
  the work went on, and the confirm answered `false`: the browser lets a page hold one. The dialog opens again at once
  and the page hears no close. A Back during the save of a tracked form in a dialog asked about unsaved changes.
- The times above a time input went out of sight over a phone's keyboard, a long list by most of it: they take the room
  between the top of what is seen and the field, and scroll.
- Under a finger these were lower than the 44px of every control: a text field with `data-grow` of one line, 38; the copy
  button of a `command-line`, 42; the editor's colors and alignments, 34; the days and times of a `date-input` with a
  time, 26 - its two ends in two rows now stand clear of each other.
- The mark of a tile's cover lay under the `drag-handle` of a finger's size.
- An iPhone zoomed the page into a field of `.input-group-sm`, a text of the message editor or the editor's source, and
  left it so: their words were below 16px. Under a finger they are 16px, as every other field's.
- On Android, Back left the page, with what was typed in it, while the times above a time input, the strings' panel of the
  translation mode over the page, the editor's `/` and `@` list, its card or its tones were open: it closes them first, as
  it does a menu.
- On a phone the editor's `/` and `@` list went out of sight over the keyboard and lay over the typed line: it stands on
  the side of the line with more room, in what the keyboard leaves of the window, and scrolls.
- On an iPhone, with the page moved up for the keyboard, a menu, a list or a tooltip the library places itself stood
  higher than its field by as much as the page had moved, mostly out of sight: iOS counts the place of an element from
  what is seen and not from the window.
- A password field whose text `--reveal` shows was a plain text field to the save bar: after a save the key or the password
  stayed in it for all to see, a `data-secret` was told to the page without `secret`, and its Clear did nothing. It is a
  secret still, and is hidden as the form is saved.

## 0.62.0 - 2026-12-28

### Added
- `REDZ.ui.combobox.set(list, values)` takes `{value, label}` in the place of a value, alone or in a list: a record the
  list has no option for, picked in a window of the page's own, shows its name and not its value. The label given is
  shown over the option's own, and in a list with `data-create` such a value is a record that exists.
- A refusal's `stored` for a combobox takes `{value, label}` too, or a list of them: Take saved shows the name of a
  record the list never had.
- A combobox's change in `redz:save` and `REDZ.ui.track.changed()` has `wasLabel` and `nowLabel` beside `was` and `now`:
  the names of the two values, a list of them for a list of many.

### Fixed
- A refusal's `stored` sent as a number, or as `null` for an empty text field, left the field changed after Take saved.
- `REDZ.ui.combobox.set(list, null)` put the word "null" into the field: now it holds none, as an empty list does.
- A combobox whose options the page finds lost a value's label once its option had left the list: Discard and Undo of a
  form with `data-track`, and `REDZ.ui.combobox.set()` with a value the list held before, showed the value itself, and in
  a list with `data-create` sent it as a new label in the field `data-create` names, an existing tag 5 as a new tag "5".
  Now a list remembers what it held, the label and the field.
- In a form with `data-track` the new labels of a list with `data-create` and no panel counted as a change of their own:
  one new tag was "2 unsaved changes".

## 0.61.2 - 2026-12-28

### Changed
- Enter pressed in a combobox or a palette while the page looks for its options (`redz:search` cancelled) is kept and
  takes the first of them as the answer lands, so quick typing and a barcode scanner need no second press; a comma in a
  list with `data-create` is kept the same way. It never takes a chosen option away, and a letter, an arrow key, Esc, a
  press on an option, leaving the search, closing its panel or an answer that leaves the older options there forgets it.
  Where the page is loading options of its own as the search is asked, the first to land may be those: no key is kept
  for them. Options for an opening panel are best asked for by the search too, as the documentation shows.
- The script's budget is 71 KB gzipped, from 70.

### Fixed
- A combobox or a palette whose options the page finds (`redz:search` cancelled) kept the first of the older options active
  until the answer came: Enter or a comma pressed before it took a record nobody looked for, took a chosen tag away, or
  opened an old link of a palette. Now no option is active while the page looks, and neither key takes one of the older;
  an option the arrow keys reach is still taken.
- Such a list went on waiting where the page put its options in within the event itself, and stopped waiting before the
  answer where the page cleared it within the event, or where "Create …" was on offer as the next letter was typed.
- A search's own button (`command="--clear"`) emptied it and left the page's older question open, so its answer landed
  under an empty search: now the page is asked anew, as Esc does.
- In a list with `data-create` a comma after the words of a chosen option took it away: now the search empties and the
  option stays.
- The documentation's code for such a list left it busy where nothing was found, its "Nobody found" never shown: an empty
  answer over an empty list changes nothing the library could see, so the page sets `aria-busy="false"` after every answer.
- In a list with `data-create`, Enter pressed twice while the page was making the new value made it twice, and what was
  typed for the next one meanwhile was emptied as it came: now it stays, without the words already taken.
- A `textarea` with `data-grow` in a `form-floating` stood at 7rem, with one line and with many: now it starts at its rows,
  one line as tall as the fields beside it, and grows with its text as it does elsewhere.

## 0.61.1 - 2026-12-27

### Changed
- The main script's budget is 70 KB gzipped, from 69, for the notices over the on-screen keyboard.
- Chrome no longer styles the whole page anew at every element a script inserts into the `app` frame: 0.2 ms instead of 43
  on a page of 13,000 elements. One rule asked `.app:has()` for the edge of the main column; now the frame hands that edge
  down by a property, and nothing moves. The translation mode did the same and is mended too. Inside a long table an
  insert still costs by the table's length.

### Fixed
- A phone's on-screen keyboard covered the toasts: one that leaves by itself was gone before the keyboard was. While the
  keyboard is up, the stack stands at the top of the room it leaves, or just over the keyboard where the top would cover
  the field in use. In a modal dialog it stands at the dialog's top, or above its footer in the same way where the body
  has the room. As the keyboard goes, the stack is back at its corner. It shows one toast meanwhile, the others keep
  their 8 seconds until they show, and where the keyboard leaves under 240 px, as on a phone on its side, all of them
  wait until it goes.
- `REDZ.ui.swap()` left a part's own new content on the page when the part was swapped by itself and then the region round
  it brought the part as it was before, as an undo does: the region was compared with what its last swap brought, not with
  what the part had got since. Now a part swapped by itself counts for every region round it: a region that brings it
  as it was puts it back, one that brings the same content leaves it alive, and an older swap of the region, still
  waiting, does not take the part back.
- A swap that waits is overtaken, and answers `false`, by a newer swap of a region round it too: it put its older content
  over the newer.
- In a tree, the name in a row without a toggle started 4 px before the names of its level that have one: the row's gap
  after the toggle was not counted.
- A tree with no toggle at all kept an empty place for one at the start of every row. Now a handle stands at the row's
  start, a name or a check 8 px from it.
- Where a tree's rows have a handle or a check before the toggle, that of a row without a toggle stood a toggle's width
  off the others: the empty place now comes after it, as the toggle does. The copy of a row a drag shows stands as the row
  did.
- A button with `command="request-close"` did nothing in Chrome 135 to 138, which know invoker commands but not this one:
  `js/commands.js` stands in for it there.
- An item's drag given up by Escape opened the menu of moves in Firefox when the mouse was then let go on the handle.
- A check alone in a table's cell answered a finger in 40 px of height, as high as its row: the row of such a check is
  44 px high at least under a finger, as every control is.
- The value `REDZ.ui.prompt()` opens with was not selected on an iPhone, the caret stood after it: typing added to the old
  value instead of replacing it. And where Safari selects it a moment late, what is typed by then is left as it is.
- The translation mode's panel, open while the page is printed, was printed over it.
- In the editor, a setting tried on by hovering stayed on the block in Safari as the pointer left the choices, where it had
  come onto them straight from the element's bar.

## 0.61.0 - 2026-12-27

### Added
- The translation mode, a package of the release from `translation/` - `css/redz-ui-translation.min.css` and the module
  `js/redz-ui-translation.min.js`, linked by the page only while the mode is on: a person who may edit the product's words
  clicks a text on any screen and gets the editor of its string. The server wraps each string it reads in characters of
  no width (U+2060 to U+2064) and lists what it read in `<script type="application/json" data-translation>`; the script
  takes the marks out of texts, attributes and fields, now and as more appears, and keeps where each string stands. The
  text a click would open is lit under a mouse; a click asks the page for the editor by `redz:translate`
  (`{key, language, args, text, respondWith}`) and shows it in a dialog, "Which text?" first where several strings meet.
  The keyboard acts as always, and "Press" in the dialog does what the press would have done, the way about for a finger.
  A card of a `table-stack` offers the words over each cell too, its column head's string.
  A panel lists the strings of the screen in three groups; its button stands in `[data-translation-opener]`, and
  `data-translation-own` keeps the page's own controls of the mode out. `REDZ.ui.translation.read(list)` takes the list
  of a part loaded later, `REDZ.ui.translation.saved(key, renew)` puts a saved text in its places, and
  `redz:translation-refresh` is the page's to cancel. From REDZ CMS's translation mode, for the CMS and the ERP.
  Its words, the page's texts, in English: `translation.edit` "Edit the text"; `translation.pick` "Which text?";
  `translation.press` "Press"; `translation.press_hint` "Do what a press here does outside the translation mode";
  `translation.panel` "Strings of this screen"; `translation.seen` "On the screen"; `translation.hidden` "Not on the
  screen now"; `translation.scripts` "Shown by scripts when needed"; `translation.later` "Shows after the screen loads
  again"; `translation.refresh` "Load the screen again"; `translation.failed` "The text did not open";
  `translation.kind.text` "Text"; `translation.kind.title` "Tooltip"; `translation.kind.hint` "Hint in a field";
  `translation.kind.picture` "Picture description"; `translation.kind.label` "For a screen reader".

### Fixed
- The first toast shown in a dialog that closes at once, as an editor does once it is saved, was lost with the dialog: it
  waited 100 ms for its live region there. It goes on over the page now. A toast closed before it lands does not come.
- An open drawer that is a popover, and a phone's sidebar, covered the page's toasts, as they stand in the browser's top
  layer: the page's `toast-container` goes over them while one is open - it is a popover then, and matches
  `:popover-open` - and is a plain element again once none is. A modal dialog stays above it.

## 0.60.1 - 2026-12-26

### Changed
- Under a finger a combobox's panel with options opens without the on-screen keyboard, the whole list in view: 9 rows on
  a small Android phone and 10 on an iPhone where 2 and 4 had room. The panel has the focus then, by its `toggle` event;
  a press on the search brings the keyboard, and a key of a real one goes on to the search. A list with no options yet
  opens with the keyboard at once, as before.
- The main stylesheet's budget is 43 KB gzipped, 42.1 used.
- Over the on-screen keyboard a combobox's sheet gives the room of its grab bar and title to the list: Close stands
  beside the search, a `combobox-action` under it.

### Fixed
- On iOS a list did not follow the finger, or not every time, in a dialog, a drawer, a palette or a combobox's panel
  that opens with the focus in a field outside that list: iOS leaves a list dead when a field takes the focus in a layer
  under 1% opaque, and these layers faded in from 0. They fade in from 0.1 now; a product's own layer needs the same.
- A finger lights no row of a menu or a list: on iOS the row it left stayed gray after a scroll. `.menu-item:hover`
  stands inside `@media (hover: hover)`, and a menu's item is gray while it is pressed.
- A palette takes the room above the on-screen keyboard, as a dialog does: the keyboard covered the end of its list. In
  Safari 26 its list had no height at all.
- `data-keyboard` no longer stands on a page wider than the phone, which the browser shows at a smaller scale.
- On a page, outside a dialog, the on-screen keyboard covered the end of a combobox's sheet, and its last rows could not
  be scrolled into view. The sheet takes the room above the keyboard now, as one in a dialog does since 0.59.0; and in a
  dialog too where the keyboard leaves less than 240 px, too little for the dialog itself.
- One Escape closes an open menu though the mouse rests on a titled control elsewhere and its tooltip is shown: the
  tooltip took the first press, and only a second closed the menu. Over a dialog the first still hides the tooltip alone.

## 0.60.0 - 2026-12-24

### Added
- `--redz-selection` and `--redz-selection-text`: the ground and the words of selected text, tokens of their own. By
  default they are the primary tone's text color and the page's ground, under `data-brand` the brand's.

### Changed
- `::selection` reads the two tokens, so the words of a selection are light on a dark ground in the light theme and dark
  on a light one in the dark theme. A product's own `::selection` rule that sets the ground alone sets `color` too.

### Fixed
- Selected text could hardly be seen (tourism's order, 2026-12-24): its ground was the primary tone's `-subtle` fill, at
  1.0:1 to 1.3:1 against the grounds of the library and the very color of a chosen row. It is 4:1 and more now on each of
  them, in both themes and under a brand. On a filled button, a badge, the current page's number, the product's mark, a
  `bg-` fill of a tone and the calendar's chosen day the pair is that fill's own, turned over. Safari paled the ground,
  as it does an opaque one; it no longer is.
- A `pin`'s digits, hidden in its field, are not drawn when they are selected.

## 0.59.0 - 2026-12-24

### Added
- A modal dialog or drawer fits over the on-screen keyboard of a phone (tourism's order, 2026-12-24): it takes the room
  left above the keyboard, its footer in reach, a combobox's sheet in it too; the page behind stays where it was, and
  the field in use is brought into view once. With one dialog over another the one with the focus is fitted. Before, on
  an iPhone, a drag past the end of the body took the page over 1000 px away and the dialog with it, and the footer lay
  under the keyboard. Where the keyboard leaves less than 240 px, as on a phone on its side, nothing changes.
- `data-keyboard` on the root while the on-screen keyboard is open, for a product's own stylesheet.

### Changed
- The main script's budget is 69 KB gzipped, from 68, for the keyboard.

### Fixed
- `REDZ.ui.swap()` lost the scroll's place. A box at its very end moved up as the new content came, by 13 px with a
  `time-input` and by 272 with a `pin`: the parts the library builds over their fields were not built yet, so the box was
  too short for its place. A region inside a scrolled box sent that box to its top in Safari.
- `REDZ.ui.swap()` keeps the field in use where it stands on the screen, when it is in sight: content that grew above it
  pushed it down by as much.

## 0.58.0 - 2026-12-24

### Added
- A ready text for the share button (tourism's order, 2026-12-24): `command="--share"` shares `data-share-text`, or what
  the field or the element `data-share-from` names holds at the press. The text goes alone; the page's address is not
  added to it, and `data-share-url` and `data-share-title` go with it only where the button has them. An empty text is not
  shared. On a device without a share sheet a button with a text and no address copies it, with the check and the words
  of `--copy`; with an address too it opens its menu, whose links take the text for their words.
- `share-only` hides an element on a device without a share sheet - a share button beside a copy button. The script says
  there is a sheet by `data-share-sheet` on the root.

### Changed
- A share button with no menu copies the address on a device without a share sheet, where it did nothing.
- The main script's budget is 68 KB gzipped, from 67, for the text to share.

## 0.57.0 - 2026-12-24

### Added
- A dot on an avatar: a `dot` beside the `avatar` of a `btn-icon` stands on its circle at the top end, mirrored right to
  left, at 32 px and at `avatar-sm`'s 24, and the avatar, its photo too, is cut 2 px around it as an icon is, so a hover's
  fill shows there (REDZ CMS's order, 2026-12-22). Beside an avatar the dot used to stand out of the circle and push it
  aside. The main stylesheet's budget is 42 KB now.

### Fixed
- A table's sticky head left the top edge of a `card-scroll` body, a `drawer-body` or a `dialog-body` whose padding a
  class had changed: at `p-0` it went 16 px up under the card's header, 12 px in a dialog, its words cut, and at `py-24`
  it stood 8 to 12 px low (redz.build's report, 2026-12-22, on 0.56.1). It follows the `p-*`, `pt-*` or `py-*` class of
  the region now; one with a width before it, `md:p-0`, it does not. A `table-scroll` in a dialog held its head 12 px
  low where the browser scrolls one axis alone, and lower by a page's sticky bar; it stands at the dialog's edge too.
- What a row held could stand over the sticky head as the row went under it: a `spark-line`'s line was drawn on the
  head (the same report), and a `stretched-link` took the presses meant for it, a `table-sort`'s too. The rows of a
  table are a layer of their own under its head now.
- An icon button's icon stayed cut around a badge or a dot that was hidden: a bell whose count was zero showed a bite
  out of its corner, and a dot beside a hidden count kept the lower corner. A mark hidden by `hidden`, by `d-none` or,
  from a width up, by `sm:d-none` to `2xl:d-none` leaves the icon whole now, in a folded side menu too.
- The logo in a full `app-header` narrowed to nothing, and its link still took the focus: with the burger and five icon
  buttons 44 px wide in a 320 px header its picture was 0 px wide, and an `app-mark` printed with a logo narrowed to 9 px
  (REDZ CMS's report, 2026-12-22, on 0.56.1). A brand with a logo keeps 28 px now, the mark's width, as a brand of a mark
  and a name always did. Four such buttons fit beside it as before; a header that held its buttons only by a logo
  narrower than that stands out of a phone's screen now, and a fuller one by up to 28 px more than it did.

## 0.56.1 - 2026-12-22

### Fixed
- A tracked form lost its refusal without an edit after a save by the keyboard (redz.build's report, 2026-12-22, on
  0.56.0). A field typed in and saved by Control S or Command S fires its `change` only as the focus leaves it, after
  the answer, and that counted as an edit: with two fields refused, one lost its mark and its sentence as the focus went
  to the other; one refused field lost them at Tab; a group round a hidden value lost its refusal at once, so the save
  was refused without a word again. The bar's own sentence and its "Saved at ..." went the same way. Such a `change` is
  no edit now, nor is a `change` of a refused hidden value: there a refusal goes only once the value is another. The
  fields and the bar's words were so in 0.55.0 too.

## 0.56.0 - 2026-12-22

### Added
- The text `message.no_forms` of the message editor, in English "The source has forms of {names}, this text has none.
  Where the words change with it, add them by ICU above.": a page with the editor needs it in `#redz-ui-text`, or the
  editor shows its key.
- A tracked form shows the change and the refusal of a hidden value that a control of the page's own writes - rows
  posted as one JSON string (redz.build's order, 2026-12-22). The nearest `role="group"` or `fieldset` round the value
  inside its `form-field` stands for it: it takes `data-changed`, and refused the new `data-refused`, each a line beside
  the group's start, with the sentence under the group and in its `aria-describedby`; the bar names the field by the
  group's name and counts its refusal, and the focus goes to the group's first field. The refusal goes with an edit
  inside the group, or once the page changed the value and called `REDZ.ui.track.refresh()`. The group takes no
  `aria-invalid`, which ARIA 1.2 deprecates on a group.
- The text `changes.failed`, in English "Nothing was saved.": every page with a tracked form needs it in
  `#redz-ui-text`. The bar says it for a refusal that marks no field and brings no words.

### Fixed
- A tracked form's refusal could be silent: a `redz:save` refused for a hidden value alone, or for a name the form has
  not, left the save bar as it was, the page's own message lost with it, and beside a shown field the hidden one's
  sentence was lost (redz.build's report, 2026-12-22, on 0.55.0). Such sentences join the bar's message now. A
  dialog's form saved while its dialog was closed - by a question's "Save and go" or `REDZ.ui.track.save()` - was
  refused without a word: it says its refusal in a danger toast. A field that stands outside its form, by its `form`
  attribute, was refused without the bar's count, and its sentence stayed after the edit.
- A tracked form read only the first of several fields of one name: a change of the second `phones[]`, or of the
  order that `data-reorder` writes in hidden fields, was not seen, not marked, and "No changes - nothing to do" was
  the answer to Save. Fields of one name are one field now, its value the list of theirs, `was` and `now` lists too in
  `redz:save`; those that differ take the mark, and Discard puts them back. A radio group after a hidden field of its
  name was read as that hidden field; it is a radio group now, the hidden value while none is picked.
- A field refused without words, by `''`, kept its `aria-invalid` after a good save and after Discard.
- A refused day with a time, `date-input-timed`, was brought into view and not focused.
- A repeater's new row lost the focus where its first field is one the library draws: with a combobox it stayed on the
  Add button, as the search in the combobox's closed panel was the first field found; with a time or a date input it
  was gone from the page, as the input the row focused became a hidden one. The row's first field a person can reach
  takes it now, and an input that has the focus while the library draws its face hands it on, wherever it stands.
- In forced colors the change dot of a `form-check` kept its amber where the system's text color was meant.
- A `nav-overflow` folded its links again only when its own box changed size or a listed state changed, so a link
  that grew in place stuck out past the "More" button: a tab of a tracked form that took its change dot, in a strip a
  few pixels tight (tourism's report, 2026-12-21, Safari Technology Preview at 390 px with a classic scrollbar). It
  now watches each link's size as well, whatever widens it: a dot, a badge, the page's own style, a late font. A
  changed link (`data-changed`) folded into the menu used to show its change nowhere: the button now takes the same
  dot and its name says which link is not saved, in the link's `aria-label` or its words and the page's text
  `changes.tab`; the link's item carries the dot, and its `aria-label` and `aria-describedby` as well, which every
  item for a folded link now copies.
- A `btn-icon` in a full flex row narrowed to its icon: in REDZ CMS's `app-header` at 320 px the burger went from
  44 px to 18, under the size a finger needs, before the logo gave way (its report, 2026-12-21). An icon button
  keeps its size in any row now, so in a full header the logo narrows first. The docs say what a phone's header
  holds, and how a button with words gives way in it: `min-w-0` on the button, `text-truncate` on its words.
- Firefox did not open a table's row, or a list group's item, in a new tab by the middle button while any text on the
  page was selected: the row's link stood back for a selection anywhere. It does so now only for text selected in that
  row itself.
- The message editor broke a form's numbers inside a range, at its hyphen: "…32-34, 42-" over "44…" in a 330 px
  drawer (REDZ CMS's report, 2026-12-21, on 0.55.0). Each range and number now stays whole, with its comma; a line
  breaks only between them. A message with values and no switch showed its one preview line after an empty key 64 px
  wide; the line has no key now, and its sentence starts where the preview's heading does.
- The message editor did not take a number said by its bare value, `{n}`, where the source has a plural of `n`, as
  Thai and Burmese write it (redz.build's report, 2026-12-22, on 0.55.0): it said "Missing: n", with no button of that
  name, left `{n}` a plain text in the field and in the preview, and showed the source's sentence with `</n>` in it.
  Under `data-message-quote="icu"` an edit wrote the value back as letters, `'{'n'}'`, and `{n, number}` lost its type
  under either quoting. Any value the message names is a mark now, is written whole with its type, and the preview says
  the number at each form's sample. Nothing is said where the language has one form. Where it has several, and in
  strict, where it stays an error, the editor says the new text `message.no_forms`, in English "The source has forms
  of {names}, this text has none. Where the words change with it, add them by ICU above.": `message.missing` advised a
  button the number does not have. A case's value said bare gets the same words. A value the source has not is named
  by `message.foreign`, which never spoke of one; a form that says its number by the value gets no `message.no_number`;
  a value the source says both in a plural and bare has its button whichever comes first.
- On an iPhone and an iPad, Backspace or Delete over a value, a tag or # in the message editor took the space beside it
  as well, Safari's own way with a selected word: "more than {size} MB" lost one of its two spaces, and a value put back
  stood against the next word. It takes the mark alone now, as elsewhere, and an undo brings it back. Found on the iOS
  26.4 simulator; it was there in 0.55.0.

## 0.55.0 - 2026-12-21

### Added
- The message editor, a package of the release from `message/` - `css/redz-ui-message.min.css` and the module
  `js/redz-ui-message.min.js`, linked apart or on demand: a translator's field for one ICU MessageFormat message. A
  `<div class="message-input">` holds the textarea of the message in its target language (`lang`, `dir`) and names the
  source in `data-message-source`; the editor hides the textarea and draws before it a field for each whole sentence -
  a plural's each category of the target language by `Intl.PluralRules`, labelled with numbers that take it, each `=N`
  of the source or the translation, a select's each case of the source; text around a switch goes into each of its
  sentences, and stays a field of its own only between two switches side by side. Each field is a textarea of the
  browser in which `#`, a value `{name}` and, with `data-message-tags`, a paired `<name>…</name>` are marked by a copy
  of its text behind it and are one step of the caret, of Backspace and of Delete; they come in by buttons over the
  fields, `#` by its key too, a value as the source types it (`{size, number}`). The source's sentence of the same form
  stands over each field, and a preview says the whole message at a number of each form and in each case, by
  `data-message-locale` or the textarea's `lang`. The textarea stays the field the form sends: the whole message goes
  back into it, with `input` and `change`, only after a person's edit - an untouched one is never rewritten -, each
  switch spaced as it was read, a form left empty out of it so its numbers take other; a text it does not read opens
  as it is and is never rewritten, and ICU shows it at will. A typed `{` or `}` is refused, a typed `'` becomes `’` with
  `data-message-apostrophe="typographic"`, and `data-message-quote="icu"` reads and writes ICU's quoting. What is
  missing is said in the fields and never stops a save; `data-message-strict` makes the language's forms, the
  source's values, tags and cases errors. The textarea's `aria-invalid` and `aria-describedby` reach the fields, so a
  server's refusal shows on them. The editor runs where the source has a plural or a select, a tag with
  `data-message-tags`, a value with `data-message-values-on`; elsewhere the textarea is left as it is.
  `data-message-labels` and `data-message-values`, JSON, name the values for their buttons and the preview;
  `REDZ.ui.message(box)` draws a box again, a box that lands later is taken and one that leaves takes everything of it
  along. Its words are the page's texts `message.*`. Read and written back byte for byte: REDZ CMS's 806 strings in
  English, Russian and Thai, 2 418 texts, and the ERP's 3 056 of its 3 210, whose other 154 are not ICU and open as
  they are (REDZ CMS's order for its strings screen, 2026-12-21, which the ERP's Translations screen will share).
  Budgets 2 KB of styles and 10 KB of script.
  Its words, the page's texts, in English: `message.insert` "Insert"; `message.number` "Number"; `message.raw` "ICU";
  `message.from_source` "Fill from the source"; `message.preview` "Preview"; `message.text` "Text"; `message.before`
  "Text before"; `message.after` "Text after"; `message.between` "Text between"; `message.plural` "Forms of {name}";
  `message.select` "Cases of {name}"; `message.form.zero` "Zero"; `message.form.one` "One"; `message.form.two` "Two";
  `message.form.few` "Few"; `message.form.many` "Many"; `message.form.other` "Other"; `message.exact` "Exactly {n}";
  `message.empty` "Empty: nothing shows here."; `message.empty_form` "Empty: these numbers take the form Other.";
  `message.empty_exact` "Empty: this number takes its usual form."; `message.empty_case` "Empty: this case takes
  other."; `message.no_number` "No number (#) in this form. Fine where the number is not wanted.";
  `message.number_only` "The number (#) goes only into a form of a number."; `message.braces` "Braces are not typed
  here: a value comes by its button above."; `message.missing` "Missing: {names}. Insert it by its button above.";
  `message.foreign` "The source has no {names}."; `message.tag_lost` "Missing mark: {names}. Select the words and press
  its button."; `message.extra` "The language has no such form: this text never shows."; `message.quote_trap` "An
  apostrophe right before a value reads as a quote and hides the value: add a space or write ’."; `message.unread`
  "This text is not a message the editor reads: it is shown as it is and never rewritten.".

### Removed
- `--redz-step-edge` and `--redz-step-top`, through which a `step-list` with bodies told its icons its steps' padding:
  the icons need them no more. A removal in a minor release, as Semantic Versioning allows while the version is 0.x; a
  page that sets them can drop the line, which does nothing now.

### Fixed
- A `step-list` inside a `step-list-body` showed its icons 8 px below their words and its steps 12 px in from the
  body's edge: it took the outer list's padding for its own. A step's icon now takes its place from the start of its
  step's content, so it stands before its name in a list at any depth, and at any padding a page gives the step, where
  it used to stay at the step's corner (the ERP's report, 2026-12-15, from its update window). The docs show a step
  with steps of its own.
- The Arabic docs named Thai by a row of nonsense, "الالأرض الشماليةية"; it reads "التايلاندية" now.

### Changed
- The docs' English word for the QR scanner's `scan.torch` is "Flashlight", in American English as every word of the
  docs, not "Torch"; the key keeps its name, the camera constraint's.

## 0.54.0 - 2026-12-15

### Added
- The QR scanner, a package of the release from `qr/` - `css/redz-ui-qr-scan.min.css` and the module
  `js/redz-ui-qr-scan.min.js`, linked apart or on demand: an empty `<div class="qr-scan">` shows the device's camera
  with a frame and reads the QR code held in it, and a code read fires `redz:scan`, `{text, from}`, on it - `from` is
  `camera` or `photo`. The page cancels the event for a code it does not take: the scanner shows `scan.wrong` and reads
  on. The camera starts when the scanner comes into view - by itself where the browser already allows it, else on a
  press - and stops whenever it is out of view: its dialog closed, its panel hidden, the page in the background. The
  back camera first, the front one by `data-qr-scan="front"`; a person's switch is kept on the device and wins. A torch
  where the camera has one, a back camera zoomed to 1.5 where it zooms, a beep by `data-qr-scan-sound`, a vibration where
  the device has one. Refused, missing and busy cameras are said in the same box, each with its way out, and a photo
  reads where the camera cannot. The browser's `BarcodeDetector` reads where it reads QR codes; elsewhere - Safari on
  every iPhone, iPad and Mac, Firefox, Chrome on Windows - the library's own reader, in plain JavaScript: no
  WebAssembly, no change to a Content Security Policy. Nothing leaves the device and no picture is kept (tourism's
  order, 2026-12-15, for its check-in desk; shape agreed with it).
- `REDZ.ui.qrRead(image)`: the text of the QR code in a picture - a file, a bitmap, a canvas, an image or a video's
  frame - or `null`.
- The texts `scan.*` of the scanner, and `js/redz-ui-qr-scan.d.ts`, its types for an editor.

### Fixed
- In Firefox before 133 and Safari before 18.4 a modal dialog's toasts stood at the dialog's corner over its footer's
  buttons, not at the screen's corner: those engines make a size container - every dialog is one, for the width
  prefixes - the containing block of its fixed descendants. The toast now measures where its stack stands and docks it
  above the footer where the dialog holds it, as it does in every engine in a dialog the page gives a transform or a
  filter. Found on CI in Firefox 132, the floor's; it was there since 0.52.2.

### Changed
- The main script's budget is 67 KB gzipped, from 66, for that repair.

## 0.53.0 - 2026-12-15

### Added
- `data-document-only="app"` on a document's link: the window opens only inside an app, where a plain link to the
  file would trap the person - an app added to the Home Screen of an iPhone or iPad, which shows a file with no way back
  (WebKit bug 290847), or a WebView of an Android app, which shows no PDF at all. The library knows the first by
  `navigator.standalone` on a touch screen, the second by the brand `Android WebView` or the `wv` of its user agent.
  Anywhere else it leaves the press to the browser and the link opens as written, `target="_blank"` included: a file
  people upload, with no pages the server draws, opens in the browser's own viewer on a computer, better than a window
  with no preview. The head holds such a press only inside an app, and a browser on a page that links its packages on
  demand loads no window for such links (the ERP's order, 2026-12-15, for the PDFs its people upload).
- `document.none.save`, an optional text: no preview where Share is hidden. Without it the window says `document.none`.

### Changed
- In a WebView of an Android app the window's Share is hidden, unless the app gives the page `navigator.share`. There
  Share downloaded the files it made, and a WebView drops such a download with no word. Download stays a link to the
  PDF, which the app downloads or not; the page cannot tell which.

### Fixed
- In an app on the Home Screen of an iPhone or iPad, a press held from the head on a document's link whose
  `data-document-pdf` is its own `href` was followed when the window's script never came - into the file, with no way
  back. It is dropped, as the press on a link with no `data-document-pdf` is.

## 0.52.3 - 2026-12-14

### Fixed
- A date-pick's month and year lists had neither an id nor a name, and Chrome reported each of them in its Issues panel
  ("A form field element should have an id or name attribute") on every page with a calendar; they are now named by
  the picker's own id, `redz-date-N-month` and `redz-date-N-year`. They still have no name, so a form does not send them
  (REDZ CMS's order, 2026-12-14, found by its probe on its first date-input).
- The passport did not name four classes the scripts put on a page: `date-pick-clear`, and the editor's
  `editor-checks`, `editor-facts` and `editor-raw`. A project's check of unstyled classes reported them (REDZ CMS's
  order, 2026-12-14). They were handed to a helper as its argument, which the build's collector of hooks did not read.
  It now reads the first argument of a helper whose first parameter is named `className`: a const of its own script,
  or a method that any script calls. The hooks gained exactly these four.
- Two examples of the docs raised Chrome's "An autocomplete value was assigned to the id or name attribute": the inline
  edit's `name="company"` and the save bar's `name="name"`. Both are a record's fields, not the person's own, so they
  now carry `autocomplete="off"`, which Chrome 159 accepts. Every docs page, the demos and the root page now raise no
  issue in Chrome's Issues panel, measured by its audit protocol.
- Checks fieldNames and passportNames (new): red on 0.52.2 in Chrome 159 and Firefox 162. They found 16 fields of
  docs/all.html with neither an id nor a name, and the four classes.

## 0.52.2 - 2026-12-13

### Changed
- A modal's toasts on a computer stand at the screen's corner beside the dialog, as the page's do, and dock inside it
  above its footer only where they would meet it there - a dialog that fills the screen, a drawer at that side, a phone,
  a narrow window (the owner's pick, 2026-12-13). Since 0.41.0 they stood inside every modal above its footer, and in a
  short dialog they covered the end of its body - the buttons of its last rows - until closed. The stack stays in the
  dialog, so it is not inert and its live regions speak; the corner is where the page's stack stands, measured against
  the dialog as it is laid out, each time the stack, the dialog or the window changes size; while the dialog's opening
  runs its scale holds a fixed stack inside it, so it stands docked until the opening ends. Check toastCorner: red on
  0.52.1 in Chrome 159, a toast with Undo over both rows' buttons of a short dialog, in either direction.

## 0.52.1 - 2026-12-13

### Fixed
- A big page cost the browser's main thread on load and at each change, most in WebKit (the tourism pack's order,
  2026-12-13: its day screen on a busy day, 107 bookings and 11,300 elements, heavy on an iPhone and an iPad). A
  `table-stack` laid its whole table out again at every change in its rows, a cell's words included - a day list writes
  a number in a cell at each tick -, taking `data-stacked` off to measure it and putting it back. Now a table is
  measured as it stands, and a stacked one is laid out as a table again only where its room may hold it now: its width
  as a table when last measured against the room, or, where the CSS made it cards, a room whose width changed. It is
  fitted as its room's width or its own changes and as rows come or go, not as a cell's words change, every table read
  before any is written, once a frame at most; one in a part `content-visibility: auto` skips is left alone until it
  shows. The custom properties of `data-color` and its kin are written for the attribute that changed alone, and only a
  value that changes. And no part reads the layout while the library starts, where five reads forced the whole page's
  layout between the parts' writes: a dialog's `data-page-fits` is first written as a layer opens, a `nav-overflow`
  folds, a side navigation is placed and a `table-scroll` is measured in the first frame, a `table-stack` is fitted in
  its observer's first turn. Measured on that page in Playwright's WebKit and Chrome on a fast Mac, medians: a tick 82
  to 18 ms in WebKit at 1280 px and 58 to 13 at 390, 70 to 29 and 62 to 25 in Chrome; the main thread blocked on load
  802 to 626 ms in WebKit at 1440 px, 168 to 134 in Chrome, and on a week of 42,800 elements 2989 to 2324 in WebKit.
  With the package stylesheets linked in the head as well (README, packages on demand), 455, 101 and 1340. Checks
  stackQuiet and stackSkipped: red on 0.52.0's script in Chrome 159, `data-stacked` taken off and put back six times for
  three words and a skipped table measured.
- A calendar out of sight as the page loads - a `date-pick` in a closed dialog, popover or details, or under `hidden`,
  and every `date-input`'s closed months - draws the day in reach alone, and its other days as it opens: a dialog or a
  popover before it shows, where the engine tells (`beforetoggle`), else as its `open` or `hidden` changes, before the
  next frame; the day in reach keeps its place in the order of focus and its name meanwhile (the tourism pack's order,
  2026-12-13: two closed months drawn at load on its day screen). Measured in Playwright: a closed month built in 22 ms
  in WebKit against 33, two months in 21 against 47, in Chrome 6 against 34 and 7 against 67. Check pickLate: red on
  0.52.0's calendar in Chrome 159, every day drawn in the closed dialog.

## 0.52.0 - 2026-12-13

### Added
- The document window draws a document in the formats its door offers (the tourism pack's order, 2026-12-13: a
  voucher on A5 or A4, upright or turned, the choice kept by the company). The door's answer may name them -
  `format`, and `formats: [{format, door, pdf}]`, each a size and a turn such as `a5-landscape` with its own door's
  and PDF's addresses, which the server makes as it likes: the library names no query parameter - and give each page
  its sheet's size, `mm: [w, h]`. With two formats and more a strip under the head offers the sizes (A4, A5, Letter)
  and Portrait and Landscape, the turn the size shown is not drawn in unavailable (texts `document.paper`,
  `document.orientation`, `document.orientation.portrait`, `document.orientation.landscape`); a label wraps with its
  buttons, onto a line of their own on a phone. A choice asks that
  format's door, its pages dimmed and the strip and the foot waiting meanwhile, then shows the new pages, takes that
  format's PDF for Download, Share and Print, keeps the focus on the choice, and fires `redz:document-format` on the
  link, bubbling, `detail` `{format, previous}`, for the page to keep; a door that fails is said and the format stays.
  An answer whose formats are not all of that shape, of the page's origin, shows no strip. The docs' Voucher V-104
  shows three formats. Checks documentFormat and documentFrame: red on 0.51.0's script in Chrome 159 (no strip, no
  frame).

### Changed
- Print on a computer prints the PDF itself. Measured by hand first, on the owner's Mac with a printer: Safari 27.2
  never takes a sheet's size or turn from a page's CSS - its dialog keeps its own paper - and printed the pictures
  scaled, an A4 landscape page at 71%, an A5 portrait one enlarged; the PDF in a frame it printed at its own size,
  the 100 mm line 100.5 mm, turned onto the sheet where wider, with no headers. Chrome and Firefox printed the frame's
  PDF at its own size too. So the window loads the PDF into an inert frame of its own once the pages are shown, and
  Print prints it there, within the press - where the browser shows PDFs itself (`navigator.pdfViewerEnabled`): one
  set to download them would save the file at every opening. The frame is trusted 300 ms after its load, when it holds
  a PDF and not a sign-in page answered in its place. The PDF's address must answer inline and let the page's own
  origin frame it. In Safari the frame is not drawn at all: it prints one that is not, and one drawn beside the
  window's scrolling pages drew them off their place, over the strip and past the window's edge, once a format was
  chosen (Safari 27.2 on the owner's screen; the same on the system's WebKit shot by its window's own pixels, which a
  snapshot and WebDriver, painting anew, miss). Before that, on a phone or a tablet - iOS draws a frame's PDF as one picture of its first page -,
  and with no frame, Print prints the pictures, each sheet its page's size with no margin where the door gives `mm`:
  Chrome and Firefox then print a page at its own size on the dialog's paper. The document's script grew from 5.8 to
  7.2 KB gz: its budget from 6 to 8 KB.

### Fixed
- A print that started nothing, its window closed and another document opened within the two seconds the window
  watches: the watch took the new document for one that cannot print and sent its next Print to the share sheet. It
  watches only the document it printed now. documentPrint: red on 0.51.0's script in Chrome 159.
- README.md gave the crop's script a budget of 10 KB, 11 since 0.51.0, and named no budget of the sign-in and the
  proof: the build holds the README's sentence of the packages' budgets to its own now, as it held the main ones.
- In Safari a document of one page printed on two, the second blank, from a window taller than the page area (the
  tourism pack's job order on 0.51.0, 2026-12-13, Safari on macOS). Measured by printing to PDF through the system's
  WebKit, as Safari prints: its print gives viewport units the window's height and media queries the window's width,
  where Chrome and Firefox give the page area's. So the window's paper capped each picture at a window's height, and the
  body's `min-block-size: 100dvh` made every short page a window tall - a blank sheet after it. On paper the body, `app`
  and `page-center` keep no viewport minimum now, and a document's picture is at most the page area tall by a chain of
  percentages, which every engine resolves against the page. With them: a portrait document with a landscape page
  printed that page on two sheets in Chrome and Firefox too, with the print's margins; and from a window 64rem wide or
  more Safari printed the side navigation, its print rule outweighed by the screen's. On 0.51.0's stylesheets 16 of 36
  documents of one and three pages - A4 and Letter, margins none, even or wider at top and bottom, a window 700 and
  1300 px tall - printed wrong in WebKit, 6 in Chrome 159 and in Firefox 162, and a short page, an `app` page and a
  `page-center` page printed two sheets in WebKit from the taller window; now every one prints one picture a sheet, as
  many sheets as pages, in all three and in Chrome 130.
- `js/redz-ui.d.ts` typed no `minlength` and `maxlength` for `REDZ.ui.prompt()`, which takes them since 0.51.0: an
  editor marked `REDZ.ui.prompt({maxlength: 64})` as an unknown property (REDZ CMS on 0.51.0, 2026-12-12). Both are
  typed, as numbers. The build held the declaration files to the scripts by the calls' names alone; it now holds the
  options too: where a function of `REDZ.ui` takes a parameter apart in its own signature - `prompt`, `confirm`,
  `toast`, `download`, `brand`, `qr` -, the names it reads are the ones its declaration types, and no others. Red on
  0.51.0's declaration file by those two names, and on a difference planted either way in each of the six.

## 0.51.0 - 2026-12-12

The document window made to work in an app added to a phone's Home Screen. What it stands on was measured, not
assumed: a stand page with one button for each mechanism, walked by a UI test in a web app installed on iOS 18.5, 26.0,
26.4 and 27.2 simulators, and by the DevTools protocol in Chrome 133 on an Android 16 emulator, in a tab and installed.
In the installed iOS app a link to a same-origin PDF - plain, with `download`, sent as an attachment, with
`target="_blank"`, by `window.open` - shows the file with no control at all, on every version; `print()` prints on
18.5, 26.0 and 26.4 and does nothing, without an event, on 27.2; the share sheet takes files on all of them, a PDF's
with Print and Save to Files; a sheet opens up to four seconds after a press and is refused from the fifth. On Android
all of it works, in a tab and installed.

### Added
- `data-document-pdf` on a document's link names the PDF apart, so that the `href` can be the document's own page -
  plain HTML the server draws, the pictures in a column and a link back: what a press gets when no script takes it,
  below the floor too. Without the attribute the `href` is the PDF, as in 0.50.
- A press at any moment opens the same window: `js/floor.min.js`, first in the head, now holds a plain press on a
  document's link or an image's `data-zoom` link made before the script that opens it is alive - the link busy, nothing
  followed - and hands it over the moment the script is there. A script that never comes lets the press go: at
  DOMContentLoaded when nothing on the page can open the link, else after ten seconds; the link is then followed as a
  link, except to a file inside an app on an iPhone's or iPad's Home Screen, where the press is dropped. The scripts
  speak through `Symbol.for('redz-ui.hold')`: `expect(kind)`, `take(kind, open)`.
- The device's Back closes the document window and leaves the page - a phone's Back button, the swipe from the edge, a
  browser's arrow. While open the window holds one entry of its own in the history, of the page's address, the page's
  own state kept beside its mark, and takes it out when it closes another way.
- A door that fails is said, with a way on: an answer that is not 2xx or not of the door's shape - a sign-in page when
  the session ended -, or none within twenty seconds, shows "The document could not be loaded.", a button that asks
  again and, when the `href` is the document's page, a link to it. A page's picture that fails is asked again by
  itself, twice, and then offers the button under its place.
- The window says what it has to say under its head, for eight seconds, and to a screen reader. New texts:
  `document.failed`, `document.retry`, `document.open`, `document.ready`, `document.print.sheet`,
  `document.print.none`.
- `data-track-save` on a tracked form names the save bar's Save button while that form is the only changed one (the
  ERP's rules form, whose save opens a review: "Check and apply").
- `REDZ.ui.prompt({minlength, maxlength})`, passed to the field (REDZ CMS's order, 2026-12-11): the browser counts
  `maxlength` in UTF-16 code units.
- A plain `<button type="button">` in an `app-banner`'s words, with no `btn`, reads as the banner's link - its text
  color, an underline, no box, a focus ring in the text color - on every tone (REDZ CMS's order, 2026-12-12: a press
  that leaves no page is a button, not a link in disguise).

### Changed
- The document window's Share makes a file in the press that asks for it and hands it to the sheet while the press
  still lives; a file that comes later is kept and said - "The file is ready: press again." - and the next press
  shares it at once. 0.50 made every file as the menu opened, all pages too; now only the page in view and the PDF are.
  The text `document.wait` is no longer read: a removal, in a minor release while the version is 0.x.
- Print is watched: where `print()` starts nothing within two seconds, the PDF goes to the share sheet, whose Print
  prints it, and the window says "Choose Print in the share sheet."; from then on Print goes there at once, until a
  print is seen to begin. Without such a sheet the window says to download the PDF.
- The PDF fetched for the sheet is checked to be a PDF: a sign-in page answered in its place is said, never shared
  under the document's name.
- One rule for the ring of every focus that moves (`js/focus.js`): after a key's press the part shows its ring, after
  a tap or a click none, whatever the browser would guess; a field that takes text shows it always, and a move that
  points at a part shows it by name - the field a save refused, an inline edit refused. Every `focus()` of the scripts
  and the packages goes through the module - menus, tabs, the viewer, the save bar, chips, uploads, the calendar, the
  crop and document windows, the editor's toolbar and cards -, and the build refuses a bare `focus()` beside it; the
  editor's moves inside its frame, the typing surface, stay its own. The last input is one for the page, a frame of the
  editor included; a press held from the head hands its own over. Measured first, after real taps in a web app on the
  iOS 27.2 simulator and in a Safari tab: a script's `focus()` after a tap rings nothing there; a modal dialog's own
  focus rings its first part, and so does the focus a closing dialog gives back; focusing the same part again changes
  nothing, and only a blur and a focus without the ring takes it back. So after a pointer's press the browser's own
  moves, and a page's own `focus()`, lose their ring that way, and the blur and focus it takes reach no other listener:
  the page sees one focus. A part that has the focus already gets the ring the library asks the same way. Chrome before
  145 and Safari before 18.4 have no `focusVisible` and keep their guess. The document window's own count of the last
  input is gone. Two budgets rise with the module: the main script's from 65 to 66 KB gzipped (65.0 now), the crop
  package's from 10 to 11 (10.0 now).

### Fixed
- The document window's Download ended on a file with no way back in an app on an iPhone's or iPad's Home Screen, and
  so did the download that followed a share that failed: there Download now hands the PDF, fetched as the window
  opens, to the share sheet (Save to Files), and a share that fails is said. Its Print did nothing there on iOS 27.2,
  and in a Safari tab once the page came back from the back-forward cache: see Print above. Checks documentInstalled,
  documentPrint, documentShare, documentBack, documentHold: red on 0.50.1's scripts in Chrome 159; the window itself
  walked in the installed web app on the iOS 27.2 simulator - Download and Print open the sheet with Print and Save to
  Files, a page's picture the sheet with Save Image.
- A press on a document's link, or an image's, before its script was alive followed the link to the file - in the
  installed iOS app, a screen with no way back.
- A modal dialog opened by a tap rang its first part on an iPhone - Cancel in `REDZ.ui.confirm()`, the first button
  of a page's own dialog - and the part a closing dialog gave the focus back to rang as well (iOS 27.2, the installed
  web app and Safari; 0.50.1 covered the document window alone). Check focusRing: red on the previous build's scripts
  in Chrome 159 with the page focused (a part given the focus back rang after a pointer, another script's ringed focus,
  a modal's first part and the part it returned the focus to rang, the viewer's link took no ring asked while it had
  the focus); on the iOS 27.2 simulator, in the installed web app after real taps, Cancel of a confirm and the first
  button of a page's own dialog rang on the previous build and ring no more, a menu's first item rings on neither.
  Clean in Chrome 159, Firefox 162, Chrome 130 and Safari Technology Preview 27 on docs/all.html.
- The document window's entry in the history doubled when the window was opened again the moment it closed, while
  the step back that takes its entry out was still on its way. Firefox drops a step back that a `pushState` follows
  (measured in Firefox 162: no `popstate`, both entries kept): a second entry of the window's stood on the first, one
  Back then closed nothing, and a closed window left an entry behind. Chrome ran the step after the new entry: the
  window just opened closed by itself. Now nothing is pushed while the step is on its way - the window takes its entry
  when the step lands, or after three seconds without it -, an entry the window left under the page is taken up again, not
  doubled, and a step onto one with no window open goes on out of it. Check documentBack, with a window opened again
  as it closes: red on the previous build's script in Firefox 162 (after one Back the window stayed open) and in
  Chrome 159 (the window just opened closed, the next Back left the page). No person presses that fast; the checks
  did, and the first whole run of docs/all.html in Firefox showed it.
- The probes held two behaviour checks named `reveal`, so the earlier one - a password field shown and hidden - never
  ran: it is `passwordReveal` now, clean, and the build refuses two checks of one name.
- `php tools/probe.php --behave=NAME,…` runs the named behaviour checks alone, on docs/all.html, in each engine named:
  a check's red and green in a real engine without the page's whole run.
- With a tracked form changed, a press on an image's `data-zoom` link or a document's link asked "Save and go /
  Discard / Stay" before opening its window, though it leaves no page. Check trackSave: red on 0.50.1's script.
- A `table-group-divider` line left out a cell of the group above that spans rows to the group's end: under it the
  row's faint 1px line stayed, at 1.26-1.63:1 (the tourism pack's journal on 0.50.1, 2026-12-11: an order of several
  bookings carries its first cells as `rowspan` cells in its first row, and the line broke under them). The line is
  drawn under the last row's cells and under every cell whose `rowspan` is the rows left to the group's end, up to 20,
  beside a toned row as 0.50.1 drew it; a cell that ends before keeps the row's line. Check dividerSpans: red on 0.50.1's
  stylesheet in Chrome 159 (1px faint under a span of 2, 3 and 9 rows, beside a danger row too, both themes).

## 0.50.1 - 2026-12-11

### Fixed
- A `table-group-divider` line between a plain row and a toned one stood at 2.89:1 on a danger row's tint in the light
  theme (the tourism pack's walk of 0.50.0, 2026-12-11: its sales journal's line between orders, where an order's last
  row is plain and the next order's first is toned): 0.50.0 darkened the strong border inside a toned row only, so the
  line on a plain row's cells kept the page's. The line beside a toned row, above it or below, now takes the toned
  row's strong border, in a wide table and a stacked one, where the line is the next body's. Check dividerTones: red
  on 0.50.0's stylesheet in Chrome 159 (2.89:1, the pack's figure, wide and stacked), clean in Chrome 159, 130 and
  136, Firefox 162 and Safari Technology Preview 27.
- The document window opened by a tap or a click rang its pages with the focus ring, and closed so the link (the
  tourism pack's report through redz-build, 2026-12-11: WebKit at 390 px). Safari focuses no link or button by a press,
  so it took the script's focus that followed for a key's; the native focus of a modal dialog, on its first focusable
  part, came first besides, and a second focus of the same part changes nothing. The window's title now takes the
  modal's focus (`autofocus`, `tabindex="-1"`, as WAI-ARIA's dialog pattern places it on a long one), the script
  moves it on to the pages, and both of its moves ask `focusVisible` of the last press: a ring after a key's, none
  after a pointer's. Chrome before 145 and Safari before 18.4 have no `focusVisible` and keep their own guess. Check
  documentFocus: red on 0.50.0's script in Safari Technology Preview 27 (the pages and the link rang after a pointer)
  and Chrome 159, clean in both and in Firefox 162.

## 0.50.0 - 2026-12-11

### Added
- The document window, a package of its own: `css/redz-ui-document.min.css` and `js/redz-ui-document.min.js`, on
  demand by `data-packages` for a link with `data-document` (the tourism pack's order: a PDF link in a web app added to
  a phone's home screen replaced the app with the PDF and left no way back, and an Android web view shows none). A
  link to a PDF with `data-document` - the address of a door that draws its pages, in the ERP a part of the kernel -
  opens the PDF over the page, in the top layer, over an open dialog too: its pages as pictures in a column, in the
  page's theme, the whole screen on a phone and a large window on a computer. The door answers one GET of the same
  origin with `{name, pages: [{src, width, height}], total}`; `total`, when it drew fewer pages than the document has,
  makes the window say how many it shows beside a download. An empty `pages`, a refusal or an answer of another shape
  shows that no preview can be had, and the window still downloads and shares the PDF. Zoom by buttons, two fingers, a
  trackpad's pinch and + and -; Share opens a menu - this page as a picture, all pages as pictures, the whole PDF -
  whose files are made as it opens, so the press that shares hands them to the device's share sheet at once, and
  where the device shares no files they download; Download is the PDF by its name; Print prints the pictures, a wide
  page on a landscape sheet. Words from the page's texts `document.*`. The window GETs only what its link declares, of
  the same origin, read-only: the door's answer and, for the share sheet, the PDF. Budgets: 2 KB of styles, 6 KB of
  script.

### Fixed
- A toned table row's tint lies 85% over the ground, and in the row the strong border, `--redz-border-strong` - a check's
  box, a field's frame, a product's own line on it -, moves 12% of the way to the body's words: on 0.49.0's tints it fell
  to 2.56:1 under the pointer in the light theme, now it holds 3.3:1 at worst, at rest and under the pointer, 3.1:1 on a
  striped row, in both themes, and the tones still read apart.
- The chosen one of a set - a checked `btn-check`'s label, a button with `aria-current`, the pressed one of a
  `btn-group` - stood 1.2:1 from the others on a plain or text button, in both themes, with nothing else to tell it
  (REDZ CMS's report): it is filled with the body's text color under the ground's words, 13:1 and more from the others.
  An outline tone keeps its color, a solid, subtle or link button its hover, and a toggle alone - a password's eye, a
  carousel's play - its soft ground, as its icon says which.
- The dialogs' page says that a `vstack` inside a sheet's body grows with it, as Bootstrap's does: a wrapper that keeps
  its own height takes `d-flex flex-column`.

## 0.49.0 - 2026-12-10

### Changed
- The colors are Bootstrap 6's (6.0.0-alpha.2): its palette in OKLCH, its blues, greens, reds, yellow and sky blue, its
  greys, grounds and subtle fills, in both themes. Where a pair of Bootstrap 6's own falls under WCAG AA, the library
  takes a stop of the same scale that holds it: white words on a darker blue, green and red button; a field's border,
  a link and a tone's words a stop darker in the light theme; on the dark theme's raised and hover grounds the muted
  words and the field's border a stop lighter. Every pair the library draws still reads at 4.5:1, every border, mark
  and focus ring at 3:1. The warning and the info tones are filled light with dark words; the secondary tone is a light
  grey with dark words in the light theme. The values of the tokens change, not their names: a project that set its
  own keeps them.
- A tone's solid color is now only a fill under its `-contrast` words. Where the library drew it as words, a line or
  a mark - the save bar, a stat's change, a toast's mark, the rating's stars, a chart's series, the calendar's rings,
  the editor's outlines and marks, `border-TONE`, `edge-top-TONE`, `edge-start-TONE` - it takes the tone's `-text` or
  `-fill`, which also follow a white label's colors there. A failed or kept step's words, drawn in the tone's `-fill`,
  take its `-text`.
- A solid button's hover moves its fill away from its words, so they read better on hover in either theme; it went
  toward the body's text, which lightened a dark fill under white words in the dark theme. A toned table row's muted
  words lie halfway between the faint and the body's, to hold 4.5:1 on every tone.

### Fixed
- A title's tooltip that a keyboard's focus or a tap showed lets a press through to what lies under it (the tourism
  pack's report): a focused button's tooltip over a toast took the tap meant for its Undo, which hid the tooltip and
  did nothing else. One a mouse or a pen showed, or came onto the element of, still takes the pointer, so it can rest
  there (WCAG 1.4.13). After a touch, a mouse's hover counts once the mouse moves: WebKit hovers as a mouse where a
  finger lifted when the page draws a titled button there, and that tooltip took the next tap too.

## 0.48.1 - 2026-12-09

### Fixed
- `REDZ.ui.swap()` leaves no time-input or date-input without its face (the tourism pack's order). A field with an id
  whose copy had not changed stayed alive, already hidden by its box's build, and went into the box the server sent
  anew, which then found no field to build over: the field was gone from the screen, and a period whose other day had
  changed was drawn as one day. A box the library builds over its fields - a time-input, a date-input, a date-pick, a
  pin - is now one part, by its own id or its first field's: unchanged, it stays whole, its face, its value and its
  focus; changed, it comes new whole and builds. A label the swap brings anew names a time-input or a date-input it
  kept, as the one it replaced did. A pin's field kept the same way would also have answered its last digit twice.

## 0.48.0 - 2026-12-09

### Added
- `REDZ.ui.prompt()` asks a time in the library's time input, and a date or a day and its time in the calendar
  package's date-input where the page links it; `min` and `max` bound the value, a day's also by `today`, `now` or a
  count of days from today, counted in the page's time zone. An empty answer that is not required is `''`.
- Packages on demand: `data-packages` on `<html>` names the release's folder, the one that holds `css/` and `js/`, and
  the library's script links a package the first time its markup is on the page - the calendar for a date-input or a
  date-pick, the frame for a `.frame`, the charts for a chart, the QR code for `data-qr`, the media library's
  stylesheet for a media grid -, the stylesheet first; a page without that markup loads nothing of it.
  `data-NAME-src` and `data-NAME-href` (`data-calendar-src`, `data-frame-href`) name one package's script and
  stylesheet by their own address, before the folder, and either alone links that much of the package (the ERP's
  order: a date field in a dialog every page has). The script waits for the page's own scripts; a package whose script
  is on the page, from any address, loads nothing more, and a second copy of the calendar, the frame, the charts or the
  QR code draws nothing. The library loads nothing a page does not name.
- The frame package, `css/redz-ui-frame.min.css` and `js/redz-ui-frame.min.js` (REDZ CMS's order: a letter shown as it
  will be read): a `.frame` shows a same-origin document whole on a tray, `data-width` pixels wide (`"640"`, `"375"`)
  or as wide as the frame (`"fill"`), as tall as the document as it loads and grows, scaled down when that width is
  wider than the frame; a `max-h-*` utility gives it a scroll inside. A btn-group of `btn-check` radios whose
  `aria-controls` names the frame switches its width, and a new `src` loads under `aria-busy`.
- `font-sans`, the utility of the system's sans-serif face, `--redz-font-sans`: a letter's text part in a `log` reads
  as text, not code.
- The release's minifier, `tools/dist/min.php`, joins and names a script that loads a module by `import()`.

### Changed
- The main script's budget is 65 KB gzipped, on the owner's word: room for the packages on demand.
- A stacked row's `table-actions` take a place by what the row is (REDZ CMS's order, the owner's pick C): in a list
  to act on, with no field outside the check and the actions, they stand at the end of the card's title line, the head
  wrapping beside them; in a row of fields they keep a line of their own at the card's end, after the fields they
  save. They flowed after the last cell like any other, beside a value in one card and alone under the cells in the
  next.

### Fixed
- A link in an `app-banner` reads as a link on every tone: it takes the banner's text color and keeps its underline,
  and its focus ring is that color too (REDZ CMS's order: on the light theme's warning banner it was the page's link
  blue on amber and failed the contrast).
- A value a script sets right after a form's reset stays in a time input, a date-input and a date-pick: the reset put
  back the values they came with a moment later and wrote over it (the ERP's report: every edit window that resets its
  form and fills it sent nothing). A reset that a later listener cancels keeps every value.
- `focus()` on the input of a time input, a date-input or a date-pick reaches its face - the hours, the face, the end's
  day or the day in reach - and so does its `autofocus`: a dialog whose first field is such a box opened on its close
  button.
- A date-pick or a date-input inside a form draws its choice again after the form's reset in Firefox: its words were an
  `output`, which a reset empties there as the HTML standard asks, and the box stopped drawing. They are a `status` now.
- A title's tooltip no longer freezes a page in Safari Technology Preview 27: at a phone's width, a tooltip shown at once
  (`data-tooltip-delay="0"`, as the ERP sets) over the tourism pack's map window, a full-screen modal dialog, hung the
  page at the press that followed. The tooltip the script places now runs none of the anchor rules' fallbacks
  (`position-try-fallbacks`): it never needed them, and Safari hung on them.
- `REDZ.ui.prompt()` asks a number, an email or a date as it asks a text: it threw, selecting the text of a field that
  has no selection.

## 0.47.1 - 2026-12-08

### Fixed
- Today, when it is not to pick in a month of days - a box whose first day is tomorrow -, is struck through and grey as
  every such day, framed by a thin grey line alone: it kept today's tint, frame and bold number and looked ready to pick
  (the tourism pack's report: a booking form whose first day moves to tomorrow once today's times are past).

## 0.47.0 - 2026-12-08

### Added
- `--redz-app-header-height`, the app header's height, 56 px: the side navigation, a table's sticky head, the scroll
  padding of a link to an anchor and the picture of a waiting main column all measure from it, so a product that sets
  another height on `:root` moves them with it. `--redz-app-logo-height` gives the header's logo another height.

### Changed
- A product's logo in the app header stands 48 px tall, 8 px less than the header, where it stood 28 px, on the order
  of the tourism pack (a nearly square logo drew 29 by 28 px and was hardly seen). It is still at most 160 px wide, so
  a square logo takes the whole height and a long one stops at 160 px, its picture kept whole; under a 576 px header it
  narrows where the header is full. The header is 56 px tall, where it was 52.
- The main stylesheet's budget is 41 KB gzipped, where it was 40.

## 0.46.1 - 2026-12-07

### Fixed
- A form field holds its parts within its width: its one column took the width of its widest part that does not wrap,
  so a date's face with its weekday's name, or any line kept whole, ran past a phone's card and pushed the page sideways
  (the tourism pack's report: a period's face at 390 px). In a row of fields a field still takes the width its parts
  need.

## 0.46.0 - 2026-12-04

### Changed
- A table's head wraps between its words where the table is short of room, as Bootstrap's does: a head held one line,
  so a table's least width held on its heads' words, and a `table-stack` of short values under long heads turned into
  cards on a wide screen (redz-build's order: a hub's nine columns of one-digit badges were cards at 1280 px). While the
  room allows, each column is as wide as its longest line and nothing wraps; `text-nowrap` keeps a head on one line.
  The heads stand on the bottom line, by their columns' values, and a sort's mark stays with its last word.

## 0.45.0 - 2026-12-01

### Added
- The sign-in package has a stylesheet, `css/redz-ui-signin.min.css`: the frame of a button that signs in at another
  service, on the order of REDZ.ID. `btn-service` on a link or a button draws the service's mark at its start in a
  square as tall as the button, 44 px, and the page's words centred on one line; a column of them is one width; with
  `btn-icon` it is the square alone, its words in `aria-label`. Busy, it keeps the mark and a ring takes the words'
  place; `aria-disabled` fades the mark. The look of each service is the page's, by `--redz-service-bg`, `-fg`,
  `-border` (each may be `light-dark()`, for the service's own pair), `-over`, `-hover`, `-press`, `-height`, `-mark`
  and `-rule`: each service's rules and its mark from its own kit are for the product that shows it, not for a library
  to hand on, so the library holds no service. `icon-tile-service` is the light tile of a service's mark in a row.
- `REDZ.ui.away(kind, url, keep, {busy})` holds the pressed button busy until the page is gone: whole again as the
  browser brings the page back from its cache, or after 10 s where the page never left.
- `hr-text`: a rule across with words in the middle, "or" between a form and other ways; the words read as they are,
  mirrored right to left by itself.
- `icon-tile-xs`: an icon tile in a line of text - a cell, a badge, the label of a check - at 20 px.

### Fixed
- A button made busy again while it is busy stays busy until the last of its promises settles: the first to settle
  ended it, and with `data-busy` words the later one could put the busy words back for good.

## 0.44.0 - 2026-12-01

### Changed
- Beside a choice, a menu draws the check at the start of the chosen item, not at its end, and every item beside the
  choice keeps the check's room there, so their words line up: the menu's own items when a `menuitemradio` or
  `menuitemcheckbox` is among them, a `role="group"`'s items when the group holds it. A listbox's option keeps its check
  at the end. In the shape the owner picked (B) on the ERP's order, so that a count can stand at the end.
- A badge in a menu item stands at the item's end, the numbers of a menu in one column, and a badge in a menu item or a
  text button is the tabs' compact count, its digits of one width (the ERP's order: a pack's item in the header, a
  region switcher with a count of work waiting, and a menu of the regions with a count each).

### Fixed
- The head bar of a stacked table is one band in the head's ground (`--redz-table-head-bg`), its cells on it: each cell
  wore the ground alone, patches on the card (the ERP's report, at 390 px).
- A cell of a stacked table that holds nothing, not even a space, takes no line in its card and stays in the table: it
  showed its column's label over nothing (the ERP's report).

## 0.43.0 - 2026-12-01

### Changed
- A `table-stack` is cards at any width where it does not fit its room as a table, not only under 576 px of its region:
  the library measures it as a table each time its room's width or its rows change, so it turns back as soon as the
  room has its width again, at the same width it stacked at. A `table-stack` in a `table-scroll` scrolls from 576 px, its
  held columns kept, and stacks only under it. Eight columns of fields and buttons ran past their card at 768, 1024 and
  1280 px (the ERP's report: every table read row by row is to be cards, not a sideways scroll).

### Added
- `data-stacked` on a `table-stack` while it is cards, for either reason, set before the frame is drawn: a page that lays
  its cards out further - a grid of its own in each card - selects on it and acts exactly when the library stacks it
  (billing's report, which guessed a width of its own).

## 0.42.1 - 2026-12-01

### Fixed
- A `nav-overflow` placed straight in a card lines up with the card header's padding, as a plain `nav` there does: its
  first link starts where the header's words start, and its "More" button keeps at least that room at the other end. It
  lay against the card's edge (the ERP's report: every tab bar of the ERP folds since December 1). The card page shows one.
- The views of the demo list fold into "More", as a `nav-overflow`, where they ran sideways at a phone's width.

## 0.42.0 - 2026-12-01

### Changed
- A chart's day labels fit its width: of the labels the page shows, the chart keeps every one, every second, every
  third... of them from the first - the smallest step at which none comes within 4 px of the next - and the others take
  `data-crowded`, out of sight and still read; again as the chart's width or the page's direction changes. A page may
  label every day and leave the step to the chart, at any width; one that labels every seventh day keeps its weeks. On a
  phone, 30 days with every third labelled ran into each other, "01.1104.11", as the page chose its step for a
  computer's width (billing's report, its statistics).
- A day's label is its text, centered under its column and moved inward at an edge just enough to stay inside the chart;
  the first and the last are no longer set to the chart's ends. Its box was the column and 2rem on each side: out of
  sight, as the chart clips it, but a measure of the page found it past a card at a phone's width.

## 0.41.1 - 2026-11-29

### Fixed
- A menu of moves inside a modal dialog moves the item in Safari again: a press on one of its items, which takes no
  focus there, gave the focus to the dialog, and the menu took that for the focus leaving it and closed before the
  click - so nothing moved. A menu now stays open while the focus goes to what holds it; a press outside it still closes
  it, as the browser's own light dismiss does (tourism's report, a moves menu in a dialog).
- A modal dialog that holds a list's menu of moves opens with no error after the page filled the list anew: its
  opening was taken for the menu's, and the handle of the list before, gone from the page, raised a TypeError. Only a
  popover is taken for the menu now, and only with a handle still on the page.

## 0.41.0 - 2026-11-29

### Changed
- A refused field of a tracked form is brought into view as a person would open its way, wherever it lies: its tab is
  selected and its fold opened as before, a `hidden="until-found"` region round it opens as find in page opens it - its
  `beforematch` fires, so a collapse's or a tree's button says it is open - a table row closed by `--toggle` opens by its
  button, and each closed dialog or drawer round it, the outermost first, opens by a press of its `command="show-modal"`
  button, which takes the focus back when the person closes it; `showModal()` opens one with no such button. A page that
  opens its dialog in its own way, not modal, cancels the `command` event and calls `show()`; a dialog left closed ends
  the reveal there. The bar's words are said in the dialog the reveal opened, since everything outside it is inert. The
  browser's own check before a save takes the same way, so its bubble shows on a field in a closed drawer (the ERP's
  sign-in rules by user type, a drawer per type inside the page's tracked form).

### Fixed
- A toast never covers the buttons at the foot. In a modal dialog or a drawer its stack stands inside it, at its end,
  above its footer, whose height the script keeps on the dialog as `--redz-dialog-footer-height`; it lay over the footer,
  so a toast with an action or a danger toast, which stay until closed, kept the footer's buttons covered - on a phone's
  sheet at every width, and the library's own danger toast of a dialog's failed save covered the very button to press
  again. On the page the stack stands above the save bar while it shows, 8 px over it; it lay over the bar's Save.
- With two modal dialogs open, a toast shows in the top one and a key combination presses only a button of the top one:
  both took the first open dialog in the page's order, so a toast could show in the dialog under the top one, which no
  one can reach, and a combination could press a button there.

## 0.40.0 - 2026-11-29

### Added
- A count or a dot on an icon button: a `badge` or a `dot` beside a `btn-icon`'s glyph sits on the glyph's top end
  corner - a count grows outward from it, a dot beside a count takes the lower corner - in the badge's and the dot's own
  tones, mirrored right to left, the same at 32 and 44 px. The glyph is cut 2 px around them, so whatever lies under the
  button shows through, its hover's and its pressed fill too, in both themes and in forced colors, with no ring painted
  in a color that may not be the one under it. A dot that is a button's only content stays where it is (the ERP's bell,
  its order X-104).
- The same badge or dot in a side menu's `app-link` stands at the link's end, and in a rail folded from it marks the
  corner of the link's icon, cut alike. A folded link's tooltip shows only the words a person sees: not its count, nor
  `visually-hidden` words written for a screen reader.
- A flush list right in a drawer's body meets the drawer's edges and its header's line, as in a card: a row's tint and
  its edge run from side to side and its words keep 16 px - where they had moved in by 16 px more as soon as one row
  was tinted or edged.
- The list group's page shows a work list - tasks and events, an inbox, the drawer behind a bell - made of the parts
  there are: `list-group-flush`, `list-group-header`, `list-group-actions`, `stretched-link`, `edge-start-danger`,
  `bg-primary-subtle`, `dot`, `accordion-flush` and a status line, with no part of its own.
- A field the browser holds to its own checks says why in the page's words, the new texts `field.*`, not in the
  browser's own language, which the page's `lang` never reached (Chrome and Firefox spoke the computer's language on an
  English page): a value missing - a text, a check, a group of radios, a select, a file -, too short or too long with
  the length now, an email or a web address, a pattern - with the field's `title`, as the browsers add it -, under or
  over the bounds, off the step with its two nearest values, a value the browser cannot read. Numbers come in the
  page's digits, days and times as its language writes them. As the browser checks the field - a send,
  `reportValidity()`, `checkValidity()` - it takes the words as its custom validity, so its bubble and its
  `validationMessage` say them; while the bubble shows, each edit words them anew and the field turns valid the moment
  it is right; they go as the focus leaves the field or its form is reset, and a click or Enter weighs them again
  before the send. Words a page or a widget sets itself stay its own, even set on every input as a phone field does,
  and a check the page has no text for keeps the browser's words. A time input's hours say the same words, where they
  passed the browser's on (the ERP's order for REDZ.ID's sign-in).
- The display classes take two more conditions: `touch:` under a finger - a pointer that is coarse and cannot hover, a
  phone or a tablet in the hand - and `mouse:` anywhere else, a laptop with a touch screen among them, so exactly one of
  them holds: `touch:d-none` hides a QR code on a phone, `mouse:d-none` a button that opens an app on a computer.
- The box that waits for a code to a phone, in the sign-in package: `REDZ.ui.phoneWait(box, {ask, proved, refused,
  keep})` draws REDZ.ID's state into the page's own markup - the line of the state from the page's template of it,
  written only when its words change, as a polite line written again may be read again; its tile; the call to make,
  on a phone a tap on its `tel:` link and on a computer the number large beside a QR code of that link, which the
  phone's camera turns into the call; the page's code field; the ways without a code that the state allows, one with a
  part of its own opened in place - a bot's link as a QR code, until its end -, any other leaving for its service; and
  "the code did not come" with its cooldown. It asks the state every 3 seconds while a call or an opened way waits,
  every 6 otherwise, never while the page is hidden and at once when it shows again. Words and look are all the page's
  (REDZ.ID's phone screens, handed over by the ERP).
- A sign-in elsewhere and back: `REDZ.ui.away(kind, url, keep)` keeps what the page needs in the tab and leaves; the
  page the service returns to, `data-return`, takes the service's answer out of its address bar at once and asks the
  page to post it by `redz:return`, with the address's parameters and what the tab kept, and the answer goes back to the
  page the tab left, where `REDZ.ui.returned()` gives it once. A demo return page shows the trip from the sign-in page.

### Changed
- The sign-in package's budget is 8 KB gzipped, from 6: the box that waits for a code and the trip take 1.8 KB.

## 0.39.1 - 2026-11-28

### Changed
- The main script's budget is 64 KB gzipped, on the owner's word: room for the engine pieces of REDZ.ID's sign-in by
  phone (a countdown to a deadline, a touch or pointer switch), the script at 61.1 KB of 62.

### Fixed
- Under a finger a stacked table's lone check - the select-all in its head bar, a check alone in a card's cell - answers
  in its 44 px again. Since 0.39.0 its whole-cell target took the box of the card or of the page, as a stacked table's
  cells are no columns and no positioned box, and every tap on a card landed on the head's select-all.
- A field with `data-warn` keeps the warning's tone in focus: its focus ring takes it, as its border does - as a refused
  field keeps the danger's since 0.39.0; a field, a select, a time, a day, a typed day, a typed period and a day with
  its time. The face of a time input or a date input with `data-warn` kept its warning's border at rest only: under the
  pointer it took the hover's and in focus the focus color. An error still wins over a warning.

## 0.39.0 - 2026-11-28

### Added
- A period being picked says that its end comes next: under its start the choice's words read `date.end`, "Now choose
  the end" in English, where they read "1 day" - unless `data-max-days` or `data-min-days` gives the bound there, as
  before. A page that picks periods adds the text `date.end` to its island (found by reading Bootstrap
  6.0.0-alpha.2's fixes).

### Changed
- A paragraph of `prose` wraps with `text-wrap: pretty`, so it does not end on a lone word, in Chrome and Safari 26;
  Firefox and Safari 18 wrap it as before.
- The browser floor is the library's own: Chrome and Edge 130, Firefox 132, Safari 18. It was Bootstrap 6's first
  alpha's, and its second raised its own to Chrome 138, Firefox 147 and Safari 26 (the owner's pick); the README, the
  docs and "Why REDZ.UI" say so, and "Why REDZ.UI" names Bootstrap's latest release, 5.3.9.
- The migration map is of Bootstrap 5.3.9: `modal-xxl` is new there and goes the way of `modal-xl`. Its notes on
  `text-opacity-*`, `bg-opacity-*` and the link utilities no longer say Bootstrap 6 dropped them: its second alpha keeps
  them as `fg-opacity-*`, `bg-opacity-*` and `underline-*`.
- The collapse docs say that a link to a closed region, or to something in it, opens it, as find in page does.
- The sign-in docs' example button reads "Sign in from an app": the longer words ran past a 320 px phone.

### Fixed
- Under a finger a check, radio or switch alone in a table's cell answers in the whole cell. Its 44 px target around
  it spilled out of a narrow column: the cell grew 6 px wider than itself, and a check in a narrow last column
  scrolled a `table-scroll` sideways (found by the ERP's billing session at 360 to 414 px).

Found by reading Bootstrap 6.0.0-alpha.2's and 5.3.9's fixes against the library:
- A pressed or current button keeps its pressed ground when it is disabled, as a checked `btn-check` did; it looked
  like any disabled button. The label of a disabled, unchecked `btn-check` no longer lights up on hover.
- A checked switch's thumb is a circle again: its offset and its size were 2 px wider than the track, so it shrank
  to 12 by 14 px.
- A form's reset that the page cancels leaves chips fields, time inputs, date picks, comboboxes and uploads as they
  are; they reset all the same.
- A PIN pad's keys leave a field the page made read-only or disabled, delete on an empty field and a digit on a full
  one fire nothing (a full code was sent again), and a code pasted with spaces keeps its digits: the field's
  `maxlength` cut "123 456" to "12345".
- A value longer than its box of chips - a `chip-input`, a combobox's chips - breaks inside its chip instead of running
  past the box.
- `nav-fill` and `nav-justified` widen `nav-pills` too; the pills hugged their words.
- An `avatar` or a `badge` that is a link has no underline.
- A `pre` takes the monospace face, and a `code` in it the `pre`'s size: it took the browser's monospace face, and its
  code came out smaller than the block.
- The paragraphs in a quote or a `details` of `prose` are spaced as the prose's own.
- A `nav-link` holding an open menu, the overflow's "More" too, keeps its color while the menu is open.
- The body of an accordion's last item keeps the rounded corners, with no padding too.
- Where the browser has no `closedby`, a dialog with `closedby="any"` closes only when a press and a release both land
  on its backdrop: a selection dragged out of a field closed it.
- A dialog that waits for the page's work holds Escape however often it is pressed. Chrome lets a page cancel one
  close request per user activation, and Escape is none: a second Escape closed the dialog and aborted the work.
- A menu or a popover taller than the window stays inside it and scrolls, and a long word wraps in a menu's item; a
  menu ran off the bottom of the window, its last items out of reach.
- A dialog, a drawer, the palette and a menu fade as they close; they stood still for 0.2 s and then vanished.
- The scroll lock of a modal layer keeps no room for a scrollbar on a page that has none: with classic scrollbars a
  short page narrowed by the scrollbar's width as a dialog opened. `data-page-fits` on the root says so.
- A title the page sets while its tooltip shows is kept when the tooltip goes.
- The value of a native date or time field starts at the field's start on iOS, where WebKit centered it.
- A typed date takes no step from the arrows while words are being composed (IME).
- In forced colors a stepper's line, a `vr` and an avatar's edge stay drawn, and a floating field's placeholder stays
  hidden under its label.
- A refused field keeps the danger's tone in focus - a field or a select with `aria-invalid` or refused by the browser,
  a chips box, a time, a typed day or period, a day with its time: the focus ring is drawn over the border, and it was
  the focus color. A time, a typed period and a day with its time turned their border to the focus color as well.
- A password's kinds of characters count punctuation and symbols only: a zero-width space or a combining mark counted
  as a symbol and raised the level; a space was none, and stays so.

Found by the tourism pack on its agent's drawer, and by the release's checks:
- A drawer or a dialog scrolls in its body alone. A check or a radio hidden in the body - a `btn-check` - was placed
  against the layer itself, far down, and gave the layer a scrollbar of its own beside the body's; `drawer-body` and
  `dialog-body` now hold what they place.
- A table's head in a drawer's body sticks at the body's top edge. It took the page's sticky bar's offset and stopped
  52 px low; in a dialog's body and a scrolling card's body it stopped at the padding, and the rows showed above it.
- A day with its time changes once, as the focus leaves it. In Safari, picking a day could fire `change` as its panel
  closed, before the focus went on to its time.

## 0.38.0 - 2026-11-27

### Added
The tourism pack's order of a green row for a tour that took place, grown by the owner to every tone.
- Row tones `table-primary`, `table-success` and `table-info`, full tones as `table-danger` and `table-warning` are:
  the row's tint, a mark on its first cell, a deeper tint on hover and while a menu of the row is open, the icon of a
  `table-note` in the tone, all of it passed to the `table-detail` row under it, and the mark in forced colors.

### Changed
- `table-secondary` is a full tone too: a grey tint and a grey mark, its title still muted. It was the page's ground,
  with no mark and the plain row's hover.
- A row's tint reads at a glance in both themes (the owner's picks of two live mocks): in the light theme the tone's
  subtle with a tenth of the tone's color, a sixth on hover; in the dark theme the subtle whole, as an alert's ground,
  with an eighth of the tone's color on hover. At 55 % over the ground the tones were faint in the light theme and ran
  into one brown in the dark one. The muted text stands at 5.2 : 1 or more on every tone at rest, 4.7 on hover.

### Fixed
- A combobox takes only its own lists, `combobox-list` and `palette-list`: any other listbox and its combobox are
  another widget's and are left alone. Before, every `role="combobox"` and `role="listbox"` on the page was taken, so a
  phone field's country search in a dialog lost its arrows and Escape to the library, its list was filtered and
  marked, and a country picked with the mouse closed the dialog (found by the tourism pack on its booking form).
- "Create …" of a list with `data-create` makes the value when clicked; before, only Enter and a comma took it, and a
  click inside a dialog closed the dialog. A dialog closes as an option is pressed only when the list lies in the
  dialog itself, the palette, and a dialog's close resets every combobox in it, not only the first.
- `REDZ.ui.swap()` into an open dialog itself no longer waits for it to close, and neither does a swap of a part
  holding the dialog's own Close: a layer is held only by what is in the region and by its openers outside it. Before,
  a second question put into an open alert dialog showed only after it closed (found by the tourism pack).
- Every `color-mix()` of the styles mixes in `oklab`, not `oklch`. The near greys of the tokens - the background, the
  text, the border - hold a slight hue, and Firefox and Safari carry a mix's hue round towards it: a danger button's
  hover text came out magenta, a warning border lilac, and in the dark theme a warning row red and a danger row
  purple. Chrome drew them as meant, and every engine now draws what Chrome did (found by the tourism pack on its
  bookings journal). The build refuses a mix in a space with hue.

## 0.37.1 - 2026-11-26

### Fixed
- A control a widget wrapped floats in a field inside a dialog too. 0.37.0 left out every control with a popover or a
  dialog anywhere above it, so a phone field in a modal stood 32 px high under a label that never lifted; only a popover
  or a dialog inside the field is left out now. Found by the ERP on its first REDZ.Phone page, an "Add user" dialog.

## 0.37.0 - 2026-11-26

### Added
The ERP's order for REDZ.Phone's field in a floating field, the general part (the owner's pick B: REDZ.Phone ships
its own look for a REDZ.UI page).
- `form-floating` keeps the float for a control a widget wrapped - a phone field with its country button, a mask: any
  `input.form-control` or `select.form-select` inside the field is its control, unless it sits in a popover or a
  dialog of the field. Before, only the field's direct child was: a wrapped one lost the floating height and its label
  never lifted.
- `--redz-float-start`: where the control's text starts, the control's own padding there, which a widget sets on the
  field; the label starts with it, at rest and lifted. `form-adorn` sets it to 2.125rem.
- The layer `redz` in the order of the cascade layers, after `layout` and before `components`: kept for the widget
  libraries of the REDZ family, each in a layer of its own under it (REDZ.Phone 0.4.1 in `redz.phone`), so they win
  over the library's element styles and lose to its components and utilities.

## 0.36.0 - 2026-11-26

### Added
The tourism pack's order: a run of saves no longer fills the screen with toasts.
- A toast stack shows three: the newest, errors before the rest, the one holding the focus always. The others fold
  behind the stack's new bar, `toast-bar`, outside its live regions: a button named by the new count text `toast.more`
  opens the whole stack, which scrolls when taller than the screen, and the new text `toast.fewer` folds it again; a
  button named by the new text `toast.close_all` closes every toast of the stack. A folded toast keeps its time.
- `group` in `REDZ.ui.toast`'s spec: a toast takes the place of its group's toast before it, so a run of saves keeps
  one Undo.

## 0.35.1 - 2026-11-23

### Fixed
- A checked check, radio or switch that cannot change - `disabled` or `aria-disabled="true"` - looked unchecked: its
  fill turned the page's grey and its mark vanished on it. It keeps its accent now, half way to the page, its mark as
  it is; in forced colors it is GrayText with its mark in Field. Found by the ERP's billing screens.

## 0.35.0 - 2026-11-23

### Added
The browser's side of REDZ.ID's sign-in, ordered by the ERP and shaped with it and REDZ CMS.
- The sign-in package, `js/redz-ui-signin.min.js` and its types: `REDZ.ui.passkey` - `probe`, `create`, `get`,
  `autofill`, `upgrade` and `signal.unknown`, `signal.accepted`, `signal.user` - by the WebAuthn Level 3 JSON forms,
  answering codes, never a browser's words; an explicit call refused under 300 ms answers `in_app` with the app
  `unknown`. `[data-open-browser]` and the event `redz:handoff`: the way out of an app's own browser to the real one,
  its press copying the address, said by the new text `handoff.copied` where the app has no way out.
  `REDZ.ui.solve`: a proof of work in the proof file as a worker, or in the page.
- The proof file, `js/redz-ui-proof.min.js` and `js/redz-ui-proof.d.ts`: one classic script that needs no other file,
  a worker or a script tag, the event `redz:solver`. The passport's packages name a classic script by `script`.
- Docs: the page Sign-in.

## 0.34.0 - 2026-11-22

### Added
Pack it's items, reviewed with the owner: a long folder path folds, and a trail's items may be buttons.
- `.breadcrumb` takes `button` items that read as its links, for a trail that moves in place - a file browser's
  folders, a tree's levels.
- `data-fold` on a `.breadcrumb` keeps the trail on one line: where it does not fit, the items between the first and the
  last hide from the start - the last one's parent last of all - and come back in their order in a menu behind a button
  in the trail's second place, named by the new text `breadcrumb.more`. A menu item clicks the item it stands for, so
  the page's own handlers run, a delegated listener included. Where even the ends do not fit, the items shrink with an
  ellipsis, the last one least, and a cut item's words show in its title. It looks again when the trail changes size,
  its items change or the fonts load.

### Changed
- The main script's budget is 62 KB gzipped, on the owner's word.

### Fixed
- The crop's Done is busy until the photo is drawn: a press before that is told, not lost.
- An opened menu's focus on its first item never scrolls the page: Safari 27.2 scrolled a menu's button out of sight.
- `data-show-when`, `data-enable-when` and `data-require-when` on a control outside its form - a dialog footer's
  button tied by `form=` - read the field of that form, not a field of the same name elsewhere on the page.

## 0.33.0 - 2026-11-22

### Added
A board for reordering, the tourism pack's order, and the ERP's brand set: logos framed as they are uploaded, an SVG
drawn sharp, a white label's own links.
- `data-reorder-group`: lists that carry one name are a board. An item at the top of its list is dragged into any of
  them - before or after the item under the pointer by its half, to a list's end below its last item, into an empty
  list too; Escape and a cancelled pointer take it back to its first list and place. The list that holds the slot is
  tinted while a drag is on, an empty list keeps a target's height and is framed, and its `data-reorder-empty` child -
  the page's words - shows while it has no items. Near an edge of a box that scrolls, across or down, and of the page,
  the box scrolls; the page never scrolls sideways.
- `data-move="to"` with `data-to` naming a list of the board by its id: the menu moves the item to that list's end, and
  the item naming its own list is unavailable. A page that names the lists by what they hold fills these items on the
  menu's `command` event.
- `redz:move` names the list the item left in `from`; a refusal puts it back there; left alone, both lists' hidden
  fields are written, and a list left empty writes one empty value under its name. The new text `moved.into`, «Moved
  to {list}, {position} of {count}», says the list's name - its `aria-label`, else its `aria-labelledby`.
- An `upload` whose input has `data-crop`, on a page that loads the crop package, opens each file in the frame before it
  takes it - picked, dropped or pasted: Done takes the cropped file the usual way, `redz:files` carrying `original` and
  `points` beside `file`, and `redz:crop` fires; Cancel changes nothing, a stored row stays. A file the input's `accept`
  refuses is refused before the frame; the size and count limits judge the cropped file.
- `REDZ.ui.crop(file, input)`: an `input type="file"` in place of the options gives its `data-crop` attributes, and
  Retake picks again in it. The answer carries `file`, the result named as the photo was with its own extension.
- An SVG in the crop is drawn by its `viewBox` - else by its `width` and `height` in pixels - at 4096 px on its long
  side, so a logo comes out sharp whatever part the frame holds; one whose drawing the browser will not hand back, with
  a `foreignObject`, is a file it cannot open.
- `data-brand-link`: a white label's own link color, `--redz-brand-link`, derived as a tone's `-text` is - darkened in
  the light theme until it reads at 4.5:1 on white, lightened to an OKLCH lightness of at least 0.72 in the dark -; and
  `REDZ.ui.brand(color, {link})` measures it.

## 0.32.0 - 2026-11-21

### Added
Picking dates by a product's regional settings and its own rules, the tourism pack's order, shaped with the ERP, the
IT pack and REDZ CMS; all in the calendar package.
- The page's settings, read from the nearest element that has them, so a page sets them once on `<html>` and a box or
  a part overrides: `data-date-format`, a pattern of PHP `date()` letters (`d j m n Y y M F D l`, a backslash for a
  letter as it is), else the page language's order; `data-first-day`, 1 for Monday to 7 for Sunday, 0 for Sunday too;
  `data-calendar="buddhist"`, the year plus 543, and `"gregorian"`, which a box sets to keep the Gregorian year;
  `data-time-zone`, the IANA zone today is counted in, else the device's; `data-weekend`, the weekdays whose heads are
  tinted, `"6 7"` unless it says; `data-typing`, a day typed in the pattern where the pointer is not a finger,
  `"off"` below it; `data-count-icon`, an icon before each count.
- Which days can be picked, the box's own: `data-min` and `data-max` - `"today"`, `"+N"` or `"-N"` days, or an ISO
  date -, the stricter of them and the input's `min` and `max` holding; `data-enable` and `data-disable`,
  comma-separated rules - a day `YYYY-MM-DD`, a `from/to` with `..` for an open end, a month `YYYY-MM`, a day or a
  `from/to` of every year `--MM-DD`, weekdays `1` to `7` or `weekend`, or a period and weekdays together
  (`2026-11-01/2027-04-30 1 3 5`). A day is picked only when an enable rule takes it, when there are any, and no
  disable rule does; a day not to pick is struck through and says why.
- `data-months`: that many months, side by side while they fit, from four as a compact year; the arrows cross from
  month to month, one tab stop for them all. The head lists the months and the years to jump to.
- A period's length and ends: `data-min-days`, `data-max-days`, and `data-unbroken`, an end only before the next day
  not to pick, the days out of reach saying why; `data-open-start` and `data-open-end`, a start or an end that may stay
  empty, said "From {date}" and "Until {date}". A `date-input` of two inputs is a period in one field.
- `data-multiple` on a `date-pick` over one text input: several separate days, the input holding them as ISO dates
  joined by commas, the text a `data-enable` list takes. A pick turns a day on or off, with Shift every day from the
  last one turned the same way; the chosen days are listed under the months, each with its remove; the grids are
  `aria-multiselectable`.
- `data-typing` on a `date-input`: the field typed in the pattern - one part, or two for a period - with a small button
  beside it that opens the month. It reads the page's digits, a month's name, a missing year or month from today, 4, 6
  or 8 digits run together, a two-digit or Buddhist year and an ISO date; the up and down arrows step a day, Alt+Down
  opens the month, and a day that reads as none or cannot be picked is refused in the page's words. On a phone the
  field stays a button.
- `data-counts` entries take `off`, a day not to pick, and `note`, why, said after the day's name and as its tooltip; a
  `text` with no `n` is plain words under the day, such as a price. A page that answers `redz:month` with
  `event.detail.respondWith(promise)` of such a map has it kept by month and by the box's `data-context`, which the
  event's detail names: the months it waits for are `aria-busy`, and a new `data-context` asks again. A page that does
  not answer is asked at each other range, as before.
- Clear in the head, where a choice is not required.
- New texts: `date.choose`, `date.chosen`, `date.clear`, `date.invalid`, `date.longest`, `date.month`, `date.remove`,
  `date.shortest`, `date.since`, `date.unavailable`, `date.until` and `date.year`; `date.chosen`, `date.longest` and
  `date.shortest` are counts.

Times by the same settings, the ERP's and the IT pack's order.
- `data-time-format`, PHP's letters `G H g h i A a`, read from the nearest element like the date's settings: a
  `time-input` writes its hours in the pattern - `09:15` under `H:i` -, and under `g:i A` runs them from 1 to 12 with a
  third part, `time-input-period`, that says AM or PM as PHP prints `A` (am and pm for `a`) in every language. A tap, a
  click, Space, the arrows, `a` and `p` set it; 13 to 23 typed in the hours are their PM hour and 00 is 12 AM; `3:30 pm`
  or `330p` typed or pasted fill all three; the list's times are in the pattern. An empty field has neither word, and
  hours left without one are refused in the page's words. The value stays `HH:MM`, 24-hour; without the attribute a
  field reads as before. New texts: `time.period` (its name) and `time.period_missing`.
- A day and its time: a `date-input` around one `input type="datetime-local"`, or two for a period with an end that may
  stay open, draws each end's day - a button that opens the months, or typed under `data-typing` - and its time, the
  main script's time input, in one frame (`date-input-timed`, `date-input-end`, `date-input-day`, `date-input-time`).
  A day picked keeps its time, or hands the focus to its time when it has none; the end's day opens the months to pick
  the end with the start kept. The value stays `YYYY-MM-DDTHH:MM`, empty until both are there, with its `name`.
- `data-min="now"` and `data-max="now"`: today for the days and, on a day and its time, the time now in the box's
  `data-time-zone`; the input's own `min` and `max` bound the times on their own day, and a period's start its end's.
- A `time` with `data-local` writes its hours by the nearest `data-time-format`: 24 or 12 hours, AM and PM as PHP
  prints them.

### Changed
- A `time-input` fires `change` once per completed choice - a time picked from the list, the focus leaving the field -
  where it fired on every key; `input` still fires on every change of the time. Its parts' own `input` and `change`
  stay inside the frame, and so do the inner parts' and lists' of a `date-pick` and a `date-input` - the months' and
  the years' lists, a typed day -: a form that sends itself on `change` hears only the field's own inputs.
- `change` fires once per completed choice - a period's end, a quick pick, Clear, a typed part, the month closing, the
  focus leaving an inline box; for several days only the last two -, where it fired on every pick; `input` still fires
  on every pick. A period left with a start alone, its end required, is given back as it was.
- The month's look: a day is 46 px tall (it was 40) under a 16 px number; a count is a pill in its tone, never read as
  a second date; today is tinted and framed, the days gone by are quiet on the page's grey, a day of another month
  lighter, and the heads of the weekend in the warning's text color. Months shown together each carry their title.

### Checks
- The probes' new `datePickRules` walk holds the rules and the bounds, the page's answer kept by month and asked again
  for another context, a pattern in the face, a typed period refused past its bound, its end left open and a Buddhist
  year read back, two months with the end held to its length, several days turned on and off one by one, in Shift
  runs and by their removes, the week's first day, bounds counted from today, and one change per completed choice.
  Proven red on rules that take every day, a change on every pick of several days, a Buddhist year read as
  Gregorian, a page asked again for months it answered, a year picked that shows a month out of the bounds, a remove
  that fires change at once, an empty field whose face named a day or offered Clear, and a 0 under a day that only
  gives a reason.
- The probes judge a typed date field's months against the field, which they stand by, and the `datePick` walk
  measures a day by its layout, not while the month's opening transition scales it.
- The probes' new `timeAndDay` walk holds a 12-hour time - AM or PM asked for when the hours are left without it, set
  by a click and by `p`, 13 to 23 typed as their PM hour, a pasted `3:30 pm`, the pattern read again when it changes -
  and a day with its time - the months under the frame, a day picked keeping its time, the end's day marked open
  alone, keeping the start and handing the focus to the end's time, now bounding today's time and the start the end's,
  one change as the focus leaves each field; proven red on ten planted defects. The `timeLocal` walk holds a ticking
  time under `data-time-format`: 12 hours with AM or PM, then 24.

## 0.31.1 - 2026-11-20

### Fixed
- A page changed to another of the site on its first visit, its stylesheet not yet cached, often did not cross-fade,
  and Chrome logged "InvalidStateError: Transition was aborted because of invalid state. ViewTransition opt-in
  disabled": the browser asked the new page whether it opts into the transition before the stylesheet that holds
  `@view-transition` had come, and rejected a promise of its own that no page code reaches. `js/floor.min.js`, the
  plain script first in the head, now opts the page in itself, the stylesheet's own rule in a sheet it builds (no inline
  style, so a Content-Security-Policy needs nothing new), and catches the promises of a transition and skips it under
  `data-transition="none"` before the module runs. Its verdict on the floor is byte for byte as before and runs first;
  the new part, `js/transition-head.js`, is plain ES5 in a try of its own and acts only where the browser has
  cross-document view transitions, so it never marks a browser below the floor, and a browser below it still reads the
  file whole. A page that loads `js/floor.min.js` first in its head, as the docs show, needs no change.
- The release's minifier, `tools/dist/min.php`, reads a form feed or a vertical tab between a script's tokens as white
  space, as JavaScript does: a script that began or ended with one stopped its squeeze with an internal error on PHP
  8.6, and one between tokens stayed in the output.
- The minifier and the floor checker trim with one list of white space, so PHP 8.4, 8.5 and 8.6 read a text alike
  (PHP 8.6's `trim()` strips a form feed by default, earlier ones do not): a `-->` after a form feed at a line's start
  is refused, and a `floor-allow` comment that opens with a form feed holds, on every PHP.

### Checks
- New fuses of the minifier and of the floor checker hold the form feed: a script that opens, ends and breaks with
  form feeds and vertical tabs, a `-->` after a form feed, and a `floor-allow` comment opening with a form feed in a
  stylesheet and in a script.
- `php tools/docs.php` refuses a row of `docs/ar.tsv` that no twin asks for, as it refuses a text with no row: the 70
  rows the removed parts and older samples left are gone.
- `php tools/judge.php` refuses a `dist/js/floor.min.js` that is not plain ES5 - one esbuild prints for ES5 otherwise
  than for today's JavaScript, or cannot -, as a browser below the floor must read it whole to mark the page.
- The probes' page-change walk holds that no engine they run, at the floor or above it, reads as below the floor.

## 0.31.0 - 2026-11-19

### Removed
Parts only one product used leave the library, which builds the general engine and frame; that product keeps them in
its own stylesheet. A removal in a minor release, as Semantic Versioning allows while the version is 0.x. Nothing is
renamed.
- `kiosk` and its parts (`kiosk-head`, `kiosk-main`, `kiosk-state`, `kiosk-corner` and the rest), the full-screen
  entrance tablet. `btn-xl` stays.
- `thread` and its parts (`thread-message`, `thread-bubble`, `thread-files` and the rest), the message thread.
- `action-bar` and `action-bar-text`, the bar at the bottom of a screen.
- `logo`, `logo-sm`, `logo-lg`, `logo-ground`, `logo-fade` and the logo banner on a choice tile, with the tokens
  `--redz-logo-ground` and `--redz-logo-side`. `brand-logo` stays.
- `meter-stacked`, the meter of several parts, with `--redz-part`; `data-v` sets `--v` on a `rating` only.
- `stage-list` and `stage-list-actions`, the pipeline of stages.

### Changed
- `data-ratio` on any element sets `--redz-ratio`, its width by its height, through the CSSOM: a product's own
  stylesheet reads it, as it reads `--redz-color` from `data-color`.

## 0.30.0 - 2026-11-19

### Added
- `--redz-color-fg` on every element with `data-color`: black or white, whichever reads better on the stored color by
  WCAG 2 - at least 4.5:1 on any color, the formula the brand's contrast already uses. A product's own stylesheet fills
  its own parts with `--redz-color` and writes on them with `--redz-color-fg`.
- `data-color` on a `badge` fills it with the stored color, its text in `--redz-color-fg`: a tag's, a category's, a
  tour's own color, the same in both themes. The tourism pack's order.
- A check in a `label` in its `table-check` cell is pressed anywhere in the cell - the whole height of its row, and on a
  `table-stack` card the cell around the check - so a finger needs no aim at a 16 px box (WCAG 2.5.8). A click elsewhere
  in the row stays the row's. The tourism pack's order.

### Changed
- `icon-tile` with `data-color` takes its icon's color from `--redz-color-fg`: on a mid gray such as `#808080` the icon
  turns black at 5.3:1, where the old lightness cut gave white at 3.95:1.

## 0.29.0 - 2026-11-19

### Added
- `data-local` on a ticking `time`: the moment by the reader's own clock, from an ISO moment with its zone - the time
  with `data-local`, the date and time with `data-local="date"`, and with `data-local="auto"` the time when it falls on
  the reader's today, the weekday and time in the six days ahead, else the date and time. The hours are written as the
  language writes its short time (`07:00` in Russian, `7:00 AM` in American English); the server's own text stands
  without the script. REDZ CMS's order, for a UTC moment shown in the reader's time.
- `icon-tile-primary`: the tile in the accent wherever it stands, inside a `stat` too, where the plain tile takes the
  stat's tone - the grammar every other tone family follows. The tourism pack's order.
- `order` in `redz:selection`'s detail: the checked values in the order they were checked, beside `values` in the
  page's order. One checked joins the end, the ones a head or a button checks at once join in the page's order, and one
  a filter hides or a script disables keeps its place till it counts again; places are kept by value, so rows a
  redraw brings back checked keep theirs. The tourism pack's order, for a pickup run built by ticks.
- `hooks` in the passport `redz-ui.json`: the classes the scripts write on a page or read from it that no stylesheet
  names, such as `combobox-status` and `nav-overflow-menu` - what a project's check of unstyled classes leaves
  alone. The build derives it from the scripts. The tourism pack's order.

### Changed
- A ticking time's words and its title are in the language of its nearest `lang`, not the page's: a sentence a page
  keeps in another language, a text not yet translated, has its time in that language too (WCAG 3.1.2). The calendar's
  names follow the same rule, from one place. Numbers inside the library's own texts keep the page's language, the
  language of their sentence.
- The title of a time with `data-ago` names the reader's time zone and the weekday.
- The main script's budget is 60 KB gzipped, from 58: the main script stood at 57.3 KB.

### Fixed
- The title the library gave a time with `data-ago` stayed at its first moment when the page changed `datetime`; it
  follows it now. A title the page writes itself stays.

## 0.28.1 - 2026-11-18

### Fixed
- Fourteen text keys held a dash, which a project that stores its texts under keys of lowercase words joined by dots
  cannot hold: REDZ CMS could not take 0.28.0. The crop's `crop.top-left`, `crop.top-right`, `crop.bottom-right`,
  `crop.bottom-left`, `crop.zoom-in` and `crop.zoom-out` are `crop.top_left`, `crop.top_right`, `crop.bottom_right`,
  `crop.bottom_left`, `crop.zoom_in` and `crop.zoom_out`; the editor's `block.alert-info`, `block.alert-success`,
  `block.alert-warning`, `block.alert-danger`, `block.list-group`, `block.button-group`, `block.grid-2` and
  `block.grid-3` are `block.alert_info`, `block.alert_success`, `block.alert_warning`, `block.alert_danger`,
  `block.list_group`, `block.button_group`, `block.grid_2` and `block.grid_3`. A page that gave the old keys gives the
  new ones. A renamed key is a minor release by the rule above; this one is a patch, as no project had taken those
  keys yet.

### Checks
- `php tools/build.php` refuses a text key outside the keys' grammar - words of a-z, 0-9 and "_", a letter first,
  joined by dots - in the library's, the editor's and the docs' texts.

## 0.28.0 - 2026-11-18

### Added
- `combobox-clear`, a button in a combobox's search with `command="--clear"` for it: it shows while the search holds
  words, empties it, shows the whole list and keeps the focus in the search.
- A combobox's panel on a window narrower than 576 px is a sheet: from a 36 px strip of the dimmed page to the bottom,
  edge to edge, with a grab bar, a head - the words of the face's label and a Close button, which the library makes -,
  the search and the list, each option 52 px. `combobox-action`, a button the page puts in the panel, stands in that
  head beside Close, and under the list on a wider window. Dragged down by its head past a third of its height a sheet
  closes; short of that it goes back. A finger met a list over a form it could not tell apart from the form.
- `time-input`, a time field of two parts: around one `input type="time"` it draws the hours and the minutes as two
  fields in one frame, each with a numeric keyboard on a phone; the input stays the form's value, `HH:MM`, with its
  `min`, `max`, `step` and `required`, and without the script it is the browser's own time field. A part taken by a tap
  is taken whole, two digits of the hours or one above 2 go on to the minutes, `915`, `9.15` and `09:15` typed or
  pasted fill both, hours stop at 23 and minutes at 59. The input's `datalist` offers its times with their words,
  narrowed to the hour typed and, under a finger, above the field. On a phone the browser's own time field opens a
  wheel or a dial that takes no typing and no paste. The page's texts `time.hours` and `time.minutes` name the parts.
- Picking a date, in the calendar package, which now has a script of its own, `js/redz-ui-calendar.min.js` (4 KB
  gzipped), linked after the library's. `date-input` around one `input type="date"` draws a field that shows the day
  and opens a month below it, on a window narrower than 576 px a sheet like a combobox's; `date-pick` draws such a
  month on the page, for a day with one `input type="date"` or a period with two, from and to. The inputs stay the
  form's values, ISO dates, and without the script they are the browser's own date fields; with it the browser's own
  date picker never opens. Every year shown is the Gregorian one: a phone set to the Buddhist calendar shows 2569 in
  its own date field. The names of the months and the days are the page language's and a week starts on Monday unless
  `data-first-day` says. A field's face is `02.12.2026` in the page language's order, `02.12` under
  `data-format="short"`; under `data-weekday` the page's Today, Tomorrow or Yesterday comes before the date, else the
  day's whole name. In a period the first pick is a period of that day at once and the second its end; days outside
  `min` and `max` are not picked. `data-counts` shows a number under a day, or words in its place, in a tone -
  `{"2026-11-21": {"n": 0, "tone": "danger", "text": "none"}}` -, said with the count text `data-count-text` names, and
  `data-counts-note` says under the month what they count; a `date-pick-quick` group holds the page's quick picks,
  each with its `value` a day or `from/to`; `redz:month` tells the page the six weeks shown, to bring their counts - a
  field's once its month opens. The month is the WAI-ARIA grid: arrows, Home and End, Page Up and Page Down, a year
  with Shift. The page's texts `date.none`, `date.days`, `date.count`, `date.today`, `date.tomorrow`,
  `date.yesterday`, `date.previous` and `date.next` give its words.
- `data-warn` on a field: a hint that is no refusal - a value past what is usual, which the form still takes - in the
  warning's tone, the page's words in `warning-feedback`; a time input's or a date input's face follows its input's.
  `aria-invalid` stays for a refusal, and wins over it.
- `data-required="show"` on a form or a part of it shows what waits for words before anything is called wrong: a
  required field empty or not yet right, a time input without its hours, a combobox's or a date input's face with
  `aria-required="true"` and no value stand in the warning's soft ground at once; after a send the browser refused,
  or with `aria-invalid="true"`, in the danger's. Red at once would read as an error before the person began.
- `REDZ.ui.flash(element, words)`, a result shown in its field in place of a toast - an agent added, a photo attached:
  the field, or a time or date input's face for its hidden input, lights in the success tone and fades in 2 s, and the
  page's words are said politely; under less motion the tone holds the 2 s. A tracked form's save flashes the fields
  it took.
- The crop package, `css/redz-ui-crop.min.css` and the module `js/redz-ui-crop.min.js` (9 KB gzipped), built from
  `crop/`: `REDZ.ui.crop(file, options)` opens a photo full screen to frame it before it is sent, in three modes.
  A paper, unless told: four corners the library places on the paper's edges, or around the whole photo when it
  finds none; a corner or an edge is dragged with a loupe above the finger, or pressed and then the spot tapped, or
  moved by the arrow keys, an edge across itself; Done straightens the frame into a rectangle as framed, what is clear
  in the photo white. An avatar, `mode: 'avatar'`: a circle stands in the middle and the photo moves under it,
  dragged, zoomed by two fingers, the wheel, a slider or plus and minus, out to the whole photo inside the circle - a
  firm's logo fits - and in to six times the circle covered; the result is the circle's square, white around the
  photo in a JPEG, clear in a PNG or a WebP. A photo, `mode: 'photo'`: a frame of `ratio` as large as the photo
  holds, or the whole photo when free, dragged by its corners and edges, the ratio kept, and moved by a drag or the
  arrow keys. Rotate turns the photo by 90 and Retake calls the page's `options.retake`. The long side is at most
  `max` - 600 for a paper, 512 for an avatar, 1600 for a photo unless told, never enlarged - a `type`, JPEG unless
  told, a PNG where the browser writes no WebP, at a `quality`, 0.6 or 0.85 unless told: a page gives its own
  settings, these are only a fallback. The answer is `{blob, width, height, points}`, or `null` when cancelled:
  `points` are the frame's corners in the photo's own pixels, and `options.points` opens the frame there again. An
  `input type="file"` with `data-crop` - `avatar` or `photo` for those modes - opens it on its change,
  `data-crop-ratio`, `data-crop-max`, `data-crop-quality` and `data-crop-type` its options, puts the cropped file back
  into the input and fires `redz:crop` with the answer and `original`, the file as picked; a photo the browser cannot
  open empties the input and says so. The photo is never sent anywhere, its EXIF turn is the browser's, and the
  page's texts `crop.*` give every word. Types in `js/redz-ui-crop.d.ts`.
- An `img` in an `avatar` fills it, round: a person's photo in place of the initials.

### Changed
- A drawer lays out as a dialog, the tourism pack's wish for its booking form: its header and a `dialog-footer` as its
  last child stay, and only the `drawer-body` scrolls between them; a form that is the drawer's child lays out the
  same way, so its Save is its own submit button. A footer scrolled away with the body, and with it the header, the
  docs saying otherwise; a navbar's drawer shown in its bar stays a row.
- The main script's budget is 58 KB gzipped, from 56: the time field takes 2 KB.
- The calendar package's stylesheet budget is 3 KB gzipped, from 2, and its new script's 6 KB.
- A dialog on a window narrower than 576 px is the same sheet, its grab bar over its header, in place of filling the
  screen: a person sees the dimmed page under it, and a second dialog dims the first. Dragged down by its header it
  closes as Escape asks - a page that keeps it open by its `cancel` keeps it open - never with `closedby="none"`.
  `dialog-sm` stays a card in the middle and `dialog-fullscreen` fills the screen.
- Sizes for a finger: under `pointer: coarse` no control is under 44 px - every size of a field, a select, a button,
  an icon button, a chip, a page link - a large one is 48 and a floating field stays 52, whatever `data-density` says;
  an option of a menu or a combobox is 48, and a combobox's search 48 with 16 px words. A check, a radio or a switch
  outside a label, as in a `table-check` cell, answers in 44 px around it and looks the same. A mouse keeps every
  size. Apple asks 44 points of a touch target, Material 48 dp; a finger missed the 28 px search of a combobox.
- In a `table-stack` card the row's head, `th scope="row"`, takes a line of its own, so every card of a list starts
  alike whatever the length of its title; a `table-check` before the head stays beside it. A short head used to share
  its line with the next cell and a long one did not.

### Fixed
- A dialog's or a drawer's footer sets its words on the buttons' middle line: `dialog-footer-start` words stood at its
  top, which the taller buttons for a finger made plain.
- A date-pick day's count is drawn from its `data-count` and no longer read twice: its words are in the day's name, and
  a day's text was its number and its count, which that name did not hold in one piece - axe's
  label-content-name-mismatch, WCAG 2.5.3.
- A calendar's "+2" reads "+2" in a right-to-left page and stands at its cell's start; it read "2+".
- A page in a language the browser has no data of - Burmese, Lao and Khmer in Chrome - showed its relative times, a
  date picker's months and days, its lists and numbers in the browser's own language: a Burmese screen of the ERP said
  "5 hours ago" in Russian in a Russian browser. Every formatter now takes the page's language, then English, and
  `php tools/build.php` holds every script to it.
- A stacked table's head that holds controls stands as a bar above the cards under 576 px: a `table-check` select all
  with the words of its check's label or `aria-label`, a `table-sort` and any other control in a row, the head's other
  cells kept for a screen reader alone. Hidden whole, its controls took the focus out of sight (WCAG 2.4.11), and a
  phone could neither select all nor sort.
- A row whose first cell is its head, `th scope="row"`, takes its row's ground and mark as a row of data cells does:
  `table-danger`, `table-warning`, `table-active`, `table-secondary`, a chosen row, a stripe of `table-striped`, a row
  with a `stretched-link` under focus and the mark of `aria-current`, in a table, in a column held by
  `table-scroll-first` or `table-scroll-last` and in a `table-stack` card. The head stayed white and the row had no
  mark. A row's state now sets its ground on the row, `--redz-row-bg`, and one rule paints every cell of the row
  from it, as Bootstrap does.
- A `table-stack` card under the pointer is one color: a toned card lit its cells in its tone and the rest of the card
  in the plain light, and a card with a `stretched-link` lit its cells alone.
- In a `table-stack` card a `table-check` is as wide as its check: it kept a column's 1 px, and the check stood against
  the head's words.
- A menu placed by script - where the engine cannot anchor it, or it fits neither below nor above its button - stands
  at the start edge of a date field's face, as a combobox's panel does.
- The docs write American English: "color" where they wrote "colour".
- A combobox's panel is made before it shows - an empty search over the whole list, the key typed on its button, its
  head as a sheet -, in `beforetoggle`: it was made in `toggle`, which comes after the search has the focus, and words
  typed or pasted in between were erased.

### Checks
- The probes judge a date input's month on a phone as a sheet on the bottom, as high as its month; `datePick` takes a
  month up to 3 px off its face's start and 6 px off its width as placed: Firefox lays it 2-3 px in and 4 px
  narrower, Chrome 130 1 px.
- Check `drawerFooter`: a drawer's form keeps its header at the top and its footer at the bottom while only the body
  scrolls, the drawer never; a navbar's drawer in its bar a row. Red on 4 planted faults.
- `php tools/probe.php check`, `plan` and `affected` read a change by its sources. A built file of `dist/` follows the
  sources it is built from, a build tool changed or not, when the tools as they were make from the sources as they
  stand the very files the pages load (`php tools/build.php --check --files` on a copy of the tree, a few seconds).
  `css/index.css` and `js/index.js` reach what their files reach when they only import a new file (a stylesheet after
  `layers.css`), drop a file deleted with them, give an import more names in its place, or give `REDZ.ui` new names
  bound by such an import. A script deleted reaches every page. A docs page whose only change is texts added to its
  island, no plural form among them, runs nothing. A change that touched a bundle ran every page in every engine; the
  time field's change runs 46 of the 75 pages.
- A file edited to the same size within the second its index entry was written counts as changed: the probes' copy of
  git's index trusts no file's time, as git on macOS counts whole seconds. A case of the bench failed now and then.
- `php tools/build.php --check --files` compares the generated files alone, no rule and no budget held.
- An engine's run writes its progress as `.dev/live/progress-probe-ENGINE.json`, a shape any tool can write and any
  viewer can read: `group`, `name`, `pid`, `started`, `ended`, the cells `done` of the `total`, `findings`, the cell it
  is on (`now`) and the seconds `left` by the pace of its cells so far. It replaces `.dev/live/probe-ENGINE.json` and
  the plan `check` wrote to `.dev/live/check.json`, which only a board of our own read.
- A check of picking a date, `datePick`: a period picked, started again and taken from a quick pick, the grid's keys
  by a day, a week, a month and a year, the counts and `redz:month`; a date field that opens below its face, as a sheet
  under a finger with 48 px days, closes on a day picked, refuses a day out of bounds and follows a script's value, its
  face short or naming the day, its counts in a tone, in words, with a note and the page's count text, its
  `redz:month` only once the month opens. The probes press Page Up and Page Down. Red on 18 planted faults.
- Checks `stackHead` (the head's bar, its words, select all and a sort there, a head without controls hidden, a wide
  table's head row), `requiredShow` (waits, refused after a send with the focus, plain once filled) and `flash` (lit,
  animated, said, gone in 2 s); `track` asks a saved field to flash. Red on 9 planted faults.
- Checks `crop`, `cropAvatar` and `cropPhoto`, under a mouse and a finger: a drawn sample paper framed by its own
  detection within 16 px, Done's size and type, a turn and its points, a frame opened again by its points, the
  defaults, four turns back to the start, an edge moved across itself, the shortest side kept, a clear ground turned
  white, and Escape; an avatar moved by keys and a drag, zoomed by plus, the wheel and two fingers, out to the whole
  photo white in a JPEG and clear in a PNG, its square after a turn and its original on the event; a photo's frame at
  its ratio through an edge's drag and a turn, moved by keys and a drag, a free edge moving alone. Red on 23 planted
  faults, a shrink that never ends among them. Each waits at most 8 s for the crop's answer, so a layer that never answers is a
  finding, not a stalled engine, and presses the docs' sample by script after shutting what an earlier check left open.
  When no crop comes, the finding names the page's errors and its toasts, the file's size, type and first bytes, its
  own decode and a pixel drawn of it, and the crop's answer when asked again by script. A page where the engine writes
  no canvas now, not even 8 px of PNG, they leave, as the checks of colors and of a drawn PNG do: CI's Safari, on a
  machine without a GPU, writes none on docs/all.html and does on docs/crop.html, where they run.
- The checks of a sheet dragged closed and of the editor's link wait for the dialog's close event, which comes a task
  after it shuts: Safari read the translate still on the sheet and the words without their link now and then.
- `busyCheck` reads a busy switch's look as busy begins, in the same task: CI's Safari, loaded late in its run, fired
  its 50 ms timer 440 ms late, when the knob had rightly turned into a ring. Its finding names both looks,
  `:focus-visible` at both moments and the animations running.
- The speech checks no longer read the calendar's strip of days: its table scrolls on a phone alone now, and a
  `table-scroll` that does not scroll is no tab stop, so at 1440 px there was nothing to read.
- `php tools/build.php` reads a package's classes from its sources: a docs example of a class new in a package failed
  the build, which held it against the package as last built, and the build writes the package only once it passes.
- The check of `combobox-clear` types in the very task the panel opens in, so a panel made after its search has the
  focus fails it in every engine, not in a slow Safari alone. The check of the heads' tokens reads a drawer's and a
  dialog's head while they show: WebKit gives a closed dialog's style as it last showed, whatever a token says since,
  and the sheet's check opens that dialog first. The check of sizes for a finger asks a sheet's sizes under 36rem.

## 0.27.0 - 2026-11-17

### Added
- `table-stack` on a table read row by row: while its region is under 576 px, each row is a card. The row's head is
  its title, and every other cell shows its column head's words above it, which the library copies from `thead` into
  the cell's `data-label`; a label the page writes stays, a head with no words a person sees gives none, and a cell
  across several columns, such as a row's form, takes none and fills its card. From 576 px it is the table, and a
  screen reader reads a table at every width.
- `table-detail` on a row under another: one cell across the table, each element in it held to the start of the part
  of the table that shows and as wide as that part, so a table wider than its `table-scroll` hides no detail past its
  edge; where the table fits it is a plain row. It reads as one record with the row above it - no line between them,
  one hover, that row's tone, check and stripe - stays out of `table-scroll-first` and `table-scroll-last` as a band
  does, and goes in its row's card under `table-stack`.
- A `table-scroll` shows where its columns go on: that edge fades, `data-more="start end"` naming the sides, and a
  held column casts a shade on what went under it. While the table's own scrollbar is below the screen and the table
  is in sight, a bar of the library's own, `table-scroll-bar`, holds to the bottom of the screen under the table:
  drag its thumb, or press its rail to move by most of the width that shows. The bar is hidden from screen readers
  and out of the tab order, and a focused table shows no fade over its focus ring.
- `table-static` on a `tr` keeps that row still under the pointer, and its `table-detail` row with it: a row that is
  no record, such as a form to add one. On a `table` it keeps every row still, as before.
- Types for an editor: `js/redz-ui.d.ts` declares `REDZ.ui`, as `REDZ` and `window.REDZ` - each call with its options
  and its answer, such as `confirm` a promise of a boolean, or of the chosen value with a `choice` - and every
  `redz:*` event with its `detail` and, where the page answers, `respondWith`, as `document`, `window` and an element
  hear them; PhpStorm reads a listener's event from its annotation, `/** @param {RedzEventMap['redz:save']} event */`.
  The packages bring
  `js/redz-ui-editor.d.ts` and `js/redz-ui-qr.d.ts`. PhpStorm and VS Code read them with no TypeScript in the project,
  and a browser never loads them. A project adds its own members by declaring `interface Redz` or `interface RedzUi`
  again in a file of its own. The build fails when a member set in `REDZ.ui` or an event a script fires is not
  declared, or one declared is gone; esbuild parses each file.

### Changed
- The Bootstrap map no longer turns `table-responsive` into `table-scroll` by itself: it is a `review`. A table read by
  rows drops the wrapper and takes `table-stack`; one read across its columns keeps `table-scroll`, only where the
  product's owner agreed that the screen scrolls sideways.

### Fixed
- A group's band paints in its rows' layer. A shadow cast from the row above, such as a raised card's, fell on the
  band and under its end words, which drew a light patch over it (the tourism pack's editor row). The band now covers
  such a shadow evenly, and a card lifted with `position-relative z-1` casts it over the whole band.
- A group's end words, `table-group-end`, reach the end of their band in a region under 30rem, where a table's edge
  cells take 12 px. They stood 4 px past it, into the card's border under `table-stack` and into a sideways scroll in
  a `table-scroll` (the tourism pack's walk at 390 px).
- The first page of the docs and the README give the two main files' budgets as 40 KB and 56 KB, not 38 KB and 54 KB;
  the build now holds the numbers they state to its own.
- The head of a held column, under `table-scroll-first` or `table-scroll-last`, stays over the heads that scroll
  under it. The column's own rule won over the head's, so the next heads covered it as the table scrolled.

### Not checked
- Safari on iOS 27: safaridriver 27 drives no iOS simulator under Xcode 27, a fault of the platform. Safari on iOS 18
  and iOS 26 was checked, as was every other engine.

## 0.26.0 - 2026-11-13

### Added
- A fill form of every tone, `--redz-primary-fill` and the same for secondary, success, info, warning and danger:
  the tone itself, or under a brand key the colour darkened, its hue kept, until it holds 3:1 on white, on the page's
  ground and on a track (a luminance of at most 0.25; Firefox 132, a CIE lightness of 56). `REDZ.ui.brand()` answers
  it as `fill`, with `fillOnGround` and `textOnFill`.
- The product's mark has a colour pair of its own, `--redz-app-mark-bg` and `--redz-app-mark-fg`; a project sets them
  on `:root` to give its mark another colour.

### Changed
- The product's mark, `app-mark`, is the red of the REDZ logo, `#cd3428`, with white words at 5.1:1 in both themes,
  where it was the primary tone. Under `data-brand` it still takes the tone and its words, so a white label shows no
  REDZ red.
- Under a 576 px header the brand keeps its smallest sign: the mark, else the logo, else the name. A logo with
  `app-name` beside it - a badge - now keeps the logo there, and the name leaves the sight but stays the link's name.
  Before, the name stayed in sight beside the badge.
- Docs: in `page-center-brand` a badge takes a height utility on both pictures, `h-72` or `h-88`, over the brand's 40 px.

### Fixed
- Under a brand key a pale colour filled the states and values it marks at under 3:1 on their ground, 1.63:1
  with `#f4c542` (the CMS's): a checked checkbox, radio or switch, a range, a progress bar, a
  dot, the current page, step and stat, a row's mark, a picked option's check, a picked `choice`, a list group's
  current bar, a drop zone ready, a spinner, a field's changed or invalid mark. They take the fill form; a button keeps
  the colour as given, as its words identify it. A danger menu item's words take the danger tone's words form,
  `--redz-danger-text`, as other words in a tone do.
- A checked switch's knob was white on every track: in the dark theme, on the lifted tone, under 3:1 for every
  colour, the library's own included (2.46:1). It takes the fill's words form, `--redz-primary-contrast`, as a
  checkbox's mark does: black in the dark theme, white in the light one but on a pale brand.
- Under `data-brand` a pressed or current `chip` and a combobox's matched letters were written in the tone itself:
  under 4.5:1 on their ground for most brands, 1.45:1 with `#f4c542`. They take the tone's words form,
  `--redz-primary-text`, as links do.

### Not checked
- Safari on iOS 27: safaridriver 27 drives no iOS simulator under Xcode 27, a fault of the platform. Safari on iOS 18
  and iOS 26 was checked, as was every other engine.

## 0.25.0 - 2026-11-12

### Added
- A product's own logo in the brand: `img.brand-logo`, the light picture, and `img.brand-logo.brand-logo-dark`, its twin.
  The page's theme picks one: `data-theme` on `html`, or the system's. A light one alone stands on a white mat in the
  dark. It is 28 px tall, as wide as the img's `width` and `height` make it, at most 160 px in the header and 40 px
  tall in `page-center-brand`.
- `app-name`, the product's name beside `app-mark`. Under a 576 px header the brand is its mark: the logo or the name
  leaves the sight but stays the link's name.
- `app-credit`, a quiet credit line. As `<footer>` after `app-main` it is the shell's row under the main column, at the
  window's foot on a short page, never under the save bar. It also stands last in `page-center`.
- `upload-image-dark` shows an image field's picture on the dark theme's page ground.
- `REDZ.ui.brand(colour)` answers what `data-brand` of a colour paints in each theme: the tone, the words on it, the
  links, the focus ring and the ground as `#rrggbb`, and four contrast ratios.

### Changed
- The demos' brand is the mark and `app-name`: the mark is `aria-hidden`, and the name, hidden under 768 px before, is
  now the link's name at every width.
- Tracked forms: words typed in a chips field's entry and not yet taken are a change of that field. The box is marked,
  the bar names it, and leaving asks first. Discard and `REDZ.ui.track.reset()` empty the entry, the bar's Undo brings
  the words back, and `REDZ.ui.track.baseline()` leaves them.
- The script's budget is 54 KB gzipped, up from 52 KB.

### Fixed
- The editor no longer throws when it is taken away with a toolbar menu open: the menu's closing came after its
  document had gone, and Safari has no selection there.
- `form-field` keeps its parts' own heights. Stretched in a grid's row beside a field with a longer hint, it gave
  the height to its rows: an `input-group`'s addon stood taller than its floating field, a gap under the field.
- `app-header`, `app-sidebar` and `app-main` take the shell's areas only right in `app`. In a grid of the page's
  own, every header fell into one cell, each over the last, as `app-banner` did before 0.24.1.
- Tracked forms: a checkbox or a switch after a hidden field of its name, which sends a value while the box is
  unchecked, is one checkbox field. Its flip was never a change: the field took the hidden field's kind and value, so
  the bar stayed clean and the flip was not sent. Its change and its refusal show on the box's row.
- A white label's links and every tone's `-text` form show in Firefox 132, the floor. They divide by a colour's channel,
  which it refuses, so the links fell back to the text's colour. An engine that refuses it now darkens the colour to a
  CIE lightness of 40 instead.
- A white label's focus ring reads on the ground: under `data-brand` it is `--redz-primary-text`, as the links are.
  It was the colour as given, so a pale one hid it: #f4c542 stood at 1.63:1 on white, under the 3:1 a focus ring needs.
- Every save of tracked forms takes the words left in the chips fields' entries first, and a refused one holds it:
  - the bar's Save of a form with `novalidate`, which saved anyway;
  - a dialog's form saved by a question's Save and go, which never took them.
  `REDZ.ui.track.save()` no longer says a refusal twice.
- The save bar's docs say how a dialog's form with several buttons names the one Control+S presses:
  `aria-keyshortcuts="Control+S Meta+S"` on it.

## 0.24.1 - 2026-11-11

### Fixed
- The save bar no longer covers a field the keys reach at the foot of a long tracked form (WCAG 2.4.11): while the bar
  shows, its height goes to `--redz-save-bar-height` on the root, and the page's scroll padding at the foot is that
  height and the room around the bar. The bar's own buttons take the focus without moving the page. The property is
  part of `contracts.track`: a page that draws its own bar sets and removes it the same way.
- A toast shown while a modal dialog is open no longer goes away with the dialog, nor comes back when it opens again:
  as the dialog closes, its toasts go on in the stack below it, out of the live regions that said them once.
- `app-banner` takes the shell's banner area only right in `app`: in a grid of the page's own, every banner fell into
  one cell, each over the last, as the docs' example of the four tones showed only the last.
- The app shell's docs put the side column `app-aside` in the main column's grid, as the resource demo does: right in
  `app`, whose grid has no place for it, it stood under the side navigation. The build refuses it there in a sample.

## 0.24.0 - 2026-11-11

### Added
- Tracked forms: `data-track` on a form keeps what it held once the page's scripts ran and marks what changed since -
  the control, a check's row, a combobox's face, the form and every tab that holds a change, each with `data-changed`.
  The page's tracked forms share one save bar built from the page's texts (`changes.*`): its words name the changed
  fields and the forms, `data-state` says `clean`, `dirty`, `saving`, `saved` or `error`, Save and Discard are never
  disabled and say when there is nothing to do, Save takes Control+S and Meta+S and runs the browser's checks first,
  and Discard offers Undo until the next edit or ten seconds. Save fires the cancelable `redz:save` with `changed:
  [{name, label, was, now}]`; a resolved answer makes what was sent the saved state and fires `redz:saved`, a refusal
  `{message, fields}` marks each field under its control and reveals the first, and a field refused as `{text, stored}`
  offers Keep mine and Take saved. While anything is changed, a link that leaves, a tab and a dialog's cancel or close
  ask Save and go, Discard or Stay (`leave.*`), and the browser's own question guards the rest. A password field with
  `data-secret` keeps its stored value while it is empty, and a `command="--clear"` button with `data-clear` clears it.
  `REDZ.ui.track` - `refresh`, `baseline`, `reset`, `dirty`, `changed`, `save`; the passport's `contracts.track` names
  what a page's probes may rely on.
- Chips for typed values: `chip-input` is one field of several values drawn as one box - the chips, then the entry, a
  `form-ghost` of any type, and an optional `command="--add"` button. Its hidden field is what the form sends, the
  values joined by `data-chips-join` (a comma by default), and the chips are drawn from it at load, for a box that lands
  later, on its own `input` or `change` and when a script sets it. Enter, the separator or the button takes the entry by
  its own rules - `min`, `max`, `step`, `pattern`, `type` - and a value held already (`chip.held`) or past
  `data-chips-max` (`chip.full`) is refused too: the entry turns `aria-invalid`, keeps its text, and the words stand
  under the box and are said at once. Words left in the entry are taken when the person leaves it for a place outside
  the box - a refusal then said politely - and when the form is sent or saved, which a refusal holds with the focus in
  the entry; a refused entry stays invalid until it changes, so nothing typed is lost unseen. A page that saves a form
  by its own script calls `REDZ.ui.settle(form)` first: it takes the entries' words as sending does and answers `false`,
  the focus on the first entry refused, or `true`; the passport's `contracts.chips` names it. `data-chips-order` sorts
  the values, numbers as numbers; a chip reads as the entry's `datalist` option of its value. Each chip's remove button
  is in the Tab order and takes Delete and Backspace; Backspace in the entry never removes a chip; added and removed are
  said politely (`chip.added`, `chip.removed`). In a tracked form the hidden field is one field marked on the box and
  named by the entry's label.
- `textCount(key, count, args)`: a count's text takes other `{names}` too, and the passport's `args` lists them.
- The floor checker judges scripts: `floor.php check` reads a `.js` or `.mjs` file and reports the browser APIs
  (`api.*`, `javascript.builtins.*`) and the few forms of syntax the floor lacks - a global, a `new`, a static, a member
  of `window`, `navigator` or `document`, a member only APIs short of the floor have - unless the file tests for it by
  `in`, `typeof`, `?.` or a truthiness test; `/* floor-allow NAME -- reason */` works as in a stylesheet. A member of
  one plain word - `bytes`, `sync` - is as often the page's own data, so its gap is a note to check by hand on standard
  error (`hand` in `--json`) that fails nothing; a name like `moveBefore` stays a finding. The library's gate judges its
  own scripts too.
- Redrawn regions: `REDZ.ui.swap(region, source, {signal})` puts the content of a `DocumentFragment`, a `Document`,
  an `Element` or a `TrustedHTML` into a region - never a string of markup - once nothing it would take out is in use: an
  open menu, popover or dialog in it or opened from it, a tracked form with changes, words being composed. It tries
  again as those end, a newer swap of the region overtakes a waiting one, and the promise answers whether it went in.
  What the person set is carried to the new content by id: a filter's choice, a search's words, a table's sort, a
  selection's checks, the selected tab, an open `details`, a `--toggle` region or tree group, the scroll of the region,
  its boxes and the window, and the focus with its caret - or, its row gone, the region. Elements with an id are parts:
  one the server sent unchanged stays as it is, its menu open, moved alive where the browser has `moveBefore`.
  `REDZ.ui.swap(source)` puts each top part of the source into its namesake on the page; the region fires `redz:swap`.
- Fields enabled or required by another field: `data-enable-when` with `data-enable-in` and `data-require-when` with
  `data-require-in`, read as `data-show-when` reads, on a field - the rule owns its `disabled` or `required`, the
  server's first render included -, on a `fieldset`, which takes its own `disabled`, or on any element, which sets each
  field inside it and leaves a field the page disabled or required itself so. While a rule disables a field, the shown
  texts with `data-show-when` it names in `aria-describedby` join the `aria-describedby` of every control that drives
  it, and leave as it is enabled; a checked radio a rule disables hands its check to the radio of its group with
  `data-enable-else`, which fires `input` and `change`, or is left unchecked. `REDZ.ui.follow(form)` reads the rules of
  the form, or of the page, again after a value set by code.
- `busy()` on a check, a radio or a switch the person has just flipped: `aria-busy` and `aria-disabled`, the focus and
  the look kept, the cursor `progress`, clicks and keys swallowed - a radio's whole group -, after 400 ms a ring in place
  of its mark or in its knob and the words of its `data-busy` or `busy` said politely. A refusal puts the flip back
  without a `change` - a radio to the choice its group held before - and shows its words in a danger toast; an empty one
  or an `AbortError` is silent. `data-apply` on one fires the cancelable `redz:apply` `{checked, value, signal}` on its
  `change`, answered by `respondWith(promise)`, and a tracked form leaves such a control out.

### Changed
- A table sorted again moves its rows alive where the browser has `moveBefore`: a menu open in a row stays open and the
  focus stays on its control.
- `data-show-when` counts a disabled field as empty, as the form sends nothing of it: a region no longer follows a field
  that a hidden region or the page disabled.
- The script's budget is 52 KB gzipped, up from 42 KB: tracked forms take about 5 KB of it.
- A form with `data-track` in a dialog saves as a tracked form, with `changed` in its `redz:save`; other dialog forms
  save as before.
- The busy overlay of `data-transition="busy"` does not start while a tracked form's changes have the browser ask
  before the page goes.
- A combobox's search is `type="text"` in every sample, the only input type ARIA in HTML allows `role="combobox"` on,
  with `enterkeyhint="search"` for the phone's search key; `type="search"` and `type="email"` there were invalid. A
  search with `inputmode="email"` refuses words that are no address, checked as `type="email"` would - and old
  markup with `type="email"` still works. The build refuses `role="combobox"` on another input type in the samples.

### Fixed
- A combobox put in after the page loaded was not drawn - its options' choice and its face's words - until the page set
  its value, and its face did not refit as it resized.
- In forced colors a check, a radio or a switch with `aria-disabled="true"` was not greyed as a disabled one is.
- A number field's step buttons followed its `disabled` only at load and on its own input: a field the page, its
  fieldset or a hidden region disabled later kept its buttons looking live.
- `busy()` on a field put its ring and its words inside the field, where nothing shows; they now follow the field.
- A field with `data-show-when` of its own was hidden but still sent; it is disabled while hidden, as a region's fields
  are.
- A page change whose view transition the browser aborted - the window resized or hidden as the page went - left an
  uncaught error in the console of the page that left.
- As the page changed, the header and the side navigation, which stand still, showed their old picture through the new
  one while the rest cross-faded: two current items at once in the navigation and their words doubled.
- With `data-transition="busy"`, a navigation that ended before its overlay started - the page's own question before
  leaving answered Stay, or a `stop()` - still held the main column under the overlay for ten seconds, where the
  browser says the navigation ended (Chrome, Edge); an engine that says nothing still leaves it to Escape.

## 0.23.0 - 2026-11-10

### Added
- The build holds the markup of the docs and the demo screens: every class is in a stylesheet or the page's own, every
  field has an id or a name, and a `div`, a `span` or a `pre` with a name has a role. The probes count a name on an element with
  no role when axe leaves it as incomplete.
- The passport's `classes` lists `nav-overflow-keep`, a class a page writes and only a script reads.
- The build refuses an endless animation that is not slowed for people who ask for less motion.
- The build refuses markup built from a string in the main bundle's and the packages' scripts, which a page that
  requires Trusted Types refuses.
- The editor runs on a page that sends `require-trusted-types-for 'script'`. It makes one policy, `redz-editor`, once, as
  its package loads, and the page names it in `trusted-types redz-editor`. Markup reaches it only as the editor's own
  panels, a value through the cleaner, or raw markup parsed inert. The build refuses an editor sink outside it. No other
  package needs a policy.
- The probes' pages require Trusted Types, as a strict consumer does, so a string of markup in any script is a finding
  in every engine that has them. `PROBE_CSP` in the environment replaces that Content-Security-Policy.
- Groups of the side navigation that open and close: `<details class="app-group">` with its
  `<summary class="app-section">`, the chevron drawn by the library. The server prints each open or closed. The group of
  the current page opens as the page loads, and `redz:group` (`detail.open`) tells the page of a person's open or close.
  Folded to a rail, every group opens and a line stands between them; as the rail unfolds, the groups it opened close
  again.
- `data-scroll` on `app-sidebar` places it as a page loads and as its panel opens. `keep` puts it where this tab left
  it, kept in sessionStorage; `current` brings the current link into view.
- Pages change with the header and the side navigation standing still while the rest cross-fades, in browsers with
  cross-document view transitions, and never for people who ask for less motion. `data-transition` on `<html>` is
  `fade`, the default, `instant`, `busy` or `none`. `busy` holds the main column under the busy overlay from 400 ms
  into a navigation to another page of the site, where the browser has the Navigation API, and the new page stands at
  once.
- The probes change pages in a frame. Their server answers late and writes `data-transition`, `data-scroll` and a trace
  of `pagereveal` as a query asks, so the transitions, the busy overlay of a page change and the side navigation's
  scroll are held in every engine.
- `busy-art`, a child of a busy region, shows the page's own picture in place of the spinner, the region's words under
  it. The main column is a busy region too: there a picture first in it stays in the middle of the window, and a main
  column without one is given the library's ring the same way.

### Changed
- Folded to a rail, a plain `app-section` that is not the first of the side navigation is a line, as a group is.
- Busy indicators run slower for people who ask for less motion, and none of them stops. A bar without a value and
  `progress-top` take 6 seconds, and spinners, a busy button, a busy region, a server filter and a kiosk's ring turn at
  half the speed. `progress-top` used to stand still, and the others did not look at the setting.

### Fixed
- A side navigation opened from the burger on a narrow window stayed a narrow panel over the page once the window grew
  past 1024 px, as a tablet turned on its side does; the panel closes there now, and a wide window does not open it.
- The docs show `carousel-inner` as `role="group"`, since a name on a plain `div` is prohibited. A page with a carousel
  adds the role to that element.
- The editor's source view, its HTML tab and its command search have an id: Chrome reports a field with neither an id
  nor a name.
- Every field in the docs' examples and the demo screens has an id or a name: a name for what a form would send, an id
  for what only the page uses.
- `flex-1`, which no stylesheet has, is `flex-grow-1` in the examples of the command line, the list group and the
  progress bar, so the row's end stays at its end.
- The list demo no longer carries `table-hover`, which has done nothing since every table lights its row.
- The image viewer opens on a page that sends `require-trusted-types-for 'script'`: it built its buttons' icons from a
  string, which threw, and its link did nothing.
- The editor cleans an earlier version of a block before it tries it on, as it cleans every other value.

## 0.22.0 - 2026-11-09

### Added
- `nav-overflow`: a danger or warning badge on a link folded into the menu shows on the More button, so a problem in
  the menu is seen with the menu closed: a badge of the worst tone with the sum of their numbers, or a dot of that tone
  when one of them is not a plain number. The button's name says which links they are, in the links' own words, and
  no new text is needed in `#redz-ui-text`. Other badges stay in the menu.
- A tab with `data-hash-within="PREFIX"` stands for a panel whose contents come later: an address that begins with
  PREFIX and names nothing on the page yet selects that tab, the address staying, and the tablist the panel brings
  takes its own tab from the same address.
- A `role="tablist"` put in the page later is taken up as it comes, as at load: one tab in the tab order, the first
  `redz:selected`, and with `data-hash` the tab the address names, with no write to the address and no scroll. An
  empty tablist is taken when its tabs come, and a tab added to a tablist leaves the tab order unless it is selected.
- The passport's `commands` names every `--` command the library handles beside the built-ins it stands in for, so a
  consumer's check can tell `--copy` from a typo. The build refuses a command the scripts handle and the docs do not
  show, or the other way round.

### Fixed
- Enter in the editor makes a paragraph in every engine. Firefox could lose the setting made when the editor starts and
  make a `div`, and a line that was a `div` took no Markdown shortcut such as `- ` or `> `.
- A badge that changes while the More menu of a `nav-overflow` is open no longer takes the focus out of the menu.
- An address that names a tab selects it at once at load: `redz:selected` comes once, not first for the default tab,
  and a tab that is disabled is not selected by the address.

## 0.21.0 - 2026-11-09

### Added
- `table-group-line` holds a band's label and its `table-group-end` slot in a box as wide as the visible part of the
  table: both stay in view while the table scrolls sideways, the slot goes under the label at the start when the two
  do not fit, and a slot wider than the line wraps inside itself. The label is one element, before the slot. A band
  without the line looks as before.

### Fixed
- A spark-line in a sorted table no longer hangs the tab on the first press of a sort button. A sort takes only rows
  and bodies the page puts in as a redraw, not any element added under the table, and a line whose values did not
  change stays as it was drawn; the two used to redraw each other without end.
- `MIN__JsSafe` keeps the space between a keyword and a name in letters beyond ASCII or one that begins with a Unicode
  escape: `var Ω` came out as `varΩ` and `var A` as `varA`, and its proof passed them, as it read such a
  name's bytes as punctuation. A newline that is the only separator after such a name is refused, as after any name.

## 0.20.0 - 2026-11-08

### Added
- The minifier's names pass, `MIN__JsNamesSafe`, reads what classic scripts are made of: `var`, function declarations
  and expressions with their own names, the parameters of functions that are not arrows - defaults, rests and
  patterns -, `arguments`, classes with fields, private names, static blocks, accessors and computed keys, getters,
  setters and computed methods of objects, generators, `for await`, labels, and functions declared in a block. It
  refuses `eval`, `with`, a function declared right under a statement or a label, a function declared in a block and
  read outside it, and a `var` within the reach of a `let`, `const`, `class` or `catch` of its name. A `var` or a
  function declared at the script's top level keeps its name, as a script shares it; a renamed function's or class's
  `name` property answers its short name. Of the family's 75 classic scripts it names 74, where it named 3; at gzip -9
  they are 1.5 % over esbuild's `--minify`, where they were 8.9 % over.
- `MIN__JsBlocks` refuses a script that reads a name another script of the call declares at its top level - by
  `const`, `let` or `class`, destructured ones too - whatever their order, as each is its block's own in the module:
  "b.js: total is declared at the top of a.js, and a block does not share it - share it through a name both read, such
  as window.NAME.total at byte N, line L", the byte in the reading script. The same name at the top of two scripts is
  not refused. It is exact where the names pass reads the script, and a lexical stand-in elsewhere.
- `REDZ.ui.more(list, answer)` starts a list's Show more again after the page replaced its items - a refresh, a filter
  its server answered - with what the page knows: `{total}`, `{done: true}`, or `{}` while the total is unknown; a
  question still out is aborted. A server search over the list did it alone until now.
- `REDZ.ui.selection(scope)` reads a selection again after code changed its checks' `checked` property, which fires
  nothing a script can see, and fires `redz:selection` if the selection changed.

### Changed
- A Show more button or a list the page puts in later, or a button given `aria-controls` later, is written at once:
  its count, cap and state. A list the page redraws is counted again by itself.
- A selection the page puts in later or marks with `data-select` later is watched as one at load; a check's
  `disabled`, `checked` or `hidden` and an item's `hidden` set by code are read again. A check hidden by code inside
  the selection leaves the count as one a filter hides does, and is checked again when it shows.
- The one action a `selection-bar` suggests is a `btn-primary`, as the docs and the list demo show it now: a
  `btn-subtle-primary` stands on the bar's own tint and reads as words, not a button.

### Fixed
- Show more moved the focus to the first new item's first link or button, and took an item that is itself a button
  out of the Tab order for good; it now focuses such an item and leaves its Tab stop.
- A region with `data-lazy` in a closed popover or dialog counted as shown: it loaded with the page and never asked
  again after a refusal. It now loads when the popover or the dialog opens.
- The README still named `redz:expand` for a tree's lazy group, which 0.19.0 replaced with `redz:load`.
- `MIN__JsBlocks` let through a function declared in a block and called outside it, which a classic script binds in
  the function around the block too and a module does not: the joined module threw a `ReferenceError` there. It is
  refused now: "LABEL: the function NAME declared in a block is read outside it, where a script reads it and a module
  does not at byte N, line L".
- The names pass gave a default parameter the name of a declaration in its function's body, which a default never
  sees: `(given = outer) => { const outer = 1; … }` read the body's `outer` once named. The body is a scope of its own
  when the parameters hold expressions. The library's own scripts never read a name that way; only their short names
  move.
- A toned button in a `selection-bar` - `btn-primary`, any subtle or outline tone - took the bar's white ground under
  its own words, and a disabled one lost its look; only a plain button takes that ground now.
- A link or a button in a row header of a board of `lanes` was cut by the header instead of ending in an ellipsis, ran
  into the room at the header's end and lost its focus ring; it now shrinks to the header, ends in an ellipsis - its
  `title` gives the whole name - and draws its ring inside itself.
- The list demo screen ran wider than its card, and the page scrolled sideways, in a window between about 1080 and
  1280 px wide: its section, price and sites columns now show from `lg:`, its changed and status columns from `md:`.

## 0.19.0 - 2026-11-08

### Added
- A banner for a state of the whole system, `app-banner` with the tones `app-banner-info` (the default),
  `app-banner-success`, `app-banner-warning` and `app-banner-danger`: the first row of `app`, above its header, across
  the window and sticky with the header under it; first in the body of a page without the shell; off paper.
  `REDZ.ui.banner({tone, text})` shows the one banner or replaces it, and answers a function that removes it;
  `REDZ.ui.banner(null)` removes it. The same tone and words again change nothing and say nothing, so a page may call it
  on every answer of its server. The words are said once, politely, at once for `danger`. Its height goes to
  `--redz-app-banner-height` on the root, which the header, the side navigation, `--redz-sticky-top` and the scroll
  padding add.
- `redz-ui-tools-<version>.zip` in every release: the tools a project runs on its own server and never serves, each
  the very file the release was built and checked with - `floor.php`, the browser floor checker, with its list
  `floor.json`, and `min.php`, the minifier -, PHP 8.4 or newer with no extension, no network, and their passport
  `redz-ui-tools.json`: the PHP they need, the file of each tool and the sha256 of every file. `tools/dist/` of the tag,
  written by `php tools/build.php`; the Check workflow runs both on PHP 8.4 with no extension loaded.
- The floor checker for a project: `php floor.php check [--allow=FILE] [--json] FILE…`, a finding a line on standard
  output and the summary on standard error, exit 0 clean, 1 findings, 2 for anything else; `--json` prints the findings
  as objects. An exception of a project's own carries its reason: `/* floor-allow NAME[, NAME…] -- reason */` covers its
  lines and the next one, `--allow=FILE` a set of files; one that allows nothing is a finding. It applies the release's
  exceptions of scope `any` only.
- The minifier for a project: `MIN__JsBlocks([$label => $js, …])` joins classic scripts, each in a block of its own, for
  one ES module, and refuses what reads otherwise there - a static `import` or `export`, a `var` or a function declared
  outside any function, `this` outside any function but an arrow, `with`, an HTML-like comment, a legacy octal number or
  escape; `MIN__SelfTest()` gives the samples it proves itself on that misfire. A class's private names `#name` are read.
- Outside judges of the minifier on every commit, `php tools/judge.php`: Lightning CSS reprints every stylesheet it
  squeezes, the library's and the css-tokenizer-tests corpus, as written and as squeezed, which must read the same;
  esbuild parses every script it writes for the browser floor; a watch on the size of the two main files against esbuild
  `--minify`. Both are native binaries from npm, pinned by version and sha512.

- The passport names the arguments of every text: `args` beside `texts` and `plurals`, and `editor.args` beside
  `editor.texts`, give each key the `{names}` the library fills in it, `[]` for none, `["count"]` for a count. They
  are read from the scripts' calls, and the build fails when two calls of one key pass different names or the
  library's own English text of a key uses other names than its calls pass.

- A combination that a button's or a link's `aria-keyshortcuts` names is the page's even while none of them can be
  pressed: disabled, busy, hidden, inert or outside the open modal, it never reaches the browser, so a page's save keeps
  `Ctrl S` from the browser's own save while it saves or has nothing to save. The first that can be pressed is pressed.
- A password field tells the page each time its text is shown or hidden, by the person or on its form's submit or the
  page's return from the history: `redz:reveal` bubbles from it, `detail.revealed` true or false.
- `data-ago="short"` on a ticking `time` says how long ago it was in the short words of the page's language ("42 min.
  ago", "42 мин. назад") for a narrow place such as a stat tile; `data-ago` alone keeps the long words.
- Filter buttons: a button with `command="--filter"` and `aria-controls` naming a region shows only the items whose
  `data-NAME` holds a word of its `value` - `NAME` is the button's `name`, `state` without one. The buttons of one name
  are one choice, `value=""` shows all, and pressing the pressed one again shows all; names narrow together and with the
  search field. `data-filter-count` counts: in a button its items, in a `data-filter-group` the group's, with a region's
  id the page's text `filter.count`. A `data-filter-group` hides while none of its items shows. A press says the count;
  the region fires `redz:filter` with `{count, total}`; items the page puts in or changes are filtered again.
  `REDZ.ui.filter(region, {name: value})` chooses from code and answers the count, `null` clears. Any element with a
  `data-search` is an item, and a table row matches its band's label too.
- A search on the server: a field with `data-filter-server` fires `redz:search` with `{query, form, signal}` on the
  field 600 ms after the typing pauses, at once on Enter and Escape and when another control of its `<search>` or form
  changes; answered with a promise, the region is `aria-busy` and a field in a `form-adorn` shows a ring, a newer
  question aborts the one before and a late answer is dropped, and the count is said - the answer's `count`, else the
  items there are.
- Show more: a button with `command="--more"` and `aria-controls` naming a list fires `redz:more` with `{shown,
  signal}` on the list; answered with a promise, the button is busy, then the focus goes to the first new item and the
  page's text `more.loaded` says how many came. The answer may say `{total}` or `{done: true}`; `data-more-total` is a
  total known from the start, `data-more-max` a cap whose `data-more-cap` sentence takes the button's place, and a
  `data-more-count` reads `more.count` ("10 of 23") or `more.some` ("10+"). `list-more` is the row under a list that
  holds them. A server search over the list starts it again.
- Selection: an element with `data-select` holds a selection; a check with `data-select-all` heads its checks (or those
  of the scopes its `aria-controls` names) - checked, mixed or clear, and pressed it checks or clears them all. Only
  enabled checks in items a filter shows count: a checked row a filter hides leaves the count while hidden and is
  checked again when shown. A `selection-bar` inside hides at zero, a `data-select-count` says the page's text
  `selected`, and the scope fires `redz:selection` with `{count, total, values}`. `data-select="rows"` checks a row
  clicked anywhere but on its controls; a `data-select` inside another is a group; `command="--select-all"` and
  `"--select-none"` buttons do what a head does.
- Sorting in place: a `table-sort` button with a `value` sorts its table's rows by each row's `data-sort-VALUE`, else
  the cell's `data-sort-value`, else its text - numbers as numbers, words in the page's language, an empty value last
  both ways, ties in the drawn order, a band's rows under it with its subtotal last. `data-sort-first="descending"`
  starts the other way; `data-sort-reset` on the table makes a third press bring back the drawn order. The page's texts
  `sort.ascending`, `sort.descending` and `sort.none` say it. The table fires the cancelable `redz:sort` with `{key,
  direction}` first, for a page that sorts itself; rows the page puts in are sorted the same, and `REDZ.ui.sort(table)`
  sorts again.
- A question that waits for the server: `REDZ.ui.confirm({..., run})` carries the answer out before the dialog closes -
  `run({choice, phrase, signal})` answers a promise; meanwhile OK is busy, the other buttons unavailable, the body inert,
  Escape and a click outside held. Refused with words, a danger alert with them stands right above the footer, said at
  once, the buttons wake and the focus stays on OK. A dialog closed by code meanwhile aborts the signal, and a later
  refusal is a danger toast. `choice: {label, items: [{value, text, hint}], value}` puts radios above the phrase, and
  the answer is then the chosen value. A dialog of the page's own waits the same way: a `form[method="dialog"]` fires
  the cancelable `redz:save` with `{form, data, submitter, signal}` on its submit.
- A third answer: `REDZ.ui.confirm({..., alt: {text, tone, value}})` puts a button at the footer's start - Discard
  beside Stay and Save - that answers its value; `focus: 'ok'` or `'alt'` starts the focus there instead of on Cancel.
  `dialog-footer-start` is that place in any footer, and a footer of three buttons in a dialog narrower than 368 px
  stacks them full width, the confirming one on top.
- `REDZ.ui.alert(box, {tone, text})` fills a box with an alert of the tone, its icon and the words, and says them -
  politely, at once for `danger`, the same words again said again; `null` empties it; a promise shows the page's text
  `busy` past 400 ms, then what it answers or its rejection. No live role on the box.
- `REDZ.ui.status(line, {tone, text, keep: true})` keeps a success or an info in the line.
- A text download: `command="--download"` naming a field, a textarea or any element downloads its value or its text,
  `data-file`, `data-type`; a `text/csv` file starts with a UTF-8 byte order mark unless `data-bom="false"`.
  `REDZ.ui.download({text, file, type, bom})` or `({blob, file})` does it from code. Each download is said, in the
  page's text `downloaded`.
- `busy()` on an item of a menu holds the button that opened the menu busy too, the outermost one for a menu inside a
  menu. A region's `data-busy` shows its words under the spinner and says them instead of `busy`. Any other element - a
  cell that checks - shows a small ring after 400 ms and, for a screen reader, the words of its `data-busy` or `busy`,
  saying nothing aloud.
- Contents loaded the first time they show: `data-lazy` on a `details` or its `accordion-body`, a region a `--toggle`
  button opens, a tab panel or a tree's group fires `redz:load` with `{region}` when it first shows - open at load, put
  in open later, or opened by a person, never for the paper. Answered with a promise, an empty region shows three
  placeholder lines; a refusal shows its words in the region, which stays open, and the next opening tries again.
  `data-lazy` written again on a region that shows loads it again.
- Uploads: `data-paste="page"`, or an element's id, takes files pasted anywhere on the page or in that element - a paste
  of words into a text field stays words, the one in the open modal or the one that shows takes them.
  `REDZ.ui.upload.clear(upload)`, and the form's reset, takes away the files not yet stored, their sending aborted;
  `REDZ.ui.upload.settled(upload)` answers once nothing sends. `redz:change` adds `pending` and `failed`, and while a
  file sends the file field is invalid with the page's text `file.pending`.
- `data-follow` on any element that scrolls keeps its end in view while its contents come in or grow, a ResizeObserver
  on it and its children; `data-follow="current"` keeps its child with `aria-current` in view at the nearest edge with a
  step's room beside it. A `command="--follow"` button naming it shows while the reader is away and something new came
  in, and brings the end back; `follow-dock` floats it at the middle of the box's bottom.
- `action-bar`, a sticky bar at the bottom of the window on the page's tinted floor, with `action-bar-text`: across its
  region, clear of a phone's home bar, aside on a touch screen while a field has the focus, off paper.
- A list group's item whose title is a `stretched-link` is a link as a whole by script, as a table's row: its words stay
  selectable, and Ctrl, Cmd or the middle button open a new tab. `list-group-actions` holds its buttons, dimmed until the
  item is pointed at or focused.
- The package `redz-ui-qr`, `js/redz-ui-qr.min.js` in `packages.qr`: draws the QR code of a text into a `qr` tile as one
  SVG path that traces each dark region, so no seam shows on paper or at any zoom - `data-qr`, `data-qr-level` (`L`,
  `M` by default, `Q`, `H`) and `data-qr-quiet` (4) in the markup, or `REDZ.ui.qr(tile, text, {level, quiet})` for a
  text such as a secret that should sit in no attribute, `null` to empty it. Byte mode UTF-8, versions 1 to 40, the
  level raised for free when the same version holds more; the tile is `role="img"`, named by the page; a text too long
  empties the tile, marks it `data-qr-error` and hides it. Built without `innerHTML` or a `style` attribute, so a
  strict CSP with Trusted Types passes. A module never falls under 3 px (`--redz-qr-module-min`): the tile grows.
- `logo`, a white mat for someone else's logo in both themes, with a border: 32 px high, `logo-sm` 28 and `logo-lg` 40,
  an `h-*` utility for a banner (`h-88` added), and as wide as its logo asks - `data-ratio`, its width by its height,
  widens it by the ratio to the power 0.75, from square to four times as wide, and the picture fills 90 by 80 % of it.
  `data-color` grounds a logo drawn on a solid color, `logo-fade` softens its sides into it, and an `img.logo-ground` is
  a blurred copy behind a photo; `choice-media` takes the same, a logo there as high as the banner over the fourth root
  of its ratio, so a 4:1 wordmark gets 70 % of the height and stays readable.
- Share links for X (`share-x`), Viber (`share-viber`, its letters drawn as VK's are) and WeChat (`share-wechat`, a plain
  button for the page's popover with a QR code); `data-share-url` and `data-share-title` on any element write the
  share links and copies inside it - a row of buttons without a menu.
- A text token per tone, `--redz-TONE-text`: where a tone is text - a subtle badge, an outline or subtle button,
  `text-TONE`, an alert's icon, a form's and a log's tone - it reads it. It is the tone itself, and under `data-brand`
  the brand darkened in the light theme, its hue kept, to a luminance of 0.13 at most, so it reads at 4.5:1 on white
  and on its subtle fill. `data-brand-secondary`, `-success`, `-info`, `-warning` and `-danger` derive their tones the
  same way, each with its `-subtle`, `-contrast` and `-text`.
- `meter meter-stacked`, a meter of several parts on a `div role="meter"`: each child's `data-v` its share of the scale,
  `data-tone` its color, 2 px apart; a part with `data-over` is hatched red, readable without its color.
- Charts: `chart chart-line` draws one series as an SVG line with its area under it, behind the rows that keep their
  tooltips and mark their point under the pointer; `spark-line` draws a sparkline as a line; `spark-strip` in a `strip`
  fills its box with a cell a day in its state's tone - 90 days, 60 below 560 px, 30 below 360 px, the oldest going
  first - and the `strip-head` caption with the `data-days` shown is the one that shows.
- `command-line`, a command to copy in one frame: one line that scrolls under a fade at its cut edge, never under the
  copy button in its own column, left to right on any page, selected whole by a click; a `var` is an amber chip of a
  part the person puts in. `command-steps` numbers commands run one after another in circles; a `--copy` naming the
  list copies them all, a line each, and one inside a `command-line` without a target copies its command.

### Changed
- `card-img-overlay` lays its words in white on a shade that rises from the bottom of the picture, and its links turn
  white with them: the words kept the text's color, so on a phone dark words stood on dark water. A `card-img` under an
  overlay fills its card, so a card a grid stretches stays a picture instead of a picture over a white end.
- A table row whose `table-check` box is checked is tinted, as a row with `aria-selected="true"` is.
- A tree's group with `data-lazy` asks the page by `redz:load`, as every region that loads, instead of `redz:expand`
  (no page listened for it); a refusal now leaves the group open with the page's words instead of closing it.
- A list group's item follows `data-density`: 12 px by default, 8 compact, 16 comfortable, 20 spacious.
- `data-follow` is read by `js/follow.js`, which replaces `js/log.js`.
- The link follows the primary tone's text token: under a light `data-brand` it stays readable.
- A chart's first and last day labels are found by type, so a line drawn among the rows does not move them.
- The budgets: the main stylesheet at most 38 KB and the main script 42 KB, gzipped.
- `floor.json` carries, for each name that falls short at the floor, its BCD key, and for each vendor form the browsers
  that take it; its exceptions carry their scope and, for a key, the names under it. The verdict `prefix -webkit-` gives
  way to the browsers of `"-webkit-"`.
- Every exception of `tools/floor/rules.json` has a scope: `any` for an engine's own fact, `library` where the library's
  own code stands in - `js/menu-place.js` places only the library's menus and tooltips.
- The library's floor gate, `tools/floor.php`, judges through the checker each release ships and by `floor.json`, and
  runs that checker on its command line on every commit.
- A refusal of the minifier names the byte and the line of the text it was given, with the code around it, and has the
  byte as its code; a fault of its own proof is a `LogicException`.
- The floor gate and the minifier read bytes without the ctype and mbstring extensions: on macOS ctype read bytes by the
  locale, so a byte such as 0xA0 counted as a space there and not on Linux.

### Fixed
- The minifier no longer hangs on a stylesheet that ends in a ``; it refuses it (since 0.4.0).
- The minifier refuses a script with a string, a pattern, a template or a comment that runs to its end, and a string or
  a pattern that runs past its line, instead of failing in its own proof.
- A `table`'s head sticks at the top of a page without the shell, or under a page's own bar by `--redz-sticky-top`. It held the shell header's
  height everywhere, so a table at the top of such a page had its head over its first row.
- A `menu`, `popover` or `dialog` inside a `th` takes the size, weight and color of the page's text, not the head's.
- A group's end slot `table-group-end` in a table wider than its `table-scroll`, as on a phone, stays at the scroller's
  visible end, over a label that runs under it. It stood at the far end of the band, out of sight until scrolled there.
- A `table-group` band in a `table-scroll-first` or `table-scroll-last` keeps its own background and no line: it took
  the held column's background, line and stickiness.
- A search field over a table with groups keeps a group's `table-group` band and `table-subtotal` while a row of the
  group matches, and hides them with the group's last row. It matched each band and subtotal against its own words, so
  a search hid the band of every row it found.
- A search field's `data-filter-empty` note shows only while words are typed: in a region with no items, a search typed
  and cleared left the note that nothing matches.
- A white label's `--redz-primary-contrast` is black or white by the luminance of `--redz-brand`, so its words read at
  4.5:1 or more on any colour. It went by the colour's lightness and turned white below 0.62, which gave 3.7 to 4.5:1 on
  many mid tones, such as `#4f9453` and `#7a7a7a`.
- A tablist with `data-hash` takes a new address as a person's choice, through `redz:select`: a page that refuses it,
  with unsaved edits, keeps its tab and gets the address back. A link to a panel or the back button selected the tab
  past the page's question. The panel the address names comes into view, as at load.
- A `stretched-link` in a `list-group-item` makes that item its link, and the item's other links and buttons stay their
  own. The item was not the link's box, so the link covered the first screen of the page, wherever the list stood.
- A button `REDZ.ui.busy()` marks keeps its own fill and edge while it waits, as the states table shows it. The
  `aria-disabled` it is given turned it to the disabled look, which on the page floor of a dialog's footer left only the
  spinner to see. A busy outline button without an icon keeps its edge too.
- A logo in a `choice-media` without `width` and `height` fits the banner: its height went unbounded, so a wide logo
  drew at its own size, 236 by 68 where the banner holds 40.
- On a phone, a shell without an `app-sidebar` lays its main region edge to edge, as one with a sidebar does; it kept
  an 8 px margin at the start. The same holds in print.
- A shortcut leaves alone a button inside an `inert` region, which it pressed, and keeps a held combination's repeats
  from the browser: holding the keys of a page's save let the browser's own "Save page" through after the first press.
- A `list-group-flush` right in a `card`, under its header, gives its rows the card's 16 px at the sides, as Bootstrap
  does: its rows' words stood against the card's edge (since 0.2.0). Inside a `card-body`, which has its own room, the
  rows stay flush.
- An `alert` keeps its icon beside its words in a narrow box, such as a dialog on a phone: below about 320 px its words
  wrapped under the icon, which stood alone on a line above them.
- A `selection-bar` in a narrow box with more than one action keeps its clear button on the line of its count, at the
  end, and its buttons wrap below them: the clear button, last, wrapped onto a line of its own at the start.
- A busy region's words stand on a ground of the region's color, as wide as they are: they spanned the region over the
  dimmed words under them, which on a narrow region read through them.
- A row header, `th scope="row"`, in a `table-scroll` keeps its words on one line, as the scroller is there to give the
  table its width: on a phone "Boat A" broke onto two lines. `text-wrap` lets a long one wrap again.
- A tooltip hides on a scroll only when the scroll moves its element: any box scrolling anywhere hid it, so a log with
  `data-follow` taking a line, or a page nudged by a pixel, closed the tooltip a reader was on.

## 0.18.2 - 2026-11-06

Pack `it` found a row's menu turning see-through, and the cause reaches further. Browsers now stop `:hover`, `:active` and
`:focus-within` at the top layer, so an open menu or dialog no longer tells the row around it that the pointer or the focus is inside.
A row now asks whether it holds an open layer. It no longer asks only where the pointer and the focus are.

### Fixed
- A `menu` or `dialog` inside `table-actions` is not dimmed with the row's actions.
- A row keeps its actions lit while its menu is open, wherever the pointer goes, for a menu in the row and for one shared from outside
  the table. `tree-actions` too: they used to vanish while a button among them had its menu open.
- A `dialog` or `[popover]` takes no `text-align` or `white-space` from where it stands. A long item of a menu in a table cell wraps, where
  it ran out of the menu.

### Changed
- A row holds its light while its menu is open.
- The release files carry a banner of the name and the address, and the editor's its license too. `css/icons.min.css` stays as it is.

### Docs
- The table page shows a menu in a row.
- On these pages a row's actions stayed dim under a real pointer and a tree's stayed hidden: the page's own state mirror did that, the
  library did not, and it is fixed.

## 0.18.1 - 2026-11-06

Two fixes the ERP found moving onto 0.18.0.

### Fixed
- A `step-list-body` that is also a `vstack` takes a line of its own under the step's name. 0.18.0 put it beside the name.
- A caption of a board's scale that would touch the one before it hides, by measure, in any language and at any width. It replaces
  the rule that hid every second caption in a narrow region, which let a long first word run into the next one.

## 0.18.0 - 2026-11-06

What the ERP's walk and the move of its screens left: a step that waits for a press, step details that fit a phone without a
width in sight, and every table lighting its row.

### Changed
- Every `table` lights the row under the pointer, on a device with hover, so `table-hover` does nothing now and can go.
  `--redz-row-hover` sets the light, on the page or on one table, and `table-static` keeps a table's rows still. A tinted row keeps
  its tone and a selected one its color. The editor's Hover property writes `table-static` for no.
- A `step-list-detail` stays at the end of the line while the name and it fit, and falls under the name, aligned with it, when
  they do not, at any width of the page. An empty one takes no room. The step's icon stands in its padding, out of the flow.
- `.diff` scrolls in its own box past 25rem and prints in full; a `max-h-*` utility sets another height. One that may scroll
  takes `tabindex="0"` and a name.
- A link `nav-overflow` folds is marked `data-overflow` alone, so `hidden` is always the page's. A page that read `.hidden` to
  find a folded link reads `[data-overflow]`.

### Added
- `data-state="ready"` on `step-list` and `stage-list`: next, it waits for a press. It wears the look of `current`, and its icon
  stays still.
- `data-highlighted="hold"`: a mark the page sets itself stays until the page takes it away, whatever the pointer does.
- `--redz-lanes-track`, the color of a board's track.

### Fixed
- `d-none` beats every display class on its element, `vstack`, `hstack` and `grid` among them; a width prefix still beats it.
- `nav-overflow` looks again when the page sets or clears `hidden` on a link, a folded one too.
- A `stat` keeps the tone of an `icon-tile-*` on its tile.
- A `vstack` as an `alert`'s words stays beside the icon however long its text.
- `REDZ.ui.confirm({title})` with nothing else has no empty body.
- A lit lane of a board tints its track too, the grid on top.
- A row with a `stretched-link` lights in the row's color, not a gray of its own.

### Documentation
- Icons from another host: a browser fetches a mask in CORS mode, so that host must send `Access-Control-Allow-Origin` on `.svg`.

## 0.17.0 - 2026-11-05

The editor gets the rest of what was decided on the mockup: live facts, an AI that only suggests, a review word by word, the
tone pad, translations side by side, the page's reading, and who wrote what. No model is ever called from a page.

### Changed - the license of the editor
- From this release the editor, `editor/` and its built files, is under PolyForm Strict 1.0.0, in `dist/LICENSE-editor`: noncommercial
  use only, no changes, no redistribution. It comes with REDZ products under their terms; anything else needs a separate license, see
  `LICENSING.md`. The library stays under MIT, and versions up to 0.16.0 stay under MIT as released.

### Added - the editor
- **Live facts:** `<data value="KEY">` stands in every place a price, a date or a phone number is used, by `options.facts`.
  `@` in the text puts one in, Facts in the foot counts its places and changes it in all of them through `options.onFact`.
  A value typed by hand where a fact holds it is found by the checks.
- **The AI's seam:** `options.ai(task, {signal, progress})` is the host's and async. Tasks `rewrite`, `tones`, `translate`,
  `write`, `read` and `alt` carry plain words, a fact as a token `⟦KEY⟧`. A refusal answers `{refusal}` and is said as one. A
  closed block is never sent, and an answer whose block changed, whose fields do not fit or that lost a fact is left out.
- **The review:** a suggestion is drawn word by word by `Intl.Segmenter`, each change taken or left alone, and the value stays
  what it was until the last one is decided. Marks on the words around a change stay. One task is one step of undo, and
  `options.onBatch` hears it as one batch.
- **The lock on what an AI writes:** it answers flat blocks of the passport's schema `editor.write`, and the editor writes them
  as REDZ.UI markup by the catalog, so a kind, a tone or a size the library does not have cannot come out.
- **The tone pad:** nine versions from one request, shorter to longer and stricter to warmer, opened at once and tried on the block.
- **Side by side:** the source language in a frame of its own, row by row. `data-from` keeps the hash of the source's words a block
  was made from, so only the block that changed goes stale; a price that changes stales nothing. A stale row says what changed, by
  `languages[].versions`. Translate all sends every row left as one task. `options.source` names the language.
- **Ask the page:** what a visitor's assistant would answer from this page alone.
- **Who wrote it:** `data-by` and `data-checked` on a block, shown by the strip, kept with `ids`. Text nobody checked is listed in the
  checks. The right `review` signs it; a person without it can take a suggestion, and it stays unchecked.

### Changed
- `languages`: a language the session left keeps what was written in it when the session comes back to it, also without `getLanguage`.
- The foot holds the AI's menu, Facts and Check. A page that looked for the Check button as the foot's first button looks for
  `[data-editor-foot="check"]`.

### Changed - the library
- The budgets: the stylesheet at most 36 KB, the script 34 KB, gzipped.
- A plain `btn` in an `input-group` wears the field's line, an accent face and weight 600, so the group reads as one control; a plain
  `btn-icon` there reads as `input-group-text`. Solid, outline, subtle and text buttons stay as they are.
- A click on a control with `aria-disabled="true"` and a title shows the title for three seconds and says it, as a tap always did.
- The mark of a `table-danger`, `table-warning`, `table-active` or current row stands on the first cell a phone shows, when a `d-none`
  cell comes first.

### Fixed
- The caret in a block whose text changed under it threw in Safari, which stopped undo.
- A dialog and the palette keep their column while they close: for 0.2 s the header, the body and the footer stood in a row.
- `stat-label` and `stat-sub` break one long word instead of running past a narrow tile.
- A deep link to a tab's panel leaves the tabs in view, under a sticky header too.

### Added
- `REDZ.ui.combobox.set(list, values)` sets what a list holds from the page, as a choice does: its hidden fields, its button
  or chips, then `input` and `change`. A form's Discard can go back to the last saved value; `reset` goes back to the first.
- `data-changed` on a `nav-link` draws the dot a field's mark has; the tab's `aria-label` says it to a screen reader.
- `form-more` on a `details` folds a long hint under a field, with a chevron that turns.
- `data-tooltip-delay` on a title or around it sets the wait of its tooltip; `0` shows it at once.
- A folded rail's tooltip stands beside its link, so it covers no other icon.
- `--redz-progress-top-size`, `--redz-progress-top-track` and `--redz-progress-top-glow` set how much the request bar shows.
- A flush list group with an `edge-start-*`, a tinted `bg-*-subtle` or an `alert` row gives every row a card's side room, and edged rows keep
  their starts in line.
- `--redz-card-header-bg`, `--redz-drawer-header-bg` and `--redz-dialog-header-bg` tint a section's head; a dialog's takes
  `--redz-dialog-header-end` and `--redz-dialog-header-line` for the room and the line under it.
- `table-scroll-last` holds a wide table's last column in place, where a row's buttons stay in view.
- `--redz-table-head-bg`, `--redz-table-head-text`, `--redz-table-head-weight` and `--redz-table-head-border` set the look of every
  table head from a product's tokens.

### Fixed
- `data-show-when` and a switch's hidden twin: a hidden field beside a checkbox or a radio of its name is what the form sends
  while none is checked, so `data-show-in` can name its value and a region without `data-show-in` no longer counts it.

## 0.16.0 - 2026-11-05

The editor is rebuilt around a living block: nobody needs HTML to change a REDZ.UI element, and every setting the
library has is one click away. Every block has a stable id, so its history, protection and, later, its translations stay
with it.

### Changed - the editor's words and marks, so update your pages
- The editor's texts changed: the passport's `editor.texts` lists about 150 new keys, and `editor.block`, `editor.block.up`,
  `editor.block.down`, `editor.block.edit`, `editor.block.columns`, `editor.block.delete`, `editor.columns.*` and
  `editor.image` are gone. A page gives its island what the passport lists.
- `editor/` is split into modules, still one file in `dist/`. The classes `editor-island*` are gone.
- A block's parts are no longer edited as HTML by everyone: the HTML of a block and of the page is an expert's, under the
  right `html`.
- The value holds every block's `data-block` and `data-lock` only with the option `ids`. A CMS passes it.

### Added - the editor
- **Blocks you can change without HTML:** the words of a block are fields found by walking it, so typing never breaks its
  markup. Hover a table for the bars of its row and column, a list for the bar of its item, with plus, trash and arrows.
  Click a word for the element bar: the path of the block down to that word, its settings, copy, move and delete.
- **The catalog:** `tools/catalog.json` names what can be changed on 19 elements, nested ones too, also in the passport as
  `editor.catalog`. The build refuses a class the stylesheets do not have, and a variant of a covered component that is
  neither in the catalog nor set aside with a reason, so a new variant cannot be forgotten.
- **The card of a block:** settings tried on while hovered or focused and kept by a click, Esc takes them back; a list's
  words as bullets, numbers, a list group, cards, an accordion, steps or a table of two columns, the words untouched; the
  block's own history, one block going back while the others stay, `options.versions` adding what the host stored; on a
  table, the numbers of rows and columns and the header row. It stands beside the editor, and on a phone as a sheet on the
  side away from its block, so it never covers what it changes.
- **Rights:** `options.rights`, flags `html`, `ai`, `design`, `structure`, `facts`, `lock`, `review`, and `langs`; left out,
  all but HTML and protection; given, a key left out is off. `setRights()` changes them on the open page. The passport lists
  them as `editor.rights`. They only hide controls: the server decides on every save.
- **Protection:** `data-lock="form"` keeps the words open and closes the form, the place and the removal; `data-lock="all"`
  closes the words too. Neither a selection nor Backspace deletes a protected block, and in the page's source it is a
  marker that comes back untouched, even when its line is removed.
- **The expert mode:** the HTML tab of a block and the source of the page, cleaned, naming what was taken out and the classes
  REDZ.UI does not know.
- **Typing:** `##`, `###`, `####`, `>`, `-`, `*`, `1.`, `**bold**`, `*italic*` and `` `code` ``; `/` on an empty line for the
  blocks; ⌘/ for all the commands; Alt Enter for the card; ⌘⇧ and an arrow to move a block; Tab and Shift Tab to nest a list;
  Tab through a table and a new row after its last cell.
- **The handle:** a block moves by dragging it, with a drop line and a View Transition where there is one; pressed, it opens
  the card.
- **Paste:** Word, Google Docs, spreadsheets and Markdown from a chat come in as REDZ.UI markup: a table stays a table, a
  heading a heading, every style and font stays behind. A link pasted over selected words links them.
- **The lens:** the strip above the text changes the width, the theme, the site's stylesheets and the language under it, and
  the text stays editable.
- **The checks:** the foot counts the words by the language's own word breaks, so Thai and Burmese count too, and lists an
  empty heading, a skipped level, an image without words, a vague link, a long paragraph and a table without a head.
- **The toolbar:** 36 px buttons with 20 px icons, a filled pressed state, the block's style as a word, an Insert that stands
  out, one scrolling row on a phone, undo and redo from the editor's own history, the caret back where a change started.
- Lists and formats are the editor's own: the browser's commands keep a paragraph with attributes around a list. The value
  says `strong` and `em` whatever the browser wrote.
- The keys hold in fields in every engine: Safari no longer throws the caret out on Enter or pulls words out on Backspace,
  Firefox crosses blocks by the arrows. Nothing touches the text while a character is composed.
- A line to type in between two blocks takes no room until the caret is in it, so the text stands as the page will.
- Markup the catalog does not know, as a migrated body has it, comes back as it came: old `font` and `center`, styles, tables
  with `colspan`. Its words can be typed, and a command takes away only what it wrote itself.
- The frame follows the page's theme live. The editor's preview names its script hosts: Firefox never matches `'self'` in a
  frame of its own, and the library may live on another host.

### Added - the library
- `REDZ.ui.status(line, null)` empties a status line.
- `data-density="comfortable"` and `"spacious"`, for tables and rows: the editor's sizes of a table.
- `badge-sm`, `badge-lg`, `alert-sm`, `alert-lg`.
- `tree-item` is in the class vocabulary.

### Fixed
- An inline edit in a `thread` keeps the message's full width.
- Escape closes a menu whose item shows a tooltip: the tooltip no longer holds the first press back.
- A tooltip survives a page that replaces its body.

### Probes
- A behaviour check can be a walk that yields real input: clicks, moves of the pointer, keys, typed text and drags. The
  editor's walk runs on every desktop engine: every kind of block, every level of rights, lists, paste, the lens and the keys.

### Budgets
- The editor's script has a soft ceiling of 70 KB gzipped, it was 30, and its styles 8 KB, they were 5. It is 30 KB today.

## 0.15.0 - 2026-11-05

A release is now the folder a project serves, and the icons are a release of their own: 13 files of 480 KB in place of
2,219 files of 8.9 MB, and a new version of the library no longer moves 2,078 icons nor empties their cache.

### Changed - renames, so update your links
- The archive `redz-ui-<version>.zip` is the folder a project serves, as it is: `css/`, `js/`, `LICENSE`, `NOTICE` and
  `redz-ui.json`. There is no `dist/` in it, and every CSS and JS file is minified:

  | Before | Now |
  | --- | --- |
  | `dist/redz-ui.min.css`, `dist/redz-ui-NAME.min.css` | `css/redz-ui.min.css`, `css/redz-ui-NAME.min.css` |
  | `dist/redz-ui.min.js`, `dist/redz-ui-NAME.min.js` | `js/redz-ui.min.js`, `js/redz-ui-NAME.min.js` |
  | `js/floor.js` | `js/floor.min.js` |
  | `css/icons.css` | `css/icons.min.css`, in the icon pack |

- The sources, the docs, this file, the README and `floor.json` are no longer in the archive: they stay in the
  repository and in the tag's source archive.
- The passport: `dist` is now `main`, `{css, js, floor}`, each path relative to the version's folder, as are the paths of
  `editor` and `packages`. `icons` is `{name, version, css}`, the pack this release needs. `css` and `js`, the lists of
  source files, are gone, and `files` lists what the archive holds beside the passport.
- In the repository `dist/` is that folder, passport included, and a CDN reads `dist/css/...` and `dist/js/...` by a tag.

### Added
- The icon pack: `redz-ui-icons-1.13.2.zip` under the tag `icons-1.13.2`, a release that changes only with Bootstrap Icons.
  It holds `css/icons.min.css`, `icons/` and its own passport `redz-ui-icons.json`, with the sha256 of every file. A
  project keeps it in a folder of its own, whose address does not change with the library's version.

### Fixed
- A `th` in `tfoot` reads as a row's head, not the table's: it kept the head's band, 12 px, `nowrap` and sticky place (#99).

### Changed in the editor
- Its frames take the icon masks from the address the page links `icons.min.css` from at that moment, whatever its host
  and query. A page that links no icons has none in the frame.

### Checks
- `php tools/build.php --check` refuses icons that changed under a published pack's version; `tools/release.php` refuses
  an archive that differs from what its passport lists. A behavior check of a `th` in `tfoot`.

## 0.14.1 - 2026-11-05

Four fixes from a walk of the ERP's screens in Chrome and Safari, and from the ERP's list.

### Fixed
- A title's tooltip no longer opens when the focus comes back from a closed menu or dialog. In Chrome it threw
  `InvalidStateError: Invalid to show a popover during another show operation` on `Esc` from a menu opened by a titled
  button, such as a drag handle's menu of moves.
- `btn-link` wraps a long text. On a phone a long title in a `btn-link` stayed on one line and pushed the page sideways;
  `text-break` alone cannot change that.
- A `data-show-when` region inside a hidden region counts as hidden: its own field no longer shows it and turns its
  fields back on, so the form does not send them. It follows its field again once the outer region shows.
- A `table-scroll` is a tab stop only while its table is wider than it. The library sets and removes `tabindex`, so a
  page drops its own: a table that fits leaves no stop that does nothing.

### Checks
- Behaviour checks of each fix: a title's tooltip with the focus back from a menu and a dialog, a region inside a
  hidden region, the tab stop of a scroller that fits and of one that does not. The docs' long `btn-link` is judged by
  the overflow check at the phone widths.

## 0.14.0 - 2026-11-05

The ERP's #98: a file the page sends becomes a stored one when the server answers its id.

### Added
- An upload's `redz:files` promise resolved with a string or a number is the id the server keeps the file under: the
  row gets `data-file-stored`, and from then on its Remove asks the page in `redz:remove`, as a row the server wrote
  does. Resolved with a Blob, or with nothing, it works as before. The row gets no field of its own: a form that
  posts the ids it keeps adds one, or reads `data-file-stored`.

### Checks
- The behaviour check of stored files sends one and removes it: kept under the id the docs' server answers, its
  Remove asks the page for that id.
- An opened layer is measured once its box rests two frames running, within a second: in CI's iOS 18 simulator, which
  has no anchor positioning, the menu guard placed a menu later than two frames after it opened.

## 0.13.0 - 2026-11-05

The packages built into `dist/` like the main two files, the ERP's #95-#97, and probes that wait for what they read:
a full CI run in 15 minutes, 25 to 35 before.

### Added
- Each package's files in `dist/`, built by `tools/min.php` from its folder as the main two are from `css/` and `js/`:
  `redz-ui-charts.min.css` and `.min.js`, `redz-ui-calendar.min.css`, `redz-ui-media.min.css`,
  `redz-ui-editor.min.css` and `.min.js`, and `redz-ui-editor-surface.min.css`, which the editor's frame links. The
  passport's `packages` and `editor` keep their shape, their paths now these, each hashed in `files`; the budgets
  hold these files; the folders stay to read, and the release archives both. The editor's script is 8.4 KB gzipped,
  11.0 as written.
- The class list knows the packages' classes (#97): the passport's `classes` and `assets/classes.txt` of both skills
  hold `calendar`, `chart`, `spark`, `lanes`, `media-grid` and the rest, so `scan.sh --moved` no longer reports them
  as unknown; a page that uses one links its package.

### Changed
- The docs link the packages from `dist/`, the editor's example as the others: the probes run what a project serves.

### Fixed
- A popover that several buttons open - the handles of a list sharing one menu of moves - marked every one of them
  `aria-expanded="true"`, drawn pressed and said "expanded" (#96). Only its opener is now: the toggle event's source,
  else the button just pressed, else the one with the focus, else the only one; the others say `false`.
- The Print docs named Bootstrap's `d-print-none`; REDZ.UI's class is `print:d-none` (#95).

### Checks
- The probes wait for what they read, not for fixed pauses: a key, a click or a drag waits two frames, in which every
  state they read is set, and a layer's transitions only where its box is read live; a popover is measured at rest
  whatever its transition. Chrome's driver answers as soon as its message is in. `docs/all.html` in Chrome: 5:55 to
  1:46, the same findings.
- A part of CI may run a share of its engines' pages, split by a hash of each page's name, so a page keeps its share
  whatever pages come or go: the current Chrome and NVDA in Chrome and in Firefox run in two shares each, iOS 18 and
  iOS 26 in a job each - five macOS jobs, no queue. Measured on run 41961288948: Chrome 24 to 13 minutes in one job,
  Firefox 15 to 7, Safari 18 to 9, iOS 17 to 7 and 9, the floor 7 to 3-4, NVDA 21 to 11-12, VoiceOver 10.
- Sharper reach: the behaviour checks reach the full pages of the desktop browsers, a package's file the pages that
  link it; an exception of the config is marked used by its own text, not by its place in the list.
- The minifier's cell holds each package's stylesheet squeezed against it as written, in every engine.
- `tools/docs.php` refuses docs prose that names a Bootstrap class the map renames or removes.
- On the Mac before CI: Chrome, Firefox and Safari Technology Preview (`safari-preview`), whose own driver takes a
  session while the Mac owner's Safari is open; CI keeps the shipping Safari.

## 0.12.0 - 2026-11-04

The ERP's one list of every screen left to move, asked as #42-#93: commands and overlays, form controls, behaviours
of regions, tables and lists, status and data, utilities. CI checks each part where it stands, and the behaviour
checks run in every desktop engine.

### Added
- **Commands:**
  - `command="--copy"` copies its `data-copy`, a field's value or an element's text, says so politely (texts
    `copy.done`, `copy.failed`), shows a check in place of its icon and fires `redz:copy`; the browser's copy
    command stands in where the Clipboard API is missing.
  - `command="--print"` prints the page; printing opens every closed `details` and `--toggle` region for the paper
    and closes them after; cards are not cut across pages.
  - `command="--theme"` with `light`, `dark` or `system` sets `data-theme` on `html` and shows which in
    `aria-pressed`; one button with `toggle` flips light and dark; the page hears `redz:theme`.
  - `command="--share"` shares through the device's share sheet, or opens its menu, whose `share-*` links the
    library writes and colours; `share-vk` draws its letters.
  - `command="--download"` saves a QR tile as a PNG on white (`data-file`, `data-size`).
  - `command="--step-up"` or `"--step-down"` with `aria-controls` steps a number field, `aria-disabled` at its ends.
- **Overlays and calls:**
  - An image viewer: a link with `data-zoom` opens its image in one modal dialog the library makes, in the top
    layer, above an open dialog too; links with the same word make a set, stepped by the arrow keys and buttons, with
    a count (texts `viewer.prev`, `viewer.next`, `viewer.count`).
  - `REDZ.ui.prompt({title, text, label, value, placeholder, type, inputmode, pattern, required, ok, cancel, tone})`
    asks for one value and answers it, or `null`.
  - `REDZ.ui.progress(promise)` shows a thin bar along the top of the window: after 150 ms, for at least 400 ms, one
    for every request at once, still under reduced motion.
  - `REDZ.ui.status(line, promise | {tone, text})` on a `.form-status`: "Saving…" past 400 ms, then "Saved", which
    fades, or the refusal's own words, which stay (texts `status.saving`, `status.saved`).
  - `REDZ.ui.confirm({rows})` shows label and value rows, text only.
  - A tablist with `data-hash` follows `location.hash`, nested tabs too, and a choice writes the panel's id into the
    address; `redz:selected` fires after every selection; `REDZ.ui.select(tab)` chooses a tab from code through
    `redz:select`.
  - `menuitemcheckbox` and grouped `menuitemradio` items flip `aria-checked`, keep the menu open and fire
    `redz:check`.
- **Forms:**
  - A textarea with `data-grow` starts at its rows and grows with its text: `field-sizing` where the engine has it,
    the library's script below; a `max-h-*` caps it.
  - `data-submit="change"` on a form or one of its controls sends the form by `requestSubmit` when it changes.
  - `data-show-when` and `data-show-in`: a region shows while a field holds one of the values, its fields disabled
    while it is hidden.
  - `form-counter` with `data-counter`: the characters typed against `maxlength` or `data-counter-max`,
    `data-state` `near` and `over`, said once the typing pauses near or over (text `counter`).
  - `form-control-color` with a hex twin, `data-color-for`; `data-color` sets `--redz-color` through the CSSOM for
    a `dot`, an `icon-tile`, a `choice-media` and the edges `edge-top-color` and `edge-start-color`.
  - `data-brand` on `html` or a region makes the primary tone, its subtle fill, its contrast text, the focus ring and
    the links of one colour, `--redz-brand`, in both themes.
  - Segmented choices on Bootstrap's `btn-check` in a `btn-group`; a `btn` with `aria-current` drawn pressed;
    `btn-float`, a button as tall as a floating field.
  - A combobox with `data-create` and no options takes free values: a comma takes the words, a `pattern` or
    `type="email"` refuses others (text `chip.invalid`). Options with `data-level` 2 or 3 are indented, and the
    search shows a match with its parents.
  - `rating`, stars filled to `data-v`, and `rating-input`, five radios drawn as stars; a page, Ratings.
  - `choice-danger`; the save bar's `data-state="error"` and `"saved"`; `data-changed` marks a changed field, check
    or switch.
  - Uploads with the files the server holds: rows with `data-file-stored`, whose Remove asks the page in the
    cancelable `redz:remove` (`detail.id`, `detail.row`), busy until it settles, its words said when it is refused;
    `redz:change` with `detail.count` after each change; a plain `button.btn` as the zone; `upload-image`, one image
    shown whole on white with its remove button in the corner.
  - Repeaters: a list with `data-repeat` and a `<template>` adds rows by `--add` and takes them by `--remove`, `{i}`
    in their attributes a running index, the count held by `data-min` and `data-max`, `redz:add` and `redz:remove`
    cancelable.
- **Regions:**
  - A search with `data-filter` hides a region's items that lack the typed words, case and accents aside; a tree
    keeps a match's parents; `data-filter-empty` shows when nothing matches; the count is said.
  - A tap on a disabled control with a title shows and says why, for three seconds.
  - `toggle-chevron`, `toggle-open` and `toggle-closed` follow a button's `aria-expanded`.
  - `time[data-elapsed]` shows a clock since its `datetime`, and `time[data-ago]` says how long ago or how soon in
    the page's language; one ticker serves them all, paused while the page is hidden.
- **Tables and lists:**
  - `table-group` and `table-subtotal` rows; `aria-current`, `aria-selected` and `table-active` rows drawn;
    `a.table-sort` for a server's sort.
  - `table-scroll`, sideways in its card, with `table-scroll-first` holding the first column; the head sticks to the
    page where an element can scroll on one axis alone (Chrome 156), and scrolls away with it elsewhere.
  - A row whose title link is a `stretched-link` is a link as a whole; its controls stay its own.
  - `dl.summary`, `dl.totals` with `totals-grand`; `list-group-header`; tree rows draw `aria-current`, hold
    `tree-actions` and checks.
  - The media grid as a chooser (`label.media-tile` around a radio or a check), `media-grid-compact`, and
    `data-cover` for a cover mark.
- **Status and data:**
  - `pre.log` with tone lines, following its end with `data-follow`; `div.diff` with `ins` and `del` lines and
    changed words inside a line; a page, Logs and diffs.
  - `dot-live` breathes while its `data-state="running"`, still otherwise and with reduced motion.
  - The step list's states warning, info, ask, waiting, skipped and locked; `step-list-body`, the current, asking and
    failed blocks tinted; `stage-list`, a pipeline across from a 768 px region, with `stage-list-actions`.
  - Stat tiles as links (`a.stat`, `aria-current`), with `stat-sub`, `stat-delta` (`data-trend`, `data-good`), a
    progress or meter slot, `stat-meta`, `stat-emphasis`, and `aria-busy` drawing the number as a placeholder.
  - Calendar days in a `data-state` (worked, open, pending, absent, off) with `calendar-legend`, drawn as lines in
    forced colors; `button.calendar-day`.
  - Charts: `chart-bar` (shares of a whole in one bar), `chart-rows` (breakdown rows) and `chart-values` (each
    column's number above it).
  - The charts' eight colours in the main tokens, for categories outside a chart: `dot-chart-1..8`,
    `edge-top-chart-1..8`, `edge-start-chart-1..8`, `icon-tile-chart-1..8`; `icon-tile-lg`; `drawer-lg`, 38rem.
- **Utilities:** `fs-11`, `fs-40`, `fs-48`, `text-pre-wrap`, `tracking-wide`, `line-clamp-2`, `line-clamp-3`,
  `w-56..160`, `h-32/40/72`, `size-32..80`, `min-w-56..288`, `max-w-360`, `max-w-560` and `ratio-1.91x1`.
- An empty `.alert` takes no room and stays in the accessibility tree: a page keeps its `role="alert"` on the page
  from the start and fills it, so a screen reader says the words. VoiceOver on macOS 15 could miss an alert shown from
  `hidden` at the moment it was filled. The PIN pad's docs fill their alert in place.

### Changed
- The budgets: the stylesheet at most 32 KB, the script 30 KB, gzipped (the owner, for the ERP's list #42-#93).
- `busy()` and `data-cooldown` share a button's `aria-disabled`: neither wakes the other's wait, and the state from
  before both comes back when the last ends.
- A table's head sticks to the top of a `dialog-body` or a `card-scroll` card's body.
- `page-center` lays its column out as a grid, so a child that is a `vstack` or an `hstack` stays centered.
- Dragging an item by its handle: a lifted copy follows the pointer while the item's place - an empty, dashed slot -
  goes where it will land, the other items gliding aside; near the edge of the box the list scrolls in, it scrolls;
  `Escape` takes the item back. Moves by the menu glide too. With reduced motion nothing glides.
- `nav-underline` links keep a little room of their own, the gap between them smaller by as much, so the focus ring
  stands off the words.

### Fixed
- `form-adorn` gives a select the start room it gives a field: its value no longer sits under the icon.
- Row headers (`th` in `tbody`) took the head's sticky offset.
- `data-cooldown="0"` during a count froze it.
- A flush list of `list-group-item-action` rows keeps the rows' room, so a hover's tint and the current row's bar no
  longer sit on the words (#94); a flush accordion keeps its rows' room the same way.
- An accordion's header has the item's corners: a `summary` cannot inherit them, so its hover and its focus ring were
  square inside a rounded item.
- A prompt's field is heard as the dialog opens: the dialog holds no form, and a value is taken once the field is
  valid.
- `--download` that the browser cannot draw says so in the console instead of throwing.

### Checks
- Chrome and Firefox, the current ones and the floor's, run on Linux in CI, each engine a job of its own; macOS runs
  Safari, the simulators and VoiceOver.
- CI checks each part where it stands: a part - an engine, or the floor's three - that passed on a commit stays passed
  on a later one whose changes cannot reach it. A fix in one reader's probe runs that reader again, a package's file
  only the pages that load it, a speech step only its page in the readers. The sheet shows which parts were checked
  on an earlier commit.
- The behaviour checks of the widgets are permanent probes (`tools/probes/behave.js`), run on `docs/all.html` in every
  desktop engine: the PIN pad, cooldowns, a busy button's words, a confirmation's note and lists, charts' numbers and
  roles, highlights, the media views, scrolling navs, uploads of one file and with thumbnails, a thread's editing,
  floating labels in input groups, an alert filled in place, and dragging rows and grid cards - by the engine's own
  pointer, left to right and right to left.

## 0.11.0 - 2026-11-04

The ERP's sign-in, kiosk, console, list and support screens, asked as #16-#41; charts, calendars and the media
library as packages of the release.

### Added
- **A floating label in an input group:** `.input-group > .form-floating` grows as a field does, its control's joined
  corners square, and its parts - `input-group-text` for an icon or a unit, a `btn` or a square `btn-icon` - take its
  height. `form-floating form-adorn` on one element puts an icon inside the field's own border, the label after it.
- **A centered page** (`page-center`, `page-center-brand`, `page-center-corner`): a page without the shell - sign-in,
  registration, a reset, a second factor, an unlock, an enrolment - in a column of `--redz-page-center-width` (30rem)
  at the middle of the window; a card in it is raised, and the corner's theme button scrolls with the page, clear of
  the logo on a phone.
- **A PIN pad** (`pin`, `js/pin.js`): around one numeric password field it draws the dots and a keypad of 1-9, 0 and
  delete, its keys out of the Tab order and never taking the focus; a minlength below the maxlength takes any length
  and adds an Enter key. A whole PIN asks the page in `redz:pin` (`detail.value`); the pad is busy while the page
  checks, a wrong one is cleared and marked - red dots and one shake; left alone it submits its form. Texts
  `pin.delete`, `pin.enter`.
- **QR codes** (`qr`): a white tile in both themes, in forced colors and on paper, the code sized by `--redz-qr-size`.
- **A kiosk** (`kiosk` and its `-head`, `-langs`, `-main`, `-date`, `-clock`, `-state`, `-title`, `-line`, `-corner`,
  `-foot`): a full screen for an always-on tablet - a huge clock, a round state on an icon tile that breathes while
  it waits and turns a ring while busy, huge actions, a mirrored camera preview in the corner.
- **`btn-xl`**, 56 px, for a touch screen and a page's one action; a kiosk's grow to its size.
- **Cooldowns** (`data-cooldown`, `js/cooldown.js`): a button waits N seconds, `aria-disabled`, the seconds left after
  its words in the text `cooldown`, then wakes; setting the attribute again starts it again.
- **A busy button's words:** `REDZ.ui.busy()` turns a button's leading icon into its spinner and keeps its words; with
  `data-busy` the button shows those words while it waits and says them politely after 400 ms.
- **A confirmation that says what goes:** `REDZ.ui.confirm()` takes `note: {tone, text}`, an alert under the text, and
  `sections: [{title, items}]`, a title over a list each - what goes, what stays - all of it text.
- **Reordering a table's rows and a grid:** `data-reorder` on a `tbody` moves its `tr[data-value]`, the order's hidden
  fields and status after the table; in a grid of more than one column or a flex row the pointer drags in two
  dimensions, before or after the item under it by the half it is in, right to left too.
- **Stat tiles** (`stat`, `stat-value`, `stat-label`, `stat-{tone}`): a number, its label and an icon in a tone - and
  as a button with `aria-pressed`, the filter for what it counts.
- **Steps and timelines:** `step-list`, the steps of a long job with `data-state` done, current (its own icon turns),
  failed, kept or pending and a `step-list-detail`; `timeline`, a record's events joined by a line, each with an icon
  tile, a `timeline-time`, words and a description list.
- **Choice tiles** (`choice`, `choice-media`): radios or checks drawn as tiles, the chosen one the only thing in
  color; a white banner for a logo.
- **Sortable columns** (`table-sort`): a header's button draws the arrow of the header's `aria-sort`.
- **Hairlines:** `progress-xs` (3 px) and `meter-xs` (2 px).
- **Charts**, a package of the release (`charts/charts.css`, `charts/charts.js`), linked on the screens that show them:
  a chart is the table of its numbers drawn by CSS. `chart` stacks each row's cells as a column from its `data-v`, the
  header cells its legend, eight series colors `--redz-chart-1` to `-8` chosen to stay apart for color-blind eyes in
  both themes, `data-tone` for a state's color, `data-empty` for a stub; `spark` (`spark-md`, `spark-lg`,
  `spark-median`) is a row's sparkline of runs by `data-state`; `lanes` is a board over a time window - `lanes-scale`,
  `lanes-tick`, `lanes-tick-once`, `lanes-span` - with a now line. The script hands the `data-v`, `data-at`,
  `data-from`, `data-to`, `data-median` and `data-now` numbers to the stylesheet through the CSSOM, which a strict CSP
  allows, and gives a chart table its table roles.
- **Calendars**, a package (`calendar/calendar.css`): `calendar`, a month of days with `calendar-day`,
  `calendar-event` and `calendar-more`, days outside the month, weekends and today; `schedule`, days across things
  with a sticky name column and `data-state` busy or over.
- **The media library**, a package (`media/media.css`): `media-grid` of `media-tile`s - a check, a handle, a square
  `media-tile-thumb`, `-name`, `-meta`, `-actions` - and `data-view="list"`, rows without previews.
- **Views** (`command="--view"`, `js/view.js`): buttons with `aria-controls` and a `value` put it in the list's
  `data-view`, press the one that shows and tell the page in `redz:view`.
- **Highlights** (`data-highlight`, `js/highlight.js`): elements of one key light together on hover and focus,
  `data-highlighted`.
- **A nav that scrolls shows it goes on** (`js/nav-scroll.js`): a nav or a tab list wider than its box fades at the
  edge it goes on past, `data-more` saying which, by scroll position and right to left; its current or selected item
  is scrolled into its view when it loads, the page left where it is.
- **An upload of one file:** an input without `multiple` holds one file - a new one takes the place of the one before,
  its row and its sending, and of several dropped only the first is taken.
- **Upload thumbnails:** `upload-thumbs` draws the files as 5rem squares, an `img data-file-preview` in the template
  showing the image itself with the remove button on its corner; `data-max-files` refuses the files past it with the
  text `file.count`; a page answering `redz:files` with a promise of a file - a resized image - puts that file in the
  input in the original's place.
- **Message threads** (`thread`, `thread-message` with `data-mine`, `thread-body`, `thread-meta`, `thread-edited`,
  `thread-bubble`, `thread-files`, `thread-file-remove`): a conversation, the person's own at the end in a tint, edited
  in place by an inline edit.
- **A card whose body scrolls** (`card-scroll`) between its fixed header and footer, and `max-h-*` utilities, 160 to
  640 px; `max-w-80`, `-120`, `-160` and `-240` for the controls of a toolbar.
- **Utilities:** `edge-top-{tone}` and `edge-start-{tone}`, a 3 px state on an edge; `flash`, a ground lit once;
  `sticky-top`, under the app header in the shell (`--redz-sticky-top`); `offscreen`, outside the page yet rendered -
  a trap field for bots, a badge reader's field.

### Changed
- The main stylesheet's budget is 28 KB gzipped, from 26 KB (the owner's choice for this release).
- `fieldset` has no frame, margin or padding of its own and `legend` no padding, as in Bootstrap's reboot.
- Buttons in `.table-actions` sit 4 px apart, whitespace between them or not.

### Fixed
- After a drag, the next press of a drag handle from the keyboard opened no menu: the click the drag swallows is now
  only the one that ends it.

## 0.10.0 - 2026-11-04

What the ERP's move from Bootstrap 5.3 asked for, and the editor.

### Added
- **The editor**, a package of the release linked apart (`editor/editor.css`, `editor/editor.js`,
  `editor/surface.css`; the passport's `editor`): `REDZ.ui.editor(host, {value, placeholder, lang, dir, styles, scripts,
  blocks, images, embed, grid, onChange})` → `{getHTML(), setHTML(html), focus(), destroy()}`. It edits REDZ.UI markup
  only, in a frame whose own Content-Security-Policy runs no script, every value parsed inert and cleaned (no script,
  no `on*`, no address but a path, a fragment, http(s), mailto or tel). Prose - paragraphs, headings, lists, quotes,
  code - is edited in place; any other element is a block kept as the markup it came as, with its tools (move, edit its
  HTML, preview, delete, a grid's columns); the package's blocks are the library's components (notes, a card, an
  accordion, tabs, a list group, a table, a carousel, badges, buttons, a button group, progress, grids); a block that
  moves is drawn open and its Preview runs it alive in a dialog's frame of REDZ.UI's own CSS and JS. An APG toolbar
  (one tab stop, the arrows, Alt+F10 from the text), its own undo and redo, a paste kept to prose, images from the
  page's sources, YouTube and Vimeo videos; its words are the island's `editor.*` texts (`editor.texts` in the
  passport). Budgets: 30 KB of script, 5 KB of styles, gzipped.
- **Tooltips from titles** (`data-tooltips`, `js/tooltips.js`): inside an element with `data-tooltips` (`<html>` for
  the whole page) an element's own `title` shows as the library's tooltip after a short hover and on a keyboard's
  focus; Escape hides it without moving the focus, the pointer may rest on it, a touch never opens it. While hovered
  the title is held back so the browser does not show its own, and an element named only by its title keeps that
  name; screen readers hear the title as before.
- **A tab the page may refuse** (`redz:select`): before a person's click or key selects a tab, the tablist fires the
  cancelable `redz:select` (`detail.tab`, the tab asked for, and `detail.from`, the one being left); a page that answers
  with `event.detail.respondWith(promise)` has the tab selected only when the promise gives `true`, and otherwise the
  tab being left stays, with the focus.
- **A confirmation with a phrase to type** (`REDZ.ui.confirm({…, phrase})`): a field under the text, labelled by the
  island's new text `confirm.phrase`, takes the focus; the confirming button waits until the words match, and Enter in
  the field confirms then.
- **The browser floor in one script** (`js/floor.js`, the passport's `dist.floor`): a plain script for the head, before
  the stylesheets, that marks `<html data-floor="below">` when the browser lacks a feature the library is built on, so
  every product judges a browser the same way and shows its own words. `tools/build.php` writes it from
  `tools/floor/tests.json`, and the floor gate holds that every browser at the floor passes it.
- **Carousels** (`carousel`, `carousel-inner`, `carousel-item`, `carousel-indicators`, `carousel-fade`,
  `carousel-center`, `carousel-auto`, `carousel-overlay`, `--redz-carousel-items`, `-gap`, `-peek`, `js/carousel.js`),
  Bootstrap 6's on a scroll-snap row: the browser swipes, scrolls and snaps the slides; buttons with `command="--prev"`
  or `"--next"` and `aria-controls` move a slide round the ends; an empty `carousel-indicators` fills with a 24 px button
  per slide; the slide in place is `aria-current="true"`, each a group named by the island's new text `slide`
  ("{position} of {count}"); `command="--play"` plays them every 5 seconds while pressed, never for less motion,
  paused on hover, focus and a hidden page; a slide a person moves to is told politely, never while it plays.
- **A one-time converter of stored content** (`scripts/convert.php` in the migration skill, PHP 8.4+): rewrites a
  Bootstrap 5.3 body into REDZ.UI markup by the map - forms taken, removals dropped, a row's grid given the columns its
  children's spans need, a few review rows by their context (a badge's tone, a compact table, a lead, a display
  heading, white text on a tone, a fluid image, a light alert) - and lists what it left; by file, by stream or from PHP.
- `list-unstyled` and `text-{tone}-contrast` (the tone's contrast text, for white text on a toned shape).
- **A side navigation folded to a rail** (`command="--fold"`, `data-folded`, `js/fold.js`): a header button with
  `aria-controls` naming `app-sidebar` folds it into a 56 px rail of its icons above 1024 px and back, pressed while
  folded; each link shows its words as a tooltip and keeps them as its name. The library stores nothing: `redz:fold`
  (`detail.folded`) tells the page, which writes `data-folded` back when it loads. A shell without `app-sidebar` is one
  column by itself.
- **`--redz-link`**, the links' color, the primary tone unless a theme or a white-label palette sets its own.
- **`badge-inverse`**: the text color with the page color on it, for a mark that stands apart from every tone.
- `border-{tone}-subtle`, `spinner-grow` (a dot that grows and fades), `btn-group-vertical`.
- The migration skill's scan reads Bootstrap's custom properties (`--bs-*`, in stylesheets, style attributes and
  scripts; the map's 449 new rows from `tools/map/properties.tsv`), class values written over several lines and icon
  names `icons/` lacks, and prints the map's note where a finding has no form; `--moved` reads a moved file by
  REDZ.UI's names (`gap-4` is its 4 px) and template code that writes whole names for them, so it scans clean.

### Changed
- `dialog-lg` is 50 rem wide (800 px, Bootstrap's `modal-lg`), so `md:` fires inside it (from 48 rem, where it never
  did).
- The stylesheet's budget is 26 KB gzipped (from 24).
- `data-density="compact"` is documented on any element - a table, its card, a region - not only on `<html>`.
- The map: `offcanvas-*` is the app shell's `app-sidebar` (review), `table-sm` is `data-density="compact"` on the
  table, `data-bs-toggle="tooltip"` is the title inside `data-tooltips`, `data-bs-title` is `title`.

### Fixed
- A long dialog keeps its header and its footer in view on any window, only `dialog-body` scrolling between them (above
  576 px the whole dialog scrolled), with a `<form method="dialog">` holding all three too.
- `--toggle` closes a table's row: containment cannot hide a row, so `hidden="until-found"` left it on screen; a row,
  a row group or a cell now closes as plain `hidden` (find in page does not open it).
- The App shell page's state grid wrote `<navaria-label>` for `<nav aria-label>`.
- The scan named `references/triggers.md`, which is `references/states-and-triggers.md`.
- The map's notes wrote a rule's `$1` as it was (`bg-$1`) where its forms had the class's own words.

## 0.9.0 - 2026-11-04

A site's header by Bootstrap 6's names, for the sites as well as the admin.

### Added
- **Navbars** (`navbar`, `navbar-brand`, `navbar-nav`, `navbar-text`, `navbar-toggler`, `navbar-translucent`,
  `navbar-expand` and its width prefixes `sm:` to `2xl:`, `js/navbar.js`): a header with the site's name and its links,
  which stand in its row from the header's own width and below it open from the toggler as a `<nav class="drawer"
  popover>` panel at the side of the screen. The panel closes when a link in it is followed, when the focus leaves it
  for the page and when the header grows wide enough for its row; the page under it does not scroll while it is open.
  The link the person is on is underlined. With `nav-overflow` inside, the links that do not fit the row fold into
  "More" before the whole row goes behind the toggler.
- The migration skill's map turns Bootstrap 5's `navbar`, `navbar-expand-*`, `navbar-brand`, `navbar-nav`,
  `navbar-text`, `navbar-toggler` and `navbar-toggler-icon` into these, and names what `navbar-collapse` and
  `navbar-dark` become.
- The screen reader probes hear the "More" button of a nav that does not fit, a popover's button and a navbar's toggler.

### Changed
- **Nav overflow:** a link that opens a menu folds with it, as a group of the menu's items under the link's words, and
  stays in the row while its menu holds the page the person is on; a menu open under a link that folds closes.
- A drawer that is a `popover` slides in as a modal drawer does.

### Fixed
- A drawer on a narrow screen stays inside it where the browser draws a scrollbar beside the page (Firefox): its width
  counted the window with the scrollbar's place, which an open drawer keeps.

## 0.8.0 - 2026-11-04

What Bootstrap 6 has that REDZ.UI had not, for the admin of the CMS and the ERP, by Bootstrap 6's names.

### Added
- **Steppers** (`stepper`, `stepper-item`, `stepper-horizontal` and its width prefixes `sm:` `md:` `lg:`): the steps
  of a task on an `<ol>`, the step the person is on `aria-current="step"`, the steps before it drawn as done by their
  place, the numbers counted by the list, a track between the circles; a done step may hold a link back.
- **Nav overflow** (`nav-overflow`, `nav-overflow-keep`, `js/nav-overflow.js`): a nav that does not fit its own box
  hides its links from the end and gives them back, in their order, as the items of a "More" menu after the nav; the
  link the person is on and a link with `nav-overflow-keep` stay in the row. Tabs fold the same way: the arrows pass
  over a hidden tab, and a tab chosen in the menu comes back into the row selected. A plain click on an item clicks the
  hidden link itself, so the page's own handlers run. The button says the island's new text `more`.
- **Popovers** (`popover`, `popover-header`, `popover-body`): a titled panel beside its button on the browser's
  `popover`, opened by `commandfor` and `command="toggle-popover"`, placed below with its start edge on the button's
  and kept beside it by `js/menu-place.js` where an engine cannot anchor it.
- **Prose** (`prose`): long text from an editor or Markdown with no classes inside: reading sizes, the rhythm between
  blocks, a 72-character measure, lists, quotes, code, rules, images and tables.
- **A range** (`form-range`): the native slider in the accent color, full width, disabled as a field is.
- **Utilities**: `divide-x` and `divide-y` (a line between the children), `vr` (a rule as tall as its flex row),
  `icon-link` (an icon in a link's line), `justify-items-*` and `place-items-*` with width prefixes.
- The migration skill's map turns Bootstrap 5's `popover`, `form-range`, `vr` and `icon-link` into these, and
  `data-bs-toggle="popover"` into `commandfor` with `command="toggle-popover"`.

### Changed
- The docs, the demo pages, the Bootstrap map and the tools that write them use "-" where they used the em dash and the
  en dash.
- A docs page's "States" is one region, the scrolling grid's: its section no longer carries the same name, which a
  screen reader's landmark keys met twice.

## 0.7.1 - 2026-11-04

### Fixed
- The passport's `texts` holds every key the island must give the library - `close`, `confirm.ok`, `confirm.cancel`,
  `busy`, `remove`, `create`, `moved`, `file.type`, `file.size`, `strength.short` … `strength.strong`, `found.other` -
  where 0.7.0's held only the first four, and its new `plurals` names the keys whose other plural forms a page may add
  (`found`). The keys are declared once in `tools/vocabulary.json`; `php tools/build.php --check` holds them against
  every `text('…')` and `textCount('…')` the scripts ask for and against the docs' texts.
- The migration skill's `scan.sh` reads a class value that holds template code by its words: the text around the code
  and the quoted strings inside it, not the code (PHP's `?`, `echo`, `===` were reported as unknown classes); a string
  compared, a key or an index is no class; only the quoted names of `classList` calls count; a class joined in a
  script's string is reported as built in code; minified files (`*.min.js`) are left out. On the ERP the findings went
  from 21 192 to 14 935, the unknown ones from 5 458 to 1 902.
- A combobox's button is collapsed by the time its closing panel hands the focus back to it: its `aria-expanded`
  follows the panel's `beforetoggle`, not its later `toggle`. NVDA in Firefox said the button expanded after a choice
  and never said it collapsed.
- A button that opens a popover by `commandfor` (`toggle-popover`, `show-popover`) says whether it is open in
  `aria-expanded` in every browser: `js/commands.js` writes it before the popover opens or closes and when the button
  takes the focus. Firefox gives such a button no expanded state of its own, so NVDA said a menu's button and a
  tooltip's button without "collapsed" or "expanded". An open menu's button now also takes the look of
  `.btn[aria-expanded="true"]`.

### Faster probes
- `php tools/probe.php` runs the engines at once on a Mac, a process each, the ones `safaridriver` drives (Safari,
  VoiceOver, the simulators) one after another, and joins their sheets; `--serial` keeps the old way. `--pages=PAGE,…` (and the workflows'
  `pages` input) checks only those pages, leaving the other pages' exceptions unjudged.
- CI checks only what changed since the nearest commit that passed: `php tools/probe.php affected` sorts the changed
  files into what the probes never read (texts, skills, the build and release tools, comments), pages (only those, in
  the parts whose engines run them) and the rest (every part); the run's sheet is the base's with those pages checked
  again, and a run that passes leaves the artifact `verified` for the next one. A commit that passed runs nothing
  again (a branch fast-forwarded to `main`, a tag on a passed commit), and Pages takes that run's sheet; a run whose job GitHub never placed on a runner reruns its failed jobs once by itself
  (`.github/workflows/rerun.yml`); a simulator's Safari that ends while pairing is started afresh before the next try;
  the engines' cache is restored from the last one when the config changes.
- On a Mac whose own Safari is open, desktop Safari and VoiceOver are skipped with the reason: Safari 27 takes an
  automation session only in a Safari `safaridriver` starts ("Safari was not launched for automation"), and the
  owner's Safari is never quit; CI runs them.
- A finding's parts are joined by " - ", the exceptions' findings with them.

### Every widget that speaks, heard by NVDA too
- The probes hear NVDA 2026.3 in Chrome and in Firefox on Windows Server 2025 through the same 80 speech steps: a
  portable copy made from NVDA's official installer, its sha256 checked, on a config of the run. NVDA's own Remote
  Access serves itself on a port of the run, and the probe joins it over TLS, its certificate pinned by its
  fingerprint: every utterance comes as a phrase and every key goes in as a user's, so NVDA meets a page in browse
  mode and switches to focus mode by itself. A page's words are compared as NVDA says them: split where its dictionary splits
  words, its signs said as its symbol table says them.
- NVDA also reads each speech page whole by its quick navigation - headings by H, landmarks by D, form fields by F -
  and every heading, landmark and control the page holds must be among what it says, in order; a control with no
  words to say is a finding of its own.
- The probes run on Windows: Chrome's DevTools protocol over a port and a WebSocket where its pipe cannot run, shown
  windows for a screen reader, the runner's own removal and unpacking. The sheet's "Said by the screen readers" shows
  every reader; "Read by NVDA" shows each page's reading.

## 0.7.0 - 2026-11-03

### Every widget that speaks, heard by VoiceOver
- Removed: `commandfor` on a `--toggle` button. The button names its region in `aria-controls` and carries
  `command="--toggle"` and `aria-expanded`; `js/toggle.js` takes its click and sends the region the command event,
  with `command` and `source`, as the platform sends it to a `commandfor`'s target. WebKit exposes a button with
  `commandfor` and a custom command as collapsed whatever its `aria-expanded` says, so VoiceOver in Safari said
  "collapsed" of every open region and tree group. The trees' toggles moved too; a button still written with
  `commandfor` toggles where the browser has commands, and the probes flag it.
- A tooltip's button names its tooltip in `aria-describedby`: a screen reader says the answer with the question -
  opening a popover says nothing of its words. The probes flag a tooltip's button its tooltip does not describe.
- Live regions are made before their first words: a list's status of moves when its menu of moves opens or a drag
  starts, a combobox's when its search takes the focus, a password's words when the first key is typed. A region made
  with its words says nothing, so the first move, the first count found and every level of strength went unsaid.
- A combobox of many says politely the label of a value it creates, its panel still open.
- A password's level is said by a live region of the field's own: VoiceOver says nothing of a password field's own
  description changing, live or not.
- The probes hear every widget that speaks: the config's `speech`, one list of 80 steps on 18 pages for every
  reader - the words the page owns shared, a reader's own apart - which VoiceOver goes through on macOS 15 and 26. A
  listener writes each phrase as it comes; a page is heard up to three times; the docs' header and navigation are
  inert meanwhile, as VoiceOver's cursor carried the keyboard focus through them. What a version does every run is an
  exception with its reason, what it does now and then a step `unsteady` there. A manual run may name its parts.

## 0.6.0 - 2026-11-03

### Structures: trees, reordering, uploads
- Trees (`css/components/tree.css`, `js/tree.js`): `tree` › `tree-item` › a `tree-row` with a `tree-toggle` - a
  `--toggle` button for the item's `tree-group`, its chevron turned when open and mirrored right to left - and the
  item's link. A group with `data-lazy` and no items fires `redz:expand` when it first opens: answered with a promise,
  its toggle is busy until the page has put the items in, and a refusal closes it for another try. `--expand-all` and
  `--collapse-all` on a button for the tree open and close every group that holds items.
- Reordering (`js/reorder.js`): a list or a tree with `data-reorder` naming a hidden field moves its items, each with a
  `data-value`, by a `drag-handle` - a button opening the list's menu of moves, its items `data-move="up"`, `down`,
  `first`, `last`, and in a tree `in`, to the end of the group of the item above, and `out`, after its parent - or by
  the pointer dragging the handle within its group (pointer events, a tap still opens the menu). A move is done at
  once, the focus back on the handle and the page's text `moved` said; then `redz:move` on the item: refused, the move
  is undone and the page's words said; left alone, hidden fields beside the list hold the order, and with
  `data-parent` each item's parent.
- Uploads (`css/components/upload.css`, `js/upload.js`): an `upload` with its file input, an `upload-zone` button, a
  `<template>` of one file's row and an `upload-list`. Chosen, dropped on the zone or pasted, each file is checked
  against `accept` and `data-max-size` - the page's texts `file.type` and `file.size` say a refusal in its row - then
  sent on its own by `redz:files`, with its row, `progress(fraction)` for its bar and a `signal` its remove button
  aborts; one file's error leaves the others. Left alone, the file joins the input's files for the form. A file
  dropped beside the zone does not open in the window; each remove button is named after its file.
- The menu guard (`js/menu-place.js`) places a menu again when the menu or its button changes size, and waits for a
  menu with no box yet: on iOS 18 a menu of moves opened from a second handle stood off the screen, and on the floor's
  engines a combobox's panel above its field came 252 px away from it as its list shrank. A menu placed again keeps
  its gap from the button.
- The names pass reads `.catch(` and `.for(` as the properties they are, not as the statements' heads.
- The docs: pages for trees and uploads, reordering on the page of list groups, 34 Arabic strings; the probes walk
  `--expand-all`, a move by each list's menu and two files on each upload, wait for a toggle busy with its children,
  and flag a handle outside an item of a `data-reorder` list and an upload without its parts. The docs' state mirror
  is checked on the page as loaded, before the walks: in headless Firefox, after a move of the focused handle, Tab
  went on from the handle's old place.

## 0.5.0 - 2026-11-03

### Forms: tags that create values, inline edit, the one-time code, passwords
- Tags that create values: a list with `data-create` ends with “Create …” - the page's text `create` - while the
  search's words are no option's label and no chosen one. Taken, the label goes into a hidden field `data-create`
  names, beside the list's own, and the search empties for the next one; a page that makes the value on its server
  cancels `redz:create` and answers `{value, label}`, an option of the list from then on.
- Inline edit (`js/inline-edit.js`): a button with `command="--edit"` opens a form of class `inline-edit-form` in
  place of the value it names in `data-for` - or a `popover` form beside the button, for a value inside another form -
  its field focused and selected. Enter saves, Escape or `--cancel` puts the field back, a blur leaves it open; the
  submit fires `redz:save`, and a page that answers it with a promise has the Save button busy until it settles, a
  refusal's words in the form's `invalid-feedback`, said at once.
- The one-time code: `form-control-otp` - one field, its digits spaced, `autocomplete="one-time-code"`: it takes a
  paste and the code the system offers; no box per digit, no submit on the last digit.
- Passwords (`js/password.js`): `--reveal` shows a password field's text and hides it again, `aria-pressed` saying
  which, and hides it on the form's submit and on a return from the history. Elements with `data-strength` naming the
  field show its level as it is typed - shorter than its `minlength`, long enough, then four characters longer or of
  three kinds of characters, then both or twice the minimum - a `meter` at once, the words (`strength.short`,
  `.fair`, `.good`, `.strong`) once the typing pauses, said politely; a hint beside the server's own rules.
- The page's answers (`js/answer.js`): every moment only the page can carry out is a cancelable `redz:*` event whose
  `detail.respondWith(promise)` the widget waits for; cancelled without a promise, the moment is all the page's.
- The docs: a page for inline edit, new parts on the pages of form fields and of the combobox, 23 Arabic strings; the
  probes walk each Edit button, each `--reveal`, each strength field and a combobox's “Create …”, and flag a
  `data-strength` without its field and an inline edit form without its value. 21.3 KB and 11.1 KB gzipped.

## 0.4.0 - 2026-11-02

### The ERP's gaps
- `pagination` › `page-item` › `page-link` with `pagination-sm` and `pagination-lg`: the current page
  `aria-current="page"`, a page there is none of `aria-disabled="true"` on a link without `href`; `page-text` for words
  between the links - a list paged by "the next 50" shows previous, next and where you are.
- Dialogs on a window under 576 px fill the screen by themselves - the body scrolls, the footer stays at the bottom -
  and `dialog-sm` and confirmations stay a card; `dialog-fullscreen` fills it on any window.
- Scrollspy (`js/scrollspy.js`): in a nav or list group with `data-scrollspy`, the link to the section in view says so
  in `aria-current="location"`, in the page or in a box that scrolls.
- Tables `table-striped`, `table-striped-columns` - the stripe lies under the hover's light and a row's tone -
  `table-bordered` - the lines between columns and, outside a card, the table's own frame - `table-borderless`,
  `table-group-divider`; card images `card-img`, `card-img-top`, `card-img-bottom`, `card-img-overlay`; `nav-fill`,
  `nav-justified`.
- Utilities: `rounded-top`, `-end`, `-bottom`, `-start`; `z-n1` … `z-3`; `float-start`, `-end`, `-none` with width
  prefixes; `top`, `bottom`, `start`, `end` at 50 and 100; `translate-middle`, `-x`, `-y`, turned round right to left;
  `vw-100`, `min-vw-100`, `vh-100`, `min-vh-100` (heights by `dvh`); `visually-hidden-focusable` for a skip link;
  `stretched-link`. A vocabulary entry's `rtl` gives its rule right to left.
- The map from Bootstrap 5.3 covers them - 69 classes left without a form here, from 214 - and names the
  replacement of what Bootstrap 6 dropped too (`link-underline-*`, `bg-opacity-*`, `text-opacity-*`).
- The docs: a page for pagination, the new parts on the pages of navs, tables, cards, dialogs and utilities, and an
  icon for every page in the menu; the probes flag a scrollspy nav without exactly one current link.

### One stylesheet and one script for a project
- `dist/redz-ui.min.css` - the stylesheets `css/index.css` pulls in, as one file, squeezed: 21.2 KB gzipped, from 34 KB
  as 40 files. `dist/redz-ui.min.js` - the modules of `js/index.js` as one ES module, squeezed and given short local
  names: 9.4 KB gzipped, from 20.4 KB as 14 modules three imports deep. A page links them and `css/icons.css`; the
  sources stay to read, and the passport names the two files (`dist`) with their hashes.
- `tools/min.php` makes them, with no tool from outside: its JS scanner - strings, patterns and a template's text as
  written, white space only where two tokens would fuse - and its verdict come from the REDZ ERP's minifier, with one
  rule more (a `/` after `++` or `--` divides); the joiner, the short names - scoped as esbuild scopes them, never a
  free name or a property - and the CSS pass are new. A selector keeps its descendant space, also before `:`; a value
  the engine keeps as written - a custom property's, or one with `var()` - keeps its spaces. Each pass proves its
  result before it is written: the scanner's tokens and idempotence, the names' declarations one for one, the
  stylesheet's bytes beyond white space.
- The probes run the two files on every page, and in every engine the scripts of `tools/min/` answer the same as
  written and minified, and the stylesheet gives the same rules squeezed as written. The budgets are measured on the
  two files, gzipped; the ceilings stay 24 KB and 25 KB.

### Changed - breaking, in a minor release while the version is 0.x
- The combobox's server search event is `redz:search`, not `redz:filter`: a page listens for `redz:search` on the
  search, as before with `detail.query` and `detail.signal`.

### Fixed
- A table of several `tbody` keeps the line between them: only the table's last row goes without one, and its
  corners round with the card's.

## 0.3.0 - 2026-11-02

### The combobox and the command palette
- `combobox` - the WAI-ARIA combobox with a listbox, one core in three places (`js/combobox.js`):
  - a choice in a form: a `form-select combobox-toggle` button with `role="combobox"` shows the value
    (`combobox-value`, its `data-placeholder` while empty) and opens a `combobox-menu` panel with `combobox-search` ›
    `combobox-search-input` and a `combobox-list`; the value lives in hidden fields named by the list's `data-name`,
    one per value (`name[]` for many), so a form posts it as it is; Down, Up or a letter on the button open it; the
    button names its panel in `aria-controls` only while it is open, and one choice closes the panel a frame after it
    is written, so VoiceOver reads the new value;
  - many values: `aria-multiselectable="true"` keeps the panel open; the button lists the values in the page's
    language while they fit, else the first ones and `+N` (`combobox-more`); a list whose `data-chips` names a
    `combobox-chips` container shows each value there as a chip with its remove button instead;
  - a list in the page: the same search and list without a button or a panel.
- The search folds case and accents (not Thai marks; Arabic vowel marks off), finds what holds every word, the best
  first - the text itself, its start, a word's start (`Intl.Segmenter`), anywhere, then `data-keywords` - within each
  group, and paints the matches by the browser's highlights where it has them; once the typing pauses, the option
  Enter would take is said politely by its label - VoiceOver says nothing of it while keys are typed - and with
  nothing found, the count; no option is active when the panel opens, so a screen reader names the
  search, and the first Down goes to the chosen option; `aria-activedescendant` keeps the focus in the search; Escape
  empties the search, then closes
  the panel or the palette - the library closes it itself, as Safari's search field keeps the key.
- `redz:filter` on the search, with the query and an `AbortSignal`: a page that finds options itself cancels it and
  puts them into the list, which is `aria-busy` meanwhile. A choice fires `input` and `change` on the list; a form's
  reset puts the values back as the page sent them.
- `palette` - the command palette on a `<dialog>`: `palette-search`, `palette-list` of links and buttons with
  `role="option"` (kept out of the Tab order), `palette-footer`; Enter opens a link or presses a button, and the
  palette closes first.
- Shortcuts (`js/shortcuts.js`): a button or link whose `aria-keyshortcuts` names a combination with Control, Meta or
  Alt is pressed by it; where both `Meta+K` and `Control+K` are named, Apple's systems answer Meta and the others
  Control.
- Texts: a text fills its `{names}` from arguments, and a count picks its plural form by the page language's rules
  (`found.one`, `found.few`, … else `found.other`); new keys `remove`, `found.*`.
- `menu-item-content` and `menu-item-description` for a second line in an item; an option's chosen state by
  `aria-selected`, as an item's by `aria-checked`.
- The docs have a page for the combobox and one for the palette and shortcuts; the probes walk every combobox - open,
  Down, Enter, the value written, the panel closed, the focus back - and the palette's search, and flag a combobox
  whose button, active option or chosen values disagree with its list.
- A probe run stopped by a signal still ends its Safari session, so its automation windows close; the Safari they run
  in is the Mac owner's browser too and is never quit.
- The probes' engine `voiceover` hears what VoiceOver says in Safari through the combobox and the palette, each step
  against the words it must hold, and the sheet shows the phrases; CI runs it on macOS 15 and 26 after
  `php tools/probe.php voiceover-setup` lets AppleScript drive VoiceOver (ported from `@guidepup/setup`, MIT).

## 0.2.0 - 2026-11-02

### The missing basics
- `accordion` on the browser's `<details>` and `<summary>`, as Bootstrap 6 has it: `accordion-item` on the
  `<details>`, `accordion-header` on its `<summary>`, `accordion-body`, `accordion-icon` on the chevron,
  `accordion-flush`; the items of one group share a `name`. No script; a section opens with an animation only where
  the browser has `interpolate-size` and the reader allows motion.
- Collapse by the library's command `--toggle`: a button with `commandfor` opens and closes the region it names,
  closed as `hidden="until-found"` so find in page still opens it; the library keeps `aria-expanded` on its buttons
  (`js/toggle.js`).
- `input-group`, `input-group-sm` and `input-group-text`; the borders of the parts meet by themselves, and a menu or a
  hidden element inside the group is left out of the joining.
- `list-group`, `list-group-item`, `-action`, `-flush`, `-numbered`, `-horizontal` and its width-prefixed forms by the
  region (`md:list-group-horizontal`); the current item by `aria-current`, the unavailable by `disabled` or
  `aria-disabled`.
- `progress` on the browser's `<progress>` - tones `progress-{tone}`, `progress-sm`, `progress-lg`, `progress-striped`,
  `progress-animated`, the indeterminate state of a `<progress>` without a value - and `meter` on `<meter>`, coloured
  by `low`, `high` and `optimum`.
- `ratio-1x1`, `ratio-4x3`, `ratio-16x9`, `ratio-21x9` and `ratio-auto` on the element itself.
- The docs have a page for each, the map from Bootstrap 5.3 their rows, and the probes walk every accordion by Enter
  and Space, every `--toggle` button by Enter, and flag a `--toggle` button whose `aria-expanded` is not its region's
  state. The probes' Chrome sends Space as the key `" "`, and their focus helper stands before a `<details>`.
- The app shell keeps what the browser scrolls to - a focused control, a link's target - clear of its sticky header
  (`scroll-padding-block-start` on the page), as WCAG 2.4.11 asks; the probes' Firefox clicked the header where a
  header of an accordion had been scrolled under it.

## 0.1.0 - 2026-10-28

The first release.

### The release
- `redz-ui.json`, the passport, written by `php tools/build.php` and held current on every commit: the version, the
  floor, the stylesheets a bundle joins in their order, the modules of `js/index.js`, every class, custom property,
  command and text key of the library, and the sha256 of every file a release archives, in the SRI form.
- A tag `v*` becomes a release only when the probes are clean in every engine: `redz-ui-<version>.zip` - the passport
  and the files it names - and `checks.zip`, the sheet of the probes, are attached to a draft whose notes come from
  this changelog, and the draft is published. Releases are immutable: GitHub locks the tag and the files and signs an
  attestation of both, which `gh release verify-asset` checks.

### The reference, the docs and the skills
- `docs/`: a page per component and getting started, layout, utilities, tokens, icons and the move from Bootstrap 5.3 -
  examples whose code is printed from the same markup, every state as a named grid, keyboard and accessibility, the
  tokens a component reads, its rows of the Bootstrap map; written by `php tools/docs.php` from `docs/src/` into one
  shell, with `docs/all.html` (every example and state on one page, the probes' fixture), its Arabic twin and those of
  the demo screens (`docs/ar.tsv`), a Markdown twin of every page, `llms.txt` and `llms-full.txt`. The docs' own
  script shows `:hover`, `:focus-visible` and `:focus` by copying those rules under `[data-docs-state]`.
  `reference/widgets.html` folded into the component pages.
- `skills/redz-ui` and `skills/redz-ui-from-bootstrap-5` (Agent Skills): building screens, and moving a project from
  Bootstrap 5.3 with `scripts/scan.sh`, a read-only scan that reports what Bootstrap left and every class REDZ.UI does
  not have. Both carry `assets/map.tsv` - every class of Bootstrap 5.3.8 with its REDZ.UI form, written by
  `php tools/map.php` from Bootstrap's own stylesheet - and `assets/classes.txt`.
- Busy regions: `REDZ.ui.busy()` on a card, its body, a dialog's or a drawer's body or any `region` turns it `inert`
  under an overlay shown after 400 ms and held at least 400 ms (`css/components/busy.css`), says so once politely (the
  page's text `busy`) and brings back a focus it dropped; on or around a live region it is refused in the console.
- Tabs with `data-activation="manual"`: the arrow keys move the focus, Enter or Space selects.
- A check, radio or switch marked `aria-disabled` ignores clicks and Space, as a button so marked.
- Arabic-script text (`lang` ar, fa, ur) takes `--redz-font-arabic`, a stack without Arial - macOS's Arial carries
  Arabic and won over the system face - and headings drop their letter-spacing there, which broke the joins in Safari
  and in Chrome 130-136.
- `pre`, `code`, `kbd` and `samp` run left to right in a right-to-left page; code lost its order there.
- `btn-subtle-*` darken their text on hover, pressed and expanded: the darker fill had taken it below 4.5:1.
- `js/menu-place.js` places a tooltip too, above its button first.
- `empty-state-drop` is the containing block of the hidden file input it holds: placed against the page, the input
  escaped a scrolling parent and widened the page.
- A menu closes on Tab with or without Option - Option-Tab is how Safari's users move through buttons, and it had
  only moved to the next item - and whenever the focus leaves it another way.
- Budgets in `php tools/build.php --check`: the stylesheet at most 24 KB and the scripts 25 KB, gzipped as one file
  each.
- Probes: the docs pages in the current three engines at 1440 and 390; the right-to-left cells on the Arabic twins;
  `aria-busy` on a live region, the docs' state copies against the real pointer and Tab, and the fonts of Arabic text
  in Chrome are checked; text that spills out of its box is named; Safari's Tab is Option-Tab, which reaches buttons
  and links; a cell sets its theme with transitions off; an exception may name a finding; every wait in the page ends
  in a few seconds; CI runs in five parallel parts joined by `php tools/probe.php merge`, with Chrome for Testing 156
  as its current Chrome. The Chrome driver sends a key without a native key code, as Playwright does: Chrome 152-154
  on macOS sent a key the page left alone back into the page, forever. A cell that runs past five minutes stops its
  engine as stalling, the cell and its slowest call named.

### The look, approved as a prototype
- Tokens `--redz-*`: neutral grays, a blue accent, six tones (`primary`, `secondary`, `success`, `danger`, `warning`,
  `info`) each with `-subtle` and `-contrast`, layered shadows for floating layers only, radii 6 / 8 / 12 / 16 px, UI
  text 14 / 20 px, controls 32 / 28 px, a compact density by `[data-density="compact"]`, themes by
  `[data-theme="light" | "dark"]` on any element or by the system; every text pair at 4.5:1 and every field border and
  focus ring at 3:1 in both themes.
- Demo screens in `reference/demo/`: a list, a resource page, a settings form; checked at 1440, 1280, 1024, 390 and
  320 px in light and dark, left-to-right and right-to-left, in Chrome, Safari and Firefox.

### Written by the reading rules (see the README)
- Components under Bootstrap 5's names, and Bootstrap 6's where it moved onto the platform: `btn` with `btn-{tone}`,
  `btn-outline-{tone}`, `btn-subtle-{tone}`, `btn-text`, `btn-link`, the sizes `btn-xs` / `btn-sm` / `btn-lg`,
  `btn-icon`, `btn-close`, `btn-group`, `btn-toolbar`; `form-field`, `form-label`, `form-text`, `invalid-feedback`,
  `form-control`, `form-select`, `form-floating`, `form-adorn`, `form-check`; `check`, `radio`, `switch`; `card` ›
  `card-header`, `card-body`, `card-footer`; `badge`, `badge-{tone}`, `badge-subtle-{tone}`; `alert`, `alert-{tone}`;
  `table` with `table-hover`, row states `table-danger` / `table-warning` / `table-secondary` and the parts
  `table-title`, `table-sub`, `table-note`, `table-check`, `table-actions`; `nav` with `nav-underline` / `nav-pills` ›
  `nav-link`; `menu` › `menu-header`, `menu-item`, `menu-divider`; `dialog`, `drawer`, `toast`, `tooltip`,
  `breadcrumb`, `placeholder`, `spinner-border`, `chip`, `avatar`, `dot`; our own where neither has one: `icon-tile`,
  `empty-state`, `selection-bar`, `save-bar` and the shell `app` › `app-header`, `app-sidebar`, `app-main`,
  `app-aside`.
- Utilities under Bootstrap 5's names with the number as the value (`p-16`, `gap-8`, `fs-14`, `rounded-8`), the grid
  (`grid`, `cols-1…12`, `cols-min-160…320`, `span-1…12`, `span-full`), `vstack` / `hstack`, and the prefixes `sm:` 576 ·
  `md:` 768 · `lg:` 1024 · `xl:` 1280 · `2xl:` 1536 for placement and spacing, `print:` for display. They are generated
  from `tools/vocabulary.json` by `php tools/build.php` into `css/utilities.css` and `css/scales.css` and committed, so
  nothing is built where the library is used; `php tools/build.php --check` fails when they are out of date.
- A width prefix measures the nearest region: `app-header`, `app-main`, `app-aside`, a `card`, a `dialog`, a `drawer`,
  or any block with the class `region` - a page without the shell marks its own.
- States are the attributes accessibility needs anyway (`aria-current`, `aria-pressed`, `aria-selected`,
  `aria-checked`, `aria-invalid`, `aria-busy`, `disabled`, `[open]`); dialogs and menus open by the browser's commands
  (`commandfor` + `command`), with `js/commands.js` standing in where the browser has none.
- Icons as CSS masks: `css/icons.css`, one generated rule per icon over its file in `icons/`, under Bootstrap Icons'
  own class names - `<i class="bi bi-NAME" aria-hidden="true"></i>`; no icon font, no JavaScript, no build.
- Forced colors (Windows high contrast): icons, check marks and dots take the system colors; the selected tab keeps its
  underline, the current section a bar, pressed buttons, chips and pills the system highlight; badges, alerts,
  tooltips and placeholders keep an outline; a select shows its native arrow.
- Print: the shell's header and sidebar, toasts and the save bar stay off paper; checkboxes, switches, select arrows,
  badges and icons print as on screen.

### The browser floor
- The floor is Bootstrap 6's: Chrome / Edge 130, Firefox 132, Safari 18 (desktop and mobile). What must work rests on
  features of the floor; invoker commands and anchor positioning stay in the markup and the CSS as enhancements.
- `tools/floor.php`: every property, value, function, unit, selector, at-rule, media feature, element and attribute of
  the library against MDN's browser-compat-data 8.1.7 at the floor. A block counts only for the browsers that can apply
  it (`@media`, `@supports`); a vendor form beside a property covers the browsers that need it; every exception is in
  `tools/floor/rules.json` with its reason, and so is every repair of an engine bug with the first versions that fixed
  it - an exception that allows nothing any more and a repair the floor has outgrown are findings. It runs on every
  commit and in the new Check workflow; `check FILE…` checks any stylesheet or page.
- `floor.json`: every name the gate knows with its verdict at the floor, for projects that check their own CSS.
- Fixed at the floor, as the gate found: `print-color-adjust` is unprefixed only from Chrome 136, so every use carries
  `-webkit-print-color-adjust` (icons, badges and checkboxes now print in Chrome 130-135); `user-select` needs its
  `-webkit-` form in Safari; `forced-color-adjust: preserve-parent-color` stays for Chrome only inside `@supports` -
  Firefox has no such value and already paints the icons in the forced text color; the tooltip pairs `block-start`
  with `span-inline-end` (the single keyword overflows the viewport in Chrome 129-143 and Firefox 147); `text-break`
  is `overflow-wrap: anywhere`.

### Scripts
- ES modules, one per behavior, behind `js/index.js` - the one module a page loads beside `css/index.css`; it sets
  `REDZ.ui` for calls from code. The library has no words of its own: they come from the caller or from the page's
  island `<script type="application/json" id="redz-ui-text">` (`js/text.js`), a missing one named in the console.
- `js/menu.js`: menus by keyboard (the WAI-ARIA menu button) - the focus on the checked or the first item when a menu
  opens, the arrow keys, Home, End and a letter, Tab and Escape close it, the down and up arrows open it from its button;
  choosing an item closes the menu.
- `js/tabs.js`: tab lists by keyboard (the WAI-ARIA tabs, automatic activation) - the arrow keys, mirrored right to
  left, Home and End select a tab and show its panel; only the selected tab takes Tab.
- `REDZ.ui.toast()` (`js/toast.js`): notices in the live regions of `.toast-container` - `role="status"`, and
  `role="alert"` for danger - present from the first paint and moved into an open modal dialog; success and info leave
  after 8 seconds unless the pointer or the focus rests on them, an error and a notice with an action stay.
  `.toast-container` now holds the two regions instead of being one.
- `REDZ.ui.confirm()` (`js/confirm.js`): a modal alert dialog that answers `true` or `false`, the focus on cancel.
- `REDZ.ui.busy()` (`js/busy.js`): `aria-busy` while a promise runs, a button `aria-disabled` too; a button marked
  `aria-disabled` swallows its clicks.
- `js/dialog.js`: where the browser has no `closedby`, a click on the backdrop of a modal dialog with
  `closedby="any"` closes it. A modal dialog keeps the page's scrollbar gutter while it locks the scroll.
- `js/commands.js`: where the browser has no invoker commands (Chrome before 135, Firefox before 144, Safari before
  26.2), a popover command becomes the browser's own `popovertarget` inside the click - so the browser still reports the
  menu as expanded, returns focus and anchors it - and a dialog command calls `showModal()`, `close()` or
  `requestClose()`; every command first dispatches the `command` event, which a listener may cancel.
- `js/menu-place.js` (the placement guard, apart from the keyboard so that it can go as one file): places an opened menu beside its button wherever the engine cannot anchor it (Firefox before 147,
  Safari before 26, and Chrome 130-132, which make no implicit anchor of a popover's invoker) or puts it out of view or
  away from its button - Chrome 135-136 in a middle-aligned table cell, Safari 26 at the bottom of a page taller than
  the viewport. Such a menu carries `data-placed="script"` while it is open.

### Checks in real engines
- `tools/probe.php`: every page in the installed Chrome, Firefox and Safari, in the floor's Chrome 130, Firefox 132 and
  Safari 18 in the iOS simulator, and in Chrome 136 and Safari 26 in the simulator; at 1440, 1024, 390 and 320 px,
  light left-to-right and dark right-to-left. Overflow, icons without a mask, width prefixes outside a region, cut
  labels and errors; every menu and dialog opened, judged inside the viewport and beside its button; axe-core 4.14.0 at
  WCAG 2.2 AA; forced colors and print where the engine has them. Chrome over its debugging pipe, Firefox over WebDriver
  BiDi, Safari over safaridriver; older engines fetched once into the cache and checked against their checksums.
- The keyboard walk: at 1440 px, in both directions, every menu, modal dialog and tab list is driven by real keys -
  and a dialog with `closedby="any"` by a click outside it - against the WAI-ARIA patterns, and two notices must land
  in their live regions. The page's own errors are collected inside it, so Safari's show too, and a page whose library
  script did not run is a finding. Proved on planted breaks: a menu's down arrow, a tab list's panels, the `closedby`
  stand-in.
- The sheet of shots and findings in `.dev/probes/`, with the menus `js/menu-place.js` had to place; the Probes workflow runs
  it on macOS 15 on every commit, and every release publishes it under `checks/` on the site.
- Fixed as the probes found: the profile buttons name the person they open (`MK, profile`), the type fields link has a
  name, a scrolling code block takes focus, and links are underlined in running text.

### Added
- Bootstrap Icons 1.13.2 in `icons/`, the files unchanged (MIT, see `NOTICE`).
- The site on GitHub Pages, assembled without a build: the latest release at the root, the main branch under `next/`,
  every release under its version; a landing page that leads to the demo screens. Until the first release the root
  shows the main branch.
- `docs/why.md` and its Russian version `docs/why.ru.md`: why the library exists instead of Bootstrap 5.3 or
  Bootstrap 6 - what we need, where each falls short for us, why not a layer over Bootstrap, what it costs us; every
  number with its source or its method.
