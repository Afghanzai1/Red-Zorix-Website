const SESSION_COOKIE = "rz_session";
const SESSION_HOURS = 8;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_ROLES = ["Buyer", "Seller", "Broker"];
const ALLOWED_CAPACITIES = ["Broker", "Title Owner", "Authorized Representative"];
const ALLOWED_TRADE_TERMS = ["FOB", "CIF", "CFR", "STS / OPL", "DEP & PAY", "TTT", "TTV", "By Agreement"];
const ALLOWED_PAYMENT_METHODS = ["LC, DLC, SBLC", "Bank Transfer", "Exchange Transfer", "Cash Against Inject", "By Agreement"];
const ALLOWED_PENALTY_GUARANTEES = ["USD 50,000", "USD 100,000", "USD 200,000", "By Agreement"];
const ALLOWED_PENALTY_GUARANTEE_TIMINGS = ["Before contract and exchange of documents", "After exchange of documents"];
// Limit per member (Member Reference Number) in a rolling 24 hours. Raise this when volume grows.
const MAX_OFFERS_PER_MEMBER_PER_DAY = 10;
const ALLOWED_OFFER_TYPES = ["Seller Offer", "Buyer Request"];
const ALLOWED_PUBLIC_OFFER_EXPIRY_DAYS = [1, 3, 5, 7, 10, 15];
const PUBLIC_OFFERS_PAGE_SIZE = 10;

const PUBLIC_STANDARD_PRODUCTS = [
  "Light Crude Oil",
  "Light Naphtha",
  "EN590 - 10 PPM",
  "D2 - 5000 PPM",
  "Gasoline 92-96",
  "Jet A-1",
  "Base Oil",
  "Granular Sulphur",
  "Urea 46%",
  "Bitumen",
  "LPG",
  "LNG"
];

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

// Technical logging without recording request bodies or user records.
function logWorkerError(event, error, request = null) {
  const rawMessage = error instanceof Error
    ? error.message
    : String(error || "Unknown error");

  const safeMessage = rawMessage
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[redacted-number]")
    .slice(0, 500);

  console.error("[RED_ZORIX_WORKER_ERROR]", JSON.stringify({
    event,
    method: request?.method || null,
    path: request ? new URL(request.url).pathname : null,
    ray_id: request?.headers?.get("cf-ray") || null,
    error_name: error instanceof Error ? error.name : "UnknownError",
    error_message: safeMessage
  }));
}

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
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

  if (!prefix) {
    throw new Error("Invalid account role");
  }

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
  try {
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
      password.length < 6 ||
      password.length > 128
    ) {
      return json({
        error: "Complete all required fields. Password must contain at least 12 characters."
      }, 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({
        error: "Enter a valid business email."
      }, 400);
    }

    const existing = await env.DB.prepare(`
      SELECT id FROM users WHERE email = ? LIMIT 1
    `).bind(email).first();

    if (existing) {
      return json({
        error: "This email is already registered."
      }, 409);
    }

    const userCode = await generateUserCode(role, env);
    const salt = randomBytes(16);
    const passwordHash = await hashPassword(password, salt);

    let userId;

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

      userId = result.meta.last_row_id;

    } catch (error) {
      logWorkerError(
        "registration_user_insert_failed",
        error,
        request
      );

      return json({
        error: "Registration could not be completed. Please try again."
      }, 500);
    }

    let token;

    try {
      token = await createSession(userId, env);

    } catch (error) {
      logWorkerError(
        "registration_session_creation_failed",
        error,
        request
      );

      return json({
        error: "Your account was created, but login could not be completed. Please try logging in."
      }, 500);
    }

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
    logWorkerError(
      "registration_request_failed",
      error,
      request
    );

    return json({
      error: "An unexpected server error occurred."
    }, 500);
  }
}

async function login(request, env) {
  const data = await request.json();

  const userCode = normalizeText(data.user_id, 20).toUpperCase();
  const password = String(data.password || "");

  if (!userCode || !password || password.length > 128) {
    return json({
      error: "Enter your User ID and password."
    }, 400);
  }

  const user = await env.DB.prepare(`
    SELECT id, user_code, password_hash, password_salt
    FROM users
    WHERE user_code = ?
    LIMIT 1
  `).bind(userCode).first();

  if (!user) {
    return json({
      error: "Invalid User ID or password."
    }, 401);
  }

  const salt = fromBase64(user.password_salt);
  const calculatedHash = await hashPassword(password, salt);

  if (!safeEqual(calculatedHash, user.password_hash)) {
    return json({
      error: "Invalid User ID or password."
    }, 401);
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

  if (!info || bytes.length < info.prefix.length) {
    return false;
  }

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
    return json({
      error: "Invalid attachment."
    }, 400);
  }

  let attachment = null;

  try {
    attachment = await validateAttachment(file);
  } catch (error) {
    return json({
      error: error.message
    }, 400);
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
    logWorkerError(
      "offer_storage_or_database_failed",
      error,
      request
    );

    if (objectKey && env.PROCEDURES) {
      await env.PROCEDURES.delete(objectKey).catch(() => {});
    }

    return json({
      error: "Unable to submit the offer. Please try again."
    }, 500);
  }
}

