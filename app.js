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
const I = (name, cls='') => `<svg class="icon ${esc(cls)}" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.activity}</svg>`;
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
function latestBody(){const rows=sorted('body_measurements','measured_on'),out={...(rows[0]||{})};for(const k of ['weight_kg','waist_cm','chest_cm','arm_cm','hip_cm','body_fat_pct'])out[k]=rows.find(r=>n(r[k])!==null)?.[k]??null;out.measured_on=rows.find(r=>n(r.weight_kg)!==null)?.measured_on||null;return out}
function firstBody(){const rows=sorted('body_measurements','measured_on').reverse(),out={...(rows[0]||{})};for(const k of ['weight_kg','waist_cm','chest_cm','arm_cm','hip_cm','body_fat_pct'])out[k]=rows.find(r=>n(r[k])!==null)?.[k]??null;return out}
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
  return `<svg class="vf-chart" role="img" aria-label="Biểu đồ ${esc(yKey)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#91c3a1" stop-opacity=".32"/><stop offset="100%" stop-color="#91c3a1" stop-opacity=".01"/></linearGradient></defs>${grid}<path fill="url(#weightGrad)" d="${fill}"/><path class="chart-line" d="${d}"/>${coords.map(p=>`<circle class="chart-dot" cx="${p.x}" cy="${p.y}" r="4.5"><title>${nf(p.v)} ${esc(unit)}</title></circle>`).join('')}${label}</svg>`;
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
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VITAL<span class="brand-strong">FIT</span></span></div><div class="auth-hero"><div class="auth-eyebrow">YOUR FITNESS. YOUR JOURNEY.</div><h1>Một nơi cho mọi <em>tiến bộ</em> của bạn.</h1><p>Ghi lại từng buổi tập, theo dõi số đo và chăm sóc sức khỏe dài hạn — trên mọi thiết bị.</p></div><div class="auth-foot"><div class="auth-mini"><strong>01</strong><span>Không gian riêng cho mỗi tài khoản</span></div><div class="auth-mini"><strong>90 ngày</strong><span>Nhìn rõ sự tiến bộ từng tuần</span></div></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} PRIVATE FITNESS SPACE</span><h2>${reset?'Lấy lại mật khẩu':sign?'Tạo tài khoản mới':'Chào mừng trở lại'}</h2><p>${reset?'Nhập email đã đăng ký để nhận đường dẫn đặt mật khẩu mới.':sign?'Bắt đầu xây dựng nhật ký tập luyện dành riêng cho bạn.':'Đăng nhập để tiếp tục hành trình tốt hơn mỗi ngày.'}</p>${notice}${reset?`<form id="reset-form" class="auth-form">${field('Email đăng ký','email','email','','autocomplete="email"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>Gửi email khôi phục ${I('arrow','sm')}</button></form><button class="btn btn-text" data-auth-tab="login">Quay lại đăng nhập</button>`:`<div class="auth-tabs"><button class="${!sign?'active':''}" data-auth-tab="login">Đăng nhập</button><button class="${sign?'active':''}" data-auth-tab="signup">Đăng ký</button></div><form id="auth-form" class="auth-form">${sign?field('Tên hiển thị','full_name','text','','maxlength="60"',true):''}${field('Email','email','email','','autocomplete="email"',true)}${field('Mật khẩu','password','password','','minlength="8" autocomplete="'+(sign?'new-password':'current-password')+'"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>${sign?'Tạo tài khoản':'Đăng nhập'} ${I('arrow','sm')}</button></form>${!sign?'<button class="btn btn-text" data-auth-tab="reset">Quên mật khẩu?</button>':''}<button type="button" class="btn btn-ghost full" style="margin-top:12px;white-space:normal" data-auth-tab="otp">Nhập mã OTP / Gửi lại mã</button><p class="small muted" style="margin-top:8px">V3.0 · Xác thực email bằng OTP</p>`}<div class="demo-callout"><p>Bạn muốn xem thử giao diện trước khi kết nối lưu trữ?</p><button class="btn btn-ghost full" data-action="demo">${I('activity','sm')} Xem bản demo tương tác</button><p>Demo lưu trong trình duyệt hiện tại, không đồng bộ giữa các máy.</p></div></div></section></div>`;
}
function renderRecovery(){
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VITAL<span class="brand-strong">FIT</span></span></div><div class="auth-hero"><div class="auth-eyebrow">ACCOUNT RECOVERY</div><h1>Bảo mật dữ liệu <em>của bạn</em> trước tiên.</h1><p>Đặt mật khẩu mới để tiếp tục sử dụng tài khoản cá nhân.</p></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} BẢO MẬT TÀI KHOẢN</span><h2>Đặt mật khẩu mới</h2><p>Chọn mật khẩu tối thiểu 8 ký tự.</p><form id="new-password-form" class="auth-form">${field('Mật khẩu mới','password','password','','minlength="8" autocomplete="new-password"',true)}<button class="btn btn-primary" type="submit">Cập nhật mật khẩu ${I('check','sm')}</button></form></div></section></div>`;
}
function dashboardPage(){
 const current=latestBody(),first=firstBody(),well=latestWellness(),delta=n(current.weight_kg)!=null&&n(first.weight_kg)!=null?Number(current.weight_kg)-Number(first.weight_kg):null;
 const workouts=sorted('workout_entries','logged_on');
 const body=sorted('body_measurements','measured_on');
 return `${pageHeader('Tổng quan','Theo dõi sức khỏe và hành trình tập luyện của bạn.',`<button class="btn btn-primary btn-sm" data-nav="workouts">${I('plus','sm')} <span class="btn-label">Ghi buổi tập</span></button>`)}<section class="hero"><div class="hero-copy"><div class="hero-kicker">YOUR DAILY MOMENTUM</div><h2>Xin chào, ${esc((state.profile?.display_name||'bạn').split(' ')[0])}!<br>Tiếp tục giữ phong độ nhé.</h2><p>Mỗi buổi tập và mỗi lần ghi số đo đều đưa bạn gần mục tiêu hơn.</p></div><div class="hero-stat"><small>BUỔI TẬP 7 NGÀY</small><strong>${sevenDayWorkouts()}<i>/${trainingDays()}</i></strong><small>Tiến bộ bắt đầu từ sự đều đặn</small></div></section><section class="stat-grid"><div class="card stat-card"><div class="card-heading">Cân nặng hiện tại <span class="stat-icon">${I('weight')}</span></div><strong>${nf(current.weight_kg)} <span style="font-size:14px;color:#9caba3">kg</span></strong><small>${current.measured_on?'Đo ngày '+dateNice(current.measured_on):'Chưa cập nhật'}</small></div><div class="card stat-card"><div class="card-heading">Thay đổi cân nặng <span class="stat-icon">${I('trending')}</span></div><strong>${delta!=null?(delta>0?'+':'')+nf(delta):'—'} <span style="font-size:14px;color:#9caba3">kg</span></strong><small>So với số đo đầu tiên</small></div><div class="card stat-card"><div class="card-heading">Ngày tập (7 ngày) <span class="stat-icon">${I('dumbbell')}</span></div><strong>${sevenDayWorkouts()} <span style="font-size:14px;color:#9caba3">ngày</span></strong><small>${workouts.length} bài tập đã ghi trong lịch sử</small></div><div class="card stat-card"><div class="card-heading">Giấc ngủ gần nhất <span class="stat-icon">${I('moon')}</span></div><strong>${nf(well.sleep_hours)} <span style="font-size:14px;color:#9caba3">giờ</span></strong><small>${well.logged_on?'Cập nhật '+dateNice(well.logged_on):'Chưa có dữ liệu'}</small></div></section><section class="stack"><div class="card"><div class="section-head"><div><h3>Hoạt động gần đây</h3><p>Những buổi tập bạn đã hoàn thành</p></div><button class="btn btn-text btn-sm" data-nav="workouts">Xem tất cả ${I('chevron','sm')}</button></div><div class="activity-list">${workouts.slice(0,5).map(w=>`<div class="activity-item"><span class="activity-icon">${I('dumbbell','sm')}</span><div class="activity-text"><strong>${esc(w.exercise)}</strong><small>${dateNice(w.logged_on)} · ${nf(w.sets,0)} hiệp × ${nf(w.reps,0)} lần</small></div><span class="activity-number">${nf(w.weight_kg)} kg</span></div>`).join('')||empty('Chưa có buổi tập nào.')}</div></div></section><section class="quick-grid"><div class="card quick-card"><div><span class="tag">NHẬT KÝ</span><h3>Bữa ăn mỗi ngày</h3><p>Theo dõi năng lượng và protein đã nạp, không cần app riêng.</p><button class="btn btn-text btn-sm" data-nav="nutrition">Mở dinh dưỡng ${I('arrow','sm')}</button></div><div class="quick-circle">${I('meal','lg')}</div></div><div class="card quick-card"><div><span class="tag">THÓI QUEN</span><h3>Giấc ngủ & sức khỏe</h3><p>Lưu nước uống, bước chân và giấc ngủ mỗi ngày.</p><button class="btn btn-text btn-sm" data-nav="wellness">Cập nhật sức khỏe ${I('arrow','sm')}</button></div><div class="quick-circle">${I('heart','lg')}</div></div></section>`;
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
function render(){document.title=`${{dashboard:'Tổng quan',workouts:'Lịch tập',progress:'Tiến độ',nutrition:'Dinh dưỡng',wellness:'Sức khỏe',profile:'Hồ sơ',coach:'Huấn luyện viên'}[state.page]||'Đăng nhập'} · VitalFit`;$('#app').innerHTML=state.recovery?renderRecovery():state.user?pageLayout():renderAuth();document.querySelectorAll('.v3-exrow.completed .input').forEach(el=>el.disabled=true)}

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
  state.programDay=1;toast('Đã cập nhật hồ sơ.');render();return;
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
   const result=await request(`${BASE}/auth/v1/verify`,'POST',{email,token:code,type:'email'});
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
 }catch(err){if(f.id==='auth-form' && state.authTab==='login' && /email not confirmed|email_not_confirmed/i.test(errMsg(err))){state.otpEmail=data.email.trim();state.authTab='otp';render();toast('Email chưa xác nhận. Nhập mã hoặc gửi lại mã OTP.');}else toast(errMsg(err),true)}
 finally{state.pending=false;busyOn(submit,false)}
});
// V3: adult male training, food presets, self-selected targets.
const V3 = {months:3, metric:'weight_kg', day:today(), drafts:{}};
const V3metrics=[['weight_kg','Cân nặng','kg','target_weight_kg',20,400],['waist_cm','Vòng eo','cm','target_waist_cm',30,250],['chest_cm','Vòng ngực','cm','target_chest_cm',30,250],['arm_cm','Vòng tay','cm','target_arm_cm',15,100],['hip_cm','Vòng mông','cm','target_hip_cm',30,250],['body_fat_pct','Mỡ cơ thể','%','target_body_fat_pct',10,50]];
function lastMetric(k){return sorted('body_measurements','measured_on').find(r=>n(r[k])!==null)?.[k]??null}
function v3goal(){return state.profile?.goal||'Tăng cơ & cải thiện sức khỏe'}
function v3mode(){let g=v3goal();return g.includes('V-Taper')?'v':g==='Giảm mỡ'?'cut':g.includes('sức mạnh')?'strength':g==='Duy trì sức khỏe'||g==='Khác'?'health':'gain'}
function v3body(){let w=n(lastMetric('weight_kg')),h=n(state.profile?.height_cm);return {w,h,bmi:w&&h?w/(h/100)**2:null}}
function v3targets(){const p=state.profile||{};const b=v3body(),mode=v3mode(),suggest=b.w&&b.bmi>=25&&['cut','v'].includes(mode)?Math.round(b.w*0.95*10)/10:null;return `<section class="card v3-section"><div class="section-head"><div><h3>Mục tiêu hình thể cá nhân</h3><p>Không có số đo lý tưởng chung cho mọi nam giới. Tự đặt mục tiêu thực tế; để trống nếu chưa biết.</p></div><span class="tag">BODY GOALS</span></div><form id="v3-targets" class="form-grid">${field('Tuổi (18+)','age_years','number',p.age_years,'min="18" max="100" step="1"')}${field('Thời hạn (tháng)','goal_months','number',p.goal_months||6,'min="1" max="12" step="1"')}${V3metrics.map(([k,t,u,pk,min,max])=>field('Mục tiêu '+t.toLowerCase()+' ('+u+')',pk,'number',p[pk],`min="${min}" max="${max}" step="0.1"`)).join('')}<button class="btn btn-primary span-all" type="submit">${I('check','sm')} Lưu mục tiêu cơ thể</button></form>${suggest?`<div class="alert">Mốc cân nặng ban đầu để cân nhắc: ${nf(suggest)} kg (giảm khoảng 5% nếu phù hợp; không phải cân nặng lý tưởng). <button type="button" class="btn btn-ghost btn-sm" data-v3-suggest="${suggest}">Dùng mốc này</button></div>`:''}<p class="form-note">Không tự suy ra tỷ lệ mỡ từ BMI. Nhập kết quả đo bằng cùng phương pháp; mục tiêu mỡ chỉ là lựa chọn cá nhân, không phải chẩn đoán.</p></section>`}
function v3range(){const d=new Date();d.setMonth(d.getMonth()-V3.months);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function v3chart(rows,k,target,unit){const a=rows.filter(r=>n(r[k])!==null).sort((a,b)=>a.measured_on.localeCompare(b.measured_on));if(!a.length)return empty('Chưa có số đo trong khoảng thời gian đã chọn.');const nums=a.map(r=>Number(r[k]));if(n(target)!==null)nums.push(Number(target));let min=Math.min(...nums),max=Math.max(...nums),pad=Math.max(1,(max-min)*.18);min-=pad;max+=pad;const t0=Date.parse(v3range()),t1=Date.parse(today()),x=r=>55+535*Math.max(0,Math.min(1,(Date.parse(r.measured_on)-t0)/Math.max(1,t1-t0))),y=v=>20+145*(max-Number(v))/(max-min);return `<svg class="vf-chart" role="img" aria-label="Biểu đồ số đo thực tế và mục tiêu" viewBox="0 0 640 210">${[0,.25,.5,.75,1].map(t=>`<line x1="55" x2="590" y1="${20+145*t}" y2="${20+145*t}" stroke="#244535"/><text x="48" y="${24+145*t}" fill="#a8c5b5" text-anchor="end" font-size="11">${nf(max-(max-min)*t)}</text>`).join('')}${n(target)!==null?`<line x1="55" x2="590" y1="${y(target)}" y2="${y(target)}" stroke="#f0c76b" stroke-dasharray="7 5" stroke-width="2"/>`:''}<polyline points="${a.map(r=>`${x(r)},${y(r[k])}`).join(' ')}" fill="none" stroke="#36f192" stroke-width="3"/>${a.map(r=>`<circle cx="${x(r)}" cy="${y(r[k])}" r="3.5" fill="#36f192"><title>${dateNice(r.measured_on)}: ${nf(r[k])} ${unit}</title></circle>`).join('')}<text x="55" y="190" fill="#a8c5b5" font-size="12">${dateNice(v3range())}</text><text x="590" y="190" fill="#a8c5b5" text-anchor="end" font-size="12">${dateNice(today())}</text></svg>`}
function v3comparison(){const rows=state.records.body_measurements.filter(r=>r.measured_on>=v3range()&&r.measured_on<=today()),m=V3metrics.find(x=>x[0]===V3.metric)||V3metrics[0];const b=v3body(),draft=v32draft(),auto=autoGoal(draft,state.profile||{});return `<section class="card v3-section"><div class="section-head"><div><span class="tag">MALE BODY TRACKER</span><h3>${esc(v3goal())}</h3><p>Thời hạn mục tiêu: ${state.profile?.goal_months?nf(state.profile.goal_months,0)+' tháng':'chưa đặt'}</p><p>${b.h?nf(b.h)+' cm':'Chưa có chiều cao'} · ${b.w?nf(b.w)+' kg':'Chưa có cân nặng'} · BMI ${nf(b.bmi)} (tham khảo, không đo tỷ lệ mỡ)</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Đặt mục tiêu</button></div><div class="pill-tabs">${[1,3,6,9,12].map(k=>`<button data-v3-month="${k}" class="${k===V3.months?'active':''}">${k} tháng</button>`).join('')}</div><div class="v3-metrics">${v32heightCard()}${V3metrics.map(([k,t,u,pk])=>{const x=v33target(draft,auto,k,pk),actual=x.actual,target=x.target,diff=x.diff;const start=rows.filter(r=>n(r[k])!==null).sort((a,b)=>a.measured_on.localeCompare(b.measured_on));const change=start.length>1?Number(start.at(-1)[k])-Number(start[0][k]):null;return `<button type="button" class="v3-metric ${k===V3.metric?'selected':''}" data-v3-metric="${k}"><small>${t}</small><strong>${nf(actual)} ${u}</strong><span class="v33-goal-label">${x.reference?'MỐC THAM CHIẾU':'MỤC TIÊU'}${target!==null&&n(state.profile?.[pk])!==target?' · CHƯA LƯU':''}</span><strong class="v33-target">${v33targetLabel(x,u)}</strong><span>Còn thay đổi: ${x.reference?'Theo dõi':diff===null?'—':(diff>0?'+':'')+nf(diff)+' '+(u==='%'?'điểm %':u)}</span><span>Trong kỳ: ${change===null?'—':(change>0?'+':'')+nf(change)+' '+u}</span></button>`}).join('')}</div><div class="v3-legend"><span>● Thực tế: ${m[1]}</span><span>┄ Mục tiêu / mốc tham chiếu</span></div><div class="chart-wrap">${v3chart(rows,m[0],auto.values[m[3]],m[2])}</div><p class="form-note">Mốc tháng lọc lịch sử đo thật, không tạo số liệu tương lai. Mục tiêu tự động là mốc tham khảo và giữ nguyên đến khi tạo lại; mốc chưa lưu cần bấm Lưu tất cả ở trên. Vòng ngực, eo, tay, mông và mỡ cần được đo trước khi so sánh.</p></section>`}
const V3ex={
 'Lat Pulldown':['JGeRYIZdojU','Lưng xô','pull','Kéo khuỷu tay xuống, không giật người.'],
 'Seated Cable Row':['sP_4vybjVJs','Lưng giữa','pull','Giữ thân ổn định, kéo tay về gần eo.'],
 'Machine Chest Press':['CIykDiF4sfg','Ngực','push','Điều chỉnh ghế, đẩy trong biên độ không đau.'],
 'Seated Lateral Raise':['xDrYB81QXmY','Vai giữa','raise','Tạ nhẹ, nâng có kiểm soát, dừng nếu đau vai.'],
 'Goblet Squat':['zBV3ceGyAxw','Đùi & mông','squat','Giữ bàn chân ổn định, gối theo hướng mũi chân.'],
 'Romanian Deadlift':['zU-f6DMCdAI','Đùi sau & mông','hinge','Đẩy hông ra sau, giữ tạ sát chân.'],
 'Leg Press':['p5dCqF7wWUw','Đùi & mông','squat','Lưng áp đệm, không khóa gối.'],
 'Leg Curl':['QjNFk4F5dAs','Đùi sau','hinge','Điều chỉnh đệm, gập gối có kiểm soát.'],
 'Plank':['q4rDeHYMcIg','Core','core','Giữ thân thẳng, thở đều.'],
 'Treadmill Walking':['HxsFneJFM2c','Cardio','walk','Đi bộ tốc độ nói chuyện được, dùng khóa an toàn.'],
 'Stationary Bike':['NwwDBARCGgo','Cardio','walk','Chỉnh yên phù hợp, đạp ở mức vừa sức.']};
const equipment={
 pull:'<rect x="3" y="3" width="4" height="24" rx="1"/><rect x="25" y="3" width="4" height="24" rx="1"/><rect x="6" y="3" width="20" height="4" rx="1"/><path d="M15 7h2v6h-2zM9 13h14v3H9z"/><rect x="9" y="22" width="14" height="4" rx="1"/>',
 push:'<rect x="4" y="3" width="4" height="25" rx="1"/><rect x="9" y="6" width="7" height="13" rx="2"/><rect x="10" y="21" width="13" height="4" rx="1"/><rect x="14" y="25" width="4" height="5"/><path d="M21 7h4v10h-4zM17 8h5v3h-5zM23 13h6v4h-6z"/>',
 raise:'<rect x="3" y="9" width="6" height="14" rx="2"/><rect x="23" y="9" width="6" height="14" rx="2"/><rect x="8" y="14" width="16" height="4" rx="1"/><rect x="1" y="12" width="3" height="8" rx="1"/><rect x="28" y="12" width="3" height="8" rx="1"/>',
 squat:'<path d="M10 12V8a6 6 0 0 1 12 0v4h-3V8a3 3 0 0 0-6 0v4z"/><path d="M10 11h12l5 9c2 5-2 9-11 9S3 25 5 20z"/>',
 hinge:'<rect x="2" y="14" width="28" height="4" rx="1"/><rect x="4" y="7" width="6" height="18" rx="2"/><rect x="22" y="7" width="6" height="18" rx="2"/>',
 core:'<rect x="3" y="7" width="25" height="19" rx="4"/><path d="M7 7v19M11 7v19" stroke="#17402b" stroke-width="1.5"/>',
 walk:'<path d="M3 24h24l3 4H2zM22 4h4v20h-4zM17 3h13v5H17z"/><circle cx="6" cy="28" r="2"/><circle cx="26" cy="28" r="2"/>',
 bike:'<circle cx="9" cy="23" r="7"/><circle cx="25" cy="23" r="5"/><path d="M9 23l6-14h4l6 14h-4L15 13l-3 10zM12 6h9v3h-9zM23 4h6v3h-3v11h-3z"/>',
 press:'<path d="M3 27h27v3H3zM5 26l13-20 3 2L9 27zM15 18l10-14 4 3-10 14z"/><rect x="5" y="17" width="7" height="9" rx="1"/>',
 row:'<rect x="3" y="3" width="5" height="25" rx="1"/><rect x="6" y="24" width="23" height="4" rx="1"/><rect x="18" y="19" width="10" height="4" rx="1"/><path d="M7 8h3v10h7v3H7z"/>',
 curl:'<rect x="4" y="16" width="19" height="5" rx="1"/><rect x="6" y="21" width="4" height="8"/><rect x="19" y="21" width="4" height="8"/><path d="M24 15h3v10h-3z"/><rect x="22" y="11" width="8" height="5" rx="2"/>',
 band:'<path fill-rule="evenodd" d="M16 2a10 10 0 0 1 10 10v8a10 10 0 0 1-20 0v-8A10 10 0 0 1 16 2zm0 4a6 6 0 0 0-6 6v8a6 6 0 0 0 12 0v-8a6 6 0 0 0-6-6z"/>'};
const alternatives={
 'Lat Pulldown':['Band Lat Pulldown','Dây kháng lực neo cao','pull','Dùng điểm neo chắc chắn; kéo khuỷu xuống.','band'],
 'Seated Cable Row':['One-arm Dumbbell Row','Tạ đơn + ghế','pull','Giữ lưng ổn định; thực hiện mỗi bên.','raise'],
 'Machine Chest Press':['Dumbbell Floor Press','Tạ đơn + thảm','push','Nằm sàn, đẩy tạ trong biên độ không đau.','raise'],
 'Seated Lateral Raise':['Band Lateral Raise','Dây kháng lực','raise','Đứng trên dây; nâng nhẹ, không đau.','band'],
 'Goblet Squat':['Bodyweight Squat','Không cần tạ','squat','Giữ chân vững, xuống trong biên độ thoải mái.','core'],
 'Romanian Deadlift':['Dumbbell Hip Hinge','Tạ đơn','hinge','Đẩy hông ra sau, giữ lưng ổn định.','raise'],
 'Leg Press':['Reverse Lunge','Tạ đơn hoặc không tạ','squat','Bước lùi có kiểm soát, có thể vịn.','raise'],
 'Leg Curl':['Sliding Leg Curl','Khăn trượt + sàn','hinge','Giữ hông ổn định, gập gối chậm.','core'],
 'Plank':['Dead Bug Hold','Thảm tập','core','Giữ bụng ổn định và thở đều.','core'],
 'Treadmill Walking':['Outdoor Brisk Walk','Giày đi bộ','walk','Đi tốc độ nói chuyện được.','walk'],
 'Stationary Bike':['Outdoor Easy Cycling','Xe đạp','walk','Chọn đường an toàn, tốc độ vừa.','bike']};
for(const [title,a] of Object.entries(alternatives))V3ex[a[0]]=[null,V3ex[title][1],a[2],a[3]];
function v3icon(title){const a=Object.values(alternatives).find(x=>x[0]===title);const k=a?.[4]||({'Seated Cable Row':'row','Leg Press':'press','Leg Curl':'curl','Stationary Bike':'bike'}[title])||V3ex[title]?.[2]||'raise';return `<svg class="v3-exicon" width="48" height="48" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${equipment[k]||equipment.raise}</svg>`}
function trainingDays(){const d=Number(state.profile?.training_days);return Number.isInteger(d)&&d>=1&&d<=6?d:3}
function v3plan(){const mode=v3mode(),b=v3body(),begin=state.profile?.training_level!=='experienced',days=trainingDays(),low=begin||b.bmi===null||b.bmi>=30||b.bmi<18.5;const upper=['Lat Pulldown','Machine Chest Press','Seated Cable Row','Seated Lateral Raise'],lower=['Goblet Squat','Romanian Deadlift','Leg Press','Leg Curl','Plank'],a=['Goblet Squat','Machine Chest Press','Lat Pulldown','Plank'],c=['Leg Press','Seated Cable Row','Romanian Deadlift','Plank'];let base=days<=3||low||mode==='strength'||mode==='health'||mode==='cut'?[['Toàn thân A',a],['Toàn thân B',c],['Toàn thân C',['Goblet Squat','Machine Chest Press','Seated Cable Row','Seated Lateral Raise']]]:[['Lưng & vai',mode==='v'?upper.filter(x=>x!=='Machine Chest Press'):upper],['Chân & core',lower],['Ngực & lưng',upper],['Chân & core',lower.slice(1)]];let sessions=[];if(days===1)sessions=[['Toàn thân',['Goblet Squat','Machine Chest Press','Lat Pulldown','Romanian Deadlift','Plank']]];else if(days===2)sessions=[['Toàn thân A',a],['Toàn thân B',c]];else if(days===3)sessions=base.slice(0,3);else {sessions=base.slice(0,Math.min(days,base.length));while(sessions.length<days){const extra=mode==='v'&&!low&&sessions.length===4?['V-Taper nhẹ',['Lat Pulldown','Seated Lateral Raise','Plank']]:['Cardio & phục hồi',['Plank']];sessions.push(extra)}}return sessions.map(([name,ex])=>({name,ex:[...ex,b.bmi>=30?'Stationary Bike':'Treadmill Walking'],sets:low?2:3,reps:mode==='strength'&&!low?6:10,cardio:low?15:mode==='cut'||mode==='v'?25:20}))}
function v3video(title){const v=V3ex[title];if(!v)return '';const search='https://www.youtube.com/results?search_query='+encodeURIComponent(title+' proper form short tutorial');return `<section class="video-panel v3-section"><h3>${esc(title)} · VIDEO GUIDE</h3><p>${esc(v[3])}</p>${v[0]?`<iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${v[0]}?end=300&rel=0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="form-note">Đoạn phát giới hạn 5 phút; tùy quyền nhúng của YouTube.</p><a href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener noreferrer">Mở YouTube</a>`:`<p>Chưa có video thay thế được kiểm chứng.</p><a href="${search}" target="_blank" rel="noopener noreferrer">Tìm hướng dẫn ngắn trên YouTube</a>`}</section>`}
function v3done(title){const alt=alternatives[title]?.[0];return state.records.workout_entries.find(r=>r.logged_on===V3.day&&Number(r.program_day)===state.programDay&&(r.exercise===title||r.exercise===alt)&&r.note==='V3 checklist')}
function v3draft(title){return V3.drafts[`${state.user?.id}|${V3.day}|${state.programDay}|${title}`]||{}}
function preset(label,name,vals,selected,unit='',disabled=false,placeholder=false){const list=[...new Set([...vals,...(n(selected)!==null?[Number(selected)]:[])])].sort((a,b)=>a-b);return `<label class="input-group"><span class="field-label">${esc(label)}</span><select class="select" name="${name}" ${disabled?'disabled':''}>${placeholder?`<option value="" ${n(selected)===null?'selected':''}>Chọn mức thực tế</option>`:''}${list.map(v=>`<option value="${v}" ${n(selected)!==null&&Number(selected)===v?'selected':''}>${nf(v)}${unit?' '+unit:''}</option>`).join('')}</select></label>`}
function weightChoices(title){const max=title==='Leg Press'?250:/Machine|Cable|Pulldown|Leg Curl/.test(title)&&!title.startsWith('Band')?150:title==='Romanian Deadlift'?200:/Lateral Raise/.test(title)?30:60;return [0,...Array.from({length:max/2.5},(_,i)=>(i+1)*2.5)];}
function v31lift(){const rows=sorted('workout_entries','logged_on').filter(r=>n(r.weight_kg)!==null),opts=[...new Set(rows.map(r=>r.exercise))],sel=opts.includes(state.v3Lift)?state.v3Lift:opts[0],all=rows.filter(r=>r.exercise===sel),filtered=all.filter(r=>r.logged_on>=v3range()&&r.logged_on<=today()),chron=[...filtered].reverse(),last=chron.at(-1),first=chron[0];return `<section class="card v3-section"><div class="section-head"><div><span class="tag">STRENGTH TRACKER</span><h3>Tiến độ mức tạ</h3><p>So sánh mức tạ đã ghi trong ${V3.months} tháng. Chỉ so sánh cùng bài, cùng thiết bị và cách tính tạ.</p></div></div>${opts.length?`${selectField('Chọn bài tập','v3-lift',opts,sel)}<div class="v3-metrics"><div class="v3-metric"><small>Đầu kỳ</small><strong>${nf(first?.weight_kg)} kg</strong></div><div class="v3-metric"><small>Gần nhất trong kỳ</small><strong>${nf(last?.weight_kg)} kg</strong></div><div class="v3-metric"><small>Thay đổi trong kỳ</small><strong>${chron.length>1?nf(Number(last.weight_kg)-Number(first.weight_kg))+' kg':'—'}</strong></div></div><div class="chart-wrap">${lineChart(filtered,'logged_on','weight_kg','kg')}</div>`:empty('Chưa có mức tạ. Chọn tạ và tích bài tập để xem tiến độ.')}</section>`}
function v3workouts(){const plan=v3plan();if(state.programDay>plan.length)state.programDay=1;const day=plan[state.programDay-1],rows=sorted('workout_entries','logged_on'),done=day.ex.filter(x=>v3done(x)).length;return `${pageHeader('Lịch tập','Chọn buổi, chọn thông số thực tế và tích hoàn thành.')}<section class="card v3-section"><div class="section-head"><div><span class="tag">${esc(v3goal())}</span><h3>${plan.length} buổi / tuần</h3><p>Tạ nhẹ lúc bắt đầu, còn dư 2–3 lần lặp đúng kỹ thuật.</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Đổi lịch & mục tiêu</button></div><p class="form-note">Không tập tạ cùng nhóm cơ nặng liên tiếp; xen kẽ ngày nghỉ. Cardio ${day.cardio} phút mức vừa, tăng dần theo khả năng. Dừng khi đau hoặc chóng mặt.</p><label class="input-group v3-date"><span class="field-label">Ngày tập</span><input id="v3-date" class="input" type="date" max="${today()}" value="${V3.day}"></label><div class="pill-tabs">${plan.map((p,i)=>`<button data-program-day="${i+1}" class="${i+1===state.programDay?'active':''}">Buổi ${i+1}</button>`).join('')}</div><div class="program-header"><div><h3>${esc(day.name)}</h3><p>${done}/${day.ex.length} bài hoàn thành</p></div><strong>${Math.round(done/day.ex.length*100)}%</strong></div><div class="macro-bar"><div class="macro-fill protein" style="width:${done/day.ex.length*100}%"></div></div><div class="v3-worklist">${day.ex.map(base=>{const r=v3done(base),alt=alternatives[base],baseDraft=v3draft(base),title=r?.exercise||(baseDraft.alternative&&alt?alt[0]:base),v=V3ex[title],d=v3draft(title),last=rows.find(q=>q.exercise===title&&q.logged_on<V3.day&&n(q.weight_kg)!==null),cardio=v[2]==='walk',plank=v[2]==='core';return `<div class="v3-exrow ${r?'completed':''}" data-v3-ex="${esc(title)}" data-base-ex="${esc(base)}"><div class="v3-extop">${v3icon(title)}<div><strong>${esc(title)}</strong><small>${esc(v[1])} · Gợi ý: ${cardio?day.cardio+' phút':plank?'2 × 30 giây':day.sets+' × '+day.reps}</small><small>${esc(v[3])}</small></div><button class="btn btn-ghost btn-sm" data-video="${esc(title)}">▶ VIDEO</button></div>${alt?`<div class="v31-alt"><small>Không có thiết bị? ${esc(alt[0])} · ${esc(alt[1])}</small><button type="button" class="btn btn-ghost btn-sm" data-alt-base="${esc(base)}" ${r?'disabled':''}>${title===base?'Dùng bài thay thế':'Về bài chính'}</button></div>`:''}<div class="v3-exfields">${cardio||plank?preset(cardio?'Phút':'Giây / hiệp','duration',cardio?[5,10,15,20,25,30,35,40,45,60,90,120]:[10,15,20,25,30,40,45,60,90,120],r?(cardio?r.minutes:r.reps):d.duration??(cardio?day.cardio:30),cardio?'phút':'giây',!!r):preset('Tạ thực tế (kg)','weight',weightChoices(title),r?.weight_kg??d.weight??last?.weight_kg??(title==='Bodyweight Squat'?0:''),'kg',!!r,true)}${cardio?'':preset('Hiệp','sets',[1,2,3,4,5,6],r?.sets??d.sets??(plank?2:day.sets),'hiệp',!!r)}${cardio||plank?'':preset('Rep / hiệp','reps',[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,25,30],r?.reps??d.reps??day.reps,'rep',!!r)}<label class="v3-check"><input type="checkbox" data-v3-check ${r?'checked':''}> <span>${r?'Đã lưu':'Hoàn thành'}</span></label></div>${!cardio&&!plank?`<small class="muted">Tạ lần trước: ${nf(last?.weight_kg)} kg · Bước 2,5 kg; 0 nếu không tạ. Giới hạn danh sách không phải mức tạ khuyến nghị.</small>`:''}${r?'<small class="muted">Bỏ tích để xóa bản ghi này và chỉnh lại.</small>':''}</div>`}).join('')}</div>${state.videoExercise?v3video(state.videoExercise):''}</section><section class="card v3-section"><div class="section-head"><div><h3>Nhật ký bài tập</h3><p>Tiến độ mức tạ xem ở Tổng quan.</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Xem tiến độ</button></div>${recordEmptyOrTable(rows.slice(0,50).map(w=>`<tr><td>${dateNice(w.logged_on)}</td><td>${esc(w.exercise)}</td><td>${nf(w.sets,0)} × ${nf(w.reps,0)}</td><td>${nf(w.weight_kg)} kg / ${nf(w.minutes,0)} phút</td><td>${del('workout_entries',w.id)}</td></tr>`),['Ngày','Bài tập','Hiệp × reps (Plank: giây)','Tạ / thời gian',''])}</section>`}
const V3foods=[['Cơm trắng chín','100 g',130,2.7,28.2,.3,'Trưa'],['Ức gà chín không da','100 g',165,31,0,3.6,'Trưa'],['Trứng luộc','1 quả ~50 g',78,6.3,.6,5.3,'Sáng'],['Chuối','1 quả ~118 g',105,1.3,27,.4,'Phụ'],['Yến mạch khô','40 g',156,6,27,3,'Sáng'],['Khoai lang nướng','130 g',117,2,27,.2,'Tối'],['Cá hồi chín','100 g',206,22,0,12,'Tối'],['Đậu phụ cứng','100 g',144,17,3,9,'Tối'],['Sữa tươi nguyên kem','244 ml',149,8,12,8,'Phụ'],['Bông cải xanh luộc','100 g',35,2.4,7,.4,'Trưa'],['Bánh mì nguyên cám','32 g',79,4,13,1,'Sáng'],['Dầu ăn','5 g',45,0,0,5,'Khác'],['Cơm gà rau (150g cơm + 150g gà + 100g rau + 5g dầu)','1 phần',523,53,49,11,'Trưa'],['Trứng + yến mạch + chuối (2 trứng + 40g yến mạch + 1 chuối)','1 phần',417,20,55,14,'Sáng'],['Cá hồi + khoai + rau (150g cá + 130g khoai + 100g rau)','1 phần',461,37,34,19,'Tối'],['Cơm gà phần lớn (250g cơm + 200g gà + 100g rau + 5g dầu)','1 phần',735,71,78,13,'Trưa'],['Sữa + chuối','1 ly sữa + 1 chuối',254,9,39,8,'Phụ'],['Cơm đậu phụ rau (150g cơm + 150g đậu + 100g rau + 5g dầu)','1 phần',491,32,54,19,'Tối']];
function v3foodCard(){let ids=v3mode()==='gain'||v3mode()==='strength'?[13,15,14,16]:[13,12,14,3];return `<section class="card v3-section"><div class="section-head"><div><span class="tag">MEAL LIBRARY</span><h3>Gợi ý bữa ăn · ${esc(v3goal())}</h3><p>Chọn món để điền sẵn kcal và macro; chỉnh khẩu phần hoặc số liệu theo nhãn. Không cần tự tính.</p></div></div><div class="v3-food-grid">${ids.map(i=>{let f=V3foods[i];return `<button type="button" class="v3-food" data-v3-food="${i}">${I('meal')}<strong>${esc(f[0])}</strong><small>${esc(f[6])} · ${esc(f[1])}</small><b>${f[2]} kcal · ${f[3]}g P</b><span>+ Chọn bữa này</span></button>`}).join('')}</div><div class="form-grid" style="margin-top:16px">${selectField('Thư viện món / khẩu phần','v3-food-select',[['','Chọn món ăn'],...V3foods.map((f,i)=>[i,`${f[0]} · ${f[1]} · ${f[2]} kcal`])])}${field('Số khẩu phần','v3-portions','number',1,'min="0.1" max="10" step="0.1"')}</div><p class="form-note">Ước tính từ khẩu phần thông dụng; dầu, nước sốt, cách nấu và nhãn thực phẩm có thể thay đổi đáng kể. Gợi ý món, không phải thực đơn đủ nhu cầu cả ngày. <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">Tham khảo USDA FoodData Central</a>.</p></section>`}
function v3fillFood(i){if(i===''||!V3foods[Number(i)])return;const f=V3foods[Number(i)],s=$('[name="v3-food-select"]'),portion=$('[name="v3-portions"]'),form=$('#nutrition-form');if(!form)return;s.value=String(i);let q=Number(portion.value);if(!Number.isFinite(q)||q<.1||q>10)return;const inputs=form.elements;inputs.food_name.value=`${f[0]} (${q} × ${f[1]})`.slice(0,150);inputs.meal_type.value=f[6];['calories','protein_g','carbs_g','fat_g'].forEach((k,j)=>inputs[k].value=(f[2+j]*q).toFixed(1));}
function v3wellness(){const b=v3body(),age=n(state.profile?.age_years),sleep=age>=65?'7–8':age>=61?'7–9':'7–9';const target=b.w?Math.round(Math.max(1500,Math.min(3500,b.w*30))/50)*50:null;const r=state.records.wellness_entries.find(x=>x.logged_on===today())||{};return `<section class="card v3-section"><div class="section-head"><div><h3>Mục tiêu phục hồi mỗi ngày</h3><p>Nam trưởng thành · ${b.w?nf(b.w)+' kg':'Hãy nhập cân nặng ở Tổng quan'} · ${age?age+' tuổi':'Chưa nhập tuổi'}</p></div><span class="tag">RECOVERY</span></div><div class="v3-metrics"><div class="v3-metric">${I('droplet')}<small>Nước uống · mốc khởi đầu tham khảo</small><strong>${target?nf(target,0)+' ml':'—'}</strong><span>Hôm nay: ${nf(r.water_ml,0)} ml</span><span>Còn đến mốc: ${target&&n(r.water_ml)!==null?nf(Math.max(0,target-r.water_ml),0)+' ml':'—'}</span></div><div class="v3-metric">${I('moon')}<small>Giấc ngủ mỗi đêm</small><strong>${sleep} giờ</strong><span>Hôm nay: ${nf(r.sleep_hours)} giờ</span><span>Đến 7 giờ: ${n(r.sleep_hours)!==null?nf(Math.max(0,7-r.sleep_hours))+' giờ':'—'}</span></div></div><p class="form-note">Mốc nước 30 ml/kg, giới hạn hiển thị 1,5–3,5 L, chỉ là ước tính khởi đầu cho nước uống, không phải đơn thuốc. Nhu cầu phụ thuộc mồ hôi, thời tiết, thức ăn, đồ uống và bệnh lý; uống theo khát, không ép uống. Người có chỉ định hạn chế dịch cần theo bác sĩ. Mốc tổng nước tham khảo cho nam trưởng thành là 3,7 L/ngày từ tất cả nguồn. Giấc ngủ phụ thuộc tuổi, không tính theo kg. <a href="https://www.cdc.gov/sleep/about/index.html" target="_blank" rel="noopener">CDC</a> · <a href="https://www.nationalacademies.org/read/10925/chapter/6" target="_blank" rel="noopener">NASEM</a>.</p></section>`}
function v31renderKeepSetup(){const f=$('#v31-setup'),draft=f?values(f):null;render();const next=$('#v31-setup');if(draft&&next)for(const [k,v] of Object.entries(draft))if(next.elements[k]){if(next.elements[k].type==='checkbox')next.elements[k].checked=v==='on';else next.elements[k].value=v;}v32refresh();}
const goalOptions=['Tăng cơ & cải thiện sức khỏe','Giảm mỡ','V-Taper & giảm mỡ','Duy trì sức khỏe','Phát triển sức mạnh','Khác'];
// V3.2: fixed, automatically suggested planning milestones; not clinical predictions.
function autoGoal(data,p={}){
 const h=n(data.height_cm),w=n(data.weight_kg),age=n(data.age_years),waist=n(data.waist_cm),months=n(data.goal_months)||6,goal=data.goal;
 const key='v32|'+goal+'|'+months,renew=data.renew_goal==='on'||p.auto_goal_key!==key;
 const values=Object.fromEntries(V3metrics.map(x=>[x[3],null]));
 const bmi=h>0&&w>0?w/(h/100)**2:null,ratio=h>0&&waist>0?waist/h:null;
 const assign=(k,v)=>{const m=V3metrics.find(x=>x[3]===k);if(Number.isFinite(v)&&v>=m[4]&&v<=m[5])values[k]=Math.round(v*10)/10};
 const adult=age>=20&&age<=100&&h>=50&&h<=260&&w>=20&&w<=400&&bmi>=18.5&&bmi<35;
 const validWaist=ratio!==null&&ratio>=.4&&ratio<.8;
 const cut=goal==='Giảm mỡ'||goal==='V-Taper & giảm mỡ',gain=goal==='Tăng cơ & cải thiện sức khỏe',v=goal==='V-Taper & giảm mỡ';
 let note='Mốc đề xuất là tham khảo, không phải hình thể chuẩn hoặc dự báo kết quả. Mốc tham chiếu chỉ dùng để so sánh, không phải yêu cầu duy trì.';
 if(adult&&validWaist){
   // Measured values are the initial reference; changes are proposed only when applicable.
   for(const [k,,,pk] of V3metrics){const actual=n(data[k]);if(actual!==null)assign(pk,actual);}
   if(cut&&ratio>=.5&&bmi>=25){assign('target_weight_kg',Math.max(18.5*(h/100)**2,w*(1-.05*Math.min(months,6)/6)));}
   else if(gain&&bmi<25&&ratio<.5){assign('target_weight_kg',w*(1+.02*Math.min(months,6)/6));}
   if(cut&&ratio>=.5){assign('target_waist_cm',Math.max(h*.5,waist-Math.min(3,months*.5)));}
   if(gain||v){const c=n(data.chest_cm),a=n(data.arm_cm);if(c!==null)assign('target_chest_cm',c+Math.min(2,months/3));if(a!==null)assign('target_arm_cm',a+Math.min(1,months/6));}
   note+=' Mốc ngực/tay là bước theo dõi quy ước; mông và % mỡ dùng mốc đo ban đầu, không suy ra từ BMI.';
 }else{note+=' Thiếu dữ liệu phù hợp để tự đề xuất tăng/giảm (tuổi từ 20, chiều cao, cân nặng, eo); chỉ hiển thị mốc tham chiếu đã đo. Nếu chỉ số bất thường, nên hỏi chuyên gia.';}
 if(!renew){for(const m of V3metrics){const saved=n(p[m[3]]);if(saved!==null)values[m[3]]=saved;}note+=' Giữ mốc đã lưu và bổ sung các mốc còn trống khi đủ dữ liệu.';}
 const pending=renew||V3metrics.some(m=>n(p[m[3]])!==values[m[3]]);
 return {values,key,renew,pending,note,bmi,ratio};
}
function v33target(data,auto,k,pk){const actual=n(data[k]),target=auto.values[pk];return {actual,target,shown:target??actual,reference:target===null||k==='hip_cm'||k==='body_fat_pct',diff:target!==null&&actual!==null?target-actual:null};}
function v33targetLabel(t,u){return t.shown===null?'Chưa nhập số đo':nf(t.shown)+' '+u;}
function v32draft(){const p=state.profile||{};return {...Object.fromEntries(V3metrics.map(m=>[m[0],lastMetric(m[0])])),height_cm:p.height_cm,age_years:p.age_years,goal:p.goal||goalOptions[0],goal_months:p.goal_months||6};}
function v32preview(data){const a=autoGoal(data,state.profile||{}),h=n(data.height_cm);return `<div class="v32-status"><strong>${a.pending?'MỤC TIÊU ĐỀ XUẤT · CHƯA LƯU':'MỤC TIÊU / MỐC ĐÃ LƯU'}</strong><span>BMI ${nf(a.bmi)} · Eo/chiều cao ${nf(a.ratio,2)}</span></div><div class="v3-metrics"><div class="v3-metric"><small>Chiều cao</small><strong>${nf(h)} cm</strong><span>Chỉ số tham chiếu</span></div>${V3metrics.map(([k,t,u,pk])=>{const x=v33target(data,a,k,pk);return `<div class="v3-metric"><small>${t}</small><span>Hiện tại: ${nf(x.actual)} ${u}</span><span class="v33-goal-label">${x.reference?'MỐC THAM CHIẾU':'MỤC TIÊU'}</span><strong class="v33-target">${v33targetLabel(x,u)}</strong><span>${x.reference?'So sánh kết quả đo':x.diff===null?'Chưa có số đo':Math.abs(x.diff)<.05?'Đạt mốc / duy trì':(x.diff>0?'+':'')+nf(x.diff)+' '+(u==='%'?'điểm %':u)}</span></div>`}).join('')}</div><p class="form-note">${esc(a.note)} Không áp dụng mốc giảm cân khi có chống chỉ định hoặc rối loạn ăn uống.</p>`;}
function v32refresh(){const f=$('#v31-setup'),el=$('#v32-preview');if(f&&el)el.innerHTML=v32preview(values(f));}
function v32heightCard(){return `<div class="v3-metric"><small>Chiều cao</small><strong>${nf(state.profile?.height_cm)} cm</strong><span>Chỉ số tham chiếu</span><span>Không đặt mục tiêu thay đổi</span></div>`;}
function v31setup(){const p=state.profile||{};return `<section class="card v3-section v31-setup" id="goal-setup"><div class="section-head"><div><span class="tag">STEP 01 · BODY SETUP</span><h2>ĐẶT MỤC TIÊU CỦA BẠN</h2><p>Điền thông tin, chọn lịch tập và mục tiêu; lưu một lần cho tất cả.</p></div></div><form id="v31-setup" class="form-grid"><h3 class="span-all v31-sub">01 · Thông tin cá nhân</h3>${field('Tên hiển thị','display_name','text',p.display_name||'','maxlength="60"',true)}${field('Tuổi (18+)','age_years','number',p.age_years,'min="18" max="100" step="1"')}${selectField('Trình độ','training_level',[['beginner','Mới bắt đầu / tập lại'],['experienced','Đã tập quen']],p.training_level||'beginner')}${selectField('Số buổi / tuần','training_days',[1,2,3,4,5,6].map(x=>[x,x+' buổi']),trainingDays())}${selectField('Mục tiêu','goal',goalOptions,p.goal||goalOptions[0])}${selectField('Thời hạn mục tiêu','goal_months',[1,3,6,9,12,...(p.goal_months&&![1,3,6,9,12].includes(Number(p.goal_months))?[p.goal_months]:[])].sort((a,b)=>a-b).map(x=>[x,x+' tháng']),p.goal_months||6)}<h3 class="span-all v31-sub">02 · Số đo hiện tại</h3><p class="span-all form-note">Số đo gần nhất được hiển thị sẵn. Chỉ sửa khi có kết quả đo mới; không tự tính tỷ lệ mỡ từ BMI.</p>${field('Chiều cao (cm)','height_cm','number',p.height_cm,'min="50" max="260" step="0.1"')}${V3metrics.map(([k,t,u,pk,min,max])=>field(t+' ('+u+')',k,'number',lastMetric(k),`min="${k==='body_fat_pct'?1:min}" max="${k==='body_fat_pct'?70:max}" step="0.1"`)).join('')}<h3 class="span-all v31-sub">03 · Mục tiêu tự động</h3><p class="span-all form-note">Không cần tự nhập số đo mong muốn. Mốc được tính từ dữ liệu thật và giữ cố định khi cập nhật số đo. Lưu lần đầu ở V3.2 sẽ thay thế các mục tiêu cũ. Mốc còn trống được bổ sung khi đủ dữ liệu. Tích Tạo lại nếu muốn tính lại toàn bộ.</p><label class="span-all v32-renew"><input type="checkbox" name="renew_goal"> Tạo lại mục tiêu từ số đo hiện tại</label><div class="span-all" id="v32-preview">${v32preview(v32draft())}</div><button class="btn btn-primary full span-all" type="submit">${I('check','sm')} LƯU TẤT CẢ THÔNG TIN & MỤC TIÊU</button></form></section>`}
function v31profileSummary(){const p=state.profile||{};return `<section class="card v3-section"><div class="section-head"><div><span class="tag">CURRENT STATUS</span><h3>${esc(p.display_name||'Thành viên')}</h3><p>${nf(p.age_years,0)} tuổi · ${nf(p.height_cm)} cm · ${trainingDays()} buổi/tuần · ${esc(v3goal())}</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Chỉnh tại Tổng quan</button></div><div class="v3-metrics">${v32heightCard()}${V3metrics.map(([k,t,u,pk])=>{const valid=sorted('body_measurements','measured_on').filter(r=>n(r[k])!==null),last=valid[0],first=valid.at(-1);return `<div class="v3-metric"><small>${t}</small><strong>${nf(last?.[k])} ${u}</strong><span>Ban đầu: ${nf(first?.[k])} ${u}</span><span>Thay đổi: ${valid.length>1?nf(Number(last[k])-Number(first[k]))+' '+u:'—'}</span><span>${k==='hip_cm'||k==='body_fat_pct'||n(p[pk])===null?'Mốc tham chiếu':'Mục tiêu'}: ${n(p[pk])!==null?nf(p[pk])+' '+u:n(last?.[k])!==null?nf(last[k])+' '+u:'Chưa nhập số đo'}</span></div>`}).join('')}</div></section>`}
async function v31save(data){const keys=['height_cm','age_years','training_days','goal_months'],payload=numericFields(Object.fromEntries(keys.map(k=>[k,data[k]])),keys);payload.display_name=(data.display_name||'').trim();payload.goal=data.goal;payload.training_level=data.training_level;if(!payload.display_name)throw Error('Nhập tên hiển thị.');const auto=autoGoal(data,state.profile||{});Object.assign(payload,auto.values,{auto_goal_key:auto.key});const measurements={};for(const [k] of V3metrics){const v=n(data[k]);if(v!==null&&v!==n(lastMetric(k)))measurements[k]=v}if(state.mode==='demo'){state.profile={...state.profile,...payload};if(Object.keys(measurements).length)state.records.body_measurements.unshift({...measurements,id:makeId(),user_id:state.user.id,measured_on:today(),created_at:new Date().toISOString(),note:'Cập nhật từ Tổng quan'});saveDemo()}else{await request(`${BASE}/rest/v1/rpc/save_vitalfit_setup`,'POST',{p_profile:payload,p_measurements:measurements,p_date:today()},await token());await reloadData()}state.programDay=1;state.videoExercise=null;render();toast('Đã lưu tất cả thông tin và mục tiêu.')}
document.addEventListener('click',e=>{const t=e.target.closest('[data-alt-base]');if(!t||t.disabled)return;const base=t.dataset.altBase,key=`${state.user?.id}|${V3.day}|${state.programDay}|${base}`;V3.drafts[key]={...(V3.drafts[key]||{}),alternative:!V3.drafts[key]?.alternative};state.videoExercise=null;render()});
// Integrate with the existing render and database functions; no replacement of OTP/auth.
const oldDashboard=dashboardPage,oldProgress=progressPage,oldNutrition=nutritionPage,oldWellness=wellnessPage,oldProfile=profilePage,oldSave=handleSave;
function insertAfterHeader(html,block){const pos=html.indexOf('</div></div>');return pos<0?block+html:html.slice(0,pos+12)+block+html.slice(pos+12)}
dashboardPage=function(){const html=oldDashboard(),end=html.indexOf('</section>',html.indexOf('<section class="hero">'))+10;return html.slice(0,end)+v31setup()+v3comparison()+v31lift()+html.slice(end)};
progressPage=function(){const html=oldProgress(),a=html.indexOf('<div class="content-grid">'),b=html.indexOf('<section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số'),c=html.indexOf('</section>',b)+10;return html.slice(0,a)+v3comparison()+html.slice(b,c)};
nutritionPage=function(){return insertAfterHeader(oldNutrition().replace('Các con số do bạn nhập, không tự ước tính.','Số liệu đã lưu, gồm ước tính từ món mẫu.'),v3foodCard())};
wellnessPage=function(){return insertAfterHeader(oldWellness(),v3wellness())};
profilePage=function(){let html=oldProfile();const a=html.indexOf('<section class="card"><div class="section-head">'),b=html.indexOf('<section class="card"><div class="card-head"><h3>Quyền riêng tư',a);if(a>=0&&b>a)html=html.slice(0,a)+html.slice(b);return insertAfterHeader(html,v31profileSummary())};
workoutsPage=v3workouts;
handleSave=async function(formId,data){if(formId==='v31-setup')return v31save(data);if(!['v3-targets','v3-training'].includes(formId))return oldSave(formId,data);let payload=formId==='v3-training'?{training_level:data.training_level}:numericFields(Object.fromEntries(['age_years','goal_months',...V3metrics.map(x=>x[3])].map(k=>[k,data[k]])),['age_years','goal_months',...V3metrics.map(x=>x[3])]);if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}else{const r=await tablePatch('profiles','user_id',state.user.id,payload);state.profile=r?.[0]||{...state.profile,...payload}}state.programDay=1;render();toast('Đã lưu hồ sơ mục tiêu.')};
document.addEventListener('click',e=>{let m=e.target.closest('[data-v3-month]'),k=e.target.closest('[data-v3-metric]'),f=e.target.closest('[data-v3-food]'),g=e.target.closest('[data-v3-suggest]');if(g){$('#v3-targets [name=target_weight_kg]').value=g.dataset.v3Suggest}else if(m){V3.months=Number(m.dataset.v3Month);v31renderKeepSetup()}else if(k){V3.metric=k.dataset.v3Metric;v31renderKeepSetup()}else if(f){v3fillFood(f.dataset.v3Food);$('#nutrition-form')?.scrollIntoView({behavior:'smooth',block:'nearest'})}});
document.addEventListener('input',e=>{const row=e.target.closest('[data-v3-ex]');if(row&&e.target.name){const key=`${state.user?.id}|${V3.day}|${state.programDay}|${row.dataset.v3Ex}`;V3.drafts[key]={...(V3.drafts[key]||{}),[e.target.name]:e.target.value}}if(e.target.name==='v3-portions')v3fillFood($('[name="v3-food-select"]')?.value)});
document.addEventListener('change',async e=>{if(e.target.closest('[data-v3-ex]')&&e.target.matches('select')){const row=e.target.closest('[data-v3-ex]'),key=`${state.user?.id}|${V3.day}|${state.programDay}|${row.dataset.v3Ex}`;V3.drafts[key]={...(V3.drafts[key]||{}),[e.target.name]:e.target.value};}if(e.target.id==='v3-date'){if(e.target.value&&e.target.value<=today()){V3.day=e.target.value;render()}return}if(e.target.name==='v3-food-select'){v3fillFood(e.target.value);return}if(e.target.name==='v3-lift'){state.v3Lift=e.target.value;v31renderKeepSetup();return}if(!e.target.matches('[data-v3-check]'))return;const cb=e.target,row=cb.closest('[data-v3-ex]'),title=row.dataset.v3Ex,day=V3.day,existing=v3done(row.dataset.baseEx||title);if(state.pending){cb.checked=!!existing;return}state.pending=true;cb.disabled=true;try{if(cb.checked&&!existing){const kind=V3ex[title][2],val=k=>n(row.querySelector(`[name="${k}"]`)?.value),valid=(v,min,max,integer=false)=>v!==null&&v>=min&&v<=max&&(!integer||Number.isInteger(v));const payload={user_id:state.user.id,logged_on:day,program_day:state.programDay,exercise:title,note:'V3 checklist',sets:null,reps:null,weight_kg:null,minutes:null};if(kind==='walk'){if(!valid(val('duration'),1,600,true))throw Error('Nhập số phút hợp lệ.');payload.minutes=val('duration')}else{payload.sets=val('sets');payload.reps=kind==='core'?val('duration'):val('reps');if(!valid(payload.sets,1,30,true)||!valid(payload.reps,1,200,true))throw Error('Nhập hiệp và reps/giây hợp lệ.');if(kind!=='core'){payload.weight_kg=val('weight');if(!valid(payload.weight_kg,0,1000))throw Error('Nhập mức tạ thực tế (0 nếu không tạ).')}}if(state.mode==='demo'){state.records.workout_entries.unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo()}else{let r=await tableInsert('workout_entries',payload);if(!r?.length)throw Error('Chưa nhận được bản ghi từ máy chủ.');state.records.workout_entries.unshift(...r)}toast('Đã lưu bài hoàn thành.')}else if(!cb.checked&&existing){if(state.mode==='demo'){state.records.workout_entries=state.records.workout_entries.filter(x=>x.id!==existing.id);saveDemo()}else{await tableDelete('workout_entries',existing.id);state.records.workout_entries=state.records.workout_entries.filter(x=>x.id!==existing.id)}toast('Đã bỏ hoàn thành.')}render()}catch(err){cb.checked=!!existing;toast(errMsg(err),true)}finally{state.pending=false;cb.disabled=false}});

document.addEventListener('input',e=>{if(e.target.closest('#v31-setup'))v32refresh()});
document.addEventListener('change',e=>{if(e.target.closest('#v31-setup'))v32refresh()});

// V3.4: visible automatic targets, monthly milestones, color-coded change and flat body figure.
function v34round(v){return v==null||!Number.isFinite(Number(v))?null:Math.round(Number(v)*10)/10}
function v34clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}
function autoGoal(data,p={}){
 const h=n(data.height_cm),w=n(data.weight_kg),age=n(data.age_years),waist=n(data.waist_cm),chest=n(data.chest_cm),arm=n(data.arm_cm),hip=n(data.hip_cm),bf=n(data.body_fat_pct),months=Math.max(1,n(data.goal_months)||6),goal=data.goal||state.profile?.goal||goalOptions[0];
 const key='v34|'+goal+'|'+months,renew=data.renew_goal==='on'||p.auto_goal_key!==key||!V3metrics.some(m=>n(p[m[3]])!==null);
 const values=Object.fromEntries(V3metrics.map(x=>[x[3],null]));
 const bmi=h>0&&w>0?w/(h/100)**2:null,ratio=h>0&&waist>0?waist/h:null;
 const assign=(k,v)=>{const m=V3metrics.find(x=>x[3]===k);if(Number.isFinite(v)&&v>=m[4]&&v<=m[5])values[k]=v34round(v)};
 for(const [k,,,pk] of V3metrics){const actual=n(data[k]);if(actual!==null)assign(pk,actual);} // always show a target/reference if user has entered data.
 const adult=age>=18&&age<=100&&h>=120&&h<=230&&w>=35&&w<=250;
 const cut=goal==='Giảm mỡ',v=goal==='V-Taper & giảm mỡ',gain=goal==='Tăng cơ & cải thiện sức khỏe',strength=goal==='Phát triển sức mạnh',health=goal==='Duy trì sức khỏe'||goal==='Khác';
 let note='Mốc được gợi ý tự động từ số đo hiện tại, thời hạn và mục tiêu đã chọn. Đây là mốc tham khảo thực tế để theo dõi, không phải chẩn đoán y khoa.';
 if(adult){
   const safeLossPct=v34clamp(months*4.345*(v?0.0035:0.0045),0,.12); // khoảng 0,35%–0,45%/tuần, tối đa 12%.
   const safeGainPct=v34clamp(months*4.345*(strength?0.003:0.0022),0,.08); // tăng chậm để ưu tiên cơ nạc.
   const minSafeWeight=h?18.5*(h/100)**2:null;
   if((cut||v)&&w!==null){
     let target=w*(1-safeLossPct);
     if(minSafeWeight!==null)target=Math.max(minSafeWeight,target);
     assign('target_weight_kg',target);
   }else if((gain||strength)&&w!==null){
     assign('target_weight_kg',w*(1+safeGainPct));
   }
   if(waist!==null){
     if(cut||v){
       const monthlyDrop=ratio!==null&&ratio>=0.55?.9:ratio!==null&&ratio>=0.5?.7:.35;
       const minHealthy=h?Math.max(h*.47,h*.5-4):waist;
       assign('target_waist_cm',Math.max(minHealthy,waist-Math.min(months*monthlyDrop,8)));
     }else if(gain||strength){
       assign('target_waist_cm',ratio!==null&&ratio>=0.5?Math.max(h*.5,waist-Math.min(months*.35,3)):waist);
     }else if(health){
       assign('target_waist_cm',ratio!==null&&ratio>=0.5?Math.max(h*.5,waist-Math.min(months*.3,2.5)):waist);
     }
   }
   if(chest!==null){
     let inc=(gain||strength)?Math.min(months*.6,4):(v?Math.min(months*.35,2.5):0);
     assign('target_chest_cm',chest+inc);
   }
   if(arm!==null){
     let inc=(gain||strength)?Math.min(months*.25,2):(v?Math.min(months*.15,1.2):0);
     assign('target_arm_cm',arm+inc);
   }
   if(hip!==null){
     if(cut||v)assign('target_hip_cm',Math.max(30,hip-Math.min(months*.25,2.5)));
     else if(gain||strength)assign('target_hip_cm',hip+Math.min(months*.2,1.5));
     else assign('target_hip_cm',hip);
   }
   if(bf!==null){
     if(cut||v)assign('target_body_fat_pct',Math.max(10,bf-Math.min(months*.65,7)));
     else if(gain||strength)assign('target_body_fat_pct',ratio!==null&&ratio>=0.5?Math.max(10,bf-Math.min(months*.2,2)):bf);
     else assign('target_body_fat_pct',bf);
   }
   note+=' Tốc độ gợi ý ưu tiên mức thay đổi thận trọng: giảm khoảng 0,35–0,45% cân nặng/tuần hoặc tăng chậm để ưu tiên cơ nạc.';
 }else{
   note+=' Chưa đủ dữ liệu hợp lệ để đưa khuyến nghị tăng/giảm rõ ràng, nên hệ thống dùng chính số đo hiện tại làm mốc tham chiếu.';
 }
 if(!renew){
   for(const m of V3metrics){const saved=n(p[m[3]]);if(saved!==null)values[m[3]]=saved;}
   note+=' Các mốc đã lưu sẽ được giữ nguyên cho tới khi bạn chọn Tạo lại.';
 }
 const pending=renew||V3metrics.some(m=>n(p[m[3]])!==values[m[3]]);
 return {values,key,renew,pending,note,bmi,ratio};
}
function v34milestone(actual,finalTarget,totalMonths,selectedMonths){
 const a=n(actual),t=n(finalTarget);
 if(a===null&&t===null)return null;
 if(a===null)return t;
 if(t===null)return a;
 const total=Math.max(1,Number(totalMonths)||6),step=Math.max(1,Number(selectedMonths)||total),frac=Math.max(0,Math.min(1,step/total));
 return v34round(a+(t-a)*frac);
}
function v34deltaLabel(delta,unit){
 if(delta===null)return '—';
 if(Math.abs(delta)<0.05)return 'Duy trì';
 const action=delta>0?'Cần tăng':'Cần giảm';
 return `${action} ${nf(Math.abs(delta))} ${unit==='%'?'điểm %':unit}`;
}
function v34deltaClass(delta){return delta===null||Math.abs(delta)<0.05?'':delta>0?'positive':'negative';}
function v34goalCard(data,auto,k,pk){
 const actual=n(data[k]),finalTarget=n(auto.values[pk]),goalMonths=n(data.goal_months)||n(state.profile?.goal_months)||6,monthTarget=v34milestone(actual,finalTarget,goalMonths,V3.months),delta=monthTarget!==null&&actual!==null?v34round(monthTarget-actual):null,finalDelta=finalTarget!==null&&actual!==null?v34round(finalTarget-actual):null;
 return {actual,finalTarget,monthTarget,delta,finalDelta,label:v34deltaLabel(delta,k==='body_fat_pct'?'%':V3metrics.find(m=>m[0]===k)?.[2]||''),deltaClass:v34deltaClass(delta)};
}
function v34bodyFigure(data,auto){
 const selected=V3.metric||'weight_kg';
 const metricText=Object.fromEntries(V3metrics.map(([k,t,u,pk])=>{const x=v34goalCard(data,auto,k,pk);return [k,{title:t,actual:x.actual,target:x.monthTarget,cls:x.deltaClass,label:x.label,unit:u}];}));
 const line=(id,x1,y1,x2,y2)=>`<g class="v34-pin ${selected===id?'active':''} ${esc(metricText[id].cls)}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" /><circle cx="${x1}" cy="${y1}" r="4"/><circle cx="${x2}" cy="${y2}" r="4"/></g>`;
 const chips=['weight_kg','chest_cm','waist_cm','arm_cm','hip_cm','body_fat_pct'].map(id=>{const m=metricText[id];return `<div class="v34-chip ${selected===id?'active':''} ${m.cls}"><strong>${esc(m.title)}</strong><span>${nf(m.actual)} ${esc(m.unit)} → ${nf(m.target)} ${esc(m.unit)}</span><small>${esc(m.label)}</small></div>`}).join('');
 return `<div class="v34-body-wrap"><div class="v34-body-figure"><svg viewBox="0 0 260 340" aria-label="Sơ đồ cơ thể 2D"><defs><linearGradient id="v34BodyGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#28d67b" stop-opacity=".9"/><stop offset="100%" stop-color="#166a42" stop-opacity=".92"/></linearGradient></defs><circle cx="130" cy="38" r="26" fill="url(#v34BodyGrad)" opacity=".95"/><path d="M101 72c6-11 17-17 29-17s23 6 29 17l16 35c4 8 3 17-2 24l-10 12 7 60c1 8-4 15-12 17l-13 4-3 74h-24l-3-74-13-4c-8-2-13-9-12-17l7-60-10-12c-5-7-6-16-2-24l16-35Z" fill="url(#v34BodyGrad)" opacity=".88"/><path d="M92 94 62 148m106-54 30 54M109 236l-20 80m42-80 20 80" stroke="#1ed27a" stroke-width="18" stroke-linecap="round" opacity=".9" fill="none"/>${line('chest_cm',94,116,48,116)}${line('waist_cm',104,164,36,164)}${line('hip_cm',105,206,36,206)}${line('arm_cm',72,156,24,156)}${line('weight_kg',156,96,218,72)}${line('body_fat_pct',145,176,218,188)}<text x="18" y="111">Ngực</text><text x="18" y="159">Eo</text><text x="18" y="201">Mông</text><text x="202" y="68">Cân nặng</text><text x="197" y="184">Mỡ cơ thể</text></svg></div><div class="v34-body-copy"><h4>Hình 2D theo số đo hiện tại</h4><p>Mốc đang xem: <strong>${V3.months} tháng</strong> · chạm vào từng ô chỉ số để xem biểu đồ và vùng tương ứng.</p><div class="v34-chip-grid">${chips}</div></div></div>`;
}
function v3comparison(){
 const rows=state.records.body_measurements.filter(r=>r.measured_on>=v3range()&&r.measured_on<=today()),m=V3metrics.find(x=>x[0]===V3.metric)||V3metrics[0];
 const draft=v32draft(),auto=autoGoal(draft,state.profile||{}),b=v3body(),goalMonths=n(draft.goal_months)||6;
 const metrics=V3metrics.map(([k,t,u,pk])=>{const x=v34goalCard(draft,auto,k,pk);return `<button type="button" class="v3-metric ${k===V3.metric?'selected':''}" data-v3-metric="${k}"><small>${t}</small><strong>${nf(x.actual)} ${u}</strong><span class="v33-goal-label">MỐC ${V3.months} THÁNG</span><strong class="v33-target ${x.deltaClass}">${nf(x.monthTarget)} ${u}</strong><span class="${x.deltaClass}">${esc(x.label)}</span><span>Mục tiêu cuối ${goalMonths} tháng: ${nf(x.finalTarget)} ${u}</span></button>`;}).join('');
 const selected=v34goalCard(draft,auto,m[0],m[3]);
 return `<section class="card v3-section"><div class="section-head"><div><span class="tag">MALE BODY TRACKER</span><h3>${esc(v3goal())}</h3><p>Hệ thống tự tính mốc thay đổi từ số đo hiện tại dựa trên thời hạn và mục tiêu đã chọn.</p><p>${b.h?nf(b.h)+' cm':'Chưa có chiều cao'} · ${b.w?nf(b.w)+' kg':'Chưa có cân nặng'} · BMI ${nf(auto.bmi)} · Eo/chiều cao ${nf(auto.ratio,2)}</p></div><button class="btn btn-primary" data-nav="dashboard">ĐẶT / CẬP NHẬT MỤC TIÊU</button></div><div class="pill-tabs">${[1,3,6,9,12].map(k=>`<button data-v3-month="${k}" class="${k===V3.months?'active':''}">${k} tháng</button>`).join('')}</div>${v34bodyFigure(draft,auto)}<div class="v3-metrics">${v32heightCard()}${metrics}</div><div class="v3-legend"><span>● Thực tế hiện tại</span><span class="positive">● Cần tăng</span><span class="negative">● Cần giảm</span></div><div class="chart-wrap">${v3chart(rows,m[0],selected.monthTarget,m[2])}</div><p class="form-note">${esc(auto.note)} Mốc ${V3.months} tháng là bước trung gian trên đường tới mục tiêu cuối ${goalMonths} tháng; nếu chọn mốc lớn hơn thời hạn đã đặt, hệ thống hiển thị luôn mục tiêu cuối.</p></section>`;
}
function v32preview(data){
 const a=autoGoal(data,state.profile||{}),h=n(data.height_cm),goalMonths=n(data.goal_months)||6;
 return `<div class="v32-status"><strong>${a.pending?'MỤC TIÊU TỰ ĐỘNG · CHƯA LƯU':'MỤC TIÊU TỰ ĐỘNG'}</strong><span>BMI ${nf(a.bmi)} · Eo/chiều cao ${nf(a.ratio,2)} · Đích cuối ${goalMonths} tháng</span></div><div class="v3-metrics"><div class="v3-metric"><small>Chiều cao</small><strong>${nf(h)} cm</strong><span>Chỉ số tham chiếu</span><span>Không đặt mục tiêu thay đổi</span></div>${V3metrics.map(([k,t,u,pk])=>{const x=v34goalCard(data,a,k,pk);return `<div class="v3-metric"><small>${t}</small><span>Hiện tại: ${nf(x.actual)} ${u}</span><span class="v33-goal-label">MỤC TIÊU CUỐI ${goalMonths} THÁNG</span><strong class="v33-target ${x.deltaClass}">${nf(x.finalTarget)} ${u}</strong><span class="${x.deltaClass}">${esc(x.finalDelta===null?'Chưa có số đo':Math.abs(x.finalDelta)<.05?'Duy trì':(x.finalDelta>0?'Cần tăng ':'Cần giảm ')+nf(Math.abs(x.finalDelta))+' '+(u==='%'?'điểm %':u))}</span></div>`}).join('')}</div><p class="form-note">${esc(a.note)} Các mốc hiển thị bằng chính số đo của bạn khi chưa có căn cứ phù hợp để tăng hoặc giảm.</p>`;
}
function v31setup(){
 const p=state.profile||{};
 return `<section class="card v3-section v31-setup" id="goal-setup"><div class="section-head"><div><span class="tag">STEP 01 · BODY SETUP</span><h2>NHẬP SỐ ĐO THỰC TẾ</h2><p>Điền thông tin cá nhân, mục tiêu và số đo hiện tại. Hệ thống sẽ tự tính mốc thay đổi khả thi cho từng giai đoạn.</p></div></div><form id="v31-setup" class="form-grid"><h3 class="span-all v31-sub">01 · Thông tin cá nhân</h3>${field('Tên hiển thị','display_name','text',p.display_name||'','maxlength="60"',true)}${field('Tuổi (18+)','age_years','number',p.age_years,'min="18" max="100" step="1"')}${selectField('Trình độ','training_level',[['beginner','Mới bắt đầu / tập lại'],['experienced','Đã tập quen']],p.training_level||'beginner')}${selectField('Số buổi / tuần','training_days',[1,2,3,4,5,6].map(x=>[x,x+' buổi']),trainingDays())}${selectField('Mục tiêu','goal',goalOptions,p.goal||goalOptions[0])}${selectField('Thời hạn mục tiêu','goal_months',[1,3,6,9,12,...(p.goal_months&&![1,3,6,9,12].includes(Number(p.goal_months))?[p.goal_months]:[])].sort((a,b)=>a-b).map(x=>[x,x+' tháng']),p.goal_months||6)}<h3 class="span-all v31-sub">02 · Số đo hiện tại</h3><p class="span-all form-note">Nhập số đo thật gần nhất. Không cần tự đặt số đo mong muốn; VitalFit sẽ tự tạo mốc tăng/giảm cho từng chỉ số.</p>${field('Chiều cao (cm)','height_cm','number',p.height_cm,'min="50" max="260" step="0.1"')}${V3metrics.map(([k,t,u,pk,min,max])=>field(t+' ('+u+')',k,'number',lastMetric(k),`min="${k==='body_fat_pct'?1:min}" max="${k==='body_fat_pct'?70:max}" step="0.1"`)).join('')}<h3 class="span-all v31-sub">03 · Xem trước mục tiêu tự động</h3><p class="span-all form-note">Mốc 1/3/6/9/12 tháng ở phần tracker sẽ lấy từ mục tiêu cuối này. Nếu muốn tính lại toàn bộ mục tiêu từ đầu, hãy tích Tạo lại.</p><label class="span-all v32-renew"><input type="checkbox" name="renew_goal"> Tạo lại mục tiêu từ số đo hiện tại</label><div class="span-all" id="v32-preview">${v32preview(v32draft())}</div><button class="btn btn-primary full span-all" type="submit">${I('check','sm')} LƯU TẤT CẢ THÔNG TIN & MỤC TIÊU</button></form></section>`;
}

(async function init(){
 if(new URLSearchParams(location.search).get('view')==='otp')state.authTab='otp';
 if(isConfigured&&location.hash.includes('access_token=')){
  const fragment=new URLSearchParams(location.hash.replace(/^#/,''));
  const access=fragment.get('access_token'),refresh=fragment.get('refresh_token');
  if(access&&refresh){sessionSave({access_token:access,refresh_token:refresh,expires_at:Math.floor(Date.now()/1000)+Number(fragment.get('expires_in')||3600)});state.recovery=fragment.get('type')==='recovery';history.replaceState(null,'',location.pathname+location.search)}
 }
 if(isConfigured&&sessionRead()){const ok=await enterLive();if(ok){render();return}}
 render();
})();
})();
