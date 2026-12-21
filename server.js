// Monopoli dei Procioni — server multiplayer (una stanza, max 4 giocatori)
// Zero dipendenze: solo moduli interni di Node (http, fs, path).
// Sincronizzazione: il server tiene lo stato "vero" e lo manda a tutti
// in tempo reale con Server-Sent Events (SSE). Le azioni arrivano via POST.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const INDEX_CANDIDATES = [path.join(__dirname, 'public', 'index.html'), path.join(__dirname, 'index.html')];
const INDEX = INDEX_CANDIDATES.find(f => fs.existsSync(f)) || INDEX_CANDIDATES[0];

// ===== Caselle: identiche alla versione "tavolo da bisca" =====
const spaces = [
  {name:'VIA! Tana dei Procioni',type:'start',icon:'🏁'},
  {name:'Cassonetto del Bar',price:60,rent:2,color:'#8b5a2b'},
  {name:'Probabilità',type:'chance',icon:'❓'},
  {name:'Vicolo degli Avanzi',price:60,rent:4,color:'#8b5a2b'},
  {name:'Tassa Rifiuti',type:'tax',amount:200,icon:'🧾'},
  {name:'Camion dei Rifiuti Sud',price:200,rent:25,color:'#ddd'},
  {name:'Pizzeria Chiusa',price:100,rent:6,color:'#39c5ff'},
  {name:'Imprevisti',type:'chance',icon:'❗'},
  {name:'Mercato Notturno',price:100,rent:6,color:'#39c5ff'},
  {name:'Forno degli Scarti',price:120,rent:8,color:'#39c5ff'},
  {name:'Cane da Guardia',type:'jail',icon:'🔒'},
  {name:'Ristorante Stellato',price:140,rent:10,color:'#ff5fa2'},
  {name:'Centrale del Gas',price:150,rent:20,color:'#ffe14d'},
  {name:'Hotel dei Tappi',price:140,rent:10,color:'#ff5fa2'},
  {name:'Cucina del Quartiere',price:160,rent:12,color:'#ff5fa2'},
  {name:'Camion dei Rifiuti Ovest',price:200,rent:25,color:'#ddd'},
  {name:'Supermercato',price:180,rent:14,color:'#ff8a3d'},
  {name:'Probabilità',type:'chance',icon:'❓'},
  {name:'Panetteria Notturna',price:180,rent:14,color:'#ff8a3d'},
  {name:'Piazza del Mercato',price:200,rent:16,color:'#ff8a3d'},
  {name:'Festa nel Cassonetto',type:'free',icon:'🅿️'},
  {name:'Centro Commerciale',price:220,rent:18,color:'#ff3b30'},
  {name:'Imprevisti',type:'chance',icon:'❗'},
  {name:'Magazzino Alimentare',price:220,rent:18,color:'#ff3b30'},
  {name:'Largo dei Cassonetti',price:240,rent:20,color:'#ff3b30'},
  {name:'Camion dei Rifiuti Nord',price:200,rent:25,color:'#ddd'},
  {name:'Quartiere Verde',price:260,rent:22,color:'#ffe14d'},
  {name:'Viale dei Tappi',price:260,rent:22,color:'#ffe14d'},
  {name:'Acquedotto',price:150,rent:20,color:'#39c5ff'},
  {name:'Piazza del Capo Procione',price:280,rent:24,color:'#ffe14d'},
  {name:'Vai dal Cane!',type:'gojail',icon:'🚨'},
  {name:'Attico sul Tetto',price:300,rent:26,color:'#39ff64'},
  {name:'Corso del Bottino',price:300,rent:26,color:'#39ff64'},
  {name:'Probabilità',type:'chance',icon:'❓'},
  {name:'Largo della Corona',price:320,rent:28,color:'#39ff64'},
  {name:'Camion dei Rifiuti Est',price:200,rent:25,color:'#ddd'},
  {name:'Imprevisti',type:'chance',icon:'❗'},
  {name:'Villa del Capo Procione',price:350,rent:35,color:'#b26bff'},
  {name:'Tassa di Lusso',type:'tax',amount:100,icon:'💎'},
  {name:'Impero dei Rifiuti',price:400,rent:50,color:'#b26bff'}
];
const colorGroups = {};
spaces.forEach((s, i) => {
  if (s.price && s.color) (colorGroups[s.color] = colorGroups[s.color] || []).push(i);
});

