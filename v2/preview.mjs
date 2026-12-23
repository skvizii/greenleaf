import http from 'node:http'
import fs from 'node:fs'
import {extname} from 'node:path'
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2','.txt':'text/plain','.pdf':'application/pdf'}
const files=new Map()
for(const x of fs.readdirSync('dist',{recursive:true})){
 const f='dist/'+x
 if(types[extname(x)]&&fs.lstatSync(f).isFile())files.set('/'+x,f)
}
http.createServer((req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self' https://xn--80aaajcmapeahqleykmtil0bk6a7d8m.xn--p1ai; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
 const path=req.url.split('?')[0]
 if(path==='/marketing')return res.writeHead(308,{Location:'/marketing/'}).end()
 const f=files.get(path.endsWith('/')?path+'index.html':path)
 if(!f||!['GET','HEAD'].includes(req.method))return res.writeHead(404).end()
 const size=fs.statSync(f).size
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const start=range?Number(range[1]):0,end=range?.[2]?Math.min(size-1,Number(range[2])):size-1
 if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
 if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 res.writeHead(range?206:200,{'Content-Type':types[extname(f)],'Content-Length':end-start+1,'Accept-Ranges':'bytes'})
 if(req.method==='HEAD')return res.end()
 const stream=fs.createReadStream(f,{start,end})
 stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
}).listen(Number(process.env.PORT||4328),'127.0.0.1',function(){console.log('http://127.0.0.1:'+this.address().port+'/')})
