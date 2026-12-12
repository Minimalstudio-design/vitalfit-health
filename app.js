/* VITALFIT — zero-build, responsive fitness tracker.
   Production: Supabase Auth REST + PostgREST with RLS. Demo: localStorage only.
   Never include a service_role / secret key in this client-side code. */
(function () {
'use strict';
const cfg = window.VITALFIT_CONFIG || {};
const isConfigured = /^https:\/\/[^\s]+\.supabase\.co\/?$/.test((cfg.supabaseUrl || '').trim()) && (cfg.supabaseAnonKey || '').trim().length > 15;
const BASE = (cfg.supabaseUrl || '').replace(/\/$/, '');
const PUBLIC_KEY = cfg.supabaseAnonKey || '';
const AUTH_REDIRECT = 'https://minimalstudio-design.github.io/vitalfit-health/';
const SESSION_KEY = 'vitalfit_session_v1';
const DEMO_KEY = 'vitalfit_local_demo_v1';
const TABLES = ['body_measurements','workout_entries','nutrition_entries','wellness_entries'];
const state = {
  mode: 'live', user: null, page: 'dashboard', authTab: 'login', recovery: false,
  profile: null, admin: false, mobileMore: false, programDay: 1, videoExercise: null,
  records: {body_measurements:[],workout_entries:[],nutrition_entries:[],wellness_entries:[]},
  coachList: [], coachUserId: null, coachRecords: null, pending: false
};
const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n = v => v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v);
const nf = (v, d=1) => v==null || Number.isNaN(Number(v)) ? '—' : Number(v).toLocaleString('vi-VN',{maximumFractionDigits:d});
const today = () => {let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const daysAgo = k => {const d=new Date();d.setDate(d.getDate()-k);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dateNice = d => {if(!d)return '—';let a=String(d).slice(0,10).split('-');return a.length===3?`${a[2]}/${a[1]}/${a[0]}`:esc(d)};
const makeId = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'demo-'+Date.now()+'-'+Math.floor(Math.random()*10000);
const icons = {
 activity:'<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
 dashboard:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
 dumbbell:'<path d="m6.5 6.5 11 11m-14-12 2-2 4 4-2 2-4-4Zm13 13 2-2 4 4-2 2-4-4Zm-13-9 5-5m4 13 5-5"/>',
 trending:'<polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/>',
 meal:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18m11-18v18m0-18c-3 2-5 5-5 9h5"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 users:'<path d="M16 20v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m15-18a4 4 0 0 1 0 8m7 10v-2a4 4 0 0 0-3-3.87"/><circle cx="8.5" cy="7" r="4"/>',
 arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 chevron:'<path d="m9 18 6-6-6-6"/>',
 chevronDown:'<path d="m6 9 6 6 6-6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 droplet:'<path d="M12 2c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12Z"/>',
 moon:'<path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.6 8.6 0 1 0 20 15.2Z"/>',
 weight:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7a4 4 0 0 1 8 0m-4 3v4"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M5 17v3h14v-3"/>',
 trash:'<path d="M3 6h18m-2-1-1 16H6L5 5m4-2h6m-6 6v8m6-8v8"/>',
 external:'<path d="M14 4h6v6m0-6-9 9M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/>',
 flame:'<path d="M12 22c5 0 8-3.7 8-8 0-3-1.5-5-3-7-.5 3-2 4-3 4C14 6 11 3 10 2 10 7 4 10 4 15a8 8 0 0 0 8 7Z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 10v6m0-10h.01"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>',
 rotate:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/>',
 chart:'<path d="M3 3v18h18M7 16l4-5 4 2 5-8"/>'
};
const I = (name, cls='') => `<svg class="icon ${esc(cls)}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.activity}</svg>`;
const nav = [
  ['dashboard','Tổng quan','dashboard'],['workouts','Lịch tập','dumbbell'],['progress','Số đo & tiến độ','trending'],
  ['nutrition','Dinh dưỡng','meal'],['wellness','Sức khỏe','heart'],['profile','Hồ sơ cá nhân','user']
];
const program = [
  {name:'PULL · Độ rộng lưng',focus:'Lats · Lưng trên · Tay trước',ex:[['Lat Pulldown','3 × 8–12'],['Neutral-grip Seated Row','3 × 10–12'],['Straight-arm Pulldown','3 × 12–15'],['Face Pull nhẹ','3 × 12–15'],['Incline Dumbbell Curl','2 × 10–12']]},
  {name:'PUSH · Ngực & vai',focus:'Ưu tiên chuyển động vai không đau',ex:[['Machine Chest Press','3 × 8–12'],['Incline Dumbbell Press','3 × 8–12'],['Cable Lateral Raise nhẹ','3 × 12–15'],['Rope Triceps Pushdown','3 × 10–15'],['Band External Rotation','2 × 12–15']]},
  {name:'LOWER · Chân & core',focus:'Sức mạnh chân · Ổn định thân người',ex:[['Goblet Squat','3 × 8–12'],['Romanian Deadlift','3 × 8–12'],['Leg Curl','3 × 10–15'],['Standing Calf Raise','3 × 12–15'],['Dead Bug','3 × 10 / bên']]},
  {name:'PULL · Độ dày lưng',focus:'Lưng giữa · Vai sau',ex:[['Chest-supported Row','3 × 8–12'],['Assisted Pull-up','3 × 6–10'],['Rear Delt Fly','3 × 12–15'],['Cable Row','2 × 10–12'],['Hammer Curl','3 × 10–12']]},
  {name:'UPPER · V-Taper',focus:'Vai giữa · Xô · Kiểm soát bả vai',ex:[['Neutral-grip Lat Pulldown','3 × 10–12'],['Machine Chest Press','2 × 10–12'],['Single-arm Cable Lateral Raise','3 × 12–15'],['Reverse Pec Deck','3 × 12–15'],['Wall Slide','2 × 12']]},
  {name:'LOWER · Chân & tư thế',focus:'Chân · Core · Mobility',ex:[['Leg Press','3 × 10–12'],['Split Squat','3 × 8–10 / bên'],['Seated Leg Curl','3 × 12'],['Pallof Press','3 × 12 / bên'],['Thoracic Extension','2 × 10']]}
];

const femaleProgram = [
{name:'LOWER · Glutes & legs',focus:'Mông · Đùi trước',ex:[['Barbell Hip Thrust','3 × 8–12'],['Goblet Squat','3 × 8–12'],['Leg Press','3 × 10–12'],['Machine Hip Abduction','2 × 12–15']]},
{name:'UPPER · Back & arms',focus:'Lưng · Tay · Tư thế',ex:program[0].ex.slice(0,4)},
{name:'LOWER · Posterior chain',focus:'Mông · Đùi sau',ex:[['Romanian Deadlift','3 × 8–12'],['Bulgarian Split Squat','3 × 8–10'],['Leg Curl','3 × 10–15'],['Glute Bridge','2 × 12–15']]},
{name:'UPPER · Push & posture',focus:'Ngực · Vai · Tay sau',ex:program[1].ex.slice(0,4)},
{name:'CORE · Stability',focus:'Core · Vận động nhẹ',ex:[['Dead Bug','3 × 10 / bên'],['Pallof Press','3 × 12 / bên'],['Wall Slide','2 × 12']]},
{name:'FULL BODY · Technique',focus:'Toàn thân · Tạ nhẹ',ex:[['Goblet Squat','2 × 10'],['Cable Row','2 × 12'],['Glute Bridge','2 × 12'],['Machine Chest Press','2 × 10']]}
];
const videoLibrary = {'Romanian Deadlift':['_oyxCn2iSjU',0],'Barbell Hip Thrust':['3ryh7PNhz3E',126],'Glute Bridge':['3ryh7PNhz3E',283],'Bulgarian Split Squat':['3ryh7PNhz3E',376],'Machine Hip Abduction':['3ryh7PNhz3E',500]};
function videoPanel(title){const v=videoLibrary[title];const search='https://www.youtube.com/results?search_query='+encodeURIComponent(title+' exercise proper form');return `<section class="video-panel"><h3>${esc(title)} · VIDEO GUIDE</h3>${v?`<iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${v[0]}?start=${v[1]}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a href="https://www.youtube.com/watch?v=${v[0]}&t=${v[1]}s" target="_blank" rel="noopener">Mở YouTube nếu không phát được</a>`:`<p>Chưa có video được chọn. Tìm video đúng bài và dán liên kết YouTube để xem tại đây.</p><a href="${search}" target="_blank" rel="noopener">Tìm video hướng dẫn</a><div class="video-input"><input class="input" id="custom-video" placeholder="https://www.youtube.com/watch?v=..." aria-label="Liên kết YouTube"><button class="btn btn-accent" data-load-video>Phát video</button></div><div id="custom-player"></div>`}</section>`}
// --- Transport & auth ---
let refreshPromise = null;
function sessionRead(){try{return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')}catch{return null}}
function sessionSave(s){localStorage.setItem(SESSION_KEY,JSON.stringify(s))}
function errMsg(e){return e&&e.message?e.message:'Có lỗi xảy ra. Vui lòng thử lại.'}
async function request(url, method='GET', body=null, token=null, prefer=null){
  const h={'apikey':PUBLIC_KEY,'Content-Type':'application/json'};
  if(token)h.Authorization=`Bearer ${token}`;
  if(prefer)h.Prefer=prefer;
  let response;
  try{response=await fetch(url,{method,headers:h,body:body==null?undefined:JSON.stringify(body)})}
  catch{throw new Error('Không kết nối được máy chủ. Kiểm tra internet hoặc cấu hình Supabase.')}
  const raw=await response.text();let data=null;
  try{data=raw?JSON.parse(raw):null}catch{data=raw}
  if(!response.ok)throw new Error(data?.msg||data?.error_description||data?.message||data?.error||`Máy chủ trả về lỗi ${response.status}`);
  return data;
}
async function refreshSession(){
  if(refreshPromise)return refreshPromise;
  refreshPromise=(async()=>{
    const s=sessionRead();if(!s?.refresh_token)throw new Error('Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.');
    const data=await request(`${BASE}/auth/v1/token?grant_type=refresh_token`,'POST',{refresh_token:s.refresh_token});
    sessionSave({...data,expires_at:Math.floor(Date.now()/1000)+Number(data.expires_in||3600)});
    return data.access_token;
  })();
  try{return await refreshPromise}finally{refreshPromise=null}
}
async function token(){
  const s=sessionRead();if(!s?.access_token)throw new Error('Bạn cần đăng nhập để sử dụng.');
  if((s.expires_at||0)<Math.floor(Date.now()/1000)+60)return refreshSession();
  return s.access_token;
}
async function login(email,password){
  const data=await request(`${BASE}/auth/v1/token?grant_type=password`,'POST',{email,password});
  sessionSave({...data,expires_at:Math.floor(Date.now()/1000)+Number(data.expires_in||3600)});
  return data.user;
}
async function signup(email,password,full_name){return request(`${BASE}/auth/v1/signup?redirect_to=${encodeURIComponent(AUTH_REDIRECT)}`,'POST',{email,password,data:{full_name}})}
async function sendPasswordReset(email){return request(`${BASE}/auth/v1/recover?redirect_to=${encodeURIComponent(AUTH_REDIRECT)}`,'POST',{email})}
async function setNewPassword(password){return request(`${BASE}/auth/v1/user`,'PUT',{password},await token())}
async function logout(){
  if(state.mode==='live'&&isConfigured&&sessionRead()){try{await request(`${BASE}/auth/v1/logout`,'POST',{},await token())}catch{/* local logout always */}}
  localStorage.removeItem(SESSION_KEY);TABLES.forEach(t=>state.records[t]=[]);state.user=null;state.profile=null;state.admin=false;state.coachRecords=null;state.coachList=[];state.mode='live';state.page='dashboard';state.recovery=false;render();
}
async function tableGet(table, filters={},order='created_at.desc'){
  const p=new URLSearchParams();p.set('select','*');for(const [k,v] of Object.entries(filters))p.set(k,v);
  if(order)p.set('order',order);
  return request(`${BASE}/rest/v1/${table}?${p}`, 'GET',null,await token());
}
async function tableInsert(table,body){return request(`${BASE}/rest/v1/${table}`,'POST',body,await token(),'return=representation')}
async function tablePatch(table,field,value,body){
  const p=new URLSearchParams();p.set(field,`eq.${value}`);
  return request(`${BASE}/rest/v1/${table}?${p}`,'PATCH',body,await token(),'return=representation');
}
async function tableDelete(table,id){const p=new URLSearchParams();p.set('id',`eq.${id}`);return request(`${BASE}/rest/v1/${table}?${p}`,'DELETE',null,await token())}
async function enterLive(){
  const s=sessionRead();if(!s) return false;
  try{
    const user=await request(`${BASE}/auth/v1/user`,'GET',null,await token());
    if(!user?.id)throw new Error('Không thể xác minh tài khoản.');
    state.mode='live';state.user=user;
    await reloadData();return true;
  }catch(e){localStorage.removeItem(SESSION_KEY);state.user=null;state.profile=null;state.admin=false;state.recovery=false;toast(errMsg(e),true);return false}
}
async function reloadData(){
  if(state.mode==='demo'){loadDemo();return}
  const u=state.user.id;
  const results=await Promise.all([
    tableGet('profiles',{user_id:`eq.${u}`},null),
    ...TABLES.map(t=>tableGet(t,{user_id:`eq.${u}`}, t==='body_measurements'?'measured_on.desc,created_at.desc':'logged_on.desc,created_at.desc')),
    tableGet('app_admins',{user_id:`eq.${u}`},null)
  ]);
  state.profile=results[0]?.[0]||null;
  TABLES.forEach((t,i)=>{state.records[t]=results[i+1]||[]});
  state.admin=results[5]?.length>0;
  if(state.admin)await reloadCoach();
}
async function reloadCoach(){
  if(!state.admin||state.mode!=='live')return;
  state.coachList=(await tableGet('profiles',{share_with_coach:'eq.true'},'display_name.asc')).filter(p=>p.user_id!==state.user.id);
  if(!state.coachList.some(p=>p.user_id===state.coachUserId))state.coachUserId=state.coachList[0]?.user_id||null;
  await selectCoach(state.coachUserId,false);
}
async function selectCoach(id,shouldRender=true){
  state.coachUserId=id;
  if(!id){state.coachRecords=null}
  else if(state.mode==='live'){
    const [measure,workout]=await Promise.all([
      tableGet('body_measurements',{user_id:`eq.${id}`},'measured_on.desc'),
      tableGet('workout_entries',{user_id:`eq.${id}`},'logged_on.desc')
    ]);
    state.coachRecords={measurements:measure,workouts:workout};
  }
  if(shouldRender)render();
}
function demoSeed(){
  const measurements=[42,35,28,21,14,7,0].map((v,i)=>({id:makeId(),user_id:'demo-user',measured_on:daysAgo(v),weight_kg:Number((76.7-i*.24+(i%2)*.11).toFixed(1)),waist_cm:Number((85.6-i*.32).toFixed(1)),chest_cm:99+i*.1,arm_cm:33.5+i*.1,hip_cm:95,body_fat_pct:null,note:''}));
  const workoutEntries=[1,2,3,5,7,8,10,12,14,15,17,19].map((v,i)=>({id:makeId(),user_id:'demo-user',logged_on:daysAgo(v),exercise:['Lat Pulldown','Machine Chest Press','Goblet Squat','Cable Row'][i%4],program_day:(i%6)+1,sets:3,reps:12,weight_kg:25+(i%5)*5,minutes:50,note:''}));
  const wellness=[0,1,2,3,4,5].map((v,i)=>({id:makeId(),user_id:'demo-user',logged_on:daysAgo(v),sleep_hours:Number((6.5+(i%3)*.4).toFixed(1)),water_ml:1900+i*120,steps:6200+i*400,mood:'Tốt'}));
  const nutrition=[{id:makeId(),user_id:'demo-user',logged_on:today(),food_name:'Cơm + ức gà + rau',meal_type:'Trưa',calories:620,protein_g:48,carbs_g:70,fat_g:15}];
  return {profile:{user_id:'demo-user',display_name:'Minh Anh',height_cm:175,target_weight_kg:73,goal:'V-Taper & giảm mỡ',share_with_coach:false},body_measurements:measurements,workout_entries:workoutEntries,nutrition_entries:nutrition,wellness_entries:wellness};
}
function loadDemo(){
  let d=null;try{d=JSON.parse(localStorage.getItem(DEMO_KEY)||'null')}catch{}
  if(!d?.profile){d=demoSeed();localStorage.setItem(DEMO_KEY,JSON.stringify(d))}
  state.profile=d.profile;TABLES.forEach(t=>state.records[t]=Array.isArray(d[t])?d[t]:[]);
}
function saveDemo(){const payload={profile:state.profile};TABLES.forEach(t=>payload[t]=state.records[t]);localStorage.setItem(DEMO_KEY,JSON.stringify(payload))}
function startDemo(){state.mode='demo';state.user={id:'demo-user',email:'demo@vitalfit.local'};state.admin=false;state.page='dashboard';loadDemo();render();toast('Đang ở chế độ trải nghiệm: chỉ lưu trên thiết bị này.')}

// --- Display helpers ---
function toast(message,isError=false){
  const root=$('#toast');if(!root)return;
  const node=document.createElement('div');node.className=`toast-message${isError?' error':''}`;node.textContent=message;root.appendChild(node);setTimeout(()=>node.remove(),4500);
}
function field(label,name,type='text',value='',extra='',required=false){
  return `<label class="input-group"><span class="field-label">${esc(label)}</span><input class="input" name="${esc(name)}" type="${esc(type)}" value="${esc(value==null?'':value)}" ${extra} ${required?'required':''}></label>`;
}
function selectField(label,name,options,value=''){
  return `<label class="input-group"><span class="field-label">${esc(label)}</span><select class="select" name="${esc(name)}">${options.map(o=>{const v=Array.isArray(o)?o[0]:o;const t=Array.isArray(o)?o[1]:o;return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
}
function empty(message='Chưa có dữ liệu. Hãy thêm mục đầu tiên của bạn.'){
  return `<div class="empty-state">${I('chart')}<p>${esc(message)}</p></div>`;
}
function sorted(table,dateKey){return [...state.records[table]].sort((a,b)=>String(b[dateKey]||'').localeCompare(String(a[dateKey]||'')))}
function latestBody(){return sorted('body_measurements','measured_on')[0]||{}}
function firstBody(){return [...state.records.body_measurements].sort((a,b)=>String(a.measured_on).localeCompare(String(b.measured_on)))[0]||{}}
function sevenDayWorkouts(){return new Set(state.records.workout_entries.filter(x=>x.logged_on>=daysAgo(6)).map(x=>x.logged_on)).size}
function latestWellness(){return sorted('wellness_entries','logged_on')[0]||{}}
function sumForToday(key){return state.records.nutrition_entries.filter(x=>x.logged_on===today()).reduce((a,b)=>a+Number(b[key]||0),0)}
function lineChart(entries, xKey, yKey, unit='',height=230){
  let points=[...entries].filter(r=>n(r[yKey])!=null).sort((a,b)=>String(a[xKey]).localeCompare(String(b[xKey]))).slice(-14);
  if(!points.length)return empty('Hãy nhập số đo đầu tiên để xem biểu đồ theo thời gian.');
  const w=640,h=height,left=46,right=17,top=19,bottom=39,innerW=w-left-right,innerH=h-top-bottom;
  const ys=points.map(p=>Number(p[yKey]));let lo=Math.min(...ys),hi=Math.max(...ys);
  const pad=Math.max(.4,(hi-lo)*.33);lo-=pad;hi+=pad;
  const coords=points.map((p,i)=>({x:left+(points.length===1?innerW/2:i*innerW/(points.length-1)),y:top+(hi-Number(p[yKey]))/(hi-lo)*innerH,v:Number(p[yKey])}));
  const d=coords.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const fill=d+` L ${coords[coords.length-1].x.toFixed(1)} ${h-bottom} L ${coords[0].x.toFixed(1)} ${h-bottom} Z`;
  const grid=[0,.33,.66,1].map(t=>`<line class="chart-gridline" x1="${left}" x2="${w-right}" y1="${top+t*innerH}" y2="${top+t*innerH}"/><text class="chart-axis" x="${left-11}" y="${top+t*innerH+4}" text-anchor="end">${nf(hi-(hi-lo)*t,1)}</text>`).join('');
  const labelIndexes=[0,Math.floor((points.length-1)/2),points.length-1].filter((i,pos,a)=>a.indexOf(i)===pos);
  const label=labelIndexes.map(i=>`<text class="chart-axis" x="${coords[i].x}" y="${h-10}" text-anchor="middle">${dateNice(points[i][xKey]).slice(0,5)}</text>`).join('');
  return `<svg role="img" aria-label="Biểu đồ ${esc(yKey)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#91c3a1" stop-opacity=".32"/><stop offset="100%" stop-color="#91c3a1" stop-opacity=".01"/></linearGradient></defs>${grid}<path fill="url(#weightGrad)" d="${fill}"/><path class="chart-line" d="${d}"/>${coords.map(p=>`<circle class="chart-dot" cx="${p.x}" cy="${p.y}" r="4.5"><title>${nf(p.v)} ${esc(unit)}</title></circle>`).join('')}${label}</svg>`;
}
const del = (table,id) => `<button type="button" class="tiny-delete" data-action="delete" data-table="${esc(table)}" data-id="${esc(id)}" aria-label="Xóa mục này" title="Xóa mục này">${I('trash','sm')}</button>`;
function recordsTable(headers,rows){return `<div class="table-scroll"><table class="data-table"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
function recordEmptyOrTable(rows,headers){return rows.length?recordsTable(headers,rows):empty()}
function pageHeader(title,subtitle,action=''){
  return `<div class="topbar"><div><div class="page-eyebrow">VITALFIT / ${esc(title)}</div><h1>${esc(title)}</h1><p class="topbar-subtitle">${esc(subtitle)}</p></div><div class="top-actions"><span class="date-chip">${I('calendar','sm')}${dateNice(today())}</span>${action}</div></div>`;
}
function pageLayout(){
  const name=esc(state.profile?.display_name||'Thành viên');
  const active=state.page;
  const navBtn=([key,label,ico])=>`<button class="nav-item ${key===active?'active':''}" data-nav="${key}">${I(ico)}<span>${esc(label)}</span></button>`;
  return `<div class="shell"><aside class="sidebar"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VITAL<span class="brand-strong" style="color:#39ff99">FIT</span></span></div><div class="sidebar-label">Không gian của bạn</div><nav>${nav.map(navBtn).join('')}${state.admin?navBtn(['coach','Huấn luyện viên','users']):''}</nav><div class="sidebar-bottom"><div class="side-tip"><span class="tag dark">${I('flame','sm')} SMALL STEPS</span><h4>Mạnh hơn một chút mỗi ngày.</h4><p>Ghi lại buổi tập hôm nay để thấy sự thay đổi sau 90 ngày.</p></div><div class="side-user"><div class="avatar">${esc(name.trim().charAt(0).toUpperCase())}</div><div style="min-width:0;flex:1"><strong>${name}</strong><span>${state.mode==='demo'?'Dữ liệu demo trên máy':state.admin?'Quản trị viên':'Tài khoản cá nhân'}</span></div><button class="btn btn-sm btn-icon btn-ghost" data-action="logout" aria-label="Đăng xuất">${I('logout','sm')}</button></div></div></aside><main class="main"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px"><div class="mobile-brand"><span class="brand-mark">${I('activity','sm')}</span>VITALFIT</div>${state.mode==='demo'?'<span class="tag gold">CHẾ ĐỘ DEMO</span>':''}</div>${getPage()}<div class="site-footer">VITALFIT · Nhật ký sức khỏe cá nhân · Không thay thế tư vấn y tế</div></main><nav class="bottom-nav" aria-label="Điều hướng di động">${[['dashboard','Tổng quan','dashboard'],['workouts','Tập luyện','dumbbell'],['progress','Tiến độ','trending'],['nutrition','Ăn uống','meal']].map(([key,label,ico])=>`<button data-nav="${key}" class="${key===active?'active':''}">${I(ico)}<span>${label}</span></button>`).join('')}<button data-action="mobile-more" class="${['profile','wellness','coach'].includes(active)?'active':''}">${I('menu')}<span>Thêm</span></button></nav>${state.mobileMore?`<div class="mobile-more" data-action="close-more"><div class="mobile-more-box"><strong>Danh mục khác</strong>${[['wellness','Sức khỏe','heart'],['profile','Hồ sơ','user'],...(state.admin?[['coach','Huấn luyện viên','users']]:[])].map(([k,t,i])=>`<button data-nav="${k}">${I(i)}${t}</button>`).join('')}<button data-action="logout">${I('logout')} Đăng xuất</button><button data-action="close-more">${I('close')} Đóng</button></div></div>`:''}</div>`;
}
function renderAuth(){
  if(state.authTab==='otp')return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span>VITAL<span class="brand-strong">FIT</span></div><div class="auth-hero"><div class="auth-eyebrow">SECURE YOUR ACCOUNT</div><h1>Xác thực <em>email.</em></h1><p>Nhập mã được gửi đến hộp thư của bạn.</p></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} EMAIL VERIFICATION</span><h2>Nhập mã OTP</h2><p>Kiểm tra hộp thư đến hoặc Spam. Nếu chưa nhận được mã, hãy gửi lại.</p><form id="otp-form" class="auth-form">${field('Email','email','email',state.otpEmail||'','autocomplete="email"',true)}${field('Mã OTP','otp','text','','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10"',true)}<button class="btn btn-primary full" type="submit">Xác nhận email</button></form><form id="otp-resend-form" class="auth-form" style="margin-top:16px">${field('Email nhận lại mã','email','email',state.otpEmail||'','autocomplete="email"',true)}<button class="btn btn-ghost full" type="submit">Gửi lại mã OTP</button></form><button class="btn btn-text" data-auth-tab="login">Quay lại đăng nhập</button></div></section></div>`;

  const tab=state.authTab, sign=tab==='signup', reset=tab==='reset';
  const notice=!isConfigured?`<div class="auth-notice">${I('info','sm')} Website chưa kết nối cơ sở dữ liệu. Bạn vẫn có thể xem bản demo, hoặc điền Supabase URL và publishable/anon key trong <strong>config.js</strong> để sử dụng tài khoản thật.</div>`:'';
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VITAL<span class="brand-strong">FIT</span></span></div><div class="auth-hero"><div class="auth-eyebrow">YOUR FITNESS. YOUR JOURNEY.</div><h1>Một nơi cho mọi <em>tiến bộ</em> của bạn.</h1><p>Ghi lại từng buổi tập, theo dõi số đo và chăm sóc sức khỏe dài hạn — trên mọi thiết bị.</p></div><div class="auth-foot"><div class="auth-mini"><strong>01</strong><span>Không gian riêng cho mỗi tài khoản</span></div><div class="auth-mini"><strong>90 ngày</strong><span>Nhìn rõ sự tiến bộ từng tuần</span></div></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} PRIVATE FITNESS SPACE</span><h2>${reset?'Lấy lại mật khẩu':sign?'Tạo tài khoản mới':'Chào mừng trở lại'}</h2><p>${reset?'Nhập email đã đăng ký để nhận đường dẫn đặt mật khẩu mới.':sign?'Bắt đầu xây dựng nhật ký tập luyện dành riêng cho bạn.':'Đăng nhập để tiếp tục hành trình tốt hơn mỗi ngày.'}</p>${notice}${reset?`<form id="reset-form" class="auth-form">${field('Email đăng ký','email','email','','autocomplete="email"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>Gửi email khôi phục ${I('arrow','sm')}</button></form><button class="btn btn-text" data-auth-tab="login">Quay lại đăng nhập</button>`:`<div class="auth-tabs"><button class="${!sign?'active':''}" data-auth-tab="login">Đăng nhập</button><button class="${sign?'active':''}" data-auth-tab="signup">Đăng ký</button></div><form id="auth-form" class="auth-form">${sign?field('Tên hiển thị','full_name','text','','maxlength="60"',true):''}${field('Email','email','email','','autocomplete="email"',true)}${field('Mật khẩu','password','password','','minlength="8" autocomplete="'+(sign?'new-password':'current-password')+'"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>${sign?'Tạo tài khoản':'Đăng nhập'} ${I('arrow','sm')}</button></form>${!sign?'<button class="btn btn-text" data-auth-tab="reset">Quên mật khẩu?</button><button class="btn btn-text" data-auth-tab="otp">Xác nhận email bằng OTP</button>':''}`}<div class="demo-callout"><p>Bạn muốn xem thử giao diện trước khi kết nối lưu trữ?</p><button class="btn btn-ghost full" data-action="demo">${I('activity','sm')} Xem bản demo tương tác</button><p>Demo lưu trong trình duyệt hiện tại, không đồng bộ giữa các máy.</p></div></div></section></div>`;
}
function renderRecovery(){
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VITAL<span class="brand-strong">FIT</span></span></div><div class="auth-hero"><div class="auth-eyebrow">ACCOUNT RECOVERY</div><h1>Bảo mật dữ liệu <em>của bạn</em> trước tiên.</h1><p>Đặt mật khẩu mới để tiếp tục sử dụng tài khoản cá nhân.</p></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} BẢO MẬT TÀI KHOẢN</span><h2>Đặt mật khẩu mới</h2><p>Chọn mật khẩu tối thiểu 8 ký tự.</p><form id="new-password-form" class="auth-form">${field('Mật khẩu mới','password','password','','minlength="8" autocomplete="new-password"',true)}<button class="btn btn-primary" type="submit">Cập nhật mật khẩu ${I('check','sm')}</button></form></div></section></div>`;
}
function dashboardPage(){
 const current=latestBody(),first=firstBody(),well=latestWellness(),delta=n(current.weight_kg)!=null&&n(first.weight_kg)!=null?Number(current.weight_kg)-Number(first.weight_kg):null;
 const workouts=sorted('workout_entries','logged_on');
 const body=sorted('body_measurements','measured_on');
 return `${pageHeader('Tổng quan','Theo dõi sức khỏe và hành trình tập luyện của bạn.',`<button class="btn btn-primary btn-sm" data-nav="workouts">${I('plus','sm')} <span class="btn-label">Ghi buổi tập</span></button>`)}<section class="hero"><div class="hero-copy"><div class="hero-kicker">YOUR DAILY MOMENTUM</div><h2>Xin chào, ${esc((state.profile?.display_name||'bạn').split(' ')[0])}!<br>Tiếp tục giữ phong độ nhé.</h2><p>Mỗi buổi tập và mỗi lần ghi số đo đều đưa bạn gần mục tiêu hơn.</p><button class="btn btn-accent btn-sm" data-nav="progress">${I('trending','sm')} Cập nhật số đo</button></div><div class="hero-stat"><small>BUỔI TẬP 7 NGÀY</small><strong>${sevenDayWorkouts()}<i>/6</i></strong><small>Tiến bộ bắt đầu từ sự đều đặn</small></div></section><section class="stat-grid"><div class="card stat-card"><div class="card-heading">Cân nặng hiện tại <span class="stat-icon">${I('weight')}</span></div><strong>${nf(current.weight_kg)} <span style="font-size:14px;color:#9caba3">kg</span></strong><small>${current.measured_on?'Đo ngày '+dateNice(current.measured_on):'Chưa cập nhật'}</small></div><div class="card stat-card"><div class="card-heading">Thay đổi cân nặng <span class="stat-icon">${I('trending')}</span></div><strong>${delta!=null?(delta>0?'+':'')+nf(delta):'—'} <span style="font-size:14px;color:#9caba3">kg</span></strong><small>So với số đo đầu tiên</small></div><div class="card stat-card"><div class="card-heading">Ngày tập (7 ngày) <span class="stat-icon">${I('dumbbell')}</span></div><strong>${sevenDayWorkouts()} <span style="font-size:14px;color:#9caba3">ngày</span></strong><small>${workouts.length} bài tập đã ghi trong lịch sử</small></div><div class="card stat-card"><div class="card-heading">Giấc ngủ gần nhất <span class="stat-icon">${I('moon')}</span></div><strong>${nf(well.sleep_hours)} <span style="font-size:14px;color:#9caba3">giờ</span></strong><small>${well.logged_on?'Cập nhật '+dateNice(well.logged_on):'Chưa có dữ liệu'}</small></div></section><section class="dash-grid"><div class="card"><div class="section-head"><div><h3>Xu hướng cân nặng</h3><p>Biểu đồ đo lường theo thời gian · kg</p></div><span class="pill">${body.length} bản ghi</span></div><div class="chart-wrap">${lineChart(body,'measured_on','weight_kg','kg')}</div></div><div class="card"><div class="section-head"><div><h3>Hoạt động gần đây</h3><p>Những buổi tập bạn đã hoàn thành</p></div><button class="btn btn-text btn-sm" data-nav="workouts">Xem tất cả ${I('chevron','sm')}</button></div><div class="activity-list">${workouts.slice(0,5).map(w=>`<div class="activity-item"><span class="activity-icon">${I('dumbbell','sm')}</span><div class="activity-text"><strong>${esc(w.exercise)}</strong><small>${dateNice(w.logged_on)} · ${nf(w.sets,0)} hiệp × ${nf(w.reps,0)} lần</small></div><span class="activity-number">${nf(w.weight_kg)} kg</span></div>`).join('')||empty('Chưa có buổi tập nào.')}</div></div></section><section class="quick-grid"><div class="card quick-card"><div><span class="tag">NHẬT KÝ</span><h3>Bữa ăn mỗi ngày</h3><p>Theo dõi năng lượng và protein đã nạp, không cần app riêng.</p><button class="btn btn-text btn-sm" data-nav="nutrition">Mở dinh dưỡng ${I('arrow','sm')}</button></div><div class="quick-circle">${I('meal','lg')}</div></div><div class="card quick-card"><div><span class="tag">THÓI QUEN</span><h3>Giấc ngủ & sức khỏe</h3><p>Lưu nước uống, bước chân và giấc ngủ mỗi ngày.</p><button class="btn btn-text btn-sm" data-nav="wellness">Cập nhật sức khỏe ${I('arrow','sm')}</button></div><div class="quick-circle">${I('heart','lg')}</div></div></section>`;
}
function windowVitalMale(){return program}
function workoutsPage(){
 const track=state.profile?.training_track==='female'?'female':'male'; const program=track==='female'?femaleProgram:windowVitalMale();
 const day=program[state.programDay-1],rows=sorted('workout_entries','logged_on');
 const options=program.flatMap(p=>p.ex.map(e=>e[0]));
 return `${pageHeader('Lịch tập','Giáo án tham khảo 6 buổi/tuần và nhật ký mức tạ.')}<div class="content-grid"><div class="stack"><section class="card"><div class="card-head"><h3>${track==='female'?'GLUTES & FULL BODY':'V-TAPER & STRENGTH'} · 6 BUỔI</h3><div class="track-switch"><button data-track="male" class="${track==='male'?'active':''}">NAM / V-TAPER</button><button data-track="female" class="${track==='female'?'active':''}">NỮ / FULL BODY</button></div><p>Chọn theo mục tiêu; cả hai giáo án đều dành cho mọi giới.</p><p>Chọn ngày để xem gợi ý bài tập; ngày thứ 7 dành cho nghỉ ngơi hoặc vận động nhẹ.</p></div><div class="pill-tabs">${program.map((_,i)=>`<button data-program-day="${i+1}" class="${i+1===state.programDay?'active':''}">Buổi ${i+1}</button>`).join('')}</div><div class="program-header"><div><span class="tag dark">DAY ${state.programDay} / 6</span><h3>${esc(day.name)}</h3><p>${esc(day.focus)}</p></div>${I('dumbbell','lg')}</div><div class="exercise-list">${day.ex.map(([title,rep],i)=>`<div class="exercise-item"><div class="exercise-count">${String(i+1).padStart(2,'0')}</div><div class="exercise-info"><strong>${esc(title)}</strong><small>${esc(rep)} · Nghỉ 60–120 giây</small></div><button class="btn btn-ghost btn-sm" data-video="${esc(title)}">▶ VIDEO</button></div>`).join('')}</div>${state.videoExercise?videoPanel(state.videoExercise):''}<p class="form-note">Gợi ý chung, không phải chương trình y tế cá nhân. Nếu đau vai, ngừng động tác gây đau và điều chỉnh với chuyên gia phù hợp.</p></section><section class="card"><div class="section-head"><div><h3>Lịch sử luyện tập</h3><p>Lưu số hiệp, số lần và mức tạ của từng bài.</p></div><span class="pill">${rows.length} bản ghi</span></div>${recordEmptyOrTable(rows.slice(0,35).map(w=>`<tr><td>${dateNice(w.logged_on)}</td><td><strong>${esc(w.exercise)}</strong></td><td>${nf(w.sets,0)} × ${nf(w.reps,0)}</td><td>${nf(w.weight_kg)} kg</td><td>${del('workout_entries',w.id)}</td></tr>`),['Ngày','Bài tập','Sets × Reps','Tạ',''])}</section></div><section class="card"><div class="card-head"><h3>Ghi lại bài tập</h3><p>Mỗi dòng ghi một bài tập. Bạn có thể thêm nhiều bài vào cùng một ngày.</p></div><form id="workout-form" class="form-grid">${field('Ngày tập','logged_on','date',today(),'max="'+today()+'"',true)}${selectField('Buổi trong lịch','program_day',program.map((d,i)=>[i+1,'Buổi '+(i+1)]),state.programDay)}<label class="input-group span-all"><span class="field-label">Tên bài tập</span><input class="input" name="exercise" list="exercise-list" maxlength="150" placeholder="Ví dụ: Lat Pulldown" required><datalist id="exercise-list">${[...new Set(options)].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>${field('Số hiệp','sets','number','3','min="1" max="30" step="1"',true)}${field('Số lần / hiệp','reps','number','12','min="1" max="200" step="1"',true)}${field('Mức tạ (kg)','weight_kg','number','','min="0" max="1000" step="0.5"')}${field('Phút tập (tùy chọn)','minutes','number','','min="0" max="600" step="1"')}<label class="input-group span-all"><span class="field-label">Ghi chú</span><textarea name="note" class="textarea" maxlength="1000" placeholder="Cảm giác, mức nặng, kỹ thuật…"></textarea></label><button type="submit" class="btn btn-primary full span-all">${I('plus','sm')} Lưu bài tập</button></form></section></div>`;
}
function progressPage(){
 const rows=sorted('body_measurements','measured_on'),c=latestBody(),f=firstBody();
 return `${pageHeader('Số đo & tiến độ','Theo dõi thay đổi cơ thể theo ngày, tuần hoặc tháng.',`<button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} <span class="btn-label">Xuất dữ liệu</span></button>`)}<div class="content-grid"><div class="stack"><section class="card"><div class="section-head"><div><h3>Thay đổi cân nặng</h3><p>Đường xu hướng 14 lần đo gần nhất</p></div><span class="pill">${rows.length} lần đo</span></div><div class="progress-summary"><div><span>Ban đầu</span><strong>${nf(f.weight_kg)} kg</strong></div><div><span>Hiện tại</span><strong>${nf(c.weight_kg)} kg</strong></div><div><span>Mục tiêu</span><strong>${nf(state.profile?.target_weight_kg)} kg</strong></div></div><div class="chart-wrap">${lineChart(rows,'measured_on','weight_kg','kg')}</div></section><section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số</h3><p>Ghi theo thời gian để xem sự thay đổi thực tế.</p></div></div>${recordEmptyOrTable(rows.map(r=>`<tr><td>${dateNice(r.measured_on)}</td><td><strong>${nf(r.weight_kg)}</strong></td><td>${nf(r.waist_cm)}</td><td>${nf(r.chest_cm)}</td><td>${nf(r.arm_cm)}</td><td>${del('body_measurements',r.id)}</td></tr>`),['Ngày','Kg','Eo (cm)','Ngực (cm)','Tay (cm)',''])}</section></div><section class="card"><div class="card-head"><h3>Cập nhật số đo</h3><p>Không bắt buộc điền tất cả các ô. Nên đo trong điều kiện tương tự để dễ so sánh.</p></div><form id="measurement-form" class="form-grid">${field('Ngày đo','measured_on','date',today(),'max="'+today()+'"',true)}${field('Cân nặng (kg)','weight_kg','number','','min="20" max="400" step="0.1"')}${field('Vòng eo (cm)','waist_cm','number','','min="30" max="250" step="0.1"')}${field('Vòng ngực (cm)','chest_cm','number','','min="30" max="250" step="0.1"')}${field('Vòng mông (cm)','hip_cm','number','','min="30" max="250" step="0.1"')}${field('Bắp tay (cm)','arm_cm','number','','min="15" max="100" step="0.1"')}${field('Mỡ cơ thể (%)','body_fat_pct','number','','min="1" max="70" step="0.1"')}<label class="input-group span-all"><span class="field-label">Ghi chú</span><textarea class="textarea" name="note" maxlength="1000" placeholder="Thời điểm đo hoặc thay đổi đáng chú ý…"></textarea></label><button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu chỉ số mới</button></form></section></div>`;
}
function nutritionPage(){
 const rows=sorted('nutrition_entries','logged_on');let cals=sumForToday('calories'),proteins=sumForToday('protein_g'),carbs=sumForToday('carbs_g'),fat=sumForToday('fat_g');
 return `${pageHeader('Dinh dưỡng','Ghi lại các bữa ăn và ước tính lượng dinh dưỡng.')}<div class="content-grid"><div class="stack"><section class="card"><div class="section-head"><div><h3>Tổng dinh dưỡng hôm nay</h3><p>${dateNice(today())} · Các con số do bạn nhập, không tự ước tính.</p></div><span class="tag">DAILY INTAKE</span></div><div class="macro-tiles"><div class="macro-tile"><small>Năng lượng</small><strong>${nf(cals,0)}</strong><small>kcal</small></div><div class="macro-tile"><small>Protein</small><strong>${nf(proteins,0)}</strong><small>g</small></div><div class="macro-tile"><small>Carbs</small><strong>${nf(carbs,0)}</strong><small>g</small></div><div class="macro-tile"><small>Chất béo</small><strong>${nf(fat,0)}</strong><small>g</small></div></div>${[['Protein','protein',proteins,Math.max(proteins+carbs+fat,1)],['Carbohydrate','carbs',carbs,Math.max(proteins+carbs+fat,1)],['Chất béo','fat',fat,Math.max(proteins+carbs+fat,1)]].map(([title,cls,value,maximum])=>`<div class="macro-row"><span>${title}</span><strong>${nf(value,0)} g</strong></div><div class="macro-bar"><div class="macro-fill ${cls}" style="width:${Math.min(100,value/maximum*100)}%"></div></div>`).join('')}<p class="form-note">Biểu đồ thể hiện tỷ lệ macro đã nhập, không phải mức mục tiêu khuyến nghị.</p></section><section class="card"><div class="section-head"><div><h3>Nhật ký bữa ăn</h3><p>Thực phẩm và các số liệu bạn đã lưu.</p></div><span class="pill">${rows.length} mục</span></div>${recordEmptyOrTable(rows.slice(0,50).map(r=>`<tr><td>${dateNice(r.logged_on)}</td><td><strong>${esc(r.food_name)}</strong><div class="small muted">${esc(r.meal_type)}</div></td><td>${nf(r.calories,0)}</td><td>${nf(r.protein_g,0)}g</td><td>${del('nutrition_entries',r.id)}</td></tr>`),['Ngày','Món','Kcal','Protein',''])}</section></div><section class="card"><div class="card-head"><h3>Thêm bữa ăn</h3><p>Nhập số dinh dưỡng từ nhãn thực phẩm hoặc công cụ bạn tin cậy.</p></div><form id="nutrition-form" class="form-grid">${field('Ngày','logged_on','date',today(),'max="'+today()+'"',true)}${selectField('Bữa ăn','meal_type',['Sáng','Trưa','Tối','Phụ','Khác'])}<div class="span-all">${field('Tên món hoặc khẩu phần','food_name','text','','maxlength="150" placeholder="Ví dụ: 200g ức gà + cơm"',true)}</div>${field('Kcal','calories','number','','min="0" max="15000" step="0.1"')}${field('Protein (g)','protein_g','number','','min="0" max="1000" step="0.1"')}${field('Carbs (g)','carbs_g','number','','min="0" max="1000" step="0.1"')}${field('Chất béo (g)','fat_g','number','','min="0" max="1000" step="0.1"')}<button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu bữa ăn</button></form></section></div>`;
}
function wellnessPage(){
 const rows=sorted('wellness_entries','logged_on'),w=latestWellness();
 return `${pageHeader('Sức khỏe','Các thói quen hằng ngày hỗ trợ phục hồi và sinh hoạt.')}<div class="content-grid"><div class="stack"><section class="card"><div class="card-head"><h3>Sức khỏe gần nhất</h3><p>Nhật ký gần đây nhất: ${dateNice(w.logged_on)}</p></div><div class="wellness-grid"><div class="wellness-metric">${I('moon')}<strong>${nf(w.sleep_hours)} h</strong><p>Giấc ngủ</p></div><div class="wellness-metric">${I('droplet')}<strong>${nf(w.water_ml,0)} ml</strong><p>Nước uống</p></div><div class="wellness-metric">${I('activity')}<strong>${nf(w.steps,0)}</strong><p>Bước chân</p></div></div></section><section class="card"><div class="section-head"><div><h3>Lịch sử sức khỏe</h3><p>Giấc ngủ, nước, bước chân và cảm nhận.</p></div></div>${recordEmptyOrTable(rows.slice(0,35).map(r=>`<tr><td>${dateNice(r.logged_on)}</td><td><strong>${nf(r.sleep_hours)} h</strong></td><td>${nf(r.water_ml,0)} ml</td><td>${nf(r.steps,0)}</td><td>${esc(r.mood)}</td><td>${del('wellness_entries',r.id)}</td></tr>`),['Ngày','Ngủ','Nước','Bước','Cảm nhận',''])}</section></div><section class="card"><div class="card-head"><h3>Ghi nhật ký hằng ngày</h3><p>Không cần điền mọi chỉ số. Chỉ ghi số bạn thực sự theo dõi.</p></div><form id="wellness-form" class="form-grid">${field('Ngày','logged_on','date',today(),'max="'+today()+'"',true)}${selectField('Tâm trạng','mood',['Rất tốt','Tốt','Ổn','Mệt','Căng thẳng'],'Ổn')}${field('Ngủ (giờ)','sleep_hours','number','','min="0" max="24" step="0.1"')}${field('Nước (ml)','water_ml','number','','min="0" max="15000" step="50"')}${field('Bước chân','steps','number','','min="0" max="150000" step="1"')}<button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu sức khỏe</button></form><div class="divider"></div><div class="alert">${I('info','sm')} Ghi chép mang tính tự theo dõi và không thay thế cho việc khám, chẩn đoán hoặc điều trị y tế.</div></section></div>`;
}
function profilePage(){
 const p=state.profile||{};
 return `${pageHeader('Hồ sơ cá nhân','Cập nhật thông tin mục tiêu và quyền riêng tư.',`<button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} <span class="btn-label">Xuất dữ liệu</span></button>`)}<div class="content-grid"><div class="stack"><section class="card"><div class="section-head"><div><h3>Thông tin cá nhân</h3><p>Chỉ bạn mới có quyền chỉnh sửa hồ sơ của mình.</p></div><span class="tag">${I('shield','sm')} PRIVATE</span></div><form id="profile-form" class="form-grid">${field('Tên hiển thị','display_name','text',p.display_name||'','maxlength="60"',true)}${field('Chiều cao (cm)','height_cm','number',p.height_cm,'min="50" max="260" step="0.1"')}${field('Mục tiêu cân nặng (kg)','target_weight_kg','number',p.target_weight_kg,'min="20" max="400" step="0.1"')}<div class="span-all">${selectField('Mục tiêu của bạn','goal',['Tăng cơ & cải thiện sức khỏe','Giảm mỡ','V-Taper & giảm mỡ','Duy trì sức khỏe','Phát triển sức mạnh','Khác'],p.goal||'Tăng cơ & cải thiện sức khỏe')}</div><button class="btn btn-primary full span-all" type="submit">${I('check','sm')} Lưu hồ sơ</button></form></section><section class="card"><div class="card-head"><h3>Quyền riêng tư & chia sẻ</h3><p>Thông tin liên quan sức khỏe thuộc về bạn.</p></div><div class="settings-section"><div class="toggle-line"><div><h4>Cho phép huấn luyện viên xem tiến độ</h4><p class="hint">Chỉ quản trị viên được cấp quyền, và chỉ đọc số đo cơ thể cùng nhật ký tập. Không chia sẻ bữa ăn hoặc nhật ký ngủ.</p></div><input type="checkbox" id="coach-share" class="switch" role="switch" ${p.share_with_coach?'checked':''} ${state.mode==='demo'?'disabled':''} aria-label="Chia sẻ số đo với huấn luyện viên"></div>${state.mode==='demo'?'<p class="hint">Chức năng chia sẻ chỉ hoạt động sau khi kết nối Supabase và đăng nhập thật.</p>':''}</div><div class="divider"></div><div class="settings-section"><h4>Xuất dữ liệu cá nhân</h4><p class="hint">Tải về một tệp JSON chứa hồ sơ và các nhật ký của chính bạn.</p><button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} Xuất tệp JSON</button></div></section></div><section class="card"><div class="card-head"><h3>Trạng thái tài khoản</h3><p>Cách bạn đăng nhập và nơi dữ liệu được lưu.</p></div><div class="stack"><div><span class="field-label">Email</span><p style="margin-top:5px">${esc(state.user?.email||'')}</p></div><div><span class="field-label">Lưu dữ liệu</span><p style="margin-top:5px">${state.mode==='demo'?'Trình duyệt hiện tại (localStorage)':'Supabase Database + phân quyền RLS'}</p></div><div><span class="field-label">Quyền tài khoản</span><p style="margin-top:5px">${state.admin?'Quản trị viên / huấn luyện viên':'Thành viên cá nhân'}</p></div><div class="alert warning">${I('info','sm')} ${state.mode==='demo'?'Dữ liệu demo không đồng bộ lên máy khác. Tránh nhập dữ liệu sức khỏe nhạy cảm vào chế độ này.':'Dữ liệu của bạn được lưu trên dịch vụ Supabase; hãy bật xác nhận email và sử dụng mật khẩu mạnh. Xuất dữ liệu định kỳ để lưu bản sao.'}</div><button class="btn btn-ghost" data-action="logout">${I('logout','sm')} ${state.mode==='demo'?'Thoát bản demo':'Đăng xuất'}</button>${state.mode==='demo'?`<button class="btn btn-danger" data-action="reset-demo">${I('trash','sm')} Đặt lại dữ liệu mẫu</button>`:''}</div></section></div>`;
}
function coachPage(){
 if(!state.admin)return dashboardPage();
 const selected=state.coachList.find(p=>p.user_id===state.coachUserId),data=state.coachRecords;
 return `${pageHeader('Huấn luyện viên','Chỉ xem thành viên đã tự nguyện bật chia sẻ số đo và lịch tập.',`<button class="btn btn-ghost btn-sm" data-action="refresh-coach">${I('rotate','sm')} <span class="btn-label">Làm mới</span></button>`)}<div class="content-grid"><section class="card"><div class="section-head"><div><h3>Thành viên đồng ý chia sẻ</h3><p>Truy cập chỉ đọc, không chỉnh sửa nhật ký của người khác.</p></div><span class="pill">${state.coachList.length} người</span></div><div class="coach-list">${state.coachList.map(p=>`<button class="coach-user ${p.user_id===state.coachUserId?'active':''}" data-coach-user="${esc(p.user_id)}"><span class="avatar">${esc((p.display_name||'?').charAt(0))}</span><span class="coach-name">${esc(p.display_name)}</span>${I('chevron','sm')}</button>`).join('')||empty('Chưa có thành viên nào bật chia sẻ. Quyền truy cập mặc định luôn bị tắt.')}</div></section><div class="stack">${selected&&data?`<section class="card"><div class="card-head"><h3>Tiến độ · ${esc(selected.display_name)}</h3><p>${esc(selected.goal)} · Đã đồng ý chia sẻ</p></div><div class="chart-wrap">${lineChart(data.measurements,'measured_on','weight_kg','kg')}</div><div class="divider"></div><div class="progress-summary"><div><span>Số lần đo</span><strong>${data.measurements.length}</strong></div><div><span>Bài đã tập</span><strong>${data.workouts.length}</strong></div><div><span>Mục tiêu (kg)</span><strong>${nf(selected.target_weight_kg)}</strong></div></div></section><section class="card"><div class="card-head"><h3>Buổi tập gần đây</h3></div>${data.workouts.length?data.workouts.slice(0,5).map(w=>`<div class="activity-item" style="margin-bottom:11px"><span class="activity-icon">${I('dumbbell','sm')}</span><div class="activity-text"><strong>${esc(w.exercise)}</strong><small>${dateNice(w.logged_on)}</small></div><span class="activity-number">${nf(w.weight_kg)} kg</span></div>`).join(''):empty('Thành viên này chưa có lịch tập.')}</section>`:`<section class="card">${empty('Chọn một thành viên để xem tiến độ đã được cho phép.')}</section>`}<div class="alert">${I('shield','sm')} Thành viên có thể tắt quyền chia sẻ bất kỳ lúc nào. Cơ sở dữ liệu kiểm tra quyền ở mỗi truy vấn.</div></div></div>`;
}
function getPage(){switch(state.page){case 'workouts':return workoutsPage();case 'progress':return progressPage();case 'nutrition':return nutritionPage();case 'wellness':return wellnessPage();case 'profile':return profilePage();case 'coach':return coachPage();default:return dashboardPage()}}
function render(){document.title=`${{dashboard:'Tổng quan',workouts:'Lịch tập',progress:'Tiến độ',nutrition:'Dinh dưỡng',wellness:'Sức khỏe',profile:'Hồ sơ',coach:'Huấn luyện viên'}[state.page]||'Đăng nhập'} · VitalFit`;$('#app').innerHTML=state.recovery?renderRecovery():state.user?pageLayout():renderAuth()}

// --- Actions ---
function values(form){return Object.fromEntries(new FormData(form).entries())}
function numericFields(payload,keys){for(const k of keys)payload[k]=n(payload[k]);return payload}
function asRecord(formId,data){
 switch(formId){
  case 'measurement-form':return numericFields({measured_on:data.measured_on,weight_kg:data.weight_kg,waist_cm:data.waist_cm,chest_cm:data.chest_cm,hip_cm:data.hip_cm,arm_cm:data.arm_cm,body_fat_pct:data.body_fat_pct,note:data.note||''},['weight_kg','waist_cm','chest_cm','hip_cm','arm_cm','body_fat_pct']);
  case 'workout-form':return numericFields({logged_on:data.logged_on,exercise:data.exercise.trim(),program_day:data.program_day,sets:data.sets,reps:data.reps,weight_kg:data.weight_kg,minutes:data.minutes,note:data.note||''},['program_day','sets','reps','weight_kg','minutes']);
  case 'nutrition-form':return numericFields({logged_on:data.logged_on,food_name:data.food_name.trim(),meal_type:data.meal_type,calories:data.calories,protein_g:data.protein_g,carbs_g:data.carbs_g,fat_g:data.fat_g},['calories','protein_g','carbs_g','fat_g']);
  case 'wellness-form':return numericFields({logged_on:data.logged_on,mood:data.mood,sleep_hours:data.sleep_hours,water_ml:data.water_ml,steps:data.steps},['sleep_hours','water_ml','steps']);
  default:return data;
 }
}
function tableByForm(form){return ({'measurement-form':'body_measurements','workout-form':'workout_entries','nutrition-form':'nutrition_entries','wellness-form':'wellness_entries'})[form]}
async function handleSave(formId,data){
 if(formId==='profile-form'){
  const payload=numericFields({display_name:(data.display_name||'').trim(),height_cm:data.height_cm,target_weight_kg:data.target_weight_kg,goal:data.goal},['height_cm','target_weight_kg']);
  if(!payload.display_name)throw new Error('Hãy nhập tên hiển thị.');
  if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}
  else {const response=await tablePatch('profiles','user_id',state.user.id,payload);state.profile=response?.[0]||{...state.profile,...payload}}
  toast('Đã cập nhật hồ sơ.');render();return;
 }
 const table=tableByForm(formId);if(!table) return;
 const payload=asRecord(formId,data);
 if(table==='body_measurements'&&Object.keys(payload).filter(k=>!['measured_on','note'].includes(k)).every(k=>payload[k]==null))throw new Error('Hãy nhập ít nhất một số đo.');
 if(table==='wellness_entries'&&payload.sleep_hours==null&&payload.water_ml==null&&payload.steps==null)throw new Error('Hãy nhập ít nhất một chỉ số sức khỏe.');
 if(table==='nutrition_entries'&&['calories','protein_g','carbs_g','fat_g'].every(k=>payload[k]==null))throw new Error('Hãy nhập ít nhất một chỉ số dinh dưỡng.');
 payload.user_id=state.user.id;
 if(state.mode==='demo'){
  state.records[table].unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo();
 } else {
  const result=await tableInsert(table,payload);state.records[table].unshift(...(result||[]));
 }
 toast('Đã lưu thành công.');render();
}
async function handleDelete(table,id){
 if(!TABLES.includes(table))return;
 if(!window.confirm('Xóa mục này khỏi nhật ký? Thao tác không thể hoàn tác.'))return;
 if(state.mode==='demo'){state.records[table]=state.records[table].filter(x=>String(x.id)!==String(id));saveDemo()}
 else {await tableDelete(table,id);state.records[table]=state.records[table].filter(x=>String(x.id)!==String(id))}
 toast('Đã xóa bản ghi.');render();
}
async function toggleSharing(value){
 if(state.mode!=='live')return;
 const response=await tablePatch('profiles','user_id',state.user.id,{share_with_coach:Boolean(value)});
 state.profile=response?.[0]||{...state.profile,share_with_coach:Boolean(value)};
 toast(value?'Đã bật quyền chia sẻ tiến độ.':'Đã tắt quyền chia sẻ tiến độ.');render();
}
function downloadData(){
 const data={exported_at:new Date().toISOString(),application:'VitalFit',profile:state.profile};TABLES.forEach(t=>data[t]=state.records[t]);
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=`vitalfit-${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
 toast('Đã tạo tệp sao lưu dữ liệu cá nhân.');
}
function busyOn(button,doing){if(button){button.disabled=doing;if(doing){button.dataset.oldText=button.innerHTML;button.textContent='Đang xử lý…'}else if(button.dataset.oldText){button.innerHTML=button.dataset.oldText;delete button.dataset.oldText}}}
document.addEventListener('click',async e=>{
 const navElement=e.target.closest('[data-nav]');if(navElement){state.page=navElement.dataset.nav;state.mobileMore=false;render();window.scrollTo(0,0);return}
 const tab=e.target.closest('[data-auth-tab]');if(tab){state.authTab=tab.dataset.authTab;render();return}
 const track=e.target.closest('[data-track]');if(track){try{const payload={training_track:track.dataset.track};if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}else{await tablePatch('profiles','user_id',state.user.id,payload);state.profile={...state.profile,...payload}}state.programDay=1;state.videoExercise=null;render()}catch(err){toast(errMsg(err),true)}return}
 const vid=e.target.closest('[data-video]');if(vid){state.videoExercise=vid.dataset.video;render();document.querySelector('.video-panel')?.scrollIntoView({behavior:'smooth',block:'nearest'});return}
 if(e.target.closest('[data-load-video]')){try{const u=new URL($('#custom-video').value);let id=['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?(u.searchParams.get('v')||u.pathname.split('/').pop()):u.hostname==='youtu.be'?u.pathname.slice(1):'';if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Liên kết YouTube không hợp lệ');$('#custom-player').innerHTML=`<iframe title="Video hướng dẫn" src="https://www.youtube-nocookie.com/embed/${id}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Mở YouTube nếu không phát được</a>`}catch(err){toast(errMsg(err),true)}return}
 const day=e.target.closest('[data-program-day]');if(day){state.programDay=Number(day.dataset.programDay);state.videoExercise=null;render();return}
 const coach=e.target.closest('[data-coach-user]');if(coach){try{await selectCoach(coach.dataset.coachUser)}catch(err){toast(errMsg(err),true)}return}
 const action=e.target.closest('[data-action]');if(!action)return;
 const what=action.dataset.action;
 try{
  if(what==='demo')startDemo();
  else if(what==='logout')await logout();
  else if(what==='mobile-more'){state.mobileMore=true;render()}
  else if(what==='close-more'){if(e.target===action||action.tagName==='BUTTON'){state.mobileMore=false;render()}}
  else if(what==='export')downloadData();
  else if(what==='delete')await handleDelete(action.dataset.table,action.dataset.id);
  else if(what==='refresh-coach'){await reloadCoach();render();toast('Đã cập nhật danh sách được chia sẻ.')}
  else if(what==='reset-demo'){if(window.confirm('Xóa toàn bộ dữ liệu demo và tạo lại dữ liệu mẫu?')){localStorage.removeItem(DEMO_KEY);loadDemo();render();toast('Đã làm mới dữ liệu demo.')}}
 }catch(err){toast(errMsg(err),true)}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='coach-share'){
  const check=e.target;check.disabled=true;
  try{await toggleSharing(check.checked)}catch(err){check.checked=!check.checked;toast(errMsg(err),true)}finally{check.disabled=false}
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!(f instanceof HTMLFormElement))return;
 e.preventDefault();if(state.pending)return;
 const submit=f.querySelector('[type="submit"]'),data=values(f);
 state.pending=true;busyOn(submit,true);
 try{
  if(f.id==='otp-form'){
   if(!isConfigured)throw new Error('Chưa kết nối Supabase.');
   const email=data.email.trim(), code=data.otp.trim();
   if(!/^\d{6,10}$/.test(code))throw new Error('Mã OTP không hợp lệ.');
   const result=await request(`${BASE}/auth/v1/verify`,'POST',{email,token:code,type:'signup'});
   if(!result?.access_token || !result?.refresh_token)throw new Error('Chưa nhận được phiên đăng nhập. Hãy thử đăng nhập lại.');
   sessionSave({...result,expires_at:Math.floor(Date.now()/1000)+Number(result.expires_in||3600)});
   state.authTab='login';state.otpEmail='';
   if(await enterLive()){state.page='dashboard';render();toast('Xác nhận email thành công.');}else render();
  } else if(f.id==='otp-resend-form'){
   if(!isConfigured)throw new Error('Chưa kết nối Supabase.');
   if(Date.now()<(state.otpNextSend||0))throw new Error('Vui lòng đợi ít nhất 60 giây trước khi gửi lại.');
   const email=data.email.trim();
   await request(`${BASE}/auth/v1/resend?redirect_to=${encodeURIComponent(AUTH_REDIRECT)}`,'POST',{email,type:'signup'});
   state.otpEmail=email;state.otpNextSend=Date.now()+60000;render();toast('Nếu tài khoản đang chờ xác nhận, mã mới sẽ được gửi.');
  } else if(f.id==='reset-form'){
   await sendPasswordReset(data.email.trim());state.authTab='login';render();toast('Nếu email đã đăng ký, đường dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư.');
  } else if(f.id==='new-password-form'){
   await setNewPassword(data.password);state.recovery=false;state.page='dashboard';render();toast('Mật khẩu mới đã được cập nhật.');
  } else if(f.id==='auth-form'){
   if(!isConfigured)throw new Error('Cần kết nối Supabase trong config.js để đăng nhập thật.');
   if(state.authTab==='signup'){
    const result=await signup(data.email.trim(),data.password,data.full_name.trim());
    if(result?.access_token){sessionSave({...result,expires_at:Math.floor(Date.now()/1000)+Number(result.expires_in||3600)});await enterLive();render();toast('Tài khoản đã được tạo.');}
    else {state.otpEmail=data.email.trim();state.otpNextSend=Date.now()+60000;state.authTab='otp';render();toast('Kiểm tra email và nhập mã OTP để xác nhận.');}
   } else {await login(data.email.trim(),data.password);if(await enterLive()){state.page='dashboard';render();toast('Đăng nhập thành công.')}}
  } else await handleSave(f.id,data);
 }catch(err){toast(errMsg(err),true)}
 finally{state.pending=false;busyOn(submit,false)}
});
(async function init(){
 if(isConfigured&&location.hash.includes('access_token=')){
  const fragment=new URLSearchParams(location.hash.replace(/^#/,''));
  const access=fragment.get('access_token'),refresh=fragment.get('refresh_token');
  if(access&&refresh){sessionSave({access_token:access,refresh_token:refresh,expires_at:Math.floor(Date.now()/1000)+Number(fragment.get('expires_in')||3600)});state.recovery=fragment.get('type')==='recovery';history.replaceState(null,'',location.pathname+location.search)}
 }
 if(isConfigured&&sessionRead()){const ok=await enterLive();if(ok){render();return}}
 render();
})();
})();
