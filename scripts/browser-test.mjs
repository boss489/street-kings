import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const page=process.env.ORCA_PAGE;
if(!page)throw new Error('Set ORCA_PAGE to your Orca browser page ID. Open the dev server first.');
const source=readFileSync(new URL('./browser-checks.js',import.meta.url),'utf8');
const result=JSON.parse(execFileSync(process.env.ORCA_CLI_COMMAND||'orca',['eval','--page',page,'--expression',source,'--json'],{encoding:'utf8'}));
if(!result.ok)throw new Error(JSON.stringify(result.error));
const checks=typeof result.result.result==='string'?JSON.parse(result.result.result):result.result.result;
mkdirSync('docs',{recursive:true});writeFileSync('docs/browser-results.json',JSON.stringify({date:new Date().toISOString(),...checks},null,2));console.log(checks);
