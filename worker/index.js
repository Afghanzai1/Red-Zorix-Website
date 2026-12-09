
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        status: "ok",
        database: "connected"
      });
    }

    if (url.pathname === "/api/offers" && request.method === "GET") {
      try {
        const { results } = await env.DB.prepare(
          `SELECT id, role, product_name, quantity, price,
                  delivery_location, procedure_url, submitted_at
           FROM offers
           WHERE status = 'published'
           ORDER BY submitted_at DESC`
        ).all();

        return Response.json(results);
      } catch (error) {
        return Response.json(
          { error: "Unable to retrieve offers" },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
