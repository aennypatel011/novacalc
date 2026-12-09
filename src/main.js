
import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
  <div class="ambient"><canvas id="scene"></canvas><div class="glow g1"></div><div class="glow g2"></div></div>
  <main class="shell">
    <header class="topbar">
      <div class="brand"><div class="brand-mark">N</div><div><b>NOVACALC</b><small>PRECISION, REIMAGINED</small></div></div>
      <button class="icon-btn" id="themeBtn" aria-label="Toggle theme">◐</button>
    </header>
    <nav class="tabs">
      <button class="tab active" data-tab="calc">Calculator</button>
      <button class="tab" data-tab="tools">Smart tools</button>
      <button class="tab" data-tab="history">History <span id="historyCount">0</span></button>
    </nav>
    <section id="calcView" class="view">
      <div class="display-card">
        <div class="mode-row"><span class="live-dot"></span><span id="modeLabel">STANDARD MODE</span><button id="scientificToggle">SCI</button></div>
        <div id="expression" class="expression">0</div>
        <div id="result" class="result">0</div>
        <div class="display-foot"><span id="angleLabel">DEG</span><button id="angleToggle">DEG / RAD</button><button id="copyResult">COPY</button></div>
      </div>
      <div class="memory-row">
        <button data-key="MC">MC</button><button data-key="MR">MR</button><button data-key="M+">M+</button><button data-key="M-">M−</button>
      </div>
      <div class="keypad" id="keypad"></div>
    </section>
    <section id="toolsView" class="view hidden">
      <div class="section-head"><div><span class="eyebrow">EVERYDAY FINANCE</span><h2>Smart tools</h2></div><span class="pill">OFFLINE</span></div>
      <div class="tool-grid">
        <article class="tool-card"><div class="tool-icon">%</div><h3>GST calculator</h3><p>Calculate tax-inclusive and exclusive totals.</p><label>Amount (₹)<input id="gstAmount" type="number" placeholder="1000"></label><label>GST rate<select id="gstRate"><option>5</option><option>12</option><option selected>18</option><option>28</option></select></label><div class="tool-result" id="gstResult">Enter an amount</div></article>
        <article class="tool-card"><div class="tool-icon">⌁</div><h3>EMI calculator</h3><p>Estimate monthly loan payments.</p><label>Loan amount (₹)<input id="loan" type="number" placeholder="500000"></label><label>Annual interest (%)<input id="interest" type="number" value="9"></label><label>Tenure (months)<input id="months" type="number" value="60"></label><div class="tool-result" id="emiResult">Enter loan details</div></article>
        <article class="tool-card"><div class="tool-icon">↗</div><h3>Discount calculator</h3><p>Quickly find your final selling price.</p><label>Original price (₹)<input id="price" type="number" placeholder="2499"></label><label>Discount (%)<input id="discount" type="number" placeholder="20"></label><div class="tool-result" id="discountResult">Enter price and discount</div></article>
        <article class="tool-card"><div class="tool-icon">⇄</div><h3>Unit converter</h3><p>Convert common length and weight units.</p><label>Value<input id="unitValue" type="number" value="1"></label><label>Conversion<select id="unitType"><option value="km-mi">Kilometres → Miles</option><option value="mi-km">Miles → Kilometres</option><option value="kg-lb">Kilograms → Pounds</option><option value="lb-kg">Pounds → Kilograms</option><option value="cm-in">Centimetres → Inches</option><option value="in-cm">Inches → Centimetres</option></select></label><div class="tool-result" id="unitResult">1 km = 0.6214 mi</div></article>
      </div>
    </section>
    <section id="historyView" class="view hidden">
      <div class="section-head"><div><span class="eyebrow">YOUR RECENT WORK</span><h2>History</h2></div><button class="clear-btn" id="clearHistory">Clear all</button></div>
      <div id="historyList" class="history-list"><div class="empty">Your calculations will appear here.</div></div>
    </section>
    <footer><span>BUILT FOR CLARITY</span><span>VERSION 1.0</span></footer>
  </main>