// Short, easy-to-remember Member Reference Number: one capital letter and four digits (e.g. A1234).
// Returns "" when empty, the normalised https address when valid, or null when the text is not a usable website.
function normalizeWebsite(value) {
  const text = normalizeText(value, 200).toLowerCase();

  if (!text) return "";

  try {
    const url = new URL(/^https?:\/\//.test(text) ? text : `https://${text}`);

    return /\.[a-z]{2,}$/.test(url.hostname)
      ? url.href.replace(/\/$/, "")
      : null;
  } catch {
    return null;
  }
}

// Cloudflare Turnstile check. Only runs when TURNSTILE_SECRET_KEY is configured.
async function verifyTurnstile(env, token, request) {
  if (typeof token !== "string" || !token) return false;

  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET_KEY);
  form.append("response", token);

  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.append("remoteip", ip);

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: form }
  );
  const result = await response.json().catch(() => ({}));

  return result.success === true;
}

function generatePersonalReference() {
  const letterIndex = crypto.getRandomValues(new Uint16Array(1))[0] % 26;
  const number = crypto.getRandomValues(new Uint16Array(1))[0] % 10000;

  return String.fromCharCode(65 + letterIndex) + String(number).padStart(4, "0");
}

async function findOfferContact(referenceNo, env) {
  return await env.DB.prepare(`
    SELECT
      id,
      reference_no,
      full_name,
      company,
      role,
      country,
      email,
      whatsapp,
      website,
      website_2,
      capacity
    FROM offer_contacts
    WHERE reference_no = ?
    LIMIT 1
  `).bind(referenceNo).first();
}

