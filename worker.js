
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Backend health check
    if (url.pathname === "/api/health") {
      return Response.json({
        status: "Backend is running",
        project: "JobFinder AI",
        ai_connected: false,
        job_search_connected: true,
        email_connected: false
      });
    }

    // Live job search
    if (url.pathname === "/api/jobs") {
      try {
        const q = (url.searchParams.get("q") || "").trim().toLowerCase();
        const country = (url.searchParams.get("country") || "europe").toLowerCase();
        const visa = url.searchParams.get("visa_sponsorship") === "true";
        const page = Math.max(1, Math.min(20,
          Number(url.searchParams.get("page")) || 1
        ));

        const apiUrl = country === "uk"
          ? "https://www.arbeitnow.co.uk/api/job-board-api"
          : "https://www.arbeitnow.com/api/job-board-api";

        const params = new URLSearchParams({ page: String(page) });
        if (visa) params.set("visa_sponsorship", "true");

        const response = await fetch(
          `${apiUrl}?${params.toString()}`,
          {
            headers: { "Accept": "application/json" }
          }
        );

        if (!response.ok) {
          return Response.json({
            success: false,
            error: "Job provider is temporarily unavailable"
          }, { status: 502 });
        }

        const result = await response.json();
        const jobs = Array.isArray(result.data) ? result.data : [];

        const filtered = q
          ? jobs.filter(job => {
              const searchable = [
                job.title,
                job.company_name,
                job.location,
                job.description,
                ...(job.tags || [])
              ].join(" ").toLowerCase();

              return searchable.includes(q);
            })
          : jobs;

        return Response.json({
          success: true,
          project: "JobFinder AI",
          total: filtered.length,
          page,
          country,
          visa_sponsorship_filter: visa,
          source: apiUrl,
          jobs: filtered,
          notice: "Listings are supplied by Arbeitnow. Check each employer's official page to confirm sponsorship and eligibility."
        });

      } catch (error) {
        return Response.json({
          success: false,
          error: "Could not retrieve jobs",
          details: error.message
        }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
      