`;
const $ = s => document.querySelector(s);
const keypad = $('#keypad');
const standard = [
 ['AC','back','%','÷'],['7','8','9','×'],['4','5','6','−'],['1','2','3','+'],['±','0','.','=']
];
const scientific = [
 ['sin','cos','tan','√'],['ln','log','x²','xʸ'],['π','e','!','('],['AC','back','%','÷'],['7','8','9','×'],['4','5','6','−'],['1','2','3','+'],['±','0','.','=']
];
let expr = '', result = '0', memory = 0, isSci = false, radians = false, history = [];
function renderKeys() {
 const rows = isSci ? scientific : standard;
 keypad.innerHTML = rows.map(row => `<div class="key-row">${row.map(k => `<button class="key ${['÷','×','−','+','='].includes(k)?'operator':''} ${['AC','back','%'].includes(k)?'utility':''} ${k==='='?'equals':''}" data-key="${k}">${k==='back'?'⌫':k==='sqrt'?'√':k}</button>`).join('')}</div>`).join('');
 $('#modeLabel').textContent = isSci ? 'SCIENTIFIC MODE' : 'STANDARD MODE';
}
function safeEval(input) {
 let s = input.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'Math.PI').replace(/\be\b/g,'Math.E');
 s = s.replace(/(\d+(?:\.\d+)?)%/g,'($1/100)');
 s = s.replace(/(\d+(?:\.\d+)?)!/g,'fact($1)');
 s = s.replace(/√\(/g,'Math.sqrt(').replace(/√(\d+(?:\.\d+)?)/g,'Math.sqrt($1)');
 s = s.replace(/\bsin\(/g, radians?'Math.sin(':'Math.sin(Math.PI/180*').replace(/\bcos\(/g, radians?'Math.cos(':'Math.cos(Math.PI/180*').replace(/\btan\(/g, radians?'Math.tan(':'Math.tan(Math.PI/180*');
 s = s.replace(/\bln\(/g,'Math.log(').replace(/\blog\(/g,'Math.log10(');
 if (!/^[0-9+\-*/().,\sA-Za-z_PIathE]+$/.test(s)) throw Error('Invalid expression');
 if (/[+\-*/.]$/.test(s)) throw Error('Incomplete expression');
 const value = Function('fact', `"use strict"; return (${s})`)(n => {
   if (!Number.isInteger(n) || n < 0 || n > 170) throw Error('Factorial supports integers from 0 to 170');
   let v=1; for(let i=2;i<=n;i++) v*=i; return v;
 });
 if (typeof value !== 'number' || !Number.isFinite(value)) throw Error('Cannot calculate this expression');
 return Number(value.toPrecision(12));
}
function update() {
 $('#expression').textContent = expr || '0';
 try { result = expr ? String(safeEval(expr)) : '0'; $('#result').textContent = result; $('#result').classList.remove('error'); }
 catch(e) { $('#result').textContent = expr ? '…' : '0'; if (e.message !== 'Incomplete expression') $('#result').classList.add('error'); else $('#result').classList.remove('error'); }
}
function press(k) {
 if (k==='AC') { expr=''; update(); return; }
 if (k==='back') { expr=expr.slice(0,-1); update(); return; }
 if (k==='=') {
   try { const v=safeEval(expr); history.unshift({expr, value:String(v), time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}); history=history.slice(0,60); localStorage.setItem('nc-history',JSON.stringify(history)); expr=String(v); renderHistory(); update(); }
   catch(e) { $('#result').textContent=e.message; $('#result').classList.add('error'); }
   return;
 }
 if (k==='MC') { memory=0; return; }
 if (k==='MR') { expr+=String(memory); update(); return; }
 if (k==='M+') { try { memory+=safeEval(expr); } catch{} return; }
 if (k==='M-') { try { memory-=safeEval(expr); } catch{} return; }
 if (k==='±') { expr = expr.startsWith('-') ? expr.slice(1) : '-('+expr+')'; update(); return; }
 if (['sin','cos','tan','ln','log','√'].includes(k)) expr += k+'(';
 else if (k==='x²') expr += '**2';
 else if (k==='xʸ') expr += '**';
 else expr += k;
 update();
}
keypad.addEventListener('click',e=>{const b=e.target.closest('button[data-key]'); if(b){press(b.dataset.key);b.classList.add('tap');setTimeout(()=>b.classList.remove('tap'),140);}});
document.querySelector('.memory-row').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b)press(b.dataset.key);});
$('#scientificToggle').onclick=()=>{isSci=!isSci;renderKeys();};
$('#angleToggle').onclick=()=>{radians=!radians;$('#angleLabel').textContent=radians?'RAD':'DEG';update();};
$('#copyResult').onclick=async()=>{try{await navigator.clipboard.writeText(result);$('#copyResult').textContent='COPIED';setTimeout(()=>$('#copyResult').textContent='COPY',1000);}catch{}};
$('#themeBtn').onclick=()=>document.body.classList.toggle('light');
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));['calc','tools','history'].forEach(t=>$('#'+t+'View').classList.toggle('hidden',t!==b.dataset.tab));});
function renderHistory(){ $('#historyCount').textContent=history.length; $('#historyList').innerHTML=history.length?history.map((h,i)=>`<button class="history-item" data-index="${i}"><span><small>${h.time}</small><b>${h.expr}</b></span><strong>${h.value} <i>↗</i></strong></button>`).join(''):'<div class="empty">Your calculations will appear here.</div>'; }
$('#historyList').addEventListener('click',e=>{const b=e.target.closest('[data-index]');if(b){expr=history[+b.dataset.index].expr;document.querySelector('[data-tab="calc"]').click();update();}});
$('#clearHistory').onclick=()=>{history=[];localStorage.removeItem('nc-history');renderHistory();};
try{history=JSON.parse(localStorage.getItem('nc-history')||'[]')}catch{history=[]} renderHistory();
function gst(){const a=Number($('#gstAmount').value),r=Number($('#gstRate').value);$('#gstResult').textContent=a>0?`GST ₹${(a*r/100).toFixed(2)}  ·  Total ₹${(a*(1+r/100)).toFixed(2)}`:'Enter an amount';}
['gstAmount','gstRate'].forEach(id=>$('#'+id).addEventListener('input',gst));
function emi(){const p=Number($('#loan').value),annual=Number($('#interest').value),n=Number($('#months').value);if(p>0&&n>0&&annual>=0){const r=annual/1200, m=r===0?p/n:p*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);$('#emiResult').textContent=`Monthly EMI ₹${m.toFixed(2)} · Total ₹${(m*n).toFixed(2)}`;}else $('#emiResult').textContent='Enter valid loan details';}
['loan','interest','months'].forEach(id=>$('#'+id).addEventListener('input',emi));
function discount(){const p=Number($('#price').value),d=Number($('#discount').value);$('#discountResult').textContent=p>0&&d>=0&&d<=100?`You save ₹${(p*d/100).toFixed(2)} · Pay ₹${(p*(1-d/100)).toFixed(2)}`:'Enter valid price and discount';}
['price','discount'].forEach(id=>$('#'+id).addEventListener('input',discount));
const factors={'km-mi':.621371,'mi-km':1.60934,'kg-lb':2.20462,'lb-kg':.453592,'cm-in':.393701,'in-cm':2.54};
function unit(){const v=Number($('#unitValue').value),t=$('#unitType').value;$('#unitResult').textContent=`Result: ${(v*factors[t]).toFixed(5)}`;}
['unitValue','unitType'].forEach(id=>$('#'+id).addEventListener('input',unit));
document.addEventListener('keydown',e=>{if(/^[0-9.]$/.test(e.key))press(e.key);else if(['+','-','*','/','(',')'].includes(e.key))press(({ '*':'×','/':'÷','-':'−'}[e.key]||e.key));else if(e.key==='Enter')press('=');else if(e.key==='Backspace')press('back');else if(e.key==='Escape')press('AC');});
if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('/sw.js').catch(()=>{});
renderKeys(); update();

// Decorative Three.js scene; calculator remains fully functional without WebGL.
try {
 const canvas=$('#scene'), renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(45,1,.1,100); camera.position.z=7;
 const group=new THREE.Group(); scene.add(group);
 const geo=new THREE.TorusKnotGeometry(1.55,.018,180,8,2,3);
 const mat=new THREE.MeshBasicMaterial({color:0x47d9ff,transparent:true,opacity:.38});
 const knot=new THREE.Mesh(geo,mat); group.add(knot);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.05,.008,8,180),new THREE.MeshBasicMaterial({color:0x9b7cff,transparent:true,opacity:.5}));
 ring.rotation.x=.8; group.add(ring);
 const particles=new THREE.BufferGeometry(), pts=[];
 for(let i=0;i<500;i++){pts.push((Math.random()-.5)*12,(Math.random()-.5)*12,(Math.random()-.5)*5);}
 particles.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 scene.add(new THREE.Points(particles,new THREE.PointsMaterial({color:0x83bfff,size:.012,transparent:true,opacity:.6})));
 const resize=()=>{const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
 resize();addEventListener('resize',resize);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(){if(!reduce){group.rotation.y+=.0018;group.rotation.x+=.0008;}renderer.render(scene,camera);requestAnimationFrame(frame);} frame();
} catch(e) { console.info('3D background unavailable; calculator remains available.'); }
