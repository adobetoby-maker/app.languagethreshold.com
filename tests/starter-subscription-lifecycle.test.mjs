import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
const tick = () => new Promise((r) => setImmediate(r));

test("production provider rejects demo access and late grants from the departed account", async () => {
  const dir = mkdtempSync(resolve("node_modules/.cache/starter-subscription-"));
  const previous = globalThis.fetch;
  try {
    await build({
      stdin: {
        contents: `export {SubscriptionProvider} from './src/state/subscription-state';export {c} from 'fixture';`,
        resolveDir: process.cwd(),
      },
      outfile: join(dir, "case.mjs"),
      bundle: true,
      format: "esm",
      platform: "node",
      jsx: "automatic",
      logLevel: "silent",
      define: { "import.meta.env": JSON.stringify({ DEV: false, VITE_DEMO_MODE: "true" }) },
      plugins: [
        {
          name: "controlled-entitlements",
          setup(b) {
            b.onResolve(
              {
                filter:
                  /^(fixture|react|react\/jsx-runtime|@\/state\/auth-state|@\/integrations\/supabase\/client)$/,
              },
              () => ({ path: "fixture", namespace: "fixture" }),
            );
            b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
              contents: `
          export const c={user:{id:'paid'},profiles:[],slots:[],cursor:0,pending:[]};
          const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
          export const createContext=()=>({Provider:'provider'}),useContext=()=>null;
          export function useState(initial){const i=c.cursor++;if(!(i in c.slots))c.slots[i]=typeof initial==='function'?initial():initial;return[c.slots[i],v=>{c.slots[i]=typeof v==='function'?v(c.slots[i]):v;}];}
          export function useRef(v){const i=c.cursor++;return c.slots[i]??=( {current:v} );}
          export function useMemo(fn,deps){const i=c.cursor++;if(!same(c.slots[i]?.deps,deps))c.slots[i]={deps,value:fn()};return c.slots[i].value;}
          export const useCallback=(fn,deps)=>useMemo(()=>fn,deps);
          export function useEffect(fn,deps){const i=c.cursor++;if(!same(c.slots[i]?.deps,deps)){const prev=c.slots[i];c.slots[i]={deps};c.pending.push(()=>{prev?.cleanup?.();c.slots[i].cleanup=fn();});}}
          export const jsx=(type,props)=>({type,props}),jsxs=jsx;
          export const useAuth=()=>({user:c.user,loading:false});
          export const supabase={from:()=>({select:()=>({eq:(_,id)=>({single:()=>new Promise(resolve=>c.profiles.push({id,resolve}))})})}),auth:{getSession:()=>Promise.resolve({data:{session:{user:{id:c.user.id},access_token:'synthetic-'+c.user.id}}})},rpc:()=>({maybeSingle:async()=>({data:null})})};
        `,
            }));
          },
        },
      ],
    });
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({ active: false, redemption: null }),
    });
    const { SubscriptionProvider, c } = await import(join(dir, "case.mjs"));
    const render = () => {
      c.cursor = 0;
      const value = SubscriptionProvider({ children: null }).props.value;
      for (const effect of c.pending.splice(0)) effect();
      return value;
    };
    assert.equal(render().isActive, false, "production ignores a true demo flag");
    c.profiles.shift().resolve({ data: { data: { subscription_status: "active" } } });
    await tick();
    await tick();
    const paid = render();
    assert.equal(paid.isActive, true);
    const refresh = paid.refresh();
    const late = c.profiles.shift();
    c.user = { id: "free" };
    assert.equal(
      render().isActive,
      false,
      "old paid state is closed before the new effect resolves",
    );
    c.profiles.shift().resolve({ data: { data: { subscription_status: "none" } } });
    await tick();
    await tick();
    assert.equal(render().isActive, false);
    late.resolve({ data: { data: { subscription_status: "active" } } });
    await refresh;
    await tick();
    assert.equal(render().isActive, false, "late paid reply cannot unlock the free account");
  } finally {
    globalThis.fetch = previous;
    rmSync(dir, { recursive: true, force: true });
  }
});
