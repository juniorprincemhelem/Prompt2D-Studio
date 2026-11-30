# Prompt2D Studio — Animation Engine Rules

This document is the source-of-truth design contract for the story director and renderer. The renderer must visibly execute every accepted action. Never describe an action in labels while leaving the character or prop static.

## Core principles

1. **Action must be visible.** Every action in a generated timeline must map to a renderer implementation and produce a clear on-screen change.
2. **Structured scenes, not vague prose.** Stories are represented as scenes containing an environment, characters, props, timed actions, camera instructions, and optional captions.
3. **Validate before playback.** Reject unknown action names, missing targets, invalid times, unknown prop IDs, and unsupported camera moves. Return useful validation errors; do not silently ignore invalid instructions.
4. **Keep the director and renderer in sync.** The machine-readable vocabulary lives in `engine-spec.json`. The API prompt and client validator must use the same definitions.
5. **Smooth, readable motion.** Use eased transitions, anticipation where useful, clear contact with props, and stable character proportions. Avoid teleporting, limb snapping, and unexplained pose changes.
6. **Composition is intentional.** Portrait and landscape are separate layouts, not a crop of one another.
7. **Keep the existing visual identity.** Preserve the current dark, cinematic, minimalist 2D style while improving the rig, staging, props, and motion.

## Universal scene entity system (not human-only)

Prompt2D Studio is a **general-purpose 2D animation engine**, not a stickman or human-character generator. Stories may contain humans, animals, insects, birds, fish, fantasy creatures, robots, vehicles, furniture, handheld objects, machines, weather, and other scene elements.

### Entity categories
- `human`: people with a human body rig, face/gaze, hands, and feet.
- `animal`: species-appropriate body rigs and locomotion (for example quadruped, bird, snake, fish, insect); do not force animals into a human skeleton.
- `creature`: configurable rigs for fictional or unusual organisms.
- `object`: props and movable items with dimensions, anchors, and physical states.
- `vehicle`: wheeled, flying, or water vehicles with movement and interaction points.
- `environment`: doors, windows, furniture, weather, particles, lighting, and background elements.

### Rig and behavior architecture
- Use a shared entity interface for position, rotation, scale, visibility, depth, animation state, and attachment points.
- Select a rig by entity type and subtype. Human rigs, quadruped rigs, bird rigs, insect rigs, and mechanical/object rigs have different joints and motion rules.
- Use reusable behavior primitives such as move, turn, look, reach, grab, release, open, close, jump, run, fly, swim, crawl, fall, roll, and idle. Only expose a behavior for entity types that can perform it.
- Objects need stateful interactions: held/attached, opened/closed, switched on/off, moving/stationary, falling/resting, and damaged/intact where appropriate.
- Interactions must connect entities: a person can pick up a phone; a cat can jump onto a sofa; a bird can fly to a window; a car can open its door only if that door is modeled as an articulated part.
- Each entity needs its own dimensions, anchor points, and contact points so actions line up visually.
- Do not draw every entity as a human silhouette. Preserve species/body-plan identity and object shape.

### Generation rules
- Gemini must choose entity types and rig subtypes from the scene description, not assume every subject is a person.
- Every named subject or important object should be represented as an entity in the scene.
- Validate behavior compatibility (for example, `fly` is suitable for birds but not a sofa; `open` requires an articulated/openable object).
- Never silently replace an animal or object with a human figure or omit it because its rig is not yet implemented. Report unsupported entity/behavior combinations clearly.

## Supported character actions

The initial action vocabulary is defined in `engine-spec.json`:
- `walk_to`: move to a world position or named target with a visible walking cycle.
- `sit`: transition into a seated pose and align with a seat prop.
- `stand_up`: rise from a seated or low pose.
- `turn`: rotate body/facing direction toward a direction or target.
- `look_at`: rotate head/upper body gaze toward a target.
- `reach`: extend a hand toward a target.
- `pick_up`: reach, make contact, and attach a prop to the hand.
- `drop`: release a held prop and animate it falling/settling.
- `open_door` / `close_door`: animate a door prop around its hinge.
- `kneel`: lower the body onto one or both knees.
- `lie_down`: transition to a horizontal resting pose.

An action is not complete merely because the character changes position. For example, `sit` must end with the character visibly seated; `pick_up` must visibly attach the named object; `open_door` must visibly rotate the door.

## Scene and prop rules

- Each scene defines its own background/environment and lighting state.
- Props have stable IDs, positions, dimensions, and state. A prop may be static, movable, open/closed, held, or dropped.
- Initial prop library: `door`, `sofa`, `chair`, `table`, `backpack`, `phone`, `clock`, `window`, `bed`, and `lamp`.
- Props must be drawn in a consistent depth order. Characters may move in front of or behind a prop when the scene requires it.
- Held props follow the character's hand. Dropped props leave the hand and settle at a plausible floor position.
- Environmental effects such as rain must be animated and visually visible, not represented only by a dark tint.

## Camera and composition

- Support wide, medium, and close framing, plus simple tracking/panning where feasible.
- Camera changes must preserve subject visibility and safe margins.
- Portrait output: 9:16, default 720×1280.
- Landscape output: 16:9, default 1280×720.
- Layout logic must reposition scene elements for the selected aspect ratio. Do not simply crop the portrait composition.

## Captions and labels

- Measure text before drawing it. Wrap long captions into multiple lines.
- Keep text inside safe margins and within the visible scene.
- Use short labels for emphasis; captions must not cover important character/prop actions.
- If text cannot fit, wrap or reduce font size within a sensible minimum rather than clipping it.

## Export

- Prefer MP4/H.264 when the browser supports it; otherwise offer WebM and clearly identify the format.
- Start with a moderate recording bitrate around 3 Mbps and make it configurable after quality testing.
- Show recording progress/status and report the saved format. Preserve the selected aspect ratio in the export.

## Generation and validation contract

- Gemini must return structured JSON, not a prose description.
- The server validates the response before returning it to the browser.
- The browser validates again before playback/export.
- If validation fails, send the validation errors back for one repair attempt. If the repair is still invalid, show the errors to the user.
- Never silently substitute an unsupported action with a generic standing pose.
- Keep durations, keyframes, action targets, and prop IDs deterministic and ordered.

## Acceptance benchmark

Use the same test prompt after each major renderer milestone:

"A young man comes home late at night in heavy rain. He opens the front door, walks into the living room carrying a backpack, closes the door, drops the backpack beside the sofa, sits down, looks at the wall clock, then turns toward the rainy window."

A successful render must visibly show:
1. Rain outside the window.
2. Door opening and closing.
3. Character walking into the room.
4. Backpack carried, released, and settling on the floor.
5. Character sitting on the sofa.
6. Character looking toward a visible clock.
7. Character turning toward the window.

Test both 9:16 and 16:9. A generated timeline that names these actions but does not render them is a failed test.
