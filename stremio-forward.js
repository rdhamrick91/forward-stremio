var WidgetMetadata = {
  id: "stremio.forward.bridge",
  title: "Stremio Bridge",
  description: "Loads Stremio/Plexio catalogs into Forward",
  author: "Dwayne",
  version: "1.0.0",
  requiredVersion: "0.0.1",
  modules: [
    {
      title: "Plexio Catalog",
      description: "Load Plexio or Stremio catalog",
      functionName: "loadCatalog",
      cacheDuration: 1800,
      params: [
        {
          name: "manifestUrl",
          title: "Manifest URL",
          type: "input",
          value: "YOUR_PLEXIO_MANIFEST_URL"
        }
      ]
    }
  ]
};

function getBaseUrl(url) {
  return url.replace(/\/manifest\.json.*$/, "");
}

async function safeGetJson(url) {
  const response = await Widget.http.get(url, {
    headers: {
      "User-Agent": "ForwardWidget/1.0"
    }
  });

  if (!response) {
    throw new Error("No response from " + url);
  }

  const raw = response.data || response.body || response;

  if (typeof raw === "string") {
    return JSON.parse(raw);
  }

  return raw;
}

async function loadCatalog(params) {
  if (!params || !params.manifestUrl) {
    throw new Error("Missing manifest URL");
  }

  const manifestUrl = params.manifestUrl;
  const baseUrl = getBaseUrl(manifestUrl);

  // Load manifest
  const manifest = await safeGetJson(manifestUrl);

  if (!manifest.catalogs || manifest.catalogs.length === 0) {
    throw new Error("No catalogs found in manifest");
  }

  // Use first catalog by default
  const catalog = manifest.catalogs[0];

  const type = catalog.type;
  const catalogId = catalog.id;

  const catalogUrl = `${baseUrl}/catalog/${encodeURIComponent(type)}/${encodeURIComponent(catalogId)}.json`;

  // Load catalog data
  const catalogData = await safeGetJson(catalogUrl);

  if (!catalogData.metas || !Array.isArray(catalogData.metas)) {
    throw new Error("Invalid catalog response");
  }

  // Convert to Forward format
  return catalogData.metas.map(meta => ({
    id: meta.id,
    type: "url",
    title: meta.name || meta.title || "Unknown",
    posterPath: meta.poster || meta.logo || "",
    backdropPath: meta.background || "",
    description: meta.description || "",
    releaseDate: meta.releaseInfo || "",
    mediaType: meta.type === "series" ? "tv" : "movie"
  }));
}