// Pedine per posto: 1° rosso (Fabri se entra per primo), poi blu, giallo, verde
const SLOTS = [
  {icon:'🦝', color:'#e53935', label:'Rosso'},
  {icon:'🦊', color:'#1e88e5', label:'Blu'},
  {icon:'🐼', color:'#fdd835', label:'Giallo'},
  {icon:'🐨', color:'#43a047', label:'Verde'}
];

// ===== Stato della stanza =====
let game;
function freshGame(keepPlayers) {
  game = {
    phase: 'lobby',           // 'lobby' | 'playing'
    players: keepPlayers || [], // {name, icon, color, money, at, jail, connected}
    current: 0,
    owners: {},               // indice casella -> indice giocatore
    pendingBuy: null,
    rolled: false,
    doubles: false,
    doublesCount: 0,
    lastDice: [1, 1],
    message: 'In attesa dei giocatori…',
    log: [],                  // dal più recente al più vecchio
    anim: null,               // {seq, player, dice:[a,b], path:[posizioni]} per l'animazione
    animSeq: 0,
    busyUntil: 0              // mentre i dadi/pedina si muovono, niente altre azioni
  };
  game.players.forEach(p => { p.money = 1500; p.at = 0; p.jail = 0; });
}
freshGame();

function log(t) {
  game.log.unshift(t);
  if (game.log.length > 80) game.log.length = 80;
}
function publicState() {
  return {
    phase: game.phase,
    players: game.players,
    current: game.current,
    owners: game.owners,
    pendingBuy: game.pendingBuy,
    rolled: game.rolled,
    doubles: game.doubles,
    lastDice: game.lastDice,
    message: game.message,
    log: game.log,
    anim: game.anim,
    animSeq: game.animSeq,
    busyMs: Math.max(0, game.busyUntil - Date.now())
  };
}

// ===== SSE: connessioni aperte verso i browser =====
const clients = new Set(); // {res, name}
function broadcast() {
  const data = 'data: ' + JSON.stringify(publicState()) + '\n\n';
  for (const c of clients) { try { c.res.write(data); } catch (e) {} }
}
setInterval(() => { // battito per tenere vive le connessioni
  for (const c of clients) { try { c.res.write(': ping\n\n'); } catch (e) {} }
}, 25000);

function findPlayer(name) {
  const n = String(name || '').trim().toLowerCase();
  return game.players.findIndex(p => p.name.toLowerCase() === n);
}
function hasMonopoly(playerIdx, color) {
  const g = colorGroups[color];
  return !!g && g.length >= 2 && g.every(i => game.owners[i] === playerIdx);
}
function pay(from, to, amount, reason) {
  game.players[from].money -= amount;
  if (to !== null) game.players[to].money += amount;
  log(game.players[from].icon + ' ' + game.players[from].name + ' paga ' + amount + ' tappi ' + reason + '.');
}
function chance(p) {
  const cards = [
    ['Hai trovato una pizza intera: +120 tappi.', () => p.money += 120],
    ['Il cane da guardia ti ha visto: -80 tappi.', () => p.money -= 80],
    ['Hai venduto tappi rari: +200 tappi.', () => p.money += 200],
    ['Multa per cassonetto rovesciato: -120 tappi.', () => p.money -= 120],
    ['Compleanno del Capo Procione: +50 tappi.', () => p.money += 50]
  ];
  const c = cards[Math.floor(Math.random() * cards.length)];
  c[1]();
  log(p.icon + ' ' + p.name + ': ' + c[0]);
  return c[0];
}

