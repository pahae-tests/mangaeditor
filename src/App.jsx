import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'

const F="'Cairo',sans-serif"
const lerp=(a,b,t)=>a+(b-a)*t
const hex=(r,g,b)=>'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('')
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let uid=1

function geom(b){
  const {id,x,y,w,h,tx,ty,type}=b
  const cx=x+w/2,cy=y+h/2,rx=w/2,ry=h/2
  const t=Math.atan2((ty-cy)/ry,(tx-cx)/rx)
  const P=(a,k=1)=>[cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]
  const R=rng(id*7919+13),tip=[tx,ty]
  const g={cx,cy,rx,ry,pre:null,pts:null,post:null,circ:null,lw:3,k:.72}
  if(type==='thought'){
    const pts=[],N=150
    for(let i=0;i<N;i++)pts.push(P(i*2*Math.PI/N,i%2?.9+R()*.04:.97+R()*.05))
    g.pts=pts;g.lw=2.5;g.k=.66
    const e=P(t,1.03),m=Math.min(rx,ry)
    g.circ=[[.16,.1],[.46,.065],[.78,.04]].map(([f,r],i)=>[lerp(e[0],tx,f),lerp(e[1],ty,f),Math.max(4+(2-i)*2,m*r)])
  }else{
    if(type==='shout'){
      const pts=[],n=30
      for(let i=0;i<n;i++){const a=i*2*Math.PI/n+(R()-.5)*.08;pts.push(P(a,1+R()*.12));pts.push(P(a+Math.PI/n,.7+R()*.14))}
      g.pts=pts;g.k=.58
    }
    const wd=.1,c1=P(t-wd*.8),c2=P(t+wd*.8)
    g.pre=[P(t-wd),tip,P(t+wd)]
    g.post=[[lerp(c1[0],tx,.1),lerp(c1[1],ty,.1)],[lerp(c2[0],tx,.1),lerp(c2[1],ty,.1)],P(t+wd*.8,.7),P(t-wd*.8,.7)]
  }
  return g
}

function drawText(c,text,cx,cy,maxW,maxH,fs,col,clip){
  c.save();c.font=`800 ${fs}px Cairo`;c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col
  const lines=[]
  text.split('\n').forEach(par=>{
    if(!maxW){lines.push(par);return}
    let cur='';par.split(' ').forEach(wd=>{const tr=cur?cur+' '+wd:wd;if(cur&&c.measureText(tr).width>maxW){lines.push(cur);cur=wd}else cur=tr});lines.push(cur)
  })
  const lh=fs*1.3,y0=cy-(lines.length-1)*lh/2
  if(clip){c.beginPath();c.rect(cx-maxW/2,cy-maxH/2,maxW,maxH);c.clip()}
  lines.forEach((l,i)=>c.fillText(l,cx,y0+i*lh));c.restore()
}

function drawBubble(c,b){
  const g=geom(b)
  c.lineJoin='round';c.strokeStyle='#000'
  const poly=(pts,lw)=>{c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0],p[1]));c.closePath();c.fillStyle='#fff';c.fill();if(lw){c.lineWidth=lw;c.stroke()}}
  if(g.pre)poly(g.pre,3)
  if(g.pts)poly(g.pts,g.lw)
  else{c.beginPath();c.ellipse(g.cx,g.cy,g.rx,g.ry,0,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.lineWidth=3;c.stroke()}
  if(g.post)poly(g.post,0)
  if(g.circ)g.circ.forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.lineWidth=3;c.stroke()})
  drawText(c,b.text,g.cx,g.cy,g.rx*g.k*2,g.ry*g.k*2,b.fs,'#000',true)
}

