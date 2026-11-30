const SYSTEM = `You are a story director for a minimalist 2D animation engine.
Return one valid JSON object only. No markdown fences or commentary.
Required structure:
{
  "title": "SHORT TITLE IN CAPS",
  "duration": 13,
  "outro": { "t": 10, "text": "SHORT FINAL CAPTION" },
  "panels": [
    {
      "labels": [[0, "SHORT LABEL"]],
      "counter": { "name": "MINUTES LATE", "keys": [[0, 0], [2.5, 5]] },
      "sky": [[0, 0], [2.5, 1]],
      "chars": [
        { "t": 0, "x": 0.2, "pose": "stand" },
        { "t": 2.5, "x": 0.8, "pose": "reach" }
      ]
    }
  ]
}
Rules:
- duration: 10 to 20 seconds.
- panels: 1 to 3 items.
- Every panel needs labels, counter, sky, and chars.
- counter must be an object with name and keys.
- sky values: 0 means sunset/daylight; 1 means night.
- Character x values: 0 to 1. Changing x animates walking.
- Optional expression on each character keyframe: neutral, happy, sad, angry, surprised, sleepy, scared. Expression switches at the keyframe boundary and changes eyes, brows, and mouth.
- Allowed poses: stand, cross, armUp, bow, reach, drink, sit, kneel, lieDown. Use drink while raising a handheld bottle or cup to the mouth. Use sit only when the character is visibly seated; use kneel for a clear kneeling action; use lieDown for a horizontal resting pose.
- Include enough keyframes to show the requested action.
- Panels are sequential scenes in chronological order, not simultaneous storyboard strips. Divide the total duration evenly across panels. Panel keyframe times are LOCAL to that panel and must run from 0 to its scene duration. Each panel continues the same story from the previous panel.
- Keep labels and captions short, uppercase, and readable.
- FOLLOW THE USER'S STORY INSTRUCTIONS EXACTLY. Before creating the timeline, extract every named character, animal, object, location, and requested action. Include every important one as a visible character or entity; never silently omit a requested subject or action.
- Preserve the exact order of events. Show the setup, each action, and its visible result with enough keyframes. Do not replace a specific requested action with a generic standing pose, unrelated scene, symbolic caption, or invented alternative.
- Give every character and entity continuous keyframes for the actions it performs. If a subject enters, exits, picks up, carries, drops, opens, closes, pushes, pulls, jumps, flies, swims, or otherwise moves, encode that motion in keys and supported poses.
- Keep characters and props in the same scene spatially consistent. Place characters beside the props they interact with; do not make a character reach across the room or interact with an object that is absent.
- Use all available scene panels as chronological stages when the story has multiple beats. Each panel is one consecutive scene with local keyframe time starting at 0. Do not create three different views of the same frozen event.
- Adapt the story to the 2D engine and use panel.entities for every important animal, creature, object, or vehicle. Do not turn animals or objects into humans.\n- Each entity: {"id":"pet1","type":"animal|creature|object|vehicle","kind":"dog|cat|bird|fish|butterfly|ant|sofa|clock|backpack|phone|table|chair|bed|lamp|box|car|bicycle|airplane|boat|rain|fire|smoke","x":0.7,"y":0.9,"scale":0.8,"color":"#b88754","pose":"idle","keys":[{"t":0,"x":0.7,"y":0.9,"pose":"idle"},{"t":3,"x":0.5,"y":0.9,"pose":"run"}]}.\n- Entity x and y are normalized 0 to 1 within the panel; y around 0.9 places the entity on the floor. Use keys to animate movement. All character, entity, camera, label, counter and sky keyframe times are local to their panel and must stay between 0 and that panel's duration.\n- Animal pose values: idle, walk, run, crawl, jump, fly, swim. Use only biologically suitable movement for that animal (fish swim, birds fly, insects fly/crawl, snakes crawl, quadrupeds walk/run/jump). Birds should fold wings at rest and flap only while flying; fish should propel with a side-to-side tail and fins while swimming; butterflies and bees should flap wings while flying, ants should crawl with alternating legs; snakes should move with a travelling body wave rather than legs. Use angle keyframes for turns and pose keyframes for takeoff, landing, resting and movement transitions. Use timed keyframes to ease between states; the renderer blends locomotion intensity and speed between neighboring keyframes. Quadrupeds should use walk/run for ground travel and idle for resting. Animate angle in keys for turns.\n- Add entities only when the story needs them; for animal-led stories, the animal must be an entity, not a human character.\n- Use type vehicle for car, bicycle, airplane, and boat. Use type environment for rain, fire, or smoke. Environment entities may omit keys and use x/y defaults.\n- Kitchen actions: use a refrigerator/fridge object with open keyframes 0 closed to 1 open and back to 0. Never draw a refrigerator as a generic box. Use a separate bottle object; attach it to the front hand at pickup and keep it attached through the drinking interval. The drink pose raises the hand to the mouth; animate bottle angle slightly during drinking.
- Animate props by giving them timed keys for x, y, angle, and mechanism values: open (0 closed to 1 open) for cabinet doors, slide (0 closed to 1 extended) for drawers, and lid (0 closed to 1 open) for box lids. Doors rotate around their left hinge; animate angle in degrees from 0 closed to about 75 open, then reverse to close. For a character physically operating a prop, add interaction ("open", "close", "pull", "push", "place", or "pickup"), interactionStart and interactionEnd to that object. The character's front hand will reach toward its handle or interaction point during this interval. Also animate the object's open/slide/lid or x/y keys to show the result; interaction metadata alone does not move the object. For placement, use attachedToCharacter, attachAt, releaseAt, releaseX and releaseY so the item follows the hand and lands at its destination. Drawers slide outward smoothly; cabinets swing on hinges; box lids rotate open. Phones and handheld objects can rotate using angle keys. Furniture and movable props should use x/y keys to move only when the story requires it. For a character picking up or holding a prop, set attachedToCharacter:true, attachAt to the pickup time, releaseAt to the drop time, and releaseX/releaseY for where it lands. Optional attachHand is front or back (default front). Held props follow the selected animated hand, then move from that hand to the release point. Use kind phone or backpack for held props.\n- For a door opening, use an object entity with kind door and animate its angle from 0 to about 75 degrees; reverse to close it. For sitting, position the character over a sofa or chair and use the sit pose.`;

