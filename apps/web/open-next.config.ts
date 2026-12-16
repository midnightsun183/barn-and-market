import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Every page is drawn per visit. The few prebuilt files (icons, manifest) are read from the uploaded assets.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
