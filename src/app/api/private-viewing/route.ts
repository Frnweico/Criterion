export const runtime = "nodejs";

const BREVO_CONTACTS_URL = "https://api.brevo.com/v3/contacts";
const BREVO_NOTES_URL = "https://api.brevo.com/v3/crm/notes";
const DEFAULT_PRIVATE_VIEWING_LIST_ID = 5;

type PrivateViewingPayload = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  buyerLocation?: unknown;
  preferredTime?: unknown;
  purchaseTimeline?: unknown;
  question?: unknown;
};

function jsonResponse(body: Record<string, boolean | string>, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function boundedString(value: unknown, maxLength = 500) {
  return stringValue(value).slice(0, maxLength);
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normaliseWhatsAppNumber(value: string) {
  const compact = value.replace(/[\s().-]/g, "");

  if (/^\+\d{7,15}$/.test(compact)) return compact;
  if (/^00\d{7,15}$/.test(compact)) return `+${compact.slice(2)}`;
  if (/^0\d{10}$/.test(compact)) return `+234${compact.slice(1)}`;

  return "";
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return jsonResponse({ error: "Invalid request origin." }, 403);
  }

  let payload: PrivateViewingPayload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  const name = stringValue(payload.name);
  const email = stringValue(payload.email).toLowerCase();
  const phone = normaliseWhatsAppNumber(stringValue(payload.phone));
  const buyerLocation = boundedString(payload.buyerLocation, 160);
  const preferredTime = boundedString(payload.preferredTime, 160);
  const purchaseTimeline = boundedString(payload.purchaseTimeline, 80);
  const question = boundedString(payload.question);

  if (!name || !isValidEmail(email) || !phone) {
    return jsonResponse(
      { error: "Complete your name, email address, and WhatsApp number." },
      400,
    );
  }

  const apiKey = process.env.BREVO_API_KEY;
  const listId = Number(
    process.env.BREVO_PRIVATE_VIEWING_LIST_ID ?? DEFAULT_PRIVATE_VIEWING_LIST_ID,
  );
  if (!apiKey || !Number.isInteger(listId) || listId <= 0) {
    return jsonResponse({ error: "Private viewing requests are unavailable." }, 503);
  }

  const [firstName, ...lastName] = name.split(/\s+/);

  try {
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "api-key": apiKey,
    };
    const response = await fetch(BREVO_CONTACTS_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email,
        listIds: [listId],
        updateEnabled: true,
        attributes: {
          FIRSTNAME: firstName,
          LASTNAME: lastName.join(" "),
          WHATSAPP: phone,
        },
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return jsonResponse({ error: "We could not receive your request just now." }, 502);
    }

    const viewingDetails = [
      buyerLocation && `Buyer location: ${buyerLocation}`,
      preferredTime && `Preferred day and time: ${preferredTime}`,
      purchaseTimeline && `Purchase timeline: ${purchaseTimeline}`,
      question && `Question: ${question}`,
    ].filter(Boolean);

    if (viewingDetails.length) {
      const contactResponse = await fetch(
        `${BREVO_CONTACTS_URL}/${encodeURIComponent(email)}`,
        { headers, cache: "no-store" },
      );
      if (!contactResponse.ok) {
        return jsonResponse({ error: "We could not receive your request just now." }, 502);
      }

      const contact = (await contactResponse.json()) as { id?: unknown };
      const contactId = Number(contact.id);
      if (!Number.isInteger(contactId) || contactId <= 0) {
        return jsonResponse({ error: "We could not receive your request just now." }, 502);
      }

      const noteResponse = await fetch(BREVO_NOTES_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({
          contactIds: [contactId],
          text: ["Private viewing request · The Midtown Terraces", ...viewingDetails].join("\n"),
        }),
        cache: "no-store",
      });
      if (!noteResponse.ok) {
        return jsonResponse({ error: "We could not receive your request just now." }, 502);
      }
    }
  } catch {
    return jsonResponse({ error: "We could not receive your request just now." }, 502);
  }

  return jsonResponse({ success: true });
}
