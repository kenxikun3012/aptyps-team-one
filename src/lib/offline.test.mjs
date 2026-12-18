import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const script=readFileSync(new URL("../../public/atu-offline-sw.js",import.meta.url),"utf8");
function worker(){
  const handlers={},stored=new Map(),calls=[];
  const cache={async addAll(requests){for(const r of requests){assert.equal(r.credentials,"omit");assert.equal(r.redirect,"error");stored.set(r.url,new Response("public-pack:"+r.url));}},async match(url){return stored.get(url);}};
  const env={self:{location:{origin:"https://atu.example"},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>["unrelated","atu-offline-pack-v0","atu-offline-pack-v1"],delete:async(name)=>calls.push(name)},Request:class{constructor(url,opts){Object.assign(this,opts,{url});}},URL,Response,fetch:async()=>{throw new Error("offline");}};
  vm.runInNewContext(script,env);
  return {handlers,stored,calls};
}
test("precache only declared public learning files, no login or API data",async()=>{
  const w=worker();let job;w.handlers.install({waitUntil:p=>job=p});await job;assert.equal(w.stored.size,7);assert.ok([...w.stored.keys()].every(p=>p.startsWith("/offline/")));
  w.handlers.activate({waitUntil:p=>job=p});await job;assert.deepEqual(w.calls,["atu-offline-pack-v0"]);
});
test("offline navigation falls back to the public pack, API and POST untouched",async()=>{
  const w=worker();let job;w.handlers.install({waitUntil:p=>job=p});await job;
  let result;
  const req={url:"https://atu.example/dashboard",method:"GET",mode:"navigate"};
  w.handlers.fetch({request:req,respondWith:p=>result=p});assert.equal(await (await result).text(),"public-pack:/offline/index.html");
  for(const request of [{...req,url:"https://atu.example/api/bestie/history"},{...req,method:"POST"},{...req,url:"https://other.example/"}]){
    result=undefined;w.handlers.fetch({request,respondWith:p=>result=p});assert.equal(result,undefined);
  }
  result=undefined;w.handlers.fetch({request:{...req,url:"https://atu.example/offline/offline.js",mode:"cors"},respondWith:p=>result=p});assert.equal(await(await result).text(),"public-pack:/offline/offline.js");
});
test("all manifest and service worker assets actually exist",()=>{
  const manifest=JSON.parse(readFileSync(new URL("../../public/offline/manifest.webmanifest",import.meta.url),"utf8"));
  assert.equal(manifest.display,"standalone");
  for(const icon of manifest.icons)assert.ok(readFileSync(new URL("../../public"+icon.src,import.meta.url)).length>0);
});