// Risolve la casella di arrivo (stesse regole della versione locale)
function resolve() {
  const cur = game.current, p = game.players[cur], s = spaces[p.at];
  let msg = p.name + ' è su ' + s.name + '.';
  if (s.price) {
    if (game.owners[p.at] === undefined) {
      game.pendingBuy = p.at;
      msg += p.money >= s.price
        ? ' Puoi comprarlo per ' + s.price + ' tappi.'
        : ' Costa ' + s.price + ' tappi, ma non hai abbastanza fondi!';
    } else if (game.owners[p.at] !== cur) {
      const o = game.owners[p.at], mono = hasMonopoly(o, s.color);
      const rentDue = mono ? s.rent * 2 : s.rent;
      pay(cur, o, rentDue, 'di affitto' + (mono ? ' DOPPIO (monopolio!)' : '') + ' a ' + game.players[o].name);
      msg += ' Affitto' + (mono ? ' doppio' : '') + ' pagato: ' + rentDue + ' tappi.';
    } else msg += ' È già tuo.';
  } else if (s.type === 'tax') {
    pay(cur, null, s.amount, 'di tasse');
    msg += ' Paghi ' + s.amount + ' tappi.';
  } else if (s.type === 'chance') {
    msg += ' ' + chance(p);
  } else if (s.type === 'gojail') {
    p.at = 10; p.jail = 1; game.doubles = false; game.doublesCount = 0;
    msg = 'Il cane da guardia ti ha beccato: vai nella cuccia e salti il prossimo turno.';
    log(p.icon + ' ' + msg);
  } else if (s.type === 'free') {
    p.money += 100;
    msg += ' Festa gratis: +100 tappi.';
  }
  if (p.money < 0) msg += ' ⚠️ Sei sotto zero: il gruppo decide se salvarti o eliminarti.';
  game.message = msg;
}

// ===== Azioni =====
function actJoin(name) {
  name = String(name || '').trim().slice(0, 20);
  if (!name) return {error: 'Scrivi un nome per entrare.'};
  const idx = findPlayer(name);
  if (idx >= 0) { // stesso nome = rientra nel suo posto (refresh / disconnessione)
    game.players[idx].connected = true;
    return {slot: idx, resumed: true};
  }
  if (game.players.length >= 4) return {error: 'La stanza è piena (4 giocatori). Puoi guardare la partita.', spectator: true};
  const slot = game.players.length;
  game.players.push({
    name, icon: SLOTS[slot].icon, color: SLOTS[slot].color,
    money: 1500, at: 0, jail: 0, connected: true
  });
  log(SLOTS[slot].icon + ' ' + name + ' è entrato nella stanza (pedina ' + SLOTS[slot].label.toLowerCase() + ').');
  if (game.phase === 'lobby') {
    game.message = game.players.length < 2
      ? 'In attesa di altri giocatori… (serve almeno un secondo giocatore)'
      : 'Siete in ' + game.players.length + '. ' + game.players[0].name + ' (ospite) può premere "Inizia partita".';
  }
  return {slot, resumed: false};
}

function actStart(name) {
  if (findPlayer(name) !== 0) return {error: 'Solo il primo giocatore entrato (l\'ospite) può iniziare la partita.'};
  if (game.phase === 'playing') return {error: 'La partita è già iniziata.'};
  if (game.players.length < 2) return {error: 'Serve almeno un secondo giocatore per iniziare.'};
  game.phase = 'playing';
  game.current = 0;
  game.log = [];
  log('Partita iniziata: ogni giocatore riceve 1500 tappi.');
  game.message = 'Tocca a ' + game.players[0].name + ': tira i dadi.';
  return {ok: true};
}

function guardTurn(name) {
  if (game.phase !== 'playing') return 'La partita non è ancora iniziata.';
  if (findPlayer(name) !== game.current) return 'Non è il tuo turno: tocca a ' + game.players[game.current].name + '.';
  if (Date.now() < game.busyUntil) return 'Aspetta che i dadi e la pedina finiscano di muoversi…';
  return null;
}

