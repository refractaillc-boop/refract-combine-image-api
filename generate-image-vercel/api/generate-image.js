export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, x-client-info, apikey, content-type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { OPENAI_API_KEY } = process.env;
  const { image1, image2, prompt } = req.body;

  if (!OPENAI_API_KEY) return res.status(500).json({ error: "Missing OpenAI API key" });
  if (!image1 || !image2 || !prompt) return res.status(400).json({ error: "Missing required fields" });

  try {
    const body = {
      model: "gpt-4o",
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            { type: "input_image", image_url: `data:image/jpeg;base64,${image1}` },
            { type: "input_image", image_url: `data:image/jpeg;base64,${image2}` }
          ]
        }
      ],
      tools: [
        { type: "image_generation", quality: "high", input_fidelity: "high" }
      ]
    };

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(500).json({ error: `OpenAI error: ${errorText}` });
    }

    const data = await response.json();
    const imageData = data.output?.find(item => item.type === "image_generation_call")?.result;

    if (!imageData) {
      return res.status(500).json({ error: "No image returned from OpenAI" });
    }

    return res.status(200).json({ imageData, success: true, type: "base64" });

  } catch (error) {
    return res.status(500).json({ error: error.message || "Unknown error" });
  }
}
