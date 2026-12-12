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
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VITAL<span class="brand-strong">FIT</span></span></div><div class="auth-hero"><div class="auth-eyebrow">YOUR FITNESS. YOUR JOURNEY.</div><h1>Một nơi cho mọi <em>tiến bộ</em> của bạn.</h1><p>Ghi lại từng buổi tập, theo dõi số đo và chăm sóc sức khỏe dài hạn — trên mọi thiết bị.</p></div><div class="auth-foot"><div class="auth-mini"><strong>01</strong><span>Không gian riêng cho mỗi tài khoản</span></div><div class="auth-mini"><strong>90 ngày</strong><span>Nhìn rõ sự tiến bộ từng tuần</span></div></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} PRIVATE FITNESS SPACE</span><h2>${reset?'Lấy lại mật khẩu':sign?'Tạo tài khoản mới':'Chào mừng trở lại'}</h2><p>${reset?'Nhập email đã đăng ký để nhận đường dẫn đặt mật khẩu mới.':sign?'Bắt đầu xây dựng nhật ký tập luyện dành riêng cho bạn.':'Đăng nhập để tiếp tục hành trình tốt hơn mỗi ngày.'}</p>${notice}${reset?`<form id="reset-form" class="auth-form">${field('Email đăng ký','email','email','','autocomplete="email"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>Gửi email khôi phục ${I('arrow','sm')}</button></form><button class="btn btn-text" data-auth-tab="login">Quay lại đăng nhập</button>`:`<div class="auth-tabs"><button class="${!sign?'active':''}" data-auth-tab="login">Đăng nhập</button><button class="${sign?'active':''}" data-auth-tab="signup">Đăng ký</button></div><form id="auth-form" class="auth-form">${sign?field('Tên hiển thị','full_name','text','','maxlength="60"',true):''}${field('Email','email','email','','autocomplete="email"',true)}${field('Mật khẩu','password','password','','minlength="8" autocomplete="'+(sign?'new-password':'current-password')+'"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>${sign?'Tạo tài khoản':'Đăng nhập'} ${I('arrow','sm')}</button></form>${!sign?'<button class="btn btn-text" data-auth-tab="reset">Quên mật khẩu?</button>':''}<button type="button" class="btn btn-ghost full" style="margin-top:12px;white-space:normal" data-auth-tab="otp">Nhập mã OTP / Gửi lại mã</button><p class="small muted" style="margin-top:8px">V3.6.1 · Xác thực email bằng OTP</p>`}<div class="demo-callout"><p>Bạn muốn xem thử giao diện trước khi kết nối lưu trữ?</p><button class="btn btn-ghost full" data-action="demo">${I('activity','sm')} Xem bản demo tương tác</button><p>Demo lưu trong trình duyệt hiện tại, không đồng bộ giữa các máy.</p></div></div></section></div>`;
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
function goalDirectionClass(v){if(v===null)return 'neutral';const d=roundGoal(v);return d>0?'up':d<0?'down':'neutral'}
function goalDeltaLabel(v,u){if(v===null)return 'Theo dõi';const d=roundGoal(v),unit=u==='%'?'điểm %':u;return d===0?`Duy trì 0 ${unit}`:`${d>0?'Cần tăng':'Cần giảm'} ${Math.abs(d)} ${unit}`}
function bodyGoalChip(v,u){if(v===null)return `<span class="goal-chip neutral">Theo dõi thực tế</span>`;const d=roundGoal(v),unit=u==='%'?'điểm %':u;return `<span class="goal-chip ${goalDirectionClass(d)}">${d===0?'Duy trì':d>0?'Tăng':'Giảm'} ${d===0?'0':nf(Math.abs(d))} ${unit}</span>`}
function goalFigurePanel(a,month,compact=false){if(!compact){V37.draft=null;V37.extra=v37extraFromRows()}const stage=a.at(month),goal=v3goal(),notes={
'Giảm mỡ':'Ưu tiên giảm cân nặng, vòng eo và mỡ cơ thể, giữ sức mạnh nền bằng các bài máy cơ bản + cardio đều.',
'V-Taper & giảm mỡ':'Ưu tiên giảm eo và mỡ cơ thể, đồng thời giữ hoặc tăng nhẹ ngực, tay để thân trên nhìn rộng hơn.',
'Tăng cơ & cải thiện sức khỏe':'Ưu tiên tăng cân chậm, tăng nhẹ vòng ngực, tay và mông trong khi giữ vòng eo kiểm soát.',
'Duy trì sức khỏe':'Giữ số đo ổn định, cải thiện thói quen ngủ, nước, bước chân và sức bền tim mạch.',
'Phát triển sức mạnh':'Ưu tiên tăng sức mạnh nền, cân nặng ổn định hoặc tăng nhẹ để hỗ trợ mức tạ.'
}[goal]||'Theo dõi số đo thực tế theo mục tiêu đã chọn.';
const items=[
 {k:'chest_cm',label:'Vòng ngực',u:'cm',side:'left',current:a.current.chest_cm,target:stage.target_chest_cm},
 {k:'waist_cm',label:'Vòng eo',u:'cm',side:'left',current:a.current.waist_cm,target:stage.target_waist_cm},
 {k:'hip_cm',label:'Vòng mông',u:'cm',side:'left',current:a.current.hip_cm,target:stage.target_hip_cm},
 {k:'shoulder_cm',label:'Vòng vai',u:'cm',side:'left',current:n(V37.extra.shoulder_cm),target:null},
 {k:'thigh_cm',label:'Vòng đùi',u:'cm',side:'right',current:n(V37.extra.thigh_cm),target:null},
 {k:'calf_cm',label:'Bắp chân',u:'cm',side:'right',current:n(V37.extra.calf_cm),target:null},
 {k:'weight_kg',label:'Cân nặng',u:'kg',side:'right',current:a.current.weight_kg,target:stage.target_weight_kg},
 {k:'arm_cm',label:'Vòng tay',u:'cm',side:'right',current:a.current.arm_cm,target:stage.target_arm_cm},
 {k:'body_fat_pct',label:'Mỡ cơ thể',u:'%',side:'right',current:a.current.body_fat_pct,target:stage.target_body_fat_pct}
 ];
 const side=s=>items.filter(x=>x.side===s).map(it=>{const delta=it.current!==null&&it.target!==null?it.target-it.current:null;return `<div class="body-goal-card ${goalDirectionClass(delta)}"><span>${it.label}</span><strong>${it.target===null?'Theo dõi':nf(it.target)+' '+it.u}</strong><small>Hiện tại: ${it.current===null?'Chưa đo':nf(it.current)+' '+it.u}</small>${bodyGoalChip(delta,it.u)}</div>`}).join('');
 const stageCards=goalPeriods.map(m=>{const st=a.at(m),dw=a.current.weight_kg!==null&&st.target_weight_kg!==null?st.target_weight_kg-a.current.weight_kg:null,dwst=a.current.waist_cm!==null&&st.target_waist_cm!==null?st.target_waist_cm-a.current.waist_cm:null,dbf=a.current.body_fat_pct!==null&&st.target_body_fat_pct!==null?st.target_body_fat_pct-a.current.body_fat_pct:null;return `<button type="button" data-v3-month="${m}" class="goal-stage-card ${m===month?'active':''}"><strong>${m} tháng</strong><small>Cân nặng · ${st.target_weight_kg===null?'Theo dõi':nf(st.target_weight_kg)+' kg'}</small>${bodyGoalChip(dw,'kg')}<small>Vòng eo · ${st.target_waist_cm===null?'Theo dõi':nf(st.target_waist_cm)+' cm'}</small>${bodyGoalChip(dwst,'cm')}<small>Mỡ cơ thể · ${st.target_body_fat_pct===null?'Theo dõi':nf(st.target_body_fat_pct)+' %'}</small>${bodyGoalChip(dbf,'%')}</button>`}).join('');
 return `<div class="goal-roadmap ${compact?'compact':''}"><div class="goal-roadmap-top"><div><span class="tag">BODY ROADMAP</span><h3>${compact?'DỰ TÍNH SỐ ĐO THEO MỤC TIÊU':`Dự tính số đo · ${month} tháng`}</h3><p>${notes}</p><p class="form-note">Mốc tham khảo theo mục tiêu và số đo gốc; không phải dự báo hiệu quả chính xác của giáo án. Đây là lộ trình tham khảo để bám tập và theo dõi, không phải cam kết kết quả.</p></div><div class="body-mini-stats"><div><span>Chiều cao</span><strong>${nf(a.current.height_cm)} cm</strong></div><div><span>BMI hiện tại</span><strong>${nf(n(a.current.weight_kg)!==null&&n(a.current.height_cm)?a.current.weight_kg/Math.pow(a.current.height_cm/100,2):null,2)}</strong></div><div><span>Điểm nhấn</span><strong>${esc(v3goal())}</strong></div></div></div><div class="pill-tabs">${goalPeriods.map(k=>`<button type="button" data-v3-month="${k}" class="${k===month?'active':''}">${k} tháng</button>`).join('')}</div><div class="body-goal-layout vf37-layout"><div class="body-goal-side">${side('left')}</div><div class="body-figure-wrap vf37-host">${v37figure()}</div><div class="body-goal-side">${side('right')}</div></div><div class="goal-stage-grid">${stageCards}</div><p class="form-note">Màu xanh = cần tăng. Màu đỏ = cần giảm. Vòng ngực, tay, mông và tỷ lệ mỡ chưa có công thức dự báo đáng tin cậy: hiển thị số đo hiện tại và theo dõi thực tế.</p></div>`}
function v3comparison(){const draft=v32draft(),a=autoGoal(draft,state.profile||{});return `<section class="card v3-section"><div class="section-head"><div><span class="tag">MALE BODY TRACKER</span><h3>LỘ TRÌNH HÌNH THỂ · ${esc(v3goal())}</h3><p>Bắt đầu ${dateNice(a.date)} · Theo ${trainingDays()} buổi/tuần · Thời hạn đang chọn ${V3.months} tháng</p></div></div>${goalFigurePanel(a,V3.months)}<p class="form-note">${esc(a.note)}</p>${goalSources()}</section>`;}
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
const goalOptions=['Tăng cơ & cải thiện sức khỏe','Giảm mỡ','V-Taper & giảm mỡ','Duy trì sức khỏe','Phát triển sức mạnh'];
// V3.2: fixed, automatically suggested planning milestones; not clinical predictions.
// V3.5: persist a dated baseline in the existing text auto_goal_key. No schema change.
const goalPeriods=[1,3,6,9,12];
const roundGoal=x=>Math.round(x*10)/10;
function goalNumber(x,min,max){const v=n(x);return v!==null&&Number.isFinite(v)&&v>=min&&v<=max?v:null;}
function goalBaseline(data){return {height_cm:goalNumber(data.height_cm,50,260),age_years:goalNumber(data.age_years,18,100),...Object.fromEntries(V3metrics.map(([k,t,u,pk,min,max])=>[k,goalNumber(data[k],k==='body_fat_pct'?1:min,k==='body_fat_pct'?70:max)]))};}
function autoGoal(data,p={}){
 const current=goalBaseline(data),goal=data.goal||goalOptions[0],months=goalPeriods.includes(Number(data.goal_months))?Number(data.goal_months):6;
 let previous=null;try{if(typeof p.auto_goal_key==='string'&&p.auto_goal_key.startsWith('v35|'))previous=JSON.parse(p.auto_goal_key.slice(4));}catch(e){}
 const renew=data.renew_goal==='on'||!previous||previous.goal!==goal||previous.months!==months||!previous.base||!previous.date;
 const baseline=renew?{goal,months,date:today(),base:current}:{...previous,base:{...previous.base}};
 // Add newly measured metrics without resetting existing baseline values. A changed core input requires explicit reset.
 if(!renew)for(const k of Object.keys(current))if(baseline.base[k]==null&&current[k]!=null)baseline.base[k]=current[k];
 const b=goalBaseline(baseline.base),h=b.height_cm,w=b.weight_kg,age=b.age_years,waist=b.waist_cm;
 const bmi=h&&w?w/(h/100)**2:null,ratio=h&&waist?waist/h:null;
 const eligible=age!==null&&age>=20&&age<65&&bmi!==null&&bmi>=18.5&&bmi<35&&ratio!==null&&ratio>=.4;
 const cut=goal==='Giảm mỡ'||goal==='V-Taper & giảm mỡ',gain=goal==='Tăng cơ & cải thiện sức khỏe',maintain=goal==='Duy trì sức khỏe'||goal==='Phát triển sức mạnh';
 const canCut=eligible&&cut&&bmi>=25&&ratio>=.5;
 const canGain=eligible&&gain&&bmi>=18.5&&bmi<23&&ratio<.5;
 const waistRef=eligible?Math.floor((h*.5-.1)*10)/10:null;
 const horizon=Math.min(6,months);
 // Weight: lower end of NIDDK 5–10% over 6 months; avoid accelerating for a shorter deadline.
 // Waist: NICE < half height; the 3cm initial cap is a pragmatic review checkpoint, not a clinical rate.
 function at(month){const t=Math.min(month,horizon),f=t/6;const v=Object.fromEntries(V3metrics.map(m=>[m[3],null]));
  if(canCut){v.target_weight_kg=roundGoal(Math.max(18.5*(h/100)**2,w*(1-.05*f)));v.target_waist_cm=roundGoal(waist-Math.min(Math.max(0,waist-waistRef),3)*f);}
  else if(canGain){v.target_weight_kg=roundGoal(Math.min(23*(h/100)**2,w*(1+.02*f)));v.target_waist_cm=waist;}
  else if(eligible&&ratio<.5&&(maintain||cut)){v.target_weight_kg=w;v.target_waist_cm=waist;}
  return v;
 }
 const key='v35|'+JSON.stringify(baseline),values=at(months),pending=renew||key!==p.auto_goal_key;
 let note=canCut?'Giảm cân: mốc ban đầu 5% trong 6 tháng (NIDDK); vòng eo: ngưỡng dưới 1/2 chiều cao (NICE), mốc giảm tối đa 3 cm trong 6 tháng là quy ước theo dõi thận trọng của ứng dụng.':canGain?'Tăng cân: mốc thử 2% trong 6 tháng do ứng dụng chọn, thận trọng hơn khuyến nghị dinh dưỡng thể hình; không đồng nghĩa tăng toàn bộ cơ. Theo dõi eo và điều chỉnh.':eligible?'Ưu tiên theo dõi hoặc duy trì; không tự ép thay đổi cân nặng khi chưa có căn cứ phù hợp.':'Chưa đủ điều kiện để tự đặt mốc tăng/giảm (tuổi 20–64, BMI 18,5–<35 và số đo eo hợp lệ). Kiểm tra số đo hoặc hỏi chuyên gia.';
 note+=' Mốc 1/3 tháng là nội suy kế hoạch; sau 6 tháng hoặc hết thời hạn đã chọn, giữ mốc và đánh giá lại, không tự kéo dài giảm cân. Ngực, tay, mông, % mỡ: ghi số đo thật và đánh giá theo xu hướng, không có công thức y tế dự đoán chính xác.';
 return {values,key,renew,pending,note,bmi,ratio,waistThreshold:eligible?h/2:null,base:b,current,date:baseline.date,at,months};
}
function goalDelta(v,u){if(v===null)return '<span class="goal-neutral">Đo lại / theo dõi</span>';const d=roundGoal(v);return `<span class="goal-delta ${d>0?'goal-up':d<0?'goal-down':'goal-neutral'}">${d>0?'+':''}${nf(d)} ${u==='%'?'điểm %':u}${d===0?' · Duy trì':''}</span>`;}
function goalMilestoneTable(data,a){const metrics=[['height_cm','Chiều cao','cm',null],...V3metrics];return `<div class="goal-table-scroll" tabindex="0" aria-label="Bảng mục tiêu 1, 3, 6, 9, 12 tháng"><table class="goal-table"><thead><tr><th>Chỉ số</th><th>Ban đầu</th><th>Hiện tại</th>${goalPeriods.map(m=>`<th class="${m===V3.months?'goal-period-active':''}">${m} tháng</th>`).join('')}</tr></thead><tbody>${metrics.map(([k,title,u,pk])=>{const b=a.base[k],cur=a.current[k];return `<tr><th scope="row">${title}<small>${u}</small></th><td>${b===null?'Chưa đo':nf(b)}</td><td><strong>${cur===null?'Chưa đo':nf(cur)}</strong></td>${goalPeriods.map(m=>{const t=pk?a.at(m)[pk]:b,delta=t!==null&&cur!==null?roundGoal(t-cur):null;return `<td class="${m===V3.months?'goal-period-active':''}">${t!==null?`<strong>${nf(t)} ${u}</strong>${goalDelta(delta,u)}`:`<span class="goal-neutral">${cur===null?'Chưa đo':'Theo dõi'}</span>`}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div>`;}
function goalSources(){return '<p class="form-note goal-sources">Tham khảo: <a href="https://www.niddk.nih.gov/health-information/weight-management/choosing-a-safe-successful-weight-loss-program" target="_blank" rel="noopener noreferrer">NIDDK</a> · <a href="https://www.nice.org.uk/guidance/ng246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity" target="_blank" rel="noopener noreferrer">NICE</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/31247944/" target="_blank" rel="noopener noreferrer">Nghiên cứu dinh dưỡng thể hình</a>. Không phải chỉ định y khoa. Màu thể hiện hướng thay đổi, không phải tốt/xấu.</p>';}
function v32draft(){const p=state.profile||{};return {...Object.fromEntries(V3metrics.map(m=>[m[0],lastMetric(m[0])])),height_cm:p.height_cm,age_years:p.age_years,goal:p.goal||goalOptions[0],goal_months:p.goal_months||6};}
function v32preview(data){const a=autoGoal(data,state.profile||{});return goalFigurePanel(a,Number(data.goal_months)||V3.months,true)+`<p class="form-note">${esc(a.note)}</p>${goalSources()}`;}
function v32refresh(){const f=$('#v31-setup'),el=$('#v32-preview');if(f&&el)el.innerHTML=v32preview(values(f));}
function v32heightCard(){return `<div class="v3-metric"><small>Chiều cao</small><strong>${nf(state.profile?.height_cm)} cm</strong><span>Chỉ số tham chiếu</span><span>Không đặt mục tiêu thay đổi</span></div>`;}
function v31setup(){const p=state.profile||{},selectedGoal=goalOptions.includes(p.goal)?p.goal:goalOptions[0];return `<section class="card v3-section v31-setup" id="goal-setup"><div class="section-head"><div><span class="tag">STEP 01 · BODY SETUP</span><h2>ĐẶT MỤC TIÊU CỦA BẠN</h2><p>Điền thông tin, chọn một trong 5 mục tiêu, rồi lưu một lần cho tất cả.</p></div></div><form id="v31-setup" class="form-grid"><h3 class="span-all v31-sub">01 · Thông tin cá nhân</h3>${field('Tên hiển thị','display_name','text',p.display_name||'','maxlength="60"',true)}${field('Tuổi (18+)','age_years','number',p.age_years,'min="18" max="100" step="1"')}${selectField('Trình độ','training_level',[['beginner','Mới bắt đầu / tập lại'],['experienced','Đã tập quen']],p.training_level||'beginner')}${selectField('Số buổi / tuần','training_days',[1,2,3,4,5,6].map(x=>[x,x+' buổi']),trainingDays())}${selectField('Mục tiêu','goal',goalOptions,selectedGoal)}${selectField('Thời hạn mục tiêu','goal_months',[1,3,6,9,12].map(x=>[x,x+' tháng']),p.goal_months||6)}<h3 class="span-all v31-sub">02 · Số đo hiện tại</h3><p class="span-all form-note">Chỉ nhập số đo hiện tại. Hệ thống sẽ dự tính các mốc cần thay đổi theo mục tiêu, không bắt bạn nhập số đo mong muốn thủ công.</p>${field('Chiều cao (cm)','height_cm','number',p.height_cm,'min="50" max="260" step="0.1"')}${ALLM.map(([k,t,u,pk,min,max])=>field(t+' ('+u+')',k,'number',lastMetric(k),`min="${k==='body_fat_pct'?1:min}" max="${k==='body_fat_pct'?70:max}" step="0.1"`)).join('')}<button class="btn btn-primary full span-all" type="submit">${I('check','sm')} LƯU TẤT CẢ THÔNG TIN</button></form></section>`}
function v31profileSummary(){const p=state.profile||{};return `<section class="card v3-section"><div class="section-head"><div><span class="tag">CURRENT STATUS</span><h3>${esc(p.display_name||'Thành viên')}</h3><p>${nf(p.age_years,0)} tuổi · ${nf(p.height_cm)} cm · ${trainingDays()} buổi/tuần · ${esc(v3goal())}</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Chỉnh tại Tổng quan</button></div><div class="v3-metrics">${v32heightCard()}${ALLM.map(([k,t,u,pk])=>{const valid=sorted('body_measurements','measured_on').filter(r=>n(r[k])!==null),last=valid[0],first=valid.at(-1);return `<div class="v3-metric"><small>${t}</small><strong>${nf(last?.[k])} ${u}</strong><span>Ban đầu: ${nf(first?.[k])} ${u}</span><span>Thay đổi thực tế: ${goalDelta(valid.length>1?Number(last[k])-Number(first[k]):null,u)}</span><span>Mục tiêu: ${n(p[pk])===null?'Theo dõi thực tế':nf(p[pk])+' '+u}</span></div>`}).join('')}</div></section>`}
async function v31save(data){const keys=['height_cm','age_years','training_days','goal_months'],payload=numericFields(Object.fromEntries(keys.map(k=>[k,data[k]])),keys);payload.display_name=(data.display_name||'').trim();payload.goal=data.goal;payload.training_level=data.training_level;if(!payload.display_name)throw Error('Nhập tên hiển thị.');const auto=autoGoal(data,state.profile||{});Object.assign(payload,auto.values,{auto_goal_key:auto.key});const measurements={};for(const [k] of V3metrics){const v=n(data[k]);if(v!==null&&v!==n(lastMetric(k)))measurements[k]=v}const extra={};for(const [k] of V37metrics){const v=n(data[k]);if(v!==null&&v!==n(lastMetric(k)))extra[k]=v}if(state.mode==='demo'){state.profile={...state.profile,...payload};if(Object.keys(measurements).length||Object.keys(extra).length)state.records.body_measurements.unshift({...measurements,...extra,id:makeId(),user_id:state.user.id,measured_on:today(),created_at:new Date().toISOString(),note:'Cập nhật từ Tổng quan'});saveDemo()}else{await request(`${BASE}/rest/v1/rpc/save_vitalfit_setup`,'POST',{p_profile:payload,p_measurements:measurements,p_date:today()},await token());await v37saveExtra(extra);await reloadData()}state.programDay=1;state.videoExercise=null;render();toast('Đã lưu tất cả thông tin.')}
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
handleSave=async function(formId,data){if(formId==='v31-setup')return v31save(data);if(!['v3-targets','v3-training'].includes(formId))return oldSave(formId,data);let payload=formId==='v3-training'?{training_level:data.training_level}:numericFields(Object.fromEntries(['age_years','goal_months',...V3metrics.map(x=>x[3])].map(k=>[k,data[k]])),['age_years','goal_months',...V3metrics.map(x=>x[3])]);if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}else{const r=await tablePatch('profiles','user_id',state.user.id,payload);state.profile=r?.[0]||{...state.profile,...payload}}state.programDay=1;render();toast('Đã lưu hồ sơ.')};
document.addEventListener('click',e=>{let m=e.target.closest('[data-v3-month]'),k=e.target.closest('[data-v3-metric]'),f=e.target.closest('[data-v3-food]'),g=e.target.closest('[data-v3-suggest]');if(g){$('#v3-targets [name=target_weight_kg]').value=g.dataset.v3Suggest}else if(m){V3.months=Number(m.dataset.v3Month);v31renderKeepSetup()}else if(k){V3.metric=k.dataset.v3Metric;v31renderKeepSetup()}else if(f){v3fillFood(f.dataset.v3Food);$('#nutrition-form')?.scrollIntoView({behavior:'smooth',block:'nearest'})}});
document.addEventListener('input',e=>{const row=e.target.closest('[data-v3-ex]');if(row&&e.target.name){const key=`${state.user?.id}|${V3.day}|${state.programDay}|${row.dataset.v3Ex}`;V3.drafts[key]={...(V3.drafts[key]||{}),[e.target.name]:e.target.value}}if(e.target.name==='v3-portions')v3fillFood($('[name="v3-food-select"]')?.value)});
document.addEventListener('change',async e=>{if(e.target.closest('[data-v3-ex]')&&e.target.matches('select')){const row=e.target.closest('[data-v3-ex]'),key=`${state.user?.id}|${V3.day}|${state.programDay}|${row.dataset.v3Ex}`;V3.drafts[key]={...(V3.drafts[key]||{}),[e.target.name]:e.target.value};}if(e.target.id==='v3-date'){if(e.target.value&&e.target.value<=today()){V3.day=e.target.value;render()}return}if(e.target.name==='v3-food-select'){v3fillFood(e.target.value);return}if(e.target.name==='v3-lift'){state.v3Lift=e.target.value;v31renderKeepSetup();return}if(!e.target.matches('[data-v3-check]'))return;const cb=e.target,row=cb.closest('[data-v3-ex]'),title=row.dataset.v3Ex,day=V3.day,existing=v3done(row.dataset.baseEx||title);if(state.pending){cb.checked=!!existing;return}state.pending=true;cb.disabled=true;try{if(cb.checked&&!existing){const kind=V3ex[title][2],val=k=>n(row.querySelector(`[name="${k}"]`)?.value),valid=(v,min,max,integer=false)=>v!==null&&v>=min&&v<=max&&(!integer||Number.isInteger(v));const payload={user_id:state.user.id,logged_on:day,program_day:state.programDay,exercise:title,note:'V3 checklist',sets:null,reps:null,weight_kg:null,minutes:null};if(kind==='walk'){if(!valid(val('duration'),1,600,true))throw Error('Nhập số phút hợp lệ.');payload.minutes=val('duration')}else{payload.sets=val('sets');payload.reps=kind==='core'?val('duration'):val('reps');if(!valid(payload.sets,1,30,true)||!valid(payload.reps,1,200,true))throw Error('Nhập hiệp và reps/giây hợp lệ.');if(kind!=='core'){payload.weight_kg=val('weight');if(!valid(payload.weight_kg,0,1000))throw Error('Nhập mức tạ thực tế (0 nếu không tạ).')}}if(state.mode==='demo'){state.records.workout_entries.unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo()}else{let r=await tableInsert('workout_entries',payload);if(!r?.length)throw Error('Chưa nhận được bản ghi từ máy chủ.');state.records.workout_entries.unshift(...r)}toast('Đã lưu bài hoàn thành.')}else if(!cb.checked&&existing){if(state.mode==='demo'){state.records.workout_entries=state.records.workout_entries.filter(x=>x.id!==existing.id);saveDemo()}else{await tableDelete('workout_entries',existing.id);state.records.workout_entries=state.records.workout_entries.filter(x=>x.id!==existing.id)}toast('Đã bỏ hoàn thành.')}render()}catch(err){cb.checked=!!existing;toast(errMsg(err),true)}finally{state.pending=false;cb.disabled=false}});

document.addEventListener('input',e=>{if(e.target.closest('#v31-setup'))v32refresh()});
document.addEventListener('change',e=>{if(e.target.closest('#v31-setup'))v32refresh()});
// ===== V3.7: vai / đùi / bắp chân, hình 2D thu phóng theo số đo, sàng lọc an toàn, chỉ số tham chiếu =====
const V37metrics=[['shoulder_cm','Vòng vai','cm',null,60,220],['thigh_cm','Vòng đùi','cm',null,30,110],['calf_cm','Bắp chân','cm',null,20,70]];
const ALLM=[...V3metrics,...V37metrics];
const V37={extra:{},draft:null,fig:{zoom:1,cx:0,cy:null,layers:{first:false,goal:false},sandbox:null},prefs:null};
const V37label={shoulder_cm:'Vòng vai',chest_cm:'Vòng ngực',waist_cm:'Vòng eo',hip_cm:'Vòng mông',arm_cm:'Bắp tay',thigh_cm:'Vòng đùi',calf_cm:'Bắp chân'};
const V37fx=window.localStorage?window.localStorage:null;
function v37prefsKey(){return 'vf37_prefs_'+(state.user?.id||'x')}
function v37prefs(){if(V37.prefs&&V37.prefs.k===v37prefsKey())return V37.prefs.v;let v={parq:null,avoid:[],focus:'none'};try{v={...v,...JSON.parse(V37fx.getItem(v37prefsKey())||'{}')}}catch(e){}V37.prefs={k:v37prefsKey(),v};return v}
function v37setPrefs(p){const v={...v37prefs(),...p};V37.prefs={k:v37prefsKey(),v};try{V37fx.setItem(v37prefsKey(),JSON.stringify(v))}catch(e){}}
function v37extraFromRows(){const o={};for(const [k] of V37metrics)o[k]=n(lastMetric(k));return o}
function v37firstVal(k){const a=sorted('body_measurements','measured_on').filter(r=>n(r[k])!==null);return a.length?Number(a.at(-1)[k]):null}
// Chu vi -> chiều rộng nhìn thẳng: giả định tiết diện elip (rộng:sâu). Công thức chu vi Ramanujan.
const V37ratio={shoulder_cm:1.55,chest_cm:1.5,waist_cm:1.35,hip_cm:1.3,thigh_cm:1.1,calf_cm:1.0,arm_cm:1.0};
function v37halfWidth(k,c){const r=V37ratio[k]||1,p=Math.PI*(3*(r+1)-Math.sqrt((3*r+1)*(r+3)));return r*c/p}
// Giá trị mặc định (giả định trung bình theo chiều cao) khi chưa đo — chỉ để vẽ, luôn được báo trên giao diện.
const V37def={shoulder_cm:.64,chest_cm:.55,waist_cm:.46,hip_cm:.55,arm_cm:.17,thigh_cm:.32,calf_cm:.21};
function v37vals(src,H){const out={},miss=[];for(const k of Object.keys(V37def)){const v=n(src[k]);if(v!==null)out[k]=v;else{out[k]=Math.round(V37def[k]*H*10)/10;miss.push(k)}}return {v:out,miss}}
// Mốc giải phẫu (tỉ lệ so với chiều cao, xấp xỉ theo Drillis & Contini 1966; minh họa, không phải quét cơ thể).
function v37path(v,H){
 const Y=f=>H*(1-f),sh=v37halfWidth('shoulder_cm',v.shoulder_cm),ch=v37halfWidth('chest_cm',v.chest_cm),wa=v37halfWidth('waist_cm',v.waist_cm),hp=v37halfWidth('hip_cm',v.hip_cm),th=v37halfWidth('thigh_cm',v.thigh_cm),ca=v37halfWidth('calf_cm',v.calf_cm);
 const nk=H*.034,xc=Math.max(hp*.5,th*.9),kn=Math.max(th*.72,ca*1.05),an=Math.max(ca*.55,3.2);
 const inner=(x)=>Math.max(.8,x);
 const R=[[nk,Y(.875)],[nk*1.15,Y(.85)],[sh*.62,Y(.83)],[sh,Y(.795)],[Math.max(ch,wa)*1.0,Y(.72)],[wa,Y(.60)],[hp,Y(.53)],[xc+th*1.12,Y(.45)],[xc+th,Y(.39)],[xc*.96+kn,Y(.285)],[xc*.92+ca,Y(.2)],[xc*.9+an,Y(.04)],[xc*.9+an+3.5,Y(0)],[inner(xc*.9-an),Y(0)],[inner(xc*.9-an),Y(.04)],[inner(xc*.92-ca),Y(.2)],[inner(xc*.96-kn),Y(.285)],[inner(xc-th),Y(.39)],[inner(xc-th*1.1),Y(.47)],[.2,Y(.485)]];
 const L=R.slice(1,-1).reverse().map(([x,y])=>[-x,y]);
 const top=[[0,Y(.99)]];const head=[[H*.062,Y(.965)],[H*.072,Y(.93)],[H*.055,Y(.895)]];
 const headL=head.slice().reverse().map(([x,y])=>[-x,y]);
 const pts=[...top,...head,...R,...L,...headL];
 const t=.18;let d=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
 for(let i=0;i<pts.length;i++){const p0=pts[(i-1+pts.length)%pts.length],p1=pts[i],p2=pts[(i+1)%pts.length],p3=pts[(i+2)%pts.length];
  const c1=[p1[0]+(p2[0]-p0[0])*t,p1[1]+(p2[1]-p0[1])*t],c2=[p2[0]-(p3[0]-p1[0])*t,p2[1]-(p3[1]-p1[1])*t];
  d+=`C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`}
 const aw=v37halfWidth('arm_cm',v.arm_cm)*2,ax=sh*1.02;
 const armsFore=[1,-1].map(s=>`M${(s*(ax+3)).toFixed(1)} ${Y(.63).toFixed(1)}L${(s*(ax+6)).toFixed(1)} ${Y(.485).toFixed(1)}`).join('');
 const armsUp=[1,-1].map(s=>`M${(s*ax).toFixed(1)} ${Y(.79).toFixed(1)}L${(s*(ax+3)).toFixed(1)} ${Y(.63).toFixed(1)}`).join('');
 return {d,armsUp,armsFore,aw,Y,sh,ch,wa,hp,th,ca,xc};
}
function v37compute(){
 const dr=V37.draft,H=n(dr?.height_cm)||n(state.profile?.height_cm)||170,pick=k=>dr?n(dr[k]):n(lastMetric(k)),sandbox=V37.fig.sandbox;
 const real={...Object.fromEntries(['chest_cm','waist_cm','hip_cm','arm_cm'].map(k=>[k,pick(k)])),...(dr?Object.fromEntries(V37metrics.map(([k])=>[k,n(dr[k])])):v37extraFromRows())};
 return {H,cur:sandbox?{...real,...sandbox}:real,real}
}
function v37figSVG(){
 const {H,cur}=v37compute(),f=V37.fig,{v,miss}=v37vals(cur,H),P=v37path(v,H);
 const first={},goal={};for(const k of Object.keys(V37def))first[k]=v37firstVal(k);
 const fv=v37vals(first,H).v,F=v37path(fv,H);
 const a=autoGoal(v32draft(),state.profile||{}),tg=a.at(V3.months).target_waist_cm;
 const gv={...v},hasGoal=tg!==null&&tg!==undefined&&n(lastMetric('waist_cm'))!==null;if(hasGoal)gv.waist_cm=tg;const G=v37path(gv,H);
 const W=150/f.zoom,Hh=(H+14)/f.zoom,cy=f.cy===null?H/2:f.cy,vb=`${(f.cx-W/2).toFixed(1)} ${(cy-Hh/2).toFixed(1)} ${W.toFixed(1)} ${Hh.toFixed(1)}`;
 const grid=Array.from({length:Math.floor(H/10)+1},(_,i)=>{const y=H-i*10;return `<line x1="-75" x2="75" y1="${y}" y2="${y}" class="vf37-grid"/><text x="-73" y="${y-.8}" class="vf37-gt">${i*10}</text>`}).join('');
 const xs={shoulder_cm:P.sh,chest_cm:P.ch,waist_cm:P.wa,hip_cm:P.hp,thigh_cm:P.xc+P.th,calf_cm:P.xc*.92+P.ca};
 const call=[['shoulder_cm',.795,'Vai'],['chest_cm',.72,'Ngực'],['waist_cm',.6,'Eo'],['hip_cm',.53,'Mông'],['thigh_cm',.39,'Đùi'],['calf_cm',.2,'Bắp chân']].map(([k,fr,l])=>{const y=H*(1-fr),has=!miss.includes(k);return `<line x1="${xs[k].toFixed(1)}" x2="47" y1="${y}" y2="${y}" class="vf37-lead"/><text x="49" y="${y+1}" class="vf37-ct ${has?'':'est'}">${l} ${has?nf(v[k]):'~'+nf(v[k])}</text>`}).join('');
 return `<svg id="vf37-svg" class="vf37-svg" viewBox="${vb}" role="img" aria-label="Hình 2D tỉ lệ cơ thể theo số đo (1 đơn vị = 1 cm)">${grid}${f.layers.goal&&hasGoal?`<path d="${G.d}" class="vf37-goal"/>`:''}${f.layers.first?`<path d="${F.d}" class="vf37-first"/>`:''}<g stroke="#1f7d50" stroke-linecap="round" fill="none"><path d="${P.armsUp}" stroke-width="${P.aw.toFixed(1)}"/><path d="${P.armsFore}" stroke-width="${(P.aw*.78).toFixed(1)}"/></g><path d="${P.d}" class="vf37-body"/>${call}</svg>`;
}
function v37ratios(){
 const {H,real}=v37compute(),b=v3body(),w=n(real.waist_cm),sh=n(real.shoulder_cm),hp=n(real.hip_cm),out=[];
 const bmi=b.bmi;if(bmi!==null){const c=bmi<18.5?'Thiếu cân':bmi<23?'Bình thường':bmi<25?'Thừa cân':'Béo phì';out.push(['BMI',nf(bmi,1),c+' (chuẩn Bộ Y tế VN / WHO châu Á: thừa cân ≥23, béo phì ≥25). BMI không phân biệt cơ và mỡ.'])}
 if(w&&H){const r=w/H;out.push(['Eo / chiều cao',nf(r,2),r<.5?'Dưới 0,5 (ngưỡng tham chiếu NICE).':r<.6?'0,5–0,59: nguy cơ tăng (NICE).':'≥0,6: nguy cơ cao (NICE).'])}
 if(w&&hp){const r=w/hp;out.push(['Eo / mông',nf(r,2),r>=.9?'≥0,90: béo bụng theo WHO (nam).':'Dưới 0,90 (ngưỡng WHO cho nam).'])}
 if(sh&&w)out.push(['Vai / eo',nf(sh/w,2),'Tỉ lệ chữ V để tự theo dõi; không phải chỉ số y tế.']);
 return out.map(([t,v,s])=>`<div class="vf37-ratio"><span>${t}</span><strong>${v}</strong><small>${s}</small></div>`).join('')||'<p class="form-note">Nhập chiều cao, cân nặng và vòng eo để xem chỉ số tham chiếu.</p>';
}
function v37figure(){
 const f=V37.fig,{H,cur,real}=v37compute(),{miss}=v37vals(cur,H);
 const sl=['shoulder_cm','chest_cm','waist_cm','hip_cm','arm_cm','thigh_cm','calf_cm'].map(k=>{const mm=ALLM.find(x=>x[0]===k),min=mm?mm[4]:15,max=mm?mm[5]:250,val=n(cur[k])??Math.round(V37def[k]*H);return `<label class="vf37-sl"><span>${V37label[k]}</span><input type="range" data-v37-sb="${k}" min="${min}" max="${max}" step="0.5" value="${val}"><output>${nf(val)} cm</output></label>`}).join('');
 return `<div class="vf37-wrap" id="vf37-wrap"><div class="vf37-tools"><button type="button" class="btn btn-ghost btn-sm" data-v37-zoom="-1" aria-label="Thu nhỏ">−</button><input type="range" id="vf37-zoom" min="1" max="5" step="0.1" value="${f.zoom}" aria-label="Mức thu phóng"><button type="button" class="btn btn-ghost btn-sm" data-v37-zoom="1" aria-label="Phóng to">+</button><span class="vf37-zv">${nf(f.zoom,1)}×</span></div><div class="pill-tabs vf37-focus"><button type="button" data-v37-focus="all">Toàn thân</button><button type="button" data-v37-focus="up">Vai & ngực</button><button type="button" data-v37-focus="mid">Eo & mông</button><button type="button" data-v37-focus="leg">Đùi & bắp chân</button><button type="button" data-v37-focus="reset">Đặt lại</button></div><div class="vf37-stage" id="vf37-stage">${v37figSVG()}</div><div class="vf37-opts"><label><input type="checkbox" data-v37-layer="first" ${f.layers.first?'checked':''}> Số đo ban đầu</label><label><input type="checkbox" data-v37-layer="goal" ${f.layers.goal?'checked':''}> Mục tiêu vòng eo</label></div><p class="form-note">Lưới 10 cm; 1 đơn vị = 1 cm theo chiều cao ${nf(H)} cm. Kéo để dịch, cuộn chuột hoặc chụm 2 ngón để thu phóng. Chiều rộng được ước tính từ chu vi (giả định tiết diện elip) và mốc giải phẫu theo tỉ lệ chiều cao; đây là hình minh họa, không phải ảnh quét cơ thể.${miss.length?` Chưa có số đo: ${miss.map(k=>V37label[k]).join(', ')} — dùng tỉ lệ trung bình giả định (dấu ~).`:''}${f.layers.goal&&n(lastMetric('waist_cm'))===null?' Cần số đo vòng eo để vẽ mục tiêu.':''}</p><details class="vf37-sb"><summary>Thử số đo (không lưu)</summary><div class="vf37-sbgrid">${sl}</div><button type="button" class="btn btn-ghost btn-sm" data-v37-sbreset>Về số đo thật</button></details><div class="vf37-ratios">${v37ratios()}</div></div>`;
}
function v37redraw(){const st=$('#vf37-stage');if(st)st.innerHTML=v37figSVG();const z=$('#vf37-zoom');if(z)z.value=V37.fig.zoom;const zv=$('.vf37-zv');if(zv)zv.textContent=nf(V37.fig.zoom,1)+'×';const r=$('.vf37-ratios');if(r)r.innerHTML=v37ratios()}
function v37setZoom(z,cx,cy){const f=V37.fig;f.zoom=Math.max(1,Math.min(5,z));if(cx!==undefined)f.cx=cx;if(cy!==undefined)f.cy=cy;if(f.zoom===1){f.cx=0;f.cy=null}v37redraw()}
function v37focus(w){const H=v37compute().H,Y=f=>H*(1-f);({all:()=>{V37.fig.zoom=1;V37.fig.cx=0;V37.fig.cy=null},up:()=>{V37.fig.zoom=2.6;V37.fig.cx=0;V37.fig.cy=Y(.76)},mid:()=>{V37.fig.zoom=2.6;V37.fig.cx=0;V37.fig.cy=Y(.56)},leg:()=>{V37.fig.zoom=2;V37.fig.cx=0;V37.fig.cy=Y(.25)},reset:()=>{V37.fig.zoom=1;V37.fig.cx=0;V37.fig.cy=null;V37.fig.sandbox=null;V37.fig.layers={first:false,goal:false}}})[w]();if(w==='reset')render();else v37redraw()}
(function(){let drag=null,pts=new Map(),pinch=0;
 const stageOf=e=>e.target.closest&&e.target.closest('#vf37-stage');
 document.addEventListener('pointerdown',e=>{const s=stageOf(e);if(!s)return;pts.set(e.pointerId,[e.clientX,e.clientY]);try{s.setPointerCapture(e.pointerId)}catch(x){}drag={x:e.clientX,y:e.clientY};if(pts.size===2){const [a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
 document.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);const s=$('#vf37-stage'),svg=$('#vf37-svg');if(!s||!svg)return;
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0){v37setZoom(V37.fig.zoom*d/pinch)}pinch=d;return}
  if(drag&&V37.fig.zoom>1){const r=s.getBoundingClientRect(),f=V37.fig,H=v37compute().H,sc=(150/f.zoom)/r.width,cy=f.cy===null?H/2:f.cy;f.cx=Math.max(-60,Math.min(60,f.cx-(e.clientX-drag.x)*sc));f.cy=Math.max(0,Math.min(H,cy-(e.clientY-drag.y)*sc));drag={x:e.clientX,y:e.clientY};v37redraw()}});
 const end=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=0;if(!pts.size)drag=null};document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
 document.addEventListener('wheel',e=>{if(!stageOf(e))return;e.preventDefault();v37setZoom(V37.fig.zoom*(e.deltaY<0?1.12:1/1.12))},{passive:false});
 document.addEventListener('click',e=>{const z=e.target.closest('[data-v37-zoom]'),fo=e.target.closest('[data-v37-focus]');if(z)v37setZoom(V37.fig.zoom+Number(z.dataset.v37Zoom)*.5);else if(fo)v37focus(fo.dataset.v37Focus);else if(e.target.closest('[data-v37-sbreset]')){V37.fig.sandbox=null;render()}});
 document.addEventListener('input',e=>{if(e.target.id==='vf37-zoom')v37setZoom(Number(e.target.value));const sb=e.target.dataset?.v37Sb;if(sb){V37.fig.sandbox={...(V37.fig.sandbox||{}),[sb]:Number(e.target.value)};const o=e.target.parentElement.querySelector('output');if(o)o.textContent=nf(e.target.value)+' cm';v37redraw()}});
 document.addEventListener('change',e=>{const l=e.target.dataset?.v37Layer;if(l){V37.fig.layers[l]=e.target.checked;v37redraw()}});
})();
// ---- Nhúng hình mới: xem goalFigurePanel (đã sửa trực tiếp) ----
const _v32preview=v32preview;
v32preview=function(data){V37.draft=data;V37.extra=Object.fromEntries(V37metrics.map(([k])=>[k,n(data[k])]));return _v32preview(data)};
// ---- Trang Số đo & tiến độ: khôi phục biểu đồ, form nhập, lịch sử đầy đủ ----
function v37howto(){return `<details class="vf37-how"><summary>Cách đo đúng (thước dây mềm, đứng thẳng, thả lỏng)</summary><ul><li><b>Vai:</b> vòng ngang qua phần rộng nhất của hai cơ delta.</li><li><b>Ngực:</b> ngang núm vú, thở ra bình thường.</li><li><b>Eo:</b> điểm giữa xương sườn cuối và mào chậu (cách đo WHO/NICE), thở ra nhẹ.</li><li><b>Mông:</b> phần rộng nhất.</li><li><b>Bắp tay:</b> giữa mỏm vai và khuỷu, tay thả lỏng.</li><li><b>Đùi:</b> giữa nếp bẹn và xương bánh chè, trọng lượng chia đều hai chân.</li><li><b>Bắp chân:</b> chỗ to nhất, đứng đều hai chân.</li></ul><p class="form-note">Đo cùng một bên (nên là bên phải), cùng giờ, cùng thước; nhờ người khác đo nếu được. Đo 2 lần, chênh &gt;1 cm thì đo lại. Thay đổi dưới 1 cm thường nằm trong sai số.</p></details>`}
progressPage=function(){
 const rows=sorted('body_measurements','measured_on'),mk=ALLM.some(m=>m[0]===V3.metric)?V3.metric:'weight_kg',m=ALLM.find(x=>x[0]===mk),a=autoGoal(v32draft(),state.profile||{}),tgt=m[3]?n(state.profile?.[m[3]]):null,sel=rows.filter(r=>r.measured_on>=v3range());
 const f=(l,name,min,max)=>field(l,name,'number','',`min="${min}" max="${max}" step="0.1"`);
 const hist=rows.map(r=>`<tr><td>${dateNice(r.measured_on)}</td><td><strong>${nf(r.weight_kg)}</strong></td><td>${nf(r.shoulder_cm)}</td><td>${nf(r.chest_cm)}</td><td>${nf(r.waist_cm)}</td><td>${nf(r.hip_cm)}</td><td>${nf(r.arm_cm)}</td><td>${nf(r.thigh_cm)}</td><td>${nf(r.calf_cm)}</td><td>${nf(r.body_fat_pct)}</td><td>${del('body_measurements',r.id)}</td></tr>`);
 return `${pageHeader('Số đo & tiến độ','Theo dõi thay đổi cơ thể theo thời gian.',`<button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} <span class="btn-label">Xuất dữ liệu</span></button>`)}${v3comparison()}<section class="card v3-section"><div class="section-head"><div><h3>Biểu đồ ${esc(m[1].toLowerCase())}</h3><p>${V3.months} tháng gần nhất · ${sel.length} lần đo</p></div></div><div class="pill-tabs">${ALLM.map(x=>`<button type="button" data-v3-metric="${x[0]}" class="${x[0]===mk?'active':''}">${x[1]}</button>`).join('')}</div><div class="chart-wrap">${v3chart(sel,mk,tgt,m[2])}</div></section><section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số</h3><p>Kéo ngang để xem đủ cột.</p></div></div>${recordEmptyOrTable(hist,['Ngày','Kg','Vai','Ngực','Eo','Mông','Tay','Đùi','B.chân','Mỡ %',''])}</section><section class="card"><div class="card-head"><h3>Cập nhật số đo</h3><p>Không bắt buộc điền hết. Đo trong điều kiện giống nhau để so sánh.</p></div>${v37howto()}<form id="measurement-form" class="form-grid">${field('Ngày đo','measured_on','date',today(),'max="'+today()+'"',true)}${f('Cân nặng (kg)','weight_kg',20,400)}${f('Vòng vai (cm)','shoulder_cm',60,220)}${f('Vòng ngực (cm)','chest_cm',30,250)}${f('Vòng eo (cm)','waist_cm',30,250)}${f('Vòng mông (cm)','hip_cm',30,250)}${f('Bắp tay (cm)','arm_cm',15,100)}${f('Vòng đùi (cm)','thigh_cm',30,110)}${f('Bắp chân (cm)','calf_cm',20,70)}${f('Mỡ cơ thể (%)','body_fat_pct',1,70)}<label class="input-group span-all"><span class="field-label">Ghi chú</span><textarea class="textarea" name="note" maxlength="1000" placeholder="Thời điểm đo, thay đổi đáng chú ý…"></textarea></label><button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu chỉ số mới</button></form></section><details class="card vf37-how"><summary>Bảng mốc 1 – 12 tháng</summary>${goalMilestoneTable(v32draft(),a)}</details>`;
};
// ---- Lưu: thêm số đo mới (đoạn RPC cũ giữ nguyên) ----
const _asRecord=asRecord;
asRecord=function(formId,data){const r=_asRecord(formId,data);if(formId==='measurement-form')for(const [k,t,u,pk,min,max] of V37metrics){const v=n(data[k]);if(v!==null&&(v<min||v>max))throw Error(`${t} cần trong khoảng ${min}–${max} cm.`);r[k]=v}return r};
async function v37saveExtra(extra){if(!Object.keys(extra).length)return;for(const [k,t,u,pk,min,max] of V37metrics)if(k in extra&&(extra[k]<min||extra[k]>max))throw Error(`${t} cần trong khoảng ${min}–${max} cm.`);
 try{const rows=await tableGet('body_measurements',{measured_on:'eq.'+today()},'created_at.desc');if(rows&&rows.length)await tablePatch('body_measurements','id',rows[0].id,extra);else await tableInsert('body_measurements',{user_id:state.user.id,measured_on:today(),note:'Cập nhật từ Tổng quan',...extra})}
 catch(e){if(/column|schema|shoulder_cm|thigh_cm|calf_cm/i.test(errMsg(e)))throw Error('Chưa có cột số đo mới trong Supabase. Hãy chạy file supabase-v37-body-measurements.sql rồi thử lại.');throw e}}
// ---- Sàng lọc an toàn (rút gọn theo PAR-Q+) và hạn chế vận động ----
const V37parq=['Bác sĩ từng nói bạn có bệnh tim hoặc tăng huyết áp?','Bạn có đau/tức ngực khi nghỉ, khi vận động, hoặc trong tháng qua?','Bạn có chóng mặt, ngất, hoặc mất thăng bằng gần đây?','Bạn có bệnh mạn tính khác (tiểu đường, hen, thận, thần kinh…)?','Bạn đang dùng thuốc cho bệnh mạn tính hoặc huyết áp?','Bạn có vấn đề xương khớp/gân/cơ trở nặng khi vận động?','Bác sĩ từng dặn chỉ tập dưới giám sát chuyên môn?'];
const V37avoid={shoulder:['Đau vai',['Seated Lateral Raise','Dumbbell Shoulder Press','Face Pull']],knee:['Đau gối',['Goblet Squat','Leg Press','Leg Extension']],back:['Đau lưng dưới',['Romanian Deadlift']]};
const V37swap={'Goblet Squat':'Glute Bridge','Leg Press':'Glute Bridge','Leg Extension':'Standing Calf Raise','Romanian Deadlift':'Glute Bridge','Seated Lateral Raise':'Face Pull','Dumbbell Shoulder Press':'Face Pull'};
function v37needsClearance(){const p=v37prefs().parq;return Array.isArray(p)&&p.some(Boolean)}
function v37safetyCard(){const p=v37prefs(),ans=Array.isArray(p.parq)?p.parq:null;
 return `<section class="card v3-section"><div class="section-head"><div><span class="tag">SAFETY FIRST</span><h3>Sàng lọc an toàn trước khi tập</h3><p>Rút gọn theo PAR-Q+ (đối chiếu bản đầy đủ tại <a href="https://eparmedx.com/" target="_blank" rel="noopener noreferrer">eparmedx.com</a>). Câu trả lời chỉ lưu trên thiết bị này.</p></div></div><form id="vf37-prefs" class="vf37-parq">${V37parq.map((q,i)=>`<label class="vf37-q"><span>${i+1}. ${esc(q)}</span><select name="q${i}"><option value="">—</option><option value="0" ${ans&&ans[i]===false?'selected':''}>Không</option><option value="1" ${ans&&ans[i]===true?'selected':''}>Có</option></select></label>`).join('')}<div class="vf37-opts">${Object.entries(V37avoid).map(([k,[t]])=>`<label><input type="checkbox" name="avoid_${k}" ${p.avoid.includes(k)?'checked':''}> ${t} (đổi bài tương ứng)</label>`).join('')}</div>${selectField('Trọng tâm bổ sung','focus',[['none','Cân đối toàn thân'],['shoulder','Vai'],['legs','Đùi & bắp chân']],p.focus)}<button class="btn btn-primary" type="submit">${I('check','sm')} Lưu thiết lập an toàn</button></form>${v37needsClearance()?'<div class="alert">Bạn trả lời “Có” ít nhất một câu: nên hỏi bác sĩ hoặc chuyên gia vận động trước khi tăng cường độ. Ứng dụng đang đặt giáo án ở mức nhẹ (2 hiệp).</div>':ans?'<p class="form-note">Không có câu trả lời “Có”. Vẫn dừng tập nếu đau ngực, chóng mặt, khó thở bất thường hoặc đau nhói khớp.</p>':'<p class="form-note">Hãy trả lời đủ 7 câu để lưu.</p>'}</section>`}
function v37coverage(plan){const groups=[['Ngực',/Ngực/],['Lưng',/Lưng/],['Vai',/Vai/],['Đùi & mông',/Đùi|mông/],['Bắp chân',/Bắp chân/],['Core',/Core/]],cnt=g=>plan.filter(d=>d.ex.some(t=>g[1].test((V3ex[t]||[])[1]||''))).length;
 return `<div class="vf37-cov">${groups.map(g=>{const c=cnt(g);return `<span class="vf37-chip ${c>=2?'ok':'low'}">${g[0]}: ${c} buổi/tuần</span>`}).join('')}</div><p class="form-note">WHO (2020) khuyến nghị tập tăng cơ ít nhất 2 ngày/tuần cho các nhóm cơ lớn; ACSM khuyến nghị tăng tải dần: khi làm được thêm 1–2 lần ở mục tiêu trong 2 buổi liên tiếp, tăng khoảng 2–10%. Chỉ báo đỏ = nhóm cơ chưa đạt 2 buổi/tuần (nhóm Bắp chân sẽ đạt khi chọn trọng tâm “Đùi & bắp chân”).</p>`}
// ---- Thư viện bài tập mở rộng (video: chỉ mở trang tìm kiếm, không gán ID chưa kiểm chứng) ----
Object.assign(V3ex,{
 'Dumbbell Shoulder Press':[null,'Vai','push','Ngồi tựa lưng, đẩy tạ qua đầu, không ưỡn lưng; dừng nếu đau vai.'],
 'Face Pull':[null,'Vai sau','pull','Kéo dây về mặt, khuỷu cao, bả vai kéo nhẹ về sau.'],
 'Standing Calf Raise':[null,'Bắp chân','squat','Nhón gót hết biên độ, hạ chậm 2–3 giây, dừng ngắn ở đỉnh.'],
 'Leg Extension':[null,'Đùi trước','squat','Chỉnh đệm sát cổ chân, duỗi gối có kiểm soát, không khóa gối.'],
 'Glute Bridge':[null,'Mông & đùi sau','hinge','Chân rộng bằng hông, siết mông ở đỉnh, không ưỡn lưng.']});
const _v3plan=v3plan;
v3plan=function(){let plan=_v3plan();const p=v37prefs(),has=(d,t)=>d.ex.includes(t);
 plan=plan.map(d=>({...d,ex:[...d.ex]}));
 if(p.focus==='shoulder'){plan.forEach((d,i)=>{if(i<2){const k=d.ex.indexOf('Seated Lateral Raise');if(k<0&&!has(d,'Dumbbell Shoulder Press'))d.ex.splice(Math.max(0,d.ex.length-1),0,'Dumbbell Shoulder Press');if(i===0&&!has(d,'Face Pull'))d.ex.splice(Math.max(0,d.ex.length-1),0,'Face Pull')}})}
 if(p.focus==='legs'){plan.forEach((d,i)=>{if(i<2){if(!has(d,'Standing Calf Raise'))d.ex.splice(Math.max(0,d.ex.length-1),0,'Standing Calf Raise');if(i===1&&!has(d,'Leg Extension'))d.ex.splice(Math.max(0,d.ex.length-1),0,'Leg Extension')}})}
 const bad=new Set(p.avoid.flatMap(k=>V37avoid[k]?V37avoid[k][1]:[]));
 plan=plan.map(d=>{const ex=[];for(const t of d.ex){const r=bad.has(t)?V37swap[t]:t;if(r&&!ex.includes(r))ex.push(r)}return {...d,ex,sets:v37needsClearance()?Math.min(d.sets,2):d.sets,cardio:v37needsClearance()?Math.min(d.cardio,15):d.cardio}});
 return plan};
const _v3workouts=v3workouts;
v3workouts=function(){const html=_v3workouts(),at=html.indexOf('<section class="card v3-section">'),plan=v3plan();return at<0?html:html.slice(0,at)+v37safetyCard()+html.slice(at)+`<section class="card v3-section"><div class="section-head"><div><span class="tag">PROGRAM CHECK</span><h3>Độ phủ nhóm cơ trong tuần</h3></div></div>${v37coverage(plan)}</section>`};
workoutsPage=v3workouts;
// ---- Chỉ số năng lượng & protein tham khảo (nam, Mifflin–St Jeor) ----
function v37energy(){const b=v3body(),age=n(state.profile?.age_years),h=n(state.profile?.height_cm);if(!b.w||!h||!age)return '<p class="form-note">Nhập tuổi, chiều cao, cân nặng để xem mức năng lượng và protein tham khảo.</p>';
 const bmr=10*b.w+6.25*h-5*age+5,d=trainingDays(),af=d<=2?1.375:d<=4?1.55:1.725,tdee=bmr*af,mode=v3mode(),adj=mode==='cut'||mode==='v'?-Math.min(500,tdee*.2):mode==='gain'?Math.min(300,tdee*.1):0,p1=1.6*b.w,p2=2.2*b.w;
 return `<div class="vf37-ratios"><div class="vf37-ratio"><span>BMR (Mifflin–St Jeor)</span><strong>${nf(bmr,0)} kcal</strong><small>Ước tính năng lượng khi nghỉ.</small></div><div class="vf37-ratio"><span>Duy trì ~${nf(tdee,0)} kcal</span><strong>${nf(tdee+adj,0)} kcal/ngày</strong><small>${adj<0?'Thâm hụt tối đa 500 kcal hoặc 20%.':adj>0?'Dư nhẹ tối đa 300 kcal hoặc 10%.':'Giữ cân bằng năng lượng.'}</small></div><div class="vf37-ratio"><span>Protein</span><strong>${nf(p1,0)}–${nf(p2,0)} g/ngày</strong><small>1,6–2,2 g/kg khi tập tạ (tổng quan Morton 2018). Bệnh thận: hỏi bác sĩ.</small></div></div><p class="form-note">Ước tính, sai số lớn giữa từng người; theo dõi cân nặng 2–3 tuần rồi chỉnh. Không dùng cho người dưới 18 tuổi, phụ nữ mang thai hoặc người có bệnh chuyển hóa.</p>`}
const _v3wellness=v3wellness;
v3wellness=function(){return _v3wellness()+`<section class="card v3-section"><div class="section-head"><div><span class="tag">ENERGY</span><h3>Năng lượng & protein tham khảo</h3></div></div>${v37energy()}</section>`};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='vf37-prefs')return;e.stopImmediatePropagation();e.preventDefault();const d=values(f),parq=V37parq.map((q,i)=>d['q'+i]===''?null:d['q'+i]==='1');if(parq.includes(null)){toast('Hãy trả lời đủ 7 câu.',true);return}v37setPrefs({parq,avoid:Object.keys(V37avoid).filter(k=>d['avoid_'+k]),focus:d.focus||'none'});state.programDay=1;render();toast('Đã lưu thiết lập an toàn.')},true);

(async function init(){
 if(new URLSearchParams(location.search).get('view')==='otp')state.authTab='otp';
 if(isConfigured&&location.hash.includes('access_token=')){
  const fragment=new URLSearchParams(location.hash.replace(/^#/,''));
  const access=fragment.get('access_token'),refresh=fragment.get('refresh_token');
  if(access&&refresh){sessionSave({access_token:access,refresh_token:refresh,expires_at:Math.floor(Date.now()/1000)+Number(fragment.get('expires_in')||3600)});state.recovery=fragment.get('type')==='recovery';history.replaceState(null,'',location.pathname+location.search)}
 }
 if(isConfigured&&sessionRead()){const ok=await enterLive();if(ok){render();return}}
 render();
})().catch(err=>{console.error('VitalFit initialization failed:',err);const el=document.querySelector('#app');if(el)el.innerHTML='<div class="initial-loading" style="padding:24px;text-align:center;font-size:24px">Không thể mở VitalFit<p>Vui lòng tải lại trang. Nếu vẫn lỗi, mở F12 → Console để kiểm tra.</p><button type="button" class="btn btn-primary" id="vf-reload">Tải lại trang</button></div>';document.querySelector('#vf-reload')?.addEventListener('click',()=>location.reload());});
})();