async function createOfferContact(data, env) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const referenceNo = generatePersonalReference();

    try {
      const result = await env.DB.prepare(`
        INSERT INTO offer_contacts (
          reference_no,
          full_name,
          company,
          role,
          country,
          email,
          whatsapp,
          website,
          website_2,
          capacity
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        referenceNo,
        data.full_name,
        data.company,
        data.role,
        data.country,
        data.email,
        data.whatsapp,
        data.website,
        data.website_2,
        data.capacity
      ).run();

      return {
        id: result.meta.last_row_id,
        reference_no: referenceNo,
        full_name: data.full_name,
        company: data.company,
        role: data.role,
        country: data.country,
        email: data.email,
        whatsapp: data.whatsapp,
        website: data.website,
        website_2: data.website_2,
        capacity: data.capacity
      };
    } catch (error) {
      const collision = await env.DB.prepare(`
        SELECT id
        FROM offer_contacts
        WHERE reference_no = ?
        LIMIT 1
      `).bind(referenceNo).first();

      if (!collision) throw error;
    }
  }

  throw new Error("Unable to generate a unique Member Reference Number.");
}

async function createPublicOffer(request, env) {
  let data;

  if (!env.DB) {
    logWorkerError(
      "public_offer_database_failed",
      new Error("D1 binding DB is not configured"),
      request
    );
    return json({
      error: "The public offers database is not connected.",
      code: "DB_NOT_CONFIGURED"
    }, 500);
  }

  try {
    data = await request.json();
  } catch {
    return json({
      error: "Please submit valid offer details."
    }, 400);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return json({
      error: "Please submit valid offer details."
    }, 400);
  }

  const offerType = normalizeText(data.offer_type, 30);
  const product = normalizeText(data.product_name, 150);
  const quantity = normalizeText(data.quantity, 100);
  const price = normalizeText(data.price, 100);
  const location = normalizeText(data.delivery_location, 200);
  const tradeTerms = normalizeText(data.trade_terms, 60);
  const paymentMethod = normalizeText(data.payment_method, 60);
  const penaltyGuarantee = normalizeText(data.penalty_guarantee, 40);
  const penaltyGuaranteeTiming = normalizeText(data.penalty_guarantee_timing, 100);
  const fullName = normalizeText(data.full_name, 150);
  const company = normalizeText(data.company, 150);
  const email = normalizeText(data.email, 254).toLowerCase();
  const whatsapp = normalizeText(data.whatsapp, 40);
  const website = normalizeWebsite(data.website);
  const website2 = normalizeWebsite(data.website_2);
  const capacity = normalizeText(data.capacity, 40);
  const memberReferenceNo = normalizeText(data.member_reference_no, 100).toUpperCase();
  const identityMode = normalizeText(data.identity_mode, 20) ||
    (memberReferenceNo ? "reference" : "new");
  const identityRole = normalizeText(data.identity_role, 20);
  const country = normalizeText(data.country, 100);
  const expiryDays = data.expiry_days;
  const submissionKey = normalizeText(
    request.headers.get("Idempotency-Key"),
    36
  );

  if (
    !ALLOWED_OFFER_TYPES.includes(offerType) ||
    !product ||
    !quantity ||
    !location ||
    data.terms_accepted !== true ||
    !Number.isInteger(expiryDays) ||
    !ALLOWED_PUBLIC_OFFER_EXPIRY_DAYS.includes(expiryDays) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionKey)
  ) {
    return json({
      error: "Please complete the required offer fields, choose an expiry period, and accept the terms."
    }, 400);
  }

  if (
    (tradeTerms && !ALLOWED_TRADE_TERMS.includes(tradeTerms)) ||
    (paymentMethod && !ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) ||
    (penaltyGuarantee && !ALLOWED_PENALTY_GUARANTEES.includes(penaltyGuarantee)) ||
    (penaltyGuaranteeTiming && !ALLOWED_PENALTY_GUARANTEE_TIMINGS.includes(penaltyGuaranteeTiming)) ||
    (penaltyGuarantee && !penaltyGuaranteeTiming)
  ) {
    return json({
      error: "Choose a valid delivery term and payment method from the list."
    }, 400);
  }

  if (!["new", "reference"].includes(identityMode)) {
    return json({
      error: "Choose identity registration or an existing Member Reference Number."
    }, 400);
  }

  if (identityMode === "reference" && !memberReferenceNo) {
    return json({
      error: "Enter your Member Reference Number."
    }, 400);
  }

  if (identityMode === "new") {
    if (
      !fullName ||
      !ALLOWED_ROLES.includes(identityRole) ||
      !country ||
      (!email && !whatsapp)
    ) {
      return json({
        error: "Complete your full name, role, country, and at least one contact method to register your identity."
      }, 400);
    }

    if (capacity && !ALLOWED_CAPACITIES.includes(capacity)) {
      return json({
        error: "Choose whether you are a Broker or a Title Owner."
      }, 400);
    }

    if (website === null || website2 === null) {
      return json({
        error: "Enter a valid website address."
      }, 400);
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({
        error: "Enter a valid business email."
      }, 400);
    }

    if (
      whatsapp &&
      (
        !/^\+[1-9][0-9]{6,14}$/.test(whatsapp.replace(/[\s().-]/g, ""))
      )
    ) {
      return json({
        error: "Enter a valid WhatsApp number with its country code."
      }, 400);
    }
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const verified = await verifyTurnstile(env, data.turnstile_token, request);

    if (!verified) {
      return json({
        error: "Verification failed. Please complete the check and try again."
      }, 400);
    }
  }

  let identity = null;
  let createdIdentity = false;
  try {
    const existingOffer = await env.DB.prepare(`
      SELECT
        offer_reference,
        issued_at,
        expires_at,
        expiry_days,
        status,
        member_reference_no
      FROM public_offers
      WHERE submission_key = ?
      LIMIT 1
    `).bind(submissionKey).first();

    if (existingOffer) {
      return json({
        success: true,
        message: "Offer submitted successfully.",
        offer_reference: existingOffer.offer_reference,
        member_reference_no: existingOffer.member_reference_no,
        issued_at: existingOffer.issued_at,
        expires_at: existingOffer.expires_at,
        expiry_days: existingOffer.expiry_days,
        status: existingOffer.status
      }, 200);
    }

    if (identityMode === "reference") {
      identity = await findOfferContact(memberReferenceNo, env);

      if (!identity) {
        return json({
          error: "That Member Reference Number was not found."
        }, 404);
      }
    } else {
      identity = await createOfferContact({
        full_name: fullName,
        company,
        role: identityRole,
        country,
        email: email || "",
        whatsapp: whatsapp || "",
        website: website || "",
        website_2: website2 || "",
        capacity
      }, env);
      createdIdentity = true;
    }

    const recentOffers = await env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM public_offers
      WHERE member_reference_no = ? AND issued_at >= ?
    `).bind(
      identity.reference_no,
      new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    ).first();

    if (Number(recentOffers?.total || 0) >= MAX_OFFERS_PER_MEMBER_PER_DAY) {
      return json({
        error: `You have reached the limit of ${MAX_OFFERS_PER_MEMBER_PER_DAY} offers in 24 hours. Please try again later.`
      }, 429);
    }

    await ensureOfferLifetimeStats(env);

    const issuedAt = new Date();
    const issuedAtIso = issuedAt.toISOString();
    const expiresAt = new Date(
      issuedAt.getTime() + expiryDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const result = await env.DB.prepare(`
      INSERT INTO public_offers (
        submission_key,
        offer_type,
        product_name,
        quantity,
        price,
        delivery_location,
        trade_terms,
        payment_method,
        penalty_guarantee,
        penalty_guarantee_timing,
        full_name,
        company,
        website,
        website_2,
        capacity,
        email,
        whatsapp,
        member_reference_no,
        terms_accepted,
        expiry_days,
        issued_at,
        expires_at,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 'PUBLISHED')
      ON CONFLICT (submission_key) DO NOTHING
    `).bind(
      submissionKey,
      offerType,
      product,
      quantity,
      price || null,
      location,
      tradeTerms || null,
      paymentMethod || null,
      penaltyGuarantee || null,
      penaltyGuaranteeTiming || null,
      identity.full_name,
      identity.company,
      identity.website,
      identity.website_2,
      identity.capacity,
      identity.email,
      identity.whatsapp,
      identity.reference_no,
      expiryDays,
      issuedAtIso,
      expiresAt
    ).run();

    const savedOffer = await env.DB.prepare(`
      SELECT
        offer_reference,
        issued_at,
        expires_at,
        expiry_days,
        status,
        member_reference_no
      FROM public_offers
      WHERE submission_key = ?
      LIMIT 1
    `).bind(submissionKey).first();

    if (!savedOffer) {
      throw new Error("Offer insert did not produce a saved record");
    }

    if (result.meta.changes === 0 && createdIdentity) {
      await env.DB.prepare(`
        DELETE FROM offer_contacts
        WHERE id = ?
          AND NOT EXISTS (
            SELECT 1
            FROM public_offers
            WHERE member_reference_no = ?
          )
      `).bind(identity.id, identity.reference_no).run();
    }

    if (result.meta.changes > 0) {
      await env.DB.batch([
        env.DB.prepare(`
          INSERT OR IGNORE INTO offer_lifetime_ledger (offer_reference)
          VALUES (?)
        `).bind(savedOffer.offer_reference),
        env.DB.prepare(`
          UPDATE offer_lifetime_stats
          SET total_received = total_received + 1
          WHERE id = 1
            AND EXISTS (
              SELECT 1 FROM offer_lifetime_ledger
              WHERE offer_reference = ? AND counted = 0
            )
        `).bind(savedOffer.offer_reference),
        env.DB.prepare(`
          UPDATE offer_lifetime_ledger
          SET counted = 1
          WHERE offer_reference = ? AND counted = 0
        `).bind(savedOffer.offer_reference)
      ]);
      await sendOfferConfirmation(env, {
        offer_reference: savedOffer.offer_reference,
        member_reference_no: savedOffer.member_reference_no,
        offer_type: offerType,
        product_name: product,
        quantity,
        price,
        delivery_location: location,
        trade_terms: tradeTerms,
        payment_method: paymentMethod,
        penalty_guarantee: penaltyGuarantee,
        penalty_guarantee_timing: penaltyGuaranteeTiming,
        issued_at: savedOffer.issued_at,
        expires_at: savedOffer.expires_at,
        email: identity.email
      }).catch(error => logWorkerError("offer_confirmation_email_failed", error));
    }

    return json({
      success: true,
      message: "Offer submitted successfully.",
      offer_reference: savedOffer.offer_reference,
      member_reference_no: savedOffer.member_reference_no,
      issued_at: savedOffer.issued_at,
      expires_at: savedOffer.expires_at,
      expiry_days: savedOffer.expiry_days,
      status: savedOffer.status
    }, result.meta.changes === 0 ? 200 : 201);
  } catch (error) {
    logWorkerError(
      "public_offer_database_failed",
      error,
      request
    );

    if (createdIdentity && identity?.id) {
      await env.DB.prepare(`
        DELETE FROM offer_contacts
        WHERE id = ?
          AND NOT EXISTS (
            SELECT 1
            FROM public_offers
            WHERE member_reference_no = ?
          )
      `).bind(identity.id, identity.reference_no).run().catch(() => {});
    }

    return json({
      error: "Unable to submit the offer. Please try again.",
      code: "PUBLIC_OFFER_DATABASE_WRITE_FAILED"
    }, 500);
  }
}