function Bubble({b,sel,on,act}){
  const {x,y,w,h,tx,ty,text,fs}=b,g=geom(b)
  const s=a=>a.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')
  const st={fill:'#fff',stroke:'#000',strokeWidth:3,strokeLinejoin:'round'}
  return <g style={{pointerEvents:act?'auto':'none',cursor:'move'}} onPointerDown={e=>on(e,'move')}>
    {g.pre&&<polygon points={s(g.pre)} {...st}/>}
    {g.pts?<polygon points={s(g.pts)} {...st} strokeWidth={g.lw}/>:<ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} {...st}/>}
    {g.post&&<polygon points={s(g.post)} fill="#fff"/>}
    {g.circ&&g.circ.map((c,i)=><circle key={i} cx={c[0]} cy={c[1]} r={c[2]} {...st}/>)}
    <foreignObject x={g.cx-g.rx*g.k} y={g.cy-g.ry*g.k} width={g.rx*g.k*2} height={g.ry*g.k*2} style={{pointerEvents:'none'}}>
      <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
        <div style={{width:'100%',textAlign:'center',direction:'rtl',fontFamily:F,fontWeight:800,fontSize:fs,lineHeight:1.3,color:'#000',whiteSpace:'pre-wrap',wordBreak:'break-word'}}>{text}</div>
      </div>
    </foreignObject>
    {sel&&<>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#7c5cff" strokeDasharray="6 4" strokeWidth="1.5" style={{pointerEvents:'none'}}/>
      <circle cx={tx} cy={ty} r={11} fill="#ff4d6d" stroke="#fff" strokeWidth="2.5" style={{cursor:'crosshair'}} onPointerDown={e=>on(e,'tail')}/>
      <rect x={x+w-9} y={y+h-9} width={18} height={18} rx={4} fill="#7c5cff" stroke="#fff" strokeWidth="2.5" style={{cursor:'nwse-resize'}} onPointerDown={e=>on(e,'resize')}/>
    </>}
  </g>
}

