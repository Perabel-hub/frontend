/* Webpack loads this test-only loader through its CommonJS loader API. */
/* eslint-disable @typescript-eslint/no-require-imports */
const ts = require("typescript");
const { bundle } = require("lightningcss");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

module.exports = function(source) {
  if (this.resourcePath.endsWith(".css")) {
    const css = bundle({ filename: this.resourcePath, minify: false }).code.toString().replace(/url\((["']?)\/([^)'"\s]+)\1\)/g,
      (_match, _quote, asset) => `url("${pathToFileURL(path.join(__dirname, '../../public', asset)).href}")`);
    return `const style = document.createElement("style"); style.textContent = ${JSON.stringify(css)}; document.head.append(style);`;
  }
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    fileName: this.resourcePath,
  }).outputText;
};
