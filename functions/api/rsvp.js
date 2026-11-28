const MAX_BODY_BYTES = 8_000;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8" },
});

export async function onRequestPost({ request, env }) {
  if (!env.AIRTABLE_TOKEN || !env.AIRTABLE_BASE_ID) {
    return json({ error: "El formulario aún no está configurado." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return json({ error: "La respuesta es demasiado larga." }, 413);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "No se pudo leer la respuesta." }, 400);
  }

  const clean = (value, maxLength = 500) => typeof value === "string" ? value.trim().slice(0, maxLength) : "";
  const names = clean(body.names, 160);
  if (!names) return json({ error: "Indica tu nombre para enviar la respuesta." }, 400);

  const fields = {
    Nombre: names,
    Acompañante: clean(body.plus_one, 8) || "no",
    Niños: clean(body.children, 8) || "no",
    Autobús: clean(body.bus, 8) || "no",
    Menú: clean(body.menu, 32) || "convencional",
    Intolerancias: clean(body.allergies, 1_000),
  };

  let response;
  try {
    response = await fetch(
      `https://api.airtable.com/v0/${encodeURIComponent(env.AIRTABLE_BASE_ID)}/${encodeURIComponent(env.AIRTABLE_TABLE || "Respuestas")}`,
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
    return json({ error: "No se pudo conectar con Airtable. Inténtalo de nuevo." }, 502);
  }

  if (!response.ok) return json({ error: "No se pudo guardar la respuesta. Inténtalo de nuevo." }, 502);
  return json({ ok: true }, 201);
}
