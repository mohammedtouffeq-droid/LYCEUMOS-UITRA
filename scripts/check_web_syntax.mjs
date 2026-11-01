import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const webDir = path.join(repoRoot, "apps", "web");

let ts;
try {
  ts = createRequire(path.join(webDir, "package.json"))("typescript");
} catch {
  try {
    ts = createRequire(import.meta.url)("typescript");
  } catch {
    const globalCandidates = [
      path.join(webDir, "node_modules", "typescript", "lib", "typescript.js"),
      "/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js",
      "/usr/local/lib/node_modules/typescript/lib/typescript.js",
    ];
    const candidate = globalCandidates.find((entry) => fs.existsSync(entry));
    if (!candidate) throw new Error("TypeScript compiler not installed; run npm install in apps/web.");
    ts = await import(candidate);
    ts = ts.default ?? ts;
  }
}

const root = fs.existsSync(path.join(process.cwd(), "app")) 
  ? process.cwd() 
  : (fs.existsSync(path.join(process.cwd(), "apps", "web")) ? path.join(process.cwd(), "apps", "web") : webDir);

const files = [];
function walk(dir){
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (["node_modules",".next"].includes(entry.name)) continue;
    const full = path.join(dir,entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
}
walk(root);
const failures=[];
for(const file of files){
  const source=fs.readFileSync(file,"utf8");
  const kind=file.endsWith(".tsx")?ts.ScriptKind.TSX:ts.ScriptKind.TS;
  if(file.endsWith(".d.ts")){
    const sf=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,kind);
    if(sf.parseDiagnostics?.length){
      failures.push({file, diagnostics:sf.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,"\n"))});
    }
    continue;
  }
  const out=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.Preserve,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},fileName:file,reportDiagnostics:true});
  if(out.diagnostics?.length){
    failures.push({file, diagnostics:out.diagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,"\n"))});
  }
}
if(failures.length){ console.error(JSON.stringify(failures,null,2)); process.exit(1); }
console.log(`Web syntax check PASS: ${files.length} TypeScript/TSX files parsed.`);
