import { createSign } from "node:crypto";
import { requiredEnvironment } from "./config.mjs";

const TOKEN_SKEW_SECONDS = 60;
let cachedToken;

function base64Url(value) {
  return Buffer.from(value)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function readCredentials() {
  let credentials;
  try {
    credentials = JSON.parse(requiredEnvironment("GOOGLE_SERVICE_ACCOUNT_JSON"));
  } catch (error) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not valid service-account JSON", {
      cause: error,
    });
  }

  if (!credentials.client_email || !credentials.private_key) {
    throw new Error("Service-account JSON is missing client_email or private_key");
  }

  return credentials;
}

export async function getGoogleAccessToken(scopes) {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - TOKEN_SKEW_SECONDS > now) {
    return cachedToken.value;
  }

  const credentials = readCredentials();
  const tokenUri = credentials.token_uri || "https://oauth2.googleapis.com/token";
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: credentials.client_email,
      scope: scopes.join(" "),
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }),
  );
  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = signer
    .sign(credentials.private_key, "base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

  const response = await fetch(tokenUri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });

  if (!response.ok) {
    throw new Error(`Google authentication failed (${response.status}): ${await response.text()}`);
  }

  const body = await response.json();
  cachedToken = {
    value: body.access_token,
    expiresAt: now + Number(body.expires_in || 3600),
  };
  return cachedToken.value;
}

export async function googleFetch(url, options = {}, scopes = []) {
  const token = await getGoogleAccessToken(scopes);
  const headers = new Headers(options.headers || {});
  headers.set("authorization", `Bearer ${token}`);
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    throw new Error(`Google API request failed (${response.status}): ${await response.text()}`);
  }
  return response;
}
