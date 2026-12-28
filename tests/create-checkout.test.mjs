import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

// The real /api/create-checkout and /api/stripe-webhook routes against a small Stripe that keeps
// subscriptions and payment pages, so these tests check what a buyer could end up paying for.
// It has no Customers API on purpose: the live key is restricted and may not be allowed to use it.
const USER = { id: "10000000-0000-4000-8000-000000000001", email: "buyer@example.test" };
const PRICE = {
  monthly: "price_1TbKk2QjohgWhWidZ7BQKWbL",
  family: "price_1TbKk5QjohgWhWidSuAbMeTq",
};
const ORIGIN = "http://localhost:3000";

async function withRoutes(run) {
  mkdirSync(resolve("node_modules/.cache"), { recursive: true });
  const dir = mkdtempSync(resolve("node_modules/.cache/create-checkout-"));
  const env = {
    STRIPE_SECRET_KEY: "sk_test_fixture",
    STRIPE_WEBHOOK_SECRET: "whsec_fixture",
    SUPABASE_URL: "http://localhost:54321",
    SUPABASE_SERVICE_ROLE_KEY: "fixture",
  };
  const old = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  try {
    await build({
      stdin: {
        contents: `export {Route as Checkout} from './src/routes/api.create-checkout.ts';export {Route as Webhook} from './src/routes/api.stripe-webhook.ts';export {c} from 'fixture';`,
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
                  /^(fixture|@tanstack\/react-router|stripe|@supabase\/supabase-js|@\/lib\/(team-server|team-request|active-plan|document-billing-server|team-subscription)|@\/lib\/apple-billing\/access)$/,
              },
              () => ({ path: "fixture", namespace: "fixture" }),
            );
            b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
              contents: `
export const c={user:null,plan:false,apple:null,profile:{},subs:[],sessions:[],clock:100,nextIds:[],fail:{},beforeOpenList:null,ticks:()=>1};
const hit=async name=>{for(let i=c.ticks();i>0;i--)await new Promise(r=>setImmediate(r));if(c.fail[name])throw c.fail[name];};
const listed=load=>({then:(ok,bad)=>load().then(data=>({data})).then(ok,bad),async *[Symbol.asyncIterator](){yield* await load();}});
const random=()=>Math.random().toString(36).slice(2);
export default class Stripe{constructor(){
 this.webhooks={constructEventAsync:async body=>JSON.parse(body)};
 this.subscriptions={list:async({customer})=>{await hit('subscriptions.list');if(customer==='cus_gone')throw Object.assign(new Error('gone'),{code:'resource_missing'});return{data:c.subs.filter(x=>x.customer===customer)}}};
 this.prices={retrieve:async id=>{await hit('prices.retrieve');return{id,product:id==='${PRICE.family}'||id.startsWith('price_1UXA')?'prod_family':'prod_individual'}}};
 this.checkout={sessions:{
  create:async p=>{await hit('sessions.create');const id='cs_'+(c.nextIds.shift()??random());const s={id,created:c.clock,status:'open',customer:null,customer_details:null,url:'${ORIGIN}/pay/'+id,...p};c.sessions.push(s);return{...s}},
  list:({status,customer_details})=>listed(async()=>{await hit('sessions.list');if(status==='open')await c.beforeOpenList?.();return c.sessions.filter(s=>s.status===status&&(!customer_details||s.customer_details?.email===customer_details.email)).map(s=>({...s}))}),
  expire:async id=>{await hit('sessions.expire');const s=c.sessions.find(x=>x.id===id);if(s.status!=='open')throw new Error('not open');s.status='expired';return{...s}},
  retrieve:async id=>{await hit('sessions.retrieve');return{...c.sessions.find(x=>x.id===id)}}}};
}}
c.pay=(s,sub={})=>{const n=c.subs.length+1;Object.assign(s,{status:'complete',customer:'cus_'+n,customer_details:{email:s.customer_email}});const made={id:'sub_'+n,customer:s.customer,status:'trialing',metadata:s.subscription_data?.metadata??{},items:{data:[{price:{id:s.line_items?.[0].price,product:'prod_individual'}}]},...sub};c.subs.push(made);return made};
export class TeamOperationError extends Error{constructor(message,status=400){super(message);this.status=status;}}
export const createFileRoute=path=>config=>({path,...config});
const row=()=>({data:{data:c.profile},error:null});
const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>row(),single:async()=>row()})}),upsert:async v=>{c.profile=v.data;return{error:null}}}),
 auth:{admin:{getUserById:async id=>id===c.user.id?{data:{user:c.user},error:null}:{data:{user:null},error:{status:404}}}}};
export const createClient=()=>db,teamAdminClient=()=>db;
export const authenticatedTeamUser=async()=>c.user,requireCurrentTeamRequest=()=>{},hasActivePlan=async()=>c.plan,applePlan=async()=>c.apple;
export const audit=async()=>{},sendTeamEmail=async()=>{},fulfillDocumentSession=async()=>false,fulfillDocumentInvoice=async()=>false,syncTeamSubscription=async sub=>!!sub.metadata?.organizationId;
export const MAX_TEAM_WORKFLOW_BYTES=1e4,prepareTeamJson=async(r,schema)=>({data:schema.parse(await r.json())});
export const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
export const scopedTeamError=e=>e instanceof TeamOperationError?json({error:e.message},e.status):json({error:'We could not confirm this.'},503);
`,
            }));
          },
        },
      ],
    });
    const { Checkout, Webhook, c } = await import(join(dir, "route.mjs"));
    c.user = USER;
    const buy = async (priceId = PRICE.monthly) => {
      const response = await Checkout.server.handlers.POST({
        request: new Request(`${ORIGIN}/api/create-checkout`, {
          method: "POST",
          body: JSON.stringify({ priceId, userId: c.user.id }),
        }),
      });
      return { status: response.status, ...(await response.json()) };
    };
    const event = async (type, object) => {
      const response = await Webhook.server.handlers.POST({
        request: new Request(`${ORIGIN}/api/stripe-webhook`, {
          method: "POST",
          headers: { "stripe-signature": "fixture" },
          body: JSON.stringify({ type, created: 1, data: { object } }),
        }),
      });
      return response.status;
    };
    // Something this learner already paid for: `page` changes the payment page, `sub` the result.
    const paid = (sub = {}, page = {}) => {
      const session = {
        id: "cs_old",
        created: 1,
        mode: "subscription",
        customer_email: USER.email,
        subscription_data: { metadata: { userId: USER.id } },
        ...page,
      };
      c.sessions = [session];
      c.subs = [];
      return c.pay(session, sub);
    };
    const open = () => c.sessions.filter((session) => session.status === "open");
    await run({ c, buy, event, paid, open });
  } finally {
    for (const [key, value] of Object.entries(old))
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    rmSync(dir, { recursive: true, force: true });
  }
}

