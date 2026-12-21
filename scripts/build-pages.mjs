import {mkdirSync,readFileSync,writeFileSync,readdirSync,copyFileSync} from 'node:fs';
import {dirname} from 'node:path';
const read=f=>readFileSync(f,'utf8')
const {name,dependencies}=JSON.parse(read('package.json'))
const field=name.endsWith('label-kit')
function put(f,s){mkdirSync(dirname('docs/'+f),{recursive:true});writeFileSync('docs/'+f,s)}
function js(src,out){
 for(const f of readdirSync(src,{recursive:true}).filter(x=>x.endsWith('.js')))
 put(out+'/'+f,read(src+'/'+f).replace(/^\/\/# sourceMappingURL=.*$/gm,''))
}
js('dist','dist')
let licenses=read('LICENSE')+'\n'+read('THIRD-PARTY-LICENSES.md')
for(const dep of Object.keys(dependencies)){
 const root='node_modules/'+dep
 licenses+='\n'+dep+'\n'+read(root+'/LICENSE')+'\n'+read(root+'/DATA-SOURCES-AND-LICENSES.md'.replace(/DATA-SOURCES-AND-LICENSES/,dep==='field-gps-quality'?'THIRD-PARTY-LICENSES':'DATA-SOURCES-AND-LICENSES'))
 if(['field-gps-quality','specimen-locale-rules-data'].includes(dep))js(root+'/dist','vendor/'+dep)
}
put('licenses.txt',licenses)
const app=read('demo/app.js').replaceAll('"../','"./').replaceAll('"/data-packages/','"./data-packages/')
for(const [,dep,path] of app.matchAll(/fetch\("\.\/data-packages\/([^/]+)\/([^"]+)"/g))
 put('data-packages/'+dep+'/'+path,read('node_modules/'+dep+'/data/'+path))
for(const f of readdirSync('fixtures'))put('fixtures/'+f,read('fixtures/'+f))
put('app.js',app)
put('styles.css',read('demo/styles.css')+'\n.site-header a{color:inherit;text-decoration:underline}body{overflow-wrap:anywhere}')
const tip=field?'Try a sample label without sharing your location. Boundaries are fictional. Review free text before sharing.':'Choose a sample, then compare the original label with possible matches. The historical example mode offers 22 reviewed cases.'
put('index.html',read('demo/index.html').replaceAll('Kit v0.1','Kit v0.2').replaceAll('"/vendor/','"./vendor/').replace('</h1>','</h1><p>'+tip+'</p><a href="https://github.com/mush-dot-com/'+name+'">GitHub</a> · <a href="./licenses.txt">Sources &amp; licenses</a>'))
