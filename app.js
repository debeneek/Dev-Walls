const wallpapers = [
  {id:1,title:'Solitary Peak',category:'Nature',tags:['mountains','dark','snow'],device:'Desktop',size:'6144 × 4096',w:6144,h:4096,popularity:98,photo:'photo-1500530855697-b586d89ba3ee'},
  {id:2,title:'Neon Drift',category:'Abstract',tags:['neon','amoled','purple'],device:'Mobile',size:'4000 × 6000',w:4000,h:6000,popularity:94,photo:'photo-1519608487953-e999c86e7455'},
  {id:3,title:'Dune Silence',category:'Minimal',tags:['desert','sand','minimal'],device:'Desktop',size:'6000 × 4000',w:6000,h:4000,popularity:91,photo:'photo-1509316785289-025f5b846b35'},
  {id:4,title:'Midnight City',category:'Architecture',tags:['city','night','dark'],device:'Desktop',size:'5472 × 3648',w:5472,h:3648,popularity:96,photo:'photo-1519608487953-e999c86e7455'},
  {id:5,title:'Emerald Current',category:'Nature',tags:['ocean','waves','green'],device:'Mobile',size:'4000 × 6000',w:4000,h:6000,popularity:89,photo:'photo-1469474968028-56623f02e42e'},
  {id:6,title:'Lunar Bloom',category:'Space',tags:['moon','space','night'],device:'Desktop',size:'7680 × 4320',w:7680,h:4320,popularity:99,photo:'photo-1444703686981-a3abbc4d4fe3'},
  {id:7,title:'Concrete Rhythm',category:'Architecture',tags:['brutalism','building','minimal'],device:'Desktop',size:'6000 × 4000',w:6000,h:4000,popularity:84,photo:'photo-1487958449943-2429e8be8625'},
  {id:8,title:'Cherry After Dark',category:'Anime',tags:['japan','cherry','pink'],device:'Mobile',size:'4000 × 6000',w:4000,h:6000,popularity:95,photo:'photo-1528360983277-13d401cdc186'},
  {id:9,title:'Velocity',category:'Cars',tags:['car','road','black'],device:'Desktop',size:'6016 × 4016',w:6016,h:4016,popularity:88,photo:'photo-1503376780353-7e6692767b70'},
  {id:10,title:'Northern Light',category:'Nature',tags:['aurora','mountains','green'],device:'Desktop',size:'8192 × 5464',w:8192,h:5464,popularity:100,photo:'photo-1483347756197-71ef80e95f73'},
  {id:11,title:'Carbon Waves',category:'Dark',tags:['amoled','black','abstract'],device:'Mobile',size:'4000 × 6000',w:4000,h:6000,popularity:92,photo:'photo-1518709268805-4e9042af9f23'},
  {id:12,title:'Quiet Geometry',category:'Minimal',tags:['white','architecture','clean'],device:'Desktop',size:'6000 × 4000',w:6000,h:4000,popularity:83,photo:'photo-1497366754035-f200968a6e72'}
];
const extra = [
  {id:13,title:'Blue Hour',category:'Nature',tags:['lake','blue','mountains'],device:'Desktop',size:'6000 × 4000',w:6000,h:4000,popularity:90,photo:'photo-1500534314209-a25ddb2bd429'},
  {id:14,title:'Orbit',category:'Space',tags:['planet','stars','dark'],device:'Mobile',size:'4000 × 6000',w:4000,h:6000,popularity:87,photo:'photo-1451187580459-43490279c0fa'},
  {id:15,title:'Tokyo Rain',category:'Architecture',tags:['japan','city','neon'],device:'Desktop',size:'6000 × 4000',w:6000,h:4000,popularity:97,photo:'photo-1514565131-fce0801e5785'},
  {id:16,title:'Soft Forms',category:'Abstract',tags:['pastel','minimal','shapes'],device:'Mobile',size:'4000 × 6000',w:4000,h:6000,popularity:82,photo:'photo-1550859492-d5da9d8e45f3'}
];
let visibleWalls=[...wallpapers], category='All', device='All', query='', showSaved=false, current=null;
let saved=new Set(JSON.parse(localStorage.getItem('devwalls-saved')||'[]'));
const $=s=>document.querySelector(s), gallery=$('#gallery');
const imageUrl=(wall,width=900)=>`https://images.unsplash.com/${wall.photo}?auto=format&fit=crop&w=${width}&q=88`;
function filtered(){
  let list=visibleWalls.filter(w=>(category==='All'||w.category===category)&&(device==='All'||w.device===device)&&(!query||[w.title,w.category,...w.tags].join(' ').toLowerCase().includes(query.toLowerCase()))&&(!showSaved||saved.has(w.id)));
  const sort=$('#sortSelect').value; return list.sort((a,b)=>sort==='resolution'?b.w*b.h-a.w*a.h:sort==='newest'?b.id-a.id:b.popularity-a.popularity);
}
function render(){
  const list=filtered(); gallery.innerHTML='';
  list.forEach((w,i)=>{const card=document.createElement('article');card.className=`wall-card ${w.device==='Mobile'?'tall':(i%7===5?'wide':'')}`;card.innerHTML=`<img src="${imageUrl(w,w.device==='Mobile'?700:1100)}" alt="${w.title} ${w.category.toLowerCase()} wallpaper" loading="lazy"><div class="card-shade"></div><button class="save-card ${saved.has(w.id)?'saved':''}" aria-label="Save ${w.title}">${saved.has(w.id)?'♥':'♡'}</button><div class="card-info"><div><h3>${w.title}</h3><p>${w.category} · ${w.device}</p></div><span class="resolution-badge">${w.w>=7000?'8K':'4K'}</span></div>`;card.addEventListener('click',e=>{if(e.target.closest('.save-card'))toggleSave(w.id);else openWall(w)});gallery.appendChild(card)});
  $('#resultText').textContent=`${list.length} exceptional wallpaper${list.length===1?'':'s'}`;$('#emptyState').hidden=!!list.length;$('#clearFilters').hidden=category==='All'&&device==='All'&&!query&&!showSaved;$('#savedCount').textContent=saved.size;
}
function toggleSave(id){saved.has(id)?saved.delete(id):saved.add(id);localStorage.setItem('devwalls-saved',JSON.stringify([...saved]));render();if(current?.id===id)$('#dialogSave').textContent=saved.has(id)?'♥':'♡';toast(saved.has(id)?'Saved to your collection':'Removed from saved')}
function setFilters(resetSaved=true){if(resetSaved)showSaved=false;render()}
document.querySelectorAll('.category').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.category').forEach(x=>x.classList.remove('active'));b.classList.add('active');category=b.dataset.category;setFilters();$('#collections').scrollIntoView({behavior:'smooth'})}));
document.querySelectorAll('[data-device]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-device]').forEach(x=>x.classList.remove('active'));b.classList.add('active');device=b.dataset.device;setFilters()}));
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();query=$('#searchInput').value.trim();setFilters();$('#collections').scrollIntoView({behavior:'smooth'})});
$('#searchInput').addEventListener('input',e=>{query=e.target.value.trim();setFilters()});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{$('#searchInput').value=b.dataset.query;query=b.dataset.query;setFilters();$('#collections').scrollIntoView({behavior:'smooth'})}));
$('#sortSelect').addEventListener('change',render);
$('#savedButton').addEventListener('click',()=>{showSaved=!showSaved;query='';$('#searchInput').value='';render();$('#collections').scrollIntoView({behavior:'smooth'});toast(showSaved?'Showing your saved walls':'Showing all walls')});
function clearAll(){category='All';device='All';query='';showSaved=false;$('#searchInput').value='';document.querySelectorAll('.category').forEach(b=>b.classList.toggle('active',b.dataset.category==='All'));document.querySelectorAll('[data-device]').forEach(b=>b.classList.toggle('active',b.dataset.device==='All'));render()}
$('#clearFilters').onclick=clearAll;$('#emptyClear').onclick=clearAll;
$('#loadMore').addEventListener('click',()=>{if(extra.every(x=>visibleWalls.some(w=>w.id===x.id))){toast('You reached the end of today’s collection');return}visibleWalls.push(...extra);render();toast('4 fresh walls added')});
function openWall(w){current=w;$('#dialogImage').src=imageUrl(w,1600);$('#dialogImage').alt=w.title;$('#dialogCategory').textContent=`${w.category} · ${w.device}`;$('#dialogTitle').textContent=w.title;$('#dialogMeta').textContent=`Original: ${w.size} · Ultra-high resolution`;$('#dialogSave').textContent=saved.has(w.id)?'♥':'♡';const options=w.device==='Mobile'?[[1080,1920,'Full HD Mobile'],[1440,2560,'QHD Mobile'],[2160,3840,'4K Mobile']]:[[1920,1080,'Full HD'],[2560,1440,'QHD'],[3840,2160,'4K UHD'],[w.w,w.h,'Original']];$('#resolutionSelect').innerHTML=options.map(([x,y,n])=>`<option value="${x}x${y}">${n} — ${x} × ${y}</option>`).join('');$('#wallpaperDialog').showModal()}
$('#dialogClose').onclick=()=>$('#wallpaperDialog').close();$('#wallpaperDialog').addEventListener('click',e=>{if(e.target===$('#wallpaperDialog'))$('#wallpaperDialog').close()});$('#dialogSave').onclick=()=>toggleSave(current.id);
$('#downloadButton').addEventListener('click',()=>{const [w,h]=$('#resolutionSelect').value.split('x');const url=`https://images.unsplash.com/${current.photo}?auto=format&fit=crop&w=${w}&h=${h}&q=95&fm=jpg`;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noreferrer';a.download=`dev-walls-${current.title.toLowerCase().replaceAll(' ','-')}-${w}x${h}.jpg`;a.click();toast('Your high-resolution wall is opening')});
$('#themeButton').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('devwalls-theme',document.body.classList.contains('dark')?'dark':'light')});if(localStorage.getItem('devwalls-theme')==='dark')document.body.classList.add('dark');
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();$('#searchInput').focus()}if(e.key==='Escape'&&$('#wallpaperDialog').open)$('#wallpaperDialog').close()});
let toastTimer;function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
render();
