# Prompt2D Studio — Project State

> This is the canonical handoff document for future development sessions. Read this file before changing code, then update it after every completed feature, bug fix, or meaningful test. Do not rely on chat summaries as the source of truth.

**Last updated:** 2026-11-30 (malformed timeline guard and validation tests)  
**Repository:** https://github.com/juniorprincemhelem/Prompt2D-Studio  
**Production app:** https://prompt2d-studio.vercel.app  
**Current branch:** main  
**Latest application-code commits:** `4090f95fdd42a29cdaea5b398131e1abbc8a3b09` (guard malformed panel/entity entries); `6000c559e26c7df7753d72309a849b47d046f08c` (harden timeline structure validation); `e56bd5735c1d7d3ee64d3e587443b3b907b95e5f` (panel-local timeline validation); `28196e9c13a9771cdee2e52848c28f71f9705020` (export validator for tests); `f98b90400c3ea1de93c88145858bcd0058ff4e2a` (single-pass Gemini interaction repair); interaction validation: `7f4d3b489a8ba7f33ab335c5d3c1f5067c7fc849`; push/pull body mechanics: `239a88bb7a0eecddc2e08513119f257941e80da2`; leg rig: `676989bd3c3086423431c1ec712fb650f930c57d`; arm rig: `e2421c493eeece63d24619810d404793878030ba`  
**Handoff documentation commits:** `4775b76f2c2e6fd0391e14c9582c3b815d660896` (PROJECT_STATE), `aa0afd843761e7060477fa0e9251c19cfb63e67a` (README link), `816ebaff9bb0e88601977f8e2308d18ade0c2c16` (AGENTS instructions)  
**Latest verified application deployment:** `dpl_EUvpWhtpN7SJHRJ3d2awzusWG2fZ` for API commit `7f4d3b489a8ba7f33ab335c5d3c1f5067c7fc849` is confirmed READY and carries the production alias `https://prompt2d-studio.vercel.app`. It includes the preceding leg-rig and push/pull commits. The interaction validator test commit `799fcc166cf468c436ea5385e3b9d2f7649daf63` has a Vercel READY deployment, but Vercel readiness is not evidence that the Node test suite passed. The CI workflow commit `1851ed6e8d81ab76ea2d331d19b515a0f1b3894d` was BUILDING at the last check. The API test-export fix `28196e9c13a9771cdee2e52848c28f71f9705020` also has a READY Vercel deployment.

## 1. Product vision

Prompt2D Studio is a general-purpose, browser-based, text-to-2D animation studio. It must animate **everything**, not only stick figures or people:

- Humans and humanoid characters
- Animals: quadrupeds, birds, fish, insects, snakes and other species
- Fantasy creatures, monsters and aliens
- Static, movable and articulated objects/props
- Vehicles
- Environmental effects such as rain, fire, smoke and particles

Use an appropriate procedural rig and movement model for each entity. Never force an animal into a human skeleton. The current renderer is stylized, hand-drawn Canvas artwork with procedural motion; it is not a full skeletal animation package or physics engine. Be honest about that distinction.

The app must support both:
- Portrait 9:16 — 720 × 1280
- Landscape 16:9 — 1280 × 720

The user wants the assistant to implement changes directly in this GitHub repository and deploy them, not merely provide manual instructions. Work one feature at a time and keep the user informed concisely.

## 2. Stack and architecture

- Frontend: `index.html`, vanilla JavaScript, HTML and CSS.
- Renderer: HTML Canvas 2D with procedural drawing and animation.
- Story generation: Gemini through `api/gemini.js`.
- Hosting/deployment: Vercel, GitHub main branch.
- Secret: `GEMINI_API_KEY` is configured in Vercel environments. Never expose it or ask the user to paste it into chat or committed source.
- Timeline format/specification: `engine-spec.json`.

## 3. Implemented features

