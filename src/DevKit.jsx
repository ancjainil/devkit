import { useState, useCallback, useEffect, useRef, useMemo } from "react";

/* ═══════════════════════════════════════════════════════════════
   DEVKIT v2.0 — Production Developer Toolkit
   Design: Industrial precision meets terminal warmth
   Font: IBM Plex Mono (display) + IBM Plex Sans (body)
   ═══════════════════════════════════════════════════════════════ */

const FONT_LINK = "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap";

const T = {
  bg: "#09090b", bgCard: "#111113", bgInput: "#0c0c0e", bgHover: "#18181b",
  border: "#1e1e24", borderFocus: "#3b82f6", borderSubtle: "#16161a",
  text: "#e4e4e7", textMuted: "#71717a", textDim: "#52525b",
  accent: "#3b82f6", accentSoft: "#1d4ed8", accentGlow: "#3b82f620",
  green: "#22c55e", red: "#ef4444", yellow: "#eab308", orange: "#f97316",
  surface: "#131316",
};

const TOOLS = [
  { id: "json", name: "JSON Formatter", desc: "Format, minify, validate & auto-fix JSON with path navigation", icon: "{ }", cat: "Transform", keys: "⌘1" },
  { id: "jwt", name: "JWT Inspector", desc: "Decode, inspect & validate JWT tokens with expiry checking", icon: "jwt", cat: "Decode", keys: "⌘2" },
  { id: "base64", name: "Base64 Codec", desc: "Encode/decode Base64 with UTF-8 support", icon: "b64", cat: "Encode", keys: "⌘3" },
  { id: "url", name: "URL Codec", desc: "Encode/decode URLs with component breakdown", icon: "url", cat: "Encode", keys: "⌘4" },
  { id: "hash", name: "Hash Generator", desc: "Generate SHA-1, SHA-256, SHA-512 & compare hashes", icon: "sha", cat: "Crypto", keys: "⌘5" },
  { id: "uuid", name: "UUID Generator", desc: "Bulk generate v4 UUIDs with format options", icon: "uid", cat: "Generate", keys: "⌘6" },
  { id: "regex", name: "Regex Tester", desc: "Live regex testing with match highlighting & group capture", icon: "/.*/", cat: "Text", keys: "⌘7" },
  { id: "diff", name: "Text Diff", desc: "Side-by-side text comparison with line-level diff", icon: "dif", cat: "Text", keys: "⌘8" },
  { id: "color", name: "Color Converter", desc: "HEX, RGB, HSL, Tailwind conversion with shade scale", icon: "clr", cat: "Design", keys: "⌘9" },
  { id: "ts", name: "Unix Timestamp", desc: "Live clock, convert between unix & human dates", icon: "utc", cat: "Time" },
  { id: "md", name: "Markdown Preview", desc: "Live markdown to HTML rendering", icon: "md", cat: "Text" },
  { id: "lorem", name: "Lorem Generator", desc: "Generate placeholder text by words, sentences, paragraphs", icon: "txt", cat: "Generate" },
  { id: "pwd", name: "Password Generator", desc: "Cryptographically secure passwords with entropy scoring", icon: "key", cat: "Crypto" },
  { id: "cron", name: "Cron Parser", desc: "Parse & explain cron expressions with presets", icon: "cro", cat: "Time" },
  { id: "http", name: "HTTP Reference", desc: "Searchable HTTP status codes with descriptions", icon: "htp", cat: "Reference" },
  { id: "html", name: "HTML Encode", desc: "Encode/decode HTML entities for safe embedding", icon: "htm", cat: "Encode" },
  { id: "sql", name: "SQL Formatter", desc: "Format and beautify SQL queries", icon: "sql", cat: "Transform" },
  { id: "css", name: "CSS Minifier", desc: "Minify & beautify CSS stylesheets", icon: "css", cat: "Transform" },
  { id: "chars", name: "String Inspector", desc: "Character count, word count, byte size, line analysis", icon: "chr", cat: "Text" },
  { id: "epoch", name: "Epoch Converter", desc: "Batch convert epoch timestamps to readable dates", icon: "epo", cat: "Time" },
  { id: "escape", name: "String Escape", desc: "Escape/unescape strings for JSON, HTML, URL, Shell", icon: "esc", cat: "Encode" },
  { id: "number", name: "Number Base", desc: "Convert between binary, octal, decimal, hex", icon: "0x", cat: "Transform" },
  { id: "yaml", name: "YAML ↔ JSON", desc: "Convert between YAML and JSON formats", icon: "yml", cat: "Transform" },
];

const CATS = ["All", ...Array.from(new Set(TOOLS.map(t => t.cat)))];

// ═══════════════════ UTILITY FUNCTIONS ═══════════════════

