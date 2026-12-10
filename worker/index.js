const SESSION_COOKIE = "rz_session";
const SESSION_HOURS = 8;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_ROLES = ["Buyer", "Seller", "Broker"];
const ALLOWED_OFFER_TYPES = ["Seller Offer", "Buyer Request"];

const ALLOWED_PRODUCTS = [
  "Crude Oil",
  "EN590 10 PPM",
  "Diesel Gasoil",
  "Jet A-1",
  "LPG",
  "Fuel Oil",
  "Granular Sulphur",
  "Bitumen",
  "Other"
];

const FILE_TYPES = {
  "application/pdf": {
    extension: "pdf",
    prefix: [0x25, 0x50, 0x44, 0x46, 0x2d]
  },
  "image/jpeg": {
    extension: "jpg",
    prefix: [0xff, 0xd8, 0xff]
  },
  "image/png": {
    extension: "png",
    prefix: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  },
  "image/webp": {
    extension: "webp",
    prefix: [0x52, 0x49, 0x46, 0x46]
  }
};


function json(data, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });

  for (const [key, value] of Object.entries(extraHeaders)) {
    headers.set(key, value);
  }

  return new Response(JSON.stringify(data), {
    status,
    headers
  });
}


function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

async function sha256(value) {
  const data = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return toBase64(new Uint8Array(hash));
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 310000,
      hash: "SHA-256"
    },
    key,
    256
  );

  return toBase64(new Uint8Array(bits));
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;

  let result = 0;

  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

function getCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";

  const item = cookie
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith(name + "="));

  return item ? item.substring(name.length + 1) : null;
}

function sessionCookie(token, maxAge) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function expiredCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function getUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);

  if (!token) return null;

  const tokenHash = await sha256(token);

  const result = await env.DB.prepare(`
    SELECT
      users.id,
      users.user_code,
      users.full_name,
      users.company,
      users.account_role,
      users.country,
      users.email,
      users.whatsapp
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
      AND sessions.expires_at > ?
    LIMIT 1
  `).bind(
    tokenHash,
    new Date().toISOString()
  ).first();

  return result || null;
}

async function createSession(userId, env) {
  const token = toBase64(randomBytes(32));
  const tokenHash = await sha256(token);

  const expiresAt = new Date(
    Date.now() + SESSION_HOURS * 60 * 60 * 1000
  ).toISOString();

  await env.DB.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (?, ?, ?)
  `).bind(
    tokenHash,
    userId,
    expiresAt
  ).run();

  return token;
}

function publicUser(user) {
  return {
    user_id: user.user_code,
    full_name: user.full_name,
    company: user.company,
    role: user.account_role,
    country: user.country
  };
}

function normalizeText(value, maxLength = 200) {
  return String(value || "").trim().slice(0, maxLength);
}

async function generateUserCode(role, env) {
  const prefixes = {
    Seller: "A",
    Buyer: "B",
    Broker: "C"
  };

  const prefix = prefixes[role];

  if (!prefix) throw new Error("Invalid account role");

  for (let attempt = 0; attempt < 100; attempt++) {
    const number = crypto.getRandomValues(
      new Uint16Array(1)
    )[0] % 10000;

    const code = prefix + String(number).padStart(4, "0");

    const existing = await env.DB.prepare(`
      SELECT id FROM users WHERE user_code = ? LIMIT 1
    `).bind(code).first();

    if (!existing) return code;
  }

  throw new Error("Unable to generate a unique user ID");
}

async function register(request, env) {
  const data = await request.json();

  const fullName = normalizeText(data.full_name, 150);
  const company = normalizeText(data.company, 150);
  const role = normalizeText(data.role, 20);
  const country = normalizeText(data.country, 100);
  const email = normalizeText(data.email, 254).toLowerCase();
  const whatsapp = normalizeText(data.whatsapp, 40);
  const password = String(data.password || "");

  if (
    !fullName ||
    !ALLOWED_ROLES.includes(role) ||
    !country ||
    !email ||
    !whatsapp ||
    password.length < 12 ||
    password.length > 128
  ) {
    return json({
      error: "Complete all required fields. Password must contain at least 12 characters."
    }, 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Enter a valid business email." }, 400);
  }

  const existing = await env.DB.prepare(`
    SELECT id FROM users WHERE email = ? LIMIT 1
  `).bind(email).first();

  if (existing) {
    return json({ error: "This email is already registered." }, 409);
  }

  const userCode = await generateUserCode(role, env);
  const salt = randomBytes(16);
  const passwordHash = await hashPassword(password, salt);

  try {
    const result = await env.DB.prepare(`
      INSERT INTO users (
        user_code,
        full_name,
        company,
        account_role,
        country,
        email,
        whatsapp,
        password_hash,
        password_salt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      userCode,
      fullName,
      company,
      role,
      country,
      email,
      whatsapp,
      passwordHash,
      toBase64(salt)
    ).run();

    const token = await createSession(
      result.meta.last_row_id,
      env
    );

    return json({
      success: true,
      message: "Registration completed.",
      user_id: userCode
    }, 201, {
      "Set-Cookie": sessionCookie(
        token,
        SESSION_HOURS * 3600
      )
    });

  } catch (error) {
    return json({
      error: "Registration could not be completed. Please try again."
    }, 500);
  }
}

