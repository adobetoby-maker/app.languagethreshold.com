import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";

test("rating UI keeps failed submissions retryable, prevents double saves, and ignores old-account responses", async () => {
  const dir = mkdtempSync(resolve("node_modules/.cache/app-rating-ui-"));
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  globalThis.window = new EventTarget();
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  try {
    const outfile = join(dir, "ui.mjs");
    await build({
      stdin: {
        contents: `export { AppRatingPrompt } from './src/components/AppRatingPrompt'; export { controls } from 'fixture';`,
        resolveDir: process.cwd(),
      },
      outfile,
      bundle: true,
      format: "esm",
      platform: "node",
      jsx: "automatic",
      logLevel: "silent",
      plugins: [
        {
          name: "rating-fixture",
          setup(b) {
            b.onResolve(
              {
                filter:
                  /^(fixture|react|react\/jsx-runtime|lucide-react|@\/state\/app-state|@\/state\/auth-state|@\/hooks\/use-practice-time|@\/components\/owner\/use-owner-resource|@\/components\/ui\/dialog)$/,
              },
              () => ({ path: "fixture", namespace: "fixture" }),
            );
            b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
              contents: `
          export const controls = { slots: [], cursor: 0, effects: [], owner: 'learner-a', current: true, lessons: 1, calls: [], jobs: [], begin(){this.cursor=0}, commit(){for(const f of this.effects.splice(0)) f()} };
          export function useState(v){const i=controls.cursor++;if(!(i in controls.slots)) controls.slots[i]=v;return [controls.slots[i],v=>controls.slots[i]=v]}
          export function useRef(v){const i=controls.cursor++;if(!(i in controls.slots)) controls.slots[i]={current:v};return controls.slots[i]}
          export function useEffect(f){const i=controls.cursor++;if(!(i in controls.slots)){controls.slots[i]=true;controls.effects.push(f)}}
          export const jsx=(type,props)=>({type,props}), jsxs=jsx, Fragment='fragment', Star='star', Dialog='dialog', DialogContent='dialog-content', DialogTitle='dialog-title', DialogDescription='dialog-description';
          export const useApp=()=>({state:{currentTab:'core30'}});
          export const useAuth=()=>({user:{id:controls.owner},isCurrentUser:()=>controls.current});
          export const useLessonsToday=()=>controls.lessons;
          export const useOwnerResource=()=>({allowed:true,busy:false,run:body=>{controls.calls.push(body);return new Promise((resolve,reject)=>controls.jobs.push({resolve,reject}))}});
        `,
            }));
          },
        },
      ],
    });
    const { AppRatingPrompt, controls: c } = await import(outfile);
    const render = () => {
      c.begin();
      const outer = AppRatingPrompt();
      const tree = outer.type(outer.props);
      c.commit();
      return tree;
    };
    const find = (node, p) => {
      if (!node || typeof node !== "object") return null;
      if (p(node)) return node;
      for (const child of [node.props?.children].flat(Infinity)) {
        const result = find(child, p);
        if (result) return result;
      }
      return null;
    };
    const submit = (tree) =>
      find(tree, (n) => n.type === "form").props.onSubmit({ preventDefault() {} });
    assert.equal(render(), null);
    const completed = () =>
      window.dispatchEvent(
        new CustomEvent("lt:rating-session-completed", {
          detail: { kind: "study", userId: c.owner, sessionId: crypto.randomUUID() },
        }),
      );
    completed();
    let tree = render();
    assert.equal(find(tree, (n) => n.props?.type === "submit").props.disabled, true);
    find(tree, (n) => n.props?.["aria-label"] === "2 stars").props.onChange();
    tree = render();
    const first = submit(tree);
    await submit(tree);
    assert.equal(c.calls.length, 1);
    c.jobs[0].reject(new Error("Save failed"));
    await first;
    tree = render();
    assert.equal(find(tree, (n) => n.props?.role === "alert").props.children, "Save failed");
    assert.equal(store.size, 0);
    const retry = submit(tree);
    assert.equal(c.calls[1].id, c.calls[0].id);
    c.jobs[1].resolve({ notice: "Saved" });
    await retry;
    tree = render();
    assert.ok(find(tree, (n) => n.props?.role === "status"));
    assert.deepEqual(JSON.parse(store.get("lt.app-rating.v1.learner-a")), { submitted: true });
    c.slots = [];
    c.owner = "learner-b";
    render();
    completed();
    tree = render();
    find(tree, (n) => n.props?.["aria-label"] === "1 star").props.onChange();
    tree = render();
    const stale = submit(tree);
    c.current = false;
    c.jobs[2].resolve({ notice: "Saved" });
    await stale;
    assert.equal(store.has("lt.app-rating.v1.learner-b"), false);
    assert.equal(
      find(render(), (n) => n.props?.role === "status"),
      null,
    );
  } finally {
    globalThis.localStorage = previousStorage;
    globalThis.window = previousWindow;
    rmSync(dir, { recursive: true, force: true });
  }
});