function formatJSON(str, indent = 2) {
  try {
    const parsed = JSON.parse(str);
    return { result: JSON.stringify(parsed, null, indent), error: null, parsed };
  } catch (e) {
    let fixed = str.replace(/'/g, '"').replace(/,\s*([}\]])/g, '$1').replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":');
    try {
      const parsed = JSON.parse(fixed);
      return { result: JSON.stringify(parsed, null, indent), error: null, parsed, autoFixed: true };
    } catch { return { result: null, error: e.message, parsed: null }; }
  }
}
function minifyJSON(str) {
  try { return { result: JSON.stringify(JSON.parse(str)), error: null }; }
  catch (e) { return { result: null, error: e.message }; }
}
function validateJSON(str) {
  try { JSON.parse(str); return { valid: true, error: null }; }
  catch (e) { return { valid: false, error: e.message }; }
}
function decodeJWT(token) {
  try {
    const parts = token.trim().split(".");
    if (parts.length < 2) return { error: "Invalid JWT — need at least 2 parts separated by dots" };
    const dec = (s) => {
      let b = s.replace(/-/g, "+").replace(/_/g, "/");
      while (b.length % 4) b += "=";
      return JSON.parse(atob(b));
    };
    const header = dec(parts[0]);
    const payload = dec(parts[1]);
    const now = Math.floor(Date.now() / 1000);
    let status = "valid";
    if (payload.exp && payload.exp < now) status = "expired";
    if (payload.nbf && payload.nbf > now) status = "not_yet_valid";
    return { header, payload, status, error: null };
  } catch (e) { return { error: e.message }; }
}
function toBase64(s) { try { return btoa(unescape(encodeURIComponent(s))); } catch { return "Encoding error"; } }
function fromBase64(s) { try { return decodeURIComponent(escape(atob(s.replace(/\s/g, "")))); } catch { return "Decoding error — invalid Base64"; } }
async function hashStr(algo, str) {
  const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}
function genUUID() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = crypto.getRandomValues(new Uint8Array(1))[0] & (c === "x" ? 0xf : 0x3) | (c === "y" ? 0x8 : 0);
    return r.toString(16);
  });
}
function genPassword(len = 24, opts = { upper: true, lower: true, digits: true, symbols: true }) {
  let chars = "";
  if (opts.lower) chars += "abcdefghijklmnopqrstuvwxyz";
  if (opts.upper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (opts.digits) chars += "0123456789";
  if (opts.symbols) chars += "!@#$%^&*()-_=+[]{}|;:,.<>?";
  if (!chars) chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, v => chars[v % chars.length]).join("");
}
function calcEntropy(pwd) {
  let pool = 0;
  if (/[a-z]/.test(pwd)) pool += 26;
  if (/[A-Z]/.test(pwd)) pool += 26;
  if (/[0-9]/.test(pwd)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pwd)) pool += 32;
  return Math.round(pwd.length * Math.log2(pool || 1));
}
const LOREM = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum".split(" ");
function genLorem(n, unit = "words") {
  if (unit === "words") return Array.from({ length: n }, (_, i) => LOREM[i % LOREM.length]).join(" ");
  if (unit === "sentences") return Array.from({ length: n }, () => {
    const len = 8 + Math.floor(Math.random() * 12);
    const s = Array.from({ length: len }, () => LOREM[Math.floor(Math.random() * LOREM.length)]).join(" ");
    return s.charAt(0).toUpperCase() + s.slice(1) + ".";
  }).join(" ");
  return Array.from({ length: n }, () => genLorem(3 + Math.floor(Math.random() * 4), "sentences")).join("\n\n");
}
function parseCron(expr) {
  const p = expr.trim().split(/\s+/);
  if (p.length < 5 || p.length > 7) return { error: "Need 5-7 fields: min hour dom month dow [year]", fields: null };
  const names = ["Minute (0-59)", "Hour (0-23)", "Day of Month (1-31)", "Month (1-12)", "Day of Week (0-6)", "Year"];
  return { error: null, fields: p.map((v, i) => ({ name: names[i] || `Field ${i}`, value: v })) };
}
const HTTP_CODES = {
  100:"Continue",101:"Switching Protocols",102:"Processing",103:"Early Hints",
  200:"OK",201:"Created",202:"Accepted",204:"No Content",206:"Partial Content",
  301:"Moved Permanently",302:"Found",303:"See Other",304:"Not Modified",307:"Temporary Redirect",308:"Permanent Redirect",
  400:"Bad Request",401:"Unauthorized",403:"Forbidden",404:"Not Found",405:"Method Not Allowed",
  406:"Not Acceptable",408:"Request Timeout",409:"Conflict",410:"Gone",411:"Length Required",
  413:"Payload Too Large",414:"URI Too Long",415:"Unsupported Media Type",418:"I'm a Teapot",
  422:"Unprocessable Entity",429:"Too Many Requests",431:"Header Fields Too Large",451:"Unavailable For Legal Reasons",
  500:"Internal Server Error",501:"Not Implemented",502:"Bad Gateway",503:"Service Unavailable",504:"Gateway Timeout",511:"Network Authentication Required",
};
const HTTP_DESC = {
  200:"The request succeeded.",201:"A new resource was created.",204:"No content to return.",
  301:"The resource has permanently moved.",302:"The resource is temporarily at a different URI.",304:"The resource hasn't changed since last request.",
  400:"The server can't process the request due to client error.",401:"Authentication is required.",403:"The server understood but refuses to authorize.",404:"The requested resource doesn't exist.",
  405:"The HTTP method isn't allowed for this resource.",409:"Request conflicts with current server state.",410:"The resource is permanently gone.",
  418:"I'm a teapot (RFC 2324).",422:"The request was well-formed but semantically incorrect.",429:"Too many requests — rate limited.",
  500:"An unexpected server error occurred.",502:"Invalid response from an upstream server.",503:"The server is temporarily unavailable.",504:"Upstream server didn't respond in time.",
};
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  if (h.length === 3) return hexToRgb("#" + h[0]+h[0]+h[1]+h[1]+h[2]+h[2]);
  return { r: parseInt(h.substring(0,2),16)||0, g: parseInt(h.substring(2,4),16)||0, b: parseInt(h.substring(4,6),16)||0 };
}
function rgbToHsl(r, g, b) {
  r/=255; g/=255; b/=255;
  const max=Math.max(r,g,b), min=Math.min(r,g,b); let h=0,s,l=(max+min)/2;
  if(max===min){s=0}else{const d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);
  switch(max){case r:h=((g-b)/d+(g<b?6:0))/6;break;case g:h=((b-r)/d+2)/6;break;case b:h=((r-g)/d+4)/6;break;}}
  return{h:Math.round(h*360),s:Math.round(s*100),l:Math.round(l*100)};
}
function textDiff(a, b) {
  const al = a.split("\n"), bl = b.split("\n"), result = [];
  const max = Math.max(al.length, bl.length);
  for (let i = 0; i < max; i++) {
    if (i >= al.length) result.push({ type: "add", line: bl[i], num: i+1 });
    else if (i >= bl.length) result.push({ type: "del", line: al[i], num: i+1 });
    else if (al[i] !== bl[i]) result.push({ type: "mod", old: al[i], new: bl[i], num: i+1 });
    else result.push({ type: "same", line: al[i], num: i+1 });
  }
  return result;
}
function renderMd(t) {
  return t
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/^### (.+)$/gm,'<h3 style="font-size:16px;font-weight:700;margin:16px 0 8px;color:#e4e4e7">$1</h3>')
    .replace(/^## (.+)$/gm,'<h2 style="font-size:20px;font-weight:700;margin:20px 0 10px;color:#e4e4e7">$1</h2>')
    .replace(/^# (.+)$/gm,'<h1 style="font-size:24px;font-weight:700;margin:24px 0 12px;color:#e4e4e7">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")
    .replace(/\*(.+?)\*/g,"<em>$1</em>")
    .replace(/`(.+?)`/g,`<code style="background:${T.bgInput};padding:2px 6px;border-radius:3px;font-size:0.88em;font-family:'IBM Plex Mono',monospace">$1</code>`)
    .replace(/^\- (.+)$/gm,`<div style="padding:2px 0 2px 16px;border-left:2px solid ${T.border}">$1</div>`)
    .replace(/^(?!<[hdc])(.*\S.*)$/gm,"<p style='margin:8px 0;line-height:1.7'>$1</p>");
}
function formatSQL(sql) {
  const kw = ['SELECT','FROM','WHERE','AND','OR','JOIN','LEFT JOIN','RIGHT JOIN','INNER JOIN','OUTER JOIN','ON','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','INSERT INTO','VALUES','UPDATE','SET','DELETE FROM','CREATE TABLE','ALTER TABLE','DROP TABLE','UNION','UNION ALL','AS','IN','NOT','NULL','IS','BETWEEN','LIKE','EXISTS','CASE','WHEN','THEN','ELSE','END','DISTINCT','COUNT','SUM','AVG','MAX','MIN','WITH'];
  let result = sql.replace(/\s+/g,' ').trim();
  kw.forEach(k => { result = result.replace(new RegExp(`\\b${k}\\b`,'gi'), `\n${k.toUpperCase()}`); });
  result = result.replace(/,/g, ',\n  ');
  return result.trim();
}
function minifyCSS(css) { return css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,])\s*/g,'$1').replace(/;}/g,'}').trim(); }
function beautifyCSS(css) {
  return css.replace(/\s*{\s*/g,' {\n  ').replace(/\s*}\s*/g,'\n}\n').replace(/;\s*/g,';\n  ').replace(/\n  \n/g,'\n').trim();
}
function escapeHTML(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;'); }
function unescapeHTML(s) { return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&#x27;/g,"'").replace(/&#x2F;/g,'/'); }
function simpleYamlToJson(yaml) {
  try {
    const lines = yaml.split('\n').filter(l => l.trim() && !l.trim().startsWith('#'));
    const obj = {};
    for (const line of lines) {
      const match = line.match(/^(\s*)([^:]+):\s*(.*)$/);
      if (match) {
        let val = match[3].trim();
        if (val === 'true') val = true;
        else if (val === 'false') val = false;
        else if (val === 'null' || val === '~') val = null;
        else if (!isNaN(val) && val !== '') val = Number(val);
        obj[match[2].trim()] = val;
      }
    }
    return { result: JSON.stringify(obj, null, 2), error: null };
  } catch (e) { return { result: null, error: e.message }; }
}
function jsonToYaml(json) {
  try {
    const obj = JSON.parse(json);
    const toYaml = (o, indent = 0) => {
      const sp = '  '.repeat(indent);
      if (Array.isArray(o)) return o.map(v => `${sp}- ${typeof v === 'object' && v !== null ? '\n' + toYaml(v, indent+1) : v}`).join('\n');
      if (typeof o === 'object' && o !== null) return Object.entries(o).map(([k,v]) => {
        if (typeof v === 'object' && v !== null) return `${sp}${k}:\n${toYaml(v, indent+1)}`;
        return `${sp}${k}: ${v === null ? 'null' : v === true ? 'true' : v === false ? 'false' : v}`;
      }).join('\n');
      return `${sp}${o}`;
    };
    return { result: toYaml(obj), error: null };
  } catch (e) { return { result: null, error: e.message }; }
}

// ═══════════════════ SHARED UI COMPONENTS ═══════════════════

const mono = "'IBM Plex Mono', 'Fira Code', 'Cascadia Code', monospace";
const sans = "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif";

function CodeArea({ value, onChange, placeholder, rows = 8, readOnly = false, label, extra, lang }) {
  const byteSize = new TextEncoder().encode(value || "").length;
  const lineCount = (value || "").split("\n").length;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0 }}>
      {(label || extra) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {label && <div style={{ fontSize: 11, fontWeight: 600, color: T.accent, textTransform: "uppercase", letterSpacing: 1.5, fontFamily: mono }}>{label}</div>}
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>{extra}</div>
        </div>
      )}
      <div style={{ position: "relative" }}>
        <textarea value={value || ""} onChange={e => onChange?.(e.target.value)}
          placeholder={placeholder} readOnly={readOnly} rows={rows} spellCheck={false}
          style={{
            width: "100%", background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8,
            color: readOnly ? T.green : T.text, padding: "14px 14px 30px", fontSize: 13, resize: "vertical",
            fontFamily: mono, outline: "none", lineHeight: 1.65, boxSizing: "border-box",
            transition: "border-color .15s",
          }}
        />
        <div style={{
          position: "absolute", bottom: 6, left: 14, right: 14,
          display: "flex", justifyContent: "space-between",
          fontSize: 10, color: T.textDim, fontFamily: mono, pointerEvents: "none",
        }}>
          <span>{lineCount} line{lineCount !== 1 ? "s" : ""}</span>
          <span>{byteSize > 1024 ? `${(byteSize/1024).toFixed(1)} KB` : `${byteSize} B`}{lang ? ` • ${lang}` : ""}</span>
        </div>
      </div>
    </div>
  );
}