async function login(request, env) {
  const data = await request.json();

  const userCode = normalizeText(data.user_id, 20).toUpperCase();
  const password = String(data.password || "");

  if (!userCode || !password || password.length > 128) {
    return json({ error: "Enter your User ID and password." }, 400);
  }

  const user = await env.DB.prepare(`
    SELECT id, user_code, password_hash, password_salt
    FROM users
    WHERE user_code = ?
    LIMIT 1
  `).bind(userCode).first();

  if (!user) {
    return json({ error: "Invalid User ID or password." }, 401);
  }

  const salt = fromBase64(user.password_salt);
  const calculatedHash = await hashPassword(password, salt);

  if (!safeEqual(calculatedHash, user.password_hash)) {
    return json({ error: "Invalid User ID or password." }, 401);
  }

  const token = await createSession(user.id, env);

  return json({
    success: true,
    message: "Login successful."
  }, 200, {
    "Set-Cookie": sessionCookie(
      token,
      SESSION_HOURS * 3600
    )
  });
}

async function logout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);

  if (token) {
    const tokenHash = await sha256(token);

    await env.DB.prepare(`
      DELETE FROM sessions WHERE token_hash = ?
    `).bind(tokenHash).run();
  }

  return new Response(JSON.stringify({
    success: true
  }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Set-Cookie": expiredCookie()
    }
  });
}

