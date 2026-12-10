import test from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';import {loadModule} from './helpers/bundle.mjs';
const {reviewBridgeActor}=await loadModule('src/lib/review-bridge-server.ts');
const owner='00000000-0000-4000-8000-000000000101';
const db={from:()=>({select(){return this},eq(){return this},async maybeSingle(){return {data:{user_id:owner},error:null}}})};
test('CRM bridge rejects missing, stale and tampered signatures before permitting owner access',async()=>{
 const prev=process.env.MARKETING_REVIEW_BRIDGE_SECRET,oldOwner=process.env.MARKETING_REVIEW_OWNER_ID;process.env.MARKETING_REVIEW_BRIDGE_SECRET='test-only-bridge';process.env.MARKETING_REVIEW_OWNER_ID=owner;
 try{const raw=JSON.stringify({action:'habit_enabled',enabled:false});const stamp=String(Date.now());const sign=(time,text)=>createHmac('sha256','test-only-bridge').update(`POST\n/api/marketing-reviews\n${time}\n${text}`).digest('hex');
 const req=(time,sig)=>new Request('https://app.example.test/api/marketing-reviews',{method:'POST',headers:{'x-review-timestamp':time,'x-review-signature':sig}});
 await assert.rejects(()=>reviewBridgeActor(req(stamp,''),db,raw));
 await assert.rejects(()=>reviewBridgeActor(req(String(Date.now()-120000),sign(String(Date.now()-120000),raw)),db,raw));
 await assert.rejects(()=>reviewBridgeActor(req(stamp,sign(stamp,raw)),db,raw+' '));
 assert.equal(await reviewBridgeActor(req(stamp,sign(stamp,raw)),db,raw),owner);
 }finally{if(prev===undefined)delete process.env.MARKETING_REVIEW_BRIDGE_SECRET;else process.env.MARKETING_REVIEW_BRIDGE_SECRET=prev;if(oldOwner===undefined)delete process.env.MARKETING_REVIEW_OWNER_ID;else process.env.MARKETING_REVIEW_OWNER_ID=oldOwner;}
});
