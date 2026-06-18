import https from "https";

export const runtime = "nodejs";

const API_URL = "https://reps-saxophone-bootleg.ngrok-free.dev";

function requestApi(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_URL);

    const req = https.request(
      url,
      {
        method: options.method || "GET",
        headers: options.headers || {},
        rejectUnauthorized: false,
      },
      (res) => {
        let body = "";

        res.on("data", (chunk) => {
          body += chunk;
        });

        res.on("end", () => {
          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body,
          });
        });
      },
    );

    req.on("error", reject);

    if (options.body) {
      req.write(options.body);
    }

    req.end();
  });
}

export async function PATCH(request, context) {
  try {
    const { user_id } = await context.params;
    const authorization = request.headers.get("authorization");
    const body = await request.text();

    const result = await requestApi(`/users/${user_id}`, {
      method: "PATCH",
      headers: {
        Authorization: authorization || "",
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
        "ngrok-skip-browser-warning": "true",
      },
      body,
    });

    return new Response(result.body, {
      status: result.status,
      headers: {
        "Content-Type": result.headers["content-type"] || "application/json",
      },
    });
  } catch (error) {
    return Response.json(
      {
        detail: "Kullanıcı güncellenemedi.",
        error: error.message,
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request, context) {
  try {
    const { user_id } = await context.params;
    const authorization = request.headers.get("authorization");

    const result = await requestApi(`/users/${user_id}`, {
      method: "DELETE",
      headers: {
        Authorization: authorization || "",
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (result.status === 204) {
      return new Response(null, { status: 204 });
    }

    return new Response(result.body, {
      status: result.status,
      headers: {
        "Content-Type": result.headers["content-type"] || "application/json",
      },
    });
  } catch (error) {
    return Response.json(
      {
        detail: "Kullanıcı silinemedi.",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
