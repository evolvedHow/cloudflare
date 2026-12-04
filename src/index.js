import routes from "../routes.json";

const MAIN_SITE = "https://www.claritypath.us";

// Longest matching prefix wins, so "/app/tax-talaivaa" beats "/app".
function findRoute(pathname) {
  return Object.entries(routes)
    .sort((a, b) => b[0].length - a[0].length)
    .find(
      ([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/")
    );
}

// Helper to proxy a request to a target base URL and rewrite relative redirects
async function proxyToTarget(request, url, prefix, rawBaseUrl) {
  const base = new URL(rawBaseUrl);
  const originHost = base.host;
  const originBase = base.pathname.replace(/\/$/, "");
  const remaining = url.pathname.slice(prefix.length);

  const targetUrl = new URL(`https://${originHost}`);
  targetUrl.pathname = `${originBase}${remaining}` || "/";
  targetUrl.search = url.search;

  const upstream = await fetch(new Request(targetUrl, request), {
    redirect: "manual",
  });

  // Rewrite redirects that point back at the same site
  const location = upstream.headers.get("Location");

  if (location && upstream.status >= 300 && upstream.status < 400) {
    const redirected = new URL(location, targetUrl);

    if (
      redirected.hostname === originHost &&
      (originBase === "" ||
        redirected.pathname === originBase ||
        redirected.pathname.startsWith(originBase + "/"))
    ) {
      const publicPath =
        prefix + redirected.pathname.slice(originBase.length);

      const headers = new Headers(upstream.headers);
      headers.set(
        "Location",
        publicPath + redirected.search + redirected.hash
      );

      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers,
      });
    }
  }

  return new Response(upstream.body, upstream);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Main Google Site
    if (pathname === "/") {
      return Response.redirect(MAIN_SITE, 302);
    }

    const match = findRoute(pathname);
    if (!match) {
      return new Response("ClarityPath: Route not found", { status: 404 });
    }

    const [prefix, dest] = match;

    if (!dest.main_url) {
      return new Response("ClarityPath: Route missing main_url", { status: 404 });
    }

    // 1. Try main_url
    try {
      const mainRes = await proxyToTarget(request, url, prefix, dest.main_url);

      // If found (not 404), return it immediately
      if (mainRes.status !== 404) {
        return mainRes;
      }
    } catch (err) {
      // Network/DNS error on main_url; fall through to backup_url
    }

    // 2. Fallback to backup_url if main_url returned 404 or threw an error
    if (dest.backup_url) {
      try {
        const backupRes = await proxyToTarget(
          request,
          url,
          prefix,
          dest.backup_url
        );

        if (backupRes.status !== 404) {
          return backupRes;
        }
      } catch (err) {
        // Network/DNS error on backup_url; fall through to 404
      }
    }

    // 3. Neither succeeded
    return new Response("ClarityPath: Not found", { status: 404 });
  },
};