const TIMELINE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    duration: { type: "number" },
    outro: {
      type: "object",
      properties: {
        t: { type: "number" },
        text: { type: "string" }
      },
      required: ["t", "text"]
    },
    panels: {
      type: "array",
      items: {
        type: "object",
        properties: {
          labels: { type: "array", items: { type: "array" } },
          counter: {
            type: "object",
            properties: {
              name: { type: "string" },
              keys: { type: "array", items: { type: "array" } }
            },
            required: ["name", "keys"]
          },
          sky: { type: "array", items: { type: "array" } },
          camera: {
            type: "object",
            properties: {
              zoom: { type: "number" },
              x: { type: "number" },
              y: { type: "number" },
              zoomKeys: { type: "array", items: { type: "array" } },
              xKeys: { type: "array", items: { type: "array" } },
              yKeys: { type: "array", items: { type: "array" } }
            }
          },
          entities: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                type: { type: "string", enum: ["animal", "creature", "object", "vehicle", "environment"] },
                kind: { type: "string" },
                x: { type: "number" },
                y: { type: "number" },
                scale: { type: "number" },
                color: { type: "string" },
                pose: { type: "string" },
                attachedToCharacter: { type: "boolean" },
                attachAt: { type: "number" },
                releaseAt: { type: "number" },
                releaseX: { type: "number" },
                releaseY: { type: "number" },
                attachHand: { type: "string", enum: ["front", "back"] },
                interaction: { type: "string", enum: ["open", "close", "pull", "push", "place", "pickup"] },
                interactionStart: { type: "number" },
                interactionEnd: { type: "number" },
                keys: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      t: { type: "number" },
                      x: { type: "number" },
                      y: { type: "number" },
                      angle: { type: "number" },
                      open: { type: "number" },
                      slide: { type: "number" },
                      lid: { type: "number" },
                      pose: { type: "string" }
                    },
                    required: ["t"]
                  }
                }
              },
              required: ["id", "type", "kind"]
            }
          },
          chars: {
            type: "array",
            items: {
              type: "object",
              properties: {
                t: { type: "number" },
                x: { type: "number" },
                pose: { type: "string", enum: ["stand", "cross", "armUp", "bow", "reach", "drink", "sit", "kneel", "lieDown"] },
                expression: { type: "string", enum: ["neutral", "happy", "sad", "angry", "surprised", "sleepy", "scared"] }
              },
              required: ["t", "x", "pose"]
            }
          }
        },
        required: ["labels", "counter", "sky", "chars"]
      }
    }
  },
  required: ["title", "duration", "outro", "panels"]
};

