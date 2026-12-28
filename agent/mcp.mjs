#!/usr/bin/env node
// Prelight as an MCP server, for Claude Code, Codex and any other agent that speaks MCP.
import readline from 'node:readline';import {tools,use,GUIDE} from './tools.mjs';import {disconnect} from './resolve.mjs';
const out=m=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...m})+'\n');let chain=Promise.resolve();
readline.createInterface({input:process.stdin}).on('line',l=>{let m;try{m=JSON.parse(l);}catch{return;}if(m.id===undefined)return;const {id,method,params={}}=m;
  if(method==='initialize')return out({id,result:{protocolVersion:params.protocolVersion||'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'prelight',version:'1.0.0'},instructions:GUIDE}});
  if(method==='ping')return out({id,result:{}});if(method==='tools/list')return out({id,result:{tools:tools.map(({call,...t})=>t)}});
  if(method==='tools/call'){chain=chain.then(async()=>{try{const r=await use(params.name,params.arguments),im=r?.image;if(r&&'image' in r)delete r.image;out({id,result:{content:[{type:'text',text:JSON.stringify(r)},...(im?[{type:'image',...im}]:[])]}});}catch(e){out({id,result:{isError:true,content:[{type:'text',text:e.message}]}});}});return;}
  out({id,error:{code:-32601,message:'Method not found'}});}).on('close',()=>chain.then(()=>{disconnect();process.exit(0);}));
