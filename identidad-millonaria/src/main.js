import { createClient } from '@supabase/supabase-js';
import './style.css';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key && !key.includes('PEGA_AQUI') ? createClient(url, key) : null;
let playerName = localStorage.getItem('im_player_name') || '';
let roomCode = '';
let roomId = '';
let sessionTimer = null;

const escapeHtml = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = (s='?') => escapeHtml(s.trim().slice(0,2).toUpperCase());

function shell(content) {
  app.innerHTML = `<main class="shell">
    <header class="topbar"><div class="brand-mark">IM</div><div><div class="brand">IDENTIDAD <span>MILLONARIA</span></div><div class="tagline">EL SECRETO ESTÁ ENTRE NOSOTROS</div></div><div class="online-dot"></div></header>
    ${content}
    <footer>IDENTIDAD MILLONARIA <span>·</span> PARTIDAS PRIVADAS EN LÍNEA</footer>
  </main>`;
}
function notice(message, type='info') {
  const el = $('#notice');
  if (el) { el.textContent = message; el.className = 'notice '+type; }
}
function home() {
  shell(`<section class="hero"><div class="eyebrow"><i></i> JUEGO SOCIAL DE DEDUCCIÓN</div><h1>¿QUIÉN ES EL<br><em>MILLONARIO?</em></h1><p>Una identidad secreta. Un grupo de sospechosos. ¿Podrás descubrir quién oculta la fortuna?</p>
  <div class="hero-art"><div class="coin coin-one">$</div><div class="coin coin-two">$</div><div class="vault"><div class="vault-ring"></div><div class="vault-core">M</div></div><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div></div></section>
  <section class="panel"><label for="player-name">TU NOMBRE DE JUGADOR</label><input id="player-name" maxlength="18" placeholder="Escribe tu nombre" value="${escapeHtml(playerName)}" autocomplete="nickname"/>
  <button id="create-room" class="primary">CREAR UNA SALA <span>↗</span></button>
  <div class="or"><span>O ÚNETE A UNA PARTIDA</span></div>
  <div class="join-row"><input id="room-code" maxlength="6" placeholder="CÓDIGO DE SALA" autocapitalize="characters"/><button id="join-room" class="secondary">UNIRME</button></div>
  <div id="notice" class="notice"></div></section>
  <section class="rules"><div><b>03–10</b><small>JUGADORES</small></div><div><b>01</b><small>MILLONARIO SECRETO</small></div><div><b>100%</b><small>DEDUCCIÓN</small></div></section>`);
  $('#create-room').onclick = () => createRoom();
  $('#join-room').onclick = () => joinRoom($('#room-code').value);
  $('#player-name').oninput = e => { playerName=e.target.value.trim(); localStorage.setItem('im_player_name',playerName); };
  $('#room-code').oninput = e => e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  if (!supabase) notice('Falta configurar la clave pública de Supabase para activar las partidas en línea.','warn');
}
async function ensureAuth() {
  if (!supabase) throw new Error('La conexión con Supabase todavía no está configurada.');
  const {data:{session}} = await supabase.auth.getSession();
  if (!session) {
    const {error} = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }
}
function validateName() {
  playerName = $('#player-name')?.value.trim() || playerName;
  if (playerName.length < 2) throw new Error('Escribe un nombre de al menos 2 caracteres.');
  localStorage.setItem('im_player_name',playerName);
}
async function createRoom() {
  try { validateName(); await ensureAuth(); notice('Creando tu sala…');
    const {data,error}=await supabase.rpc('im_create_room',{p_player_name:playerName});
    if(error) throw error;
    roomCode=data.code; roomId=data.room_id; openRoom();
  } catch(e) { notice(e.message,'error'); }
}
async function joinRoom(code) {
  try { validateName(); code=(code||'').trim().toUpperCase();
    if(code.length!==6) throw new Error('El código debe tener 6 caracteres.');
    await ensureAuth(); notice('Buscando la sala…');
    const {data,error}=await supabase.rpc('im_join_room',{p_room_code:code,p_player_name:playerName});
    if(error) throw error;
    roomCode=code; roomId=data.room_id; openRoom();
  } catch(e) { notice(e.message,'error'); }
}
async function getState() {
  const {data,error}=await supabase.rpc('im_get_room_state',{p_room_code:roomCode});
  if(error) throw error;
  return data;
}
function openRoom() {
  clearInterval(sessionTimer);
  renderRoom();
  refreshRoom();
  sessionTimer=setInterval(refreshRoom,2500);
}
async function refreshRoom() {
  try {
    const state=await getState();
    if(!state) throw new Error('La sala ya no está disponible.');
    renderRoom(state);
  } catch(e) { notice(e.message,'error'); clearInterval(sessionTimer); }
}
function renderRoom(state) {
  if(!state) {
    shell('<section class="panel loading"><div class="spinner"></div><p>Conectando con la sala…</p></section>');
    return;
  }
  const players=state.players||[];
  const isHost=state.is_host;
  const started=state.status==='playing';
  const finished=state.status==='finished';
  const me=state.my_role;
  const playerCards=players.map(p=>`<div class="player"><div class="avatar">${initials(p.name)}</div><div class="player-name">${escapeHtml(p.name)} ${p.is_host?'<small>ANFITRIÓN</small>':''}</div><span class="player-state">${p.is_ready?'LISTO':'EN SALA'}</span></div>`).join('');
  let game='';
  if(started) game=`<div class="secret-card"><div class="eyebrow">TU IDENTIDAD SECRETA</div><div class="secret-role">${me==='millionaire'?'MILLONARIO':'INVESTIGADOR'}</div><p>${me==='millionaire'?'Tu fortuna debe permanecer oculta. Responde con inteligencia y evita las sospechas.':'El millonario está entre ustedes. Haz preguntas, analiza respuestas y descubre su identidad.'}</p></div>
    <div class="game-instructions"><b>FASE DE INVESTIGACIÓN</b><p>Hablen entre ustedes y decidan a quién señalar. Cada participante puede emitir un voto.</p></div>
    ${!finished?(state.has_voted?'<div class="waiting">Tu voto quedó registrado. Esperando a los demás…</div>':`<label for="vote-target">¿QUIÉN CREES QUE ES EL MILLONARIO?</label><select id="vote-target" class="vote-select"><option value="">Selecciona un jugador</option>${players.filter(p=>p.id!==state.my_player_id).map(p=>`<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}</select><button id="cast-vote" class="primary full">CONFIRMAR VOTO <span>↗</span></button>`):''}
    <div class="vote-progress">VOTOS REGISTRADOS: ${state.votes_received||0}/${state.players_total||players.length}</div>`;
  if(finished) game=`<div class="secret-card"><div class="eyebrow">IDENTIDAD REVELADA</div><div class="secret-role">${escapeHtml(state.millionaire_name||'')}</div><p>El millonario era ${escapeHtml(state.millionaire_name||'')}.</p></div>`;
  shell(`<section class="room-head"><div class="eyebrow"><i></i> ${finished?'PARTIDA FINALIZADA':started?'PARTIDA EN CURSO':'SALA DE ESPERA'}</div><h2>SALA <em>${roomCode}</em></h2><p>Comparte este código con tus amigos para que se unan.</p><button id="copy-code" class="copy">COPIAR CÓDIGO ⧉</button></section>
    <section class="panel room-panel"><div class="section-head"><h3>JUGADORES</h3><span>${players.length}/10</span></div><div class="player-list">${playerCards}</div>
    ${!started&&!finished?(isHost?'<button id="start-game" class="primary" '+(players.length<3?'disabled':'')+'>INICIAR PARTIDA <span>↗</span></button>':'<div class="waiting"><div class="spinner"></div>Esperando a que el anfitrión inicie…</div>'):game}
    <div id="notice" class="notice"></div><button id="leave-room" class="text-button">SALIR DE LA SALA</button></section>`);
  $('#copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(roomCode);notice('Código copiado.','success')}catch{notice('Tu código es: '+roomCode)}};
  $('#start-game')?.addEventListener('click',startGame);
  $('#leave-room').onclick=()=>{clearInterval(sessionTimer);roomCode='';roomId='';home();};
  $('#cast-vote')?.addEventListener('click',castVote);
}
async function startGame() {
  try {
    const {error}=await supabase.rpc('im_start_game',{p_room_code:roomCode});
    if(error) throw error;
    await refreshRoom();
  } catch(e) { notice(e.message,'error'); }
}
async function castVote() {
  try {
    const target=$('#vote-target')?.value;
    if(!target) throw new Error('Selecciona a un jugador.');
    const {error}=await supabase.rpc('im_cast_vote',{p_room_code:roomCode,p_target_player_id:target});
    if(error) throw error;
    await refreshRoom();
  } catch(e) { notice(e.message,'error'); }
}
home();