test("a new buyer gets one payment page tied to their account", () =>
  withRoutes(async ({ c, buy }) => {
    const result = await buy();
    assert.equal(result.status, 200);
    assert.equal(result.url, c.sessions[0].url);
    const [session] = c.sessions;
    assert.equal(session.customer_email, USER.email);
    assert.equal(session.client_reference_id, USER.id);
    assert.equal(session.subscription_data.metadata.userId, USER.id);
    assert.equal(session.subscription_data.trial_period_days, 7);
    const minutes = (session.expires_at - Date.now() / 1000) / 60;
    assert.ok(minutes > 30 && minutes <= 60, "Stripe needs more than 30 minutes");
  }));

test("a plan on our records, a team seat or an Apple plan is refused before Stripe is asked", () =>
  withRoutes(async ({ c, buy }) => {
    c.fail = { "sessions.list": new Error("Stripe must not be asked") };
    c.plan = true;
    let result = await buy();
    assert.equal(result.status, 409);
    assert.match(result.error, /already has a plan.*not been charged/s);
    c.plan = false;
    c.apple = { product_id: "x" };
    result = await buy();
    assert.equal(result.status, 409);
    assert.match(result.error, /Apple/);
    assert.equal(c.sessions.length, 0);
  }));

test("Stripe is asked too, so a plan our records missed or a failed payment still blocks", () =>
  withRoutes(async ({ buy, paid, open }) => {
    for (const status of ["active", "trialing"]) {
      paid({ status });
      const result = await buy(PRICE.family);
      assert.equal(result.status, 409, status);
      assert.match(result.error, /already have a paid plan.*unlocked/s);
    }
    for (const status of ["past_due", "unpaid", "paused", "incomplete"]) {
      paid({ status });
      const result = await buy();
      assert.equal(result.status, 409, status);
      assert.match(result.error, /payment needs fixing/);
    }
    assert.equal(open().length, 0);
    for (const status of ["canceled", "incomplete_expired"]) {
      paid({ status });
      assert.equal((await buy()).status, 200, `${status} may buy again`);
    }
  }));

