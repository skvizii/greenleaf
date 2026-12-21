import {mkdirSync,linkSync,readdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
mkdirSync('dist/m',{recursive:true})
for(const file of readdirSync('originals')){
 if(file==='backdrop.png')continue
 try{linkSync('originals/'+file,'dist/m/'+file)}catch{copyFileSync('originals/'+file,'dist/m/'+file)}
}
const load=n=>JSON.parse(readFileSync('src/'+n+'.json'))
writeFileSync('dist/catalog.js','const products='+JSON.stringify(load('products'))+', kits='+JSON.stringify(load('sets'))+';')
