import { cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const webRoot = path.join(repositoryRoot, "apps", "web");
const standaloneWebRoot = path.join(webRoot, ".next", "standalone", "apps", "web");

mkdirSync(standaloneWebRoot, { recursive: true });
cpSync(path.join(webRoot, "public"), path.join(standaloneWebRoot, "public"), {
  recursive: true,
  force: true,
});
cpSync(path.join(webRoot, ".next", "static"), path.join(standaloneWebRoot, ".next", "static"), {
  recursive: true,
  force: true,
});

console.log("Prepared the self-contained ADIFAL AGROVEST standalone web bundle.");
