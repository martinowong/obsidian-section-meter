# Changelog

## Unreleased

- **New:** Wrap text in `^^` to keep it in your note without counting it, such as notes to yourself or research reminders. Excluded text appears faded in the editor, and you can change the marker or turn it off in the Counting settings.
- **Bugfix:** A `<` in your writing, as in "a < b" or "I <3 this", no longer hides the text after it, and notes with many of them count instantly instead of slowing down.
- **Bugfix:** Lines that start and end with inline HTML, like `<b>Note</b> … <b>End</b>`, now count the words between the tags.
- **Bugfix:** Numbered headings such as "## 1. Intro" count the same way in every note.
- **Bugfix:** Nested list and task markers indented four or more spaces no longer count as words.
- **Bugfix:** Code blocks inside list items and blockquotes are no longer counted as prose.
- **Bugfix:** Badges and the status bar no longer stay out of date when you move the cursor into a heading right after typing.
- **Performance:** Typing in a heading no longer recounts the whole note on every keystroke, and badges whose numbers haven't changed are left untouched instead of being redrawn.

## 1.5.2

- **Bugfix:** Words with curly apostrophes, such as "John’s", and words joined by typographic hyphens now count as one word.
- **Bugfix:** Turning off both whole-note and selected-text status bar stats now hides the status bar completely, including the current section's target.

## 1.5.1

- **Faster counting:** notes with writing targets now count up to 30% faster, with identical results.
- **Smoother selections:** selecting large passages no longer recounts on every pointer movement; the final numbers are always exact.
- **Less repeated work:** the note-title badge only redraws when its numbers change.
- **Smoother progress bars:** bars slide instead of resizing, which is easier on phones.
- **Bugfix:** removed CSS selectors Obsidian's plugin review flags for slowing down style updates.

## 1.5.0

- **Stats in Reading view:** heading and whole-note badges now appear in Reading view as well as the editor, using the same display and counting settings. Tap a badge's statistics to copy them, or its target to edit or remove it, in either view.
- **Target lines as chips:** in Live Preview, lines like `Target: 250 words` now show as a small chip. Click it, or move the cursor onto the line, to edit the text as before. Your Markdown never changes, and you can turn chips off in settings.
- **Calmer progress colours:** progress bars use your theme's accent colour while you write, turn green with a ✓ when you reach a target, and orange when you go past your warning threshold. Prefer the original yellow, green, and red? Choose **Classic** under **Progress colours**.
- **"Over" labels:** in Remaining mode, a target you've passed now shows how far past it you are, such as "90 words over", instead of just "Reached".
- **Easier target entry:** type a unit straight into the target dialog, such as `250w`, `1800 chars`, `3m`, or `45s`, and the measure switches to match. Seconds-only targets like `Target: 45s` now work in notes too.
- **Reorganised settings:** settings are now grouped into Badges, Status bar, Writing targets, Label format, and Counting. Choose what badges and the status bar show with simple Words, Reading time, and Characters buttons. The live preview can be pinned while you scroll and now includes a section with a target.
- **Refreshed design:** softer, rounder badges with neatly aligned numbers, a target icon in place of the "Target" label, smooth progress bar movement (turned off if you prefer reduced motion), and rounder quick-target buttons.
- **Bugfix:** Pressing Enter in the target dialog no longer replaces what you typed with the first quick target.
- **Bugfix:** Changing settings no longer makes the settings page jump when the preview changes size.
- **Bugfix:** Remaining labels now say "1 word left" instead of "1 words left".
- **Note:** "Minimum word count" and "Hide empty sections" are now a single setting, **Hide sections shorter than**. If you had "Hide empty sections" on, it's set to 1 word, which works the same way.

## 1.4.5

- **Bugfix:** Note-title stats no longer overlap the first line or interfere with title editing.
- **Bugfix:** The mobile target meter responds to the first tap and edits the target currently displayed.
- **Bugfix:** Statistics correctly follow the active note when multiple panes are open.
- **Bugfix:** Improved target-reached notifications when editing or switching notes.
- **Bugfix:** Corrected counting and section boundaries around comments and horizontal rules.
- **Bugfix:** Improved settings updates and cleanup when disabling the plugin.

## 1.4.4

- Section Writing Stats has a new command for the Command Palette: it lets you quickly cycle target labels between count, percentage, and remaining.

## 1.4.3

- **Bugfix:** Fixed the previous bugfix...

## 1.4.2

- **Bugfix:** Fixed inline note-title stats shifting the title out of alignment in centered layouts.

## 1.4.1

- **Bugfix:** Fixed the Quick targets label to use Obsidian’s native element helper, resolving the plugin-review warning.

## 1.4.0

- Quick target presets: configure commonly used word, character, or reading-time targets for one-tap selection.
- Added a **remaining** target display option, so you can see how much writing is left to do.
- Get a gentle notification when you reach a whole-note or section target—if you choose to turn it on.
- **Beta: redesigned mobile target meter**
  - Compact, theme-aware progress bar above Obsidian’s mobile toolbar.
  - Tap the bar to edit the active target.
  - Tap the value on the right to switch between percentage and current/target.
- **Bugfix:** Heading badges no longer briefly appear in the wrong place after deleting or recreating a heading, especially on mobile.
- **Bugfix:** Improved target-state handling when moving between notes.

## 1.3.0

- Up to 4× faster on long notes.
- Added **Toggle plugin on/off**, which pauses all plugin counting and UI while preserving your display settings.
- Removed the older **Toggle all stats** command.
- Reduced repeated work when updating heading badges, title statistics, selection statistics, mobile targets, and the status bar.
- Improved handling of visible headings so scrolling through documents with many sections performs less work.

## 1.2.2

