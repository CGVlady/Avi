// static server with Range; usage: node server.cjs <root> <port>; logs every request to <root>/../<name>.reqlog
const http=require('http'),fs=require('fs'),path=require('path');const [root,port]=process.argv.slice(2);
const T={'.html':'text/html; charset=utf-8','.mp4':'video/mp4','.webp':'image/webp','.mp3':'audio/mpeg','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';const f=path.join(root,path.normalize(u));
 if(!f.startsWith(root)){s.writeHead(403);return s.end()}
 fs.stat(f,(e,st)=>{if(e||!st.isFile()){s.writeHead(404,{'content-type':'text/plain'});return s.end('404')}
  const h={'content-type':T[path.extname(f)]||'application/octet-stream','accept-ranges':'bytes','cache-control':'max-age=600','last-modified':st.mtime.toUTCString()};
  const r=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');
  if(r){let a=r[1]===''?st.size-+r[2]:+r[1],b=r[1]!==''&&r[2]!==''?Math.min(+r[2],st.size-1):st.size-1;if(a>=st.size){s.writeHead(416,{'content-range':`bytes */${st.size}`});return s.end()}
   s.writeHead(206,{...h,'content-range':`bytes ${a}-${b}/${st.size}`,'content-length':b-a+1});if(q.method==='HEAD')return s.end();fs.createReadStream(f,{start:a,end:b}).pipe(s)}
  else{s.writeHead(200,{...h,'content-length':st.size});if(q.method==='HEAD')return s.end();fs.createReadStream(f).pipe(s)}})
}).listen(+port,'127.0.0.1',()=>console.log('serving',root,port));
