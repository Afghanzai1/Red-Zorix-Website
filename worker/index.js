const SESSION_COOKIE = "rz_session";
const SESSION_HOURS = 8;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_ROLES = ["Buyer", "Seller", "Broker"];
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

function generatePersonalReference() {
  const bytes = randomBytes(8);
  const code = Array.from(bytes)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

  return "RZI-" + code;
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
      whatsapp
    FROM offer_contacts
    WHERE reference_no = ?
    LIMIT 1
  `).bind(referenceNo).first();
}

async function createOfferContact(data, env) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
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
          whatsapp
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        referenceNo,
        data.full_name,
        data.company,
        data.role,
        data.country,
        data.email,
        data.whatsapp
      ).run();

      return {
        id: result.meta.last_row_id,
        reference_no: referenceNo,
        full_name: data.full_name,
        company: data.company,
        role: data.role,
        country: data.country,
        email: data.email,
        whatsapp: data.whatsapp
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
  const fullName = normalizeText(data.full_name, 150);
  const company = normalizeText(data.company, 150);
  const email = normalizeText(data.email, 254).toLowerCase();
  const whatsapp = normalizeText(data.whatsapp, 40);
  const memberReferenceNo = normalizeText(data.member_reference_no, 100);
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

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({
        error: "Enter a valid business email."
      }, 400);
    }

    if (
      whatsapp &&
      (
        !/^\+?[0-9()\s.-]+$/.test(whatsapp) ||
        whatsapp.replace(/\D/g, "").length < 7 ||
        whatsapp.replace(/\D/g, "").length > 15
      )
    ) {
      return json({
        error: "Enter a valid WhatsApp number."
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
        whatsapp: whatsapp || ""
      }, env);
      createdIdentity = true;
    }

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
        full_name,
        company,
        email,
        whatsapp,
        member_reference_no,
        terms_accepted,
        expiry_days,
        issued_at,
        expires_at,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 'PUBLISHED')
      ON CONFLICT (submission_key) DO NOTHING
    `).bind(
      submissionKey,
      offerType,
      product,
      quantity,
      price || null,
      location,
      identity.full_name,
      identity.company,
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
      total_offers: totalOffers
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
  }
};