- Added Command Palette toggles for all stats, heading/title stats, and status-bar stats.
- Added a **Show heading stats** setting under Badge display.
- **Beta:** Simplified the mobile target meter into a compact, flat progress strip near the keyboard.

## 1.2.1

- Added a **Show inline title stats** setting under Badge display.
- Fixed whole-note stats appearing away from the inline note title; they now sit directly beside it.
- **Beta: Mobile target meter**
  - Move it between the top and bottom of the editor.
  - Tap it to switch displayed stats.
  - Improved touch and drag handling.
  - Fixed interference with editor gestures and Obsidian's command toolbar.
- Improved the settings preview so it can stay visible while scrolling.

## 1.2.0

- **Beta:** You can now drag the mobile target bar to the top or bottom and tap either side to switch stats.
- **Bugfix:** The mobile target bar no longer appears twice or crowds Obsidian’s mobile toolbar.
- **Bugfix:** The settings preview now stays visible while you scroll, per the setting.

## 1.1.2

- Fixed a bug that made heading stats disappear with the Beta mobile meter.

## 1.1.1

- Fixed the settings page stopping after the live preview on Obsidian 1.13.
- Restored reliable creation of heading badges, status-bar statistics, target progress, and the Beta mobile meter using Obsidian's detached element helpers.

## 1.1.0

- Added native Obsidian 1.13 settings search, making every Section Writing Stats option easier to find from Obsidian's settings.
- Preserved the live preview and responsive conditional options while moving the settings screen to Obsidian's current settings API.
- Updated the minimum supported Obsidian version to 1.13.

## 1.0.2

- Made the Beta mobile target meter smaller and added a top or bottom position setting. The bottom position now stays above Obsidian's mobile command toolbar.
- Fixed the mobile meter disappearing inside untargeted child headings or when a whole-note target was active.

## 1.0.1

- Replaced the Beta mobile section card with a compact writing-target progress strip near the keyboard. Tap it to switch between percentage and current/target values.

## 1.0.0

- Renamed the plugin to Section Writing Stats, with clearer documentation and search-friendly metadata describing its word counts, character counts, reading time, section statistics, and writing targets.
- Added command-palette actions to set, edit, and remove writing targets for the whole note or the section containing the cursor.
- Refined the optional Beta mobile meter so it is more compact and follows the section currently visible in the editor more promptly.
- Kept the stable `section-meter` plugin ID, so existing installations and settings continue to update normally.

## 0.13.0

- Improved the live settings preview: it is now more compact and more closely matches how heading badges and the status bar appear in Obsidian.
- Added a compact display mode with shorter labels for word counts, character counts, and reading times. The labels can be customized.
- Added a minutes-only option for a cleaner reading-time display.
- Beta: added an optional sticky meter for mobile that shows the section currently in view, its stats, and its writing target while you scroll. Enable it in the Mobile settings if you would like to try it.

## 0.12.0

- Section Meter now has a sticky live preview in settings, so you can immediately see how your heading badges and status bar will look while you adjust them, plus new compact and minutes-only display options for a cleaner writing view.

## 0.11.7

- Removed the Catalyst-only declarative settings APIs from the shipped plugin while preserving that work as future-release documentation.

## 0.11.6

- Fixed the legacy settings renderer to use APIs supported by the declared minimum Obsidian version.
- Added Obsidian's official plugin lint checks to local development and the release workflow.

## 0.11.5

- Restored support for the public Obsidian release line by making the settings screen compatible with Obsidian 1.11 and newer.

## 0.11.4

- Kept parent-heading writing targets visible in the status bar while the cursor is inside nested headings.
- Preferred a nested heading's own target within its subsection and restored the parent target in untargeted sibling sections.

## 0.11.3

- Updated settings section headings to follow Obsidian's sentence-case UI style.

## 0.11.2

- Declared Obsidian 1.13.0 as the minimum app version for the reorganized settings menu.
- Kept timer scheduling on the global window for Obsidian compatibility.

## 0.11.1

- Fixed release review warnings around typed settings data, popout-window document usage, settings API deprecations, section array typing, and a Markdown cleanup regex.
- Reorganized the settings menu into clearer Badge display, Counting rules, Status bar, and Writing targets groups.

## 0.11.0

- Added visible `Target: ...` writing goals for whole notes and heading sections.
- Added target progress bars with grey, yellow, light-green, green, and red states.
- Added target progress to heading badges, the note-title badge, and the status bar.
- Added settings for the overage warning threshold and target label style.
- Debounced selection-driven heading badge updates to reduce jitter while selecting text.

## 0.10.4

- Fixed the title badge in mobile and narrow editor layouts by inserting it directly after the inline title.

## 0.10.3

- Replaced the `builtin-modules` development dependency with Node's built-in module list.
- Added a GitHub Actions release workflow that rebuilds, uploads, and attests release assets.

## 0.10.2

- Replaced floating selection stats with a bottom status-bar readout.
- Added whole-note stats to the status bar.
- Added separate status-bar display toggles for whole-note stats, selected-text stats, words, timing, and characters.
- Kept heading badges to one section badge per visible heading.

## 0.10.1

- Fixed floating selection stats so the badge anchors to the visible editor pane when the target heading is offscreen.

## 0.10.0

- Added a floating selection badge when the target heading is scrolled out of view.
- Added selected-text stats on the nearest heading above the selection.
- Added word count, character count, and timing label toggles.
- Added character counting with spaces enabled by default and a setting to exclude spaces.
- Added a reading-speed slider with guidance text.
- Added configurable label separators.
- Added whole-note stats beside the note title.
- Improved readable text counting for tables, task lists, horizontal rules, hidden blocks, and punctuation.

## 0.1.0

- Initial Section Meter implementation for editor heading badges.