function Btn({ children, onClick, active, small, variant, title, disabled }) {
  const isDanger = variant === "danger";
  const isGhost = variant === "ghost";
  return (
    <button onClick={onClick} title={title} disabled={disabled}
      style={{
        background: active ? T.accent : isDanger ? T.red + "15" : isGhost ? "transparent" : T.surface,
        border: `1px solid ${active ? T.accent : isDanger ? T.red + "40" : isGhost ? "transparent" : T.border}`,
        color: active ? "#fff" : isDanger ? T.red : isGhost ? T.textMuted : T.text,
        padding: small ? "5px 10px" : "7px 16px", borderRadius: 6, cursor: disabled ? "not-allowed" : "pointer",
        fontSize: small ? 11 : 12.5, fontWeight: 500, fontFamily: mono, transition: "all .12s",
        opacity: disabled ? 0.4 : 1, display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
      }}
    >{children}</button>
  );
}

function CopyBtn({ text }) {
  const [ok, setOk] = useState(false);
  return (
    <Btn small onClick={() => { navigator.clipboard.writeText(text || ""); setOk(true); setTimeout(() => setOk(false), 1200); }}>
      {ok ? "✓ Copied" : "⎘ Copy"}
    </Btn>
  );
}

function StatusBadge({ type, children }) {
  const colors = { success: T.green, error: T.red, warn: T.yellow, info: T.accent };
  const c = colors[type] || T.textMuted;
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, fontFamily: mono, color: c,
      background: c + "12", border: `1px solid ${c}30`, borderRadius: 4,
      padding: "3px 8px", display: "inline-flex", alignItems: "center", gap: 4,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c, display: "inline-block" }} />
      {children}
    </span>
  );
}

function InputField({ value, onChange, placeholder, type = "text", style: sx = {} }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{
        background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 6,
        color: T.text, padding: "8px 12px", fontFamily: mono, fontSize: 13, outline: "none",
        transition: "border-color .15s", boxSizing: "border-box", ...sx,
      }}
    />
  );
}

function Tabs({ items, active, onChange }) {
  return (
    <div style={{ display: "flex", gap: 2, background: T.bgInput, borderRadius: 8, padding: 3, border: `1px solid ${T.border}` }}>
      {items.map(item => (
        <button key={item.id} onClick={() => onChange(item.id)} style={{
          background: active === item.id ? T.accent : "transparent",
          border: "none", borderRadius: 6, padding: "6px 14px", cursor: "pointer",
          color: active === item.id ? "#fff" : T.textMuted, fontSize: 12,
          fontFamily: mono, fontWeight: active === item.id ? 600 : 400, transition: "all .12s",
        }}>{item.label}</button>
      ))}
    </div>
  );
}

function Row({ children, gap = 8, wrap = true, align = "center" }) {
  return <div style={{ display: "flex", gap, flexWrap: wrap ? "wrap" : "nowrap", alignItems: align }}>{children}</div>;
}
function Stack({ children, gap = 14 }) {
  return <div style={{ display: "flex", flexDirection: "column", gap }}>{children}</div>;
}

// ═══════════════════ TOOL IMPLEMENTATIONS ═══════════════════

function JSONTool() {
  const [input, setInput] = useState('{"users":[{"name":"Jainil","role":"engineer","skills":["typescript","react","ml"]},{"name":"Bot","role":"assistant"}],"version":2,"active":true}');
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState(null);
  const [indent, setIndent] = useState(2);
  const doFormat = useCallback(() => {
    const r = formatJSON(input, indent);
    if (r.error) { setOutput(""); setStatus({ type: "error", msg: r.error }); }
    else { setOutput(r.result); setStatus({ type: "success", msg: r.autoFixed ? "Auto-fixed & formatted" : "Valid JSON" }); }
  }, [input, indent]);
  const doMinify = useCallback(() => {
    const r = minifyJSON(input);
    if (r.error) { setOutput(""); setStatus({ type: "error", msg: r.error }); }
    else { setOutput(r.result); setStatus({ type: "success", msg: `Minified — saved ${input.length - r.result.length} chars` }); }
  }, [input]);
  const doValidate = useCallback(() => {
    const r = validateJSON(input);
    setStatus(r.valid ? { type: "success", msg: "Valid JSON" } : { type: "error", msg: r.error });
  }, [input]);
  useEffect(doFormat, []);
  return (
    <Stack>
      <Row>
        <Btn onClick={doFormat} active>Format</Btn>
        <Btn onClick={doMinify}>Minify</Btn>
        <Btn onClick={doValidate}>Validate</Btn>
        <Tabs items={[{id:2,label:"2sp"},{id:4,label:"4sp"},{id:"\t",label:"Tab"}]} active={indent} onChange={setIndent} />
        {status && <StatusBadge type={status.type}>{status.msg}</StatusBadge>}
      </Row>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <CodeArea label="Input" value={input} onChange={setInput} placeholder="Paste JSON..." rows={14} lang="JSON" />
        <CodeArea label="Output" value={output} readOnly rows={14} extra={<CopyBtn text={output} />} lang="JSON" />
      </div>
    </Stack>
  );
}