async function getPublicOffers(env) {
  try {
    const { results } = await env.DB.prepare(`
      SELECT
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
    logWorkerError(
      "public_offers_database_failed",
      error
    );

    return json({
      error: "Unable to retrieve offers."
    }, 500);
  }
}

async function ensureOfferLifetimeStats(env) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS offer_lifetime_stats (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      total_received INTEGER NOT NULL
    )
  `).run();

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS offer_lifetime_ledger (
      offer_reference TEXT PRIMARY KEY,
      counted INTEGER NOT NULL DEFAULT 0,
      counted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // Historical baseline confirmed by the site owner: RZ-000001 through RZ-000019.
  await env.DB.prepare(`
    INSERT OR IGNORE INTO offer_lifetime_stats (id, total_received)
    VALUES (1, 19)
  `).run();
}

async function expirePublicOffers(env) {
  await env.DB.prepare(`
    UPDATE public_offers
    SET status = 'EXPIRED'
    WHERE status = 'PUBLISHED'
      AND expires_at <= ?
  `).bind(new Date().toISOString()).run();
}

function publicOfferProductFilter(product) {
  if (!product || product === "All") {
    return { clause: "", values: [] };
  }

  if (product === "LPG / LNG") {
    return {
      clause: " AND product_name IN (?, ?)",
      values: ["LPG", "LNG"]
    };
  }

  if (product === "Other Products") {
    return {
      clause: ` AND product_name NOT IN (${
        PUBLIC_STANDARD_PRODUCTS.map(() => "?").join(", ")
      })`,
      values: PUBLIC_STANDARD_PRODUCTS
    };
  }

  return {
    clause: " AND product_name = ?",
    values: [product]
  };
}

async function getPublicSubmissionOffers(env, url) {
  const requestedPage = Number(url.searchParams.get("page") || 1);

  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) {
    return json({
      error: "Page must be a positive whole number."
    }, 400);
  }

  try {
    await expirePublicOffers(env);

    const productFilter = normalizeText(
      url.searchParams.get("product"),
      150
    );
    const { clause, values } = publicOfferProductFilter(productFilter);
    const where = `FROM public_offers WHERE status = 'PUBLISHED'${clause}`;
    const count = await env.DB.prepare(`
      SELECT COUNT(*) AS total
      ${where}
    `).bind(...values).first();

    const totalOffers = Number(count?.total || 0);
    await ensureOfferLifetimeStats(env);
    const lifetimeRow = await env.DB.prepare(`
      SELECT total_received FROM offer_lifetime_stats WHERE id = 1
    `).first();
    const activeRow = await env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM public_offers
      WHERE status = 'PUBLISHED'
    `).first();
    const totalPages = Math.ceil(totalOffers / PUBLIC_OFFERS_PAGE_SIZE);
    const page = totalPages
      ? Math.min(requestedPage, totalPages)
      : 1;
    const offset = (page - 1) * PUBLIC_OFFERS_PAGE_SIZE;
    const { results } = await env.DB.prepare(`
      SELECT
        offer_reference,
        offer_type AS role,
        product_name,
        quantity,
        price,
        delivery_location,
        trade_terms,
        payment_method,
        penalty_guarantee,
        issued_at,
        expiry_days,
        expires_at,
        status
      ${where}
      ORDER BY issued_at DESC, id DESC
      LIMIT ? OFFSET ?
    `).bind(...values, PUBLIC_OFFERS_PAGE_SIZE, offset).all();

    return json({
      offers: results || [],
      page,
      page_size: PUBLIC_OFFERS_PAGE_SIZE,
      total_pages: totalPages,
      total_offers: totalOffers,
      total_received: Number(lifetimeRow?.total_received || 19),
      active_published_offers: Number(activeRow?.total || 0)
    });
  } catch (error) {
    logWorkerError(
      "public_submission_offers_database_failed",
      error
    );

    return json({
      error: "Unable to retrieve offers."
    }, 500);
  }
}

async function getPublicOffersStatus(env) {
  if (!env.DB) {
    return json({
      connected: false,
      code: "DB_NOT_CONFIGURED"
    }, 503);
  }

  try {
    const { results } = await env.DB.prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
        AND name IN ('public_offers', 'offer_contacts')
      ORDER BY name
    `).all();

    const names = (results || []).map(row => row.name);
    const hasPublicOffers = names.includes("public_offers");
    const hasOfferContacts = names.includes("offer_contacts");

    return json({
      connected: true,
      public_offers: hasPublicOffers,
      offer_contacts: hasOfferContacts,
      ready: hasPublicOffers && hasOfferContacts
    }, hasPublicOffers && hasOfferContacts ? 200 : 503);
  } catch (error) {
    logWorkerError("public_offers_status_failed", error);
    return json({
      connected: false,
      code: "DB_QUERY_FAILED"
    }, 503);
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
    return json({
      error: "Unauthorized."
    }, 401);
  }

  if (!env.PROCEDURES) {
    return json({
      error: "Private storage is not connected."
    }, 503);
  }

  const offer = await env.DB.prepare(`
    SELECT procedure_key, procedure_filename
    FROM offers
    WHERE id = ?
    LIMIT 1
  `).bind(offerId).first();

  if (!offer || !offer.procedure_key) {
    return json({
      error: "Attachment not found."
    }, 404);
  }

  const object = await env.PROCEDURES.get(offer.procedure_key);

  if (!object) {
    return json({
      error: "Stored file not found."
    }, 404);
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

// ---------- Email confirmations, subscriptions, CSV export and the daily offers digest ----------

const DUBAI_OFFSET_MS = 4 * 60 * 60 * 1000;
const DIGEST_SEND_UTC_HOUR = 13; // 17:00 in Dubai (UTC+4, no daylight saving)
const DIGEST_WINDOW_MS = 23 * 60 * 60 * 1000; // from 18:00 the previous day up to the send time
const EXPORT_ROW_LIMIT = 500;
const COMPANY_EMAIL_ADDRESS = "info@redzorix.com";
const COMPANY_WEBSITE_URL = "https://redzorix.com";
const COMPANY_WHATSAPP_TEXT = "+971585279898";
const COMPANY_LOGO_URL = "https://raw.githubusercontent.com/Afghanzai1/Red-Zorix-Website/main/IMG_3790.jpeg";
const PUBLIC_API_BASE_URL = "https://redzorix.com/api";

function toHex(bytes) {
  return Array.from(bytes)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatDubaiDateTime(iso) {
  const dubai = new Date(new Date(iso).getTime() + DUBAI_OFFSET_MS);
  return dubai.toISOString().slice(0, 16).replace("T", " ") + " (Dubai)";
}

function csvCell(value) {
  let text = value == null ? "" : String(value);

  // Stop spreadsheet programs from running a cell that starts with a formula character.
  if (/^[=+\-@]/.test(text)) text = "'" + text;

  return /[",\r\n]/.test(text)
    ? `"${text.replace(/"/g, "\"\"")}"`
    : text;
}

function buildOffersCsv(offers) {
  const header = [
    "Offer Reference",
    "Offer Type",
    "Product",
    "Quantity (MT)",
    "Price per MT (USD)",
    "Delivery Location",
    "Delivery Terms",
    "Payment Method",
    "Penalty Guarantee Request",
    "Issue Date (Dubai)",
    "Expiry Date (Dubai)"
  ];

  const rows = offers.map(offer => [
    offer.offer_reference,
    offer.offer_type,
    offer.product_name,
    offer.quantity,
    offer.price || "On request",
    offer.delivery_location,
    offer.trade_terms || "",
    offer.payment_method || "",
    offer.penalty_guarantee || "",
    formatDubaiDateTime(offer.issued_at),
    formatDubaiDateTime(offer.expires_at)
  ]);

  return [header, ...rows]
    .map(row => row.map(csvCell).join(","))
    .join("\r\n") + "\r\n";
}

async function fetchActivePublicOffers(env, product) {
  await expirePublicOffers(env);

  const filter = publicOfferProductFilter(product);
  const { results } = await env.DB.prepare(`
    SELECT
      offer_reference,
      offer_type,
      product_name,
      quantity,
      price,
      delivery_location,
      trade_terms,
      payment_method,
      penalty_guarantee,
      issued_at,
      expires_at
    FROM public_offers
    WHERE status = 'PUBLISHED'${filter.clause}
    ORDER BY issued_at DESC, id DESC
    LIMIT ?
  `).bind(...filter.values, EXPORT_ROW_LIMIT).all();

  return results || [];
}

async function getPublicOffersExport(env, url) {
  const product = normalizeText(url.searchParams.get("product"), 150);
  const offers = await fetchActivePublicOffers(env, product);

  return new Response("﻿" + buildOffersCsv(offers), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"redzorix-active-offers.csv\"",
      "Cache-Control": "no-store"
    }
  });
}

function emailConfigured(env) {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

async function sendEmail(env, message) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.attachments ? { attachments: message.attachments } : {}),
      ...(message.headers ? { headers: message.headers } : {})
    })
  });

  if (!response.ok) {
    throw new Error(`Email provider responded with status ${response.status}`);
  }
}

