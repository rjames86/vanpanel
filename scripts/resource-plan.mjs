// Decide how to register the bundle in Home Assistant's Lovelace resources.
const pathOf = (url) => url.split("?")[0];

export function planResource(resources, newUrl) {
  const path = pathOf(newUrl);
  const matches = resources.filter((r) => pathOf(r.url) === path);
  if (matches.length === 0) return { op: "create" };
  if (matches.length === 1 && matches[0].url === newUrl) return { op: "none" };
  const [first, ...rest] = matches;
  return { op: "update", id: first.id, duplicates: rest.map((r) => r.id) };
}
