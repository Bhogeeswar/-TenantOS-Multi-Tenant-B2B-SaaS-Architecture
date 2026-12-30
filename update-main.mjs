import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base = import.meta.dirname;
if(!process.argv[2]) throw Error('Pass the existing TenantOS directory as the first argument.');
const dest=fs.realpathSync(process.argv[2]);
const source=f=>path.join(base,f), target=f=>path.join(dest,f);
const hash=f=>createHash('sha256').update(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n')).digest('hex');
const allowed={
  "server.js": [
    "326ff55ad286564a295516630550ee40d12fc0ab37497b43edd284a2d8dc448c",
    "65e6ac6cedad10d5dd92e636b8afcfc309daf59e8fda733f03251de9ba5f76ad"
  ],
  "tenancy.js": [
    "69893f98f1490c0509d8ba8a4c579b3d17ea53aa6e52a049ab98b6fd56d9b84b",
    "f39b4e339c512cde13c0f2dcc3fb3da3536cdcd18ebf26d0d3b82c19c3dd38d0"
  ],
  "src/main.jsx": [
    "7264396d540a62f0b2d3cd97876f81dff7e5fc18a5d102115199b537f0c7d8bb",
    "de330e5b896d6010e346cf893c357aeb6403b262def02fe1d62c2f695ff2781c"
  ],
  "src/polish.css": [
    "18a3216d33c000af3fe94cc4612f6459d05aa2bf1837146e5a1a43273e406a08",
    "a8e618e1905edc45261ccf60a11a31a2d3f27e4b8be9af220a60055bc16f7cb7"
  ],
  "test.js": [
    "ca02e7e5fee0d1046f92dfa0e013400e5e962a14e750f75cb91cce32fb3232c3",
    "71e2562fa11c703936c96d54a9854e93a26040104947bf6f52d64ea6b5431131"
  ],
  "package.json": [
    "90a1b5e13a1931a240ce83873f95993f0f8b17a9712ac57b6f7a43deb0bda417",
    "90a1b5e13a1931a240ce83873f95993f0f8b17a9712ac57b6f7a43deb0bda417"
  ],
  "package-lock.json": [
    "4f6853d1092025e2734843af20c83015133605f4d310f40e6f1b2a7c9b34ec7d",
    "4f6853d1092025e2734843af20c83015133605f4d310f40e6f1b2a7c9b34ec7d"
  ]
};
const files=Object.keys(allowed);
for(const f of files){
  if(!fs.existsSync(target(f)) || ![...allowed[f],hash(source(f))].includes(hash(target(f))))
    throw Error('Unrecognized or locally edited '+f+'. No files changed. Compare the source manually.');
}
if(files.every(f=>hash(target(f))===hash(source(f))) && fs.existsSync(target('dist/index.html')) && hash(target('dist/index.html'))===hash(source('dist/index.html')) && fs.readdirSync(source('dist/assets')).every(f=>fs.existsSync(target('dist/assets/'+f)))) {
  console.log('Assignment update already installed. Restart npm start.'); process.exit(0);
}
const backup=target('.assignment-backup-'+Date.now());
fs.mkdirSync(backup);
const oldDist=fs.existsSync(target('dist'));
for(const f of files){
  fs.mkdirSync(path.dirname(path.join(backup,f)),{recursive:true});
  fs.copyFileSync(target(f),path.join(backup,f));
}
if(oldDist) fs.renameSync(target('dist'),path.join(backup,'dist'));
try {
  for(const f of files) fs.copyFileSync(source(f),target(f));
  fs.cpSync(source('dist'),target('dist'),{recursive:true});
} catch(e){
  for(const f of files) fs.copyFileSync(path.join(backup,f),target(f));
  if(fs.existsSync(target('dist'))) fs.renameSync(target('dist'),path.join(backup,'incomplete-dist'));
  if(oldDist) fs.renameSync(path.join(backup,'dist'),target('dist'));
  throw e;
}
console.log('Assignments installed. Backup:',backup,'\nRun npm start in',dest);
