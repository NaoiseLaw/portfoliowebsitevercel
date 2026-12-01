// Test-only module hooks: lets `node --test` load this app's TypeScript and TSX
// (including the "@/" alias) with the TypeScript compiler already installed.
// No extra dependency and nothing here ships to production. Needs Node 22.15+.
//
// Run: node --import ./src/lib/testing/register.mjs --test "src/lib/**/*.test.ts"
import { registerHooks } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import ts from "typescript";

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SUFFIXES = ["", ".ts", ".tsx", ".js", "/index.ts", "/index.tsx", "/index.js"];

const isOurSource = (url) =>
  Boolean(url) && url.startsWith(pathToFileURL(srcDir).href) && !url.includes("/node_modules/");

const findFile = (base) =>
  SUFFIXES.map((suffix) => base + suffix).find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isAlias = specifier.startsWith("@/");
    const isRelative = specifier.startsWith("./") || specifier.startsWith("../");

    if (isAlias || (isRelative && isOurSource(context.parentURL))) {
      const base = isAlias
        ? path.join(srcDir, specifier.slice(2))
        : path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      const file = findFile(base);
      if (file) return nextResolve(pathToFileURL(file).href, context);
    }

    try {
      return nextResolve(specifier, context);
    } catch (error) {
      // Packages without an "exports" map (for example next/server) need ".js".
      if (isOurSource(context.parentURL) && !isRelative && !specifier.endsWith(".js")) {
        return nextResolve(`${specifier}.js`, context);
      }
      throw error;
    }
  },

  load(url, context, nextLoad) {
    if (!isOurSource(url) || !/\.tsx?$/.test(url)) return nextLoad(url, context);

    const fileName = fileURLToPath(url);
    const { outputText } = ts.transpileModule(readFileSync(fileName, "utf8"), {
      fileName,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