function fileMatches(bytes, type) {
  const info = FILE_TYPES[type];

  if (!info || bytes.length < info.prefix.length) return false;

  for (let i = 0; i < info.prefix.length; i++) {
    if (bytes[i] !== info.prefix[i]) return false;
  }

  if (type === "image/webp") {
    return (
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
  }

  return true;
}

async function validateAttachment(file) {
  if (!file || file.size === 0) return null;

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Attachment size must not exceed 10 MB.");
  }

  const type = String(file.type || "").toLowerCase();

  if (!FILE_TYPES[type]) {
    throw new Error("Only PDF, JPG, JPEG, PNG and WEBP files are allowed.");
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (!fileMatches(bytes, type)) {
    throw new Error("The file content does not match its declared file type.");
  }

  return {
    bytes,
    type,
    extension: FILE_TYPES[type].extension,
    size: file.size,
    filename: normalizeText(file.name, 180)
  };
}

async function createOffer(request, env, user) {
  const form = await request.formData();

  const offerType = normalizeText(form.get("offer_type"), 30);
  const product = normalizeText(form.get("product_name"), 150);
  const quantity = normalizeText(form.get("quantity"), 100);
  const price = normalizeText(form.get("price"), 100);
  const location = normalizeText(form.get("delivery_location"), 200);
  const accepted = form.get("terms_accepted") === "true";
  const file = form.get("attachment");

  if (
    !ALLOWED_OFFER_TYPES.includes(offerType) ||
    !ALLOWED_PRODUCTS.includes(product) ||
    !quantity ||
    !location ||
    !accepted
  ) {
    return json({
      error: "Please complete the required offer fields and accept the terms."
    }, 400);
  }

  if (file && typeof file.arrayBuffer !== "function") {
    return json({ error: "Invalid attachment." }, 400);
  }

  let attachment = null;

  try {
    attachment = await validateAttachment(file);
  } catch (error) {
    return json({ error: error.message }, 400);
  }

  if (attachment && !env.PROCEDURES) {
    return json({
      error: "Private document storage is not connected yet. Please try again later."
    }, 503);
  }

  let objectKey = null;

  try {
    if (attachment) {
      objectKey =
        "offers/" +
        crypto.randomUUID() +
        "." +
        attachment.extension;

      await env.PROCEDURES.put(
        objectKey,
        attachment.bytes,
        {
          httpMetadata: {
            contentType: attachment.type,
            cacheControl: "private, no-store"
          },
          customMetadata: {
            originalFilename: attachment.filename,
            uploadedBy: user.user_code
          }
        }
      );
    }

    const result = await env.DB.prepare(`
      INSERT INTO offers (
        role,
        offer_type,
        product_name,
        quantity,
        price,
        delivery_location,
        procedure_key,
        procedure_filename,
        procedure_size,
        procedure_uploaded_at,
        user_id,
        terms_accepted,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'published')
    `).bind(
      user.account_role,
      offerType,
      product,
      quantity,
      price || null,
      location,
      objectKey,
      attachment ? attachment.filename : null,
      attachment ? attachment.size : null,
      attachment ? new Date().toISOString() : null,
      user.id
    ).run();

    return json({
      success: true,
      message: "Offer submitted successfully.",
      offer_id: result.meta.last_row_id
    }, 201);

  } catch (error) {
    if (objectKey && env.PROCEDURES) {
      await env.PROCEDURES.delete(objectKey).catch(() => {});
    }

    return json({
      error: "Unable to submit the offer. Please try again."
    }, 500);
  }
}

async function getPublicOffers(env) {
  try {
    const { results } = await env.DB.prepare(`
      SELECT
        id,
        COALESCE(
          offer_type,
          CASE
            WHEN role = 'Seller' THEN 'Seller Offer'
            WHEN role = 'Buyer' THEN 'Buyer Request'
            ELSE 'Buyer Request'
          END
        ) AS role,
        product_name,
        quantity,
        price,
        delivery_location,
        submitted_at
      FROM offers
      WHERE status = 'published'
      ORDER BY submitted_at DESC
    `).all();

    return json(results || []);

  } catch (error) {
    return json({
      error: "Unable to retrieve offers."
    }, 500);
  }
}

async function getMyOffers(env, user) {
  const { results } = await env.DB.prepare(`
    SELECT
      id,
      COALESCE(offer_type, role) AS role,
      product_name,
      quantity,
      price,
      delivery_location,
      submitted_at,
      CASE
        WHEN procedure_key IS NULL THEN 0
        ELSE 1
      END AS has_attachment
    FROM offers
    WHERE user_id = ?
    ORDER BY submitted_at DESC
  `).bind(user.id).all();

  return json(results || []);
}

async function getAdminAttachment(request, env, offerId) {
  const configuredKey = env.ADMIN_API_KEY;
  const suppliedKey = request.headers.get("X-Admin-Key");

  if (
    !configuredKey ||
    !suppliedKey ||
    !safeEqual(configuredKey, suppliedKey)
  ) {
    return json({ error: "Unauthorized." }, 401);
  }

  if (!env.PROCEDURES) {
    return json({ error: "Private storage is not connected." }, 503);
  }

  const offer = await env.DB.prepare(`
    SELECT procedure_key, procedure_filename
    FROM offers
    WHERE id = ?
    LIMIT 1
  `).bind(offerId).first();

  if (!offer || !offer.procedure_key) {
    return json({ error: "Attachment not found." }, 404);
  }

  const object = await env.PROCEDURES.get(offer.procedure_key);

  if (!object) {
    return json({ error: "Stored file not found." }, 404);
  }

  const headers = new Headers();

  object.writeHttpMetadata(headers);

  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set(
    "Content-Disposition",
    "attachment; filename=\"redzorix-offer-" + offerId + "\""
  );

  return new Response(object.body, {
    headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/api/health" && request.method === "GET") {
        return json({
          status: "ok",
          database: "connected"
        });
      }

      if (path === "/api/register" && request.method === "POST") {
        return await register(request, env);
      }

      if (path === "/api/login" && request.method === "POST") {
        return await login(request, env);
      }

      if (path === "/api/logout" && request.method === "POST") {
        return await logout(request, env);
      }

      if (path === "/api/session" && request.method === "GET") {
        const user = await getUser(request, env);

        return json({
          authenticated: Boolean(user),
          user: user ? publicUser(user) : null
        });
      }

      if (path === "/api/offers" && request.method === "GET") {
        return await getPublicOffers(env);
      }

      if (path === "/api/offers" && request.method === "POST") {
        const user = await getUser(request, env);

        if (!user) {
          return json({
            error: "Please log in before submitting an offer."
          }, 401);
        }

        return await createOffer(request, env, user);
      }

      if (path === "/api/my/offers" && request.method === "GET") {
        const user = await getUser(request, env);

        if (!user) {
          return json({ error: "Authentication required." }, 401);
        }

        return await getMyOffers(env, user);
      }

      const adminMatch = path.match(
        /^\/api\/admin\/offers\/([0-9]+)\/attachment$/
      );

      if (adminMatch && request.method === "GET") {
        return await getAdminAttachment(
          request,
          env,
          adminMatch[1]
        );
      }

      return env.ASSETS.fetch(request);

    } catch (error) {
      return json({
        error: "An unexpected server error occurred."
      }, 500);
    }
  }
};
async function getPublicOffers(env) {
  try {
    const { results } = await env.DB.prepare(`
      SELECT
        id,
        COALESCE(
          offer_type,
          CASE
            WHEN role = 'Seller' THEN 'Seller Offer'
            WHEN role = 'Buyer' THEN 'Buyer Request'
            ELSE 'Buyer Request'
          END
        ) AS role,
        product_name,
        quantity,
        price,
        delivery_location,
        submitted_at
      FROM offers
      WHERE status = 'published'
      ORDER BY submitted_at DESC
    `).all();

    return json(results || []);

  } catch (error) {
    console.error(
      "[RED_ZORIX_WORKER_ERROR]",
      JSON.stringify({
        event: "public_offers_database_failed",
        error_name: error instanceof Error ? error.name : "UnknownError",
        error_message: String(error?.message || error || "Unknown error").slice(0, 500)
      })
    );

    return json({
      error: "Unable to retrieve offers."
    }, 500);
  }
}

