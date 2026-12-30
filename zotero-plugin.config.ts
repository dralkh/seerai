import { defineConfig } from "zotero-plugin-scaffold";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import pkg from "./package.json";
import path from "path";

const ISOGIT_ESM = path.resolve(
  __dirname,
  "node_modules",
  "isomorphic-git",
  "index.js",
);

export default defineConfig({
  source: ["src", "addon"],
  dist: ".scaffold/build",
  name: pkg.config.addonName,
  id: pkg.config.addonID,
  namespace: pkg.config.addonRef,
  updateURL: `https://github.com/{{owner}}/{{repo}}/releases/download/release/${
    pkg.version.includes("-") ? "update-beta.json" : "update.json"
  }`,
  xpiDownloadLink:
    "https://github.com/{{owner}}/{{repo}}/releases/download/{{version}}/{{xpiName}}.xpi",

  release: {
    bumpp: {
      tag: "%s",
      commit: "chore(publish): release %s",
    },
    hooks: {
      // The scaffold only uploads the XPI. Attach the bundled MCP server, the
      // built manifest, and the update manifest to the versioned release too
      // (best-effort: skipped/failed when the release doesn't exist locally).
      "release:done": (ctx: any) => {
        const tag = String(ctx.release.bumpp.tag).replaceAll(
          "%s",
          String(ctx.version),
        );
        const assets = [
          ".scaffold/build/addon/manifest.json",
          "seerai-mcp.cjs",
          ".scaffold/build/update.json",
        ].filter((file) => existsSync(file));
        if (assets.length === 0) return;
        try {
          execFileSync(
            "gh",
            ["release", "upload", tag, ...assets, "--clobber"],
            { stdio: "inherit" },
          );
        } catch (error) {
          process.stderr.write(
            `[release] Failed to upload extra assets: ${error}\n`,
          );
        }
      },
    },
  },

  build: {
    // seerai-mcp.cjs ships inside the XPI so harnesses can spawn it for the MCP
    // research-tool bridge; it is bundled (mcp-server) before this build runs.
    assets: ["addon/**/*.*", "skills/**/*.*", "seerai-mcp.cjs"],
    define: {
      ...pkg.config,
      author: pkg.author,
      description: pkg.description,
      homepage: pkg.homepage,
      buildVersion: pkg.version,
      buildTime: "{{buildTime}}",
    },
    prefs: {
      prefix: pkg.config.prefsPrefix,
    },
    esbuildOptions: [
      {
        entryPoints: ["src/index.ts"],
        define: {
          __env__: `"${process.env.NODE_ENV}"`,
        },
        bundle: true,
        target: "firefox128",
        outfile: `.scaffold/build/addon/content/scripts/${pkg.config.addonRef}.js`,
        plugins: [
          {
            name: "bluebird-frozen-error",
            setup(build) {
              // Mammoth uses Bluebird 3.4.7. Keep its module-local errors and
              // SpiderMonkey stack handling when Gecko freezes the native Error.
              const patches: Record<string, [string, string]> = {
                "errors.js": [
                  'es5.defineProperty(Error, "__BluebirdErrorTypes__", {',
                  'if (Object.isExtensible(Error)) es5.defineProperty(Error, "__BluebirdErrorTypes__", {',
                ],
                "util.js": [
                  'Error["__BluebirdErrorTypes__"].OperationalError',
                  'require("./errors").OperationalError',
                ],
                "debuggability.js": [
                  'typeof Error.stackTraceLimit === "number"',
                  'Object.getOwnPropertyDescriptor(Error, "stackTraceLimit")?.writable === true && typeof Error.stackTraceLimit === "number"',
                ],
              };
              build.onLoad(
                {
                  filter:
                    /[/\\]bluebird[/\\]js[/\\]release[/\\](errors|util|debuggability)\.js$/,
                },
                async ({ path: filename }) => {
                  const source = await readFile(filename, "utf8");
                  const [original, replacement] =
                    patches[path.basename(filename)];
                  if (!source.includes(original)) {
                    throw new Error(
                      `Review the Bluebird compatibility patch for ${filename}`,
                    );
                  }
                  return {
                    contents: source.replaceAll(original, replacement),
                    loader: "js",
                  };
                },
              );
            },
          },
          {
            name: "isomorphic-git-esm",
            setup(build) {
              build.onResolve({ filter: /^isomorphic-git$/ }, () => ({
                path: ISOGIT_ESM,
              }));
            },
          },
        ],
      },
    ],
  },

  test: {
    waitForPlugin: `() => Zotero.${pkg.config.addonInstance}.data.initialized`,
  },

  // If you need to see a more detailed log, uncomment the following line:
  // logLevel: "trace",
});