function validateInteractions(timeline) {
  const errors = [];
  const hasFiniteNumber = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const actions = new Set(["open", "close", "pull", "push", "place", "pickup"]);
  const mechanismByKind = {
    door: ["angle"], refrigerator: ["open"], fridge: ["open"], cabinet: ["open"], cupboard: ["open"],
    drawer: ["slide"], drawer_unit: ["slide"], box: ["lid"]
  };
  const duration = Number(timeline.duration) || 13;
  const panelDuration = duration / Math.max(1, (timeline.panels || []).length);
  (timeline.panels || []).forEach((panel, panelIndex) => {
    (Array.isArray(panel.entities) ? panel.entities : []).forEach((entity, entityIndex) => {
      if (!entity.interaction) return;
      const label = "Panel " + (panelIndex + 1) + ", entity " + (entity.id || (entityIndex + 1));
      if (entity.type !== "object") errors.push(label + ": interactions can only target object entities.");
      if (!actions.has(entity.interaction)) errors.push(label + ": unsupported interaction action.");
      const start = Number(entity.interactionStart), end = Number(entity.interactionEnd);
      if (!hasFiniteNumber(entity.interactionStart) || !hasFiniteNumber(entity.interactionEnd) || start < 0 || end <= start || end > panelDuration) {
        errors.push(label + ": interactionStart and interactionEnd must form a valid time interval within this panel.");
      }
      if (["place", "pickup"].includes(entity.interaction)) {
        if (!entity.attachedToCharacter || !hasFiniteNumber(entity.attachAt)) {
          errors.push(label + ": place/pickup needs attachedToCharacter:true and attachAt.");
        }
        if (entity.interaction === "place" && (!hasFiniteNumber(entity.releaseAt) ||
            !hasFiniteNumber(entity.releaseX) || !hasFiniteNumber(entity.releaseY))) {
          errors.push(label + ": placing an object needs releaseAt, releaseX and releaseY.");
        }
      } else {
        const kind = String(entity.kind || "").toLowerCase();
        const required = mechanismByKind[kind];
        if (required) {
          const animated = (entity.keys || []).some(key => required.some(field => hasFiniteNumber(key[field])));
          if (!animated) errors.push(label + ": " + kind + " interaction needs " + required.join("/") + " keyframes so the prop visibly moves.");
        } else if (["push", "pull"].includes(entity.interaction)) {
          const moving = (entity.keys || []).some(key => hasFiniteNumber(key.x) || hasFiniteNumber(key.y));
          if (!moving) errors.push(label + ": push/pull needs x or y movement keyframes.");
        } else if (["open", "close"].includes(entity.interaction)) {
          errors.push(label + ": " + kind + " has no supported opening mechanism. Use a door, refrigerator, fridge, cabinet, cupboard, drawer, drawer_unit or box.");
        }
      }
      if (entity.interactionStart !== undefined && entity.interactionEnd !== undefined &&
          entity.interactionEnd - entity.interactionStart > 4) {
        errors.push(label + ": keep a single reach interaction to 4 seconds or less; split longer actions into separate interactions.");
      }
    });
  });
  return errors;
}


function validateTimelineStructure(timeline) {
  const errors = [];
  const finite = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const duration = Number(timeline.duration);
  const panels = Array.isArray(timeline.panels) ? timeline.panels : [];
  if (!finite(timeline.duration) || duration < 10 || duration > 20) {
    errors.push("Story duration must be a finite number between 10 and 20 seconds.");
  }
  if (panels.length < 1 || panels.length > 3) {
    errors.push("A timeline must contain between 1 and 3 chronological panels.");
    return errors;
  }
  const panelDuration = duration / panels.length;
  const checkTimes = (items, getTime, label) => {
    if (!Array.isArray(items)) return;
    let previous = -Infinity;
    items.forEach((item, index) => {
      const time = getTime(item);
      if (!finite(time)) {
        errors.push(label + " keyframe " + (index + 1) + " has a missing or non-numeric time.");
        return;
      }
      const numericTime = Number(time);
      if (numericTime < 0 || numericTime > panelDuration) {
        errors.push(label + " keyframe " + (index + 1) + " is outside its panel-local scene duration (0-" + panelDuration.toFixed(2) + "s).");
      }
      if (numericTime < previous) {
        errors.push(label + " keyframes must be ordered by increasing panel-local time.");
      }
      previous = numericTime;
    });
  };
  panels.forEach((rawPanel, index) => {
    const panel = rawPanel && typeof rawPanel === "object" ? rawPanel : {};
    const prefix = "Panel " + (index + 1);
    if (!rawPanel || typeof rawPanel !== "object") errors.push(prefix + " must be an object.");
    if (panel.entities !== undefined && !Array.isArray(panel.entities)) errors.push(prefix + " entities must be an array.");
    if (!Array.isArray(panel.chars) || !panel.chars.length) errors.push(prefix + " must include at least one character keyframe.");
    if (!Array.isArray(panel.labels) || !panel.counter || !Array.isArray(panel.counter.keys) || !Array.isArray(panel.sky)) {
      errors.push(prefix + " is missing required labels, counter keys or sky keyframes.");
    }
    checkTimes(panel.chars, item => item && item.t, prefix + " character");
    (panel.entities || []).forEach((entity, entityIndex) => {
      checkTimes(entity && entity.keys, item => item && item.t, prefix + " entity " + (entity && entity.id || entityIndex + 1));
    });
    checkTimes(panel.labels, item => Array.isArray(item) ? item[0] : null, prefix + " label");
    checkTimes(panel.counter && panel.counter.keys, item => Array.isArray(item) ? item[0] : null, prefix + " counter");
    checkTimes(panel.sky, item => Array.isArray(item) ? item[0] : null, prefix + " sky");
    ["zoomKeys", "xKeys", "yKeys"].forEach(field => {
      checkTimes(panel.camera && panel.camera[field], item => Array.isArray(item) ? item[0] : null, prefix + " camera " + field);
    });
  });
  return errors;
}