test("a plan under an earlier email is found through the saved Stripe customer", () =>
  withRoutes(async ({ c, buy, paid }) => {
    c.profile = {
      stripe_customer_id: paid({}, { customer_email: "earlier@example.test" }).customer,
    };
    assert.equal((await buy()).status, 409);
    c.profile = { stripe_customer_id: "cus_gone" };
    assert.equal(
      (await buy()).status,
      200,
      "a customer deleted in Stripe does not lock anyone out",
    );
  }));

test("a payment link purchase or an earlier account with this email blocks a second plan", () =>
  withRoutes(async ({ buy, paid }) => {
    for (const metadata of [{}, { userId: "an-earlier-account" }]) {
      paid({ metadata });
      let result = await buy();
      assert.equal(result.status, 409);
      assert.match(result.error, /already being paid for with your email/);
      paid({ metadata, status: "past_due" });
      result = await buy();
      assert.equal(result.status, 409);
      assert.match(result.error, /payment needs fixing/);
    }
  }));

test("Junior, team seats and document storage do not block a course plan or lose their page", () =>
  withRoutes(async ({ c, buy, paid }) => {
    for (const sub of [
      { metadata: {}, items: { data: [{ price: { product: "prod_junior" } }] } },
      { metadata: { userId: USER.id, organizationId: "org" } },
      { metadata: { userId: USER.id, documentPurchase: "storage" } },
    ]) {
      paid(sub);
      assert.equal((await buy()).status, 200);
    }
    const page = { created: 1, status: "open", client_reference_id: USER.id, mode: "subscription" };
    c.sessions = [
      { ...page, id: "cs_team", metadata: { organizationId: "org" } },
      { ...page, id: "cs_storage", metadata: { documentPurchase: "storage" } },
      { ...page, id: "cs_module", mode: "payment", metadata: {} },
      { ...page, id: "cs_someone_else", client_reference_id: "someone-else", metadata: {} },
    ];
    c.subs = [];
    assert.equal((await buy()).status, 200);
    assert.deepEqual(
      c.sessions.slice(0, 4).map((session) => session.status),
      ["open", "open", "open", "open"],
    );
  }));

test("choosing another plan closes the first payment page", () =>
  withRoutes(async ({ c, buy, open }) => {
    await buy(PRICE.monthly);
    c.clock++;
    const second = await buy(PRICE.family);
    assert.deepEqual(
      open().map((session) => session.url),
      [second.url],
    );
  }));

test("two pages made in the same second never both stay open, whichever id sorts first", () =>
  withRoutes(async ({ c, buy, open }) => {
    for (const ids of [
      ["a", "z"],
      ["z", "a"],
    ]) {
      c.sessions = [];
      c.nextIds = [...ids];
      const results = [await buy(), await buy()];
      assert.equal(open().length, 1);
      const handedOver = results.filter((result) => result.status === 200).map(({ url }) => url);
      assert.ok(handedOver.includes(open()[0].url), "the open page belongs to a buyer's tab");
      for (const result of results.filter(({ status }) => status !== 200))
        assert.match(result.error, /already open in another tab/, "never the generic error");
    }
  }));

