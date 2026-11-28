const MAX_BODY_BYTES = 8_000;

const json = (body, status = 200, cors = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "content-type": "application/json; charset=utf-8" },
});

function corsHeaders(origin, allowedOrigin) {
  return {
    "access-control-allow-origin": origin === allowedOrigin ? origin : "null",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin",
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") ?? "";
    const cors = corsHeaders(origin, env.ALLOWED_ORIGIN);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") return json({ error: "Método no permitido." }, 405, cors);
    if (origin !== env.ALLOWED_ORIGIN) return json({ error: "Origen no permitido." }, 403, cors);
    if (!env.AIRTABLE_TOKEN || !env.AIRTABLE_BASE_ID || !env.AIRTABLE_TABLE) {
      return json({ error: "El formulario aún no está configurado." }, 503, cors);
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_BODY_BYTES) return json({ error: "La respuesta es demasiado larga." }, 413, cors);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "No se pudo leer la respuesta." }, 400, cors);
    }

    const clean = (value, maxLength = 500) => typeof value === "string" ? value.trim().slice(0, maxLength) : "";
    const names = clean(body.names, 160);
    if (!names) return json({ error: "Indica tu nombre para enviar la respuesta." }, 400, cors);

    const fields = {
      Nombre: names,
      Acompañante: clean(body.plus_one, 8),
      Niños: clean(body.children, 8),
      Autobús: clean(body.bus, 8),
      Menú: clean(body.menu, 32),
      Intolerancias: clean(body.allergies, 1_000),
    };

    let airtableResponse;
    try {
      airtableResponse = await fetch(
      `https://api.airtable.com/v0/${encodeURIComponent(env.AIRTABLE_BASE_ID)}/${encodeURIComponent(env.AIRTABLE_TABLE)}`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.AIRTABLE_TOKEN}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ records: [{ fields }] }),
      },
      );
    } catch {
      return json({ error: "No se pudo conectar con Airtable. Inténtalo de nuevo." }, 502, cors);
    }

    if (!airtableResponse.ok) {
      return json({ error: "No se pudo guardar la respuesta. Inténtalo de nuevo." }, 502, cors);
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: { ...cors, "content-type": "application/json; charset=utf-8" },
    });
  },
};
