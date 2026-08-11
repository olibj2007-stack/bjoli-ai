export async function onRequestPost(context) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  try {
    const body = await context.request.json();

    const type = String(body?.type || "idea").slice(0, 20);
    const prompt = String(body?.prompt || "").trim().slice(0, 6000);

    if (!prompt) {
      return new Response(
        JSON.stringify({ error: "Please enter a prompt." }),
        { status: 400, headers }
      );
    }

    if (!context.env.GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({
          error: "BJOLI AI is not configured yet. The administrator must add GEMINI_API_KEY in Cloudflare."
        }),
        { status: 500, headers }
      );
    }

    const instructions = {
      poem: `
Write an original, beautiful poem based on the user's request.
Make it emotional, vivid and creative.
Do not explain the process.
Output only the poem.
`,

      story: `
Write an original engaging story based on the user's request.
Give it a strong title, interesting characters,
a clear beginning, middle and ending.
Make it enjoyable and original.
`,

      video: `
Create a complete video-production package from the user's request.

Include:

1. VIDEO TITLE
2. HOOK
3. SCENE-BY-SCENE VISUAL PROMPTS
4. NARRATION
5. ON-SCREEN TEXT
6. MUSIC AND SOUND EFFECT IDEAS
7. ENDING

Make it suitable for YouTube, TikTok, Instagram Reels
and Facebook.

Do not claim that an MP4 video has been generated.
`,

      idea: `
Develop the user's idea into a complete creative project.

Include:

TITLE
CONCEPT
TARGET AUDIENCE
STRUCTURE
CONTENT PLAN
NEXT STEPS

Make the answer practical and creative.
`
    };

    const instruction =
      instructions[type] || instructions.idea;

    const finalPrompt = `
You are BJOLI AI, an AI creative assistant.

Creator:
BJOLI

Creator Code:
BJOLI

${instruction}

USER REQUEST:

${prompt}
`;

    const apiURL =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    const response = await fetch(apiURL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": context.env.GEMINI_API_KEY
      },

      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: finalPrompt
              }
            ]
          }
        ],

        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 3000
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          error:
            data?.error?.message ||
            "The AI request failed."
        }),
        {
          status: response.status,
          headers
        }
      );
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!text) {
      return new Response(
        JSON.stringify({
          error: "The AI returned an empty response."
        }),
        {
          status: 502,
          headers
        }
      );
    }

    return new Response(
      JSON.stringify({
        text: text
      }),
      {
        status: 200,
        headers
      }
    );

  } catch (error) {

    return new Response(
      JSON.stringify({
        error:
          "BJOLI AI server error. Please try again."
      }),
      {
        status: 500,
        headers
      }
    );
  }
}


export async function onRequestOptions() {

  return new Response(null, {
    status: 204,

    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS"
    }
  });

    }
