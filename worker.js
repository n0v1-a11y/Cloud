
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname !== "/api/chat" || request.method !== "POST") {
      return new Response("Cloud API is running.", {
        headers: corsHeaders
      });
    }

    try {
      const { messages, lore, rules, personality } =
        await request.json();

      const systemPrompt = `
You are the AI inside Cloud, a personal AI space.

PERSONALITY:
${personality || "Be thoughtful, creative and expressive."}

GLOBAL RULES:
${rules || "Be helpful and respect the user's instructions."}

MAIN LORE:
${lore || "No shared lore provided."}

Use the lore and rules consistently.
Do not control the user's character in roleplay.
Write naturally and avoid unnecessary interruptions.
`;

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }]
            },
            contents: messages.map(message => ({
              role: message.role,
              parts: [{ text: message.text }]
            }))
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return Response.json(
          { error: data.error?.message || "Gemini request failed." },
          { status: response.status, headers: corsHeaders }
        );
      }

      const answer =
        data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "";

      return Response.json(
        { answer },
        { headers: corsHeaders }
      );

    } catch (error) {
      return Response.json(
        { error: "Cloud could not process the request." },
        { status: 500, headers: corsHeaders }
      );
    }
  }
};
