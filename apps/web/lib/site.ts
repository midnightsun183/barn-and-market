// The working name lives here and nowhere else.
export const NAME = ["Barn", "Market"] as const;
export const SITE_NAME = NAME.join(" & ");
export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
