
const KLING_API = "https://api-singapore.klingai.com";

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  const reply = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return reply(405, {
      error: "POST method required"
    });
  }

  const apiKey = process.env.KLING_API_KEY;

  if (!apiKey) {
    return reply(500, {
      error: "KLING_API_KEY missing in Netlify"
    });
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const {
      action,
      prompt,
      imageUrl,
      videoUrl,
      taskId
    } = body;

    // CREATE TASK
    if (action === "create") {

      if (!prompt || !imageUrl || !videoUrl) {
        return reply(400, {
          error: "Prompt, imageUrl and videoUrl are required"
        });
      }

      for (const url of [imageUrl, videoUrl]) {
        const parsed = new URL(url);

        if (parsed.protocol !== "https:") {
          throw new Error("HTTPS URLs required");
        }
      }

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
        return reply(response.status, {
          error: "Kling Create Task Failed",
          details: result
        });
      }

      const id =
        result.data?.id ||
        result.data?.task_id ||
        result.task_id;

      if (!id) {
        return reply(502, {
          error: "Kling did not return a task ID",
          details: result
        });
      }

      return reply(200, {
        task_id: id,
        data: result.data
      });
    }

    // CHECK TASK STATUS
    if (action === "status") {

      if (!taskId) {
        return reply(400, {
          error: "taskId is required"
        });
      }

      const response = await fetch(
        `${KLING_API}/tasks?task_ids=${encodeURIComponent(taskId)}`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        return reply(response.status, {
          error: "Kling Status Check Failed",
          details: result
        });
      }

      const task = Array.isArray(result.data)
        ? result.data[0]
        : result.data;

      if (!task) {
        return reply(502, {
          error: "Task information not found",
          details: result
        });
      }

      return reply(200, {
        data: task
      });
    }

    return reply(400, {
      error: "Invalid action. Use create or status."
    });

  } catch (error) {
    return reply(500, {
      error: error.message
    });
  }
};