### App and output
- Canvas animation preview, Play and Record video controls.
- Portrait 9:16 and Landscape 16:9 format selector.
- Gemini story prompt generation and JSON timeline application.
- Server-side Gemini request; API key is not placed in browser code.
- Gemini model fallback and retry for temporary capacity errors.

### Humanoid animation
- Procedural walk/run with alternating arms and legs, body bounce, hand/foot details.
- Poses include stand, cross, armUp, bow, reach, sit, kneel and lieDown.
- Facial expressions: neutral, happy, sad, angry, surprised, sleepy and scared.
- Basic two-link grounded foot placement to reduce vertical drift. Not full terrain-aware IK.

### Animals and creatures
- Quadruped gait with four independently phased legs, paw details, body bounce and tail movement.
- Birds: wing flapping in flight, folded wings at rest, body bob and basic perching feet.
- Fish: side-to-side tail propulsion, fin movement, swimming bob and bubbles.
- Insects: wing flapping for butterflies/bees, crawling and leg motion for ants.
- Snakes: travelling body wave, head movement and occasional tongue flick.
- Species-specific motion guidance in the Gemini prompt/specification. These remain stylized procedural rigs.

### Props and interactions
- Refrigerator prop renderer (`refrigerator`/`fridge`) with full-height body, shelves and hinged door controlled by `open` keyframes.
- Bottle/water-bottle prop renderer for handheld water bottles.
- Humanoid `drink` pose added to the allowed pose schema; it raises the front arm for a drinking action.
- Quadruped/cat `sit` pose now has a distinct seated drawing rather than reusing the standing quadruped gait.
- Object x/y/angle keyframe animation.
- Hand attachment using `attachedToCharacter:true`, `attachHand:"front"|"back"`, `attachAt`, and release fields `releaseAt`, `releaseX`, `releaseY`.
- Articulated doors, cabinet/cupboard doors, drawers/drawer units and box lids:
  - Door: angle keyframes, hinged at left edge.
  - Cabinet/cupboard: `open` from 0 to 1.
  - Drawer/drawer_unit: `slide` from 0 to 1.
  - Box: `lid` from 0 to 1.
- Character-to-object interaction metadata lives on the object entity root:
  - `interaction`: open, close, pull, push, place, pickup
  - `interactionStart`, `interactionEnd`
- Renderer can steer the character's front arm/hand toward an interaction target.
- Object movement/mechanism must still be animated with its own keyframes. Interaction metadata alone does not physically move the prop.
- Server-side generated timeline validation checks supported action, time window, object target, required attachment/release fields and mechanism/movement keyframes.
- Current reach and contact are approximate 2D positioning, not collision-aware IK or finger-level gripping.

## 4. Key files

| File | Responsibility |
|---|---|
| `index.html` | Entire browser UI, Canvas renderer, animation timeline playback, recording and frontend Gemini request |
| `api/gemini.js` | Gemini API call, output parsing, timeline schema and generated interaction validation |
| `engine-spec.json` | Animation engine capabilities, timeline/entity schema, behavior and interaction documentation |
| `README.md` | Repository overview, setup instructions and link to this handoff |\n| `PROJECT_STATE.md` | Canonical project memory and exact development handoff; update after every feature/test |\n| `AGENTS.md` | Persistent instructions requiring future coding agents to read and maintain project state |

Before editing, fetch the latest file from GitHub and use its current SHA for updates. Do not work from an old chat copy if the repository has changed.

## 5. Latest completed change

**Humanoid push/pull body mechanics (new):**
- Active generic object interactions labeled `push` or `pull` now apply a torso lean into/away from the prop, plus partial head counter-rotation.
- This adds a visible effort cue while preserving the existing hand-target interaction solver.
- It is not force simulation, foot bracing physics or collision response.
- Code commit: `239a88bb7a0eecddc2e08513119f257941e80da2`; engine spec commit: `21f87398e9b03d8a87e8bce7da1c7c1a4ef3e16d`.
- Not visually tested yet.