function actRoll(name) {
  const err = guardTurn(name); if (err) return {error: err};
  if (game.rolled) return {error: 'Hai già tirato: compra, non comprare o chiudi il turno.'};
  const cur = game.current, p = game.players[cur];
  if (p.jail) {
    p.jail = 0; game.rolled = true; game.doubles = false; game.doublesCount = 0;
    game.anim = null;
    game.message = p.name + ' è dal cane da guardia e salta questo turno. Premi "Fine turno".';
    log(p.icon + ' ' + p.name + ' salta il turno dal cane da guardia.');
    return {ok: true};
  }
  // I dadi li tira il server: uguali per tutti, niente trucchi
  const a = 1 + Math.floor(Math.random() * 6);
  const b = 1 + Math.floor(Math.random() * 6);
  game.lastDice = [a, b];
  game.rolled = true;
  game.doubles = a === b;
  if (game.doubles) {
    game.doublesCount++;
    if (game.doublesCount >= 3) {
      p.at = 10; p.jail = 1; game.doubles = false; game.doublesCount = 0;
      game.anim = {seq: ++game.animSeq, player: cur, dice: [a, b], path: []};
      game.busyUntil = Date.now() + 1400;
      log(p.icon + ' ' + p.name + ' fa 3 doppi consecutivi! Vai dal cane da guardia.');
      game.message = p.name + ' ha fatto 3 doppi di fila: finisce dal cane da guardia!';
      return {ok: true};
    }
  } else game.doublesCount = 0;

  const path = [];
  for (let step = 0; step < a + b; step++) {
    p.at = (p.at + 1) % spaces.length;
    if (p.at === 0) {
      p.money += 200;
      log(p.icon + ' ' + p.name + ' passa dalla Tana: +200 tappi.');
    }
    path.push(p.at);
  }
  game.anim = {seq: ++game.animSeq, player: cur, dice: [a, b], path};
  // tempo animazione client: dadi ~1,1s + 0,24s a casella
  game.busyUntil = Date.now() + 1150 + path.length * 240 + 150;
  log(p.icon + ' ' + p.name + ' tira ' + (a + b) + (game.doubles ? ' (doppio!)' : '') + ' e arriva su ' + spaces[p.at].name + '.');
  resolve();
  return {ok: true};
}

function actBuy(name) {
  const err = guardTurn(name); if (err) return {error: err};
  if (game.pendingBuy === null) return {error: 'Non c\'è niente da comprare adesso.'};
  const cur = game.current, p = game.players[cur], s = spaces[game.pendingBuy];
  if (p.money < s.price) return {error: 'Non hai abbastanza tappi per comprare ' + s.name + '.'};
  p.money -= s.price;
  game.owners[game.pendingBuy] = cur;
  let extra = '';
  if (s.color && hasMonopoly(cur, s.color)) {
    extra = ' ★ Hai completato il colore! Ora gli affitti di questo gruppo raddoppiano.';
    log('★ ' + p.icon + ' ' + p.name + ' ha completato il monopolio di questo colore!');
  }
  log(p.icon + ' ' + p.name + ' compra ' + s.name + ' per ' + s.price + ' tappi.');
  game.pendingBuy = null;
  game.message = p.name + ' ha comprato ' + s.name + '.' + extra;
  return {ok: true};
}

function actSkip(name) {
  const err = guardTurn(name); if (err) return {error: err};
  if (game.pendingBuy === null) return {error: 'Non c\'è niente da rifiutare adesso.'};
  const p = game.players[game.current], s = spaces[game.pendingBuy];
  log(p.icon + ' ' + p.name + ' non compra ' + s.name + '.');
  game.pendingBuy = null;
  game.message = p.name + ' non compra ' + s.name + '. Ora puoi chiudere il turno.';
  return {ok: true};
}

