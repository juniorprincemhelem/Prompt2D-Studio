const test = require("node:test");
const assert = require("node:assert/strict");
const { validateInteractions, validateTimelineStructure } = require("./gemini");

function timeline(entity, duration = 13) {
  return { duration, panels: [{ entities: [entity] }] };
}

test("accepts a refrigerator opening and closing with mechanism keyframes", () => {
  const errors = validateInteractions(timeline({
    id: "fridge", type: "object", kind: "refrigerator",
    interaction: "open", interactionStart: 1, interactionEnd: 3,
    keys: [{ t: 0, open: 0 }, { t: 1, open: 0 }, { t: 2, open: 1 }, { t: 3, open: 0 }]
  }));
  assert.deepEqual(errors, []);
});

test("accepts pickup when the prop attaches to the character", () => {
  const errors = validateInteractions(timeline({
    id: "bottle", type: "object", kind: "bottle",
    interaction: "pickup", interactionStart: 1, interactionEnd: 2,
    attachedToCharacter: true, attachAt: 1.5
  }));
  assert.deepEqual(errors, []);
});

test("accepts placement with attachment and release destination", () => {
  const errors = validateInteractions(timeline({
    id: "phone", type: "object", kind: "phone",
    interaction: "place", interactionStart: 1, interactionEnd: 3,
    attachedToCharacter: true, attachAt: 0.5, releaseAt: 2.5,
    releaseX: 0.7, releaseY: 0.9
  }));
  assert.deepEqual(errors, []);
});

test("accepts drawer movement and generic push/pull movement", () => {
  const drawerErrors = validateInteractions(timeline({
    id: "drawer", type: "object", kind: "drawer",
    interaction: "open", interactionStart: 1, interactionEnd: 2,
    keys: [{ t: 1, slide: 0 }, { t: 2, slide: 1 }]
  }));
  const pushErrors = validateInteractions(timeline({
    id: "crate", type: "object", kind: "crate",
    interaction: "push", interactionStart: 1, interactionEnd: 3,
    keys: [{ t: 1, x: 0.4 }, { t: 3, x: 0.7 }]
  }));
  assert.deepEqual(drawerErrors, []);
  assert.deepEqual(pushErrors, []);
});

test("rejects null and empty-string timestamps rather than coercing them to zero", () => {
  const errors = validateInteractions(timeline({
    id: "door", type: "object", kind: "door",
    interaction: "open", interactionStart: null, interactionEnd: "",
    keys: [{ t: 0, angle: 75 }]
  }));
  assert.ok(errors.some(error => error.includes("valid time interval")));
});

test("rejects interactions targeting non-object entities", () => {
  const errors = validateInteractions(timeline({
    id: "cat", type: "animal", kind: "cat",
    interaction: "open", interactionStart: 1, interactionEnd: 2
  }));
  assert.ok(errors.some(error => error.includes("only target object entities")));
});

test("rejects unsupported opening mechanisms", () => {
  const errors = validateInteractions(timeline({
    id: "bag", type: "object", kind: "backpack",
    interaction: "open", interactionStart: 1, interactionEnd: 2
  }));
  assert.ok(errors.some(error => error.includes("no supported opening mechanism")));
});

test("rejects long interaction windows", () => {
  const errors = validateInteractions(timeline({
    id: "door", type: "object", kind: "door",
    interaction: "open", interactionStart: 1, interactionEnd: 6,
    keys: [{ t: 1, angle: 0 }, { t: 6, angle: 75 }]
  }, 13));
  assert.ok(errors.some(error => error.includes("4 seconds or less")));
});

test("rejects interaction intervals outside story duration", () => {
  const errors = validateInteractions(timeline({
    id: "door", type: "object", kind: "door",
    interaction: "open", interactionStart: 12, interactionEnd: 14,
    keys: [{ t: 12, angle: 0 }, { t: 14, angle: 75 }]
  }, 13));
  assert.ok(errors.some(error => error.includes("valid time interval")));
});

function validTimeline() {
  const panel = () => ({
    labels: [[0, "SCENE"]],
    counter: { name: "COUNT", keys: [[0, 0], [5, 1]] },
    sky: [[0, 0], [5, 1]],
    chars: [{ t: 0, x: 0.2, pose: "stand" }, { t: 5, x: 0.8, pose: "walk" }],
    entities: [{ id: "cat", type: "animal", kind: "cat", keys: [{ t: 0, x: 0.5 }, { t: 5, x: 0.6 }] }]
  });
  return { title: "TEST", duration: 12, outro: { t: 10, text: "END" }, panels: [panel(), panel()] };
}

test("accepts valid chronological panels with panel-local keyframe clocks", () => {
  assert.deepEqual(validateTimelineStructure(validTimeline()), []);
});

test("rejects keyframes that exceed the duration of their own panel", () => {
  const value = validTimeline();
  value.panels[0].chars.push({ t: 6.1, x: 0.9, pose: "walk" });
  assert.ok(validateTimelineStructure(value).some(error => error.includes("outside its panel-local scene duration")));
});

test("rejects keyframes that run backwards in time", () => {
  const value = validTimeline();
  value.panels[0].entities[0].keys = [{ t: 4, x: 0.5 }, { t: 2, x: 0.6 }];
  assert.ok(validateTimelineStructure(value).some(error => error.includes("ordered by increasing panel-local time")));
});

test("rejects missing required panel structure and invalid story duration", () => {
  const value = validTimeline();
  value.duration = 30;
  value.panels[1].counter = null;
  const errors = validateTimelineStructure(value);
  assert.ok(errors.some(error => error.includes("between 10 and 20")));
  assert.ok(errors.some(error => error.includes("missing required labels")));
});

test("checks interaction intervals against the individual panel duration", () => {
  const value = validTimeline();
  value.panels[0].entities = [{
    id: "door", type: "object", kind: "door", interaction: "open",
    interactionStart: 1, interactionEnd: 7, keys: [{ t: 1, angle: 0 }, { t: 6, angle: 75 }]
  }];
  assert.ok(validateInteractions(value).some(error => error.includes("valid time interval")));
});

test("returns validation errors instead of crashing on malformed panel entries", () => {
  const value = { duration: 12, panels: [null, { chars: [], labels: [], counter: { keys: [] }, sky: [], entities: [null] }] };
  assert.ok(validateTimelineStructure(value).length > 0);
  assert.doesNotThrow(() => validateInteractions(value));
});