function offerConfirmationText(offer) {
  return [
    "RED ZORIX OIL TRADING LLC",
    "ENERGY · TRADE · PARTNERSHIP",
    `Website: ${COMPANY_WEBSITE_URL}`,
    `Email: ${COMPANY_EMAIL_ADDRESS}`,
    `WhatsApp: ${COMPANY_WHATSAPP_TEXT}`,
    "",
    "OFFER CONFIRMATION",
    `Offer Reference: ${offer.offer_reference}`,
    ...(offer.member_reference_no
      ? [`Member Reference Number: ${offer.member_reference_no}`]
      : []),
    `Offer Type: ${offer.offer_type}`,
    `Product: ${offer.product_name}`,
    `Quantity (MT): ${offer.quantity}`,
    `Price per MT (USD): ${offer.price || "On request"}`,
    `Delivery Location: ${offer.delivery_location}`,
    `Delivery Terms: ${offer.trade_terms || "Not specified"}`,
    `Payment Method: ${offer.payment_method || "Not specified"}`,
    `Penalty Guarantee Request: ${offer.penalty_guarantee || "Not specified"}`,
    `Penalty Guarantee Timing: ${offer.penalty_guarantee_timing || "Not specified"}`,
    `Issue Date: ${formatDubaiDateTime(offer.issued_at)}`,
    `Expiry Date: ${formatDubaiDateTime(offer.expires_at)}`,
    "",
    "Thank you for your connection and trust."
  ].join("\n");
}

