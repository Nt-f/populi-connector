// Shared bits for the setup panel and the approval card.
import { App, applyDocumentTheme, applyHostFonts, applyHostStyleVariables } from "@modelcontextprotocol/ext-apps";

export function connect(name: string, onResult: (r: any) => void): App & { ready: Promise<void> } {
  const app = new App({ name, version: "0.2.7" }) as App & { ready: Promise<void> };
  app.ontoolresult = (r) => onResult(r);
  app.onhostcontextchanged = (ctx) => theme(ctx);
  app.ready = app.connect().then(() => theme(app.getHostContext()));
  return app;
}

function theme(ctx: any) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
}

/** Calls an app-only server tool; returns structuredContent, throws with the tool's message on error. */
export async function call(app: App, name: string, args: Record<string, unknown> = {}): Promise<any> {
  const r = await app.callServerTool({ name, arguments: args });
  const msg = (r.content ?? []).map((c: any) => c.text ?? "").join(" ");
  if (r.isError) throw new Error(msg || "Something went wrong.");
  return { ...(r.structuredContent ?? {}), _message: msg, _meta: r._meta };
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...kids: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, String(v));
  }
  for (const k of kids) if (k !== null && k !== undefined && k !== false) el.append(k);
  return el;
}

export const BASE_CSS = `
:root{color-scheme:light dark;
  --bg:var(--color-background-primary,#fff);--bg2:var(--color-background-secondary,#f6f5f2);--bg3:var(--color-background-tertiary,#eeece7);
  --fg:var(--color-text-primary,#1f1e1c);--fg2:var(--color-text-secondary,#5d5b55);--fg3:var(--color-text-tertiary,#8a877f);
  --line:var(--color-border-primary,#e2dfd8);--line2:var(--color-border-secondary,#d3cfc6);
  --ok:var(--color-text-success,#1d7a46);--okbg:var(--color-background-success,#e8f5ec);
  --warn:var(--color-text-warning,#8a5a00);--warnbg:var(--color-background-warning,#fdf3dc);
  --bad:var(--color-text-danger,#b42318);--badbg:var(--color-background-danger,#fdecea);
  --info:var(--color-text-info,#1f5fa8);--infobg:var(--color-background-info,#e9f1fb);
  --r:var(--border-radius-md,8px);--rl:var(--border-radius-lg,12px);
  --sans:var(--font-sans,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);--mono:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:var(--color-background-primary,#262624);--bg2:var(--color-background-secondary,#1f1e1d);--bg3:var(--color-background-tertiary,#30302e);--fg:var(--color-text-primary,#f0eee8);--fg2:var(--color-text-secondary,#bdbab1);--fg3:var(--color-text-tertiary,#8f8c84);--line:var(--color-border-primary,#3b3a37);--line2:var(--color-border-secondary,#4a4945);--okbg:var(--color-background-success,#173322);--ok:var(--color-text-success,#6fd49b);--warnbg:var(--color-background-warning,#3a2d10);--warn:var(--color-text-warning,#f0c264);--badbg:var(--color-background-danger,#3d1a17);--bad:var(--color-text-danger,#ff9b8f);--infobg:var(--color-background-info,#172a40);--info:var(--color-text-info,#8fbfff)}}
*{box-sizing:border-box}
html,body{margin:0;background:transparent;color:var(--fg);font:14px/1.5 var(--sans)}
.wrap{padding:16px 18px;max-width:720px}
h1{font-size:17px;margin:0;font-weight:600;letter-spacing:-.01em}
h2{font-size:14px;margin:0 0 6px;font-weight:600}
p{margin:0 0 8px}
.muted{color:var(--fg2)} .small{font-size:12.5px} .tiny{font-size:11.5px;color:var(--fg3)}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--bg3);color:var(--fg2);white-space:nowrap}
.pill::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.pill.ok{background:var(--okbg);color:var(--ok)} .pill.warn{background:var(--warnbg);color:var(--warn)} .pill.bad{background:var(--badbg);color:var(--bad)} .pill.info{background:var(--infobg);color:var(--info)}
.card{border:1px solid var(--line);border-radius:var(--rl);background:var(--bg);padding:14px 16px;margin-top:12px}
label{display:block;font-weight:600;font-size:13px;margin:10px 0 4px}
input[type=text],input[type=password]{width:100%;padding:9px 11px;border:1px solid var(--line2);border-radius:var(--r);background:var(--bg);color:var(--fg);font:inherit}
input:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--info);outline-offset:2px}
button{font:inherit;font-weight:600;border-radius:var(--r);padding:8px 14px;border:1px solid var(--line2);background:var(--bg2);color:var(--fg);cursor:pointer}
button.primary{background:var(--fg);color:var(--bg);border-color:var(--fg)}
button.danger{background:var(--bad);color:#fff;border-color:var(--bad)}
button.link{border:0;background:none;padding:0;color:var(--info);font-weight:500;text-decoration:underline}
button:disabled{opacity:.5;cursor:default}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.spread{display:flex;justify-content:space-between;align-items:center;gap:12px}
.msg{margin-top:10px;padding:9px 12px;border-radius:var(--r);font-size:13px}
.msg.ok{background:var(--okbg);color:var(--ok)} .msg.bad{background:var(--badbg);color:var(--bad)} .msg.warn{background:var(--warnbg);color:var(--warn)} .msg.info{background:var(--infobg);color:var(--info)}
details>summary{cursor:pointer;color:var(--info);font-size:13px;font-weight:500}
code,.mono{font-family:var(--mono);font-size:12.5px}
ol{margin:6px 0 0;padding-left:20px} li{margin:3px 0}
`;
