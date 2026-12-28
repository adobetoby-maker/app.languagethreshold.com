import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

// The real /api/create-checkout route against a small Stripe that keeps customers, subscriptions
// and payment pages, so these tests check what a buyer could end up paying for.
const USER = { id: "10000000-0000-4000-8000-000000000001", email: "buyer@example.test" };
const PRICE = {
  monthly: "price_1TbKk2QjohgWhWidZ7BQKWbL",
  family: "price_1TbKk5QjohgWhWidSuAbMeTq",
};

async function withRoute(run) {
  mkdirSync(resolve("node_modules/.cache"), { recursive: true });
  const dir = mkdtempSync(resolve("node_modules/.cache/create-checkout-"));
  const old = process.env.STRIPE_SECRET_KEY;
  process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
  try {
    await build({
      stdin: {
        contents: `export {Route} from './src/routes/api.create-checkout.ts';export {c} from 'fixture';`,
        resolveDir: process.cwd(),
      },
      outfile: join(dir, "route.mjs"),
      bundle: true,
      format: "esm",
      platform: "node",
      logLevel: "silent",
      plugins: [
        {
          name: "fixture",
          setup(b) {
            b.onResolve(
              {
                filter:
                  /^(fixture|@tanstack\/react-router|stripe|@\/lib\/(team-server|team-request|active-plan)|@\/lib\/apple-billing\/access)$/,
              },
              () => ({ path: "fixture", namespace: "fixture" }),
            );
            b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
              contents: `
const tick=()=>new Promise(r=>setImmediate(r));
export const c={user:null,plan:false,apple:null,saved:null,customers:[],subs:[],sessions:[],keys:new Map(),clock:100,fail:{},beforeList:null};
const hit=async name=>{await tick();if(c.fail[name])throw c.fail[name];};
export default class Stripe{constructor(){
 this.customers={
  list:async({email})=>{await hit('customers.list');return{data:c.customers.filter(x=>x.email===email)}},
  create:async(p,o)=>{await hit('customers.create');const k=o?.idempotencyKey;if(c.keys.has(k))return c.keys.get(k);const x={id:'cus_'+(c.customers.length+1),...p};c.customers.push(x);c.keys.set(k,x);return x}};
 this.subscriptions={list:async({customer})=>{await hit('subscriptions.list');if(customer==='cus_gone')throw Object.assign(new Error('gone'),{code:'resource_missing'});return{data:c.subs.filter(x=>x.customer===customer)}}};
 this.prices={retrieve:async id=>{await hit('prices.retrieve');const family=id==='${PRICE.family}'||id.startsWith('price_1UXA');return{id,active:true,currency:'usd',unit_amount:3500,recurring:{interval:'month'},product:family?'prod_family':'prod_individual'}}};
 this.checkout={sessions:{
  create:async p=>{await hit('sessions.create');const n=c.sessions.length+1;const s={id:'cs_'+n,created:c.clock,status:'open',url:'https://checkout.stripe.com/c/pay/cs_'+n,...p};c.sessions.push(s);return s},
  list:async({customer,status})=>{await hit('sessions.list');await c.beforeList?.();return{data:c.sessions.filter(s=>s.customer===customer&&s.status===status)}},
  expire:async id=>{await hit('sessions.expire');const s=c.sessions.find(x=>x.id===id);if(s.status!=='open')throw new Error('not open');s.status='expired';return s},
  retrieve:async id=>{await tick();return c.sessions.find(x=>x.id===id)}}};
}}
export const pay=(s,status='trialing')=>{s.status='complete';c.subs.push({id:'sub_'+(c.subs.length+1),customer:s.customer,status,metadata:s.subscription_data.metadata,items:{data:[{price:{id:s.line_items[0].price,product:'prod_individual'}}]}})};
c.pay=pay;
export class TeamOperationError extends Error{constructor(message,status=400){super(message);this.status=status;}}
export const createFileRoute=path=>config=>({path,...config});
export const teamAdminClient=()=>({from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{data:c.saved?{stripe_customer_id:c.saved}:{}},error:null})})})})});
export const authenticatedTeamUser=async()=>c.user,requireCurrentTeamRequest=()=>{},hasActivePlan=async()=>c.plan,applePlan=async()=>c.apple;
export const MAX_TEAM_WORKFLOW_BYTES=1e4,prepareTeamJson=async(r,schema)=>({data:schema.parse(await r.json())});
export const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
export const scopedTeamError=e=>e instanceof TeamOperationError?json({error:e.message},e.status):json({error:'We could not confirm this.'},503);
`,
            }));
          },
        },
      ],
    });
    const { Route, c } = await import(join(dir, "route.mjs"));
    c.user = USER;
    const buy = async (priceId = PRICE.monthly) => {
      const response = await Route.server.handlers.POST({
        request: new Request("https://app.languagethreshold.com/api/create-checkout", {
          method: "POST",
          body: JSON.stringify({ priceId, userId: c.user.id }),
        }),
      });
      return { status: response.status, ...(await response.json()) };
    };
    const open = () => c.sessions.filter((session) => session.status === "open");
    const sub = (over = {}) => ({
      id: "sub_x",
      customer: "cus_old",
      status: "active",
      metadata: { userId: USER.id },
      items: { data: [{ price: { id: "price_any", product: "prod_individual" } }] },
      ...over,
    });
    await run({ c, buy, open, sub });
  } finally {
    if (old === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = old;
    rmSync(dir, { recursive: true, force: true });
  }
}

