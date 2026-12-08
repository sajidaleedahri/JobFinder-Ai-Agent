
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        status: "Backend is running",
        project: "JobFinder AI",
        ai_connected: false,
        job_search_connected: false,
        email_connected: false
      });
    }

    return env.ASSETS.fetch(request);
  }
};
