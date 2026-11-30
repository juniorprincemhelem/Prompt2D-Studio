const SYSTEM = `You are a story director for a minimalist 2D animation engine.
Return one valid JSON object only. Do not use markdown fences or commentary.
The object must have this shape:
{
  "title": "SHORT TITLE IN CAPS",
  "duration": 10,
  "outro": { "t": 8, "text": "SHORT FINAL CAPTION" },
  "panels": [
    {
      "labels": [[0, "SHORT LABEL"]],
      "counter": { "name": "MINUTES LATE", "keys": [[0, 0], [10, 5]] },
      "sky": [[0, 0], [10, 1]],
      "chars": [
        { "t": 0, "x": 0.2, "pose": "stand" },
        { "t": 5, "x": 0.8, "pose": "reach" }
      ]
    }
  ]
}
Rules:
- duration must be between 10 and 20 seconds.
- Use 1 to 3 panels.
- Every panel must include labels, counter, sky, and chars.
- counter may be null; otherwise use name and keys.
- sky uses 0 for sunset/daylight and 1 for night.
- Character x positions are between 0 and 1. Movement happens automatically when x changes.
- Allowed poses only: stand, cross, armUp, bow, reach.
- Include several character keyframes when the action needs movement.
- Keep text short and in CAPS. Make the panels tell different perspectives of the same event.
- Match the user's requested story and visual details as closely as this simple room-and-character engine allows.`;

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
          labels: {
            type: "array",
            items: {
              type: "array",
              items: [{ type: "number" }, { type: "string" }]
            }
          },
          counter: {
            anyOf: [
              {
                type: "object",
                properties: {
                  name: { type: "string" },
                  keys: {
                    type: "array",
                    items: {
                      type: "array",
                      items: [{ type: "number" }, { type: "number" }]
                    }
                  }
                },
                required: ["name", "keys"]
              },
              { type: "null" }
            ]
          },
          sky: {
            type: "array",
            items: {
              type: "array",
              items: [{ type: "number" }, { type: "number" }]
            }
          },
          chars: {
            type: "array",
            items: {
              type: "object",
              properties: {
                t: { type: "number" },
                x: { type: "number" },
                pose: { type: "string", enum: ["stand", "cross", "armUp", "bow", "reach"] }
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

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(500).json({ error: "Missing GEMINI_API_KEY in Vercel environment variables." });

    const prompt = String((req.body && req.body.prompt) || "").trim().slice(0, 4000);
    if (!prompt) return res.status(400).json({ error: "Please enter a story prompt." });

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key
      },
      body: JSON.stringify({
        model: "gemini-3.8-flash",
        store: false,
        input: SYSTEM + "\\n\\nUSER STORY REQUEST:\\n" + prompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: TIMELINE_SCHEMA
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      const message = data.error && data.error.message
        ? data.error.message
        : "Gemini request failed with HTTP " + response.status;
      return res.status(response.status >= 500 ? 502 : response.status).json({ error: message });
    }

    const outputText = data.output_text ||
      (Array.isArray(data.steps)
        ? data.steps.filter(step => step.type === "model_output")
            .flatMap(step => step.content || [])
            .filter(item => item.type === "text")
            .map(item => item.text)
            .join("\\n")
        : "");

    if (!outputText) {
      return res.status(502).json({ error: "Gemini returned no story text. Please try again." });
    }

    let timeline;
    try {
      timeline = JSON.parse(outputText);
    } catch {
      return res.status(502).json({ error: "Gemini returned invalid JSON. Please try generating again." });
    }

    if (!timeline || !Array.isArray(timeline.panels) || timeline.panels.length === 0) {
      return res.status(502).json({ error: "Gemini's response did not contain a usable animation timeline." });
    }

    return res.status(200).json({ timeline });
  } catch (error) {
    return res.status(500).json({ error: error && error.message ? error.message : "Unexpected server error." });
  }
};
