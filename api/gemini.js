const SYS = `You are a story director for a minimalist 2D animation engine. Return ONLY JSON:
{"title":str,"duration":sec(10-20),"outro":{"t":sec,"text":str},
"panels":[1-3 items {"labels":[[t,str]],"counter":{"name":str,"keys":[[t,num]]} or null,"sky":[[t,0..1]],
"chars":[{"t":sec,"x":0..1,"pose":"stand|cross|armUp|bow|reach"}]}]}
Rules: characters walk automatically when x changes between keys. sky 0=sunset, 1=night.
Text in CAPS and short. Panels show different people in the same event. Start with a hook, end with a one-line takeaway.`;

module.exports = async (req, res) => {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(500).json({ error: 'Missing GEMINI_API_KEY' });
    const prompt = String((req.body && req.body.prompt) || '').slice(0, 2000);
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYS }] },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );
    const d = await r.json();
    const text = d.candidates && d.candidates[0] && d.candidates[0].content.parts[0].text;
    if (!text) return res.status(502).json({ error: (d.error && d.error.message) || 'No response' });
    res.status(200).json({ timeline: JSON.parse(text) });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};