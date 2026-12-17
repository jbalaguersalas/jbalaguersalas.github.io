// Builds the files that come from HTML, using Edge in headless mode:
//   cv/CV-Shema-Full-Stack-Junior.pdf       designed CV, public (no phone)
//   cv/CV-Shema-Full-Stack-Junior-ATS.pdf   sober one-column CV for job portals
//   img/og.png                              preview image for social networks
//   ~/Desktop/DOCUMENTOS/CV-privado/        private copies with the phone number (never in the repo)
//
// Usage: node tools/build.mjs
// The private copies are only built if ~/Desktop/DOCUMENTOS/CV-privado/contacto.json exists:
//   { "phone": "+34 ...", "photo": "C:/Users/tu-usuario/Desktop/foto.png" }
// "photo" goes in the private ATS CV. Write an absolute path: a plain name like "foto.png"
// would resolve from the current folder, not from the repo. The designed CV already shows cv/foto.png.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");
const PRIVATE_DIR = join(homedir(), "Desktop", "DOCUMENTOS", "CV-privado");
const PHONE_ICON = '<span class="icon" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 2.5h2l1 3-1.5 1a8 8 0 0 0 4 4l1-1.5 3 1v2a1.5 1.5 0 0 1-1.6 1.5A11.5 11.5 0 0 1 2.5 4.1 1.5 1.5 0 0 1 4 2.5Z"/></svg></span>';

// name: cv/<name>.html + cv/<name>.css; file: PDF name; photo: key in contacto.json; suffix: private file name
const CVS = [
  { name: "cv", file: "CV-Shema-Full-Stack-Junior", photo: null, phoneIcon: PHONE_ICON, suffix: "" },
  { name: "cv-ats", file: "CV-Shema-Full-Stack-Junior-ATS", photo: "photo", phoneIcon: "", suffix: "-ATS" },
];

const edge = findEdge();
for (const cv of CVS) printPdf(join(ROOT, `cv/${cv.name}.html`), join(ROOT, `cv/${cv.file}.pdf`));
screenshot(join(ROOT, "tools/og.html"), join(ROOT, "img/og.png"), 1200, 630);
buildPrivateCvs();

function buildPrivateCvs() {
  const configFile = join(PRIVATE_DIR, "contacto.json");
  if (!existsSync(configFile)) return console.log("No private contact file: skipping the private CVs.");
  const contact = JSON.parse(readFileSync(configFile, "utf8"));
  const fontsUrl = pathToFileURL(join(ROOT, "cv/fonts")).href;
  for (const cv of CVS) {
    // The private copy lives elsewhere: inline its CSS and point fonts and images back at the repo
    const css = readFileSync(join(ROOT, `cv/${cv.name}.css`), "utf8").replaceAll("url(fonts/", `url(${fontsUrl}/`);
    const photo = contact[cv.photo];
    const phone = `<li>${cv.phoneIcon}<a href="tel:${contact.phone.replace(/\s/g, "")}">${contact.phone}</a></li>`;
    const html = readFileSync(join(ROOT, `cv/${cv.name}.html`), "utf8")
      // The private copy uses an inline <style> and file:// images, which the public CSP would block
      .replace(/ *<meta http-equiv="Content-Security-Policy"[^>]*>\r?\n/, "")
      .replace(`<link rel="stylesheet" href="${cv.name}.css">`, `<style>\n${css}</style>`)
      .replace('src="foto.png"', `src="${pathToFileURL(join(ROOT, "cv/foto.png")).href}"`)
      .replace("<!-- private:phone -->", phone)
      .replace("<!-- private:photo -->", photo ? `<img class="photo" src="${pathToFileURL(photo).href}" alt="">` : "");
    const target = join(PRIVATE_DIR, `cv-privado${cv.suffix}.html`);
    writeFileSync(target, html);
    printPdf(target, join(PRIVATE_DIR, `CV-Jose-Manuel-Balaguer-Salas${cv.suffix}.pdf`));
  }
}

// Edge prints to a temp file first: it fails silently if the target is locked (a PDF
// left open in a viewer), so the copy is what reports that error
function printPdf(html, pdf) {
  const temp = join(tmpdir(), `portfolio-build-${Date.now()}.pdf`);
  runEdge("--no-pdf-header-footer", `--print-to-pdf=${temp}`, pathToFileURL(html).href);
  if (!existsSync(temp)) throw new Error(`Edge did not print ${html}`);
  try {
    copyFileSync(temp, pdf);
  } catch (error) {
    throw new Error(`Cannot write ${pdf}. Close it if it is open in a PDF viewer or browser tab. (${error.code})`, { cause: error });
  } finally {
    rmSync(temp, { force: true });
  }
  console.log("PDF:", pdf);
}

function screenshot(html, png, width, height) {
  runEdge(`--screenshot=${png}`, `--window-size=${width},${height}`, "--hide-scrollbars", pathToFileURL(html).href);
  console.log("Image:", png);
}

function runEdge(...args) {
  execFileSync(edge, [
    "--headless=new", "--disable-gpu", "--no-first-run",
    `--user-data-dir=${join(tmpdir(), "portfolio-build-edge")}`,
    "--virtual-time-budget=10000", // gives fonts and images time to load
    ...args,
  ], { stdio: "ignore" });
}

function findEdge() {
  const base = "C:/Program Files (x86)/Microsoft";
  const candidates = [
    process.env.EDGE_PATH,
    `${base}/Edge/Application/msedge.exe`,
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    // Some installs only keep the binary in a versioned EdgeCore folder
    ...(existsSync(`${base}/EdgeCore`) ? readdirSync(`${base}/EdgeCore`).map((v) => `${base}/EdgeCore/${v}/msedge.exe`) : []),
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) throw new Error("Edge not found. Set EDGE_PATH to msedge.exe");
  return found;
}
