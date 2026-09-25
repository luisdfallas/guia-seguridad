import type { Config, Context } from "@netlify/functions";

// Proxy para Azure Speech (texto a voz). La clave de Azure vive solo en las
// variables de entorno de Netlify y nunca llega al navegador.
//
// Variables de entorno:
//   AZURE_SPEECH_KEY     (obligatoria) clave del recurso de Speech
//   AZURE_SPEECH_REGION  (obligatoria) región, p. ej. "eastus"
//   ALLOWED_ORIGIN       (opcional) origen permitido para CORS; "*" por defecto
//   DEFAULT_VOICE        (opcional) voz por defecto; "es-CR-MariaNeural"

const MAX_TEXT_LENGTH = 5000;
const DEFAULT_FORMAT = "audio-24khz-48kbitrate-mono-mp3";

const corsHeaders = () => ({
  "Access-Control-Allow-Origin": Netlify.env.get("ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export default async (req: Request, context: Context) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const key = Netlify.env.get("AZURE_SPEECH_KEY");
  const region = Netlify.env.get("AZURE_SPEECH_REGION");
  if (!key || !region) {
    return json({ error: "Faltan AZURE_SPEECH_KEY o AZURE_SPEECH_REGION en Netlify" }, 500);
  }

  const url = new URL(req.url);

  // GET /api/voices → lista de voces disponibles (filtrable con ?locale=es-CR)
  if (url.pathname.endsWith("/voices")) {
    if (req.method !== "GET") return json({ error: "Método no permitido" }, 405);
    const res = await fetch(
      `https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
      { headers: { "Ocp-Apim-Subscription-Key": key } },
    );
    if (!res.ok) return json({ error: "Azure respondió con error", status: res.status }, 502);
    let voices = (await res.json()) as Array<{ Locale: string }>;
    const locale = url.searchParams.get("locale");
    if (locale) voices = voices.filter((v) => v.Locale.toLowerCase().startsWith(locale.toLowerCase()));
    return json(voices);
  }

  // POST /api/tts  { text, voice?, rate?, pitch?, format? } → audio
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body: { text?: string; voice?: string; rate?: string; pitch?: string; format?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "El cuerpo debe ser JSON" }, 400);
  }

  const text = (body.text ?? "").trim();
  if (!text) return json({ error: "Falta 'text'" }, 400);
  if (text.length > MAX_TEXT_LENGTH) {
    return json({ error: `El texto supera ${MAX_TEXT_LENGTH} caracteres; divídelo en partes` }, 413);
  }

  const voice = body.voice || Netlify.env.get("DEFAULT_VOICE") || "es-CR-MariaNeural";
  if (!/^[a-zA-Z]{2,3}-[a-zA-Z0-9]{2,4}(-[A-Za-z0-9]+)+$/.test(voice)) {
    return json({ error: "Voz inválida" }, 400);
  }
  const lang = voice.split("-").slice(0, 2).join("-");
  const rate = escapeXml(body.rate || "0%");
  const pitch = escapeXml(body.pitch || "0%");
  const format = body.format || DEFAULT_FORMAT;
  if (!/^[a-z0-9-]+$/.test(format)) return json({ error: "Formato inválido" }, 400);

  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}">` +
    `<voice name="${voice}"><prosody rate="${rate}" pitch="${pitch}">${escapeXml(text)}</prosody></voice>` +
    `</speak>`;

  const azure = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": format,
      "User-Agent": "audiolibro-azure-proxy",
    },
    body: ssml,
  });

  if (!azure.ok) {
    const detail = await azure.text();
    console.error("Azure TTS error", azure.status, detail);
    return json({ error: "Azure respondió con error", status: azure.status, detail }, 502);
  }

  return new Response(azure.body, {
    status: 200,
    headers: {
      "Content-Type": azure.headers.get("Content-Type") || "audio/mpeg",
      "Cache-Control": "no-store",
      ...corsHeaders(),
    },
  });
};

export const config: Config = {
  path: ["/api/tts", "/api/voices"],
};
