import { StudioFilesMap } from "../types/studio";

export function bundleStudioFiles(files: StudioFilesMap): string {
  const html = files["index.html"] || "<!doctype html><html><body><h1>Sin index.html</h1></body></html>";
  const css = files["styles.css"] || "";
  const js = files["app.js"] || "";

  let bundled = html;

  if (css) {
    const styleTag = `<style>\n${css}\n</style>`;
    if (/<link[^>]+href=["']styles\.css["'][^>]*>/i.test(bundled)) {
      bundled = bundled.replace(/<link[^>]+href=["']styles\.css["'][^>]*>/i, styleTag);
    } else if (bundled.includes("</head>")) {
      bundled = bundled.replace("</head>", `${styleTag}\n</head>`);
    } else {
      bundled = `${styleTag}\n${bundled}`;
    }
  }

  if (js) {
    const scriptTag = `<script>\n${js}\n</script>`;
    if (/<script[^>]+src=["']app\.js["'][^>]*><\/script>/i.test(bundled)) {
      bundled = bundled.replace(/<script[^>]+src=["']app\.js["'][^>]*><\/script>/i, scriptTag);
    } else if (bundled.includes("</body>")) {
      bundled = bundled.replace("</body>", `${scriptTag}\n</body>`);
    } else {
      bundled = `${bundled}\n${scriptTag}`;
    }
  }

  return bundled;
}
