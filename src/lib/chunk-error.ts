export function isChunkError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if ("name" in error && error.name === "ChunkLoadError") return true;

  return (
    "message" in error &&
    typeof error.message === "string" &&
    /Failed to load chunk|Loading (?:CSS )?chunk|Failed to fetch dynamically imported module/.test(error.message)
  );
}
