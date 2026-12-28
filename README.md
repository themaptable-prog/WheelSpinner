# WheelSpinner v2026.12.28.3

Spin a wheel, then automatically spin the subwheel linked to the winning segment. Every wheel can be used independently or as a subwheel.

## Try it

Open `index.html` with the other files beside it. The first visit starts empty. If you already have a saved set, it reopens as before. Choose **Manage → Load demo** to try five linked wheels. In **Weekend plans**, Dine out and Takeaway both spin **Cuisine**. Game night spins **Game type**, where Board games spins a third wheel. Beach has no link, so the spin ends there.

Use **Manage → Clear wheels** for a blank set. **Manage → Load demo** restores the example set. Both actions ask before replacing existing wheels.

## Build a sequence

1. Use **New wheel** and enter one segment per line. Save the wheel.
2. In **Segments**, choose a target from a row's **Subwheel** dropdown. Choose **New subwheel** to create and link one immediately, or **None** to stop at this segment.
3. To change several links, choose **Link multiple**, tick the relevant segments or **All**, select a target and choose **Apply**. Choosing **None** here removes the selected links.
4. Open a child in **My wheels** to set its own links. **Wheel links** groups the labels that share a target. Select a wheel name there to edit it.
5. Choose **Spin wheel** to run the whole path. **Skip animation** reveals the already chosen result and still follows its link. **Spin again** starts from the original wheel.

On phones, the menu at the top left opens My wheels. Scroll below the wheel for the segment editor.

## How links work

Each segment has equal odds and can point to zero or one wheel. Different segments, including segments on different wheels, can share a target. Duplicate labels are separate segments. No depth limit is configured. Links back to the current wheel or an ancestor are blocked to prevent loops.

- Rename a segment in its row to keep its link. **Edit list** matches unchanged labels in occurrence order and reports how many links would be lost. Blank lines are ignored.
- The pencil opens wheel settings, including name, palette, spin time, duplicate and delete. Duplicating copies the outgoing links. Deleting unlinks incoming segments and keeps other wheels.
- **Grid** shows multiple wheels. **Group spin** launches independent paths together. If two paths reach the same wheel with a no-repeat rule, they take turns drawing from the same remaining segments.
- Each wheel supports 1 to 1,000 segments. Long labels are shortened on the wheel. Very dense wheels omit canvas text. The editor and results retain full labels.

## After a win

Set the rule for each wheel in the segment panel or in wheel settings. Subwheels have their own rules.

| Setting | What happens |
| --- | --- |
| Allow repeats | The default. All segments are eligible on each spin. Switching back to this rule restores the wheel. |
| Re-spin repeats | A winner stays visible and is crossed out. Landing on it again triggers a second spin chosen uniformly from the unused segments. Only the valid winner enters the results and triggers a subwheel. |
| Remove winners | A winner leaves the circle and the remaining segments expand. The original row stays crossed out in the editor, keeping its position and subwheel link. |

Used segments stay used across reloads and when switching between the two no-repeat rules. A duplicate label on a different segment has a separate chance to win. A duplicated wheel starts fresh.

When no eligible segments remain, that path stops. Click **Restore** on the result or in the segment panel, or choose **Manage → Restore all wheels**. Restoring keeps your current labels, links, rules and history. The × beside a segment permanently deletes its row.

## Share a link

Select the starting wheel, then choose **Share → Copy link**. This takes a snapshot of all wheels, including unlinked wheels, the active wheel, settings, segment order and all links. If any results have been used, untick **Include progress from this round** to share a fresh set. No history is included.

Anyone with the link can read its contents. It uses the part of the URL after the # sign and needs no database. Changes made later stay on each device. On a local file, links point to the project's GitHub Pages address, which must have this build installed. On a hosted copy, they use the current page address.

The recipient gets a preview. **Load set** opens the copy on an empty device. **Add to mine** keeps existing wheels and gives the incoming wheels separate IDs. **Replace** asks for confirmation. Closing the preview leaves the current set alone.

Very long URLs can be cut off by messaging apps. The app warns above 8,000 characters and offers JSON export if the encoded data exceeds 128,000 characters or the uncompressed snapshot exceeds 2 MiB.

## Saving and backups

Wheels and the last 50 completed spins are stored in the current browser when local storage is available. Opening the app on a different device, in a different browser or under a different origin uses separate storage. Local file storage varies by browser. Use **Manage → Export wheels** to back up or move a set. JSON includes all wheel settings, links and progress, excluding history. Import validates the set before asking to replace existing wheels.

Older JSON sets load with Allow repeats as the rule for every wheel. If a previous version saved the example wheels in your browser, use Manage → Clear wheels for an empty set after backing up any personal changes.

## GitHub Pages

Extract the archive and copy its contents into the root of the WheelSpinner repository on the branch used by Pages. Replace the old `index.html` and keep the new files together. Commit and push the changes. The main cover is `WheelSpinner.png` (342 × 194). The same design is also included as `WheelSpinner-400x200.png` (400 × 200). If you host a fork, update the Open Graph image URL in `index.html`. No package install, build command, backend or external CDN is required.

The app loads `wheels.js` for data and link traversal, `draw.js` for canvas rendering, `share.js` for full-set links and `app.js` for interaction and storage. The bundled DM Sans font is distributed under the SIL Open Font License in `DM-Sans-LICENSE.txt`.

To run the optional graph tests with Node.js 20 or later, use `node --test tests/*.cjs` from the extracted directory.
