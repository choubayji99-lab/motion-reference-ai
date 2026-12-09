
const KLING_API = "https://api-singapore.klingai.com";

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        error: "POST method required"
      })
    };
  }

  const apiKey = process.env.KLING_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "KLING_API_KEY missing in Netlify"
      })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const {
      prompt,
      imageUrl,
      videoUrl
    } = body;

    if (!prompt || !imageUrl || !videoUrl) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "Prompt, imageUrl and videoUrl are required"
        })
      };
    }

    // Validate media URLs
    for (const url of [imageUrl, videoUrl]) {
      const parsed = new URL(url);

      if (parsed.protocol !== "https:") {
        throw new Error("Only HTTPS media URLs are allowed");
      }
    }

    // Kling Motion Control 3.0 request
    const requestBody = {
      contents: [
        {
          type: "prompt",
          text: prompt
        },
        {
          type: "image",
          url: imageUrl
        },
        {
          type: "video",
          url: videoUrl
        }
      ],
      settings: {
        character_orientation: "video",
        resolution: "1080p",
        audio: "original"
      }
    };

    const response = await fetch(
      `${KLING_API}/motion-control/kling-3.0`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: "Kling API Error",
          details: result
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(result)
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: error.message
      })
    };
  }
};