function getOutputText(data) {
  return data.output_text ||
    (Array.isArray(data.steps)
      ? data.steps
          .filter(step => step.type === "model_output")
          .flatMap(step => step.content || [])
          .filter(item => item.type === "text")
          .map(item => item.text)
          .join("\n")
      : "");
}

function isTemporaryCapacityError(status, message) {
  return [429, 500, 502, 503, 504, 529].includes(status) ||
    /high demand|overloaded|capacity|temporarily unavailable|try again later/i.test(message || "");
}

async function requestModel(model, prompt, key, repairContext = null) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key
    },
    body: JSON.stringify({
      model,
      input: SYSTEM + "\n\nUSER STORY REQUEST:\n" + prompt + (repairContext ? "\n\nREPAIR THE PREVIOUS TIMELINE. Preserve the original story, every subject and the exact event order. Fix only the listed validation failures, keep all keyframes within panel-local duration, and return a complete corrected timeline.\nVALIDATION ERRORS:\n" + repairContext.errors.join("\n") + "\nPREVIOUS TIMELINE:\n" + JSON.stringify(repairContext.timeline) : ""),
      response_format: TIMELINE_SCHEMA,
      store: false,
      stream: false
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const message = data.error && data.error.message
      ? data.error.message
      : "Gemini request failed with HTTP " + response.status;
    const error = new Error(message);
    error.status = response.status;
    error.temporary = isTemporaryCapacityError(response.status, message);
    throw error;
  }

  const outputText = getOutputText(data);
  if (!outputText) {
    const error = new Error("Gemini returned no story text. Please try again.");
    error.temporary = false;
    throw error;
  }

  let timeline;
  try {
    timeline = JSON.parse(outputText);
  } catch {
    const error = new Error("Gemini returned invalid JSON. Please try generating again.");
    error.temporary = false;
    throw error;
  }

  if (!timeline || !Array.isArray(timeline.panels) || timeline.panels.length === 0) {
    const error = new Error("Gemini's response did not contain a usable animation timeline.");
    error.temporary = false;
    throw error;
  }

  const validationErrors = validateTimelineStructure(timeline).concat(validateInteractions(timeline));
  if (validationErrors.length) {
    if (!repairContext) {
      return requestModel(model, prompt, key, { timeline, errors: validationErrors });
    }
    const error = new Error("The generated timeline failed validation after one repair attempt: " + validationErrors.join(" "));
    error.temporary = false;
    throw error;
  }

  return timeline;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return res.status(500).json({ error: "Missing GEMINI_API_KEY in Vercel environment variables." });
    }

    const prompt = String((req.body && req.body.prompt) || "").trim().slice(0, 4000);
    if (!prompt) {
      return res.status(400).json({ error: "Please enter a story prompt." });
    }

    const models = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash-lite"];
    let lastError;

    for (let i = 0; i < models.length; i++) {
      try {
        const timeline = await requestModel(models[i], prompt, key);
        return res.status(200).json({ timeline, model: models[i] });
      } catch (error) {
        lastError = error;
        if (!error.temporary || i === models.length - 1) break;
      }
    }

    return res.status(lastError && lastError.status >= 500 ? 502 : (lastError && lastError.status) || 503).json({
      error: lastError && lastError.message
        ? lastError.message
        : "All Gemini models are temporarily unavailable. Please try again shortly."
    });
  } catch (error) {
    return res.status(500).json({
      error: error && error.message ? error.message : "Unexpected server error."
    });
  }
};

module.exports.validateInteractions = validateInteractions;
module.exports.validateTimelineStructure = validateTimelineStructure;
