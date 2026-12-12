/* (round 118) films that keep up with the connection, on GitHub: a film starts
   at its best (1440p on a computer, 1080p on a phone); if it stops to load
   while playing (one stop over 1.5 s, or two in 20 s; never counted for 3 s
   after a jump or the loop's turn) it goes on from the same moment one step
   lighter: 1080p, 1080p light, 720p; the films after it in this visit start
   at that step. The lighter film goes in front of the one playing, so if it
   cannot be had the browser falls back to it, at the same moment */
(()=>{if(!/\.github\.io$/.test(location.hostname))return;
const K="holm-film-step",END=["-hd.mp4",".mp4","-mid.mp4","-lite.mp4"],P=HTMLMediaElement.prototype,ld=P.load;
let cap=0;try{cap=+(sessionStorage.getItem(K)||0)}catch{}
const lvl=s=>/-hd\.mp4$/.test(s)?0:/-mid\.mp4$/.test(s)?2:/-lite\.mp4$/.test(s)?3:1,base=s=>s.replace(/(-hd|-mid|-lite)?\.mp4$/,""),
set=(v,L)=>{const ss=[...v.querySelectorAll("source")];if(!ss.length)return;const n=document.createElement("source");n.setAttribute("src",base(ss[0].getAttribute("src"))+END[L]);n.type=ss[0].type;v.insertBefore(n,ss[0]);for(const x of ss)x.getAttribute("src")===n.getAttribute("src")&&x.remove()},
film=v=>v.classList&&v.classList.contains("film-video");
P.load=function(){if(film(this)){const s=this.querySelector("source"),a=s&&s.getAttribute("src");if(a&&/\.mp4$/.test(a)&&lvl(a)<cap)set(this,cap)}return ld.call(this)};
const down=v=>{const s=v.querySelector("source"),a=s&&s.getAttribute("src");if(!a)return;const L=lvl(a);if(L>=3)return;
cap=L+1;try{sessionStorage.setItem(K,String(cap))}catch{}
const t=v.currentTime,go=!v.paused;set(v,L+1);ld.call(v);
const back=()=>{v.removeEventListener("loadedmetadata",back);try{v.currentTime=t}catch{}go&&v.play().catch(()=>{})};v.addEventListener("loadedmetadata",back)};
for(const v of document.querySelectorAll(".film-video")){let on=0,sk=0,tm=0,st=[];const jump=()=>{sk=performance.now();clearTimeout(tm)};
v.addEventListener("playing",()=>{on=1;clearTimeout(tm)});v.addEventListener("emptied",()=>{on=0;st=[];clearTimeout(tm)});
v.addEventListener("seeking",jump);v.addEventListener("seeked",jump);v.addEventListener("pause",()=>clearTimeout(tm));
v.addEventListener("waiting",()=>{const n=performance.now();if(!on||v.seeking||n-sk<3e3)return;st=st.filter(x=>n-x<2e4);st.push(n);
if(st.length>=2)return void down(v);clearTimeout(tm);tm=setTimeout(()=>{v.readyState<3&&!v.paused&&!v.seeking&&performance.now()-sk>3e3&&down(v)},1500)})}})();
