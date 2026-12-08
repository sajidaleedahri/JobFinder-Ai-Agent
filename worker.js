
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...cors,
          "Content-Type": "application/json"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: cors
      });
    }

    if (url.pathname === "/api/health") {
      return json({
        status: "Backend is running",
        project: "JobFinder AI",
        ai_connected: false,
        job_search_connected: true,
        email_connected: false,
        cors_enabled: true
      });
    }

    if (url.pathname === "/api/jobs") {
      try {
        const keyword = (
          url.searchParams.get("q") || ""
        ).trim().toLowerCase();

        const country = (
          url.searchParams.get("country") || "europe"
        ).toLowerCase();

        const visa =
          url.searchParams.get("visa_sponsorship") === "true";

        const page = Math.max(
          1,
          Math.min(20, Number(url.searchParams.get("page")) || 1)
        );

        const apiUrl = country === "uk"
          ? "https://www.arbeitnow.co.uk/api/job-board-api"
          : "https://www.arbeitnow.com/api/job-board-api";

        const params = new URLSearchParams({
          page: String(page)
        });

        if (visa) {
          params.set("visa_sponsorship", "true");
        }

        const response = await fetch(
          `${apiUrl}?${params.toString()}`,
          {
            headers: {
              "Accept": "application/json"
            }
          }
        );

        if (!response.ok) {
          return json({
            success: false,
            error: "Job provider is temporarily unavailable"
          }, 502);
        }

        const result = await response.json();

        const jobs = Array.isArray(result.data)
          ? result.data
          : [];

        const filtered = keyword
          ? jobs.filter(job => {
              const text = [
                job.title,
                job.company_name,
                job.location,
                job.description,
                ...(job.tags || [])
              ].join(" ").toLowerCase();

              return text.includes(keyword);
            })
          : jobs;

        return json({
          success: true,
          project: "JobFinder AI",
          total: filtered.length,
          page: page,
          country: country,
          visa_sponsorship_filter: visa,
          source: apiUrl,
          jobs: filtered,
          notice: "Visa sponsorship is not guaranteed. Confirm eligibility with the employer."
        });

      } catch (error) {
        return json({
          success: false,
          error: "Could not retrieve jobs",
          details: error.message
        }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
