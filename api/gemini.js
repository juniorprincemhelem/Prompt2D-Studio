const SYSTEM = `You are a story director for a minimalist 2D animation engine.
Return one valid JSON object only. No markdown fences.
Required structure:
{
  "title": "SHORT TITLE IN CAPS",
  "duration": 13,
  "outro": { "t": 10, "text": "SHORT FINAL CAPTION" },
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
- duration: 10 to 20 seconds.
- panels: 1 to 3 items.
- Every panel needs labels, counter, sky, and chars.
- counter may be null.
- sky values: 0 means sunset/daylight; 1 means night.
- Character x values: 0 to 1. Changing x animates walking.
- Allowed poses: stand, cross, armUp, bow, reach.
- Include enough keyframes to show the requested action.
- Make panels different perspectives of the same event.
- Keep labels and captions short, uppercase, and readable.
- Adapt the story to the simple room-and-character animation engine.`;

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
          counter: { type: "object" },
          sky: { type: "array", items: { type: "array" } },
          chars: {
            type: "array",
            items: {
              type: "object",
              properties: {
                t: { type: "number" },
                x: { type: "number" },
                pose: { type: "string" }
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
    if (!key) {
      return res.status(500).json({ error: "Missing GEMINI_API_KEY in Vercel environment variables." });
    }

    const prompt = String((req.body && req.body.prompt) || "").trim().slice(0, 4000);
    if (!prompt) {
      return res.status(400).json({ error: "Please enter a story prompt." });
    }

    const requestBody = {
      model: "gemini-3.8-flash",
      input: SYSTEM + "\n\nUSER STORY REQUEST:\n" + prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: TIMELINE_SCHEMA
      },
      store: false,
      stream: false
    };

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key
      },
      body: JSON.stringify(requestBody)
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
        ? data.steps
            .filter(step => step.type === "model_output")
            .flatMap(step => step.content || [])
            .filter(item => item.type === "text")
            .map(item => item.text)
            .join("\n")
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
    return res.status(500).json({
      error: error && error.message ? error.message : "Unexpected server error."
    });
  }
};