async function sendOfferConfirmation(env, offer) {
  if (!emailConfigured(env) || !offer.email) return;

  const text = offerConfirmationText(offer);

  await sendEmail(env, {
    to: offer.email,
    subject: `Offer ${offer.offer_reference} published - RED ZORIX`,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1d2b3a">
      <img src="${COMPANY_LOGO_URL}" alt="RED ZORIX" style="height:56px" />
      <pre style="font-family:inherit;white-space:pre-wrap;line-height:1.5">${escapeHtml(text)}</pre>
    </div>`
  });
}

function digestText(offers, unsubscribeUrl) {
  const lines = offers.map(offer => [
    `${offer.offer_reference} | ${offer.offer_type} | ${offer.product_name}`,
    `  Quantity (MT): ${offer.quantity} | Price per MT (USD): ${offer.price || "On request"}`,
    `  Location: ${offer.delivery_location} | Terms: ${offer.trade_terms || "-"} | Payment: ${offer.payment_method || "-"} | Expires: ${formatDubaiDateTime(offer.expires_at)}`
  ].join("\n"));

  return [
    "RED ZORIX - Offers published today",
    "The full list is attached as a CSV file.",
    "",
    ...lines,
    "",
    `Unsubscribe: ${unsubscribeUrl}`
  ].join("\n");
}

function digestHtml(offers, unsubscribeUrl) {
  const cell = value => `<td style="padding:6px 8px;border-bottom:1px solid #e3e8ef">${escapeHtml(value)}</td>`;

  const rows = offers.map(offer => `<tr>
    ${cell(offer.offer_reference)}
    ${cell(offer.offer_type)}
    ${cell(offer.product_name)}
    ${cell(offer.quantity)}
    ${cell(offer.price || "On request")}
    ${cell(offer.delivery_location)}
    ${cell(offer.trade_terms || "-")}
    ${cell(offer.payment_method || "-")}
    ${cell(formatDubaiDateTime(offer.expires_at))}
  </tr>`).join("");

  return `<div style="font-family:Arial,sans-serif;color:#1d2b3a;max-width:720px">
    <img src="${COMPANY_LOGO_URL}" alt="RED ZORIX" style="height:56px" />
    <h2 style="margin:12px 0">Offers published today</h2>
    <p>The full list is attached as a CSV file.</p>
    <table style="border-collapse:collapse;width:100%;font-size:13px">
      <thead><tr>
        <th align="left">Reference</th><th align="left">Type</th><th align="left">Product</th>
        <th align="left">Quantity (MT)</th><th align="left">Price (USD)</th>
        <th align="left">Location</th><th align="left">Terms</th><th align="left">Payment</th><th align="left">Expires (Dubai)</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p style="margin-top:24px;font-size:12px;color:#5b6777">
      ${COMPANY_WEBSITE_URL} · ${COMPANY_EMAIL_ADDRESS} · WhatsApp ${COMPANY_WHATSAPP_TEXT}<br />
      <a href="${unsubscribeUrl}">Unsubscribe</a>
    </p>
  </div>`;
}

function digestSchedule(now) {
  const sendDay = new Date(now.getTime() + DUBAI_OFFSET_MS).toISOString().slice(0, 10);
  const sendAt = Date.parse(`${sendDay}T${String(DIGEST_SEND_UTC_HOUR).padStart(2, "0")}:00:00Z`);

  return { sendDay, sendAt };
}

// Sends each subscriber the offers published since the previous digest, once per day at 17:00 Dubai time.
async function runDailyDigest(env, now = new Date()) {
  if (!emailConfigured(env)) return { skipped: "email_not_configured" };

  const { sendDay, sendAt } = digestSchedule(now);

  if (now.getTime() < sendAt) return { skipped: "not_due" };

  const windowEnd = new Date(sendAt).toISOString();
  const windowStart = new Date(sendAt - DIGEST_WINDOW_MS).toISOString();

  // Claim today's send first, so overlapping cron runs cannot email the same list twice.
  const claim = await env.DB.prepare(`
    INSERT INTO digest_runs (send_date, window_start, window_end, status)
    VALUES (?, ?, ?, 'RUNNING')
    ON CONFLICT (send_date) DO NOTHING
  `).bind(sendDay, windowStart, windowEnd).run();

  if (claim.meta.changes === 0) return { skipped: "already_sent" };

  const { results: offers } = await env.DB.prepare(`
    SELECT
      offer_reference,
      offer_type,
      product_name,
      quantity,
      price,
      delivery_location,
      trade_terms,
      payment_method,
      penalty_guarantee,
      issued_at,
      expires_at
    FROM public_offers
    WHERE issued_at >= ? AND issued_at < ?
    ORDER BY issued_at DESC, id DESC
  `).bind(windowStart, windowEnd).all();

  const { results: subscribers } = await env.DB.prepare(`
    SELECT email, token FROM email_subscribers WHERE status = 'ACTIVE'
  `).all();

  if (!offers || offers.length === 0) {
    await env.DB.prepare(`
      UPDATE digest_runs SET status = 'EMPTY' WHERE send_date = ?
    `).bind(sendDay).run();

    return { sent: 0, offers: 0 };
  }

  const attachment = {
    filename: `redzorix-offers-${sendDay}.csv`,
    content: toBase64(new TextEncoder().encode("﻿" + buildOffersCsv(offers)))
  };

  let sent = 0;
  let failed = 0;

  for (const subscriber of subscribers || []) {
    const unsubscribeUrl = `${PUBLIC_API_BASE_URL}/public-offers/unsubscribe?token=${subscriber.token}`;

    try {
      await sendEmail(env, {
        to: subscriber.email,
        subject: `RED ZORIX offers - ${sendDay}`,
        text: digestText(offers, unsubscribeUrl),
        html: digestHtml(offers, unsubscribeUrl),
        attachments: [attachment],
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` }
      });
      sent += 1;
    } catch (error) {
      failed += 1;
      logWorkerError("digest_email_failed", error);
    }
  }

  await env.DB.prepare(`
    UPDATE digest_runs
    SET offers_count = ?, recipients_sent = ?, recipients_failed = ?, status = ?
    WHERE send_date = ?
  `).bind(
    offers.length,
    sent,
    failed,
    failed > 0 ? "PARTIAL" : "SENT",
    sendDay
  ).run();

  return { sent, failed, offers: offers.length };
}