function actEnd(name) {
  const err = guardTurn(name); if (err) return {error: err};
  if (!game.rolled) return {error: 'Prima tira i dadi.'};
  if (game.pendingBuy !== null) return {error: 'Prima decidi: Compra o Non comprare.'};
  if (game.doubles && game.players[game.current].jail === 0) {
    game.rolled = false; game.doubles = false;
    game.message = game.players[game.current].name + ' ha fatto doppio: tira ancora!';
    return {ok: true};
  }
  game.current = (game.current + 1) % game.players.length;
  game.rolled = false; game.doubles = false; game.doublesCount = 0; game.pendingBuy = null;
  const nxt = game.players[game.current];
  game.message = 'Tocca a ' + nxt.name + (nxt.jail ? ': premi "Salta turno".' : ': tira i dadi.');
  return {ok: true};
}

function actReset(name) { // solo ospite: torna in sala d'attesa con gli stessi giocatori
  if (findPlayer(name) !== 0) return {error: 'Solo l\'ospite può ricominciare la partita.'};
  const keep = game.players;
  freshGame(keep);
  game.message = 'Nuova partita: ' + keep[0].name + ' (ospite) può premere "Inizia partita".';
  log('🔄 L\'ospite ha azzerato la partita.');
  return {ok: true};
}

function actLeave(name) { // solo in sala d'attesa: libera il posto
  if (game.phase !== 'lobby') return {error: 'A partita iniziata non si può uscire: chiudi pure la pagina, il tuo posto resta.'};
  const idx = findPlayer(name);
  if (idx < 0) return {error: 'Non sei nella stanza.'};
  const gone = game.players.splice(idx, 1)[0];
  // riassegna icone/colori in ordine di posto
  game.players.forEach((p, i) => { p.icon = SLOTS[i].icon; p.color = SLOTS[i].color; });
  log(gone.icon + ' ' + gone.name + ' è uscito dalla stanza.');
  return {ok: true};
}

const ACTIONS = {join: actJoin, start: actStart, roll: actRoll, buy: actBuy, skip: actSkip, end: actEnd, reset: actReset, leave: actLeave};

// ===== Server HTTP =====
function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    fs.readFile(INDEX, (err, data) => {
      if (err) { res.writeHead(500); return res.end('index.html mancante'); }
      res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'});
      res.end(data);
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, {'Content-Type': 'text/plain'}); return res.end('ok');
  }
  if (req.method === 'GET' && url.pathname === '/api/state') {
    return sendJSON(res, 200, publicState());
  }
  if (req.method === 'GET' && url.pathname === '/api/events') {
    const name = url.searchParams.get('name') || '';
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write('data: ' + JSON.stringify(publicState()) + '\n\n');
    const client = {res, name};
    clients.add(client);
    const idx = findPlayer(name);
    if (idx >= 0 && !game.players[idx].connected) { game.players[idx].connected = true; broadcast(); }
    req.on('close', () => {
      clients.delete(client);
      const i = findPlayer(name);
      // segna offline solo se non ha altre connessioni aperte
      if (i >= 0 && ![...clients].some(c => c.name.toLowerCase() === name.toLowerCase())) {
        game.players[i].connected = false;
        broadcast();
      }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    const action = url.pathname.slice(5);
    if (!ACTIONS[action]) return sendJSON(res, 404, {error: 'Azione sconosciuta.'});
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      let data = {};
      try { data = JSON.parse(body || '{}'); } catch (e) { return sendJSON(res, 400, {error: 'Dati non validi.'}); }
      const result = ACTIONS[action](data.name);
      if (result.error && !result.spectator) return sendJSON(res, 400, result);
      broadcast();
      sendJSON(res, 200, Object.assign({}, result, {state: publicState()}));
    });
    return;
  }
  res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'});
  res.end('Non trovato');
});

server.listen(PORT, () => console.log('Monopoli dei Procioni multiplayer in ascolto sulla porta ' + PORT));