async function getMyOffers(env, user) {
  const { results } = await env.DB.prepare(`
    SELECT
      id,
      COALESCE(offer_type, role) AS role,
      product_name,
      quantity,
      price,
      delivery_location,
      submitted_at,
      CASE
        WHEN procedure_key IS NULL THEN 0
        ELSE 1
      END AS has_attachment
    FROM offers
    WHERE user_id = ?
    ORDER BY submitted_at DESC
  `).bind(user.id).all();

  return json(results || []);
}

async function getAdminAttachment(request, env, offerId) {
  const configuredKey = env.ADMIN_API_KEY;
  const suppliedKey = request.headers.get("X-Admin-Key");

  if (
    !configuredKey ||
    !suppliedKey ||
    !safeEqual(configuredKey, suppliedKey)
  ) {
    return json({ error: "Unauthorized." }, 401);
  }

  if (!env.PROCEDURES) {
    return json({ error: "Private storage is not connected." }, 503);
  }

  const offer = await env.DB.prepare(`
    SELECT procedure_key, procedure_filename
    FROM offers
    WHERE id = ?
    LIMIT 1
  `).bind(offerId).first();

  if (!offer || !offer.procedure_key) {
    return json({ error: "Attachment not found." }, 404);
  }

  const object = await env.PROCEDURES.get(offer.procedure_key);

  if (!object) {
    return json({ error: "Stored file not found." }, 404);
  }

  const headers = new Headers();

  object.writeHttpMetadata(headers);

  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set(
    "Content-Disposition",
    "attachment; filename=\"redzorix-offer-" + offerId + "\""
  );

  return new Response(object.body, {
    headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/api/health" && request.method === "GET") {
        return json({
          status: "ok",
          database: "connected"
        });
      }

      if (path === "/api/register" && request.method === "POST") {
        return await register(request, env);
      }

      if (path === "/api/login" && request.method === "POST") {
        return await login(request, env);
      }

      if (path === "/api/logout" && request.method === "POST") {
        return await logout(request, env);
      }

      if (path === "/api/session" && request.method === "GET") {
        const user = await getUser(request, env);

        return json({
          authenticated: Boolean(user),
          user: user ? publicUser(user) : null
        });
      }

      if (path === "/api/offers" && request.method === "GET") {
        return await getPublicOffers(env);
      }

      if (path === "/api/offers" && request.method === "POST") {
        const user = await getUser(request, env);

        if (!user) {
          return json({
            error: "Please log in before submitting an offer."
          }, 401);
        }

        return await createOffer(request, env, user);
      }

      if (path === "/api/my/offers" && request.method === "GET") {
        const user = await getUser(request, env);

        if (!user) {
          return json({ error: "Authentication required." }, 401);
        }

        return await getMyOffers(env, user);
      }

      const adminMatch = path.match(
        /^\/api\/admin\/offers\/([0-9]+)\/attachment$/
      );

      if (adminMatch && request.method === "GET") {
        return await getAdminAttachment(
          request,
          env,
          adminMatch[1]
        );
      }

      return env.ASSETS.fetch(request);

    } catch (error) {
      logWorkerError(
        "unhandled_request_error",
        error,
        request
      );

      return json({
        error: "An unexpected server error occurred."
      }, 500);
    }
  }
};