test("three tabs racing in any order leave exactly one page that can be paid", () =>
  withRoutes(async ({ c, buy, open }) => {
    let seed = 7;
    const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
    c.ticks = () => next(4);
    for (let round = 0; round < 300; round++) {
      c.sessions = [];
      const results = await Promise.all(
        [0, 1, 2].map(async () => {
          for (let wait = next(12); wait > 0; wait--) await new Promise((r) => setImmediate(r));
          return buy();
        }),
      );
      assert.equal(open().length, 1, `round ${round}`);
      assert.ok(results.every((result) => [200, 409].includes(result.status)));
      assert.ok(
        results.some((result) => result.url === open()[0].url),
        `round ${round}: the open page was handed to a tab`,
      );
    }
  }));

test("paying in the first tab while the second is loading blocks the second", () =>
  withRoutes(async ({ c, buy }) => {
    await buy();
    c.clock++;
    c.beforeOpenList = () => {
      c.beforeOpenList = null;
      c.pay(c.sessions[0]);
    };
    const second = await buy();
    assert.equal(second.status, 409);
    assert.equal(second.url, undefined);
    assert.equal(c.subs.length, 1);
  }));

test("if Stripe cannot confirm, no payment page is handed over and a later try works", () =>
  withRoutes(async ({ c, buy, paid }) => {
    paid({ status: "canceled" });
    for (const call of ["sessions.list", "subscriptions.list", "sessions.create"]) {
      c.fail = { [call]: new Error("PRIVATE stripe detail") };
      const result = await buy();
      assert.equal(result.status, 503, call);
      assert.equal(result.url, undefined);
      assert.doesNotMatch(result.error, /PRIVATE/);
    }
    c.fail = {};
    assert.equal((await buy()).status, 200);
    c.clock++;
    c.fail = { "sessions.expire": new Error("PRIVATE stripe detail") };
    const result = await buy();
    assert.equal(result.status, 409);
    assert.equal(result.url, undefined);
  }));

test("when someone was billed twice, ending one plan keeps the access the other pays for", () =>
  withRoutes(async ({ c, event, paid }) => {
    const first = paid({ status: "active" });
    const page = { ...c.sessions[0], id: "cs_second", status: "open" };
    c.sessions.push(page);
    const second = c.pay(page, { status: "active" });
    for (const [ended, kept] of [
      [first, second],
      [second, first],
    ])
      for (const [type, status] of [
        ["customer.subscription.deleted", "canceled"],
        ["customer.subscription.paused", "paused"],
        ["customer.subscription.updated", "past_due"],
      ]) {
        c.profile = { subscription_status: "active", subscription_id: ended.id, streak: 4 };
        ended.status = status;
        assert.equal(await event(type, ended), 200);
        assert.equal(c.profile.subscription_status, "active", `${type} ${ended.id}`);
        assert.equal(c.profile.subscription_id, kept.id);
        assert.equal(c.profile.stripe_customer_id, kept.customer);
        assert.equal(c.profile.streak, 4);
        ended.status = "active";
      }
  }));

test("ending the only plan still removes access, and a failed lookup asks Stripe to resend", () =>
  withRoutes(async ({ c, event, paid }) => {
    for (const [type, status] of [
      ["customer.subscription.deleted", "canceled"],
      ["customer.subscription.paused", "paused"],
      ["customer.subscription.updated", "past_due"],
    ]) {
      const only = paid({ status });
      c.profile = { subscription_status: "active", subscription_id: only.id };
      assert.equal(await event(type, only), 200);
      assert.equal(c.profile.subscription_status, status);
    }
    const only = paid({ status: "canceled" });
    c.profile = { subscription_status: "active" };
    c.fail = { "sessions.list": new Error("stripe down") };
    assert.ok((await event("customer.subscription.deleted", only)) >= 500);
    assert.equal(c.profile.subscription_status, "active");
  }));