**Humanoid articulated leg rig (new):**
- Generalized the two-bone geometry into a reusable solver shared by arms and legs.
- Replaced the crude leg-only knee calculation with explicit hip-to-knee and knee-to-ankle segments, visible knee/ankle joints and shoes drawn from the solved ankle.
- Added alternating swing-phase foot lift to distinguish steps from planted portions of the gait.
- Feet still move with the character root; persistent world-space foot locking and terrain collision are not implemented.
- Code commit: `676989bd3c3086423431c1ec712fb650f930c57d`; engine spec commit: `acf3a5cd9102eb6abaf9393888cdabbd5b9cf025`.
- Not visually tested yet.

**Humanoid articulated arm rig (new):**
- Replaced single-path limb strokes for the arms with explicit upper-arm and forearm segments.
- Added visible elbow and wrist joints and a hand shape.
- Added a reusable two-bone solver so interaction reaches can target a world-space hand position rather than forcing a straight arm angle.
- This is a foundational renderer capability and applies to future generated stories; it is not a full skeletal/physics system.
- Code commit: `e2421c493eeece63d24619810d404793878030ba`.
- Engine specification commit: `72999ca535b1893965c2194ea0f90868f67744ca`.
- Not yet visually tested against generated prompts or on Android.


**Latest fixes (awaiting user device test):**
- Commit `a42d90c25f8e3312795b202ea19acacc72ee1059`: fixed `say()` calling `classList.add('')` for neutral status messages. This DOMException prevented recording from starting and could interrupt the playback completion callback. Status helper now adds a class only when non-empty; recording error/empty-file paths also restore the record button.
- Commit `5b1b5947be5ab47d1126d1b0556e87ec0f63e527`: aligned Gemini examples and explicit keyframe-time rules with the new panel-local scene clock.
- Commit `2ea5fd7cae8bec6445dbf36658785d2e83d0f7a0`: recorder now checks for canvas capture and MediaRecorder support, prefers broadly supported WebM codecs, handles start/encoding/empty-file errors, records at 30 fps, finalizes data, stops stream tracks, triggers a named download and reports the output size.
- Commit `2f7e42d5112804582a89fb648c5f621b2880427f`: strengthened Gemini instructions to preserve all requested subjects/actions and their order, and clarified that panels are consecutive story scenes.
- Frontend renderer now displays one panel at a time as a chronological scene, allocating an equal time segment to each panel and evaluating that panel's character/entity/camera/label/sky keyframes on a panel-local clock. This fixes the previous design where all panels were displayed simultaneously, which made multi-step stories difficult to follow.
- Important: no real device/browser recording test or prompt-following evaluation has been performed yet. Do not claim either issue is fully resolved until the user tests it.


**Commit:** `6387df68a5b01e008eb1afb9c74d7a5a7b1adfb7`  
**Message:** Fix app startup and redesign mobile controls.

The user reported a poor mobile layout, a black preview, unclear Gemini generation feedback and a preview that looked landscape after selecting portrait. Investigation found a frontend initialization-order bug: the script accessed the `$` helper before it was initialized. The latest commit moves helper initialization before the first use.

The same commit:
- Reworked mobile layout into a clearer header, preview, toolbar, story input and advanced JSON sections.
- Changed the story prompt to a multi-line textarea.
- Added visible busy/success/error status styling.
- Disables the Generate button while a request is in progress and restores it afterward.
- Sends the selected aspect value with the Gemini request.
- Uses responsive canvas sizing so the intrinsic portrait/landscape aspect ratio is preserved.

**Deployment:** `dpl_HLAzpwRq9v9PQrzXLCJEP3wUyCXx` was checked and reported READY. Production alias: https://prompt2d-studio.vercel.app.

**Important:** The user has not yet confirmed the new interface and generation flow work on their phone. Do not mark the UI/Gemini flow as user-tested until they report the result.

