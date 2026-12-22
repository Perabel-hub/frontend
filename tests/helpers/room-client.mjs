import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const shared = new URL("../../features/perabel/shared/", import.meta.url);

export function loadRoomClient(globals = {}, dependencies = {}) {
  const cache = new Map();
  const context = vm.createContext({ process: { env: {} }, setTimeout, clearTimeout, ...globals });
  function load(name) {
    if (Object.hasOwn(dependencies, name)) return dependencies[name];
    if (name.startsWith("@/features/perabel/shared/")) return load("./" + name.split("/").at(-1));
    if (!name.startsWith("./")) throw new Error("Unexpected dependency: " + name);
    if (cache.has(name)) return cache.get(name);
    const exports = {};
    cache.set(name, exports);
    const file = new URL(name + ".ts", shared);
    const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const run = vm.runInContext(`(function(exports, require) {\n${outputText}\n})`, context, { filename: file.pathname });
    run(exports, load);
    return exports;
  }
  return { ...load("./room-socket"), types: load("./types") };
}
