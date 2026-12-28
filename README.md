# WheelSpinner v2026.12.28.2

Spin a wheel, then automatically spin the subwheel linked to the winning segment. Every wheel can be used independently or as a subwheel.

## Try it

Open `index.html` with the other files beside it. The first visit loads five editable example wheels. In **Weekend plans**, Dine out and Takeaway both spin **Cuisine**. Game night spins **Game type**, where Board games spins a third wheel. Beach has no link, so the spin ends there.

Use **Manage → Clear wheels** for a blank set. **Manage → Load example wheels** restores the example set. Both actions ask before replacing existing wheels.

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
- **Grid** shows multiple wheels. **Group spin** launches independent paths together. If two paths reach the same wheel, each gets its own spin and result.
- Each wheel supports 1 to 1,000 segments. Long labels are shortened on the wheel. Very dense wheels omit canvas text. The editor and results retain full labels.

## Saving and sharing

Wheels and the last 50 completed spins are stored in the current browser when local storage is available. Opening the app on a different device, in a different browser or under a different origin uses separate storage. Local file storage varies by browser. Use **Manage → Export wheels** to back up or move a set. JSON includes all wheel settings and links, excluding history. Import validates the set before asking to replace existing wheels.

The previous release kept wheels in memory. Write down the contents of any open unsaved wheels before refreshing that version.

## GitHub Pages

Extract the archive and copy its contents into the root of the WheelSpinner repository on the branch used by Pages. Replace the old `index.html` and keep the new files together. Commit and push the changes. The portrait cover is `WheelSpinner.png` (724 × 2172). If you host a fork, update the Open Graph image URL in `index.html`. No package install, build command, backend or external CDN is required.

The app loads `wheels.js` for data and link traversal, `draw.js` for canvas rendering and `app.js` for interaction and storage. The bundled DM Sans font is distributed under the SIL Open Font License in `DM-Sans-LICENSE.txt`.

To run the optional graph tests with Node.js 20 or later, use `node --test tests/wheels.test.cjs` from the extracted directory.