function App(){
  const [dim,setDim]=useState(null)
  const [items,setItems]=useState([])
  const [sel,setSel]=useState(null)
  const [tool,setTool]=useState('select')
  const [color,setColor]=useState('#ff3b3b')
  const [size,setSize]=useState(24)
  const [sc,setSc]=useState(1)
  const [over,setOver]=useState(false)
  const [saving,setSaving]=useState(false)
  const [saveError,setSaveError]=useState('')
  const base=useRef(),paint=useRef(),stage=useRef(),imgEl=useRef(),ring=useRef(),hist=useRef([]),drag=useRef(null),fileRef=useRef({name:'image.png',type:'image/png'}),saveRef=useRef(),pendingImage=useRef(),S=useRef({})
  S.current={tool,color,size,dim,sc}

  const fit=()=>{const d=S.current.dim;if(d)setSc(Math.min(2,(innerWidth-340)/d.W,(innerHeight-48)/d.H))}
  useEffect(()=>{if(!dim)return;base.current.getContext('2d').drawImage(imgEl.current,0,0);paint.current.getContext('2d').clearRect(0,0,dim.W,dim.H);fit()},[dim])
  useEffect(()=>{addEventListener('resize',fit);return()=>removeEventListener('resize',fit)},[])

  const load=f=>{
    if(!f||!f.type.startsWith('image/'))return
    const im=new Image()
    const url=URL.createObjectURL(f)
    pendingImage.current=im
    im.onload=()=>{
      URL.revokeObjectURL(url)
      if(pendingImage.current!==im)return
      fileRef.current={name:f.name,type:f.type}
      imgEl.current=im
      hist.current=[]
      drag.current=null
      setItems([])
      setSel(null)
      setSaveError('')
      setDim({W:im.naturalWidth,H:im.naturalHeight})
    }
    im.onerror=()=>URL.revokeObjectURL(url)
    im.src=url
  }
  const drop=e=>{e.preventDefault();setOver(false);load(e.dataTransfer.files[0])}
  const pos=e=>{const r=stage.current.getBoundingClientRect(),{W,H}=S.current.dim;return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
  const dot=(a,b)=>{const c=paint.current.getContext('2d'),{tool,color,size}=S.current;c.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';c.strokeStyle=color;c.lineWidth=size;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}

  const sd=e=>{
    const {tool,dim}=S.current,p=pos(e)
    if(tool==='pick'){const d=base.current.getContext('2d').getImageData(Math.max(0,Math.floor(p.x)),Math.max(0,Math.floor(p.y)),1,1).data;setColor(hex(d[0],d[1],d[2]));setTool('brush');return}
    if(tool==='brush'||tool==='eraser'){const c=paint.current.getContext('2d');hist.current.push(c.getImageData(0,0,dim.W,dim.H));if(hist.current.length>20)hist.current.shift();drag.current={k:'paint',last:p};dot(p,p);return}
    setSel(null)
  }
  const idown=(e,id,k)=>{e.stopPropagation();setSel(id);drag.current={k,id,last:pos(e)}}
  const mvRing=e=>{
    const r=ring.current;if(!r)return
    const {tool,size,sc}=S.current
    if(tool!=='brush'&&tool!=='eraser'){r.style.display='none';return}
    const b=stage.current.getBoundingClientRect(),d=size*sc
    r.style.display='block';r.style.width=r.style.height=d+'px';r.style.left=(e.clientX-b.left-d/2)+'px';r.style.top=(e.clientY-b.top-d/2)+'px'
  }

  useEffect(()=>{
    const mv=e=>{
      const d=drag.current;if(!d)return
      const p=pos(e),q=d.last,dx=p.x-q.x,dy=p.y-q.y;d.last=p
      if(d.k==='paint'){dot(q,p);return}
      setItems(a=>a.map(i=>i.id!==d.id?i:d.k==='move'?{...i,x:i.x+dx,y:i.y+dy,...(i.type!=='text'&&{tx:i.tx+dx,ty:i.ty+dy})}:d.k==='tail'?{...i,tx:i.tx+dx,ty:i.ty+dy}:{...i,w:Math.max(80,i.w+dx),h:Math.max(60,i.h+dy)}))
    }
    const end=()=>{drag.current=null}
    addEventListener('pointermove',mv);addEventListener('pointerup',end)
    return()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',end)}
  },[])

  useEffect(()=>{
    const k=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();saveRef.current();return}if(/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;if((e.key==='Delete'||e.key==='Backspace')&&sel){setItems(a=>a.filter(i=>i.id!==sel));setSel(null)}}
    addEventListener('keydown',k);return()=>removeEventListener('keydown',k)
  },[sel])

  const add=type=>{
    if(!dim)return
    const id=uid++,k=Math.max(1,dim.W/800)
    if(type==='text')setItems(a=>[...a,{id,type,x:dim.W/2,y:dim.H/2,text:'نص عربي',fs:48*k,col:'#000000'}])
    else{
      const w=(type==='normal'?250:300)*k,h=(type==='normal'?160:220)*k,x=dim.W/2-w/2,y=dim.H/2-h/2
      setItems(a=>[...a,{id,type,x,y,w,h,tx:x+w/2+40*k,ty:y+h+90*k,text:'نص',fs:30*k}])
    }
    setSel(id);setTool('select')
  }
  const save=async()=>{
    if(!dim||saving)return
    setSaving(true)
    setSaveError('')
    try{
      const {name,type}=fileRef.current
      const format=/^image\/(jpeg|webp)$/.test(type)?type:'image/png'
      const cv=document.createElement('canvas')
      cv.width=dim.W
      cv.height=dim.H
      const c=cv.getContext('2d')
      c.drawImage(base.current,0,0)
      c.drawImage(paint.current,0,0)
      if(items.length){
        await document.fonts.load('800 40px Cairo',items.map(i=>i.text).join('')||'ا').catch(()=>{})
        items.forEach(i=>i.type==='text'?drawText(c,i.text,i.x,i.y,0,0,i.fs,i.col,false):drawBubble(c,i))
      }
      const blob=await new Promise(resolve=>cv.toBlob(resolve,format,.95))
      if(!blob)throw new Error('Image export failed')
      const filename=blob.type==='image/png'&&!/\.png$/i.test(name)
        ?name.replace(/(?<=.)\.[^.]+$/,'')+'.png'
        :name
      const url=URL.createObjectURL(blob)
      const link=document.createElement('a')
      link.href=url
      link.download=filename
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(url),1000)
    }catch{
      setSaveError('Impossible de sauvegarder cette image.')
    }finally{
      setSaving(false)
    }
  }
  saveRef.current=save
  const cur=items.find(i=>i.id===sel)
  const upd=p=>setItems(a=>a.map(i=>i.id===sel?{...i,...p}:i))
  const del=()=>{setItems(a=>a.filter(i=>i.id!==sel));setSel(null)}
  const undo=()=>{const h=hist.current.pop();if(h)paint.current.getContext('2d').putImageData(h,0,0)}
  const T=(id,ic,l)=><button className={'tool'+(tool===id?' on':'')} onClick={()=>setTool(id)}><span>{ic}</span>{l}</button>
  const act=tool==='select'
  const paintTool=tool==='brush'||tool==='eraser'

  return <div className="app">
    <style>{`
      :root{--bg:#0e0f14;--panel:#171922;--card:#1e212c;--line:#2b2f3d;--txt:#e9eaf2;--mut:#8b8fa3;--ac:#7c5cff;--ac2:#4f8cff}
      *{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--txt)}
      .app{display:flex;height:100vh}
      aside{width:300px;padding:16px;background:var(--panel);border-right:1px solid var(--line);overflow:auto;display:flex;flex-direction:column;gap:12px;flex-shrink:0}
      .logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;letter-spacing:-.01em}
      .logo i{width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,var(--ac),var(--ac2));display:grid;place-items:center;font-style:normal;font-size:16px}
      .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px}
      h4{margin:0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.09em;color:var(--mut)}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
      .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
      button{font:inherit;color:var(--txt);cursor:pointer}
      .tool,.btn{background:#282c3a;border:1px solid transparent;border-radius:10px;padding:9px 4px;font-size:11.5px;display:flex;flex-direction:column;align-items:center;gap:3px;transition:.15s}
      .tool span{font-size:18px;line-height:1}
      .tool:hover,.btn:hover{background:#323749}
      .tool.on{background:linear-gradient(135deg,var(--ac),var(--ac2));box-shadow:0 4px 14px #7c5cff55}
      .btn{flex-direction:row;justify-content:center;padding:9px 12px;font-size:13px}
      .btn.save{background:linear-gradient(135deg,#22c55e,#16a34a);font-weight:700;font-size:14px;padding:12px}.btn:disabled{opacity:.4;cursor:not-allowed}.btn.danger{color:#ff7b8f}.btn.danger:hover{background:#3a2530}
      .row{display:flex;align-items:center;gap:10px;justify-content:space-between}
      .sw{position:relative;width:44px;height:44px;border-radius:12px;border:2px solid #fff3;overflow:hidden;flex-shrink:0}
      .sw input{position:absolute;inset:-8px;width:calc(100% + 16px);height:calc(100% + 16px);border:0;padding:0;cursor:pointer}
      .hexv{font-family:ui-monospace,monospace;font-size:13px;color:var(--mut)}
      .pill{background:#0003;border-radius:99px;padding:2px 9px;font-size:12px;color:var(--mut)}
      input[type=range]{width:100%;accent-color:var(--ac)}
      textarea{width:100%;min-height:76px;resize:vertical;background:#12141b;color:#fff;border:1px solid var(--line);border-radius:10px;padding:10px;font-family:${F};font-size:18px;direction:rtl;text-align:center;outline:none}
      textarea:focus{border-color:var(--ac)}
      .hint{font-size:11.5px;color:var(--mut);line-height:1.5}
      .dz{border:2px dashed var(--line);border-radius:14px;padding:16px 10px;text-align:center;font-size:13px;color:var(--mut);cursor:pointer;transition:.15s}
      .dz:hover,.dz.over{border-color:var(--ac);background:#7c5cff14;color:var(--txt)}
      main{flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;padding:24px;position:relative;background:radial-gradient(circle at 50% 0,#1a1d29,var(--bg) 70%)}
      main.over::after{content:'Déposez l\\'image ici';position:absolute;inset:14px;border:3px dashed var(--ac);border-radius:20px;background:#7c5cff22;display:grid;place-items:center;font-size:22px;font-weight:700;pointer-events:none;z-index:9}
      .empty{width:min(520px,90%);padding:60px 20px;border:2px dashed var(--line);border-radius:24px;text-align:center;color:var(--mut);cursor:pointer;transition:.15s}
      .empty:hover{border-color:var(--ac);color:var(--txt)}
      .empty b{display:block;font-size:20px;color:var(--txt);margin:10px 0 4px}
      .stage{position:relative;flex-shrink:0;box-shadow:0 20px 60px #000b,0 0 0 1px #fff1;border-radius:4px;touch-action:none;user-select:none}
      .ring{position:absolute;display:none;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1.5px #000;pointer-events:none}
    `}</style>

    <aside>
      <div className="logo"><i>✦</i>Manga Studio</div>
      <button className="btn save" disabled={!dim||saving} onClick={save}>{saving?'Sauvegarde…':'💾 Sauvegarder'}</button>
      {dim&&<div className="hint" style={{marginTop:-6,textAlign:'center'}}>Fichier d’origine : {fileRef.current.name}</div>}

      {saveError&&<div className="hint" role="alert">{saveError}</div>}

      <label className={'dz'+(over?' over':'')}>
        {dim?'Changer d\'image':'Glissez une image ici'}<br/><small>ou cliquez pour parcourir</small>
        <input type="file" accept="image/*" hidden onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
      </label>

      <div className="card">
        <h4>Outils</h4>
        <div className="grid">{T('select','↖','Choisir')}{T('brush','🖌️','Pinceau')}{T('eraser','🧽','Gomme')}{T('pick','💧','Pipette')}</div>
        <button className="btn" onClick={undo}>↶ Annuler le dernier trait</button>
      </div>

      <div className="card">
        <h4>Couleur & pinceau</h4>
        <div className="row"><div className="sw" style={{background:color}}><input type="color" value={color} onChange={e=>setColor(e.target.value)}/></div>
          <div style={{flex:1}}><div className="hexv">{color.toUpperCase()}</div><div className="hint">Pipette : prend une couleur de l'image</div></div></div>
        <div className="row"><span style={{fontSize:13}}>Taille</span><span className="pill">{size}px</span></div>
        <input type="range" min="1" max="200" value={size} onChange={e=>setSize(+e.target.value)}/>
      </div>

      <div className="card">
        <h4>Bulles & texte</h4>
        <div className="grid3">
          <button className="tool" onClick={()=>add('normal')}><span>💬</span>Normale</button>
          <button className="tool" onClick={()=>add('thought')}><span>💭</span>Pensée</button>
          <button className="tool" onClick={()=>add('shout')}><span>💥</span>Crier</button>
        </div>
        <button className="btn" onClick={()=>add('text')}>＋ Texte libre</button>
      </div>

      {cur&&<div className="card">
        <h4>Élément sélectionné</h4>
        <textarea value={cur.text} onChange={e=>upd({text:e.target.value})}/>
        <div className="row"><span style={{fontSize:13}}>Taille du texte</span><span className="pill">{Math.round(cur.fs)}</span></div>
        <input type="range" min="10" max="200" value={cur.fs} onChange={e=>upd({fs:+e.target.value})}/>
        {cur.type==='text'&&<div className="row"><span style={{fontSize:13}}>Couleur du texte</span><div className="sw" style={{background:cur.col,width:34,height:34,borderRadius:9}}><input type="color" value={cur.col} onChange={e=>upd({col:e.target.value})}/></div></div>}
        {cur.type!=='text'&&<div className="hint">🔴 Point rouge : direction de la flèche<br/>🟣 Carré violet : taille de la bulle</div>}
        <button className="btn danger" onClick={del}>🗑 Supprimer</button>
      </div>}
    </aside>

    <main className={over?'over':''} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={e=>{if(e.currentTarget===e.target||!e.currentTarget.contains(e.relatedTarget))setOver(false)}} onDrop={drop}>
      {!dim?<label className="empty"><div style={{fontSize:44}}>🖼️</div><b>Glissez-déposez votre image</b>ou cliquez pour en choisir une
        <input type="file" accept="image/*" hidden onChange={e=>{load(e.target.files[0]);e.target.value=''}}/></label>:
      <div ref={stage} className="stage" onPointerDown={sd} onPointerMove={mvRing} onPointerLeave={()=>ring.current&&(ring.current.style.display='none')} style={{width:dim.W*sc,height:dim.H*sc,cursor:paintTool?'none':tool==='pick'?'crosshair':'default'}}>
        <div style={{width:dim.W,height:dim.H,position:'absolute',left:0,top:0,transform:`scale(${sc})`,transformOrigin:'0 0'}}>
          <canvas ref={base} width={dim.W} height={dim.H} style={{position:'absolute',left:0,top:0}}/>
          <canvas ref={paint} width={dim.W} height={dim.H} style={{position:'absolute',left:0,top:0}}/>
          <svg width={dim.W} height={dim.H} style={{position:'absolute',left:0,top:0,pointerEvents:'none',overflow:'visible'}}>
            {items.filter(i=>i.type!=='text').map(b=><Bubble key={b.id} b={b} sel={sel===b.id} act={act} on={(e,k)=>idown(e,b.id,k)}/>)}
          </svg>
          {items.filter(i=>i.type==='text').map(t=>
            <div key={t.id} onPointerDown={e=>idown(e,t.id,'move')} style={{position:'absolute',left:t.x,top:t.y,transform:'translate(-50%,-50%)',textAlign:'center',fontFamily:F,fontWeight:800,fontSize:t.fs,color:t.col,direction:'rtl',whiteSpace:'pre',lineHeight:1.3,cursor:'move',pointerEvents:act?'auto':'none',outline:sel===t.id?'2px dashed #7c5cff':'none',outlineOffset:6}}>{t.text}</div>)}
        </div>
        <div ref={ring} className="ring"/>
      </div>}
    </main>
  </div>
}

createRoot(document.getElementById('root')).render(<App/>)