function JWTTool() {
  const [token, setToken] = useState("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkphaW5pbCBSYW5hIiwicm9sZSI6ImVuZ2luZWVyIiwiaWF0IjoxNzExMjM5MDIyLCJleHAiOjE4MDAwMDAwMDB9.fakesignature");
  const [result, setResult] = useState(null);
  useEffect(() => { setResult(decodeJWT(token)); }, [token]);
  const statusLabel = { valid: "Active", expired: "Expired", not_yet_valid: "Not Yet Valid" };
  return (
    <Stack>
      <CodeArea label="JWT Token" value={token} onChange={setToken} rows={3} placeholder="Paste JWT token..." />
      {result?.error && <StatusBadge type="error">{result.error}</StatusBadge>}
      {result?.header && (
        <>
          <Row>
            <StatusBadge type={result.status === "valid" ? "success" : result.status === "expired" ? "error" : "warn"}>{statusLabel[result.status]}</StatusBadge>
            <StatusBadge type="info">Alg: {result.header.alg}</StatusBadge>
            <StatusBadge type="info">Type: {result.header.typ}</StatusBadge>
            {result.payload?.exp && <span style={{ fontSize: 11, color: T.textMuted, fontFamily: mono }}>Exp: {new Date(result.payload.exp * 1000).toLocaleString()}</span>}
          </Row>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <CodeArea label="Header" value={JSON.stringify(result.header, null, 2)} readOnly rows={5} extra={<CopyBtn text={JSON.stringify(result.header, null, 2)} />} />
            <CodeArea label="Payload" value={JSON.stringify(result.payload, null, 2)} readOnly rows={10} extra={<CopyBtn text={JSON.stringify(result.payload, null, 2)} />} />
          </div>
        </>
      )}
    </Stack>
  );
}

function Base64Tool() {
  const [mode, setMode] = useState("encode");
  const [input, setInput] = useState("Hello, DevKit! This handles UTF-8 properly.");
  const output = mode === "encode" ? toBase64(input) : fromBase64(input);
  return (<Stack><Tabs items={[{id:"encode",label:"Encode"},{id:"decode",label:"Decode"}]} active={mode} onChange={setMode} /><CodeArea label="Input" value={input} onChange={setInput} rows={6} /><CodeArea label="Output" value={output} readOnly rows={6} extra={<CopyBtn text={output} />} /></Stack>);
}

function URLTool() {
  const [mode, setMode] = useState("encode");
  const [input, setInput] = useState("https://example.com/search?q=hello world&category=dev tools&lang=en&special=@#$%");
  const output = mode === "encode" ? encodeURIComponent(input) : (() => { try { return decodeURIComponent(input); } catch { return "Invalid"; } })();
  const parts = (() => { try { const u = new URL(mode === "encode" ? input : output); return { protocol: u.protocol, host: u.host, path: u.pathname, params: [...u.searchParams.entries()] }; } catch { return null; } })();
  return (
    <Stack>
      <Tabs items={[{id:"encode",label:"Encode"},{id:"decode",label:"Decode"}]} active={mode} onChange={setMode} />
      <CodeArea label="Input" value={input} onChange={setInput} rows={3} />
      <CodeArea label="Output" value={output} readOnly rows={3} extra={<CopyBtn text={output} />} />
      {parts && (
        <div style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: T.accent, marginBottom: 8, fontFamily: mono, textTransform: "uppercase", letterSpacing: 1.5 }}>URL Breakdown</div>
          {[["Protocol", parts.protocol], ["Host", parts.host], ["Path", parts.path]].map(([k, v]) => (
            <div key={k} style={{ display: "flex", padding: "4px 0", fontSize: 12.5, fontFamily: mono }}>
              <span style={{ color: T.textMuted, width: 80 }}>{k}</span><span style={{ color: T.text }}>{v}</span>
            </div>
          ))}
          {parts.params.map(([k, v], i) => (
            <div key={i} style={{ display: "flex", padding: "4px 0", fontSize: 12.5, fontFamily: mono }}>
              <span style={{ color: T.yellow, width: 80 }}>?{k}</span><span style={{ color: T.text }}>{v}</span>
            </div>
          ))}
        </div>
      )}
    </Stack>
  );
}

function HashTool() {
  const [input, setInput] = useState("DevKit by Jainil Rana");
  const [hashes, setHashes] = useState({});
  const [compare, setCompare] = useState("");
  useEffect(() => { (async () => { const [s1, s256, s512] = await Promise.all([hashStr("SHA-1", input), hashStr("SHA-256", input), hashStr("SHA-512", input)]); setHashes({ "SHA-1": s1, "SHA-256": s256, "SHA-512": s512 }); })(); }, [input]);
  const matchAlgo = compare ? Object.entries(hashes).find(([, v]) => v === compare.toLowerCase().trim()) : null;
  return (
    <Stack>
      <CodeArea label="Input" value={input} onChange={setInput} rows={3} />
      {Object.entries(hashes).map(([algo, val]) => (
        <div key={algo} style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, padding: "10px 14px" }}>
          <Row><span style={{ fontSize: 11, fontWeight: 700, color: T.accent, fontFamily: mono, width: 65 }}>{algo}</span><span style={{ fontSize: 12, fontFamily: mono, color: T.text, wordBreak: "break-all", flex: 1 }}>{val}</span><CopyBtn text={val} /></Row>
        </div>
      ))}
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: T.textMuted, marginBottom: 6, fontFamily: mono, textTransform: "uppercase", letterSpacing: 1.5 }}>Compare Hash</div>
        <InputField value={compare} onChange={setCompare} placeholder="Paste a hash to compare..." style={{ width: "100%" }} />
        {compare && <div style={{ marginTop: 6 }}>{matchAlgo ? <StatusBadge type="success">Match — {matchAlgo[0]}</StatusBadge> : <StatusBadge type="error">No match</StatusBadge>}</div>}
      </div>
    </Stack>
  );
}

function UUIDTool() {
  const [count, setCount] = useState(8);
  const [format, setFormat] = useState("default");
  const [uuids, setUuids] = useState(() => Array.from({ length: 8 }, genUUID));
  const regen = () => { const raw = Array.from({ length: count }, genUUID); setUuids(format === "upper" ? raw.map(u => u.toUpperCase()) : format === "nohyphen" ? raw.map(u => u.replace(/-/g, "")) : raw); };
  return (<Stack><Row><InputField value={count} onChange={v => setCount(Math.max(1, Math.min(200, +v || 1)))} type="number" style={{ width: 70 }} /><Tabs items={[{id:"default",label:"Standard"},{id:"upper",label:"UPPER"},{id:"nohyphen",label:"No Hyphens"}]} active={format} onChange={setFormat} /><Btn active onClick={regen}>Generate</Btn><CopyBtn text={uuids.join("\n")} /></Row><CodeArea value={uuids.join("\n")} readOnly rows={Math.min(count, 12)} /></Stack>);
}

function RegexTool() {
  const [pattern, setPattern] = useState("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b");
  const [flags, setFlags] = useState("gi");
  const [text, setText] = useState("Contact us at hello@devkit.io or team@example.org.\nInvalid: not-an-email, @missing.com\nAnother: dev.ops+filter@company.co.uk");
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    try { const re = new RegExp(pattern, flags); const m = [...text.matchAll(re)]; setMatches(m.map(x => ({ value: x[0], index: x.index, groups: x.slice(1) }))); setError(null); }
    catch (e) { setError(e.message); setMatches([]); }
  }, [pattern, flags, text]);
  return (
    <Stack>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: T.accent, marginBottom: 6, fontFamily: mono, textTransform: "uppercase", letterSpacing: 1.5 }}>Pattern</div>
          <InputField value={pattern} onChange={setPattern} style={{ width: "100%" }} />
        </div>
        <div style={{ width: 80 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: T.accent, marginBottom: 6, fontFamily: mono, textTransform: "uppercase", letterSpacing: 1.5 }}>Flags</div>
          <InputField value={flags} onChange={setFlags} style={{ width: "100%" }} />
        </div>
      </div>
      {error ? <StatusBadge type="error">{error}</StatusBadge> : <StatusBadge type={matches.length ? "success" : "warn"}>{matches.length} match{matches.length !== 1 ? "es" : ""}</StatusBadge>}
      <CodeArea label="Test String" value={text} onChange={setText} rows={5} />
      {matches.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {matches.map((m, i) => (
            <span key={i} style={{ background: T.accent + "15", border: `1px solid ${T.accent}40`, borderRadius: 4, padding: "4px 10px", fontSize: 12, fontFamily: mono, color: T.accent }}>
              {m.value} <span style={{ color: T.textDim, fontSize: 10 }}>@{m.index}</span>
            </span>
          ))}
        </div>
      )}
    </Stack>
  );
}

