// Each document format can evolve independently. Missing versions predate v1.
export const versions = Object.freeze({ repository: 1, metadata: 1, catalog: 1 });

export function checkVersion(kind, data) {
  const version = data?.schemaVersion;
  if (version !== undefined && version !== versions[kind]) {
    throw Error(`Unsupported ${kind} schemaVersion ${JSON.stringify(version)}. Expected ${versions[kind]}; update Dumb-9 or use a compatible file.`);
  }
}
