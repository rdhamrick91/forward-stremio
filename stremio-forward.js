var WidgetMetadata = {
  id: "plexio.forward.bridge",
  title: "Plexio Bridge",
  description: "Loads your Plexio catalogs into Forward",
  author: "Dwayne",
  version: "1.0.1",
  requiredVersion: "0.0.1",
  modules: [
    {
      title: "Plexio Catalog",
      description: "Load your Plexio library",
      functionName: "loadCatalog",
      cacheDuration: 1800,
      params: []
    }
  ]
};

const PLEXIO_MANIFEST_URL = "https://plexio.stream/94415f7c-5c93-4b36-aec4-5bab946be477/eyJzZXJ2ZXJOYW1lIjoiSm9jZWx5bi5HcmltZXMiLCJkaXNjb3ZlcnlVcmwiOiJodHRwczovL3BsZXgtbnYzLmNvbW11bml0eWNkbi5jb206NDQzIiwic3RyZWFtaW5nVXJsIjoiaHR0cHM6Ly9wbGV4LW52My5jb21tdW5pdHljZG4uY29tOjQ0MyIsInNlY3Rpb25zIjpbeyJrZXkiOiIxIiwidGl0bGUiOiJNb3ZpZXMiLCJ0eXBlIjoibW92aWUifSx7ImtleSI6IjYiLCJ0aXRsZSI6Ik1vdmllcyAtIDRLIiwidHlwZSI6Im1vdmllIn0seyJrZXkiOiIyMyIsInRpdGxlIjoiTW92aWVzIC0gUmVtdXgiLCJ0eXBlIjoibW92aWUifSx7ImtleSI6IjI0IiwidGl0bGUiOiJNb3ZpZXMgLSBSZW11eCA0SyIsInR5cGUiOiJtb3ZpZSJ9LHsia2V5IjoiMTQiLCJ0aXRsZSI6IlNwb3J0cyAtIFBQViIsInR5cGUiOiJtb3ZpZSJ9LHsia2V5IjoiMTAiLCJ0aXRsZSI6IkFuaW1lIiwidHlwZSI6InNob3cifSx7ImtleSI6IjkiLCJ0aXRsZSI6IktpZHMiLCJ0eXBlIjoic2hvdyJ9LHsia2V5IjoiMyIsInRpdGxlIjoiVFYgU2hvd3MiLCJ0eXBlIjoic2hvdyJ9LHsia2V5IjoiNyIsInRpdGxlIjoiVFYgU2hvd3MgLSA0SyIsInR5cGUiOiJzaG93In0seyJrZXkiOiIyNSIsInRpdGxlIjoiVFYgU2hvd3MgLSBSZW11eCIsInR5cGUiOiJzaG93In0seyJrZXkiOiIyNiIsInRpdGxlIjoiVFYgU2hvd3MgLSBSZW11eCA0SyIsInR5cGUiOiJzaG93In1dLCJpbmNsdWRlVHJhbnNjb2RlT3JpZ2luYWwiOmZhbHNlLCJpbmNsdWRlVHJhbnNjb2RlRG93biI6ZmFsc2UsImluY2x1ZGVQbGV4VHYiOnRydWUsInZlcnNpb24iOiIwLjEuMTUiLCJhY2Nlc3NUb2tlbiI6ImtBMkpLQjFBMjZpMmE0RmtHenNTIn0=/manifest.json";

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

async function loadCatalog() {
  const manifestUrl = PLEXIO_MANIFEST_URL;
  const baseUrl = getBaseUrl(manifestUrl);

  // Load manifest
  const manifest = await safeGetJson(manifestUrl);

  if (!manifest.catalogs || manifest.catalogs.length === 0) {
    throw new Error("No catalogs found in Plexio manifest");
  }

  // Prefer Movies first, fallback to first catalog
  let catalog =
    manifest.catalogs.find(c => c.type === "movie") ||
    manifest.catalogs[0];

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
