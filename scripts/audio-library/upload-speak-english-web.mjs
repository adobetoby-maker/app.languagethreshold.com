/** Publish the immutable web Speak packs to the project's audio bucket. */
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = process.argv[2];
if (!root) throw new Error("Pass the packaged web audio directory.");
const project = "pollhlkgltdkdskdzsgd";
const bucket = "speak-english";
const keys = JSON.parse(
  execFileSync(
    "/opt/homebrew/bin/supabase",
    ["projects", "api-keys", "--project-ref", project, "--output", "json"],
    { stdio: ["ignore", "pipe", "pipe"] },
  ),
);
const key = keys.find((row) => row.name === "service_role" && !row.disabled)?.api_key;
if (!key) throw new Error("Project Storage credentials are unavailable.");
const db = createClient(`https://${project}.supabase.co`, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const current = await db.storage.getBucket(bucket);
if (!current.data) {
  if (String(current.error?.statusCode) !== "404")
    throw new Error(`Cannot inspect Speak bucket: ${current.error?.message}`);
  const created = await db.storage.createBucket(bucket, {
    public: true,
    allowedMimeTypes: ["application/octet-stream", "application/json"],
  });
  if (created.error) throw new Error(`Cannot create Speak bucket: ${created.error.message}`);
} else if (!current.data.public) {
  throw new Error("The Speak bucket exists and is private.");
}

const storage = db.storage.from(bucket);
const files = [];
for (const voice of ["female", "male"]) {
  const names = await readdir(join(root, voice));
  if (names.length !== 512) throw new Error(`Incomplete web pack: ${voice}`);
  for (const name of names) files.push({ voice, name });
}
let next = 0;
let finished = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < files.length) {
      const { voice, name } = files[next++];
      const file = await readFile(join(root, voice, name));
      const object = `v1/${voice}/${name}`;
      const { error } = await storage.upload(object, file, {
        contentType: name.endsWith(".json") ? "application/json" : "application/octet-stream",
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) {
        // A resumed upload may encounter an already-published immutable object.
        const response = await fetch(storage.getPublicUrl(object).data.publicUrl, {
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok || !file.equals(Buffer.from(await response.arrayBuffer()))) {
          throw new Error(`Cannot upload ${object}: ${error.message}`);
        }
      }
      finished++;
      if (finished % 64 === 0) console.log(`${finished}/${files.length} uploaded`);
    }
  }),
);
