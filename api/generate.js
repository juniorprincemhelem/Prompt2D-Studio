const SYSTEM_INSTRUCTION = `You are a creative director for a simple 2D animation renderer. Convert the user's idea into one clear, charming scene plan. Return ONLY valid JSON, no markdown.

Schema:
{
  "description": "one short sentence describing the scene",
  "duration": 6,
  "background": "#RRGGBB",
  "groundColor": "#RRGGBB",
  "objects": [
    {
      "type": "person|tree|house|star|car|butterfly|cloud|sun|flower|box|circle",
      "x": 400,
      "y": 250,
      "size": 70,
      "color": "#RRGGBB",
      "motion": "float|walk|bounce|left-to-right|right-to-left|spin|pulse|still"
    }
  ]
}

Rules:
- Use 3 to 8 objects, with positions on an 800 by 450 canvas.
- x must be between 40 and 760. y must be between 45 and 410. size must be between 20 and 150.
- Choose a harmonious background and ground color.
- Give the main subject a motion that fits the story. Use still for background objects.
- Keep the scene visually readable, with the main subject near the center.
- Do not include text, letters, logos, or photorealistic descriptions.
- Make a beginning-to-end visual moment that can loop naturally.
- Return JSON only.`;

function extractJson(text) {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("The AI response wasn't valid scene JSON.");
  return JSON.parse(cleaned.slice(start, end + 1));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST for animation generation." });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Gemini isn't connected yet. Add GEMINI_API_KEY in your Vercel project environment variables." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) return res.status(400).json({ error: "Please enter an animation prompt." });
    if (prompt.length > 1200) return res.status(400).json({ error: "Keep your prompt under 1,200 characters." });

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.7, maxOutputTokens: 1800 }
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      const message = data?.error?.message || "Gemini request failed.";
      return res.status(upstream.status >= 500 ? 502 : upstream.status).json({ error: message });
    }
    const output = data?.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("");
    if (!output) return res.status(502).json({ error: "Gemini returned an empty scene. Please try again." });
    const scene = extractJson(output);
    if (!Array.isArray(scene.objects)) throw new Error("The generated scene is missing its objects.");
    return res.status(200).json({ scene });
  } catch (error) {
    console.error("Prompt2D generation error:", error.message);
    return res.status(500).json({ error: error.message || "Unexpected server error." });
  }
};
