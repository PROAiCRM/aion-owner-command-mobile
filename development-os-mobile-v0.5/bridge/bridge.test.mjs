import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionToken,sha256,timingSafeHexEqual,validateTask,verifySessionToken} from './lib.mjs';

const base={id:'TEST-001',title:'Bounded smoke test',why:'Verify one bounded behavior.',outcome:'A deterministic checked result.',risk:'LOW',executor:'Codex',repo:'PROAiCRM/aion-owner-command-mobile',targetRef:'main',allowedPaths:['development-os-mobile-v0.5/'],accept:['Test passes'],deps:[]};

test('session token roundtrip',()=>{const secret='unit-secret';const now=1_700_000_000_000;const token=createSessionToken({secret,now,ttlSec:60});assert.equal(verifySessionToken(token,{secret,now:now+30_000})?.sub,'owner');assert.equal(verifySessionToken(token,{secret,now:now+61_000}),null)});
test('passcode hash compare',()=>{const h=sha256('2468');assert.equal(timingSafeHexEqual(h,sha256('2468')),true);assert.equal(timingSafeHexEqual(h,sha256('1357')),false)});
test('task validator accepts bounded low risk task',()=>{const out=validateTask(base,{allowedRepos:['PROAiCRM/aion-owner-command-mobile']});assert.equal(out.id,'TEST-001');assert.deepEqual(out.allowedPaths,['development-os-mobile-v0.5/'])});
test('task validator blocks high risk',()=>{assert.throws(()=>validateTask({...base,risk:'HIGH'},{allowedRepos:[base.repo]}),/Owner Gate/)});
test('task validator blocks workflow edits',()=>{assert.throws(()=>validateTask({...base,allowedPaths:['.github/workflows/']},{allowedRepos:[base.repo]}),/Unsafe allowedPath/)});