**Deployment verification:**
- `dpl_HSR9mcecruxmaCyWNttB7yzxSejn` (leg rig) READY.
- `dpl_8QzDwWWWpH3RPbCfSDaS42zPHNxA` (push/pull body mechanics) READY.
- `dpl_EUvpWhtpN7SJHRJ3d2awzusWG2fZ` (interaction validation API) READY; production alias confirmed.
- The newer documentation-only deployment was still BUILDING at the last check.

**Single-pass Gemini interaction repair (new):**
- If a generated timeline fails the interaction validator, the backend now sends the full previous timeline and exact validation errors back to the same Gemini model for one targeted repair attempt.
- The repair instruction preserves the user's story and event order and asks the model to fix only the invalid interaction data.
- The repaired timeline is parsed and validated again. If it still fails, generation returns a clear error instead of silently accepting invalid animation data.
- This is not yet a complete semantic story-coverage checker; omitted story actions that are syntactically valid still need a separate coverage system.
- API commit: `f98b90400c3ea1de93c88145858bcd0058ff4e2a`.
- Not yet tested with deliberately malformed Gemini output.

**Interaction validation hardening (new):**
- Added a strict numeric-value helper so `null`, `undefined` and empty strings cannot masquerade as valid zero-valued interaction timestamps, attachment/release coordinates or prop keyframes.
- This closes a validation edge case where `Number(null)` and `Number("")` evaluate to zero.
- API commit: `7f4d3b489a8ba7f33ab335c5d3c1f5067c7fc849`.
- Not yet exercised with malformed/generated payload tests.

## 5A. Automated interaction validation tests (new)

- Exported the existing pure `validateInteractions` function from `api/gemini.js` after the API handler assignment so it can be tested without invoking Gemini or requiring an API key.
- Added `api/gemini.test.js` using Node's built-in test runner. Coverage includes valid refrigerator open/close keyframes, pickup attachment, placement release coordinates, drawer movement, generic push movement, rejection of null/empty timestamps, non-object interaction targets, unsupported open mechanisms, overlong interaction windows and intervals beyond story duration.
- Added `.github/workflows/animation-tests.yml` to run `node --test api/*.test.js` on pushes to main and pull requests.
- Commits: `7c8d311bbe8ae602394045f144aa8b8b863fbb38` (validator export); `799fcc166cf468c436ea5385e3b9d2f7649daf63` (tests); `28196e9c13a9771cdee2e52848c28f71f9705020` (correctly attach test export after handler); `1851ed6e8d81ab76ea2d331d19b515a0f1b3894d` (CI workflow).
- Tests have been authored but their GitHub Actions result has not yet been retrieved. Do not describe the suite as passing until the workflow result is checked.
- Vercel deployments for commits `799fcc1` and `28196e9` reported READY; the workflow commit `1851ed6` was BUILDING at last inspection. Vercel build readiness does not prove the Node test suite passed.

## 5B. Panel-local timeline validation (new)

- Added `validateTimelineStructure` in `api/gemini.js` and run it before returning any generated timeline.
- Validates 10–20 second story duration, 1–3 panels, required panel structures, non-empty character keyframes, chronological keyframe ordering, and that character/entity/label/counter/sky/camera keyframes remain within each panel's local scene duration.
- Interaction windows are now checked against the individual panel duration (story duration divided by panel count), rather than incorrectly using the full story duration.
- Validation errors use the existing single targeted Gemini repair attempt. If the repaired timeline remains invalid, generation fails with the exact validation errors instead of silently accepting it.
- Added tests for valid multi-panel timing, keyframes beyond a panel's duration, reversed keyframe order, missing required panel structures, invalid duration, and interaction windows that exceed one panel.
- Commits: `ff262cce938e114388c490f7b9bf2aa62d30a6c4` (initial structure validator); `e56bd5735c1d7d3ee64d3e587443b3b907b95e5f` (remove invalid root-entity timestamp assumption); `cb915d722e09d7ecec0690e281559f85a287142a` (structure tests); `6000c559e26c7df7753d72309a849b47d046f08c` (malformed panel hardening); engine spec commit `470faac40838fef2f5b1205f085ff508d8190211`.
- Automated tests have not yet been confirmed passing by a GitHub Actions run. The CI workflow is configured to run on pushes and pull requests; check its run and fix any failures before relying on it. Vercel reports the `4090f95` API deployment READY; the subsequent `16694ef` test-only commit was BUILDING at the latest deployment check.

