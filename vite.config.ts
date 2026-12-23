import { defineConfig } from "vite";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { SECTION_PART, SECTION_SOURCE } from "./app/routes/ds-sources";
import { themeWriter } from "./vite-theme-plugin";

// Last commit date on the building checkout, injected at build time so
// the design-system "Last pushed" label auto-derives from git instead
// of being hand-maintained. In CI the deployed build runs from the
// just-pushed commit, so HEAD's commit date IS the push date. Falls
// back to an empty string if git isn't available (the DS page then
// hides the label gracefully).
//
// IMPORTANT — per-section dates need FULL git history. On a shallow
// clone (depth 1, what many deploy hosts do) `git log -- <file>` can
// only see HEAD, so EVERY section collapses onto the deploy date. The
// `prebuild` script (`git fetch --unshallow`) restores history before
// the build. If a host can't fetch, build locally (full clone) and
// upload `dist/` instead.
function lastCommitDate(): string {
  try {
    return execSync("git log -1 --format=%cd --date=format:%Y-%m-%d", { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

// Per-DS-section "last changed": the last commit that touched the section's
// file, or only its part of the file (`SECTION_PART`). Date, subject and hash
// come from git, so nobody keeps them by hand. `anchor` is GitHub's id for a
// file inside a commit (`diff-` + the SHA-256 of its path): the link lands on
// this component's diff and not at the top of a commit with forty files.
// Merges are skipped: their subject says "Merge …" and not what changed.
// A file git does not know yet is skipped and shows no date.
type SectionChange = { date: string; hash: string; subject: string; anchor: string };
function sectionChanges(): Record<string, SectionChange> {
  const out: Record<string, SectionChange> = {};
  for (const [id, file] of Object.entries(SECTION_SOURCE)) {
    const part = SECTION_PART[id];
    const scope = !part ? ["--", file]
      : "lines" in part ? ["-s", `-L${part.lines}:${file}`]
      : [`-G${part.changed}`, "--", file];
    try {
      const [date, hash, subject] = execFileSync(
        "git",
        ["log", "-1", "--no-merges", "--format=%cd%x09%H%x09%s", "--date=format:%Y-%m-%d", ...scope],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      ).trim().split("\t");
      if (hash) out[id] = { date, hash, subject, anchor: `diff-${createHash("sha256").update(file).digest("hex")}` };
    } catch {
      // No git, or the file is not committed yet: no date.
    }
  }
  return out;
}

// GitHub "blob" base for deep-linking each component to its source —
// derived from the origin remote + current branch at build time. e.g.
// "https://github.com/chris-hug/muza-prototypes/blob/main". Falls back
// to "" if git/remote is unavailable (links then hidden).
function repoBlobBase(): string {
  try {
    const remote = execSync("git remote get-url origin", { encoding: "utf8" }).trim();
    const branch = execSync("git rev-parse --abbrev-ref HEAD", { encoding: "utf8" }).trim();
    // Normalise SSH or HTTPS remote → https web URL, strip trailing .git
    const web = remote
      .replace(/^git@github\.com:/, "https://github.com/")
      .replace(/\.git$/, "");
    if (!web.startsWith("http")) return "";
    return `${web}/blob/${branch || "main"}`;
  } catch {
    return "";
  }
}

export default defineConfig({
  define: {
    __LAST_GIT_PUSH__: JSON.stringify(lastCommitDate()),
    __SECTION_LAST_CHANGED__: JSON.stringify(sectionChanges()),
    __REPO_BLOB_BASE__: JSON.stringify(repoBlobBase()),
  },
  plugins: [
    tailwindcss(),
    reactRouter(),
    // Dev-only: the ramp controller's Save button writes through this.
    themeWriter(),
  ],
  build: {
    rollupOptions: {
      /* 268 lines of "Error when using sourcemap for reporting an error" —
         one per file, all at (1:0), which is the `"use client"` line.
         Rollup warns that a module-level directive is ignored when bundling
         (MODULE_LEVEL_DIRECTIVE), then fails to map its own warning back
         through the sourcemap and reports THAT instead. Both are noise:
         the directives are correct to keep — they mark the client boundary
         if SSR is ever turned back on — and nothing is actually wrong.

         Only those two are dropped. Everything else still reaches the
         default handler, including the chunk-size warning, which is a real
         thing to know about a 649KB entry. A build that prints 268 harmless
         errors is a build nobody reads. */
      onwarn(warning, defaultHandler) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return
        if (warning.message?.includes("Error when using sourcemap for reporting an error")) return
        defaultHandler(warning)
      },
    },
  },
  server: {
    port: parseInt(process.env.PORT || "5173"),
    strictPort: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
