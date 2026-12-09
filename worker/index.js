

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json({
        status: "ok",
        database: "connected"
      });
    }

    if (url.pathname === "/api/offers" && request.method === "GET") {
      try {
        const { results } = await env.DB.prepare(`
          SELECT id, role, product_name, quantity, price,
                 delivery_location, procedure_url, submitted_at
          FROM offers
          WHERE status = 'published'
          ORDER BY submitted_at DESC
        `).all();

        return Response.json(results);
      } catch (error) {
        return Response.json(
          { error: "Unable to retrieve offers" },
          { status: 500 }
        );
      }
    }

    if (url.pathname === "/api/offers" && request.method === "POST") {
      try {
        const data = await request.json();

        const allowedRoles = ["Buyer", "Seller", "Broker"];

        const role = String(data.role || "").trim();
        const product = String(data.product_name || "").trim();
        const quantity = String(data.quantity || "").trim();
        const price = String(data.price || "").trim();
        const location = String(data.delivery_location || "").trim();
        const procedure = String(data.procedure_url || "").trim();
        const accepted = data.terms_accepted === true;

        if (
          !allowedRoles.includes(role) ||
          !product ||
          !quantity ||
          !price ||
          !location ||
          !procedure ||
          !accepted
        ) {
          return Response.json(
            { error: "Please complete all required fields and accept the terms." },
            { status: 400 }
          );
        }

        if (
          product.length > 150 ||
          quantity.length > 100 ||
          price.length > 100 ||
          location.length > 200 ||
          procedure.length > 2000
        ) {
          return Response.json(
            { error: "One or more fields are too long." },
            { status: 400 }
          );
        }

        const result = await env.DB.prepare(`
          INSERT INTO offers (
            role,
            product_name,
            quantity,
            price,
            delivery_location,
            procedure_url,
            terms_accepted,
            status
          )
          VALUES (?, ?, ?, ?, ?, ?, 1, 'published')
        `).bind(
          role,
          product,
          quantity,
          price,
          location,
          procedure
        ).run();

        return Response.json({
          success: true,
          message: "Offer published successfully.",
          offer_id: result.meta.last_row_id
        }, { status: 201 });

      } catch (error) {
        return Response.json(
          { error: "Unable to publish offer. Please check the submitted data." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