## 6. Current testing status

Latest code fixes are deployed through the main branch when Vercel confirms a ready deployment. Automated validator tests and a push/PR workflow have been added. The suite now also covers panel-local timing, timeline structure and malformed data handling, but the workflow result still needs verification. Pending user verification on their Android device: generate a multi-action story, check that scenes play in order, record, and confirm the downloaded WebM/MP4 is non-empty and playable.

Not yet fully tested end-to-end by the user.

Required first test:
1. Open the production URL and refresh.
2. Confirm portrait selector displays a vertical canvas.
3. Enter a short story and press Generate with Gemini.
4. Confirm the button changes to a generating/loading state and the status text updates.
5. Confirm a timeline appears and the app says the story is ready.
6. Press Play and check the animation.
7. Switch to Landscape 16:9 and confirm the canvas becomes horizontal.
8. Record a short video and verify the recording/export works.

Then test more complex scenes:
- Human opens a door, enters, closes it, places a backpack and sits.
- Dog approaches and wags its tail.
- Bird flies, fish swims, insect crawls.
- Drawer slides, cabinet door opens and box lid opens.
- Pickup/place and push/pull interactions.

Record actual results, device/browser, errors and fixes here. Do not claim a feature is working merely because code exists.

## 7. Known limitations and future work

- Stylized procedural drawing, not detailed custom illustration or full skeletal animation.
- No full rigid-body physics, collision detection or terrain-aware foot locking.
- Hand contact, grip and interaction target positions are approximate.
- Push/pull body mechanics now have basic torso-lean cues; force simulation, foot bracing and collision response remain unimplemented.
- Need broader end-to-end testing of Gemini generation, timeline rendering, both aspect ratios and video recording. Humanoid leg joint rendering and gait lift also need visual verification.
- Refrigerator/bottle/drink renderer changes are implemented but have not yet been verified in a generated story or on the user's phone.
- README still contains outdated early-prototype descriptions and should be refreshed when practical.

## 8. Exact next step

**Verify the GitHub Actions test run and fix any failures. Then build semantic story-action coverage validation and exercise the Gemini repair pass against deliberately malformed timelines.** Generate a prompt containing multiple explicit actions and check that each action appears in chronological order, then record the result and verify the downloaded file plays. If a specific instruction is still omitted, capture the exact prompt and generated JSON and add a prompt-coverage validator/repair pass before adding animation features. Only after generation, playback and recording work reliably should development resume with visible character body mechanics for pushing and pulling objects.

## 9. Handoff rules for every future session

At the beginning of a new session:
1. Read this `PROJECT_STATE.md` first.
2. Check the latest GitHub commit and production deployment state; this file may be stale if a deployment happened after it was updated.
3. Fetch the actual current source files before editing.
4. Continue from the exact next step in section 8 unless the user changes priorities.

After every completed feature, bug fix or meaningful test:
1. Update the implemented feature list and key technical details.
2. Update known limitations and testing status.
3. Record the commit SHA, commit message and deployment status/URL.
4. Set the next exact task.
5. Commit the state-file update to GitHub.

Never claim READY without checking Vercel. Never claim tested without a real test result. Never expose secrets. Preserve the general-purpose vision: humans, animals, creatures, objects, vehicles and environmental elements.
