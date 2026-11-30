const test = require("node:test");
const assert = require("node:assert/strict");
const { validateInteractions } = require("./gemini");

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