function DiffTool() {
  const [left, setLeft] = useState("const greeting = 'hello';\nconst name = 'world';\nconst debug = true;\nconsole.log(greeting);");
  const [right, setRight] = useState("const greeting = 'hi there';\nconst name = 'world';\nconsole.log(greeting, name);");
  const diff = textDiff(left, right);
  const stats = { add: diff.filter(d=>d.type==="add").length, del: diff.filter(d=>d.type==="del").length, mod: diff.filter(d=>d.type==="mod").length };
  return (
    <Stack>
      <Row><StatusBadge type="success">+{stats.add} added</StatusBadge><StatusBadge type="error">-{stats.del} removed</StatusBadge><StatusBadge type="warn">~{stats.mod} modified</StatusBadge></Row>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <CodeArea label="Original" value={left} onChange={setLeft} rows={8} />
        <CodeArea label="Modified" value={right} onChange={setRight} rows={8} />
      </div>
      <div style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, padding: 14, fontFamily: mono, fontSize: 12.5, lineHeight: 1.9, maxHeight: 300, overflow: "auto" }}>
        {diff.map((d, i) => {
          const colors = { add: T.green, del: T.red, mod: T.yellow, same: T.textDim + "60" };
          return (
            <div key={i} style={{ color: colors[d.type] || T.textDim, paddingLeft: 12, borderLeft: `3px solid ${d.type === "same" ? "transparent" : colors[d.type]}` }}>
              <span style={{ color: T.textDim, marginRight: 12, userSelect: "none", display: "inline-block", width: 28, textAlign: "right" }}>{d.num}</span>
              {d.type === "mod" ? (<><span style={{ textDecoration: "line-through", opacity: 0.4 }}>{d.old}</span><span style={{ color: T.green }}> → {d.new}</span></>) : (<>{d.type === "add" ? "+" : d.type === "del" ? "-" : " "} {d.line}</>)}
            </div>
          );
        })}
      </div>
    </Stack>
  );
}

function ColorTool() {
  const [hex, setHex] = useState("#3b82f6");
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const formats = { HEX: hex.toUpperCase(), RGB: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`, HSL: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`, Tailwind: `${hsl.h} ${hsl.s}% ${hsl.l}%` };
  const shades = [95, 85, 70, 55, 40, 30, 20, 10].map(l => `hsl(${hsl.h}, ${hsl.s}%, ${l}%)`);
  return (
    <Stack>
      <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <input type="color" value={hex} onChange={e => setHex(e.target.value)} style={{ width: 100, height: 100, border: "none", borderRadius: 12, cursor: "pointer", background: "none" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, minWidth: 200 }}>
          {Object.entries(formats).map(([k, v]) => (
            <div key={k} style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: T.accent, width: 60, fontFamily: mono, textTransform: "uppercase" }}>{k}</span>
              <span style={{ fontFamily: mono, fontSize: 13, color: T.text, flex: 1 }}>{v}</span>
              <CopyBtn text={v} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ fontSize: 11, fontWeight: 600, color: T.textMuted, fontFamily: mono, textTransform: "uppercase", letterSpacing: 1.5 }}>Shade Scale</div>
      <div style={{ display: "flex", gap: 4, borderRadius: 8, overflow: "hidden" }}>
        {shades.map((s, i) => (<div key={i} style={{ flex: 1, height: 48, background: s, cursor: "pointer" }} title={s} onClick={() => navigator.clipboard.writeText(s)} />))}
      </div>
    </Stack>
  );
}