async function subscribeToDigest(request, env) {
  let data;

  try {
    data = await request.json();
  } catch {
    return json({ error: "Please submit a valid request." }, 400);
  }

  const email = normalizeText(data?.email, 254).toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Enter a valid email address." }, 400);
  }

  if (data.consent !== true) {
    return json({
      error: "Please confirm that you want to receive the daily offers email."
    }, 400);
  }

  await env.DB.prepare(`
    INSERT INTO email_subscribers (email, token, status, consent_at)
    VALUES (?, ?, 'ACTIVE', ?)
    ON CONFLICT (email) DO UPDATE SET
      status = 'ACTIVE',
      consent_at = excluded.consent_at,
      unsubscribed_at = NULL
  `).bind(
    email,
    toHex(randomBytes(24)),
    new Date().toISOString()
  ).run();

  return json({
    success: true,
    message: "You are subscribed to the daily offers email."
  }, 201);
}

function htmlPage(message, status = 200) {
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>RED ZORIX</title>` +
    `<body style="font-family:Arial,sans-serif;padding:32px"><p>${escapeHtml(message)}</p>` +
    `<p><a href="${COMPANY_WEBSITE_URL}">redzorix.com</a></p></body>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store"
      }
    }
  );
}

async function unsubscribeFromDigest(url, env) {
  const token = normalizeText(url.searchParams.get("token"), 100);

  if (!/^[a-f0-9]{48}$/.test(token)) {
    return htmlPage("This unsubscribe link is not valid.", 400);
  }

  await env.DB.prepare(`
    UPDATE email_subscribers
    SET status = 'UNSUBSCRIBED', unsubscribed_at = ?
    WHERE token = ? AND status = 'ACTIVE'
  `).bind(new Date().toISOString(), token).run();

  return htmlPage("You have been unsubscribed from the RED ZORIX daily offers email.");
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

      if (path === "/api/public-offers" && request.method === "GET") {
        return await getPublicSubmissionOffers(env, url);
      }

      if (path === "/api/public-offers/export.csv" && request.method === "GET") {
        return await getPublicOffersExport(env, url);
      }

      if (path === "/api/public-offers/subscribe" && request.method === "POST") {
        return await subscribeToDigest(request, env);
      }

      if (path === "/api/public-offers/unsubscribe" && request.method === "GET") {
        return await unsubscribeFromDigest(url, env);
      }

      if (path === "/api/public-offers/status" && request.method === "GET") {
        return await getPublicOffersStatus(env);
      }

      if (
        path === "/api/public-offers/submission-key" &&
        request.method === "GET"
      ) {
        return json({
          submission_key: crypto.randomUUID()
        });
      }

      if (path === "/api/public-offers" && request.method === "POST") {
        return await createPublicOffer(request, env);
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
          return json({
            error: "Authentication required."
          }, 401);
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
  },

  async scheduled(_controller, env) {
    try {
      await expirePublicOffers(env);
    } catch (error) {
      logWorkerError(
        "public_offer_expiry_failed",
        error
      );
    }

    try {
      await runDailyDigest(env);
    } catch (error) {
      logWorkerError(
        "daily_digest_failed",
        error
      );
    }
  }
};
