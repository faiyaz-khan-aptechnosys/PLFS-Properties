export function isMongoConfigured(): boolean {
  return Boolean(
    process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0
  );
}

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (process.env.NODE_ENV !== "production" || !isMongoConfigured()) {
    return "plfs_properties_preview_jwt_secret_key_2026_mumbai";
  }
  throw new Error("JWT_SECRET is missing or too short.");
}