function TimestampTool() {
  const [ts, setTs] = useState(String(Math.floor(Date.now() / 1000)));
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const date = new Date((ts.length > 10 ? +ts : +ts * 1000));
  const valid = !isNaN(date.getTime());
  return (
    <Stack>
      <div style={{ textAlign: "center", padding: 16, background: T.bgInput, borderRadius: 12, border: `1px solid ${T.border}` }}>
        <div style={{ fontFamily: mono, fontSize: 36, fontWeight: 700, color: T.accent, letterSpacing: 2 }}>{Math.floor(now / 1000)}</div>
        <div style={{ fontSize: 11, color: T.textMuted, fontFamily: mono, marginTop: 4 }}>{new Date(now).toISOString()} — live</div>
      </div>
      <Row>
        <InputField value={ts} onChange={setTs} placeholder="Enter timestamp..." style={{ flex: 1 }} />
        <Btn onClick={() => setTs(String(Math.floor(Date.now() / 1000)))}>Now (s)</Btn>
        <Btn onClick={() => setTs(String(Date.now()))}>Now (ms)</Btn>
        <CopyBtn text={ts} />
      </Row>
      {valid && (
        <div style={{ background: T.bgInput, borderRadius: 8, padding: 14, border: `1px solid ${T.border}` }}>
          {[["UTC", date.toUTCString()],["ISO 8601", date.toISOString()],["Local", date.toLocaleString()],["Date", date.toLocaleDateString("en-CA")],["Seconds", Math.floor(date.getTime()/1000)],["Milliseconds", date.getTime()],
            ["Relative", (() => { const d = Math.floor((Date.now() - date.getTime())/1000); if(Math.abs(d)<60) return `${Math.abs(d)}s ${d>0?"ago":"from now"}`; if(Math.abs(d)<3600) return `${Math.floor(Math.abs(d)/60)}m ${d>0?"ago":"from now"}`; if(Math.abs(d)<86400) return `${Math.floor(Math.abs(d)/3600)}h ${d>0?"ago":"from now"}`; return `${Math.floor(Math.abs(d)/86400)}d ${d>0?"ago":"from now"}`; })()],
          ].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${T.borderSubtle}` }}>
              <span style={{ color: T.textMuted, fontSize: 12, fontFamily: mono }}>{k}</span>
              <span style={{ color: T.text, fontFamily: mono, fontSize: 13 }}>{v}</span>
            </div>
          ))}
        </div>
      )}
    </Stack>
  );
}

function MarkdownTool() {
  const [input, setInput] = useState("# DevKit Markdown\n\nA **live** markdown previewer with *real-time* rendering.\n\n## Features\n\n- Instant preview as you type\n- Handles `inline code` blocks\n- Basic syntax support\n\n### Code\n\nUse `console.log()` for debugging.\n\nBuilt with care by **Jainil Rana**.");
  return (
    <Stack>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <CodeArea label="Markdown" value={input} onChange={setInput} rows={16} lang="MD" />
        <div style={{ flex: 1, minWidth: 240, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: T.accent, textTransform: "uppercase", letterSpacing: 1.5, fontFamily: mono }}>Preview</div>
          <div style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, padding: 20, flex: 1, overflow: "auto", color: T.text, fontSize: 14, lineHeight: 1.7, fontFamily: sans }} dangerouslySetInnerHTML={{ __html: renderMd(input) }} />
        </div>
      </div>
    </Stack>
  );
}

function LoremTool() {
  const [count, setCount] = useState(5);
  const [unit, setUnit] = useState("sentences");
  const [output, setOutput] = useState(() => genLorem(5, "sentences"));
  return (<Stack><Row><InputField value={count} onChange={v => setCount(Math.max(1, +v || 1))} type="number" style={{ width: 70 }} /><Tabs items={[{id:"words",label:"Words"},{id:"sentences",label:"Sentences"},{id:"paragraphs",label:"Paragraphs"}]} active={unit} onChange={setUnit} /><Btn active onClick={() => setOutput(genLorem(count, unit))}>Generate</Btn><CopyBtn text={output} /></Row><CodeArea value={output} readOnly rows={10} /></Stack>);
}

function PasswordTool() {
  const [len, setLen] = useState(24);
  const [opts, setOpts] = useState({ upper: true, lower: true, digits: true, symbols: true });
  const [passwords, setPasswords] = useState(() => Array.from({ length: 6 }, () => genPassword(24)));
  const regen = () => setPasswords(Array.from({ length: 6 }, () => genPassword(len, opts)));
  return (
    <Stack>
      <Row>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 12, color: T.textMuted, fontFamily: mono }}>{len} chars</span>
          <input type="range" min={8} max={64} value={len} onChange={e => setLen(+e.target.value)} style={{ width: 140, accentColor: T.accent }} />
        </div>
        {Object.keys(opts).map(k => (
          <label key={k} style={{ display: "flex", gap: 4, alignItems: "center", color: T.textMuted, fontSize: 12, cursor: "pointer", fontFamily: mono }}>
            <input type="checkbox" checked={opts[k]} onChange={() => setOpts(p => ({ ...p, [k]: !p[k] }))} style={{ accentColor: T.accent }} />{k}
          </label>
        ))}
        <Btn active onClick={regen}>Generate</Btn>
      </Row>
      {passwords.map((p, i) => {
        const entropy = calcEntropy(p);
        const strength = entropy > 100 ? "Excellent" : entropy > 70 ? "Strong" : entropy > 50 ? "Good" : "Weak";
        const color = entropy > 100 ? T.green : entropy > 70 ? T.accent : entropy > 50 ? T.yellow : T.red;
        return (
          <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", background: T.bgInput, borderRadius: 8, padding: "8px 12px", border: `1px solid ${T.border}` }}>
            <span style={{ flex: 1, fontFamily: mono, fontSize: 13.5, color: T.text, wordBreak: "break-all", letterSpacing: 0.5 }}>{p}</span>
            <span style={{ fontSize: 10, color, fontFamily: mono, whiteSpace: "nowrap" }}>{entropy}bit • {strength}</span>
            <CopyBtn text={p} />
          </div>
        );
      })}
    </Stack>
  );
}

function CronTool() {
  const [expr, setExpr] = useState("*/15 * * * *");
  const result = parseCron(expr);
  const presets = [["Every min","* * * * *"],["5m","*/5 * * * *"],["15m","*/15 * * * *"],["Hourly","0 * * * *"],["9AM","0 9 * * *"],["Midnight","0 0 * * *"],["Weekdays","0 9 * * 1-5"],["Mon","0 9 * * 1"],["Monthly","0 0 1 * *"],["Yearly","0 0 1 1 *"]];
  return (
    <Stack>
      <InputField value={expr} onChange={setExpr} placeholder="Enter cron expression..." style={{ width: "100%", fontSize: 16 }} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{presets.map(([l, v]) => <Btn key={l} small onClick={() => setExpr(v)} active={expr.trim() === v}>{l}</Btn>)}</div>
      {result.error ? <StatusBadge type="error">{result.error}</StatusBadge> : (
        <div style={{ background: T.bgInput, borderRadius: 8, padding: 14, border: `1px solid ${T.border}` }}>
          {result.fields.map((f, i) => (
            <div key={i} style={{ display: "flex", padding: "6px 0", borderBottom: `1px solid ${T.borderSubtle}`, fontFamily: mono, fontSize: 13 }}>
              <span style={{ color: T.textMuted, width: 160, fontSize: 12 }}>{f.name}</span>
              <span style={{ color: f.value === "*" ? T.textDim : T.accent, fontWeight: f.value === "*" ? 400 : 600 }}>{f.value}</span>
              <span style={{ color: T.textDim, marginLeft: 12, fontSize: 11 }}>
                {f.value === "*" ? "every" : f.value.includes("/") ? `every ${f.value.split("/")[1]}` : f.value.includes(",") ? "specific" : f.value.includes("-") ? "range" : "at " + f.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </Stack>
  );
}

function HTTPTool() {
  const [search, setSearch] = useState("");
  const filtered = Object.entries(HTTP_CODES).filter(([c, m]) => c.includes(search) || m.toLowerCase().includes(search.toLowerCase()));
  const getColor = (c) => { const n = +c; if(n<200) return T.textMuted; if(n<300) return T.green; if(n<400) return T.accent; if(n<500) return T.yellow; return T.red; };
  const getCatLabel = (c) => { const n = +c; if(n<200) return "Info"; if(n<300) return "Success"; if(n<400) return "Redirect"; if(n<500) return "Client Err"; return "Server Err"; };
  return (
    <Stack>
      <InputField value={search} onChange={setSearch} placeholder="Search by code or name..." style={{ width: "100%", fontSize: 14 }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 500, overflow: "auto" }}>
        {filtered.map(([code, msg]) => (
          <div key={code} style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, padding: "10px 16px", display: "flex", gap: 14, alignItems: "flex-start" }}>
            <span style={{ fontFamily: mono, fontWeight: 800, fontSize: 18, color: getColor(code), minWidth: 42 }}>{code}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: T.text }}>{msg}</div>
              {HTTP_DESC[+code] && <div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>{HTTP_DESC[+code]}</div>}
            </div>
            <span style={{ fontSize: 10, color: T.textDim, fontFamily: mono }}>{getCatLabel(code)}</span>
          </div>
        ))}
      </div>
    </Stack>
  );
}

function HTMLEncodeTool() {
  const [mode, setMode] = useState("encode");
  const [input, setInput] = useState('<div class="container">\n  <p>Hello & welcome to "DevKit"</p>\n  <img src=\'photo.jpg\' />\n</div>');
  const output = mode === "encode" ? escapeHTML(input) : unescapeHTML(input);
  return (<Stack><Tabs items={[{id:"encode",label:"Encode"},{id:"decode",label:"Decode"}]} active={mode} onChange={setMode} /><CodeArea label="Input" value={input} onChange={setInput} rows={6} lang="HTML" /><CodeArea label="Output" value={output} readOnly rows={6} extra={<CopyBtn text={output} />} lang="HTML" /></Stack>);
}

function SQLTool() {
  const [input, setInput] = useState("select u.id, u.name, u.email, o.total from users u inner join orders o on u.id = o.user_id where o.status = 'completed' and o.total > 100 order by o.total desc limit 50");
  const output = formatSQL(input);
  return (<Stack><CodeArea label="Input SQL" value={input} onChange={setInput} rows={5} lang="SQL" /><Row><Btn active>Format</Btn><CopyBtn text={output} /></Row><CodeArea label="Formatted" value={output} readOnly rows={12} lang="SQL" /></Stack>);
}

function CSSTool() {
  const [mode, setMode] = useState("minify");
  const [input, setInput] = useState(".container {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  padding: 24px;\n  background: #111;\n}\n\n.header {\n  font-size: 24px;\n  font-weight: 700;\n  color: #e4e4e7;\n}");
  const output = mode === "minify" ? minifyCSS(input) : beautifyCSS(input);
  const saved = mode === "minify" ? `Saved ${input.length - output.length} chars (${Math.round((1 - output.length/input.length)*100)}%)` : "Beautified";
  return (<Stack><Row><Tabs items={[{id:"minify",label:"Minify"},{id:"beautify",label:"Beautify"}]} active={mode} onChange={setMode} /><StatusBadge type="info">{saved}</StatusBadge></Row><CodeArea label="Input" value={input} onChange={setInput} rows={8} lang="CSS" /><CodeArea label="Output" value={output} readOnly rows={8} extra={<CopyBtn text={output} />} lang="CSS" /></Stack>);
}

function CharsTool() {
  const [input, setInput] = useState("Hello, DevKit!\nThis tool analyzes your text in real-time.\n\nPaste any content here to get detailed statistics.");
  const bytes = new TextEncoder().encode(input).length;
  const words = input.trim() ? input.trim().split(/\s+/).length : 0;
  const lines = input.split("\n").length;
  const sentences = (input.match(/[.!?]+/g) || []).length;
  const readTime = Math.ceil(words / 200);
  const charFreq = {};
  for (const c of input.toLowerCase()) if (/[a-z]/.test(c)) charFreq[c] = (charFreq[c] || 0) + 1;
  const topChars = Object.entries(charFreq).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return (
    <Stack>
      <CodeArea label="Text" value={input} onChange={setInput} rows={8} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {[["Characters", input.length],["Words", words],["Lines", lines],["Sentences", sentences],["Bytes", bytes > 1024 ? `${(bytes/1024).toFixed(1)} KB` : bytes],["Read time", `~${readTime} min`]].map(([k, v]) => (
          <div key={k} style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, padding: "10px 16px", flex: "1 1 120px", textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: T.accent, fontFamily: mono }}>{v}</div>
            <div style={{ fontSize: 10, color: T.textMuted, fontFamily: mono, textTransform: "uppercase", marginTop: 2 }}>{k}</div>
          </div>
        ))}
      </div>
      {topChars.length > 0 && (
        <div style={{ display: "flex", gap: 4 }}>
          {topChars.map(([c, n]) => (
            <div key={c} style={{ background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 6, padding: "6px 10px", textAlign: "center" }}>
              <div style={{ fontFamily: mono, fontSize: 16, fontWeight: 700, color: T.accent }}>{c}</div>
              <div style={{ fontSize: 10, color: T.textDim }}>{n}</div>
            </div>
          ))}
        </div>
      )}
    </Stack>
  );
}

function EpochTool() {
  const [input, setInput] = useState("1711239022\n1700000000\n1672531200\n1609459200");
  const lines = input.split("\n").filter(l => l.trim());
  return (
    <Stack>
      <CodeArea label="Timestamps (one per line)" value={input} onChange={setInput} rows={5} placeholder="Enter unix timestamps..." />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {lines.map((l, i) => {
          const t = +l.trim(); const date = new Date(l.trim().length > 10 ? t : t * 1000); const valid = !isNaN(date.getTime());
          return (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", background: T.bgInput, borderRadius: 6, padding: "8px 14px", border: `1px solid ${T.border}`, fontFamily: mono, fontSize: 12.5 }}>
              <span style={{ color: T.accent, fontWeight: 600, width: 120 }}>{l.trim()}</span>
              <span style={{ color: valid ? T.text : T.red, flex: 1 }}>{valid ? date.toISOString() : "Invalid"}</span>
              <span style={{ color: T.textDim }}>{valid ? date.toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" }) : ""}</span>
            </div>
          );
        })}
      </div>
    </Stack>
  );
}

function EscapeTool() {
  const [mode, setMode] = useState("json");
  const [dir, setDir] = useState("escape");
  const [input, setInput] = useState('He said: "Hello, World!" \\ new\nline');
  const escapeJson = (s) => JSON.stringify(s).slice(1, -1);
  const unescapeJson = (s) => { try { return JSON.parse(`"${s}"`); } catch { return "Invalid"; } };
  const escapeShell = (s) => `'${s.replace(/'/g, "'\\''")}'`;
  const ops = {
    json: { escape: escapeJson, unescape: unescapeJson },
    html: { escape: escapeHTML, unescape: unescapeHTML },
    url: { escape: encodeURIComponent, unescape: (s) => { try { return decodeURIComponent(s); } catch { return "Invalid"; } } },
    shell: { escape: escapeShell, unescape: (s) => s.replace(/^'|'$/g, "").replace(/'\\''/g, "'") },
  };
  const output = (ops[mode]?.[dir] || (s => s))(input);
  return (<Stack><Row><Tabs items={[{id:"json",label:"JSON"},{id:"html",label:"HTML"},{id:"url",label:"URL"},{id:"shell",label:"Shell"}]} active={mode} onChange={setMode} /><Tabs items={[{id:"escape",label:"Escape"},{id:"unescape",label:"Unescape"}]} active={dir} onChange={setDir} /></Row><CodeArea label="Input" value={input} onChange={setInput} rows={5} /><CodeArea label="Output" value={output} readOnly rows={5} extra={<CopyBtn text={output} />} /></Stack>);
}

function NumberBaseTool() {
  const [input, setInput] = useState("255");
  const [base, setBase] = useState("dec");
  const parse = () => {
    try {
      let n;
      if (base === "hex") n = parseInt(input.replace(/^0x/i, ""), 16);
      else if (base === "bin") n = parseInt(input.replace(/^0b/i, ""), 2);
      else if (base === "oct") n = parseInt(input.replace(/^0o/i, ""), 8);
      else n = parseInt(input, 10);
      if (isNaN(n)) return null;
      return { dec: n, hex: "0x" + n.toString(16).toUpperCase(), bin: "0b" + n.toString(2), oct: "0o" + n.toString(8) };
    } catch { return null; }
  };
  const result = parse();
  return (
    <Stack>
      <Tabs items={[{id:"dec",label:"Decimal"},{id:"hex",label:"Hex"},{id:"bin",label:"Binary"},{id:"oct",label:"Octal"}]} active={base} onChange={setBase} />
      <InputField value={input} onChange={setInput} placeholder={`Enter ${base} number...`} style={{ width: "100%", fontSize: 16 }} />
      {result ? (
        <div style={{ background: T.bgInput, borderRadius: 8, padding: 14, border: `1px solid ${T.border}` }}>
          {Object.entries(result).map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${T.borderSubtle}` }}>
              <span style={{ color: T.textMuted, fontSize: 12, fontFamily: mono, textTransform: "uppercase", width: 60 }}>{k}</span>
              <span style={{ fontFamily: mono, fontSize: 14, color: k === base ? T.accent : T.text, fontWeight: k === base ? 700 : 400, flex: 1, textAlign: "right" }}>{v}</span>
              <CopyBtn text={String(v)} />
            </div>
          ))}
        </div>
      ) : <StatusBadge type="error">Invalid number</StatusBadge>}
    </Stack>
  );
}

function YAMLTool() {
  const [mode, setMode] = useState("yaml2json");
  const [input, setInput] = useState("name: DevKit\nversion: 2.0\nauthor: Jainil Rana\ndescription: Developer Toolkit\ntools: 23\nopen_source: true");
  const result = mode === "yaml2json" ? simpleYamlToJson(input) : jsonToYaml(input);
  return (
    <Stack>
      <Tabs items={[{id:"yaml2json",label:"YAML → JSON"},{id:"json2yaml",label:"JSON → YAML"}]} active={mode} onChange={setMode} />
      <CodeArea label={mode === "yaml2json" ? "YAML" : "JSON"} value={input} onChange={setInput} rows={8} lang={mode === "yaml2json" ? "YAML" : "JSON"} />
      {result.error ? <StatusBadge type="error">{result.error}</StatusBadge> : <CodeArea label={mode === "yaml2json" ? "JSON" : "YAML"} value={result.result} readOnly rows={8} extra={<CopyBtn text={result.result} />} lang={mode === "yaml2json" ? "JSON" : "YAML"} />}
    </Stack>
  );
}

const TOOL_MAP = {
  json: JSONTool, jwt: JWTTool, base64: Base64Tool, url: URLTool,
  hash: HashTool, uuid: UUIDTool, regex: RegexTool, diff: DiffTool,
  color: ColorTool, ts: TimestampTool, md: MarkdownTool, lorem: LoremTool,
  pwd: PasswordTool, cron: CronTool, http: HTTPTool, html: HTMLEncodeTool,
  sql: SQLTool, css: CSSTool, chars: CharsTool, epoch: EpochTool,
  escape: EscapeTool, number: NumberBaseTool, yaml: YAMLTool,
};

// ═══════════════════ MAIN APPLICATION ═══════════════════

export default function DevKit() {
  const [activeTool, setActiveTool] = useState("json");
  const [cat, setCat] = useState("All");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const searchRef = useRef(null);

  const filtered = useMemo(() => {
    let items = cat === "All" ? TOOLS : TOOLS.filter(t => t.cat === cat);
    if (search) {
      const s = search.toLowerCase();
      items = TOOLS.filter(t => t.name.toLowerCase().includes(s) || t.desc.toLowerCase().includes(s) || t.cat.toLowerCase().includes(s));
    }
    return items;
  }, [cat, search]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); searchRef.current?.focus(); }
      if ((e.metaKey || e.ctrlKey) && e.key >= "1" && e.key <= "9") {
        const idx = +e.key - 1;
        if (TOOLS[idx]) { e.preventDefault(); setActiveTool(TOOLS[idx].id); }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const ActiveComponent = TOOL_MAP[activeTool];
  const activeMeta = TOOLS.find(t => t.id === activeTool);

  return (
    <>
      <link href={FONT_LINK} rel="stylesheet" />
      <style>{`
        * { box-sizing: border-box; margin: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: ${T.textDim}; }
        ::selection { background: ${T.accent}40; }
        textarea:focus, input:focus { border-color: ${T.borderFocus} !important; outline: none; }
        button:hover { filter: brightness(1.15); }
        button:active { transform: scale(0.98); }
      `}</style>
      <div style={{ minHeight: "100vh", background: T.bg, fontFamily: sans, color: T.text, display: "flex", flexDirection: "column" }}>
        {/* HEADER */}
        <header style={{
          padding: "0 20px", height: 52, borderBottom: `1px solid ${T.border}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: T.surface, position: "sticky", top: 0, zIndex: 100,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{
              background: "none", border: "none", color: T.textMuted, cursor: "pointer", fontSize: 18, padding: "4px 6px", borderRadius: 4, display: "flex", alignItems: "center",
            }} title="Toggle sidebar">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
            </button>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <span style={{ fontSize: 18, fontWeight: 700, fontFamily: mono, letterSpacing: -1 }}>
                <span style={{ color: T.accent }}>Dev</span><span style={{ color: T.text }}>Kit</span>
              </span>
              <span style={{ fontSize: 10, color: T.textDim, fontFamily: mono, padding: "1px 6px", background: T.bgInput, borderRadius: 3 }}>v2.0</span>
            </div>
          </div>

          <div style={{ position: "relative", maxWidth: 360, flex: 1, margin: "0 20px" }}>
            <input ref={searchRef} value={search} onChange={e => { setSearch(e.target.value); if (e.target.value) setCat("All"); }}
              placeholder="Search tools..."
              style={{ width: "100%", background: T.bgInput, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text, padding: "7px 12px 7px 34px", fontFamily: sans, fontSize: 13, outline: "none" }}
            />
            <svg width="14" height="14" fill="none" stroke={T.textDim} strokeWidth="2" viewBox="0 0 24 24" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 10, color: T.textDim, fontFamily: mono, background: T.bg, padding: "2px 6px", borderRadius: 3, border: `1px solid ${T.border}` }}>⌘K</span>
          </div>

          <div style={{ fontSize: 11, color: T.textDim, fontFamily: mono, display: "flex", gap: 8, alignItems: "center" }}>
            <span>{TOOLS.length} tools</span>
            <span style={{ color: T.border }}>•</span>
            <span>client-side</span>
            <span style={{ color: T.border }}>•</span>
            <span>zero tracking</span>
          </div>
        </header>

        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* SIDEBAR */}
          {sidebarOpen && (
            <nav style={{ width: 240, minWidth: 240, borderRight: `1px solid ${T.border}`, background: T.surface, overflowY: "auto", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "12px 12px 8px", borderBottom: `1px solid ${T.border}` }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                  {CATS.map(c => (
                    <button key={c} onClick={() => { setCat(c); setSearch(""); }} style={{
                      background: cat === c ? T.accent + "18" : "transparent",
                      border: `1px solid ${cat === c ? T.accent + "40" : "transparent"}`,
                      color: cat === c ? T.accent : T.textDim, borderRadius: 4,
                      padding: "3px 7px", fontSize: 10, fontWeight: 600, cursor: "pointer",
                      fontFamily: mono, textTransform: "uppercase", letterSpacing: 0.3,
                    }}>{c}</button>
                  ))}
                </div>
              </div>
              <div style={{ flex: 1, padding: "6px 0", overflowY: "auto" }}>
                {filtered.map(t => (
                  <button key={t.id} onClick={() => setActiveTool(t.id)} style={{
                    display: "flex", alignItems: "center", gap: 10, width: "100%",
                    padding: "9px 14px", border: "none", cursor: "pointer",
                    background: activeTool === t.id ? T.accent + "10" : "transparent",
                    borderLeft: `2px solid ${activeTool === t.id ? T.accent : "transparent"}`,
                    color: activeTool === t.id ? T.text : T.textMuted, transition: "all .1s", textAlign: "left",
                  }}>
                    <span style={{
                      width: 32, height: 32, borderRadius: 6, flexShrink: 0,
                      background: activeTool === t.id ? T.accent + "18" : T.bgInput,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 10, fontFamily: mono, fontWeight: 700,
                      color: activeTool === t.id ? T.accent : T.textDim,
                      border: `1px solid ${activeTool === t.id ? T.accent + "30" : T.border}`,
                    }}>{t.icon}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: activeTool === t.id ? 600 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</div>
                      <div style={{ fontSize: 10, color: T.textDim, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.cat}</div>
                    </div>
                  </button>
                ))}
                {filtered.length === 0 && <div style={{ padding: 20, textAlign: "center", color: T.textDim, fontSize: 13, fontFamily: mono }}>No tools found</div>}
              </div>
              <div style={{ padding: "12px 14px", borderTop: `1px solid ${T.border}`, fontSize: 10, color: T.textDim, fontFamily: mono, lineHeight: 1.8 }}>
                Built by Jainil Rana<br />github.com/ancjainil<br /><span style={{ opacity: 0.6 }}>All processing in-browser</span>
              </div>
            </nav>
          )}

          {/* MAIN */}
          <main style={{ flex: 1, overflow: "auto", padding: "28px 32px", background: T.bg }}>
            <div style={{ maxWidth: 960, margin: "0 auto" }}>
              <div style={{ marginBottom: 28 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 4 }}>
                  <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: T.text, fontFamily: sans }}>{activeMeta?.name}</h1>
                  <span style={{ fontSize: 10, fontFamily: mono, color: T.textDim, background: T.bgInput, padding: "2px 8px", borderRadius: 4, border: `1px solid ${T.border}` }}>{activeMeta?.cat}</span>
                </div>
                <p style={{ fontSize: 13, color: T.textMuted, margin: 0 }}>{activeMeta?.desc}</p>
              </div>
              <ActiveComponent />
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