test("a new buyer gets one payment page tied to their account", () =>
  withRoute(async ({ c, buy }) => {
    const result = await buy();
    assert.equal(result.status, 200);
    assert.equal(result.url, c.sessions[0].url);
    assert.equal(c.customers.length, 1);
    const [session] = c.sessions;
    assert.equal(session.customer, c.customers[0].id);
    assert.equal(session.customer_email, undefined, "Stripe refuses both at once");
    assert.equal(session.client_reference_id, USER.id);
    assert.equal(session.subscription_data.metadata.userId, USER.id);
    assert.equal(session.subscription_data.trial_period_days, 7);
  }));

test("a plan on our records, a team seat or an Apple plan is refused before Stripe is asked", () =>
  withRoute(async ({ c, buy }) => {
    c.plan = true;
    let result = await buy();
    assert.equal(result.status, 409);
    assert.match(result.error, /already has a plan.*not been charged/s);
    c.plan = false;
    c.apple = { product_id: "x" };
    result = await buy();
    assert.equal(result.status, 409);
    assert.match(result.error, /Apple/);
    assert.equal(c.customers.length + c.sessions.length, 0);
  }));

test("Stripe is asked too, so a plan our records missed or a failed payment still blocks", () =>
  withRoute(async ({ c, buy, sub }) => {
    c.customers.push({ id: "cus_old", email: USER.email });
    for (const status of ["active", "trialing"]) {
      c.subs = [sub({ status })];
      const result = await buy(PRICE.family);
      assert.equal(result.status, 409, status);
      assert.match(result.error, /already has a plan/);
    }
    for (const status of ["past_due", "unpaid", "paused", "incomplete"]) {
      c.subs = [sub({ status })];
      const result = await buy();
      assert.equal(result.status, 409, status);
      assert.match(result.error, /payment needs fixing/);
    }
    assert.equal(c.sessions.length, 0);
    for (const status of ["canceled", "incomplete_expired"]) {
      c.subs = [sub({ status })];
      assert.equal((await buy()).status, 200, `${status} may buy again`);
    }
  }));

test("a plan under an earlier email is found through the saved Stripe customer", () =>
  withRoute(async ({ c, buy, sub }) => {
    c.saved = "cus_old";
    c.customers.push({ id: "cus_old", email: "earlier@example.test" });
    c.subs = [sub()];
    assert.equal((await buy()).status, 409);
    c.saved = "cus_gone";
    assert.equal(
      (await buy()).status,
      200,
      "a customer deleted in Stripe does not lock anyone out",
    );
  }));

test("a payment link purchase or an earlier account with this email blocks a second plan", () =>
  withRoute(async ({ c, buy, sub }) => {
    c.customers.push({ id: "cus_old", email: USER.email });
    for (const metadata of [{}, { userId: "an-earlier-account" }]) {
      c.subs = [sub({ metadata })];
      const result = await buy();
      assert.equal(result.status, 409);
      assert.match(result.error, /already being paid for with your email/);
    }
  }));

test("Junior, team seats and document storage do not block a course plan", () =>
  withRoute(async ({ c, buy, sub }) => {
    c.customers.push({ id: "cus_old", email: USER.email });
    c.subs = [
      sub({ metadata: {}, items: { data: [{ price: { product: "prod_junior" } }] } }),
      sub({ metadata: { organizationId: "org" } }),
      sub({ metadata: { userId: USER.id, documentPurchase: "storage" } }),
    ];
    const result = await buy();
    assert.equal(result.status, 200);
    assert.notEqual(c.sessions[0].customer, "cus_old", "a shared billing record is never reused");
  }));

test("choosing another plan closes the first payment page", () =>
  withRoute(async ({ c, buy, open }) => {
    await buy(PRICE.monthly);
    c.clock++;
    const second = await buy(PRICE.family);
    assert.deepEqual(
      open().map((session) => session.url),
      [second.url],
    );
    assert.equal(c.customers.length, 1);
  }));

test("two tabs at the same moment leave exactly one page that can be paid", () =>
  withRoute(async ({ c, buy, open }) => {
    const results = await Promise.all([buy(PRICE.monthly), buy(PRICE.family), buy(PRICE.monthly)]);
    assert.equal(c.customers.length, 1);
    assert.equal(open().length, 1);
    assert.ok(
      results.some((result) => result.status === 200 && result.url === open()[0].url),
      "the page left open was handed to the buyer",
    );
  }));

test("paying in the first tab while the second is loading blocks the second", () =>
  withRoute(async ({ c, buy }) => {
    await buy();
    c.clock++;
    c.beforeList = () => {
      c.beforeList = null;
      c.pay(c.sessions[0]);
    };
    const second = await buy();
    assert.equal(second.status, 409);
    assert.equal(second.url, undefined);
    assert.equal(c.subs.length, 1);
  }));

test("if Stripe cannot confirm, no payment page is handed over", () =>
  withRoute(async ({ c, buy }) => {
    c.customers.push({ id: "cus_old", email: USER.email });
    for (const call of ["customers.list", "subscriptions.list", "sessions.list"]) {
      c.fail = { [call]: new Error("PRIVATE stripe detail") };
      const result = await buy();
      assert.equal(result.status, 503, call);
      assert.equal(result.url, undefined);
      assert.doesNotMatch(result.error, /PRIVATE/);
    }
    c.fail = {};
    await buy();
    c.clock++;
    c.fail = { "sessions.expire": new Error("PRIVATE stripe detail") };
    const result = await buy();
    assert.equal(result.status, 409);
    assert.equal(result.url, undefined);
    assert.match(result.error, /still finishing/);
  }));
