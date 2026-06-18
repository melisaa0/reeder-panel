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

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const authorization = request.headers.get("authorization");

    const queryString = searchParams.toString();
    const path = queryString ? `/items?${queryString}` : "/items";

    const result = await requestApi(path, {
      method: "GET",
      headers: {
        Authorization: authorization || "",
        "ngrok-skip-browser-warning": "true",
      },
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
        detail: "Ürün listesi alınamadı.",
        error: error.message,
      },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const authorization = request.headers.get("authorization");
    const body = await request.text();

    const result = await requestApi("/items", {
      method: "POST",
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
        detail: "Ürün oluşturulamadı.",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
