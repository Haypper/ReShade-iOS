// ==UserScript==
// @name         H4YZ1N-Better Cloud UNIFIED - Force Old Site + DLSS5 + RHI + GTA
// @namespace    https://www.instagram.com/xzfelipezs
// @version      10.1.0-h4yz1n
// @description  H4YZ1N-Better Cloud UNICO v9.8 — HUD TOP10 com BTR/PL/Ping REAIS via RTC getStats() quando o HUD do Better Cloud nao esta presente (sem dados, continua "—"; sem loop novo) — v9.7 — otimizado para PC/iOS/Android/Xbox Edge/Safari, bugs corrigidos, loops unificados, plataforma detectada — v9.6 — TOP10: perfis por jogo, replay 30s, HUD Ping/FPS/BTR/PL, botoes de toque, painel pelo controle, limite FPS, backup JSON, bateria do controle, teste de servidor, macros — v9.5 — KeyStrokes + ControlStrokes estilo Minecraft (teclado e controle na tela, com toggle) — BTR DESTRAVADO (sem trava de 5 Mb, com toggle para travar de novo) — BAIXO LAG (Veyra/DLSS5/RHI/XPAD/CONTROLE OFF por padrao, fix input lag) — migration/clear + DLSS 5 + RHI D3D11 + GTA V + XPAD + CONTROLE (deadzone/curva/sens) + FIX PL5/JIT1 (BTR destravado por padrao, jitterBuffer 120ms, trava de 5 Mb so como fallback) + GameSir fisico Tarantula Pro (swap fix) + XB-DIRECT/Oberon OFF por padrao + Fix 0x87e10022 (limpeza sem UA velho) + Safari Direct + pipeline Veyra (SR/CAS, NR, FXAA, cor, HDR, FG Lite) + Keeper v1.0 (manter aba viva no Edge do Xbox, com toggle no painel). 1 arquivo so. Funciona em Remote Play e Play na Nuvem. Por H4YZ1N (@xzfelipezs)
// @author       H4YZ1N (@xzfelipezs)
// @homepageURL  https://www.instagram.com/xzfelipezs
// @supportURL   https://www.instagram.com/xzfelipezs
// @copyright    2026 H4YZ1N (@xzfelipezs) — https://www.instagram.com/xzfelipezs
// @license      MIT
// @match        https://play.xbox.com/*
// @match        https://play.xbox.com/
// @match        https://www.xbox.com/*/play*
// @match        https://www.xbox.com/play*
// @match        https://www.xbox.com/*/play/consoles*
// @match        https://www.xbox.com/play/consoles*
// @match        https://www.xbox.com/*/auth/msa?*loggedIn*
// @match        https://xbox.com/*/play*
// @match        https://xbox.com/play*
// @match        https://www.xbox.com/*/play/remoteplay*
// @match        https://www.xbox.com/play/remoteplay*
// @match        https://www.xbox.com/*/remoteplay*
// @match        https://play.xbox.com/remoteplay*
// @match        https://play.xbox.com/play/consoles*
// @run-at       document-start
// @grant        none
// ==/UserScript==
// ============================================================
//  H4YZ1N-Better Cloud — UNIFIED REMOTE + XCLOUD
//  © 2026 H4YZ1N
//  Instagram: https://www.instagram.com/xzfelipezs — @xzfelipezs
//  Todos os direitos reservados. Proibida a redistribuição sem crédito.
//  Base original: Better xCloud por redphx (MIT) — versão unificada / modificada por H4YZ1N
// ============================================================

"use strict";


// ==================== H4YZ1N PLATAFORMA + LOOP COMPARTILHADO v9.7 ====================
// Detecta a plataforma UMA VEZ no inicio e aplica os padroes certos.
// PC: qualidade e FPS. iOS/Safari: bateria e memoria, sem WebGL pesado.
// Android: toque e bateria. Xbox Edge: BAIXO LAG, sem WebGL pesado.
// O usuario pode trocar o perfil na aba PLATAFORMA do painel (sem recarregar).
(function H4YZ1NPlatform(){
  'use strict';
  var ua = (navigator.userAgent || '');
  var plat = (navigator.platform || '');
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (plat === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var isXbox = /Xbox/.test(ua);
  var isEdge = /Edg\//.test(ua);
  var isSafari = /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function auto(){ if (isXbox) return 'xbox'; if (isIOS) return 'ios'; if (isAndroid) return 'android'; if (isSafari) return 'safari'; return 'pc'; }
  var saved = 'auto';
  try { saved = localStorage.getItem('h4yz1n_platform') || 'auto'; } catch (e) {}
  if (['auto','pc','ios','android','xbox','safari'].indexOf(saved) === -1) saved = 'auto';
  var PROFILES = {
    pc:      { label: 'PC',           veyraCap: 1.0,  dprCap: 1.25, jitterMs: 5000,  hudMs: 2000, detectMs: 5000,  gpMs: 50,  fg: true },
    ios:     { label: 'iOS / Safari', veyraCap: 0.6,  dprCap: 1,    jitterMs: 10000, hudMs: 3000, detectMs: 10000, gpMs: 100, fg: false },
    safari:  { label: 'Safari',       veyraCap: 0.75, dprCap: 1,    jitterMs: 10000, hudMs: 3000, detectMs: 10000, gpMs: 100, fg: false },
    android: { label: 'Android',      veyraCap: 0.6,  dprCap: 1,    jitterMs: 10000, hudMs: 3000, detectMs: 10000, gpMs: 100, fg: false },
    xbox:    { label: 'Xbox Edge',    veyraCap: 0.5,  dprCap: 1,    jitterMs: 10000, hudMs: 3000, detectMs: 10000, gpMs: 100, fg: false }
  };
  var prof = saved === 'auto' ? auto() : saved;
  var P = PROFILES[prof] || PROFILES.pc;
  // Xbox: BAIXO LAG ON por padrao (so quando o usuario nunca escolheu — o Edge do Xbox One S nao aguenta WebGL pesado)
  try { if (prof === 'xbox' && localStorage.getItem('h4yz1n_lowlag') === null) localStorage.setItem('h4yz1n_lowlag', '1'); } catch (e) {}
  // Loop de gamepad compartilhado: 1 getGamepads() por tick, cacheado.
  // Antes cada modulo chamava navigator.getGamepads() no seu proprio loop.
  var _pad = null, _padAt = 0;
  function getPad(){
    var now = performance.now();
    if (now - _padAt < P.gpMs) return _pad;
    _padAt = now; _pad = null;
    try {
      var ps = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < ps.length; i++) { if (ps[i] && ps[i].connected) { _pad = ps[i]; break; } }
    } catch (e) { _pad = null; }
    return _pad;
  }
  // Watchdog de boot com teto: tenta injetar a aba ate 45x (90s) e para.
  // Antes cada modulo rodava setInterval(boot, 2000) PARA SEMPRE.
  function bootWatch(fn){
    var tries = 0;
    var id = setInterval(function(){
      tries++;
      try { fn(); } catch (e) {}
      if (tries >= 45) clearInterval(id);
    }, 2000);
    return id;
  }
  window.H4YZ1N_PLATFORM = {
    detected: auto(), profile: prof, label: P.label,
    isIOS: isIOS, isAndroid: isAndroid, isXbox: isXbox, isEdge: isEdge, isSafari: isSafari, isTouch: isTouch,
    veyraCap: P.veyraCap, dprCap: P.dprCap, jitterMs: P.jitterMs, hudMs: P.hudMs,
    detectMs: P.detectMs, gpMs: P.gpMs, fg: P.fg,
    set: function(name){
      try { localStorage.setItem('h4yz1n_platform', name); } catch (e) {}
      var np = name === 'auto' ? auto() : name;
      var nP = PROFILES[np] || PROFILES.pc;
      var self = window.H4YZ1N_PLATFORM;
      self.profile = np; self.label = nP.label;
      self.veyraCap = nP.veyraCap; self.dprCap = nP.dprCap;
      self.jitterMs = nP.jitterMs; self.hudMs = nP.hudMs;
      self.detectMs = nP.detectMs; self.gpMs = nP.gpMs; self.fg = nP.fg;
      try { console.log('[H4YZ1N PLATAFORMA] perfil trocado: ' + nP.label); } catch (e) {}
      return np;
    }
  };
  window.H4YZ1N_GP = { get: getPad };
  window.H4YZ1N_BOOTWATCH = bootWatch;
  try { console.log('%c[H4YZ1N PLATAFORMA]', 'color:#00ff88;font-weight:bold', 'detectado: ' + auto() + ' | perfil: ' + P.label + ' | veyraCap ' + P.veyraCap + ' | jitter ' + P.jitterMs + 'ms'); } catch (e) {}
})();
// ==================== FIM H4YZ1N PLATAFORMA v9.7 ====================

// ==================== H4YZ1N KEEPER v1.0 — INTEGRADO (sem painel proprio) ====================
// Origem: H4YZ1N-Edge-Background-Keeper.user.js v1.0 (Edge do Xbox One S).
// O painel flutuante original do Keeper NAO e criado aqui. O controle fica
// numa aba KEEPER dentro do painel do Better Cloud (#bx-unified-panel).
// Padrao: OFF. So age quando h4yz1n_keeper_enabled = '1'.
// Os listeners abaixo sao instalados uma vez e checam a flag dentro do handler:
// quando OFF eles nao fazem nada, entao nao bloqueiam os handlers do Better
// Cloud / xCloud. Quando ON, bloqueiam visibilitychange/pagehide/beforeunload
// como o Keeper original fazia.
// ==================== FIM KEEPER — BOOTSTRAP ====================
(function H4YZ1NKeeperBootstrap() {
  'use strict';
  if (window.__H4YZ1N_KEEPER_BOOTSTRAPPED__) return;
  window.__H4YZ1N_KEEPER_BOOTSTRAPPED__ = true;
  var KEY = 'h4yz1n_keeper_enabled';
  var enabled = false;
  var spoofed = false;
  var audioCtx = null, wakeLock = null;
  var saveTimer = null; // v9.7: heartbeatTimer removido (ver start/stop)

  function readStored() {
    try {
      var v = localStorage.getItem(KEY);
      return v === '1' || v === 'true';
    } catch (e) { return false; }
  }
  function saveStored(on) {
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }
  function applySpoof() {
    if (spoofed) return;
    try {
      Object.defineProperty(document, 'hidden', { get: function () { return false; }, configurable: true });
      Object.defineProperty(document, 'visibilityState', { get: function () { return 'visible'; }, configurable: true });
      spoofed = true;
    } catch (e) {}
  }
  function removeSpoof() {
    if (!spoofed) return;
    try { delete document.hidden; delete document.visibilityState; spoofed = false; } catch (e) {}
  }
  function updateStatus() {
    try {
      var st = document.getElementById('bx-keeper-status');
      if (st) st.textContent = enabled ? 'ON — tentando manter a aba viva (Wake Lock + audio silencioso)' : 'OFF — Keeper desligado';
      var btn = document.getElementById('bx-keeper-btn');
      if (btn) btn.textContent = enabled ? 'DESATIVAR KEEPER' : 'ATIVAR KEEPER';
      var swEl = document.getElementById('bx-keeper-switch');
      if (swEl) { if (enabled) swEl.classList.add('on'); else swEl.classList.remove('on'); }
    } catch (e) {}
  }
  function pedirWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        navigator.wakeLock.request('screen').then(function (wl) {
          wakeLock = wl;
          try { wakeLock.addEventListener('release', function () { wakeLock = null; }); } catch (e) {}
        }).catch(function () {});
      }
    } catch (e) {}
  }
  function iniciarAudioSilencioso() {
    try {
      if (audioCtx) { if (audioCtx.resume) audioCtx.resume().catch(function () {}); return; }
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      gain.gain.value = 0.0001; // inaudivel, so pra segurar sessao de midia
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      if (audioCtx.resume) audioCtx.resume().catch(function () {});
    } catch (e) {}
  }
  var _lastSaveUrl = '', _lastSaveY = -1;
  function saveState() {
    try {
      // v9.7: antes escrevia 3 chaves a cada 5s mesmo sem mudar nada; agora so grava URL/rolagem quando mudam
      var u = location.href, y = window.scrollY || 0;
      if (u !== _lastSaveUrl) { localStorage.setItem('h4yz1n_last_url', u); _lastSaveUrl = u; }
      if (y !== _lastSaveY) { localStorage.setItem('h4yz1n_scroll', String(y)); _lastSaveY = y; }
      localStorage.setItem('h4yz1n_last_alive', String(Date.now()));
    } catch (e) {}
  }
  function start() {
    if (enabled) { updateStatus(); return; }
    enabled = true;
    window.__H4YZ1N_KEEPER_ENABLED = true;
    saveStored(true);
    applySpoof();
    try { saveState(); } catch (e) {}
    if (saveTimer) clearInterval(saveTimer);
    saveTimer = setInterval(saveState, (window.H4YZ1N_PLATFORM ? window.H4YZ1N_PLATFORM.jitterMs : 5000)); // v9.7: 5s no PC, 10s no iOS/Xbox
    // v9.7: heartbeat de 1s REMOVIDO — document.title = document.title nao fazia nada e acordava o DOM a cada segundo; o Wake Lock ja e renovado no visibilitychange
    pedirWakeLock();
    iniciarAudioSilencioso();
    updateStatus();
    try { console.log('%c[H4YZ1N KEEPER]', 'color:#00ff88;font-weight:bold', 'ON — aba viva'); } catch (e) {}
  }
  function stop() {
    if (!enabled) { updateStatus(); return; }
    enabled = false;
    window.__H4YZ1N_KEEPER_ENABLED = false;
    saveStored(false);
    if (saveTimer) { clearInterval(saveTimer); saveTimer = null; }
    try { if (wakeLock) { var wl = wakeLock; wakeLock = null; wl.release().catch(function () {}); } } catch (e) {}
    try { if (audioCtx && audioCtx.suspend) audioCtx.suspend().catch(function () {}); } catch (e) {}
    removeSpoof();
    updateStatus();
    try { console.log('%c[H4YZ1N KEEPER]', 'color:#00ff88;font-weight:bold', 'OFF'); } catch (e) {}
  }
  function setEnabled(on) { if (on) start(); else stop(); }

  // --- Listeners do Keeper, com flag: OFF = nao fazem nada (nao tocam no Better Cloud) ---
  function onVisibilityKeeper(e) {
    if (!enabled) return;
    try { e.stopImmediatePropagation(); } catch (err) {}
  }
  function onPageHideKeeper(e) {
    if (!enabled) return;
    try { e.preventDefault(); } catch (err) {}
  }
  function onBeforeUnloadKeeper(e) {
    if (!enabled) return;
    try { e.preventDefault(); e.returnValue = ''; } catch (err) {}
    return '';
  }
  function onLoadRestore() {
    if (!enabled) return;
    try {
      var y = parseInt(localStorage.getItem('h4yz1n_scroll') || '0', 10);
      if (y > 0) window.scrollTo(0, y);
    } catch (e) {}
  }
  function onVisibilityWakeLock() {
    if (!enabled) return;
    pedirWakeLock();
  }
  try {
    window.addEventListener('visibilitychange', onVisibilityKeeper, true);
    document.addEventListener('visibilitychange', onVisibilityKeeper, true);
    window.addEventListener('pagehide', onPageHideKeeper, true);
    window.addEventListener('beforeunload', onBeforeUnloadKeeper);
    window.addEventListener('load', onLoadRestore);
    document.addEventListener('visibilitychange', onVisibilityWakeLock);
  } catch (e) {}

  window.__H4YZ1N_KEEPER_ENABLED = false;
  window.H4YZ1N_KEEPER = {
    isEnabled: function () { return enabled; },
    setEnabled: setEnabled,
    start: start,
    stop: stop,
    updateStatus: updateStatus
  };
  // Se ja estava ligado numa sessao anterior, liga de novo o quanto antes (document-start).
  if (readStored()) start();
})();
// ==================== FIM H4YZ1N KEEPER v1.0 — BOOTSTRAP ====================

// ==================== FORÇA OPT-OUT OFICIAL (migration/clear) ====================
(function forceMigrationClear() {
  try {
    var host = location.hostname;
    var path = location.pathname + location.search;

    window.__H4YZ1N_DOMAIN__ = host.indexOf('play.xbox.com') !== -1 ? 'play.xbox.com' : 'xbox.com/play';
    // v9.8.1-domain: roda nos DOIS dominios, sem sair do preview.
    // So forca o site antigo se o usuario ligar: localStorage h4yz1n_force_old_site=1
    var forceOld = false;
    try { forceOld = localStorage.getItem('h4yz1n_force_old_site') === '1'; } catch (e) {}
    if (!forceOld) { console.log('%c[H4YZ1N-Better Cloud]', 'color:#00ff88;font-weight:bold', 'Dominio detectado:', window.__H4YZ1N_DOMAIN__, '- painel ativo aqui mesmo'); return; }
    if (host.indexOf('play.xbox.com') === -1) {
      console.log('%c[H4YZ1N-Better Cloud Migration]', 'color:#00ff88;font-weight:bold', 'Já está no site antigo — OK');
      return;
    }

    // DUAL-MODE: NUNCA interromper Remote Play / launch / stream.
    // Sem isso, abrir o console remoto em play.xbox.com redirecionava para
    // migration/clear no meio da conexão e matava o Remote Play.
    if (path.indexOf('/consoles') !== -1 || path.indexOf('/remoteplay') !== -1 || path.indexOf('/launch/') !== -1) {
      console.log('%c[H4YZ1N-Better Cloud Migration]', 'color:#00ff88;font-weight:bold', 'Remote/Launch detectado — NÃO redireciona (protege o stream)');
      return;
    }

    // Se já está na página de migration/clear, deixa o fluxo normal acontecer
    if (path.indexOf('/migration/clear') !== -1) {
      console.log('%c[H4YZ1N-Better Cloud Migration]', 'color:#00ff88;font-weight:bold', 'Já está em migration/clear — aguardando redirecionamento');
      return;
    }

    // Força o redirecionamento oficial para o site antigo
    var MIGRATION_URL = 'https://play.xbox.com/migration/clear?returnUrl=https://www.xbox.com/play';
    console.log('%c[H4YZ1N-Better Cloud Migration]', 'color:#00ff88;font-weight:bold', 'Forçando opt-out →', MIGRATION_URL);
    location.replace(MIGRATION_URL);
  } catch (e) {
    console.error('[H4YZ1N-Better Cloud Migration] erro', e);
  }
})();
// ==================== FIM FORÇA OPT-OUT ====================

// ==================== H4YZ1N FIX PL / JIT 1 + BTR DESTRAVADO v9.4 - Xbox One ====================
// v9.4: BTR DESTRAVADO por padrao, a pedido do usuario. A trava de 5 Mb da v9.3
// (b=AS:5000 no SDP + maxBitrate 5.000.000) virou fallback: so vale quando o
// toggle "BTR destravado" esta DESLIGADO (localStorage h4yz1n_btr_unlocked='0').
// Destravado, o SDP sai sem b=AS/b=TIAS e o servidor negocia o bitrate livre.
// O jitterBufferTarget de 120ms continua sempre, destravado ou nao.
// PL alto com BTR livre? Desliga o "BTR destravado" e a trava de 5 Mb volta.
(function H4YZ1N_Fix_PL_JIT(){
  try {
    var FIX_BTR_KBPS = 5000; // valor do fallback (trava), em kbps no SDP
    var FIX_BTR_BPS = FIX_BTR_KBPS * 1000;
    var JIT_TARGET_MS = 120;
    var BTR_UNLOCK_KEY = 'h4yz1n_btr_unlocked';
    function btrLocked(){
      // v9.7: antes lia localStorage (IO sincrono) em CADA patch de SDP e em CADA setParameters; agora le a flag em memoria
      try { if (typeof window.__H4YZ1N_BTR_LOCKED === 'boolean') return window.__H4YZ1N_BTR_LOCKED; } catch (e) {}
      try { var v = localStorage.getItem(BTR_UNLOCK_KEY); if (v === null) return false; return v !== '1' && v !== 'true'; } catch (e) { return false; }
    }
    function patchSdp(sdp){
      if (!sdp) return sdp;
      try {
        sdp = sdp.replace(/b=AS:\d+\r?\n/g, '');
        sdp = sdp.replace(/b=TIAS:\d+\r?\n/g, '');
        // v9.4: so injeta b=AS:5000 quando a trava esta ligada (fallback).
        // Destravado, deixa o SDP sem teto: o servidor negocia o BTR livre.
        if (btrLocked()) sdp = sdp.replace(/(m=video[^\r\n]*\r?\n)/g, '$1b=AS:' + FIX_BTR_KBPS + '\r\n');
      } catch(e){}
      return sdp;
    }
    try {
      var _sld = RTCPeerConnection.prototype.setLocalDescription;
      RTCPeerConnection.prototype.setLocalDescription = function(desc){
        try { if (desc && desc.sdp) desc.sdp = patchSdp(desc.sdp); } catch(e){}
        return _sld.apply(this, arguments);
      };
      var _srd = RTCPeerConnection.prototype.setRemoteDescription;
      RTCPeerConnection.prototype.setRemoteDescription = function(desc){
        try { if (desc && desc.sdp) desc.sdp = patchSdp(desc.sdp); } catch(e){}
        return _srd.apply(this, arguments);
      };
    } catch(e){}
    try {
      var _setParams = RTCRtpSender.prototype.setParameters;
      RTCRtpSender.prototype.setParameters = function(params){
        try {
          if (params && params.encodings) {
            params.encodings.forEach(function(enc){
              // v9.4: teto de maxBitrate so quando a trava esta ligada (fallback).
              if (btrLocked() && (!enc.maxBitrate || enc.maxBitrate > FIX_BTR_BPS)) enc.maxBitrate = FIX_BTR_BPS;
              if (!enc.maxFramerate) enc.maxFramerate = 60;
            });
          }
        } catch(e){}
        return _setParams.apply(this, arguments);
      };
    } catch(e){}
    // v9.3 jitterBufferTarget REAL: o setInterval de 5s era VAZIO — o jitter
    // nunca era aplicado de verdade. Agora rastreia as RTCPeerConnections
    // criadas depois do script e aplica jitterBufferTarget=120ms nos
    // receivers. O teto de 5Mb nos senders so e reaplicado quando a trava
    // esta ligada (fallback v9.4); destravado, so o jitter e aplicado.
    var _pcs = [];
    var _jitterApplied = new WeakSet(); // v9.7: receivers que ja receberam 120ms nao sao reescritos a cada 5s
    var _lastJitterAt = 0;
    try {
      var _OrigPC = window.RTCPeerConnection;
      if (_OrigPC && !_OrigPC._h4yz1nTracked) {
        var TrackedPC = function () { var pc = new _OrigPC(arguments[0], arguments[1]); _pcs.push(pc); return pc; };
        TrackedPC.prototype = _OrigPC.prototype;
        TrackedPC._h4yz1nTracked = true;
        window.RTCPeerConnection = TrackedPC;
      }
    } catch (e) {}
    function applyJitter() {
      try {
        // v9.7: throttle por plataforma (5s PC / 10s iOS-Xbox) e poda de PCs fechados — _pcs crescia sem fim (vazamento)
        var _now = Date.now(); var _jm = (window.H4YZ1N_PLATFORM ? window.H4YZ1N_PLATFORM.jitterMs : 5000); if (_now - _lastJitterAt < _jm) return; _lastJitterAt = _now;
        _pcs = _pcs.filter(function (pc) { try { return pc && pc.connectionState !== 'closed' && pc.connectionState !== 'failed'; } catch (e) { return true; } });
        _pcs.forEach(function (pc) {
          try {
            var recs = pc.getReceivers ? pc.getReceivers() : [];
            recs.forEach(function (r) { try { if ('jitterBufferTarget' in r && !_jitterApplied.has(r)) { r.jitterBufferTarget = JIT_TARGET_MS; _jitterApplied.add(r); } } catch (e2) {} });
            // v9.4: teto de 5Mb nos senders so quando a trava esta ligada.
            if (!btrLocked()) return;
            var sends = pc.getSenders ? pc.getSenders() : [];
            sends.forEach(function (snd) {
              try {
                var pr = snd.getParameters ? snd.getParameters() : null;
                if (pr && pr.encodings) {
                  var changed = false;
                  pr.encodings.forEach(function (enc) { if (enc.maxBitrate && enc.maxBitrate > FIX_BTR_BPS) { enc.maxBitrate = FIX_BTR_BPS; changed = true; } });
                  if (changed && snd.setParameters) snd.setParameters(pr).catch(function () {});
                }
              } catch (e2) {}
            });
          } catch (e2) {}
        });
      } catch (e) {}
    }
    setInterval(applyJitter, 5000);
    setTimeout(applyJitter, 2000);
    console.log('%c[H4YZ1N FIX PL/JIT]', 'color:#00ff88;font-weight:bold', (btrLocked() ? 'BTR travado em 5 Mb/s (fallback)' : 'BTR DESTRAVADO (livre)') + ' | jitterBuffer 120ms | RHI recomendado: D3D11 (WebCodecs)');
    window.H4YZ1N_FIX_PL = { btrKbps: FIX_BTR_KBPS, jitterTargetMs: JIT_TARGET_MS, applyJitter: applyJitter, isLocked: btrLocked, isUnlocked: function () { return !btrLocked(); }, getPCs: function () { try { return _pcs.filter(function (pc) { try { return pc && pc.connectionState !== 'closed' && pc.connectionState !== 'failed'; } catch (e) { return true; } }); } catch (e) { return []; } } }; // v9.8: HUD TOP10 le getStats() destas PCs ja existentes
  } catch(e){ console.error('[H4YZ1N FIX PL]', e); }
})();
// ==================== FIM FIX PL / JIT 1 + BTR DESTRAVADO v9.4 ====================
// ==================== H4YZ1N BTR DESTRAVADO v9.4.0 ====================
// Toggle do BTR, salvo em localStorage. Ligado (padrao) = BTR livre, sem
// trava de 5 Mb. Desligado = volta a travar em 5 Mb (fallback da v9.3).
// A trava so vale para novas negociacoes SDP; o stream atual precisa
// renegociar (trocar de jogo / reentrar) para o teto mudar de verdade.
(function H4YZ1N_BTR() {
  'use strict';
  var KEY = 'h4yz1n_btr_unlocked';
  function read() { try { var v = localStorage.getItem(KEY); if (v === null) return true; return v === '1' || v === 'true'; } catch (e) { return true; } }
  function save(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} }
  function syncUI(on) {
    try { var sw = document.getElementById('sw-bitrate'); if (sw) { if (on) sw.classList.add('on'); else sw.classList.remove('on'); } } catch (e) {}
    try { var st = document.getElementById('bx-btr-status'); if (st) st.textContent = on ? 'BTR destravado (livre) — sem teto de 5 Mb.' : 'BTR travado em 5 Mb (fallback).'; } catch (e) {}
  }
  window.H4YZ1N_BTR = {
    unlocked: read(),
    isUnlocked: function () { return !!window.H4YZ1N_BTR.unlocked; },
    isLocked: function () { return !window.H4YZ1N_BTR.unlocked; },
    syncUI: syncUI,
    set: function (on) {
      on = !!on;
      window.H4YZ1N_BTR.unlocked = on; save(on); try { window.__H4YZ1N_BTR_LOCKED = !on; } catch (e) {} syncUI(on);
      try { if (window.H4YZ1N_FIX_PL && window.H4YZ1N_FIX_PL.applyJitter) window.H4YZ1N_FIX_PL.applyJitter(); } catch (e) {}
      return on;
    }
  };
  window.H4YZ1N_BTR_SET = function (on) { return window.H4YZ1N_BTR.set(on); };
})();
// ==================== FIM H4YZ1N BTR DESTRAVADO v9.4.0 ====================
// ==================== H4YZ1N BAIXO LAG v9.4.0 ====================
// Foto do usuario: PING 5 | FPS 30 | BTR 0.5 Mbps | DT 5.7ms | PL 5226 (7.1%)
// Causa encontrada: o patch de bitrate do painel (BXDual §4) injetava
// b=AS:30000 (30 Mbps) POR CIMA do fix PL5 (b=AS:5000). O servidor tentava
// 30 Mb, o link do Xbox One nao aguentava, PL subia p/ 7.1% e o servidor
// derrubava o BTR p/ 0.5 Mbps. Alem disso Veyra (WebGL por frame), DLSS5
// (filtro CSS por frame), XPAD + CONTROLE (2 patches em getGamepads, com
// suavizacao que atrasa o eixo) rodavam juntos por padrao.
// v9.4: BAIXO LAG ligado = tudo pesado OFF. O BTR NAO e mais travado pelo
// BAIXO LAG: com o BTR destravado (padrao), o bitrate fica livre mesmo com
// BAIXO LAG ON. Desligar o BAIXO LAG nao liga nada sozinho: cada recurso
// volta so pelo seu toggle.
// Ligar Veyra / DLSS5 / XPAD / CONTROLE na mao desliga o BAIXO LAG.
(function H4YZ1NLowLag() {
  'use strict';
  var KEY = 'h4yz1n_lowlag';
  function read() { try { var v = localStorage.getItem(KEY); if (v === null) return true; return v === '1' || v === 'true'; } catch (e) { return true; } }
  function save(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} }
  function syncUI(on) {
    try { var sw = document.getElementById('bx-lowlag-switch'); if (sw) { if (on) sw.classList.add('on'); else sw.classList.remove('on'); } } catch (e) {}
    try { var st = document.getElementById('bx-lowlag-status'); if (st) st.textContent = on ? 'ON — Veyra, DLSS5, RHI, XPAD e CONTROLE desligados. BTR destravado (livre).' : 'OFF — recursos pesados podem ser ligados um por um nos seus toggles.'; } catch (e) {}
  }
  window.H4YZ1N_LOWLAG = {
    enabled: read(),
    isOn: function () { return !!window.H4YZ1N_LOWLAG.enabled; },
    set: function (on) {
      on = !!on;
      window.H4YZ1N_LOWLAG.enabled = on; save(on); syncUI(on);
      if (on) {
        try { if (window.BX_VEYRA && window.BX_VEYRA.state) { window.BX_VEYRA.state.enabled = false; window.BX_VEYRA.save(); } } catch (e) {}
        try { var c = document.getElementById('bx-veyra-canvas'); if (c) c.style.display = 'none'; } catch (e) {}
        try { if (window.__H4YZ1N_DUAL_SET_LOWLAG) window.__H4YZ1N_DUAL_SET_LOWLAG(true); } catch (e) {}
        try { if (window.H4YZ1N_CONTROLE) window.H4YZ1N_CONTROLE.set('enabled', false); } catch (e) {}
        try {
          document.querySelectorAll('video,canvas').forEach(function (el) {
            if (el.id === 'bx-veyra-canvas') return;
            el.style.filter = ''; el.style.willChange = ''; el.style.imageRendering = 'auto'; el.style.transform = '';
          });
        } catch (e) {}
      }
      return on;
    }
  };
  window.H4YZ1N_LOWLAG_SET = function (on) { return window.H4YZ1N_LOWLAG.set(on); };
})();
// ==================== FIM H4YZ1N BAIXO LAG v9.4.0 ====================



// ==================== H4YZ1N UNICO v9 - ADICIONAIS SEGUROS ====================
// O que foi MERGIDO e o que NAO foi (revisado):
// MERGIDO: v8 CONTROLE + FIX PL5/JIT1 + GameSir fisico (swap fix, sem override) + XB-DIRECT/Oberon OFF + Fix 0x87e10022 (limpeza)
// NAO MERGIDO verbatim (quebraria o xCloud):
//  - Xbox Nativo UA IE10 (MSIE 10 / Trident) -> xbox.com/play bloqueia navegador velho, quebra stream. NAO usado.
//  - Fix 0x87e10022 UA Edge 18 / Chrome 64 -> UA de 2018, xCloud exige Edge moderno. NAO usado. O fix certo e limpeza abaixo.
//  - Oberon AUTO com IPs da sua rede hardcoded + bug "settings usado antes de let settings" -> ReferenceError. NAO usado. Aqui IP e vazio e o usuario digita.
//  - XB-DIRECT + XB-Controller com override de navigator.getGamepads duplicado -> 3 overrides brigam e XPAD para. NAO usado. Aqui nao faz override.

(function H4YZ1N_Unico_Extras(){
  try {
    if (window.__H4YZ1N_UNICO_EXTRAS__) return;
    window.__H4YZ1N_UNICO_EXTRAS__ = true;

    // ---------- A) GameSir fisico Tarantula Pro - SEM override de getGamepads ----------
    // O XPAD ja faz o gamepad virtual. Aqui so corrige o fisico: se vier como Switch Pro (A/B e X/Y trocados),
    // o usuario liga swap no console ou via localStorage h4yz1n_gamesir_swap = {"ab":1,"xy":1}
    // Nao mexe em navigator.getGamepads, so expoe leitura corrigida p/ debug.
    window.H4YZ1N_GameSir = {
      read: function(){
        try {
          var list = (navigator.getGamepads ? navigator.getGamepads() : []) || [];
          var gp = null;
          for (var i=0;i<list.length;i++){ if (list[i] && list[i].connected){ gp = list[i]; break; } }
          if (!gp) return null;
          var cfg = { ab:0, xy:0 };
          try { var s = JSON.parse(localStorage.getItem('h4yz1n_gamesir_swap') || '{}'); if (s.ab) cfg.ab=1; if (s.xy) cfg.xy=1; } catch(e){}
          var b = gp.buttons || [];
          function press(idx){ if (!b[idx]) return 0; var v = (typeof b[idx].value==='number'? b[idx].value : (b[idx].pressed?1:0)); return v>0.35?1:0; }
          var out = { a:press(0), b:press(1), x:press(2), y:press(3), lb:press(4), rb:press(5), lt:b[6]?b[6].value||0:0, rt:b[7]?b[7].value||0:0, view:press(8), menu:press(9), ls:press(10), rs:press(11), up:press(12), down:press(13), left:press(14), right:press(15) };
          if (cfg.ab){ var t=out.a; out.a=out.b; out.b=t; }
          if (cfg.xy){ var t2=out.x; out.x=out.y; out.y=t2; }
          return { id: gp.id || '', axes: gp.axes || [0,0,0,0], btn: out, swap: cfg };
        } catch(e){ return null; }
      },
      setSwap: function(ab, xy){
        try { localStorage.setItem('h4yz1n_gamesir_swap', JSON.stringify({ab: ab?1:0, xy: xy?1:0})); return true; } catch(e){ return false; }
      }
    };

    // ---------- B) XB-DIRECT (Dev Mode) + Oberon/Bridge - DESLIGADO POR PADRAO ----------
    // So liga se o usuario chamar window.H4YZ1N_XBDirect.connect(ip) ou window.H4YZ1N_Oberon.connect(ip, porta)
    // Nao conecta sozinho, nao usa IP hardcoded, nao roda em xbox.com/play sem o usuario pedir.
    // XB-DIRECT precisa Xbox em MODO DEV (Device Portal /ext/remoteinput). Em Retail (jogo de loja) nao funciona - use Remote Play / xCloud normal.
    window.H4YZ1N_XBDirect = {
      ws: null,
      connect: function(xboxIp){
        try {
          if (!xboxIp) { console.warn('[H4YZ1N XB-DIRECT] Passe o IP: H4YZ1N_XBDirect.connect("192.168.1.XX")'); return false; }
          // Corrige erro comum 192.165 -> 192.168
          xboxIp = String(xboxIp).trim().replace(/^192\.165\./, '192.168.');
          if (this.ws){ try{ this.ws.close(); }catch(e){} }
          var url = 'wss://' + xboxIp + ':11443/ext/remoteinput';
          console.log('[H4YZ1N XB-DIRECT] Conectando ' + url + ' - aceite o certificado do Device Portal 1x no Safari antes.');
          var ws = new WebSocket(url);
          ws.binaryType = 'arraybuffer';
          this.ws = ws;
          var self = this;
          ws.onopen = function(){ console.log('[H4YZ1N XB-DIRECT] Conectado. Sticks viram digital (sem analogico real) nessa API.'); };
          ws.onclose = function(){ console.log('[H4YZ1N XB-DIRECT] Desconectado.'); };
          ws.onerror = function(){ console.warn('[H4YZ1N XB-DIRECT] Falhou. Confira: Xbox em Modo Dev? IP certo? Certificado aceito?'); };
          // Envia tecla: [0x01, codigo, 0x01=apertou / 0x00=soltou]
          this.sendKey = function(code, down){
            try { if (self.ws && self.ws.readyState===1) self.ws.send(new Uint8Array([0x01, code, down?0x01:0x00])); } catch(e){}
          };
          return true;
        } catch(e){ console.error('[H4YZ1N XB-DIRECT]', e); return false; }
      },
      disconnect: function(){ try{ if (this.ws) this.ws.close(); this.ws=null; }catch(e){} }
    };
    // Oberon / Bridge Python (H4YZ1N-XB-Bridge.py) - tambem OFF, IP vazio, porta vazia
    window.H4YZ1N_Oberon = {
      ws: null,
      connect: function(ip, port){
        try {
          if (!ip || !port){ console.warn('[H4YZ1N Oberon] Passe IP e porta: H4YZ1N_Oberon.connect("192.168.1.XX", 8765)'); return false; }
          ip = String(ip).trim().replace(/^192\.165\./, '192.168.');
          var url = 'ws://' + ip + ':' + port;
          console.log('[H4YZ1N Oberon] Conectando ' + url);
          var ws = new WebSocket(url);
          this.ws = ws;
          ws.onopen = function(){ console.log('[H4YZ1N Oberon] Conectado na bridge.'); };
          ws.onclose = function(){ console.log('[H4YZ1N Oberon] Desconectado.'); };
          ws.onerror = function(){ console.warn('[H4YZ1N Oberon] Falhou. A bridge Python esta rodando no PC? IP/porta certos?'); };
          return true;
        } catch(e){ console.error('[H4YZ1N Oberon]', e); return false; }
      },
      send: function(obj){ try{ if (this.ws && this.ws.readyState===1) this.ws.send(JSON.stringify(obj)); }catch(e){} },
      disconnect: function(){ try{ if (this.ws) this.ws.close(); this.ws=null; }catch(e){} }
    };

    // ---------- C) Fix 0x87e10022 - Remota Travada - SEM UA velho ----------
    // 0x87e10022 = sessao remota travada / token velho. O fix e limpar sessao e voltar via migration/clear, nao trocar UA.
    window.H4YZ1N_Fix87e = function(){
      try {
        // Nao apaga login: so limpa chaves de sessao remota / stream
        try {
          var toRemove = [];
          for (var i=0;i<sessionStorage.length;i++){ var k = sessionStorage.key(i); if (k) toRemove.push(k); }
          toRemove.forEach(function(k){ try{ sessionStorage.removeItem(k); }catch(e){} });
        } catch(e){}
        try { localStorage.removeItem('h4yz1n_xbox_remote_stuck'); } catch(e){}
        console.log('[H4YZ1N Fix 0x87e10022] Sessao limpa. Indo p/ migration/clear...');
        location.href = 'https://play.xbox.com/migration/clear?returnUrl=xbox.com/play';
      } catch(e){ console.error('[H4YZ1N Fix 0x87e10022]', e); }
    };
    console.log('%c[H4YZ1N UNICO v9]', 'color:#a78bfa;font-weight:bold', 'Extras carregados: GameSir fisico (sem override) | XB-DIRECT/Oberon OFF | Fix 0x87e10022 via H4YZ1N_Fix87e() | SEM UA IE10/Edge18');
  } catch(e){ console.error('[H4YZ1N UNICO Extras]', e); }
})();
// ==================== FIM H4YZ1N UNICO v9 - ADICIONAIS SEGUROS ====================


// @grant        none
// ==/UserScript==

"use strict";

// ==================== H4YZ1N-Better Cloud SAFARI DIRECT - RODA DIRETO NO SAFARI SEM "ADICIONAR À TELA INICIAL" ====================
(function BxSafariDirect(){
  try {
    try { Object.defineProperty(window.navigator, 'standalone', { value: true, configurable: true, writable: true }); } catch(e){}
    try { Object.defineProperty(Navigator.prototype, 'standalone', { get: function(){ return true; }, configurable: true }); } catch(e){}
    var _origMatchMedia = window.matchMedia ? window.matchMedia.bind(window) : null;
    if (_origMatchMedia) {
      window.matchMedia = function(query){
        try {
          var q = String(query || '').toLowerCase();
          if (q.indexOf('display-mode') !== -1 && (q.indexOf('standalone') !== -1 || q.indexOf('fullscreen') !== -1 || q.indexOf('minimal-ui') !== -1)) {
            return { matches: true, media: query, onchange: null,
              addListener: function(cb){ try{ cb && cb({ matches: true, media: query }); }catch(_){} },
              removeListener: function(){}, addEventListener: function(){}, removeEventListener: function(){}, dispatchEvent: function(){ return false; } };
          }
        } catch(e){}
        return _origMatchMedia(query);
      };
    }
    function addMeta(name, content){
      try {
        if (document.querySelector('meta[name="' + name + '"]')) return;
        var m = document.createElement('meta'); m.setAttribute('name', name); m.setAttribute('content', content);
        (document.head || document.documentElement).appendChild(m);
      } catch(e){}
    }
    function injectMetas(){
      addMeta('apple-mobile-web-app-capable', 'yes');
      addMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
      addMeta('apple-mobile-web-app-title', 'Xbox Cloud Gaming');
      addMeta('mobile-web-app-capable', 'yes');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectMetas); else injectMetas();
    var _metaTimer = setInterval(function(){ if (document.head){ injectMetas(); clearInterval(_metaTimer); } }, 500);
    setTimeout(injectMetas, 2000);
    // Fecha a trava "Adicionar à Tela Inicial" - MAS NUNCA na página de launch / consoles,
    // lá o overlay é a tela de "Conectando / Preparando" e NÃO pode ser clicado nem escondido.
    var _isLaunchOrConsoles = location.pathname.indexOf('/consoles') !== -1 || location.pathname.indexOf('/launch/') !== -1 || location.pathname.indexOf('/remoteplay') !== -1;
    var GATE_TEXTS = ['adicionar à tela inicial','adicionar a tela inicial','add to home screen','add to homescreen','adicione o xbox','instale o aplicativo','install the app'];
    var CONTINUE_TEXTS = ['continuar no navegador','continue in browser','jogar no navegador','play in browser','continuar','continue','pular','skip','fechar','close','agora não','not now','talvez depois','maybe later'];
    function norm(s){ return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function findContinueBtn(root){
      var btns = (root || document).querySelectorAll('button, a, [role="button"], [role="link"]');
      for (var i = 0; i < btns.length; i++){
        var t = norm(btns[i].textContent || btns[i].getAttribute('aria-label') || '');
        for (var j = 0; j < CONTINUE_TEXTS.length; j++){ if (t.indexOf(norm(CONTINUE_TEXTS[j])) !== -1) return btns[i]; }
      }
      return null;
    }
    function tryDismissGate(){
      if (_isLaunchOrConsoles) return;
      try {
        var bodyText = norm(document.body ? document.body.innerText : '');
        var hasGate = false;
        for (var i = 0; i < GATE_TEXTS.length; i++){ if (bodyText.indexOf(norm(GATE_TEXTS[i])) !== -1){ hasGate = true; break; } }
        if (!hasGate) return;
        var btn = findContinueBtn(document);
        if (btn){ try { btn.click(); window.__H4YZ1N_GATE_DONE = true; console.log('[H4YZ1N-Better Cloud SafariDirect] Clicou em continuar no navegador'); return; } catch(e){} }
      } catch(e){}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ tryDismissGate(); });
    var _gateTries = 0, _gateTimer = setInterval(function(){ _gateTries++; tryDismissGate(); if (window.__H4YZ1N_GATE_DONE || _gateTries >= 30) clearInterval(_gateTimer); }, 2000); // v9.7: antes varria o DOM (innerText + botoes) a cada 1s PARA SEMPRE; agora 30 tentativas (60s) e para
    function goFullscreen(){
      try {
        var el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().catch(function(){});
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } catch(e){}
    }
    document.addEventListener('touchend', function(){ goFullscreen(); }, { once: true, passive: true });
    console.log('[H4YZ1N-Better Cloud SafariDirect] Ativo - Safari fingindo que é app da Tela Inicial');
  } catch(e){ console.log('[H4YZ1N-Better Cloud SafariDirect] erro', e); }
})();
// ==================== FIM H4YZ1N-Better Cloud SAFARI DIRECT ====================


class BxLogger {static info = (tag, ...args) => BX_FLAGS.Debug && BxLogger.log("#008746", tag, ...args);static warning = (tag, ...args) => BX_FLAGS.Debug && BxLogger.log("#c1a404", tag, ...args);static error = (tag, ...args) => BxLogger.log("#c10404", tag, ...args);static log(color, tag, ...args) {console.log("%c[H4YZ1N-Better Cloud]", `color:${color};font-weight:bold;`, tag, "//", ...args);}}
window.BxLogger = BxLogger;
/* ADDITIONAL CODE */
var DEFAULT_FLAGS = {Debug: !1,CheckForUpdate: !0,EnableXcloudLogging: !1,SafariWorkaround: !0,EnableWebGPURenderer: !1,ForceNativeMkbTitles: [],FeatureGates: null,DeviceInfo: {deviceType: "unknown"}}, BX_FLAGS = Object.assign(DEFAULT_FLAGS, window.BX_FLAGS || {});
try {delete window.BX_FLAGS;} catch (e) {}
if (!BX_FLAGS.DeviceInfo.userAgent) BX_FLAGS.DeviceInfo.userAgent = window.navigator.userAgent;
BxLogger.info("BxFlags", BX_FLAGS);
var NATIVE_FETCH = window.fetch;
var ALL_PREFS = {global: ["audio.mic.onPlaying","audio.volume.booster.enabled","block.features","block.tracking","gameBar.position","game.fortnite.forceConsole","loadingScreen.gameArt.show","loadingScreen.rocket","loadingScreen.waitTime.show","mkb.enabled","mkb.cursor.hideIdle","nativeMkb.forcedGames","nativeMkb.mode","xhome.video.resolution","xhome.ipv6.prefer","screenshot.applyFilters","server.bypassRestriction","server.ipv6.prefer","server.region","stream.video.codecProfile","stream.video.combineAudio","stream.video.maxBitrate","stream.locale","stream.video.resolution","stream.video.preventResolutionDrops","touchController.autoOff","touchController.opacity.default","touchController.mode","touchController.style.custom","touchController.style.standard","ui.controllerFriendly","ui.controllerStatus.show","ui.feedbackDialog.disabled","ui.gameCard.waitTime.show","ui.hideSections","ui.systemMenu.hideHandle","ui.imageQuality","ui.layout","ui.reduceAnimations","ui.hideScrollbar","ui.streamMenu.simplify","ui.splashVideo.skip","ui.theme","version.current","version.lastCheck","version.latest","bx.locale","userAgent.profile"],stream: ["audio.volume","controller.pollingRate","controller.settings","deviceVibration.intensity","deviceVibration.mode","keyboardShortcuts.preset.inGameId","localCoOp.enabled","mkb.p1.preset.mappingId","mkb.p1.slot","mkb.p2.preset.mappingId","mkb.p2.slot","nativeMkb.scroll.sensitivityX","nativeMkb.scroll.sensitivityY","stats.colors","stats.items","stats.opacity.all","stats.opacity.background","stats.position","stats.quickGlance.enabled","stats.showWhenPlaying","stats.textSize","video.brightness","video.contrast","video.maxFps","video.player.type","video.position","video.player.powerPreference","video.processing","video.processing.mode","video.ratio","video.saturation","video.processing.sharpness"]};
var SMART_TV_UNIQUE_ID = "FC4A1DA2-711C-4E9C-BC7F-047AF8A672EA", CHROMIUM_VERSION = "140.0.3485.54";
if (!!window.chrome || window.navigator.userAgent.includes("Chrome")) {let match = window.navigator.userAgent.match(/\s(?:Chrome|Edg)\/([\d\.]+)/);if (match) CHROMIUM_VERSION = match[1];}
class UserAgent {static STORAGE_KEY = "BetterXcloud.UserAgent";static #config;static #isMobile = null;static #isSafari = null;static #isSafariMobile = null;static #USER_AGENTS = {"windows-edge": `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_VERSION} Safari/537.36 Edg/${CHROMIUM_VERSION}`,"macos-safari": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5.2 Safari/605.1.1","smarttv-generic": `${window.navigator.userAgent} Smart-TV`,"smarttv-tizen": `Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) ${CHROMIUM_VERSION}/7.0 TV Safari/537.36 ${SMART_TV_UNIQUE_ID}`,"vr-oculus": window.navigator.userAgent + " OculusBrowser VR"};static init() {if (UserAgent.#config = JSON.parse(window.localStorage.getItem(UserAgent.STORAGE_KEY) || "{}"), !UserAgent.#config.profile) UserAgent.#config.profile = BX_FLAGS.DeviceInfo.deviceType === "android-tv" || BX_FLAGS.DeviceInfo.deviceType === "webos" ? "vr-oculus" : "default";if (!UserAgent.#config.custom) UserAgent.#config.custom = "";UserAgent.spoof();}static updateStorage(profile, custom) {let config = UserAgent.#config;if (config.profile = profile, profile === "custom" && typeof custom < "u") config.custom = custom;window.localStorage.setItem(UserAgent.STORAGE_KEY, JSON.stringify(config));}static getDefault() {return window.navigator.orgUserAgent || window.navigator.userAgent;}static get(profile) {let defaultUserAgent = window.navigator.userAgent;switch (profile) {case "default":return defaultUserAgent;case "custom":return UserAgent.#config.custom || defaultUserAgent;default:return UserAgent.#USER_AGENTS[profile] || defaultUserAgent;}}static isSafari() {if (this.#isSafari !== null) return this.#isSafari;let userAgent = UserAgent.getDefault().toLowerCase(), result = userAgent.includes("safari") && !userAgent.includes("chrom");return this.#isSafari = result, result;}static isSafariMobile() {if (this.#isSafariMobile !== null) return this.#isSafariMobile;let userAgent = UserAgent.getDefault().toLowerCase(), result = this.isSafari() && userAgent.includes("mobile");return this.#isSafariMobile = result, result;}static isMobile() {if (this.#isMobile !== null) return this.#isMobile;let userAgent = UserAgent.getDefault().toLowerCase(), result = /iphone|ipad|android/.test(userAgent);return this.#isMobile = result, result;}static spoof() {let profile = UserAgent.#config.profile;if (profile === "default") return;let newUserAgent = UserAgent.get(profile);if ("userAgentData" in window.navigator) window.navigator.orgUserAgentData = window.navigator.userAgentData, Object.defineProperty(window.navigator, "userAgentData", {});window.navigator.orgUserAgent = window.navigator.userAgent, Object.defineProperty(window.navigator, "userAgent", {value: newUserAgent});}}
var SCRIPT_VERSION = "6.7.12-remoteplay", SCRIPT_VARIANT = "remoteplay", AppInterface = window.AppInterface;
// Force remote-play mode - console streaming has different needs than cloud
UserAgent.init();
var userAgent = window.navigator.userAgent.toLowerCase(), isTv = userAgent.includes("smart-tv") || userAgent.includes("smarttv") || /\baft.*\b/.test(userAgent), isVr = window.navigator.userAgent.includes("VR") && window.navigator.userAgent.includes("OculusBrowser"), browserHasTouchSupport = "ontouchstart" in window || navigator.maxTouchPoints > 0, userAgentHasTouchSupport = !isTv && !isVr && browserHasTouchSupport, STATES = {supportedRegion: !0,serverRegions: {},selectedRegion: {},gsToken: "",isSignedIn: !1,isPlaying: !1,browser: {capabilities: {touch: browserHasTouchSupport,batteryApi: "getBattery" in window.navigator,deviceVibration: !!window.navigator.vibrate,mkb: AppInterface || !UserAgent.getDefault().toLowerCase().match(/(android|iphone|ipad)/),emulatedNativeMkb: !!AppInterface}},userAgent: {isTv,capabilities: {touch: userAgentHasTouchSupport,mkb: AppInterface || !userAgent.match(/(android|iphone|ipad)/)}},currentStream: {},remotePlay: {},pointerServerPort: 9269};
function deepClone(obj) {if (!obj) return {};if ("structuredClone" in window) return structuredClone(obj);return JSON.parse(JSON.stringify(obj));}
var BxEvent;
((BxEvent) => {BxEvent.POPSTATE = "bx-popstate", BxEvent.STREAM_SESSION_READY = "bx-stream-session-ready", BxEvent.CUSTOM_TOUCH_LAYOUTS_LOADED = "bx-custom-touch-layouts-loaded", BxEvent.TOUCH_LAYOUT_MANAGER_READY = "bx-touch-layout-manager-ready", BxEvent.REMOTE_PLAY_READY = "bx-remote-play-ready", BxEvent.REMOTE_PLAY_FAILED = "bx-remote-play-failed", BxEvent.CAPTURE_SCREENSHOT = "bx-capture-screenshot", BxEvent.POINTER_LOCK_REQUESTED = "bx-pointer-lock-requested", BxEvent.POINTER_LOCK_EXITED = "bx-pointer-lock-exited", BxEvent.NAVIGATION_FOCUS_CHANGED = "bx-nav-focus-changed", BxEvent.XCLOUD_GUIDE_MENU_SHOWN = "bx-xcloud-guide-menu-shown", BxEvent.XCLOUD_POLLING_MODE_CHANGED = "bx-xcloud-polling-mode-changed", BxEvent.XCLOUD_RENDERING_COMPONENT = "bx-xcloud-rendering-component", BxEvent.XCLOUD_ROUTER_HISTORY_READY = "bx-xcloud-router-history-ready";function dispatch(target, eventName, data) {if (!target) return;if (!eventName) {alert("BxEvent.dispatch(): eventName is null");return;}let event = new Event(eventName);if (data) for (let key in data)event[key] = data[key];target.dispatchEvent(event), AppInterface && AppInterface.onEvent(eventName), BX_FLAGS.Debug && BxLogger.warning("BxEvent", "dispatch", target, eventName, data);}BxEvent.dispatch = dispatch;})(BxEvent ||= {});
window.BxEvent = BxEvent;
var GamepadKeyName = {0: ["A", "⇓"],1: ["B", "⇒"],2: ["X", "⇐"],3: ["Y", "⇑"],4: ["LB", "↘"],5: ["RB", "↙"],6: ["LT", "↖"],7: ["RT", "↗"],8: ["Select", "⇺"],9: ["Start", "⇻"],16: ["Home", ""],12: ["D-Pad Up", "≻"],13: ["D-Pad Down", "≽"],14: ["D-Pad Left", "≺"],15: ["D-Pad Right", "≼"],10: ["L3", "↺"],100: ["Left Stick Up", "↾"],101: ["Left Stick Down", "⇂"],102: ["Left Stick Left", "↼"],103: ["Left Stick Right", "⇀"],104: ["Left Stick", "⇱"],11: ["R3", "↻"],200: ["Right Stick Up", "↿"],201: ["Right Stick Down", "⇃"],202: ["Right Stick Left", "↽"],203: ["Right Stick Right", "⇁"],204: ["Right Stick", "⇲"],17: ["Screenshot", "⇧"]};
class BxEventBus {listeners = new Map;group;appJsInterfaces;static Script = new BxEventBus("script", {"dialog.shown": "onDialogShown","dialog.dismissed": "onDialogDismissed"});static Stream = new BxEventBus("stream", {"state.loading": "onStreamPlaying","state.playing": "onStreamPlaying","state.stopped": "onStreamStopped"});constructor(group, appJsInterfaces) {this.group = group, this.appJsInterfaces = appJsInterfaces;}on(event, callback) {if (!this.listeners.has(event)) this.listeners.set(event, new Set);this.listeners.get(event).add(callback), BX_FLAGS.Debug && BxLogger.warning("EventBus", "on", event, callback);}once(event, callback) {let wrapper = (...args) => {callback(...args), this.off(event, wrapper);};this.on(event, wrapper);}off(event, callback) {if (BX_FLAGS.Debug && BxLogger.warning("EventBus", "off", event, callback), !callback) {this.listeners.delete(event);return;}let callbacks = this.listeners.get(event);if (!callbacks) return;if (callbacks.delete(callback), callbacks.size === 0) this.listeners.delete(event);}offAll() {this.listeners.clear();}emit(event, payload) {let callbacks = this.listeners.get(event) || [];for (let callback of callbacks)callback(payload);if (AppInterface) try {if (event in this.appJsInterfaces) {let method = this.appJsInterfaces[event];if (method && method in AppInterface) AppInterface[method]();} else AppInterface.onEventBus(this.group + "." + event);} catch (e) {console.log(e);}BX_FLAGS.Debug && BxLogger.warning("EventBus", "emit", `${this.group}.${event}`, payload);}}
window.BxEventBus = BxEventBus;
class GhPagesUtils {static fetchLatestCommit() {NATIVE_FETCH("https://api.github.com/repos/redphx/better-xcloud/branches/gh-pages", {method: "GET",headers: {Accept: "application/vnd.github.v3+json"}}).then((response) => response.json()).then((data) => {let latestCommitHash = data.commit.sha;window.localStorage.setItem("BetterXcloud.GhPages.CommitHash", latestCommitHash);}).catch((error) => {BxLogger.error("GhPagesUtils", "Error fetching the latest commit:", error);});}static getUrl(path) {if (path[0] === "/") alert('`path` must not starts with "/"');let prefix = "https://raw.githubusercontent.com/redphx/better-xcloud", latestCommitHash = window.localStorage.getItem("BetterXcloud.GhPages.CommitHash");if (latestCommitHash) return `${prefix}/${latestCommitHash}/${path}`;else return `${prefix}/refs/heads/gh-pages/${path}`;}static getNativeMkbCustomList(update = !1) {let key = "BetterXcloud.GhPages.ForceNativeMkb";update && NATIVE_FETCH(GhPagesUtils.getUrl("native-mkb/ids.json")).then((response) => response.json()).then((json) => {if (json.$schemaVersion === 1) window.localStorage.setItem(key, JSON.stringify(json)), BxEventBus.Script.emit("list.forcedNativeMkb.updated", {data: json});else window.localStorage.removeItem(key);});let info = JSON.parse(window.localStorage.getItem(key) || "{}");if (info.$schemaVersion !== 1) return window.localStorage.removeItem(key), {};return info.data;}static getTouchControlCustomList() {let key = "BetterXcloud.GhPages.CustomTouchLayouts";return NATIVE_FETCH(GhPagesUtils.getUrl("touch-layouts/ids.json")).then((response) => response.json()).then((json) => {if (Array.isArray(json)) window.localStorage.setItem(key, JSON.stringify(json));}), JSON.parse(window.localStorage.getItem(key) || "[]");}static getLocalCoOpList() {let key = "BetterXcloud.GhPages.LocalCoOp";NATIVE_FETCH(GhPagesUtils.getUrl("local-co-op/ids.json")).then((response) => response.json()).then((json) => {if (json.$schemaVersion === 1) {window.localStorage.setItem(key, JSON.stringify(json));let ids = new Set(Object.keys(json.data));BxEventBus.Script.emit("list.localCoOp.updated", { ids });} else window.localStorage.removeItem(key), BxEventBus.Script.emit("list.localCoOp.updated", { ids: new Set });});let info = JSON.parse(window.localStorage.getItem(key) || "{}");if (info.$schemaVersion !== 1) return window.localStorage.removeItem(key), new Set;return new Set(Object.keys(info.data || {}));}}
var SUPPORTED_LANGUAGES = {"en-US": "English (US)","ca-CA": "Català","cs-CZ": "čeština","da-DK": "dansk","de-DE": "Deutsch","en-ID": "Bahasa Indonesia","es-ES": "español (España)","fr-FR": "français","it-IT": "italiano","ja-JP": "日本語","ko-KR": "한국어","pl-PL": "polski","pt-BR": "português (Brasil)","ru-RU": "русский","th-TH": "ภาษาไทย","tr-TR": "Türkçe","uk-UA": "українська","vi-VN": "Tiếng Việt","zh-CN": "中文(简体)","zh-TW": "中文(繁體)"}, Texts = {achievements: "Achievements",activate: "Activate",activated: "Activated",active: "Active",advanced: "Advanced","all-games": "All games","always-off": "Always off","always-on": "Always on","amd-fidelity-cas": "AMD FidelityFX CAS","app-settings": "App settings",apply: "Apply","aspect-ratio": "Aspect ratio","aspect-ratio-note": "Don't use with native touch games",audio: "Audio",auto: "Auto",availability: "Availability","back-to-home": "Back to home","back-to-home-confirm": "Do you want to go back to the home page (without disconnecting)?","background-opacity": "Background opacity",battery: "Battery","battery-saving": "Battery saving","better-xcloud": "H4YZ1N-Better Cloud","bitrate-audio-maximum": "Maximum audio bitrate","bitrate-video-maximum": "Maximum video bitrate",bottom: "Bottom","bottom-half": "Bottom half","bottom-left": "Bottom-left","bottom-right": "Bottom-right",brazil: "Brazil",brightness: "Brightness","browser-unsupported-feature": "Your browser doesn't support this feature","button-xbox": "Xbox button","bypass-region-restriction": "Bypass region restriction",cancel: "Cancel",center: "Center",chat: "Chat","clarity-boost": "Clarity boost","clarity-boost-mode": "Clarity boost mode","clarity-boost-warning": "These settings don't work when the Clarity Boost mode is ON",clear: "Clear","clear-data": "Clear data","clear-data-confirm": "Do you want to clear all H4YZ1N-Better Cloud settings and data?","clear-data-success": "Data cleared! Refresh the page to apply the changes.",clock: "Clock",close: "Close","close-app": "Close app","combine-audio-video-streams": "Combine audio & video streams","combine-audio-video-streams-summary": "May fix the laggy audio problem","conditional-formatting": "Conditional formatting text color","confirm-delete-preset": "Do you want to delete this preset?","confirm-reload-stream": "Do you want to refresh the stream?",connected: "Connected","console-connect": "Connect","continent-asia": "Asia","continent-australia": "Australia","continent-europe": "Europe","continent-north-america": "North America","continent-south-america": "South America",contrast: "Contrast",controller: "Controller","controller-customization": "Controller customization","controller-customization-input-latency-note": "May slightly increase input latency","controller-friendly-ui": "Controller-friendly UI","controller-shortcuts": "Controller shortcuts","controller-shortcuts-connect-note": "Connect a controller to use this feature","controller-shortcuts-xbox-note": "Button to open the Guide menu","controller-vibration": "Controller vibration",copy: "Copy","create-shortcut": "Shortcut",custom: "Custom","deadzone-counterweight": "Deadzone counterweight",decrease: "Decrease",default: "Default","default-opacity": "Default opacity","default-preset-note": "You can't modify default presets. Create a new one to customize it.",delete: "Delete","detect-controller-button": "Detect controller button",device: "Device","device-unsupported-touch": "Your device doesn't have touch support","device-vibration": "Device vibration","device-vibration-not-using-gamepad": "On when not using gamepad",disable: "Disable","disable-features": "Disable features","disable-home-context-menu": "Disable context menu in Home page","disable-post-stream-feedback-dialog": "Disable post-stream feedback dialog","disable-social-features": "Disable social features","disable-xcloud-analytics": "Disable xCloud analytics",disabled: "Disabled",disconnected: "Disconnected",download: "Download",downloaded: "Downloaded",edit: "Edit","enable-controller-shortcuts": "Enable controller shortcuts","enable-local-co-op-support": "Enable local co-op support","enable-local-co-op-support-note": "Only works with some games","enable-mic-on-startup": "Enable microphone on game launch","enable-mkb": "Emulate controller with Mouse & Keyboard","enable-quick-glance-mode": 'Enable "Quick Glance" mode',"enable-remote-play-feature": 'Enable the "Remote Play" feature',"enable-volume-control": "Enable volume control feature",enabled: "Enabled",experimental: "Experimental",export: "Export",fast: "Fast","force-native-mkb-games": "Force native Mouse & Keyboard for these games","fortnite-allow-stw-mode": 'Allows playing "Save the World" mode on mobile',"fortnite-force-console-version": "Fortnite: force console version","friends-followers": "Friends and followers","game-bar": "Game Bar","getting-consoles-list": "Getting the list of consoles...",guide: "Guide",help: "Help",hide: "Hide","hide-idle-cursor": "Hide mouse cursor on idle","hide-scrollbar": "Hide web page's scrollbar","hide-sections": "Hide sections","hide-system-menu-icon": "Hide System menu's icon","hide-touch-controller": "Hide touch controller","high-performance": "High performance","highest-quality": "Highest quality","highest-quality-note": "Your device may not be powerful enough to use these settings","horizontal-scroll-sensitivity": "Horizontal scroll sensitivity","horizontal-sensitivity": "Horizontal sensitivity","how-to-fix": "How to fix","how-to-improve-app-performance": "How to improve app's performance",ignore: "Ignore","image-quality": "Website's image quality",import: "Import","in-game-controller-customization": "In-game controller customization","in-game-controller-shortcuts": "In-game controller shortcuts","in-game-keyboard-shortcuts": "In-game keyboard shortcuts","in-game-shortcuts": "In-game shortcuts",increase: "Increase","install-android": "H4YZ1N-Better Cloud app for Android",invites: "Invites",japan: "Japan",jitter: "Jitter","keyboard-key": "Keyboard key","keyboard-shortcuts": "Keyboard shortcuts",korea: "Korea",language: "Language",large: "Large",layout: "Layout","left-stick": "Left stick","left-stick-deadzone": "Left stick deadzone","left-trigger-range": "Left trigger range","limit-fps": "Limit FPS","load-failed-message": "Failed to run H4YZ1N-Better Cloud","loading-screen": "Loading screen","local-co-op": "Local co-op","lowest-quality": "Lowest quality",manage: "Manage","map-mouse-to": "Map mouse to","may-not-work-properly": "May not work properly!",menu: "Menu",microphone: "Microphone","mkb-adjust-ingame-settings": "You may also need to adjust the in-game sensitivity & deadzone settings","mkb-click-to-activate": "Click to activate","mkb-disclaimer": "This could be viewed as cheating when playing online","modifiers-note": "To use more than one key, include Ctrl, Alt or Shift in your shortcut. Command key is not allowed.","mouse-and-keyboard": "Mouse & Keyboard","mouse-click": "Mouse click","mouse-wheel": "Mouse wheel",muted: "Muted",name: "Name","native-mkb": "Native Mouse & Keyboard",new: "New","new-version-available": [e => `Version ${e.version} available`,e => `Versió ${e.version} disponible`,e => `Verze ${e.version} dostupná`,,e => `Version ${e.version} verfügbar`,e => `Versi ${e.version} tersedia`,e => `Versión ${e.version} disponible`,e => `Version ${e.version} disponible`,e => `Disponibile la versione ${e.version}`,e => `Ver ${e.version} が利用可能です`,e => `${e.version} 버전 사용가능`,e => `Dostępna jest nowa wersja ${e.version}`,e => `Versão ${e.version} disponível`,e => `Версия ${e.version} доступна`,e => `เวอร์ชัน ${e.version} พร้อมใช้งานแล้ว`,e => `${e.version} sayılı yeni sürüm mevcut`,e => `Доступна версія ${e.version}`,e => `Đã có phiên bản ${e.version}`,e => `版本 ${e.version} 可供更新`,e => `已可更新為 ${e.version} 版`],"no-consoles-found": "No consoles found","no-controllers-connected": "No controllers connected",normal: "Normal",notifications: "Notifications",off: "Off",official: "Official",oled: "OLED",on: "On","only-supports-some-games": "Only supports some games",opacity: "Opacity",other: "Other",performance: "Performance",playing: "Playing",playtime: "Playtime",poland: "Poland","polling-rate": "Polling rate",position: "Position","powered-off": "Powered off","powered-on": "Powered on","prefer-ipv6-server": "Prefer IPv6 server","preferred-game-language": "Preferred game's language",preset: "Preset",press: "Press","press-any-button": "Press any button...","press-esc-to-cancel": "Press Esc to cancel","press-key-to-toggle-mkb": [e => `Press ${e.key} to toggle this feature`,e => `Premeu ${e.key} per alternar aquesta funció`,e => `Zmáčknete ${e.key} pro přepnutí této funkce`,e => `Tryk på ${e.key} for at slå denne funktion til`,e => `${e.key}: Funktion an-/ausschalten`,e => `Tekan ${e.key} untuk mengaktifkan fitur ini`,e => `Pulsa ${e.key} para alternar esta función`,e => `Appuyez sur ${e.key} pour activer cette fonctionnalité`,e => `Premi ${e.key} per attivare questa funzionalità`,e => `${e.key} でこの機能を切替`,e => `${e.key} 키를 눌러 이 기능을 켜고 끄세요`,e => `Naciśnij ${e.key} aby przełączyć tę funkcję`,e => `Pressione ${e.key} para alternar este recurso`,e => `Нажмите ${e.key} для переключения этой функции`,e => `กด ${e.key} เพื่อสลับคุณสมบัตินี้`,e => `Etkinleştirmek için ${e.key} tuşuna basın`,e => `Натисніть ${e.key} щоб перемкнути цю функцію`,e => `Nhấn ${e.key} để bật/tắt tính năng này`,e => `按下 ${e.key} 来切换此功能`,e => `按下 ${e.key} 來啟用此功能`],"press-to-bind": "Press a key or do a mouse click to bind...","prevent-resolution-drops": "Prevent resolution drops","prompt-preset-name": "Preset's name:",quality: "Quality",recommended: "Recommended","recommended-settings-for-device": [e => `Recommended settings for ${e.device}`,e => `Configuració recomanada per a ${e.device}`,,,e => `Empfohlene Einstellungen für ${e.device}`,e => `Rekomendasi pengaturan untuk ${e.device}`,e => `Ajustes recomendados para ${e.device}`,e => `Paramètres recommandés pour ${e.device}`,e => `Configurazioni consigliate per ${e.device}`,e => `${e.device} の推奨設定`,e => `다음 기기에서 권장되는 설정: ${e.device}`,e => `Zalecane ustawienia dla ${e.device}`,e => `Configurações recomendadas para ${e.device}`,e => `Рекомендуемые настройки для ${e.device}`,e => `การตั้งค่าที่แนะนำสำหรับ ${e.device}`,e => `${e.device} için önerilen ayarlar`,e => `Рекомендовані налаштування для ${e.device}`,e => `Cấu hình được đề xuất cho ${e.device}`,e => `${e.device} 的推荐设置`,e => `${e.device} 推薦的設定`],"reduce-animations": "Reduce UI animations",region: "Region","reload-page": "Reload page","remote-play": "Remote Play",rename: "Rename",renderer: "Renderer","renderer-configuration": "Renderer configuration","reset-highlighted-setting": "Reset highlighted setting",resolution: "Resolution","right-click-to-unbind": "Right-click on a key to unbind it","right-stick": "Right stick","right-stick-deadzone": "Right stick deadzone","right-trigger-range": "Right trigger range","rocket-always-hide": "Always hide","rocket-always-show": "Always show","rocket-animation": "Rocket animation","rocket-hide-queue": "Hide when queuing",saturation: "Saturation",save: "Save",screen: "Screen","screenshot-apply-filters": "Apply video filters to screenshots","section-all-games": "All games","section-genres": "Genres","section-leaving-soon": "Leaving soon","section-most-popular": "Most popular","section-native-mkb": "Play with mouse & keyboard","section-news": "News","section-play-with-friends": "Play with friends","section-recently-added": "Recently added","section-touch": "Play with touch","separate-touch-controller": "Separate Touch controller & Controller #1","separate-touch-controller-note": "Touch controller is Player 1, Controller #1 is Player 2",server: "Server","server-list-error": "Can't get the server list","server-locations": "Server locations",settings: "Settings","settings-for": "Settings for","settings-reload": "Reload page to reflect changes","settings-reload-note": "Settings in this tab only go into effect on the next page load","settings-reloading": "Reloading...",sharpness: "Sharpness","shortcut-keys": "Shortcut keys",show: "Show","show-controller-connection-status": "Show controller connection status","show-game-art": "Show game art","show-hide": "Show/hide","show-stats-on-startup": "Show stats when starting the game","show-touch-controller": "Show touch controller","show-wait-time": "Show the estimated wait time","show-wait-time-in-game-card": "Show wait time in game card","simplify-stream-menu": "Simplify Stream's menu","skip-splash-video": "Skip Xbox splash video",slow: "Slow",small: "Small","smart-tv": "Smart TV",sound: "Sound",standard: "Standard",standby: "Standby","stat-bitrate": "Bitrate","stat-decode-time": "Decode time","stat-fps": "FPS","stat-frames-lost": "Frames lost","stat-packets-lost": "Packets lost","stat-ping": "Ping",stats: "Stats","stick-decay-minimum": "Stick decay minimum","stick-decay-strength": "Stick decay strength",stream: "Stream","stream-settings": "Stream settings","stream-stats": "Stream stats","stream-your-own-game": "Stream your own game",stretch: "Stretch","suggest-settings": "Suggest settings","suggest-settings-link": "Suggest recommended settings for this device","support-better-xcloud": "Support H4YZ1N-Better Cloud","swap-buttons": "Swap buttons","take-screenshot": "Take screenshot","target-resolution": "Target resolution","tc-all-white": "All white","tc-auto-off": "Off when controller found","tc-custom-layout-style": "Custom layout's button style","tc-muted-colors": "Muted colors","tc-standard-layout-style": "Standard layout's button style","test-controller": "Test controller","text-size": "Text size",theme: "Theme",toggle: "Toggle",top: "Top","top-center": "Top-center","top-half": "Top half","top-left": "Top-left","top-right": "Top-right","touch-control-layout": "Touch control layout","touch-control-layout-by": [e => `Touch control layout by ${e.name}`,e => `Format del control tàctil per ${e.name}`,e => `Rozložení dotykového ovládání ${e.name}`,e => `Touch-kontrol layout af ${e.name}`,e => `Touch-Steuerungslayout von ${e.name}`,e => `Tata letak Sentuhan layar oleh ${e.name}`,e => `Disposición del control táctil por ${e.nombre}`,e => `Disposition du contrôleur tactile par ${e.name}`,e => `Configurazione dei comandi su schermo creata da ${e.name}`,e => `タッチ操作レイアウト作成者: ${e.name}`,e => `${e.name} 제작, 터치 컨트롤 레이아웃`,e => `Układ sterowania dotykowego stworzony przez ${e.name}`,e => `Disposição de controle por toque feito por ${e.name}`,e => `Сенсорная раскладка по ${e.name}`,e => `รูปแบบการควบคุมแบบสัมผัสโดย ${e.name}`,e => `${e.name} kişisinin dokunmatik kontrolcü tuş şeması`,e => `Розташування сенсорного керування від ${e.name}`,e => `Bố cục điều khiển cảm ứng tạo bởi ${e.name}`,e => `由 ${e.name} 提供的虚拟按键样式`,e => `觸控遊玩佈局由 ${e.name} 提供`],"touch-controller": "Touch controller","true-achievements": "TrueAchievements",ui: "UI","unexpected-behavior": "May cause unexpected behavior","united-states": "United States",unknown: "Unknown",unlimited: "Unlimited",unmuted: "Unmuted",unofficial: "Unofficial","unofficial-game-list": "Unofficial game list","unsharp-masking": "Unsharp masking",upload: "Upload",uploaded: "Uploaded","use-mouse-absolute-position": "Use mouse's absolute position","use-this-at-your-own-risk": "Use this at your own risk","user-agent-profile": "User-Agent profile","vertical-scroll-sensitivity": "Vertical scroll sensitivity","vertical-sensitivity": "Vertical sensitivity","vibration-intensity": "Vibration intensity","vibration-status": "Vibration",video: "Video","virtual-controller": "Virtual controller","virtual-controller-slot": "Virtual controller slot","visual-quality": "Visual quality","visual-quality-high": "High","visual-quality-low": "Low","visual-quality-normal": "Normal",volume: "Volume","wait-time-countdown": "Countdown","wait-time-estimated": "Estimated finish time","waiting-for-input": "Waiting for input...",wallpaper: "Wallpaper",webgl2: "WebGL2",webgpu: "WebGPU","xbox-360-games": "Xbox 360 games","xbox-apps": "Xbox apps"};
class Translations {static EN_US = "en-US";static KEY_LOCALE = "BetterXcloud.Locale";static KEY_TRANSLATIONS = "BetterXcloud.Locale.Translations";static selectedLocaleIndex = -1;static selectedLocale = "en-US";static supportedLocales = Object.keys(SUPPORTED_LANGUAGES);static foreignTranslations = {};static enUsIndex = Translations.supportedLocales.indexOf(Translations.EN_US);static async init() {Translations.refreshLocale(), await Translations.loadTranslations();}static refreshLocale(newLocale) {let locale;if (newLocale) localStorage.setItem(Translations.KEY_LOCALE, newLocale), locale = newLocale;else locale = localStorage.getItem(Translations.KEY_LOCALE);let supportedLocales = Translations.supportedLocales;if (!locale) {if (locale = window.navigator.language || Translations.EN_US, supportedLocales.indexOf(locale) === -1) locale = Translations.EN_US;localStorage.setItem(Translations.KEY_LOCALE, locale);}Translations.selectedLocale = locale, Translations.selectedLocaleIndex = supportedLocales.indexOf(locale);}static get(key, values) {let text = null;if (Translations.foreignTranslations && Translations.selectedLocale !== Translations.EN_US) text = Translations.foreignTranslations[key];if (!text) text = Texts[key] || alert(`Missing translation key: ${key}`);let translation;if (Array.isArray(text)) return translation = text[Translations.selectedLocaleIndex] || text[Translations.enUsIndex], translation(values);return translation = text, translation;}static async loadTranslations() {if (Translations.selectedLocale === Translations.EN_US) return;try {Translations.foreignTranslations = JSON.parse(window.localStorage.getItem(Translations.KEY_TRANSLATIONS));} catch (e) {}if (!Translations.foreignTranslations) await this.downloadTranslations(Translations.selectedLocale);}static async updateTranslations(async = !1) {if (Translations.selectedLocale === Translations.EN_US) {localStorage.removeItem(Translations.KEY_TRANSLATIONS);return;}if (async) Translations.downloadTranslationsAsync(Translations.selectedLocale);else await Translations.downloadTranslations(Translations.selectedLocale);}static async downloadTranslations(locale) {try {let translations = await (await NATIVE_FETCH(GhPagesUtils.getUrl(`translations/${locale}.json`))).json();if (localStorage.getItem(Translations.KEY_LOCALE) === locale) window.localStorage.setItem(Translations.KEY_TRANSLATIONS, JSON.stringify(translations)), Translations.foreignTranslations = translations;return !0;} catch (e) {debugger;}return !1;}static downloadTranslationsAsync(locale) {NATIVE_FETCH(GhPagesUtils.getUrl(`translations/${locale}.json`)).then((resp) => resp.json()).then((translations) => {window.localStorage.setItem(Translations.KEY_TRANSLATIONS, JSON.stringify(translations)), Translations.foreignTranslations = translations;});}static switchLocale(locale) {localStorage.setItem(Translations.KEY_LOCALE, locale);}}
var t = Translations.get;
Translations.init();
class NavigationUtils {static setNearby($elm, nearby) {$elm.nearby = $elm.nearby || {};let key;for (key in nearby)$elm.nearby[key] = nearby[key];}}
var setNearby = NavigationUtils.setNearby;
var ButtonStyleClass = {1: "bx-primary",2: "bx-warning",4: "bx-danger",8: "bx-ghost",16: "bx-frosted",32: "bx-drop-shadow",64: "bx-focusable",128: "bx-full-width",256: "bx-full-height",512: "bx-auto-height",1024: "bx-tall",2048: "bx-circular",4096: "bx-normal-case",8192: "bx-normal-link"};
function createElement(elmName, props, ..._) {let $elm, hasNs = props && "xmlns" in props;if (hasNs) $elm = document.createElementNS(props.xmlns, elmName), delete props.xmlns;else $elm = document.createElement(elmName);if (props) {if (props._nearby) setNearby($elm, props._nearby), delete props._nearby;if (props._on) {for (let name in props._on)$elm.addEventListener(name, props._on[name]);delete props._on;}if (props._dataset) {for (let name in props._dataset)$elm.dataset[name] = props._dataset[name];delete props._dataset;}for (let key in props) {if ($elm.hasOwnProperty(key)) continue;let value = props[key];if (hasNs) $elm.setAttributeNS(null, key, value);else $elm.setAttribute(key, value);}}for (let i = 2, size = arguments.length;i < size; i++) {let arg = arguments[i];if (arg !== null && arg !== !1 && typeof arg < "u") $elm.append(arg);}return $elm;}
var domParser = new DOMParser;
function createSvgIcon(icon) {return domParser.parseFromString(icon, "image/svg+xml").documentElement;}
var ButtonStyleIndices = Object.keys(ButtonStyleClass).map((i) => parseInt(i));
function createButton(options) {let $btn;if (options.url) $btn = CE("a", {class: "bx-button",href: options.url,target: "_blank"});else $btn = CE("button", {class: "bx-button",type: "button"}), options.disabled && ($btn.disabled = !0);let style = options.style || 0;if (style) {let index;for (index of ButtonStyleIndices)style & index && $btn.classList.add(ButtonStyleClass[index]);}if (options.classes && $btn.classList.add(...options.classes), options.icon && $btn.appendChild(createSvgIcon(options.icon)), options.label && $btn.appendChild(CE("span", !1, options.label)), options.title && $btn.setAttribute("title", options.title), options.onClick && $btn.addEventListener("click", options.onClick), $btn.tabIndex = typeof options.tabIndex === "number" ? options.tabIndex : 0, options.secondaryText) $btn.classList.add("bx-button-multi-lines"), $btn.appendChild(CE("span", !1, options.secondaryText));for (let key in options.attributes)if (!$btn.hasOwnProperty(key)) $btn.setAttribute(key, options.attributes[key]);return $btn;}
function createSettingRow(label, $control, options = {}) {let $label, $row = CE("label", {class: "bx-settings-row"}, $label = CE("span", { class: "bx-settings-label" }, options.icon && createSvgIcon(options.icon), label, options.$note), $control);if (options.pref) $row.prefKey = options.pref;if (options.onContextMenu) $row.addEventListener("contextmenu", options.onContextMenu);let $link = $label.querySelector("a");if ($link) $link.classList.add("bx-focusable"), setNearby($label, {focus: $link});if (setNearby($row, {orientation: options.multiLines ? "vertical" : "horizontal"}), options.multiLines)$row.dataset.multiLines = "true";if ($control instanceof HTMLElement && $control.id) $row.htmlFor = $control.id;return $row;}
function getReactProps($elm) {for (let key in $elm)if (key.startsWith("__reactProps")) return $elm[key];return null;}
function escapeHtml(html) {let text = document.createTextNode(html), $span = document.createElement("span");return $span.appendChild(text), $span.innerHTML;}
function isElementVisible($elm) {let rect = $elm.getBoundingClientRect();return (rect.x >= 0 || rect.y >= 0) && !!rect.width && !!rect.height;}
function removeChildElements($parent) {if ($parent instanceof HTMLDivElement && $parent.classList.contains("bx-select")) $parent = $parent.querySelector("select");while ($parent.firstElementChild)$parent.firstElementChild.remove();}
function clearDataSet($elm) {Object.keys($elm.dataset).forEach((key) => {delete $elm.dataset[key];});}
function renderPresetsList($select, allPresets, selectedValue, options = {}) {if (removeChildElements($select), options.addOffValue) {let $option = CE("option", { value: 0 }, t("off"));$option.selected = selectedValue === 0, $select.appendChild($option);}let groups = {default: t("default") + " 🔒",custom: t("custom")}, key;for (key in groups) {let $optGroup = CE("optgroup", { label: groups[key] });for (let id of allPresets[key]) {let record = allPresets.data[id], selected = selectedValue === record.id, name = options.selectedIndicator && selected ? "✅ " + record.name : record.name, $option = CE("option", { value: record.id }, name);if (selected) $option.selected = !0;$optGroup.appendChild($option);}if ($optGroup.hasChildNodes()) $select.appendChild($optGroup);}}
function calculateSelectBoxes($root) {let selects = Array.from($root.querySelectorAll("div.bx-select:not([data-calculated]) select"));for (let $select of selects) {let $parent = $select.parentElement;if ($parent.classList.contains("bx-full-width")) {$parent.dataset.calculated = "true";continue;}let rect = $select.getBoundingClientRect(), $label, width = Math.ceil(rect.width);if (!width) continue;if ($label = $parent.querySelector($select.multiple ? ".bx-select-value" : "div"), $parent.isControllerFriendly) {if ($select.multiple) width += 20;if ($select.querySelector("optgroup")) width -= 15;} else width += 10;$select.style.left = "0", $label.style.minWidth = width + "px", $parent.dataset.calculated = "true";}}
var FILE_SIZE_UNITS = ["B", "KB", "MB", "GB", "TB"];
function humanFileSize(size) {let i = size == 0 ? 0 : Math.floor(Math.log(size) / Math.log(1024));return (size / Math.pow(1024, i)).toFixed(1) + " " + FILE_SIZE_UNITS[i];}
function secondsToHm(seconds) {let h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60) + 1;if (m === 60) h += 1, m = 0;let output = [];return h > 0 && output.push(`${h}h`), m > 0 && output.push(`${m}m`), output.join(" ");}
function escapeCssSelector(name) {return name.replaceAll(".", "-");}
var CE = createElement;
window.BX_CE = createElement;
class Toast {static instance;static getInstance = () => Toast.instance ?? (Toast.instance = new Toast);LOG_TAG = "Toast";$wrapper;$msg;$status;stack = [];isShowing = !1;timeoutId;DURATION = 3000;constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.$wrapper = CE("div", { class: "bx-toast bx-offscreen" }, this.$msg = CE("span", { class: "bx-toast-msg" }), this.$status = CE("span", { class: "bx-toast-status" })), this.$wrapper.addEventListener("transitionend", (e) => {let classList = this.$wrapper.classList;if (classList.contains("bx-hide")) classList.remove("bx-offscreen", "bx-hide"), classList.add("bx-offscreen"), this.showNext();}), document.documentElement.appendChild(this.$wrapper);}show(msg, status, options = {}) {options = options || {};let args = Array.from(arguments);if (options.instant) this.stack = [args], this.showNext();else this.stack.push(args), !this.isShowing && this.showNext();}showNext() {if (!this.stack.length) {this.isShowing = !1;return;}this.isShowing = !0, this.timeoutId && clearTimeout(this.timeoutId), this.timeoutId = window.setTimeout(this.hide, this.DURATION);let [msg, status, options] = this.stack.shift();if (options && options.html) this.$msg.innerHTML = msg;else this.$msg.textContent = msg;if (status) this.$status.classList.remove("bx-gone"), this.$status.textContent = status;else this.$status.classList.add("bx-gone");let classList = this.$wrapper.classList;classList.remove("bx-offscreen", "bx-hide"), classList.add("bx-show");}hide = () => {this.timeoutId = null;let classList = this.$wrapper.classList;classList.remove("bx-show"), classList.add("bx-hide");};static show(msg, status, options = {}) {Toast.getInstance().show(msg, status, options);}static showNext() {Toast.getInstance().showNext();}}
class MicrophoneShortcut {static toggle(showToast = !0) {if (!window.BX_EXPOSED.streamSession) return !1;let enableMic = window.BX_EXPOSED.streamSession._microphoneState === "Enabled" ? !1 : !0;try {return window.BX_EXPOSED.streamSession.tryEnableChatAsync(enableMic), showToast && Toast.show(t("microphone"), t(enableMic ? "unmuted" : "muted"), { instant: !0 }), enableMic;} catch (e) {console.log(e);}return !1;}}
class LocalDb {static instance;static getInstance = () => LocalDb.instance ?? (LocalDb.instance = new LocalDb);static DB_NAME = "BetterXcloud";static DB_VERSION = 4;static TABLE_VIRTUAL_CONTROLLERS = "virtual_controllers";static TABLE_CONTROLLER_SHORTCUTS = "controller_shortcuts";static TABLE_CONTROLLER_CUSTOMIZATIONS = "controller_customizations";static TABLE_CONTROLLER_SETTINGS = "controller_settings";static TABLE_KEYBOARD_SHORTCUTS = "keyboard_shortcuts";db;open() {return new Promise((resolve, reject) => {if (this.db) {resolve(this.db);return;}let request = window.indexedDB.open(LocalDb.DB_NAME, LocalDb.DB_VERSION);request.onupgradeneeded = (e) => {let db = e.target.result;if (db.objectStoreNames.contains("undefined")) db.deleteObjectStore("undefined");if (!db.objectStoreNames.contains(LocalDb.TABLE_VIRTUAL_CONTROLLERS)) db.createObjectStore(LocalDb.TABLE_VIRTUAL_CONTROLLERS, {keyPath: "id",autoIncrement: !0});if (!db.objectStoreNames.contains(LocalDb.TABLE_CONTROLLER_SHORTCUTS)) db.createObjectStore(LocalDb.TABLE_CONTROLLER_SHORTCUTS, {keyPath: "id",autoIncrement: !0});if (!db.objectStoreNames.contains(LocalDb.TABLE_CONTROLLER_SETTINGS)) db.createObjectStore(LocalDb.TABLE_CONTROLLER_SETTINGS, {keyPath: "id"});if (!db.objectStoreNames.contains(LocalDb.TABLE_CONTROLLER_CUSTOMIZATIONS)) db.createObjectStore(LocalDb.TABLE_CONTROLLER_CUSTOMIZATIONS, {keyPath: "id",autoIncrement: !0});if (!db.objectStoreNames.contains(LocalDb.TABLE_KEYBOARD_SHORTCUTS)) db.createObjectStore(LocalDb.TABLE_KEYBOARD_SHORTCUTS, {keyPath: "id",autoIncrement: !0});}, request.onerror = (e) => {console.log(e), alert(e.target.error.message), reject && reject();}, request.onsuccess = (e) => {this.db = e.target.result, resolve(this.db);};});}}
var BypassServers = {br: t("brazil"),jp: t("japan"),kr: t("korea"),pl: t("poland"),us: t("united-states")}, BypassServerIps = {br: "169.150.198.66",kr: "121.125.60.151",jp: "138.199.21.239",pl: "45.134.212.66",us: "143.244.47.65"};
class BaseSettingsStorage {storage;storageKey;_settings;definitions;constructor(storageKey, definitions) {this.storage = window.localStorage, this.storageKey = storageKey;for (let [_, setting] of Object.entries(definitions)) {if (typeof setting.requiredVariants === "string") setting.requiredVariants = [setting.requiredVariants];if (setting.ready) setting.ready.call(this, setting), delete setting.ready;}this.definitions = definitions, this._settings = null;}get settings() {if (this._settings) return this._settings;let settings = JSON.parse(this.storage.getItem(this.storageKey) || "{}");for (let key in settings)settings[key] = this.validateValue("get", key, settings[key]);return this._settings = settings, settings;}getDefinition(key) {if (!this.definitions[key]) return alert("Request invalid definition: " + key), {};return this.definitions[key];}hasSetting(key) {return key in this.settings;}getSetting(key, checkUnsupported = !0) {let definition = this.definitions[key];if (definition.requiredVariants && !definition.requiredVariants.includes(SCRIPT_VARIANT)) return isPlainObject(definition.default) ? deepClone(definition.default) : definition.default;if (checkUnsupported && definition.unsupported) if ("unsupportedValue" in definition) return definition.unsupportedValue;else return isPlainObject(definition.default) ? deepClone(definition.default) : definition.default;if (!(key in this.settings)) this.settings[key] = this.validateValue("get", key, null);return isPlainObject(this.settings[key]) ? deepClone(this.settings[key]) : this.settings[key];}setSetting(key, value, origin) {if (value = this.validateValue("set", key, value), this.settings[key] = this.validateValue("get", key, value), this.saveSettings(), origin === "ui") if (isStreamPref(key)) BxEventBus.Stream.emit("setting.changed", {storageKey: this.storageKey,settingKey: key});else BxEventBus.Script.emit("setting.changed", {storageKey: this.storageKey,settingKey: key});return value;}saveSettings() {this.storage.setItem(this.storageKey, JSON.stringify(this.settings));}validateValue(action, key, value) {let def = this.definitions[key];if (!def) return value;if (typeof value > "u" || value === null) value = def.default;if (def.transformValue && action === "get") value = def.transformValue.get.call(def, value);if ("min" in def) value = Math.max(def.min, value);if ("max" in def) value = Math.min(def.max, value);if ("options" in def) {if (!(value in def.options)) value = def.default;} else if ("multipleOptions" in def) {if (value.length) {let validOptions = Object.keys(def.multipleOptions);value.forEach((item2, idx) => {validOptions.indexOf(item2) === -1 && value.splice(idx, 1);});}if (!value.length) value = def.default;}if (def.transformValue && action === "set") value = def.transformValue.set.call(def, value);return value;}getLabel(key) {return this.definitions[key].label || key;}getValueText(key, value) {let definition = this.definitions[key];if ("min" in definition) {let params = definition.params;if (params.customTextValue) {if (definition.transformValue) value = definition.transformValue.get.call(definition, value);let text = params.customTextValue(value, definition.min, definition.max);if (text) return text;}return value.toString();} else if ("options" in definition) {let options = definition.options;if (value in options) return options[value];} else if (typeof value === "boolean") return value ? t("on") : t("off");return value.toString();}deleteSetting(pref) {if (this.hasSetting(pref)) return delete this.settings[pref], this.saveSettings(), !0;return !1;}}
function getSupportedCodecProfiles() {let options = {default: t("default")};if (!("getCapabilities" in RTCRtpReceiver)) return options;let hasLowCodec = !1, hasNormalCodec = !1, hasHighCodec = !1, codecs = RTCRtpReceiver.getCapabilities("video").codecs;for (let codec of codecs) {if (codec.mimeType.toLowerCase() !== "video/h264" || !codec.sdpFmtpLine) continue;let fmtp = codec.sdpFmtpLine.toLowerCase();if (fmtp.includes("profile-level-id=4d")) hasHighCodec = !0;else if (fmtp.includes("profile-level-id=42e")) hasNormalCodec = !0;else if (fmtp.includes("profile-level-id=420")) hasLowCodec = !0;}if (hasLowCodec) if (!hasNormalCodec && !hasHighCodec) options["default"] = `${t("visual-quality-low")} (${t("default")})`;else options["low"] = t("visual-quality-low");if (hasNormalCodec) if (!hasLowCodec && !hasHighCodec) options["default"] = `${t("visual-quality-normal")} (${t("default")})`;else options["normal"] = t("visual-quality-normal");if (hasHighCodec) if (!hasLowCodec && !hasNormalCodec) options["default"] = `${t("visual-quality-high")} (${t("default")})`;else options["high"] = t("visual-quality-high");return options;}
class GlobalSettingsStorage extends BaseSettingsStorage {static DEFINITIONS = {"version.lastCheck": {default: 0},"version.latest": {default: ""},"version.current": {default: ""},"bx.locale": {label: t("language"),default: localStorage.getItem("BetterXcloud.Locale") || "en-US",options: SUPPORTED_LANGUAGES},"server.region": {label: t("region"),note: CE("a", { target: "_blank", href: "https://umap.openstreetmap.fr/en/map/xbox-cloud-gaming-servers_1135022" }, t("server-locations")),default: "default"},"server.bypassRestriction": {label: t("bypass-region-restriction"),note: "⚠️ " + t("use-this-at-your-own-risk"),default: "off",optionsGroup: t("region"),options: Object.assign({off: t("off")}, BypassServers)},"stream.locale": {label: t("preferred-game-language"),default: "default",options: {default: t("default"),"ar-SA": "العربية","bg-BG": "Български","cs-CZ": "čeština","da-DK": "dansk","de-DE": "Deutsch","el-GR": "Ελληνικά","en-GB": "English (UK)","en-US": "English (US)","es-ES": "español (España)","es-MX": "español (Latinoamérica)","fi-FI": "suomi","fr-FR": "français","he-IL": "עברית","hu-HU": "magyar","it-IT": "italiano","ja-JP": "日本語","ko-KR": "한국어","nb-NO": "norsk bokmål","nl-NL": "Nederlands","pl-PL": "polski","pt-BR": "português (Brasil)","pt-PT": "português (Portugal)","ro-RO": "Română","ru-RU": "русский","sk-SK": "slovenčina","sv-SE": "svenska","th-TH": "ไทย","tr-TR": "Türkçe","zh-CN": "中文(简体)","zh-TW": "中文 (繁體)"}},"stream.video.resolution": {label: t("target-resolution"),default: "auto",options: {auto: t("default"),"720p": "720p","1080p": "1080p","1080p-hq": "1080p (HQ)"},suggest: {lowest: "720p",highest: "1080p-hq"}},"stream.video.preventResolutionDrops": {label: t("prevent-resolution-drops"),default: !1,note: CE("a", { href: "https://github.com/redphx/better-xcloud/issues/791", target: "_blank" }, "⚠️ " + t("unexpected-behavior"))},"stream.video.codecProfile": {label: t("visual-quality"),default: "default",options: getSupportedCodecProfiles(),ready: (setting) => {let options = setting.options, keys = Object.keys(options);if (keys.length <= 1) setting.unsupported = !0, setting.unsupportedNote = "⚠️ " + t("browser-unsupported-feature");setting.suggest = {lowest: keys.length === 1 ? keys[0] : keys[1],highest: keys[keys.length - 1]};}},"server.ipv6.prefer": {label: t("prefer-ipv6-server"),default: !1},"screenshot.applyFilters": {requiredVariants: "full",label: t("screenshot-apply-filters"),default: !1},"ui.splashVideo.skip": {label: t("skip-splash-video"),default: !1},"ui.systemMenu.hideHandle": {label: "⣿ " + t("hide-system-menu-icon"),default: !1},"ui.imageQuality": {requiredVariants: "full",label: t("image-quality"),default: 90,min: 10,max: 90,params: {steps: 10,exactTicks: 20,hideSlider: !0,customTextValue(value, min, max) {if (value === 90) return t("default");return value + "%";}}},"ui.theme": {label: t("theme"),default: "default",options: {default: t("default"),"dark-oled": t("oled")}},"stream.video.combineAudio": {requiredVariants: "full",label: t("combine-audio-video-streams"),default: !1,experimental: !0,note: t("combine-audio-video-streams-summary")},"touchController.mode": {requiredVariants: "full",label: t("availability"),default: "all",options: {default: t("default"),off: t("off"),all: t("all-games")},unsupported: !STATES.userAgent.capabilities.touch,unsupportedValue: "default"},"touchController.autoOff": {requiredVariants: "full",label: t("tc-auto-off"),default: !1,unsupported: !STATES.userAgent.capabilities.touch},"touchController.opacity.default": {requiredVariants: "full",label: t("default-opacity"),default: 100,min: 10,max: 100,params: {steps: 10,suffix: "%",ticks: 10,hideSlider: !0},unsupported: !STATES.userAgent.capabilities.touch},"touchController.style.standard": {requiredVariants: "full",label: t("tc-standard-layout-style"),default: "default",options: {default: t("default"),white: t("tc-all-white"),muted: t("tc-muted-colors")},unsupported: !STATES.userAgent.capabilities.touch},"touchController.style.custom": {requiredVariants: "full",label: t("tc-custom-layout-style"),default: "default",options: {default: t("default"),muted: t("tc-muted-colors")},unsupported: !STATES.userAgent.capabilities.touch},"ui.streamMenu.simplify": {label: t("simplify-stream-menu"),default: !1},"mkb.cursor.hideIdle": {requiredVariants: "full",label: t("hide-idle-cursor"),default: !1},"ui.feedbackDialog.disabled": {requiredVariants: "full",label: t("disable-post-stream-feedback-dialog"),default: !1},"stream.video.maxBitrate": {requiredVariants: "full",label: t("bitrate-video-maximum"),note: "⚠️ " + t("unexpected-behavior"),default: 5120000,min: 102400,max: 15360000,transformValue: {get(value) {return value === 0 ? this.max : value;},set(value) {return value === this.max ? 0 : value;}},params: {steps: 102400,exactTicks: 5120000,customTextValue: (value, min, max) => {if (value = parseInt(value), value === max) return t("unlimited");else return (value / 1024000).toFixed(1) + " Mb/s";}},suggest: {highest: 0}},"gameBar.position": {requiredVariants: "full",label: t("position"),default: "bottom-left",options: {off: t("off"),"bottom-left": t("bottom-left"),"bottom-right": t("bottom-right")}},"ui.controllerStatus.show": {label: t("show-controller-connection-status"),default: !0},"mkb.enabled": {requiredVariants: "full",label: t("enable-mkb"),default: !1,unsupported: !STATES.userAgent.capabilities.mkb || !STATES.browser.capabilities.mkb,ready: (setting) => {let note, url;if (setting.unsupported) note = t("browser-unsupported-feature"), url = "https://github.com/redphx/better-xcloud/issues/206#issuecomment-1920475657";else note = t("mkb-disclaimer"), url = "https://better-xcloud.github.io/mouse-and-keyboard/#disclaimer";setting.unsupportedNote = () => CE("a", {href: url,target: "_blank"}, "⚠️ " + note);}},"nativeMkb.mode": {requiredVariants: "full",label: t("native-mkb"),default: "default",options: {default: t("default"),off: t("off"),on: t("on")},ready: (setting) => {if (STATES.browser.capabilities.emulatedNativeMkb) ;else if (UserAgent.isMobile()) setting.unsupported = !0, setting.unsupportedValue = "off", delete setting.options["default"], delete setting.options["on"];else delete setting.options["on"];}},"nativeMkb.forcedGames": {label: t("force-native-mkb-games"),default: [],unsupported: !AppInterface && UserAgent.isMobile(),ready: (setting) => {if (!setting.unsupported) setting.multipleOptions = GhPagesUtils.getNativeMkbCustomList(!0), BxEventBus.Script.once("list.forcedNativeMkb.updated", (payload) => {setting.multipleOptions = payload.data.data;});},params: {size: 6}},"ui.reduceAnimations": {label: t("reduce-animations"),default: !1},"loadingScreen.gameArt.show": {requiredVariants: "full",label: t("show-game-art"),default: !0},"loadingScreen.waitTime.show": {label: t("show-wait-time"),default: !0},"loadingScreen.rocket": {label: t("rocket-animation"),default: "show",options: {show: t("rocket-always-show"),"hide-queue": t("rocket-hide-queue"),hide: t("rocket-always-hide")}},"ui.controllerFriendly": {label: t("controller-friendly-ui"),default: BX_FLAGS.DeviceInfo.deviceType !== "unknown"},"ui.layout": {requiredVariants: "full",label: t("layout"),default: "default",options: {default: t("default"),normal: t("normal"),tv: t("smart-tv")}},"ui.hideScrollbar": {label: t("hide-scrollbar"),default: !1},"ui.hideSections": {requiredVariants: "full",label: t("hide-sections"),default: [],multipleOptions: {news: t("section-news"),friends: t("section-play-with-friends"),"native-mkb": t("section-native-mkb"),touch: t("section-touch"),"most-popular": t("section-most-popular"),byog: t("stream-your-own-game"),"recently-added": t("section-recently-added"),"leaving-soon": t("section-leaving-soon"),genres: t("section-genres"),"all-games": t("section-all-games")},params: {size: 0}},"ui.gameCard.waitTime.show": {requiredVariants: "full",label: t("show-wait-time-in-game-card"),default: !0},"block.tracking": {label: t("disable-xcloud-analytics"),default: !1},"block.features": {requiredVariants: "full",label: t("disable-features"),default: [],multipleOptions: {chat: t("chat"),friends: t("friends-followers"),"notifications-invites": t("notifications") + ": " + t("invites"),"notifications-achievements": t("notifications") + ": " + t("achievements"),"remote-play": t("remote-play")}},"userAgent.profile": {label: t("user-agent-profile"),note: "⚠️ " + t("unexpected-behavior"),default: BX_FLAGS.DeviceInfo.deviceType === "android-tv" || BX_FLAGS.DeviceInfo.deviceType === "webos" ? "vr-oculus" : "default",options: {default: t("default"),"windows-edge": "Edge + Windows","macos-safari": "Safari + macOS","vr-oculus": "Android TV","smarttv-generic": "Smart TV","smarttv-tizen": "Samsung Smart TV",custom: t("custom")}},"audio.mic.onPlaying": {label: t("enable-mic-on-startup"),default: !1},"audio.volume.booster.enabled": {requiredVariants: "full",label: t("enable-volume-control"),default: !1},"xhome.video.resolution": {requiredVariants: "full",default: "1080p",options: {"720p": "720p","1080p": "1080p","1080p-hq": "1080p (HQ)"}},"xhome.ipv6.prefer": {requiredVariants: "full",default: !1},"game.fortnite.forceConsole": {requiredVariants: "full",label: "🎮 " + t("fortnite-force-console-version"),default: !1,note: t("fortnite-allow-stw-mode")}};constructor() {super("BetterXcloud", GlobalSettingsStorage.DEFINITIONS);}}
class BaseLocalTable {tableName;constructor(tableName) {this.tableName = tableName;}async prepareTable(type = "readonly") {return (await LocalDb.getInstance().open()).transaction(this.tableName, type).objectStore(this.tableName);}call(method) {return new Promise((resolve) => {let request = method.call(null, ...Array.from(arguments).slice(1));request.onsuccess = (e) => {resolve(e.target.result);};});}async count() {let table = await this.prepareTable();return this.call(table.count.bind(table));}async add(data) {let table = await this.prepareTable("readwrite");return this.call(table.add.bind(table), ...arguments);}async put(data) {let table = await this.prepareTable("readwrite");return this.call(table.put.bind(table), ...arguments);}async delete(id) {let table = await this.prepareTable("readwrite");return this.call(table.delete.bind(table), ...arguments);}async get(id) {let table = await this.prepareTable();return this.call(table.get.bind(table), ...arguments);}async getAll() {let table = await this.prepareTable(), all = await this.call(table.getAll.bind(table), ...arguments), results = {};return all.forEach((item2) => {results[item2.id] = item2;}), results;}}
class BasePresetsTable extends BaseLocalTable {async newPreset(name, data) {let newRecord = { name, data };return await this.add(newRecord);}async updatePreset(preset) {return await this.put(preset);}async deletePreset(id) {return this.delete(id);}async getPreset(id) {if (id === 0) return null;if (id < 0) return this.DEFAULT_PRESETS[id];let preset = await this.get(id);if (!preset) preset = this.DEFAULT_PRESETS[this.DEFAULT_PRESET_ID];return preset;}async getPresets() {let all = deepClone(this.DEFAULT_PRESETS), presets = {default: Object.keys(this.DEFAULT_PRESETS).map((key) => parseInt(key)),custom: [],data: {}};if (await this.count() > 0) {let items = await this.getAll(), id;for (id in items) {let item2 = items[id];presets.custom.push(item2.id), all[item2.id] = item2;}}return presets.data = all, presets;}async getPresetsData() {let presetsData = {};for (let id in this.DEFAULT_PRESETS) {let preset = this.DEFAULT_PRESETS[id];presetsData[id] = deepClone(preset.data);}if (await this.count() > 0) {let items = await this.getAll(), id;for (id in items) {let item2 = items[id];presetsData[item2.id] = item2.data;}}return presetsData;}}
class KeyboardShortcutsTable extends BasePresetsTable {static instance;static getInstance = () => KeyboardShortcutsTable.instance ?? (KeyboardShortcutsTable.instance = new KeyboardShortcutsTable);LOG_TAG = "KeyboardShortcutsTable";TABLE_PRESETS = LocalDb.TABLE_KEYBOARD_SHORTCUTS;DEFAULT_PRESETS = {[-1]: {id: -1,name: t("standard"),data: {mapping: {"mkb.toggle": {code: "F8"},"stream.screenshot.capture": {code: "Slash"}}}}};BLANK_PRESET_DATA = {mapping: {}};DEFAULT_PRESET_ID = -1;constructor() {super(LocalDb.TABLE_KEYBOARD_SHORTCUTS);BxLogger.info(this.LOG_TAG, "constructor()");}}
class MkbMappingPresetsTable extends BasePresetsTable {static instance;static getInstance = () => MkbMappingPresetsTable.instance ?? (MkbMappingPresetsTable.instance = new MkbMappingPresetsTable);LOG_TAG = "MkbMappingPresetsTable";TABLE_PRESETS = LocalDb.TABLE_VIRTUAL_CONTROLLERS;DEFAULT_PRESETS = {[-1]: {id: -1,name: t("standard"),data: {mapping: {16: ["Backquote"],12: ["ArrowUp", "Digit1"],13: ["ArrowDown", "Digit2"],14: ["ArrowLeft", "Digit3"],15: ["ArrowRight", "Digit4"],100: ["KeyW"],101: ["KeyS"],102: ["KeyA"],103: ["KeyD"],200: ["KeyU"],201: ["KeyJ"],202: ["KeyH"],203: ["KeyK"],0: ["Space", "KeyE"],2: ["KeyR"],1: ["KeyC", "Backspace"],3: ["KeyV"],9: ["Enter"],8: ["Tab"],4: ["KeyQ"],5: ["KeyF"],7: ["Mouse0"],6: ["Mouse2"],10: ["KeyX"],11: ["KeyZ"]},mouse: {mapTo: 2,sensitivityX: 100,sensitivityY: 100,deadzoneCounterweight: 20}}},[-2]: {id: -2,name: "Shooter",data: {mapping: {16: ["Backquote"],12: ["ArrowUp"],13: ["ArrowDown"],14: ["ArrowLeft"],15: ["ArrowRight"],100: ["KeyW"],101: ["KeyS"],102: ["KeyA"],103: ["KeyD"],200: ["KeyI"],201: ["KeyK"],202: ["KeyJ"],203: ["KeyL"],0: ["Space", "KeyE"],2: ["KeyR"],1: ["ControlLeft", "Backspace"],3: ["KeyV"],9: ["Enter"],8: ["Tab"],4: ["KeyC", "KeyG"],5: ["KeyQ"],7: ["Mouse0"],6: ["Mouse2"],10: ["ShiftLeft"],11: ["KeyF"]},mouse: {mapTo: 2,sensitivityX: 100,sensitivityY: 100,deadzoneCounterweight: 20}}}};BLANK_PRESET_DATA = {mapping: {},mouse: {mapTo: 2,sensitivityX: 100,sensitivityY: 100,deadzoneCounterweight: 20}};DEFAULT_PRESET_ID = -1;constructor() {super(LocalDb.TABLE_VIRTUAL_CONTROLLERS);BxLogger.info(this.LOG_TAG, "constructor()");}}
var BxIcon = {BETTER_XCLOUD: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='none' fill-rule='evenodd' viewBox='0 0 32 32'><clipPath id='svg-bx-logo'><path d='M0 0h32v32H0z'/></clipPath><g clip-path='url(#svg-bx-logo)'><path d='M19.959 18.286l3.959 2.285-3.959 2.286V32L16 29.714v-9.143l3.959-2.285zM16 16V6.857l3.959-2.286 3.959 2.286-3.959 2.286v9.143L16 16zm-3.959-2.286L16 16l-3.959 2.286v9.143l-3.959-2.286V16l3.959-2.286zM8.082 2.286L12.041 0 16 2.286l-3.959 2.285v9.143l-3.959-2.285V2.286zm8.846 19.535c-.171-.098-.309-.018-.309.179s.138.437.309.536.309.018.309-.179-.138-.437-.309-.536zm0-13.714c-.171-.098-.309-.018-.309.179s.138.437.309.535.309.019.309-.178-.138-.437-.309-.536zM9.01 17.25c-.171-.099-.309-.019-.309.179s.138.437.309.535.309.019.309-.178-.138-.437-.309-.536zm0-13.714c-.171-.099-.309-.019-.309.178s.138.437.309.536.309.019.309-.179-.138-.437-.309-.535z' fill='#fff'/></g></svg>",TRUE_ACHIEVEMENTS: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' stroke='nons' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M2.497 14.127c.781-6.01 5.542-10.849 11.551-11.708V0C6.634.858.858 6.712 0 14.127h2.497zM17.952 2.419V0C25.366.858 31.142 6.712 32 14.127h-2.497c-.781-6.01-5.542-10.849-11.551-11.708zM2.497 17.873c.781 6.01 5.542 10.849 11.551 11.708V32C6.634 31.142.858 25.288 0 17.873h2.497zm27.006 0H32C31.142 25.288 25.366 31.142 17.952 32v-2.419c6.009-.859 10.77-5.698 11.551-11.708zm-19.2-4.527h2.028a.702.702 0 1 0 0-1.404h-2.107a1.37 1.37 0 0 1-1.326-1.327V9.21a.7.7 0 0 0-.703-.703c-.387 0-.703.316-.703.7v1.408c.079 1.483 1.25 2.731 2.811 2.731zm2.809 7.337h-2.888a1.37 1.37 0 0 1-1.326-1.327v-4.917c0-.387-.316-.703-.7-.703a.7.7 0 0 0-.706.703v4.917a2.77 2.77 0 0 0 2.732 2.732h2.81c.387 0 .702-.316.702-.7.078-.393-.234-.705-.624-.705zM25.6 19.2a.7.7 0 0 0-.702-.702c-.387 0-.703.316-.703.699v.081c0 .702-.546 1.326-1.248 1.326H19.98c-.702-.078-1.248-.624-1.248-1.326v-.312c0-.78.624-1.327 1.326-1.327h2.811a2.77 2.77 0 0 0 2.731-2.732v-.312a2.68 2.68 0 0 0-2.576-2.732h-4.76a.702.702 0 1 0 0 1.405h4.526a1.37 1.37 0 0 1 1.327 1.327v.234c0 .781-.624 1.327-1.327 1.327h-2.81a2.77 2.77 0 0 0-2.731 2.732v.312a2.77 2.77 0 0 0 2.731 2.732h2.967a2.74 2.74 0 0 0 2.575-2.732s.078.078.078 0z'/></svg>",STREAM_SETTINGS: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><g transform='matrix(.142357 0 0 .142357 -2.22021 -2.22164)' fill='none' stroke='#fff' stroke-width='16'><circle cx='128' cy='128' r='40'/><path d='M130.05 206.11h-4L94 224c-12.477-4.197-24.049-10.711-34.11-19.2l-.12-36c-.71-1.12-1.38-2.25-2-3.41L25.9 147.24a99.16 99.16 0 0 1 0-38.46l31.84-18.1c.65-1.15 1.32-2.29 2-3.41l.16-36C69.951 42.757 81.521 36.218 94 32l32 17.89h4L162 32c12.477 4.197 24.049 10.711 34.11 19.2l.12 36c.71 1.12 1.38 2.25 2 3.41l31.85 18.14a99.16 99.16 0 0 1 0 38.46l-31.84 18.1c-.65 1.15-1.32 2.29-2 3.41l-.16 36A104.59 104.59 0 0 1 162 224l-31.95-17.89z'/></g></svg>",STREAM_STATS: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M1.181 24.55v-3.259c0-8.19 6.576-14.952 14.767-14.98H16c8.13 0 14.819 6.69 14.819 14.819v3.42c0 .625-.515 1.14-1.14 1.14H2.321c-.625 0-1.14-.515-1.14-1.14z'/><path d='M16 6.311v4.56M12.58 25.69l9.12-12.54m4.559 5.7h4.386m-29.266 0H5.74'/></svg>",CLOSE: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M29.928,2.072L2.072,29.928'/><path d='M29.928,29.928L2.072,2.072'/></svg>",CONTROLLER: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M19.193 12.807h3.193m-13.836 0h4.257'/><path d='M10.678 10.678v4.257'/><path d='M13.061 19.193l-5.602 6.359c-.698.698-1.646 1.09-2.633 1.09-2.044 0-3.725-1.682-3.725-3.725a3.73 3.73 0 0 1 .056-.646l2.177-11.194a6.94 6.94 0 0 1 6.799-5.721h11.722c3.795 0 6.918 3.123 6.918 6.918s-3.123 6.918-6.918 6.918h-8.793z'/><path d='M18.939 19.193l5.602 6.359c.698.698 1.646 1.09 2.633 1.09 2.044 0 3.725-1.682 3.725-3.725a3.73 3.73 0 0 0-.056-.646l-2.177-11.194'/></svg>",CREATE_SHORTCUT: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M13.253 3.639c0-.758-.615-1.373-1.373-1.373H3.639c-.758 0-1.373.615-1.373 1.373v8.241c0 .758.615 1.373 1.373 1.373h8.241c.758 0 1.373-.615 1.373-1.373V3.639zm0 16.481c0-.758-.615-1.373-1.373-1.373H3.639c-.758 0-1.373.615-1.373 1.373v8.241c0 .758.615 1.373 1.373 1.373h8.241c.758 0 1.373-.615 1.373-1.373V20.12zm16.481 0c0-.758-.615-1.373-1.373-1.373H20.12c-.758 0-1.373.615-1.373 1.373v8.241c0 .758.615 1.373 1.373 1.373h8.241c.758 0 1.373-.615 1.373-1.373V20.12zM19.262 7.76h9.957'/><path d='M24.24 2.781v9.957'/></svg>",DISPLAY: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M1.238 21.119c0 1.928 1.565 3.493 3.493 3.493H27.27c1.928 0 3.493-1.565 3.493-3.493V5.961c0-1.928-1.565-3.493-3.493-3.493H4.731c-1.928 0-3.493 1.565-3.493 3.493v15.158zm19.683 8.413H11.08'/></svg>",EYE: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' stroke='none ' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><clipPath id='A'><path d='M0 0h32v32H0z'/></clipPath><g clip-path='url(#A)'><path d='M31.908 15.568c-.047-.105-1.176-2.611-3.687-5.121C24.876 7.101 20.651 5.333 16 5.333S7.124 7.101 3.779 10.447c-2.511 2.51-3.646 5.02-3.687 5.121-.123.276-.123.591 0 .867.047.105 1.176 2.609 3.687 5.12 3.345 3.344 7.57 5.112 12.221 5.112s8.876-1.768 12.221-5.112c2.511-2.511 3.64-5.015 3.687-5.12.123-.276.123-.591 0-.867zM16 24.533c-4.104 0-7.689-1.492-10.657-4.433-1.218-1.211-2.254-2.592-3.076-4.1.822-1.508 1.858-2.889 3.076-4.1C8.311 8.959 11.896 7.467 16 7.467s7.689 1.492 10.657 4.433c1.221 1.211 2.259 2.592 3.083 4.1-.961 1.795-5.149 8.533-13.74 8.533zM16 9.6c-3.511 0-6.4 2.889-6.4 6.4s2.889 6.4 6.4 6.4 6.4-2.889 6.4-6.4A6.44 6.44 0 0 0 16 9.6zm0 10.667A4.29 4.29 0 0 1 11.733 16 4.29 4.29 0 0 1 16 11.733 4.29 4.29 0 0 1 20.267 16 4.29 4.29 0 0 1 16 20.267z' fill-rule='nonzero'/></g></svg>",EYE_SLASH: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' stroke='none ' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><clipPath id='A'><path d='M0 0h32v32H0z'/></clipPath><g clip-path='url(#A)'><path d='M6.123 3.549a1.07 1.07 0 0 0-.798-.359c-.585 0-1.067.482-1.067 1.067 0 .27.102.53.286.727l2.565 2.823C2.267 10.779.184 15.36.092 15.568c-.123.276-.123.591 0 .867.047.105 1.176 2.609 3.687 5.12 3.345 3.344 7.57 5.112 12.221 5.112a16.97 16.97 0 0 0 6.943-1.444l2.933 3.228c.202.228.493.359.798.359.585 0 1.067-.482 1.067-1.067a1.07 1.07 0 0 0-.286-.727L6.123 3.549zm6.31 10.112l5.556 6.114c-.612.322-1.294.49-1.986.49a4.29 4.29 0 0 1-4.267-4.266c0-.831.242-1.643.697-2.338zM16 24.533c-4.104 0-7.689-1.492-10.657-4.433A17.73 17.73 0 0 1 2.267 16c.625-1.172 2.621-4.452 6.313-6.584l2.4 2.633c-.878 1.125-1.356 2.512-1.356 3.939 0 3.511 2.89 6.4 6.4 6.4 1.221 0 2.416-.349 3.444-1.005l1.964 2.16a14.92 14.92 0 0 1-5.432.99zm.8-12.724a1.07 1.07 0 0 1-.867-1.048c0-.585.482-1.067 1.067-1.067a1.12 1.12 0 0 1 .2.019c2.784.54 4.896 2.863 5.169 5.686a1.07 1.07 0 0 1-.962 1.161c-.034.002-.067.002-.1 0a1.07 1.07 0 0 1-1.067-.968 4.29 4.29 0 0 0-3.44-3.783zm15.104 4.626c-.056.125-1.407 3.116-4.448 5.84a1.07 1.07 0 0 1-.724.283c-.585 0-1.067-.482-1.067-1.067a1.07 1.07 0 0 1 .368-.806A17.7 17.7 0 0 0 29.74 16a17.73 17.73 0 0 0-3.083-4.103C23.689 8.959 20.104 7.467 16 7.467a15.82 15.82 0 0 0-2.581.209 1.06 1.06 0 0 1-.186.016 1.07 1.07 0 0 1-1.067-1.066 1.07 1.07 0 0 1 .901-1.054A17.89 17.89 0 0 1 16 5.333c4.651 0 8.876 1.768 12.221 5.114 2.511 2.51 3.64 5.016 3.687 5.121.123.276.123.591 0 .867h-.004z' fill-rule='nonzero'/></g></svg>",HOME: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M12.217 30.503V20.414h7.567v10.089h10.089V15.37a1.26 1.26 0 0 0-.369-.892L16.892 1.867a1.26 1.26 0 0 0-1.784 0L2.497 14.478a1.26 1.26 0 0 0-.369.892v15.133h10.089z'/></svg>",LOCAL_CO_OP: "<svg xmlns='http://www.w3.org/2000/svg' width='1em' height='1em' viewBox='0 0 32 32' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round'><g><path d='M24.272 11.165h-3.294l-3.14 3.564c-.391.391-.922.611-1.476.611a2.1 2.1 0 0 1-2.087-2.088 2.09 2.09 0 0 1 .031-.362l1.22-6.274a3.89 3.89 0 0 1 3.81-3.206h6.57c1.834 0 3.439 1.573 3.833 3.295l1.205 6.185a2.09 2.09 0 0 1 .031.362 2.1 2.1 0 0 1-2.087 2.088c-.554 0-1.085-.22-1.476-.611l-3.14-3.564' fill='none' stroke='#fff' stroke-width='2'/><circle cx='22.625' cy='5.874' r='.879'/><path d='M11.022 24.415H7.728l-3.14 3.564c-.391.391-.922.611-1.476.611a2.1 2.1 0 0 1-2.087-2.088 2.09 2.09 0 0 1 .031-.362l1.22-6.274a3.89 3.89 0 0 1 3.81-3.206h6.57c1.834 0 3.439 1.573 3.833 3.295l1.205 6.185a2.09 2.09 0 0 1 .031.362 2.1 2.1 0 0 1-2.087 2.088c-.554 0-1.085-.22-1.476-.611l-3.14-3.564' fill='none' stroke='#fff' stroke-width='2'/><circle cx='9.375' cy='19.124' r='.879'/></g></svg>",NATIVE_MKB: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><g stroke-width='2.1'><path d='m15.817 6h-10.604c-2.215 0-4.013 1.798-4.013 4.013v12.213c0 2.215 1.798 4.013 4.013 4.013h11.21'/><path d='m5.698 20.617h1.124m-1.124-4.517h7.9m-7.881-4.5h7.9m-2.3 9h2.2'/></g><g stroke-width='2.13'><path d='m30.805 13.1c0-3.919-3.181-7.1-7.1-7.1s-7.1 3.181-7.1 7.1v6.4c0 3.919 3.182 7.1 7.1 7.1s7.1-3.181 7.1-7.1z'/><path d='m23.705 14.715v-4.753'/></g></svg>",NEW: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='4' viewBox='0 0 32 32'><path d='M26.875 30.5H5.125c-.663 0-1.208-.545-1.208-1.208V2.708c0-.663.545-1.208 1.208-1.208h14.5l8.458 8.458v19.333c0 .663-.545 1.208-1.208 1.208z'/><path d='M19.625 1.5v8.458h8.458m-15.708 9.667h7.25'/><path d='M16 16v7.25'/></svg>",MANAGE: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='3' viewBox='0 0 32 32'><path d='M10.417 30.271H2.97a1.25 1.25 0 0 1-1.241-1.241v-6.933c.001-.329.131-.644.363-.877L21.223 2.09c.481-.481 1.273-.481 1.754 0l6.933 6.928a1.25 1.25 0 0 1 0 1.755L10.417 30.271z'/><path d='M29.032 30.271H10.417m6.205-23.58l8.687 8.687'/></svg>",COPY: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='4' viewBox='0 0 32 32'><path d='M1.498 6.772h23.73v23.73H1.498zm5.274-5.274h23.73v23.73'/></svg>",TRASH: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='4' viewBox='0 0 32 32'><path d='M29.5 6.182h-27m9.818 7.363v9.818m7.364-9.818v9.818'/><path d='M27.045 6.182V29.5c0 .673-.554 1.227-1.227 1.227H6.182c-.673 0-1.227-.554-1.227-1.227V6.182m17.181 0V3.727a2.47 2.47 0 0 0-2.455-2.455h-7.364a2.47 2.47 0 0 0-2.455 2.455v2.455'/></svg>",CURSOR_TEXT: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='4' viewBox='0 0 32 32'><path d='M16 7.3a5.83 5.83 0 0 1 5.8-5.8h2.9m0 29h-2.9a5.83 5.83 0 0 1-5.8-5.8'/><path d='M7.3 30.5h2.9a5.83 5.83 0 0 0 5.8-5.8V7.3a5.83 5.83 0 0 0-5.8-5.8H7.3'/><path d='M11.65 16h8.7'/></svg>",POWER: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M16 2.445v12.91m7.746-11.619C27.631 6.27 30.2 10.37 30.2 15.355c0 7.79-6.41 14.2-14.2 14.2s-14.2-6.41-14.2-14.2c0-4.985 2.569-9.085 6.454-11.619'/></svg>",QUESTION: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='4' viewBox='0 0 32 32'><g transform='matrix(.256867 0 0 .256867 -16.878964 -18.049342)'><circle cx='128' cy='180' r='12' fill='#fff'/><path d='M128 144v-8c17.67 0 32-12.54 32-28s-14.33-28-32-28-32 12.54-32 28v4' fill='none' stroke='#fff' stroke-width='16'/></g></svg>",REFRESH: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M23.247 12.377h7.247V5.13'/><path d='M23.911 25.663a13.29 13.29 0 0 1-9.119 3.623C7.504 29.286 1.506 23.289 1.506 16S7.504 2.713 14.792 2.713a13.29 13.29 0 0 1 9.395 3.891l6.307 5.772'/></svg>",REMOTE_PLAY: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='4' viewBox='0 0 32 32'><g transform='matrix(.492308 0 0 .581818 -14.7692 -11.6364)'><clipPath id='A'><path d='M30 20h65v55H30z'/></clipPath><g clip-path='url(#A)'><g transform='matrix(.395211 0 0 .334409 11.913 7.01124)'><g transform='matrix(.555556 0 0 .555556 57.8889 -20.2417)' fill='none' stroke='#fff' stroke-width='13.88'><path d='M200 140.564c-42.045-33.285-101.955-33.285-144 0M168 165c-23.783-17.3-56.217-17.3-80 0'/></g><g transform='matrix(-.555556 0 0 -.555556 200.111 262.393)'><g transform='matrix(1 0 0 1 0 11.5642)'><path d='M200 129c-17.342-13.728-37.723-21.795-58.636-24.198C111.574 101.378 80.703 109.444 56 129' fill='none' stroke='#fff' stroke-width='13.88'/></g><path d='M168 165c-23.783-17.3-56.217-17.3-80 0' fill='none' stroke='#fff' stroke-width='13.88'/></g><g transform='matrix(.75 0 0 .75 32 32)'><path d='M24 72h208v93.881H24z' fill='none' stroke='#fff' stroke-linejoin='miter' stroke-width='9.485'/><circle cx='188' cy='128' r='12' stroke-width='10' transform='matrix(.708333 0 0 .708333 71.8333 12.8333)'/><path d='M24.358 103.5h110' fill='none' stroke='#fff' stroke-linecap='butt' stroke-width='10.282'/></g></g></g></g></svg>",CARET_LEFT: "<svg xmlns='http://www.w3.org/2000/svg' width='100%' stroke='#fff' fill='#fff' height='100%' viewBox='0 0 32 32' fill-rule='evenodd' stroke-linejoin='round' stroke-miterlimit='2'><path d='M6.755 1.924l-6 13.649c-.119.27-.119.578 0 .849l6 13.649c.234.533.857.775 1.389.541s.775-.857.541-1.389L2.871 15.997 8.685 2.773c.234-.533-.008-1.155-.541-1.389s-1.155.008-1.389.541z'/></svg>",CARET_RIGHT: "<svg xmlns='http://www.w3.org/2000/svg' width='100%' stroke='#fff' fill='#fff' height='100%' viewBox='0 0 32 32' fill-rule='evenodd' stroke-linejoin='round' stroke-miterlimit='2'><path d='M2.685 1.924l6 13.649c.119.27.119.578 0 .849l-6 13.649c-.234.533-.857.775-1.389.541s-.775-.857-.541-1.389l5.813-13.225L.755 2.773c-.234-.533.008-1.155.541-1.389s1.155.008 1.389.541z'/></svg>",SCREENSHOT: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><g transform='matrix(.150985 0 0 .150985 -3.32603 -2.72209)' fill='none' stroke='#fff' stroke-width='16'><path d='M208 208H48c-8.777 0-16-7.223-16-16V80c0-8.777 7.223-16 16-16h32l16-24h64l16 24h32c8.777 0 16 7.223 16 16v112c0 8.777-7.223 16-16 16z'/><circle cx='128' cy='132' r='36'/></g></svg>",SPEAKER_MUTED: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' stroke='none' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M5.462 3.4c-.205-.23-.499-.363-.808-.363-.592 0-1.079.488-1.079 1.08a1.08 1.08 0 0 0 .289.736l4.247 4.672H2.504a2.17 2.17 0 0 0-2.16 2.16v8.637a2.17 2.17 0 0 0 2.16 2.16h6.107l9.426 7.33a1.08 1.08 0 0 0 .662.227c.592 0 1.08-.487 1.08-1.079v-6.601l5.679 6.247a1.08 1.08 0 0 0 .808.363c.592 0 1.08-.487 1.08-1.079a1.08 1.08 0 0 0-.29-.736L5.462 3.4zm-2.958 8.285h5.398v8.637H2.504v-8.637zM17.62 26.752l-7.558-5.878V11.67l7.558 8.313v6.769zm5.668-8.607c1.072-1.218 1.072-3.063 0-4.281a1.08 1.08 0 0 1-.293-.74c0-.592.487-1.079 1.079-1.079a1.08 1.08 0 0 1 .834.393 5.42 5.42 0 0 1 0 7.137 1.08 1.08 0 0 1-.81.365c-.593 0-1.08-.488-1.08-1.08 0-.263.096-.517.27-.715zM12.469 7.888c-.147-.19-.228-.423-.228-.663a1.08 1.08 0 0 1 .417-.853l5.379-4.184a1.08 1.08 0 0 1 .662-.227c.593 0 1.08.488 1.08 1.08v10.105c0 .593-.487 1.08-1.08 1.08s-1.079-.487-1.079-1.08V5.255l-3.636 2.834c-.469.362-1.153.273-1.515-.196v-.005zm19.187 8.115a10.79 10.79 0 0 1-2.749 7.199 1.08 1.08 0 0 1-.793.347c-.593 0-1.08-.487-1.08-1.079 0-.26.094-.511.264-.708 2.918-3.262 2.918-8.253 0-11.516-.184-.2-.287-.461-.287-.733 0-.592.487-1.08 1.08-1.08a1.08 1.08 0 0 1 .816.373 10.78 10.78 0 0 1 2.749 7.197z' fill-rule='nonzero'/></svg>",TOUCH_CONTROL_ENABLE: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' viewBox='0 0 32 32' fill-rule='evenodd' stroke-linejoin='round' stroke-miterlimit='2'><path d='M30.021 9.448a.89.89 0 0 0-.889-.889H2.909a.89.89 0 0 0-.889.889v13.146a.89.89 0 0 0 .889.888h26.223a.89.89 0 0 0 .889-.888V9.448z' fill='none' stroke='#fff' stroke-width='2.083'/><path d='M8.147 11.981l-.053-.001-.054.001c-.55.028-.988.483-.988 1.04v6c0 .575.467 1.042 1.042 1.042l.053-.001c.55-.028.988-.484.988-1.04v-6a1.04 1.04 0 0 0-.988-1.04z'/><path d='M11.147 14.981l-.054-.001h-6a1.04 1.04 0 1 0 0 2.083h6c.575 0 1.042-.467 1.042-1.042a1.04 1.04 0 0 0-.988-1.04z'/><circle cx='25.345' cy='18.582' r='2.561' fill='none' stroke='#fff' stroke-width='1.78' transform='matrix(1.17131 0 0 1.17131 -5.74235 -5.74456)'/></svg>",TOUCH_CONTROL_DISABLE: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' viewBox='0 0 32 32' fill-rule='evenodd' stroke-linejoin='round' stroke-miterlimit='2'><g fill='none' stroke='#fff'><path d='M6.021 5.021l20 22' stroke-width='2'/><path d='M8.735 8.559H2.909a.89.89 0 0 0-.889.889v13.146a.89.89 0 0 0 .889.888h19.34m4.289 0h2.594a.89.89 0 0 0 .889-.888V9.448a.89.89 0 0 0-.889-.889H12.971' stroke-miterlimit='1.5' stroke-width='2.083'/></g><path d='M8.147 11.981l-.053-.001-.054.001c-.55.028-.988.483-.988 1.04v6c0 .575.467 1.042 1.042 1.042l.053-.001c.55-.028.988-.484.988-1.04v-6a1.04 1.04 0 0 0-.988-1.04z'/><path d='M11.147 14.981l-.054-.001h-6a1.04 1.04 0 1 0 0 2.083h6c.575 0 1.042-.467 1.042-1.042a1.04 1.04 0 0 0-.988-1.04z'/><circle cx='25.345' cy='18.582' r='2.561' fill='none' stroke='#fff' stroke-width='1.78' transform='matrix(1.17131 0 0 1.17131 -5.74235 -5.74456)'/></svg>",MICROPHONE: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M21.368 6.875A5.37 5.37 0 0 0 16 1.507a5.37 5.37 0 0 0-5.368 5.368v8.588A5.37 5.37 0 0 0 16 20.831a5.37 5.37 0 0 0 5.368-5.368V6.875zM16 25.125v5.368m9.662-15.03c0 5.3-4.362 9.662-9.662 9.662s-9.662-4.362-9.662-9.662'/></svg>",MICROPHONE_MUTED: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M16 25.125v5.368M5.265 4.728l21.471 23.618m-4.789-5.267c-1.698 1.326-3.793 2.047-5.947 2.047-5.3 0-9.662-4.362-9.662-9.662'/><path d='M25.662 15.463a9.62 9.62 0 0 1-.978 4.242m-5.64.187c-.895.616-1.957.943-3.043.939-2.945 0-5.368-2.423-5.368-5.368v-4.831m.442-5.896A5.38 5.38 0 0 1 16 1.507c2.945 0 5.368 2.423 5.368 5.368v8.588c0 .188-.01.375-.03.562'/></svg>",BATTERY: "<svg xmlns='http://www.w3.org/2000/svg' fill='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' stroke-miterlimit='2' viewBox='0 0 32 32'><path d='M24.774 6.71H3.097C1.398 6.71 0 8.108 0 9.806v12.387c0 1.699 1.398 3.097 3.097 3.097h21.677c1.699 0 3.097-1.398 3.097-3.097V9.806c0-1.699-1.398-3.097-3.097-3.097zm1.032 15.484a1.04 1.04 0 0 1-1.032 1.032H3.097a1.04 1.04 0 0 1-1.032-1.032V9.806a1.04 1.04 0 0 1 1.032-1.032h21.677a1.04 1.04 0 0 1 1.032 1.032v12.387zm-2.065-10.323v8.258a1.04 1.04 0 0 1-1.032 1.032H5.161a1.04 1.04 0 0 1-1.032-1.032v-8.258a1.04 1.04 0 0 1 1.032-1.032H22.71a1.04 1.04 0 0 1 1.032 1.032zm8.258 0v8.258a1.04 1.04 0 0 1-1.032 1.032 1.04 1.04 0 0 1-1.032-1.032v-8.258a1.04 1.04 0 0 1 1.032-1.032A1.04 1.04 0 0 1 32 11.871z' fill-rule='nonzero'/></svg>",PLAYTIME: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><g transform='matrix(.150026 0 0 .150026 -3.20332 -3.20332)' fill='none' stroke='#fff' stroke-width='16'><circle cx='128' cy='128' r='96'/><path d='M128 72v56h56'/></g></svg>",SERVER: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M9.773 16c0-5.694 4.685-10.379 10.379-10.379S30.53 10.306 30.53 16s-4.685 10.379-10.379 10.379H8.735c-3.982-.005-7.256-3.283-7.256-7.265s3.28-7.265 7.265-7.265c.606 0 1.21.076 1.797.226' fill='none' stroke='#fff' stroke-width='2.076'/></svg>",DOWNLOAD: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M16 19.955V1.5m14.5 18.455v9.227c0 .723-.595 1.318-1.318 1.318H2.818c-.723 0-1.318-.595-1.318-1.318v-9.227'/><path d='M22.591 13.364L16 19.955l-6.591-6.591'/></svg>",UPLOAD: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M16 19.905V1.682m14.318 18.223v9.112a1.31 1.31 0 0 1-1.302 1.302H2.983a1.31 1.31 0 0 1-1.302-1.302v-9.112'/><path d='M9.492 8.19L16 1.682l6.508 6.508'/></svg>",AUDIO: "<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='#fff' fill-rule='evenodd' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' viewBox='0 0 32 32'><path d='M8.964 21.417h-6.5a1.09 1.09 0 0 1-1.083-1.083v-8.667a1.09 1.09 0 0 1 1.083-1.083h6.5L18.714 3v26l-9.75-7.583z'/><path d='M8.964 10.583v10.833m15.167-8.28a4.35 4.35 0 0 1 0 5.728M28.149 9.5a9.79 9.79 0 0 1 0 13'/></svg>"};
class GameSettingsStorage extends BaseSettingsStorage {constructor(id) {super(`${"BetterXcloud.Stream"}.${id}`, StreamSettingsStorage.DEFINITIONS);}isEmpty() {return Object.keys(this.settings).length === 0;}}
class ControllerCustomizationsTable extends BasePresetsTable {static instance;static getInstance = () => ControllerCustomizationsTable.instance ?? (ControllerCustomizationsTable.instance = new ControllerCustomizationsTable(LocalDb.TABLE_CONTROLLER_CUSTOMIZATIONS));TABLE_PRESETS = LocalDb.TABLE_CONTROLLER_CUSTOMIZATIONS;DEFAULT_PRESETS = {[-1]: {id: -1,name: "ABXY ⇄ BAYX",data: {mapping: {0: 1,1: 0,2: 3,3: 2},settings: {leftStickDeadzone: [0, 100],rightStickDeadzone: [0, 100],leftTriggerRange: [0, 100],rightTriggerRange: [0, 100],vibrationIntensity: 100}}}};BLANK_PRESET_DATA = {mapping: {},settings: {leftTriggerRange: [0, 100],rightTriggerRange: [0, 100],leftStickDeadzone: [0, 100],rightStickDeadzone: [0, 100],vibrationIntensity: 100}};DEFAULT_PRESET_ID = 0;}
class ControllerShortcutsTable extends BasePresetsTable {static instance;static getInstance = () => ControllerShortcutsTable.instance ?? (ControllerShortcutsTable.instance = new ControllerShortcutsTable);LOG_TAG = "ControllerShortcutsTable";TABLE_PRESETS = LocalDb.TABLE_CONTROLLER_SHORTCUTS;DEFAULT_PRESETS = {[-1]: {id: -1,name: "Type A",data: {mapping: {3: AppInterface ? "device.volume.inc" : "stream.volume.inc",0: AppInterface ? "device.volume.dec" : "stream.volume.dec",2: "stream.stats.toggle",1: AppInterface ? "device.sound.toggle" : "stream.sound.toggle",5: "stream.screenshot.capture",9: "stream.menu.show"}}},[-2]: {id: -2,name: "Type B",data: {mapping: {12: AppInterface ? "device.volume.inc" : "stream.volume.inc",13: AppInterface ? "device.volume.dec" : "stream.volume.dec",15: "stream.stats.toggle",14: AppInterface ? "device.sound.toggle" : "stream.sound.toggle",4: "stream.screenshot.capture",8: "stream.menu.show"}}}};BLANK_PRESET_DATA = {mapping: {}};DEFAULT_PRESET_ID = -1;constructor() {super(LocalDb.TABLE_CONTROLLER_SHORTCUTS);BxLogger.info(this.LOG_TAG, "constructor()");}}
class BaseStreamPlayer {logTag;playerType;elementType;$video;options = {processing: "usm",sharpness: 0,brightness: 1,contrast: 1,saturation: 1};isStopped = !1;constructor(playerType, elementType, $video, logTag) {this.playerType = playerType, this.elementType = elementType, this.$video = $video, this.logTag = logTag;}init() {BxLogger.info(this.logTag, "Initialize");}updateOptions(newOptions, refresh = !1) {this.options = Object.assign(this.options, newOptions), refresh && this.refreshPlayer();}}
class BaseCanvasPlayer extends BaseStreamPlayer {$canvas;targetFps = 60;frameInterval = 0;lastFrameTime = 0;animFrameId = null;frameCallback;boundDrawFrame;constructor(playerType, $video, logTag) {super(playerType, "canvas", $video, logTag);let $canvas = document.createElement("canvas");$canvas.width = $video.videoWidth, $canvas.height = $video.videoHeight, this.$canvas = $canvas, $video.insertAdjacentElement("afterend", this.$canvas);let frameCallback;if ("requestVideoFrameCallback" in HTMLVideoElement.prototype) {let $video2 = this.$video;frameCallback = $video2.requestVideoFrameCallback.bind($video2);} else frameCallback = window.requestAnimationFrame.bind(window);this.frameCallback = frameCallback, this.boundDrawFrame = this.drawFrame.bind(this);}async init() {super.init(), await this.setupShaders(), this.setupRendering();}setTargetFps(target) {this.targetFps = target, this.lastFrameTime = 0, this.frameInterval = target ? Math.floor(1000 / target) : 0;}getCanvas() {return this.$canvas;}destroy() {if (BxLogger.info(this.logTag, "Destroy"), this.isStopped = !0, this.animFrameId) {if ("requestVideoFrameCallback" in HTMLVideoElement.prototype) this.$video.cancelVideoFrameCallback(this.animFrameId);else cancelAnimationFrame(this.animFrameId);this.animFrameId = null;}if (this.$canvas.isConnected) this.$canvas.remove();this.$canvas.width = 1, this.$canvas.height = 1;}toFilterId(processing) {return processing === "cas" ? 2 : 1;}shouldDraw() {if (this.targetFps >= 60) return !0;else if (this.targetFps === 0) return !1;let currentTime = performance.now();if (currentTime - this.lastFrameTime < this.frameInterval) return !1;return this.lastFrameTime = currentTime, !0;}drawFrame() {if (this.isStopped) return;if (this.animFrameId = this.frameCallback(this.boundDrawFrame), !this.shouldDraw()) return;this.updateFrame();}setupRendering() {this.animFrameId = this.frameCallback(this.boundDrawFrame);}}
class WebGPUPlayer extends BaseCanvasPlayer {static device;context;pipeline;sampler;bindGroup;optionsUpdated = !1;paramsBuffer;vertexBuffer;static async prepare() {if (!BX_FLAGS.EnableWebGPURenderer || !navigator.gpu) {BxEventBus.Script.emit("webgpu.ready", {});return;}try {let adapter = await navigator.gpu.requestAdapter();if (adapter) WebGPUPlayer.device = await adapter.requestDevice(), WebGPUPlayer.device?.addEventListener("uncapturederror", (e) => {console.error(e.error.message);});} catch (ex) {alert(ex);}BxEventBus.Script.emit("webgpu.ready", {});}constructor($video) {super("webgpu", $video, "WebGPUPlayer");}setupShaders() {if (this.context = this.$canvas.getContext("webgpu"), !this.context) {alert("Can't initiate context");return;}let format = navigator.gpu.getPreferredCanvasFormat();this.context.configure({device: WebGPUPlayer.device,format,alphaMode: "opaque"}), this.vertexBuffer = WebGPUPlayer.device.createBuffer({label: "vertex buffer",size: 24,usage: GPUBufferUsage.VERTEX,mappedAtCreation: !0});let mappedRange = this.vertexBuffer.getMappedRange();new Float32Array(mappedRange).set([-1,3,-1,-1,3,-1]), this.vertexBuffer.unmap();let shaderModule = WebGPUPlayer.device.createShaderModule({ code: `struct Params {filterId: f32,sharpness: f32,brightness: f32,contrast: f32,saturation: f32,};struct VertexOutput {@builtin(position) position: vec4<f32>,@location(0) uv: vec2<f32>,};@group(0) @binding(0) var ourSampler: sampler;
@group(0) @binding(1) var ourTexture: texture_external;
@group(0) @binding(2) var<uniform> ourParams: Params;
const FILTER_UNSHARP_MASKING: f32 = 1.0;const CAS_CONTRAST_PEAK: f32 = 0.8 * -3.0 + 8.0;const LUMINOSITY_FACTOR = vec3(0.299, 0.587, 0.114);@vertex
fn vsMain(@location(0) pos: vec2<f32>) -> VertexOutput {var out: VertexOutput;out.position = vec4(pos, 0.0, 1.0);out.uv = (vec2(pos.x, 1.0 - (pos.y + 1.0)) + vec2(1.0, 1.0)) * 0.5;return out;}fn clarityBoost(coord: vec2<f32>, texSize: vec2<f32>, e: vec3<f32>) -> vec3<f32> {let texelSize = 1.0 / texSize;let a = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2(-1.0,  1.0)).rgb;let b = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2( 0.0,  1.0)).rgb;let c = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2( 1.0,  1.0)).rgb;let d = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2(-1.0,  0.0)).rgb;let f = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2( 1.0,  0.0)).rgb;let g = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2(-1.0, -1.0)).rgb;let h = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2( 0.0, -1.0)).rgb;let i = textureSampleBaseClampToEdge(ourTexture, ourSampler, coord + texelSize * vec2( 1.0, -1.0)).rgb;if ourParams.filterId == FILTER_UNSHARP_MASKING {let gaussianBlur = (a + c + g + i) * 1.0 + (b + d + f + h) * 2.0 + e * 4.0;let blurred = gaussianBlur / 16.0;return e + (e - blurred) * (ourParams.sharpness / 3.0);}let minRgb = min(min(min(d, e), min(f, b)), h) + min(min(a, c), min(g, i));let maxRgb = max(max(max(d, e), max(f, b)), h) + max(max(a, c), max(g, i));let reciprocalMaxRgb = 1.0 / maxRgb;var amplifyRgb = clamp(min(minRgb, 2.0 - maxRgb) * reciprocalMaxRgb, vec3(0.0), vec3(1.0));amplifyRgb = 1.0 / sqrt(amplifyRgb);let weightRgb = -(1.0 / (amplifyRgb * CAS_CONTRAST_PEAK));let reciprocalWeightRgb = 1.0 / (4.0 * weightRgb + 1.0);let window = b + d + f + h;let outColor = clamp((window * weightRgb + e) * reciprocalWeightRgb, vec3(0.0), vec3(1.0));return mix(e, outColor, ourParams.sharpness / 2.0);}@fragment
fn fsMain(input: VertexOutput) -> @location(0) vec4<f32> {let texSize = vec2<f32>(textureDimensions(ourTexture));let center = textureSampleBaseClampToEdge(ourTexture, ourSampler, input.uv);var adjustedRgb = clarityBoost(input.uv, texSize, center.rgb);let gray = dot(adjustedRgb, LUMINOSITY_FACTOR);adjustedRgb = mix(vec3(gray), adjustedRgb, ourParams.saturation);adjustedRgb = (adjustedRgb - 0.5) * ourParams.contrast + 0.5;adjustedRgb *= ourParams.brightness;return vec4(adjustedRgb, 1.0);}` });this.pipeline = WebGPUPlayer.device.createRenderPipeline({layout: "auto",vertex: {module: shaderModule,entryPoint: "vsMain",buffers: [{arrayStride: 8,attributes: [{format: "float32x2",offset: 0,shaderLocation: 0}]}]},fragment: {module: shaderModule,entryPoint: "fsMain",targets: [{ format }]},primitive: { topology: "triangle-list" }}), this.sampler = WebGPUPlayer.device.createSampler({ magFilter: "linear", minFilter: "linear" }), this.updateCanvas();}prepareUniformBuffer(value, classType) {let uniform = new classType(value), uniformBuffer = WebGPUPlayer.device.createBuffer({size: uniform.byteLength,usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});return WebGPUPlayer.device.queue.writeBuffer(uniformBuffer, 0, uniform), uniformBuffer;}updateCanvas() {let externalTexture = WebGPUPlayer.device.importExternalTexture({ source: this.$video });if (!this.optionsUpdated) this.paramsBuffer = this.prepareUniformBuffer([this.toFilterId(this.options.processing),this.options.sharpness,this.options.brightness / 100,this.options.contrast / 100,this.options.saturation / 100], Float32Array), this.optionsUpdated = !0;this.bindGroup = WebGPUPlayer.device.createBindGroup({layout: this.pipeline.getBindGroupLayout(0),entries: [{ binding: 0, resource: this.sampler },{ binding: 1, resource: externalTexture },{ binding: 2, resource: { buffer: this.paramsBuffer } }]});}updateFrame() {this.updateCanvas();let commandEncoder = WebGPUPlayer.device.createCommandEncoder(), passEncoder = commandEncoder.beginRenderPass({colorAttachments: [{view: this.context.getCurrentTexture().createView(),loadOp: "clear",storeOp: "store",clearValue: [0, 0, 0, 1]}]});passEncoder.setPipeline(this.pipeline), passEncoder.setBindGroup(0, this.bindGroup), passEncoder.setVertexBuffer(0, this.vertexBuffer), passEncoder.draw(3), passEncoder.end(), WebGPUPlayer.device.queue.submit([commandEncoder.finish()]);}refreshPlayer() {this.optionsUpdated = !1, this.updateCanvas();}destroy() {if (super.destroy(), this.isStopped = !0, this.pipeline = null, this.bindGroup = null, this.sampler = null, this.paramsBuffer?.destroy(), this.paramsBuffer = null, this.vertexBuffer?.destroy(), this.vertexBuffer = null, this.context) this.context.unconfigure(), this.context = null;console.log("WebGPU context successfully freed.");}}
class StreamSettingsStorage extends BaseSettingsStorage {static DEFINITIONS = {"deviceVibration.mode": {requiredVariants: "full",label: t("device-vibration"),default: "off",options: {off: t("off"),on: t("on"),auto: t("device-vibration-not-using-gamepad")}},"deviceVibration.intensity": {requiredVariants: "full",label: t("vibration-intensity"),default: 50,min: 10,max: 100,params: {steps: 10,suffix: "%",exactTicks: 20}},"controller.pollingRate": {requiredVariants: "full",label: t("polling-rate"),default: 4,min: 4,max: 60,params: {steps: 4,exactTicks: 20,reverse: !0,customTextValue(value) {value = parseInt(value);let text = +(1000 / value).toFixed(2) + " Hz";if (value === 4) text = `${text} (${t("default")})`;return text;}}},"controller.settings": {default: {}},"nativeMkb.scroll.sensitivityX": {requiredVariants: "full",label: t("horizontal-scroll-sensitivity"),default: 0,min: 0,max: 1e4,params: {steps: 10,exactTicks: 2000,customTextValue: (value) => {if (!value) return t("default");return (value / 100).toFixed(1) + "x";}}},"nativeMkb.scroll.sensitivityY": {requiredVariants: "full",label: t("vertical-scroll-sensitivity"),default: 0,min: 0,max: 1e4,params: {steps: 10,exactTicks: 2000,customTextValue: (value) => {if (!value) return t("default");return (value / 100).toFixed(1) + "x";}}},"mkb.p1.preset.mappingId": {requiredVariants: "full",default: -1},"mkb.p1.slot": {requiredVariants: "full",default: 1,min: 1,max: 4,params: {hideSlider: !0}},"mkb.p2.preset.mappingId": {requiredVariants: "full",default: 0},"mkb.p2.slot": {requiredVariants: "full",default: 0,min: 0,max: 4,params: {hideSlider: !0,customTextValue(value) {return value = parseInt(value), value === 0 ? t("off") : value.toString();}}},"keyboardShortcuts.preset.inGameId": {requiredVariants: "full",default: -1},"video.player.type": {label: t("renderer"),default: "default",options: {default: t("default"),webgl2: t("webgl2"),webgpu: `${t("webgpu")} (${t("experimental")})`},suggest: {lowest: "default",highest: "webgl2"},ready: (setting) => {BxEventBus.Script.on("webgpu.ready", () => {if (!WebGPUPlayer.device) delete setting.options["webgpu"];});}},"video.processing": {label: t("clarity-boost"),default: "usm",options: {usm: t("unsharp-masking"),cas: t("amd-fidelity-cas")},suggest: {lowest: "usm",highest: "cas"}},"video.processing.mode": {label: t("clarity-boost-mode"),default: "performance",options: {performance: t("performance"),quality: t("quality")},suggest: {lowest: "performance",highest: "quality"}},"video.player.powerPreference": {label: t("renderer-configuration"),default: "default",options: {default: t("default"),"low-power": t("battery-saving"),"high-performance": t("high-performance")},suggest: {highest: "low-power"}},"video.maxFps": {label: t("limit-fps"),default: 60,min: 10,max: 60,params: {steps: 10,exactTicks: 10,customTextValue: (value) => {return value = parseInt(value), value === 60 ? t("unlimited") : value + "fps";}}},"video.processing.sharpness": {label: t("sharpness"),default: 0,min: 0,max: 10,params: {exactTicks: 2,customTextValue: (value) => {return value = parseInt(value), value === 0 ? t("off") : value.toString();}},suggest: {lowest: 0,highest: 2}},"video.ratio": {label: t("aspect-ratio"),note: STATES.browser.capabilities.touch ? t("aspect-ratio-note") : void 0,default: "16:9",options: {"16:9": `16:9 (${t("default")})`,"16:10": "16:10","18:9": "18:9","20:9": "20:9","21:9": "21:9","3:2": "3:2","4:3": "4:3","5:4": "5:4",fill: t("stretch")}},"video.position": {label: t("position"),note: STATES.browser.capabilities.touch ? t("aspect-ratio-note") : void 0,default: "center",options: {top: t("top"),"top-half": t("top-half"),center: `${t("center")} (${t("default")})`,"bottom-half": t("bottom-half"),bottom: t("bottom")}},"video.saturation": {label: t("saturation"),default: 100,min: 50,max: 150,params: {suffix: "%",ticks: 25}},"video.contrast": {label: t("contrast"),default: 100,min: 50,max: 150,params: {suffix: "%",ticks: 25}},"video.brightness": {label: t("brightness"),default: 100,min: 50,max: 150,params: {suffix: "%",ticks: 25}},"audio.volume": {label: t("volume"),default: 100,min: 0,max: 600,params: {steps: 10,suffix: "%",ticks: 100}},"stats.items": {label: t("stats"),default: ["ping", "fps", "btr", "dt", "pl", "fl"],multipleOptions: {time: t("clock"),play: t("playtime"),batt: t("battery"),ping: t("stat-ping"),jit: t("jitter"),res: t("resolution"),fps: t("stat-fps"),btr: t("stat-bitrate"),dt: t("stat-decode-time"),pl: t("stat-packets-lost"),fl: t("stat-frames-lost"),dl: t("downloaded"),ul: t("uploaded")},params: {size: 0},ready: (setting) => {let multipleOptions = setting.multipleOptions;if (!STATES.browser.capabilities.batteryApi) delete multipleOptions["batt"];for (let key in multipleOptions)multipleOptions[key] = key.toUpperCase() + ": " + multipleOptions[key];}},"stats.showWhenPlaying": {label: t("show-stats-on-startup"),default: !1},"stats.quickGlance.enabled": {label: "👀 " + t("enable-quick-glance-mode"),default: !0},"stats.position": {label: t("position"),default: "top-right",options: {"top-left": t("top-left"),"top-center": t("top-center"),"top-right": t("top-right")}},"stats.textSize": {label: t("text-size"),default: "0.9rem",options: {"0.9rem": t("small"),"1.0rem": t("normal"),"1.1rem": t("large")}},"stats.opacity.all": {label: t("opacity"),default: 80,min: 50,max: 100,params: {steps: 10,suffix: "%",ticks: 10}},"stats.opacity.background": {label: t("background-opacity"),default: 100,min: 0,max: 100,params: {steps: 10,suffix: "%",ticks: 10}},"stats.colors": {label: t("conditional-formatting"),default: !1},"localCoOp.enabled": {requiredVariants: "full",label: t("enable-local-co-op-support"),labelIcon: BxIcon.LOCAL_CO_OP,default: !1,note: () => CE("div", !1, CE("a", {href: "https://github.com/redphx/better-xcloud/discussions/275",target: "_blank"}, t("enable-local-co-op-support-note")), CE("br"), "⚠️ " + t("unexpected-behavior"))}};gameSettings = {};xboxTitleId = -1;constructor() {super("BetterXcloud.Stream", StreamSettingsStorage.DEFINITIONS);}setGameId(id) {this.xboxTitleId = id;}getGameSettings(id) {if (id > -1) {if (!this.gameSettings[id]) {let gameStorage = new GameSettingsStorage(id);this.gameSettings[id] = gameStorage;for (let key in gameStorage.settings)this.getSettingByGame(id, key);}return this.gameSettings[id];}return null;}getSetting(key, checkUnsupported) {return this.getSettingByGame(this.xboxTitleId, key, checkUnsupported);}getSettingByGame(id, key, checkUnsupported) {let gameSettings = this.getGameSettings(id);if (gameSettings?.hasSetting(key)) {let gameValue = gameSettings.getSetting(key, checkUnsupported), globalValue = super.getSetting(key, checkUnsupported);if (globalValue === gameValue) this.deleteSettingByGame(id, key), gameValue = globalValue;return gameValue;}return super.getSetting(key, checkUnsupported);}setSetting(key, value, origin) {return this.setSettingByGame(this.xboxTitleId, key, value, origin);}setSettingByGame(id, key, value, origin) {let gameSettings = this.getGameSettings(id);if (gameSettings) return BxLogger.info("setSettingByGame", id, key, value), gameSettings.setSetting(key, value, origin);return BxLogger.info("setSettingByGame", id, key, value), super.setSetting(key, value, origin);}deleteSettingByGame(id, key) {let gameSettings = this.getGameSettings(id);if (gameSettings) return gameSettings.deleteSetting(key);return !1;}hasGameSetting(id, key) {let gameSettings = this.getGameSettings(id);return !!(gameSettings && gameSettings.hasSetting(key));}getControllerSetting(gamepadId) {let controllerSetting = this.getSetting("controller.settings")[gamepadId];if (!controllerSetting) controllerSetting = {};if (!controllerSetting.hasOwnProperty("shortcutPresetId")) controllerSetting.shortcutPresetId = -1;if (!controllerSetting.hasOwnProperty("customizationPresetId")) controllerSetting.customizationPresetId = 0;return controllerSetting;}}
function migrateStreamSettings() {let storage = window.localStorage, globalSettings = JSON.parse(storage.getItem("BetterXcloud") || "{}"), streamSettings = JSON.parse(storage.getItem("BetterXcloud.Stream") || "{}"), modified2 = !1;for (let key in globalSettings)if (isStreamPref(key)) {if (!streamSettings.hasOwnProperty(key)) streamSettings[key] = globalSettings[key];delete globalSettings[key], modified2 = !0;}if (modified2) storage.setItem("BetterXcloud", JSON.stringify(globalSettings)), storage.setItem("BetterXcloud.Stream", JSON.stringify(streamSettings));}
migrateStreamSettings();
var STORAGE = {Global: new GlobalSettingsStorage,Stream: new StreamSettingsStorage}, streamSettingsStorage = STORAGE.Stream, getStreamPrefDefinition = streamSettingsStorage.getDefinition.bind(streamSettingsStorage), getStreamPref = streamSettingsStorage.getSetting.bind(streamSettingsStorage), setStreamPref = streamSettingsStorage.setSetting.bind(streamSettingsStorage), getGamePref = streamSettingsStorage.getSettingByGame.bind(streamSettingsStorage), setGamePref = streamSettingsStorage.setSettingByGame.bind(streamSettingsStorage), setGameIdPref = streamSettingsStorage.setGameId.bind(streamSettingsStorage), hasGamePref = streamSettingsStorage.hasGameSetting.bind(streamSettingsStorage);
STORAGE.Stream = streamSettingsStorage;
var globalSettingsStorage = STORAGE.Global, getGlobalPrefDefinition = globalSettingsStorage.getDefinition.bind(globalSettingsStorage), getGlobalPref = globalSettingsStorage.getSetting.bind(globalSettingsStorage), setGlobalPref = globalSettingsStorage.setSetting.bind(globalSettingsStorage);
function isGlobalPref(prefKey) {return ALL_PREFS.global.includes(prefKey);}
function isStreamPref(prefKey) {return ALL_PREFS.stream.includes(prefKey);}
function getPrefInfo(prefKey) {if (isGlobalPref(prefKey)) return {storage: STORAGE.Global,definition: getGlobalPrefDefinition(prefKey)};else if (isStreamPref(prefKey)) return {storage: STORAGE.Stream,definition: getStreamPrefDefinition(prefKey)};return alert("Missing pref definition: " + prefKey), {};}
function setPref(prefKey, value, origin) {if (isGlobalPref(prefKey)) setGlobalPref(prefKey, value, origin);else if (isStreamPref(prefKey)) setStreamPref(prefKey, value, origin);}
function checkForUpdate() {if (SCRIPT_VERSION.includes("beta")) return;fetch("https://api.github.com/repos/redphx/better-xcloud/releases/latest").then((response) => response.json()).then((json) => {setGlobalPref("version.latest", json.tag_name.substring(1), "direct"), setGlobalPref("version.current", SCRIPT_VERSION, "direct");});let CHECK_INTERVAL_SECONDS = 7200, currentVersion = getGlobalPref("version.current"), lastCheck = getGlobalPref("version.lastCheck"), now = Math.round(+new Date / 1000);if (currentVersion === SCRIPT_VERSION && now - lastCheck < CHECK_INTERVAL_SECONDS) return;setGlobalPref("version.lastCheck", now, "direct"), Translations.updateTranslations(currentVersion === SCRIPT_VERSION);}
function disablePwa() {if (!(window.navigator.orgUserAgent || window.navigator.userAgent || "").toLowerCase()) return;Object.defineProperty(window.navigator, "standalone", {value: !0, configurable: !0}); try{ Object.defineProperty(Navigator.prototype, "standalone", {get: function(){ return !0; }, configurable: !0}); }catch(e){}}
function hashCode(str) {let hash = 0;for (let i = 0, len = str.length;i < len; i++) {let chr = str.charCodeAt(i);hash = (hash << 5) - hash + chr, hash |= 0;}return hash;}
function renderString(str, obj) {return str.replace(/\$\{([A-Za-z0-9_$]+)\}|\$([A-Za-z0-9_$]+)\$/g, (match, p1, p2) => {let name = p1 || p2;return name in obj ? obj[name] : match;});}
function ceilToNearest(value, interval) {return Math.ceil(value / interval) * interval;}
function floorToNearest(value, interval) {return Math.floor(value / interval) * interval;}
async function copyToClipboard(text, showToast = !0) {try {return await navigator.clipboard.writeText(text), showToast && Toast.show("Copied to clipboard", "", { instant: !0 }), !0;} catch (err) {console.error("Failed to copy: ", err), showToast && Toast.show("Failed to copy", "", { instant: !0 });}return !1;}
function productTitleToSlug(title) {return title.replace(/[;,/?:@&=+_`~$%#^*()!^™\xae\xa9]/g, "").replace(/\|/g, "-").replace(/ {2,}/g, " ").trim().substr(0, 50).replace(/ /g, "-").toLowerCase();}
function parseDetailsPath(path) {let matches = /\/games\/(?<titleSlug>[^\/]+)\/(?<productId>\w+)/.exec(path);if (!matches?.groups) return {};let titleSlug = matches.groups.titleSlug.replaceAll("|", "-"), productId = matches.groups.productId;return { titleSlug, productId };}
function clearAllData() {for (let i = localStorage.length - 1;i >= 0; i--) {let key = localStorage.key(i);if (!key) continue;if (key.startsWith("BetterXcloud") || key.startsWith("better_xcloud")) localStorage.removeItem(key);}try {indexedDB.deleteDatabase(LocalDb.DB_NAME);} catch (e) {}alert(t("clear-data-success"));}
function containsAll(arr, values) {return values.every((val) => arr.includes(val));}
function blockAllNotifications() {let blockFeatures = getGlobalPref("block.features");return containsAll(blockFeatures, ["friends", "notifications-achievements", "notifications-invites"]);}
function blockSomeNotifications() {let blockFeatures = getGlobalPref("block.features");if (blockAllNotifications()) return !1;return ["friends", "notifications-achievements", "notifications-invites"].some((value) => blockFeatures.includes(value));}
function isPlainObject(input) {return typeof input === "object" && input !== null && input.constructor === Object;}
class SoundShortcut {static adjustGainNodeVolume(amount) {if (!getGlobalPref("audio.volume.booster.enabled")) return 0;let currentValue = getStreamPref("audio.volume"), nearestValue;if (amount > 0) nearestValue = ceilToNearest(currentValue, amount);else nearestValue = floorToNearest(currentValue, -1 * amount);let newValue;if (currentValue !== nearestValue) newValue = nearestValue;else newValue = currentValue + amount;return newValue = setStreamPref("audio.volume", newValue, "direct"), SoundShortcut.setGainNodeVolume(newValue), Toast.show(`${t("stream")} ❯ ${t("volume")}`, newValue + "%", { instant: !0 }), newValue;}static setGainNodeVolume(value) {STATES.currentStream.audioGainNode && (STATES.currentStream.audioGainNode.gain.value = value / 100);}static muteUnmute() {if (getGlobalPref("audio.volume.booster.enabled") && STATES.currentStream.audioGainNode) {let gainValue = STATES.currentStream.audioGainNode.gain.value, settingValue = getStreamPref("audio.volume"), targetValue;if (settingValue === 0) targetValue = 100, setStreamPref("audio.volume", targetValue, "direct");else if (gainValue === 0) targetValue = settingValue;else targetValue = 0;let status;if (targetValue === 0) status = t("muted");else status = targetValue + "%";SoundShortcut.setGainNodeVolume(targetValue), Toast.show(`${t("stream")} ❯ ${t("volume")}`, status, { instant: !0 }), BxEventBus.Stream.emit("speaker.state.changed", {state: targetValue === 0 ? 1 : 0});return;}let $media = document.querySelector("div[data-testid=media-container] audio") ?? document.querySelector("div[data-testid=media-container] video");if ($media) {$media.muted = !$media.muted;let status = $media.muted ? t("muted") : t("unmuted");Toast.show(`${t("stream")} ❯ ${t("volume")}`, status, { instant: !0 }), BxEventBus.Stream.emit("speaker.state.changed", {state: $media.muted ? 1 : 0});}}}
class StreamUiShortcut {static showHideStreamMenu() {window.BX_EXPOSED.showStreamMenu && window.BX_EXPOSED.showStreamMenu();}}
class StreamStatsCollector {static instance;static getInstance = () => StreamStatsCollector.instance ?? (StreamStatsCollector.instance = new StreamStatsCollector);LOG_TAG = "StreamStatsCollector";static INTERVAL_BACKGROUND = 60000;calculateGrade(value, grades) {return value > grades[2] ? "bad" : value > grades[1] ? "ok" : value > grades[0] ? "good" : "";}currentStats = {ping: {current: -1,grades: [40, 75, 100],toString() {return this.current === -1 ? "???" : this.current.toString().padStart(3);}},jit: {current: 0,grades: [30, 40, 60],toString() {return `${this.current.toFixed(1)}ms`.padStart(6);}},res: {current: "",toString() {return this.current;}},fps: {current: 0,toString() {let maxFps = getStreamPref("video.maxFps");return maxFps < 60 ? `${maxFps}/${this.current}`.padStart(5) : this.current.toString();}},btr: {current: 0,toString() {return `${this.current.toFixed(1)} Mbps`.padStart(9);}},fl: {received: 0,dropped: 0,toString() {let percentage = (this.dropped * 100 / (this.dropped + this.received || 1)).toFixed(1);return percentage.startsWith("0.") ? this.dropped.toString() : `${this.dropped} (${percentage}%)`;}},pl: {received: 0,dropped: 0,toString() {let percentage = (this.dropped * 100 / (this.dropped + this.received || 1)).toFixed(1);return percentage.startsWith("0.") ? this.dropped.toString() : `${this.dropped} (${percentage}%)`;}},dt: {current: 0,total: 0,grades: [6, 9, 12],toString() {return isNaN(this.current) ? "??ms" : `${this.current.toFixed(1)}ms`.padStart(6);}},dl: {total: 0,toString() {return humanFileSize(this.total).padStart(8);}},ul: {total: 0,toString() {return humanFileSize(this.total);}},play: {seconds: 0,startTime: 0,toString() {return secondsToHm(this.seconds);}},batt: {current: 100,start: 100,isCharging: !1,toString() {let text = `${this.current}%`;if (this.current !== this.start) {let diffLevel = Math.round(this.current - this.start), sign = diffLevel > 0 ? "+" : "";text += ` (${sign}${diffLevel}%)`;}return text;}},time: {toString() {return (new Date()).toLocaleTimeString([], {hour: "2-digit",minute: "2-digit",hour12: !1});}}};lastVideoStat;selectedCandidatePairId = null;constructor() {BxLogger.info(this.LOG_TAG, "constructor()");}async collect() {let stats = await STATES.currentStream.peerConnection?.getStats();if (!stats) return;if (!this.selectedCandidatePairId) {let found = !1;stats.forEach((stat) => {if (found || stat.type !== "transport") return;if (stat = stat, stat.iceState === "connected" && stat.selectedCandidatePairId) this.selectedCandidatePairId = stat.selectedCandidatePairId, found = !0;});}stats.forEach((stat) => {if (stat.type === "inbound-rtp" && stat.kind === "video") {let resolution = this.currentStats["res"];resolution.current = stat.frameWidth + "x" + stat.frameHeight;let fps = this.currentStats["fps"];fps.current = stat.framesPerSecond || 0;let pl = this.currentStats["pl"];pl.dropped = Math.max(0, stat.packetsLost), pl.received = stat.packetsReceived;let fl = this.currentStats["fl"];if (fl.dropped = stat.framesDropped, fl.received = stat.framesReceived, !this.lastVideoStat) {this.lastVideoStat = stat;return;}let lastStat = this.lastVideoStat, jit = this.currentStats["jit"], bufferDelayDiff = stat.jitterBufferDelay - lastStat.jitterBufferDelay, emittedCountDiff = stat.jitterBufferEmittedCount - lastStat.jitterBufferEmittedCount;if (emittedCountDiff > 0) jit.current = bufferDelayDiff / emittedCountDiff * 1000;let btr = this.currentStats["btr"], timeDiff = stat.timestamp - lastStat.timestamp;btr.current = 8 * (stat.bytesReceived - lastStat.bytesReceived) / timeDiff / 1000;let dt = this.currentStats["dt"];dt.total = stat.totalDecodeTime - lastStat.totalDecodeTime;let framesDecodedDiff = stat.framesDecoded - lastStat.framesDecoded;dt.current = dt.total / framesDecodedDiff * 1000, this.lastVideoStat = stat;} else if (this.selectedCandidatePairId && stat.type === "candidate-pair" && stat.id === this.selectedCandidatePairId) {let ping = this.currentStats["ping"];ping.current = stat.currentRoundTripTime ? stat.currentRoundTripTime * 1000 : -1;let dl = this.currentStats["dl"];dl.total = stat.bytesReceived;let ul = this.currentStats["ul"];ul.total = stat.bytesSent;}});let batteryLevel = 100, isCharging = !1;if (STATES.browser.capabilities.batteryApi) try {let bm = await navigator.getBattery();isCharging = bm.charging, batteryLevel = Math.round(bm.level * 100);} catch (e) {}let battery = this.currentStats["batt"];battery.current = batteryLevel, battery.isCharging = isCharging;let playTime = this.currentStats["play"], now = +new Date;playTime.seconds = Math.ceil((now - playTime.startTime) / 1000);}getStat(kind) {return this.currentStats[kind];}reset() {let playTime = this.currentStats["play"];playTime.seconds = 0, playTime.startTime = +new Date;try {STATES.browser.capabilities.batteryApi && navigator.getBattery().then((bm) => {this.currentStats["batt"].start = Math.round(bm.level * 100);});} catch (e) {}}static setupEvents() {BxEventBus.Stream.on("state.playing", () => {StreamStatsCollector.getInstance().reset();});}}
class StreamStats {static instance;static getInstance = () => StreamStats.instance ?? (StreamStats.instance = new StreamStats);LOG_TAG = "StreamStats";isRunning = !1;intervalId;REFRESH_INTERVAL = 1000;stats = {time: {name: t("clock"),$element: CE("span")},play: {name: t("playtime"),$element: CE("span")},batt: {name: t("battery"),$element: CE("span")},ping: {name: t("stat-ping"),$element: CE("span")},jit: {name: t("jitter"),$element: CE("span")},res: {name: t("resolution"),$element: CE("span")},fps: {name: t("stat-fps"),$element: CE("span")},btr: {name: t("stat-bitrate"),$element: CE("span")},dt: {name: t("stat-decode-time"),$element: CE("span")},pl: {name: t("stat-packets-lost"),$element: CE("span")},fl: {name: t("stat-frames-lost"),$element: CE("span")},dl: {name: t("downloaded"),$element: CE("span")},ul: {name: t("uploaded"),$element: CE("span")}};$container;boundOnStreamHudStateChanged;constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.boundOnStreamHudStateChanged = this.onStreamHudStateChanged.bind(this), BxEventBus.Stream.on("ui.streamHud.rendered", this.boundOnStreamHudStateChanged), this.render();}async start(glancing = !1) {if (this.isRunning || !this.isHidden() || glancing && this.isGlancing()) return;this.isRunning = !0, this.intervalId && clearInterval(this.intervalId), await this.update(!0), this.$container.classList.remove("bx-gone"), this.$container.dataset.display = glancing ? "glancing" : "fixed", this.intervalId = window.setInterval(this.update, this.REFRESH_INTERVAL);}async stop(glancing = !1) {if (glancing && !this.isGlancing()) return;this.isRunning = !1, this.intervalId && clearInterval(this.intervalId), this.intervalId = null, this.$container.removeAttribute("data-display"), this.$container.classList.add("bx-gone");}async toggle() {if (this.isGlancing()) this.$container && (this.$container.dataset.display = "fixed");else this.isHidden() ? await this.start() : await this.stop();}destroy() {this.stop(), this.hideSettingsUi();}isHidden = () => this.$container.classList.contains("bx-gone");isGlancing = () => this.$container.dataset.display === "glancing";onStreamHudStateChanged({ expanded }) {if (!getStreamPref("stats.quickGlance.enabled")) return;if (expanded) this.isHidden() && this.start(!0);else this.stop(!0);}update = async (forceUpdate = !1) => {if (!forceUpdate && this.isHidden() || !STATES.currentStream.peerConnection) {this.destroy();return;}let PREF_STATS_CONDITIONAL_FORMATTING = getStreamPref("stats.colors"), grade = "", statsCollector = StreamStatsCollector.getInstance();await statsCollector.collect();let statKey;for (statKey in this.stats) {grade = "";let stat = this.stats[statKey], value = statsCollector.getStat(statKey), $element = stat.$element;if ($element.textContent = value.toString(), PREF_STATS_CONDITIONAL_FORMATTING && "grades" in value) grade = statsCollector.calculateGrade(value.current, value.grades);if ($element.dataset.grade !== grade) $element.dataset.grade = grade;}};refreshStyles() {let PREF_ITEMS = getStreamPref("stats.items"), PREF_OPACITY_BG = getStreamPref("stats.opacity.background"), $container = this.$container;if ($container.dataset.stats = "[" + PREF_ITEMS.join("][") + "]", $container.dataset.position = getStreamPref("stats.position"), PREF_OPACITY_BG === 0) $container.style.removeProperty("background-color"), $container.dataset.shadow = "true";else delete $container.dataset.shadow, $container.style.backgroundColor = `rgba(0, 0, 0, ${PREF_OPACITY_BG}%)`;$container.style.opacity = getStreamPref("stats.opacity.all") + "%", $container.style.fontSize = getStreamPref("stats.textSize");}hideSettingsUi() {if (this.isGlancing() && !getStreamPref("stats.quickGlance.enabled")) this.stop();}async render() {this.$container = CE("div", { class: "bx-stats-bar bx-gone" });let statKey;for (statKey in this.stats) {let stat = this.stats[statKey], $div = CE("div", {class: `bx-stat-${statKey}`,title: stat.name}, CE("label", !1, statKey.toUpperCase()), stat.$element);this.$container.appendChild($div);}this.refreshStyles(), document.documentElement.appendChild(this.$container);}static setupEvents() {BxEventBus.Stream.on("state.playing", () => {let PREF_STATS_QUICK_GLANCE = getStreamPref("stats.quickGlance.enabled"), PREF_STATS_SHOW_WHEN_PLAYING = getStreamPref("stats.showWhenPlaying"), streamStats = StreamStats.getInstance();if (PREF_STATS_SHOW_WHEN_PLAYING) streamStats.start();else if (PREF_STATS_QUICK_GLANCE) !PREF_STATS_SHOW_WHEN_PLAYING && streamStats.start(!0);});}static refreshStyles() {StreamStats.getInstance().refreshStyles();}}
class KeyHelper {static NON_PRINTABLE_KEYS = {Backquote: "`",Minus: "-",Equal: "=",BracketLeft: "[",BracketRight: "]",Backslash: "\\",Semicolon: ";",Quote: "'",Comma: ",",Period: ".",Slash: "/",NumpadMultiply: "Numpad *",NumpadAdd: "Numpad +",NumpadSubtract: "Numpad -",NumpadDecimal: "Numpad .",NumpadDivide: "Numpad /",NumpadEqual: "Numpad =",Mouse0: "Left Click",Mouse2: "Right Click",Mouse1: "Middle Click",ScrollUp: "Scroll Up",ScrollDown: "Scroll Down",ScrollLeft: "Scroll Left",ScrollRight: "Scroll Right"};static getKeyFromEvent(e) {let code = null, modifiers;if (e instanceof KeyboardEvent) code = e.code || e.key, modifiers = 0, modifiers ^= e.ctrlKey ? 1 : 0, modifiers ^= e.shiftKey ? 2 : 0, modifiers ^= e.altKey ? 4 : 0;else if (e instanceof WheelEvent) {if (e.deltaY < 0) code = "ScrollUp";else if (e.deltaY > 0) code = "ScrollDown";else if (e.deltaX < 0) code = "ScrollLeft";else if (e.deltaX > 0) code = "ScrollRight";} else if (e instanceof MouseEvent) code = "Mouse" + e.button;if (code) {let results = { code };if (modifiers) results.modifiers = modifiers;return results;}return null;}static getFullKeyCodeFromEvent(e) {let key = KeyHelper.getKeyFromEvent(e);return key ? `${key.code}:${key.modifiers || 0}` : "";}static parseFullKeyCode(str) {if (!str) return null;let tmp = str.split(":"), code = tmp[0], modifiers = parseInt(tmp[1]);return {code,modifiers};}static codeToKeyName(key) {let { code, modifiers } = key, text = [KeyHelper.NON_PRINTABLE_KEYS[code] || code.startsWith("Key") && code.substring(3) || code.startsWith("Digit") && code.substring(5) || code.startsWith("Numpad") && "Numpad " + code.substring(6) || code.startsWith("Arrow") && "Arrow " + code.substring(5) || code.endsWith("Lock") && code.replace("Lock", " Lock") || code.endsWith("Left") && "Left " + code.replace("Left", "") || code.endsWith("Right") && "Right " + code.replace("Right", "") || code];if (modifiers && modifiers !== 0) {if (!code.startsWith("Control") && !code.startsWith("Shift") && !code.startsWith("Alt")) {if (modifiers & 2) text.unshift("Shift");if (modifiers & 4) text.unshift("Alt");if (modifiers & 1) text.unshift("Ctrl");}}return text.join(" + ");}}
class PointerClient {static instance;static getInstance = () => PointerClient.instance ?? (PointerClient.instance = new PointerClient);LOG_TAG = "PointerClient";REQUIRED_PROTOCOL_VERSION = 2;socket;mkbHandler;constructor() {BxLogger.info(this.LOG_TAG, "constructor()");}start(port, mkbHandler) {if (!port) throw Error("PointerServer port is 0");this.mkbHandler = mkbHandler, this.socket = new WebSocket(`ws://localhost:${port}`), this.socket.binaryType = "arraybuffer", this.socket.addEventListener("open", (event) => {BxLogger.info(this.LOG_TAG, "connected");}), this.socket.addEventListener("error", (event) => {BxLogger.error(this.LOG_TAG, event), Toast.show("Cannot setup mouse: " + event);}), this.socket.addEventListener("close", (event) => {this.socket = null;}), this.socket.addEventListener("message", (event) => {let dataView = new DataView(event.data), messageType = dataView.getInt8(0), offset = Int8Array.BYTES_PER_ELEMENT;switch (messageType) {case 127:let protocolVersion = this.onProtocolVersion(dataView, offset);if (BxLogger.info(this.LOG_TAG, "Protocol version", protocolVersion), protocolVersion !== this.REQUIRED_PROTOCOL_VERSION) alert("Required MKB protocol: " + protocolVersion), this.stop();break;case 1:this.onMove(dataView, offset);break;case 2:case 3:this.onPress(messageType, dataView, offset);break;case 4:this.onScroll(dataView, offset);break;case 5:this.onPointerCaptureChanged(dataView, offset);}});}onProtocolVersion(dataView, offset) {return dataView.getUint16(offset);}onMove(dataView, offset) {let x = dataView.getInt16(offset);offset += Int16Array.BYTES_PER_ELEMENT;let y = dataView.getInt16(offset);this.mkbHandler?.handleMouseMove({movementX: x,movementY: y});}onPress(messageType, dataView, offset) {let button = dataView.getUint8(offset);this.mkbHandler?.handleMouseClick({pointerButton: button,pressed: messageType === 2});}onScroll(dataView, offset) {let vScroll = dataView.getInt16(offset);offset += Int16Array.BYTES_PER_ELEMENT;let hScroll = dataView.getInt16(offset);this.mkbHandler?.handleMouseWheel({vertical: vScroll,horizontal: hScroll});}onPointerCaptureChanged(dataView, offset) {dataView.getInt8(offset) !== 1 && this.mkbHandler?.stop();}stop() {try {this.socket?.close();} catch (e) {}this.socket = null;}}
class MouseDataProvider {mkbHandler;constructor(handler) {this.mkbHandler = handler;}init() {}destroy() {}}
class MkbHandler {}
class MkbPopup {static instance;static getInstance = () => MkbPopup.instance ?? (MkbPopup.instance = new MkbPopup);popupType;$popup;$title;$btnActivate;mkbHandler;constructor() {this.render(), BxEventBus.Stream.on("keyboardShortcuts.updated", () => {let $newButton = this.createActivateButton();this.$btnActivate.replaceWith($newButton), this.$btnActivate = $newButton;});}attachMkbHandler(handler) {this.mkbHandler = handler, this.popupType = handler instanceof NativeMkbHandler ? "native" : "virtual", this.$popup.dataset.type = this.popupType, this.$title.innerText = t(this.popupType === "native" ? "native-mkb" : "virtual-controller");}toggleVisibility(show) {this.$popup.classList.toggle("bx-gone", !show), show && this.moveOffscreen(!1);}moveOffscreen(doMove) {this.$popup.classList.toggle("bx-offscreen", doMove);}createActivateButton() {let options = {style: 1 | 1024 | 128,label: t("activate"),onClick: this.onActivate}, shortcutKey = StreamSettings.findKeyboardShortcut("mkb.toggle");if (shortcutKey) options.secondaryText = t("press-key-to-toggle-mkb", { key: KeyHelper.codeToKeyName(shortcutKey) });return createButton(options);}onActivate = (e) => {e.preventDefault(), this.mkbHandler.toggle(!0);};render() {this.$popup = CE("div", { class: "bx-mkb-pointer-lock-msg bx-gone" }, this.$title = CE("p"), this.$btnActivate = this.createActivateButton(), CE("div", !1, createButton({label: t("ignore"),style: 8,onClick: (e) => {e.preventDefault(), this.mkbHandler.toggle(!1), this.mkbHandler.waitForMouseData(!1);}}), createButton({label: t("manage"),icon: BxIcon.MANAGE,style: 64,onClick: () => {let dialog = SettingsDialog.getInstance();dialog.focusTab("mkb"), dialog.show();}}))), document.documentElement.appendChild(this.$popup);}reset() {this.toggleVisibility(!0), this.moveOffscreen(!1);}}
class NativeMkbHandler extends MkbHandler {static instance;static getInstance() {if (typeof NativeMkbHandler.instance > "u") if (NativeMkbHandler.isAllowed()) NativeMkbHandler.instance = new NativeMkbHandler;else NativeMkbHandler.instance = null;return NativeMkbHandler.instance;}LOG_TAG = "NativeMkbHandler";static isAllowed = () => {return STATES.browser.capabilities.emulatedNativeMkb && getGlobalPref("nativeMkb.mode") === "on";};pointerClient;enabled = !1;mouseButtonsPressed = 0;mouseVerticalMultiply = 0;mouseHorizontalMultiply = 0;inputChannel;popup;constructor() {super();BxLogger.info(this.LOG_TAG, "constructor()"), this.popup = MkbPopup.getInstance(), this.popup.attachMkbHandler(this);}onKeyboardEvent(e) {if (e.type === "keyup" && e.code === "F8") {e.preventDefault(), this.toggle();return;}}onPointerLockRequested(e) {AppInterface.requestPointerCapture(), this.start();}onPointerLockExited(e) {AppInterface.releasePointerCapture(), this.stop();}onPollingModeChanged = (e) => {let move = window.BX_STREAM_SETTINGS.xCloudPollingMode !== "none";this.popup.moveOffscreen(move);};onDialogShown = () => {document.pointerLockElement && document.exitPointerLock();};handleEvent(event) {switch (event.type) {case "keyup":this.onKeyboardEvent(event);break;case BxEvent.POINTER_LOCK_REQUESTED:this.onPointerLockRequested(event);break;case BxEvent.POINTER_LOCK_EXITED:this.onPointerLockExited(event);break;case BxEvent.XCLOUD_POLLING_MODE_CHANGED:this.onPollingModeChanged(event);break;}}init() {this.pointerClient = PointerClient.getInstance(), this.inputChannel = window.BX_EXPOSED.inputChannel, this.updateInputConfigurationAsync(!1);try {this.pointerClient.start(STATES.pointerServerPort, this);} catch (e) {Toast.show("Cannot enable Mouse & Keyboard feature");}this.mouseVerticalMultiply = getStreamPref("nativeMkb.scroll.sensitivityY"), this.mouseHorizontalMultiply = getStreamPref("nativeMkb.scroll.sensitivityX"), window.addEventListener("keyup", this), window.addEventListener(BxEvent.POINTER_LOCK_REQUESTED, this), window.addEventListener(BxEvent.POINTER_LOCK_EXITED, this), window.addEventListener(BxEvent.XCLOUD_POLLING_MODE_CHANGED, this), BxEventBus.Script.on("dialog.shown", this.onDialogShown);let shortcutKey = StreamSettings.findKeyboardShortcut("mkb.toggle");if (shortcutKey) {let msg = t("press-key-to-toggle-mkb", { key: `<b>${KeyHelper.codeToKeyName(shortcutKey)}</b>` });Toast.show(msg, t("native-mkb"), { html: !0 });}this.waitForMouseData(!1);}toggle(force) {let setEnable;if (typeof force < "u") setEnable = force;else setEnable = !this.enabled;if (setEnable) document.documentElement.requestPointerLock();else document.exitPointerLock();}updateInputConfigurationAsync(enabled) {window.BX_EXPOSED.streamSession.updateInputConfigurationAsync({enableKeyboardInput: enabled,enableMouseInput: enabled,enableAbsoluteMouse: !1,enableTouchInput: !1});}start() {this.resetMouseInput(), this.enabled = !0, this.updateInputConfigurationAsync(!0), window.BX_EXPOSED.stopTakRendering = !0, this.waitForMouseData(!1), Toast.show(t("native-mkb"), t("enabled"), { instant: !0 });}stop() {this.resetMouseInput(), this.enabled = !1, this.updateInputConfigurationAsync(!1), this.waitForMouseData(!0);}destroy() {this.pointerClient?.stop(), this.stop(), window.removeEventListener("keyup", this), window.removeEventListener(BxEvent.POINTER_LOCK_REQUESTED, this), window.removeEventListener(BxEvent.POINTER_LOCK_EXITED, this), window.removeEventListener(BxEvent.XCLOUD_POLLING_MODE_CHANGED, this), BxEventBus.Script.off("dialog.shown", this.onDialogShown), this.waitForMouseData(!1), document.exitPointerLock();}handleMouseMove(data) {this.sendMouseInput({X: data.movementX,Y: data.movementY,Buttons: this.mouseButtonsPressed,WheelX: 0,WheelY: 0});}handleMouseClick(data) {let { pointerButton, pressed } = data;if (pressed) this.mouseButtonsPressed |= pointerButton;else this.mouseButtonsPressed ^= pointerButton;this.mouseButtonsPressed = Math.max(0, this.mouseButtonsPressed), this.sendMouseInput({X: 0,Y: 0,Buttons: this.mouseButtonsPressed,WheelX: 0,WheelY: 0});}handleMouseWheel(data) {let { vertical, horizontal } = data, mouseWheelX = horizontal;if (this.mouseHorizontalMultiply && this.mouseHorizontalMultiply !== 1) mouseWheelX *= this.mouseHorizontalMultiply;let mouseWheelY = vertical;if (this.mouseVerticalMultiply && this.mouseVerticalMultiply !== 1) mouseWheelY *= this.mouseVerticalMultiply;return this.sendMouseInput({X: 0,Y: 0,Buttons: this.mouseButtonsPressed,WheelX: mouseWheelX,WheelY: mouseWheelY}), !0;}setVerticalScrollMultiplier(vertical) {this.mouseVerticalMultiply = vertical;}setHorizontalScrollMultiplier(horizontal) {this.mouseHorizontalMultiply = horizontal;}waitForMouseData(showPopup) {this.popup.toggleVisibility(showPopup);}isEnabled() {return this.enabled;}sendMouseInput(data) {data.Type = 0, this.inputChannel?.queueMouseInput(data);}resetMouseInput() {this.mouseButtonsPressed = 0, this.sendMouseInput({X: 0,Y: 0,Buttons: 0,WheelX: 0,WheelY: 0});}}
function showGamepadToast(gamepad) {if (gamepad.id === VIRTUAL_GAMEPAD_ID) return;if (gamepad._noToast) return;BxLogger.info("Gamepad", gamepad);let text = "🎮";if (getStreamPref("localCoOp.enabled")) text += ` #${gamepad.index + 1}`;let gamepadId = gamepad.id.replace(/ \(.*?Vendor: \w+ Product: \w+\)$/, "");text += ` - ${gamepadId}`;let status;if (gamepad.connected) status = (gamepad.vibrationActuator ? "✅" : "❌") + " " + t("vibration-status");else status = t("disconnected");Toast.show(text, status, { instant: !1 });}
function simplifyGamepadName(name) {return name.replace(/\s+\(.*Vendor: ([0-9a-f]{4}) Product: ([0-9a-f]{4})\)$/, " ($1-$2)");}
function getUniqueGamepadNames() {let gamepads = window.navigator.getGamepads(), names = [];for (let gamepad of gamepads)if (gamepad?.connected && gamepad.id !== VIRTUAL_GAMEPAD_ID) !names.includes(gamepad.id) && names.push(gamepad.id);return names;}
function hasGamepad() {let gamepads = window.navigator.getGamepads();for (let gamepad of gamepads)if (gamepad?.connected) return !0;return !1;}
function generateVirtualControllerMapping(index, override = {}) {return Object.assign({}, {GamepadIndex: index,A: 0,B: 0,X: 0,Y: 0,LeftShoulder: 0,RightShoulder: 0,LeftTrigger: 0,RightTrigger: 0,View: 0,Menu: 0,LeftThumb: 0,RightThumb: 0,DPadUp: 0,DPadDown: 0,DPadLeft: 0,DPadRight: 0,Nexus: 0,LeftThumbXAxis: 0,LeftThumbYAxis: 0,RightThumbXAxis: 0,RightThumbYAxis: 0,PhysicalPhysicality: 0,VirtualPhysicality: 0,Dirty: !1,Virtual: !1}, override);}
function getGamepadPrompt(gamepadKey) {return GamepadKeyName[gamepadKey][1];}
var XCLOUD_GAMEPAD_KEY_MAPPING = {0: "A",1: "B",2: "X",3: "Y",12: "DPadUp",15: "DPadRight",13: "DPadDown",14: "DPadLeft",4: "LeftShoulder",5: "RightShoulder",6: "LeftTrigger",7: "RightTrigger",10: "LeftThumb",11: "RightThumb",104: "LeftStickAxes",204: "RightStickAxes",8: "View",9: "Menu",16: "Nexus",17: "Share",102: "LeftThumbXAxis",103: "LeftThumbXAxis",100: "LeftThumbYAxis",101: "LeftThumbYAxis",202: "RightThumbXAxis",203: "RightThumbXAxis",200: "RightThumbYAxis",201: "RightThumbYAxis"};
function toXcloudGamepadKey(gamepadKey) {return XCLOUD_GAMEPAD_KEY_MAPPING[gamepadKey];}
var PointerToMouseButton = {1: 0,2: 2,4: 1}, VIRTUAL_GAMEPAD_ID = "H4YZ1N-Better Cloud Virtual Controller";
class WebSocketMouseDataProvider extends MouseDataProvider {pointerClient;isConnected = !1;init() {this.pointerClient = PointerClient.getInstance(), this.isConnected = !1;try {this.pointerClient.start(STATES.pointerServerPort, this.mkbHandler), this.isConnected = !0;} catch (e) {Toast.show("Cannot enable Mouse & Keyboard feature");}}start() {this.isConnected && AppInterface.requestPointerCapture();}stop() {this.isConnected && AppInterface.releasePointerCapture();}destroy() {this.isConnected && this.pointerClient?.stop();}}
class PointerLockMouseDataProvider extends MouseDataProvider {start() {window.addEventListener("mousemove", this.onMouseMoveEvent), window.addEventListener("mousedown", this.onMouseEvent), window.addEventListener("mouseup", this.onMouseEvent), window.addEventListener("wheel", this.onWheelEvent, { passive: !1 }), window.addEventListener("contextmenu", this.disableContextMenu);}stop() {document.pointerLockElement && document.exitPointerLock(), window.removeEventListener("mousemove", this.onMouseMoveEvent), window.removeEventListener("mousedown", this.onMouseEvent), window.removeEventListener("mouseup", this.onMouseEvent), window.removeEventListener("wheel", this.onWheelEvent), window.removeEventListener("contextmenu", this.disableContextMenu);}onMouseMoveEvent = (e) => {this.mkbHandler.handleMouseMove({movementX: e.movementX,movementY: e.movementY});};onMouseEvent = (e) => {e.preventDefault();let data = {mouseButton: e.button,pressed: e.type === "mousedown"};this.mkbHandler.handleMouseClick(data);};onWheelEvent = (e) => {if (!KeyHelper.getKeyFromEvent(e)) return;let data = {vertical: e.deltaY,horizontal: e.deltaX};if (this.mkbHandler.handleMouseWheel(data)) e.preventDefault();};disableContextMenu = (e) => e.preventDefault();}
class EmulatedMkbHandler extends MkbHandler {static instance;static getInstance() {if (typeof EmulatedMkbHandler.instance > "u") if (EmulatedMkbHandler.isAllowed()) EmulatedMkbHandler.instance = new EmulatedMkbHandler;else EmulatedMkbHandler.instance = null;return EmulatedMkbHandler.instance;}static LOG_TAG = "EmulatedMkbHandler";static isAllowed() {return getGlobalPref("mkb.enabled") && (AppInterface || !UserAgent.isMobile());}PRESET;VIRTUAL_GAMEPAD = {id: VIRTUAL_GAMEPAD_ID,index: 0,connected: !1,hapticActuators: null,mapping: "standard",axes: [0, 0, 0, 0],buttons: Array(17).fill(null).map(() => ({ pressed: !1, value: 0 })),timestamp: performance.now(),vibrationActuator: null};nativeGetGamepads;xCloudGamepad = generateVirtualControllerMapping(0);initialized = !1;enabled = !1;mouseDataProvider;isPolling = !1;prevWheelCode = null;wheelStoppedTimeoutId = null;detectMouseStoppedTimeoutId = null;escKeyDownTime = -1;LEFT_STICK_X = [];LEFT_STICK_Y = [];RIGHT_STICK_X = [];RIGHT_STICK_Y = [];popup;STICK_MAP = {102: [this.LEFT_STICK_X, -1],103: [this.LEFT_STICK_X, 1],100: [this.LEFT_STICK_Y, 1],101: [this.LEFT_STICK_Y, -1],202: [this.RIGHT_STICK_X, -1],203: [this.RIGHT_STICK_X, 1],200: [this.RIGHT_STICK_Y, 1],201: [this.RIGHT_STICK_Y, -1]};constructor() {super();BxLogger.info(EmulatedMkbHandler.LOG_TAG, "constructor()"), this.nativeGetGamepads = window.navigator.getGamepads.bind(window.navigator), this.popup = MkbPopup.getInstance(), this.popup.attachMkbHandler(this);}isEnabled = () => this.enabled;patchedGetGamepads = () => {let gamepads = this.nativeGetGamepads() || [];return gamepads[this.VIRTUAL_GAMEPAD.index] = this.VIRTUAL_GAMEPAD, gamepads;};getVirtualGamepad = () => this.VIRTUAL_GAMEPAD;updateStick(stick, x, y) {let gamepad = this.xCloudGamepad;if (stick === 0) gamepad.LeftThumbXAxis = x, gamepad.LeftThumbYAxis = -y;else gamepad.RightThumbXAxis = x, gamepad.RightThumbYAxis = -y;window.BX_EXPOSED.inputChannel?.sendGamepadInput(performance.now(), [this.xCloudGamepad]);}vectorLength = (x, y) => Math.sqrt(x ** 2 + y ** 2);resetXcloudGamepads() {let index = getStreamPref("mkb.p1.slot") - 1;this.xCloudGamepad = generateVirtualControllerMapping(0, {GamepadIndex: getStreamPref("localCoOp.enabled") ? index : 0,Dirty: !0}), this.VIRTUAL_GAMEPAD.index = index;}pressButton(buttonIndex, pressed) {let xCloudKey = toXcloudGamepadKey(buttonIndex);if (buttonIndex >= 100) {let [valueArr] = this.STICK_MAP[buttonIndex];for (let i = valueArr.length - 1;i >= 0; i--)if (valueArr[i] === buttonIndex) valueArr.splice(i, 1);pressed && valueArr.push(buttonIndex);let value;if (valueArr.length) value = this.STICK_MAP[valueArr[valueArr.length - 1]][1];else value = 0;this.xCloudGamepad[xCloudKey] = value;} else this.xCloudGamepad[xCloudKey] = pressed ? 1 : 0;window.BX_EXPOSED.inputChannel?.sendGamepadInput(performance.now(), [this.xCloudGamepad]);}onKeyboardEvent = (e) => {let isKeyDown = e.type === "keydown";if (e.code === "Escape") {if (e.preventDefault(), this.enabled && isKeyDown) {if (this.escKeyDownTime === -1) this.escKeyDownTime = performance.now();else if (performance.now() - this.escKeyDownTime >= 1000) this.stop();} else this.escKeyDownTime = -1;return;}if (!this.isPolling || !this.PRESET) return;if (window.BX_STREAM_SETTINGS.xCloudPollingMode !== "none") return;let buttonIndex = this.PRESET.mapping[e.code || e.key];if (typeof buttonIndex > "u") return;if (e.repeat) return;e.preventDefault(), this.pressButton(buttonIndex, isKeyDown);};onMouseStopped = () => {if (this.detectMouseStoppedTimeoutId = null, !this.PRESET) return;let analog = this.PRESET.mouse["mapTo"] === 1 ? 0 : 1;this.updateStick(analog, 0, 0);};handleMouseClick(data) {let mouseButton;if (typeof data.mouseButton < "u") mouseButton = data.mouseButton;else if (typeof data.pointerButton < "u") mouseButton = PointerToMouseButton[data.pointerButton];let key = {code: "Mouse" + mouseButton};if (!this.PRESET) return;let buttonIndex = this.PRESET.mapping[key.code];if (typeof buttonIndex > "u") return;this.pressButton(buttonIndex, data.pressed);}handleMouseMove(data) {let preset = this.PRESET;if (!preset) return;let mouseMapTo = preset.mouse["mapTo"];if (mouseMapTo === 0) return;this.detectMouseStoppedTimeoutId && clearTimeout(this.detectMouseStoppedTimeoutId), this.detectMouseStoppedTimeoutId = window.setTimeout(this.onMouseStopped, 50);let deadzoneCounterweight = preset.mouse["deadzoneCounterweight"], x = data.movementX * preset.mouse["sensitivityX"], y = data.movementY * preset.mouse["sensitivityY"], length = this.vectorLength(x, y);if (length !== 0 && length < deadzoneCounterweight) x *= deadzoneCounterweight / length, y *= deadzoneCounterweight / length;else if (length > 1.1) x *= 1.1 / length, y *= 1.1 / length;let analog = mouseMapTo === 1 ? 0 : 1;this.updateStick(analog, x, y);}handleMouseWheel(data) {let code = "";if (data.vertical < 0) code = "ScrollUp";else if (data.vertical > 0) code = "ScrollDown";else if (data.horizontal < 0) code = "ScrollLeft";else if (data.horizontal > 0) code = "ScrollRight";if (!code) return !1;if (!this.PRESET) return !1;let key = {code}, buttonIndex = this.PRESET.mapping[key.code];if (typeof buttonIndex > "u") return !1;if (this.prevWheelCode === null || this.prevWheelCode === key.code) this.wheelStoppedTimeoutId && clearTimeout(this.wheelStoppedTimeoutId), this.pressButton(buttonIndex, !0);return this.wheelStoppedTimeoutId = window.setTimeout(() => {this.prevWheelCode = null, this.pressButton(buttonIndex, !1);}, 20), !0;}async toggle(force) {if (!this.initialized) return;if (typeof force < "u") this.enabled = force;else this.enabled = !this.enabled;if (this.enabled) try {await document.body.requestPointerLock({ unadjustedMovement: !0 });} catch (e) {document.body.requestPointerLock(), console.log(e);}else document.pointerLockElement && document.exitPointerLock();}refreshPresetData() {this.PRESET = window.BX_STREAM_SETTINGS.mkbPreset, this.resetXcloudGamepads();}waitForMouseData(showPopup) {this.popup.toggleVisibility(showPopup);}onPollingModeChanged = (e) => {let move = window.BX_STREAM_SETTINGS.xCloudPollingMode !== "none";this.popup.moveOffscreen(move);};onDialogShown = () => {document.pointerLockElement && document.exitPointerLock();};onPointerLockChange = () => {if (document.pointerLockElement) this.start();else this.stop();};onPointerLockError = (e) => {console.log(e), this.stop();};onPointerLockRequested = () => {this.start();};onPointerLockExited = () => {this.mouseDataProvider?.stop();};handleEvent(event) {switch (event.type) {case BxEvent.POINTER_LOCK_REQUESTED:this.onPointerLockRequested();break;case BxEvent.POINTER_LOCK_EXITED:this.onPointerLockExited();break;}}init() {if (!STATES.browser.capabilities.mkb) {this.initialized = !1;return;}if (this.initialized = !0, this.refreshPresetData(), this.enabled = !1, AppInterface) this.mouseDataProvider = new WebSocketMouseDataProvider(this);else this.mouseDataProvider = new PointerLockMouseDataProvider(this);if (this.mouseDataProvider.init(), window.addEventListener("keydown", this.onKeyboardEvent), window.addEventListener("keyup", this.onKeyboardEvent), window.addEventListener(BxEvent.XCLOUD_POLLING_MODE_CHANGED, this.onPollingModeChanged), BxEventBus.Script.on("dialog.shown", this.onDialogShown), AppInterface) window.addEventListener(BxEvent.POINTER_LOCK_REQUESTED, this), window.addEventListener(BxEvent.POINTER_LOCK_EXITED, this);else document.addEventListener("pointerlockchange", this.onPointerLockChange), document.addEventListener("pointerlockerror", this.onPointerLockError);if (MkbPopup.getInstance().reset(), AppInterface) {let shortcutKey = StreamSettings.findKeyboardShortcut("mkb.toggle");if (shortcutKey) {let msg = t("press-key-to-toggle-mkb", { key: `<b>${KeyHelper.codeToKeyName(shortcutKey)}</b>` });Toast.show(msg, t("native-mkb"), { html: !0 });}this.waitForMouseData(!1);} else this.waitForMouseData(!0);}destroy() {if (!this.initialized) return;if (this.initialized = !1, this.isPolling = !1, this.enabled = !1, this.stop(), this.waitForMouseData(!1), document.exitPointerLock(), window.removeEventListener("keydown", this.onKeyboardEvent), window.removeEventListener("keyup", this.onKeyboardEvent), AppInterface) window.removeEventListener(BxEvent.POINTER_LOCK_REQUESTED, this), window.removeEventListener(BxEvent.POINTER_LOCK_EXITED, this);else document.removeEventListener("pointerlockchange", this.onPointerLockChange), document.removeEventListener("pointerlockerror", this.onPointerLockError);window.removeEventListener(BxEvent.XCLOUD_POLLING_MODE_CHANGED, this.onPollingModeChanged), BxEventBus.Script.off("dialog.shown", this.onDialogShown), this.mouseDataProvider?.destroy(), window.removeEventListener(BxEvent.XCLOUD_POLLING_MODE_CHANGED, this.onPollingModeChanged);}start() {if (!this.enabled) this.enabled = !0, Toast.show(t("virtual-controller"), t("enabled"), { instant: !0 });this.isPolling = !0, this.escKeyDownTime = -1, window.BX_EXPOSED.toggleLocalCoOp(getStreamPref("localCoOp.enabled")), this.resetXcloudGamepads(), window.navigator.getGamepads = this.patchedGetGamepads, this.waitForMouseData(!1), this.mouseDataProvider?.start();let virtualGamepad = this.getVirtualGamepad();virtualGamepad.connected = !0, virtualGamepad.timestamp = performance.now(), BxEvent.dispatch(window, "gamepadconnected", {gamepad: virtualGamepad}), window.BX_EXPOSED.stopTakRendering = !0, Toast.show(t("virtual-controller"), t("enabled"), { instant: !0 });}stop() {this.enabled = !1, this.isPolling = !1, this.escKeyDownTime = -1;let virtualGamepad = this.getVirtualGamepad();if (virtualGamepad.connected) this.resetXcloudGamepads(), virtualGamepad.connected = !1, virtualGamepad.timestamp = performance.now(), BxEvent.dispatch(window, "gamepaddisconnected", {gamepad: virtualGamepad}), window.navigator.getGamepads = this.nativeGetGamepads;this.waitForMouseData(!0), this.mouseDataProvider?.stop();}static setupEvents() {if (BxEventBus.Stream.on("state.playing", () => {if (STATES.currentStream.titleInfo?.details.hasMkbSupport) NativeMkbHandler.getInstance()?.init();else EmulatedMkbHandler.getInstance()?.init();}), EmulatedMkbHandler.isAllowed())BxEventBus.Stream.on("mkb.setting.updated", () => {EmulatedMkbHandler.getInstance()?.refreshPresetData();});}}
class StreamSettings {static settings = {settings: {},xCloudPollingMode: "all",deviceVibrationIntensity: 0,controllerPollingRate: 4,controllers: {},mkbPreset: null,keyboardShortcuts: {}};static async refreshControllerSettings() {let settings = StreamSettings.settings, controllers = {}, shortcutsTable = ControllerShortcutsTable.getInstance(), mappingTable = ControllerCustomizationsTable.getInstance(), gamepads = window.navigator.getGamepads();for (let gamepad of gamepads) {if (!gamepad?.connected) continue;if (gamepad.id === VIRTUAL_GAMEPAD_ID) continue;let controllerSetting = STORAGE.Stream.getControllerSetting(gamepad.id), shortcutsPreset = await shortcutsTable.getPreset(controllerSetting.shortcutPresetId), shortcutsMapping = !shortcutsPreset ? null : shortcutsPreset.data.mapping, customizationPreset = await mappingTable.getPreset(controllerSetting.customizationPresetId), customizationData = StreamSettings.convertControllerCustomization(customizationPreset?.data);controllers[gamepad.id] = {shortcuts: shortcutsMapping,customization: customizationData};}settings.controllers = controllers, settings.controllerPollingRate = getStreamPref("controller.pollingRate"), await StreamSettings.refreshDeviceVibration();}static preCalculateControllerRange(obj, target, values) {if (values && Array.isArray(values)) {let [from, to] = values;if (from > 1 || to < 100) obj[target] = [from / 100, to / 100];}}static convertControllerCustomization(customization) {if (!customization) return null;let converted = {mapping: {},ranges: {},vibrationIntensity: 1}, gamepadKey;for (gamepadKey in customization.mapping) {let gamepadStr = toXcloudGamepadKey(gamepadKey);if (!gamepadStr) continue;let mappedKey = customization.mapping[gamepadKey];if (typeof mappedKey === "number") converted.mapping[gamepadStr] = toXcloudGamepadKey(mappedKey);else converted.mapping[gamepadStr] = !1;}return StreamSettings.preCalculateControllerRange(converted.ranges, "LeftTrigger", customization.settings.leftTriggerRange), StreamSettings.preCalculateControllerRange(converted.ranges, "RightTrigger", customization.settings.rightTriggerRange), StreamSettings.preCalculateControllerRange(converted.ranges, "LeftThumb", customization.settings.leftStickDeadzone), StreamSettings.preCalculateControllerRange(converted.ranges, "RightThumb", customization.settings.rightStickDeadzone), converted.vibrationIntensity = customization.settings.vibrationIntensity / 100, converted;}static async refreshDeviceVibration() {if (!STATES.browser.capabilities.deviceVibration) return;let mode = getStreamPref("deviceVibration.mode"), intensity = 0;if (mode === "on" || mode === "auto" && !hasGamepad()) intensity = getStreamPref("deviceVibration.intensity") / 100;StreamSettings.settings.deviceVibrationIntensity = intensity, BxEventBus.Stream.emit("deviceVibration.updated", {});}static async refreshMkbSettings() {let settings = StreamSettings.settings, presetId = getStreamPref("mkb.p1.preset.mappingId"), orgPresetData = (await MkbMappingPresetsTable.getInstance().getPreset(presetId)).data, converted = {mapping: {},mouse: Object.assign({}, orgPresetData.mouse)}, key;for (key in orgPresetData.mapping) {let buttonIndex = parseInt(key);if (!orgPresetData.mapping[buttonIndex]) continue;for (let keyName of orgPresetData.mapping[buttonIndex])if (typeof keyName === "string") converted.mapping[keyName] = buttonIndex;}let mouse = converted.mouse;mouse["sensitivityX"] *= 0.001, mouse["sensitivityY"] *= 0.001, mouse["deadzoneCounterweight"] *= 0.01, settings.mkbPreset = converted, BxEventBus.Stream.emit("mkb.setting.updated", {});}static async refreshKeyboardShortcuts() {let settings = StreamSettings.settings, presetId = getStreamPref("keyboardShortcuts.preset.inGameId");if (presetId === 0) {settings.keyboardShortcuts = null, BxEventBus.Stream.emit("keyboardShortcuts.updated", {});return;}let orgPresetData = (await KeyboardShortcutsTable.getInstance().getPreset(presetId)).data.mapping, converted = {}, action;for (action in orgPresetData) {let info = orgPresetData[action], key = `${info.code}:${info.modifiers || 0}`;converted[key] = action;}settings.keyboardShortcuts = converted, BxEventBus.Stream.emit("keyboardShortcuts.updated", {});}static async refreshAllSettings() {window.BX_STREAM_SETTINGS = StreamSettings.settings, await StreamSettings.refreshControllerSettings(), await StreamSettings.refreshMkbSettings(), await StreamSettings.refreshKeyboardShortcuts();}static findKeyboardShortcut(targetAction) {let shortcuts = StreamSettings.settings.keyboardShortcuts;for (let codeStr in shortcuts)if (shortcuts[codeStr] === targetAction) return KeyHelper.parseFullKeyCode(codeStr);return null;}static setup() {let listener = () => {StreamSettings.refreshControllerSettings();};window.addEventListener("gamepadconnected", listener), window.addEventListener("gamepaddisconnected", listener), StreamSettings.refreshAllSettings();}}
class BxNumberStepper extends HTMLInputElement {intervalId = null;isHolding;controlValue;controlMin;controlMax;uiMin;uiMax;steps;options;onChange;$text;$btnInc;$btnDec;$range;onRangeInput;onClick;onPointerUp;onPointerDown;setValue;normalizeValue;static create(key, value, min, max, options = {}, onChange) {options = options || {}, options.suffix = options.suffix || "", options.disabled = !!options.disabled, options.hideSlider = !!options.hideSlider;let $text, $btnInc, $btnDec, $range, self = CE("div", {class: "bx-number-stepper",id: `bx_setting_${escapeCssSelector(key)}`}, CE("div", !1, $btnDec = CE("button", {_dataset: {type: "dec"},type: "button",class: options.hideSlider ? "bx-focusable" : "",tabindex: options.hideSlider ? 0 : -1}, "-"), $text = CE("span"), $btnInc = CE("button", {_dataset: {type: "inc"},type: "button",class: options.hideSlider ? "bx-focusable" : "",tabindex: options.hideSlider ? 0 : -1}, "+")));if (self.$text = $text, self.$btnInc = $btnInc, self.$btnDec = $btnDec, self.onChange = onChange, self.onRangeInput = BxNumberStepper.onRangeInput.bind(self), self.onClick = BxNumberStepper.onClick.bind(self), self.onPointerUp = BxNumberStepper.onPointerUp.bind(self), self.onPointerDown = BxNumberStepper.onPointerDown.bind(self), self.controlMin = min, self.controlMax = max, self.isHolding = !1, self.options = options, self.uiMin = options.reverse ? -max : min, self.uiMax = options.reverse ? -min : max, self.steps = Math.max(options.steps || 1, 1), BxNumberStepper.setValue.call(self, value), options.disabled) return $btnInc.disabled = !0, $btnInc.classList.add("bx-inactive"), $btnDec.disabled = !0, $btnDec.classList.add("bx-inactive"), self.disabled = !0, self;if ($range = CE("input", {id: `bx_inp_setting_${key}`,type: "range",min: self.uiMin,max: self.uiMax,value: options.reverse ? -value : value,step: self.steps,tabindex: 0}), self.$range = $range, options.hideSlider && $range.classList.add("bx-gone"), self.addEventListener("input", self.onRangeInput), self.appendChild($range), options.ticks || options.exactTicks) {let markersId = `markers-${key}`, $markers = CE("datalist", { id: markersId });if ($range.setAttribute("list", markersId), options.exactTicks) {let start = Math.max(Math.floor(min / options.exactTicks), 1) * options.exactTicks;if (start === min) start += options.exactTicks;for (let i = start;i < max; i += options.exactTicks)$markers.appendChild(CE("option", {value: options.reverse ? -i : i}));} else for (let i = self.uiMin + options.ticks;i < self.uiMax; i += options.ticks)$markers.appendChild(CE("option", { value: i }));self.appendChild($markers);}return BxNumberStepper.updateButtonsVisibility.call(self), self.addEventListener("click", self.onClick), self.addEventListener("pointerdown", self.onPointerDown), self.addEventListener("contextmenu", BxNumberStepper.onContextMenu), setNearby(self, {focus: options.hideSlider ? $btnInc : $range}), Object.defineProperty(self, "value", {get() {return self.controlValue;},set(value2) {BxNumberStepper.setValue.call(self, value2);}}), Object.defineProperty(self, "disabled", {get() {return $range.disabled;},set(value2) {$btnDec.disabled = value2, $btnInc.disabled = value2, $range.disabled = value2;}}), self;}static setValue(value) {if (this.controlValue = BxNumberStepper.normalizeValue.call(this, value), this.$text.textContent = BxNumberStepper.updateTextValue.call(this), this.$range) this.$range.value = (this.options.reverse ? -this.controlValue : this.controlValue).toString();BxNumberStepper.updateButtonsVisibility.call(this);}static normalizeValue(value) {return value = parseInt(value), value = Math.max(this.controlMin, value), value = Math.min(this.controlMax, value), value;}static onRangeInput(e) {let value = parseInt(e.target.value);if (this.options.reverse) value *= -1;if (BxNumberStepper.setValue.call(this, value), BxNumberStepper.updateButtonsVisibility.call(this), !e.ignoreOnChange && this.onChange) this.onChange(e, value);}static onClick(e) {if (e.preventDefault(), this.isHolding) return;let $btn = e.target.closest("button");$btn && BxNumberStepper.buttonPressed.call(this, e, $btn), BxNumberStepper.clearIntervalId.call(this), this.isHolding = !1;}static onPointerDown(e) {BxNumberStepper.clearIntervalId.call(this);let $btn = e.target.closest("button");if (!$btn) return;this.isHolding = !0, e.preventDefault(), this.intervalId = window.setInterval((e2) => {BxNumberStepper.buttonPressed.call(this, e2, $btn);}, 200), window.addEventListener("pointerup", this.onPointerUp, { once: !0 }), window.addEventListener("pointercancel", this.onPointerUp, { once: !0 });}static onPointerUp(e) {BxNumberStepper.clearIntervalId.call(this), this.isHolding = !1;}static onContextMenu(e) {e.preventDefault();}static updateTextValue() {let value = this.controlValue, textContent = null;if (this.options.customTextValue) textContent = this.options.customTextValue(value, this.controlMin, this.controlMax);if (textContent === null) textContent = value.toString() + this.options.suffix;return textContent;}static buttonPressed(e, $btn) {BxNumberStepper.change.call(this, $btn.dataset.type);}static change(direction) {let value = this.controlValue;if (value = this.options.reverse ? -value : value, direction === "dec") value = Math.max(this.uiMin, value - this.steps);else value = Math.min(this.uiMax, value + this.steps);value = this.options.reverse ? -value : value, BxNumberStepper.setValue.call(this, value), BxNumberStepper.updateButtonsVisibility.call(this), this.onChange && this.onChange(null, this.controlValue);}static clearIntervalId() {this.intervalId && clearInterval(this.intervalId), this.intervalId = null;}static updateButtonsVisibility() {if (this.$btnDec.classList.toggle("bx-inactive", this.controlValue === this.uiMin), this.$btnInc.classList.toggle("bx-inactive", this.controlValue === this.uiMax), this.controlValue === this.uiMin || this.controlValue === this.uiMax) BxNumberStepper.clearIntervalId.call(this);}}
class SettingElement {static renderOptions(key, setting, currentValue, onChange) {let $control = CE("select", {tabindex: 0}), $parent;if (setting.optionsGroup) $parent = CE("optgroup", {label: setting.optionsGroup}), $control.appendChild($parent);else $parent = $control;for (let value in setting.options) {let label = setting.options[value], $option = CE("option", { value }, label);$parent.appendChild($option);}return $control.value = currentValue, onChange && $control.addEventListener("input", (e) => {let target = e.target, value = setting.type && setting.type === "number" ? parseInt(target.value) : target.value;!e.ignoreOnChange && onChange(e, value);}), $control.setValue = (value) => {$control.value = value;}, $control;}static renderMultipleOptions(key, setting, currentValue, onChange, params = {}) {let $control = CE("select", {multiple: !0,tabindex: 0}), totalOptions = Object.keys(setting.multipleOptions).length, size = params.size ? Math.min(params.size, totalOptions) : totalOptions;$control.setAttribute("size", size.toString());for (let value in setting.multipleOptions) {let label = setting.multipleOptions[value], $option = CE("option", { value }, label);$option.selected = currentValue.indexOf(value) > -1, $option.addEventListener("mousedown", function(e) {e.preventDefault();let target = e.target;target.selected = !target.selected;let $parent = target.parentElement;$parent.focus(), BxEvent.dispatch($parent, "input");}), $control.appendChild($option);}return $control.addEventListener("mousedown", function(e) {let self = this, orgScrollTop = self.scrollTop;window.setTimeout(() => self.scrollTop = orgScrollTop, 0);}), $control.addEventListener("mousemove", (e) => e.preventDefault()), onChange && $control.addEventListener("input", (e) => {let target = e.target, values = Array.from(target.selectedOptions).map((i) => i.value);!e.ignoreOnChange && onChange(e, values);}), Object.defineProperty($control, "value", {get() {return Array.from($control.options).filter((option) => option.selected).map((option) => option.value);},set(value) {let values = value.split(",");Array.from($control.options).forEach((option) => {option.selected = values.includes(option.value);});}}), $control;}static renderCheckbox(key, setting, currentValue, onChange) {let $control = CE("input", { type: "checkbox", tabindex: 0 });return $control.checked = currentValue, onChange && $control.addEventListener("input", (e) => {!e.ignoreOnChange && onChange(e, e.target.checked);}), $control.setValue = (value) => {$control.checked = !!value;}, $control;}static renderNumberStepper(key, setting, value, onChange, options = {}) {return BxNumberStepper.create(key, value, setting.min, setting.max, options, onChange);}static METHOD_MAP = {options: SettingElement.renderOptions,"multiple-options": SettingElement.renderMultipleOptions,"number-stepper": SettingElement.renderNumberStepper,checkbox: SettingElement.renderCheckbox};static render(type, key, setting, currentValue, onChange, options) {let method = SettingElement.METHOD_MAP[type], $control = method(...Array.from(arguments).slice(1));if (type !== "number-stepper") $control.id = `bx_setting_${escapeCssSelector(key)}`;if (type === "options" || type === "multiple-options") $control.name = $control.id;return $control;}static fromPref(key, onChange, overrideParams = {}) {let { definition, storage } = getPrefInfo(key);if (!definition) return null;let currentValue = storage.getSetting(key), type;if ("options" in definition) type = "options";else if ("multipleOptions" in definition) type = "multiple-options";else if (typeof definition.default === "number") type = "number-stepper";else type = "checkbox";let params = {};if ("params" in definition) params = Object.assign(overrideParams, definition.params || {});if (params.disabled) currentValue = definition.default;return SettingElement.render(type, key, definition, currentValue, (e, value) => {if (isGlobalPref(key)) setGlobalPref(key, value, "ui");else {let id = SettingsManager.getInstance().getTargetGameId();setGamePref(id, key, value, "ui");}onChange && onChange(e, value);}, params);}}
class BxSelectElement extends HTMLSelectElement {isControllerFriendly;optionsList;indicatorsList;$indicators;visibleIndex;isMultiple;$select;$btnNext;$btnPrev;$label;$checkBox;static create($select, forceFriendly = !1) {let isControllerFriendly = forceFriendly || getGlobalPref("ui.controllerFriendly");if ($select.multiple && !isControllerFriendly) return $select.classList.add("bx-select"), $select;$select.removeAttribute("tabindex");let $wrapper = CE("div", {class: "bx-select",_dataset: {controllerFriendly: isControllerFriendly}});if ($select.classList.contains("bx-full-width")) $wrapper.classList.add("bx-full-width");let $content, self = $wrapper;self.isControllerFriendly = isControllerFriendly, self.isMultiple = $select.multiple, self.visibleIndex = $select.selectedIndex, self.$select = $select, self.optionsList = Array.from($select.querySelectorAll("option")), self.$indicators = CE("div", { class: "bx-select-indicators" }), self.indicatorsList = [];let $btnPrev, $btnNext;if (isControllerFriendly) {$btnPrev = createButton({label: "<",style: 64}), $btnNext = createButton({label: ">",style: 64}), setNearby($wrapper, {orientation: "horizontal",focus: $btnNext}), self.$btnNext = $btnNext, self.$btnPrev = $btnPrev;let boundOnPrevNext = BxSelectElement.onPrevNext.bind(self);$btnPrev.addEventListener("click", boundOnPrevNext), $btnNext.addEventListener("click", boundOnPrevNext);} else $select.addEventListener("change", (e) => {self.visibleIndex = $select.selectedIndex, BxSelectElement.resetIndicators.call(self), BxSelectElement.render.call(self);});if (self.isMultiple) $content = CE("button", {class: "bx-select-value bx-focusable",tabindex: 0}, CE("div", !1, self.$checkBox = CE("input", { type: "checkbox" }), self.$label = CE("span", !1, "")), self.$indicators), $content.addEventListener("click", (e) => {self.$checkBox.click();}), self.$checkBox.addEventListener("input", (e) => {let $option = BxSelectElement.getOptionAtIndex.call(self, self.visibleIndex);$option && ($option.selected = e.target.checked), BxEvent.dispatch($select, "input");});else $content = CE("div", !1, self.$label = CE("label", { for: $select.id + "_checkbox" }, ""), self.$indicators);return $select.addEventListener("input", BxSelectElement.render.bind(self)), new MutationObserver((mutationList, observer2) => {mutationList.forEach((mutation) => {if (mutation.type === "childList" || mutation.type === "attributes") self.visibleIndex = $select.selectedIndex, self.optionsList = Array.from($select.querySelectorAll("option")), BxSelectElement.resetIndicators.call(self), BxSelectElement.render.call(self);});}).observe($select, {subtree: !0,childList: !0,attributes: !0}), self.append($select, $btnPrev || "", $content, $btnNext || ""), BxSelectElement.resetIndicators.call(self), BxSelectElement.render.call(self), Object.defineProperty(self, "value", {get() {return $select.value;},set(value) {self.optionsList = Array.from($select.querySelectorAll("option")), $select.value = value, self.visibleIndex = $select.selectedIndex, BxSelectElement.resetIndicators.call(self), BxSelectElement.render.call(self);}}), Object.defineProperty(self, "disabled", {get() {return $select.disabled;},set(value) {$select.disabled = value;}}), self.addEventListener = function() {$select.addEventListener.apply($select, arguments);}, self.removeEventListener = function() {$select.removeEventListener.apply($select, arguments);}, self.dispatchEvent = function() {return $select.dispatchEvent.apply($select, arguments);}, self.appendChild = function(node) {return $select.appendChild(node), node;}, self;}static resetIndicators() {let {optionsList,indicatorsList,$indicators} = this, targetSize = optionsList.length;if (indicatorsList.length > targetSize) while (indicatorsList.length > targetSize)indicatorsList.pop()?.remove();else if (indicatorsList.length < targetSize) while (indicatorsList.length < targetSize) {let $indicator = CE("span", {});indicatorsList.push($indicator), $indicators.appendChild($indicator);}for (let $indicator of indicatorsList)clearDataSet($indicator);$indicators.classList.toggle("bx-invisible", targetSize <= 1);}static getOptionAtIndex(index) {return this.optionsList[index];}static render(e) {let {$label,$btnNext,$btnPrev,$checkBox,optionsList,indicatorsList} = this;if (e && e.manualTrigger) this.visibleIndex = this.$select.selectedIndex;this.visibleIndex = BxSelectElement.normalizeIndex.call(this, this.visibleIndex);let $option = BxSelectElement.getOptionAtIndex.call(this, this.visibleIndex), content = "";if ($option) {let $parent = $option.parentElement, hasLabel = $parent instanceof HTMLOptGroupElement || this.$select.querySelector("optgroup");if (content = $option.dataset.label || $option.textContent || "", content && hasLabel) {let groupLabel = $parent instanceof HTMLOptGroupElement ? $parent.label : " ";$label.innerHTML = "";let fragment = document.createDocumentFragment();fragment.appendChild(CE("span", !1, groupLabel)), fragment.appendChild(document.createTextNode(content)), $label.appendChild(fragment);} else $label.textContent = content;} else $label.textContent = content;if ($label.classList.toggle("bx-line-through", $option && $option.disabled), this.isMultiple) $checkBox.checked = $option?.selected || !1, $checkBox.classList.toggle("bx-gone", !content);let disableButtons = optionsList.length <= 1;$btnPrev?.classList.toggle("bx-gone", disableButtons), $btnNext?.classList.toggle("bx-gone", disableButtons);for (let i = 0;i < optionsList.length; i++) {let $option2 = optionsList[i], $indicator = indicatorsList[i];if (!$option2 || !$indicator) continue;if (clearDataSet($indicator), $option2.selected) $indicator.dataset.selected = "true";if ($option2.index === this.visibleIndex) $indicator.dataset.highlighted = "true";}}static normalizeIndex(index) {return Math.min(Math.max(index, 0), this.optionsList.length - 1);}static onPrevNext(e) {if (!e.target) return;let {$btnNext,$select,isMultiple,visibleIndex: currentIndex} = this, newIndex = e.target.closest("button") === $btnNext ? currentIndex + 1 : currentIndex - 1;if (newIndex > this.optionsList.length - 1) newIndex = 0;else if (newIndex < 0) newIndex = this.optionsList.length - 1;if (newIndex = BxSelectElement.normalizeIndex.call(this, newIndex), this.visibleIndex = newIndex, !isMultiple && newIndex !== currentIndex) $select.selectedIndex = newIndex;if (isMultiple) BxSelectElement.render.call(this);else BxEvent.dispatch($select, "input");}}
class XboxApi {static CACHED_TITLES = {};static async getProductTitle(xboxTitleId) {if (xboxTitleId = xboxTitleId.toString(), XboxApi.CACHED_TITLES[xboxTitleId]) return XboxApi.CACHED_TITLES[xboxTitleId];let title;try {let url = `https://displaycatalog.mp.microsoft.com/v7.0/products/lookup?market=US&languages=en&value=${xboxTitleId}&alternateId=XboxTitleId&fieldsTemplate=browse`;title = (await (await NATIVE_FETCH(url)).json()).Products[0].LocalizedProperties[0].ProductTitle;} catch (e) {title = "Unknown Game #" + xboxTitleId;}return XboxApi.CACHED_TITLES[xboxTitleId] = title, title;}}
class SettingsManager {static instance;static getInstance = () => SettingsManager.instance ?? (SettingsManager.instance = new SettingsManager);$streamSettingsSelection;$tips;playingGameId = -1;targetGameId = -1;SETTINGS = {"localCoOp.enabled": {onChange: () => {BxExposed.toggleLocalCoOp(getStreamPref("localCoOp.enabled"));}},"deviceVibration.mode": {onChange: StreamSettings.refreshControllerSettings},"deviceVibration.intensity": {onChange: StreamSettings.refreshControllerSettings},"controller.pollingRate": {onChange: StreamSettings.refreshControllerSettings},"controller.settings": {onChange: StreamSettings.refreshControllerSettings},"nativeMkb.scroll.sensitivityX": {onChange: () => {let value = getStreamPref("nativeMkb.scroll.sensitivityX");NativeMkbHandler.getInstance()?.setHorizontalScrollMultiplier(value / 100);}},"nativeMkb.scroll.sensitivityY": {onChange: () => {let value = getStreamPref("nativeMkb.scroll.sensitivityY");NativeMkbHandler.getInstance()?.setVerticalScrollMultiplier(value / 100);}},"video.player.type": {onChange: updateVideoPlayer,onChangeUi: onChangeVideoPlayerType},"video.player.powerPreference": {onChange: () => {if (!STATES.currentStream.streamPlayerManager) return;updateVideoPlayer();}},"video.processing": {onChange: updateVideoPlayer,onChangeUi: onChangeVideoPlayerType},"video.processing.mode": {onChange: updateVideoPlayer},"video.processing.sharpness": {onChange: updateVideoPlayer},"video.maxFps": {onChange: () => {let value = getStreamPref("video.maxFps");limitVideoPlayerFps(value);}},"video.ratio": {onChange: updateVideoPlayer},"video.brightness": {onChange: updateVideoPlayer},"video.contrast": {onChange: updateVideoPlayer},"video.saturation": {onChange: updateVideoPlayer},"video.position": {onChange: updateVideoPlayer},"audio.volume": {onChange: () => {let value = getStreamPref("audio.volume");SoundShortcut.setGainNodeVolume(value);}},"stats.items": {onChange: StreamStats.refreshStyles},"stats.quickGlance.enabled": {onChange: () => {if (!getStreamPref("stats.quickGlance.enabled")) StreamStats.getInstance().stop(!0);}},"stats.position": {onChange: StreamStats.refreshStyles},"stats.textSize": {onChange: StreamStats.refreshStyles},"stats.opacity.all": {onChange: StreamStats.refreshStyles},"stats.opacity.background": {onChange: StreamStats.refreshStyles},"stats.colors": {onChange: StreamStats.refreshStyles},"mkb.p1.preset.mappingId": {onChange: StreamSettings.refreshMkbSettings},"mkb.p1.slot": {onChange: () => {EmulatedMkbHandler.getInstance()?.resetXcloudGamepads();}},"keyboardShortcuts.preset.inGameId": {onChange: StreamSettings.refreshKeyboardShortcuts}};constructor() {BxEventBus.Stream.on("setting.changed", (data) => {if (isStreamPref(data.settingKey)) this.updateStreamElement(data.settingKey);}), BxEventBus.Stream.on("gameSettings.switched", ({ id }) => {this.switchGameSettings(id);}), this.renderStreamSettingsSelection();}updateStreamElement(key, onChanges, onChangeUis) {let info = this.SETTINGS[key];if (info.onChangeUi) if (onChangeUis) onChangeUis.add(info.onChangeUi);else info.onChangeUi();if (info.onChange && STATES.isPlaying) if (onChanges) onChanges.add(info.onChange);else info.onChange();let $elm = info.$element;if (!$elm) return;let value = getGamePref(this.targetGameId, key, !0);if ("setValue" in $elm) $elm.setValue(value);else $elm.value = value.toString();this.updateDataset($elm, key);}switchGameSettings(id) {if (setGameIdPref(id), this.targetGameId === id) return;let onChanges = new Set, onChangeUis = new Set, oldGameId = this.targetGameId;this.targetGameId = id;let key;for (key in this.SETTINGS) {if (!isStreamPref(key)) continue;let oldValue = getGamePref(oldGameId, key, !0), newValue = getGamePref(this.targetGameId, key, !0);if (oldValue === newValue) continue;this.updateStreamElement(key, onChanges, onChangeUis);}onChangeUis.forEach((fn) => fn && fn()), onChanges.forEach((fn) => fn && fn()), this.$tips.classList.toggle("bx-gone", id < 0);}setElement(pref, $elm) {if (!this.SETTINGS[pref]) this.SETTINGS[pref] = {};this.updateDataset($elm, pref), this.SETTINGS[pref].$element = $elm;}getElement(pref, params) {if (!this.SETTINGS[pref]) this.SETTINGS[pref] = {};let $elm = this.SETTINGS[pref].$element;if (!$elm) $elm = SettingElement.fromPref(pref, null, params), this.SETTINGS[pref].$element = $elm;return this.updateDataset($elm, pref), $elm;}hasElement(pref) {return !!this.SETTINGS[pref]?.$element;}updateDataset($elm, pref) {if (this.targetGameId === this.playingGameId && hasGamePref(this.playingGameId, pref)) $elm.dataset.override = "true";else delete $elm.dataset.override;}renderStreamSettingsSelection() {this.$tips = CE("p", { class: "bx-gone" }, `⇐ Ｑ ⟶: ${t("reset-highlighted-setting")}`);let $select = BxSelectElement.create(CE("select", !1, CE("optgroup", { label: t("settings-for") }, CE("option", { value: -1 }, t("all-games")))), !0);$select.addEventListener("input", (e) => {let id = parseInt($select.value);BxEventBus.Stream.emit("gameSettings.switched", { id });}), this.$streamSettingsSelection = CE("div", {class: "bx-stream-settings-selection bx-gone",_nearby: { orientation: "vertical" }}, CE("div", !1, $select), this.$tips), BxEventBus.Stream.on("xboxTitleId.changed", async ({ id }) => {this.playingGameId = id;let gameSettings = STORAGE.Stream.getGameSettings(id), selectedId = gameSettings && !gameSettings.isEmpty() ? id : -1;setGameIdPref(selectedId);let $optGroup = $select.querySelector("optgroup");while ($optGroup.childElementCount > 1)$optGroup.lastElementChild?.remove();if (id >= 0) {let title = id === 0 ? "Xbox" : await XboxApi.getProductTitle(id);$optGroup.appendChild(CE("option", {value: id}, title));}$select.value = selectedId.toString(), BxEventBus.Stream.emit("gameSettings.switched", { id: selectedId });});}getStreamSettingsSelection() {return this.$streamSettingsSelection;}getTargetGameId() {return this.targetGameId;}}
function onChangeVideoPlayerType() {let playerType = getStreamPref("video.player.type"), processing = getStreamPref("video.processing"), settingsManager = SettingsManager.getInstance();if (!settingsManager.hasElement("video.processing")) return;let isDisabled = !1, $videoProcessing = settingsManager.getElement("video.processing"), $videoProcessingMode = settingsManager.getElement("video.processing.mode"), $videoSharpness = settingsManager.getElement("video.processing.sharpness"), $videoPowerPreference = settingsManager.getElement("video.player.powerPreference"), $videoMaxFps = settingsManager.getElement("video.maxFps"), $optCas = $videoProcessing.querySelector(`option[value=${"cas"}]`);if (playerType === "default") {if ($videoProcessing.value = "usm", setStreamPref("video.processing", "usm", "direct"), $optCas && ($optCas.disabled = !0), UserAgent.isSafari()) isDisabled = !0;} else $optCas && ($optCas.disabled = !1);$videoProcessing.disabled = isDisabled, $videoSharpness.dataset.disabled = isDisabled.toString(), $videoProcessingMode.closest(".bx-settings-row").classList.toggle("bx-gone", !(playerType === "webgl2" && processing === "cas")), $videoPowerPreference.closest(".bx-settings-row").classList.toggle("bx-gone", playerType !== "webgl2"), $videoMaxFps.closest(".bx-settings-row").classList.toggle("bx-gone", playerType === "default");}
function limitVideoPlayerFps(targetFps) {STATES.currentStream.streamPlayerManager?.getCanvasPlayer()?.setTargetFps(targetFps);}
function updateVideoPlayer() {let streamPlayerManager = STATES.currentStream.streamPlayerManager;if (!streamPlayerManager) return;let options = {processing: getStreamPref("video.processing"),processingMode: getStreamPref("video.processing.mode"),sharpness: getStreamPref("video.processing.sharpness"),saturation: getStreamPref("video.saturation"),contrast: getStreamPref("video.contrast"),brightness: getStreamPref("video.brightness")};streamPlayerManager.switchPlayerType(getStreamPref("video.player.type")), limitVideoPlayerFps(getStreamPref("video.maxFps")), streamPlayerManager.updateOptions(options), streamPlayerManager.refreshPlayer();}
function resizeVideoPlayer() {STATES.currentStream.streamPlayerManager?.resizePlayer();}
window.addEventListener("resize", resizeVideoPlayer);
class NavigationDialog {dialogManager;onMountedCallbacks = [];constructor() {this.dialogManager = NavigationDialogManager.getInstance();}isCancellable() {return !0;}isOverlayVisible() {return !0;}show(configs = {}, clearStack = !1) {if (NavigationDialogManager.getInstance().show(this, configs, clearStack), !this.getFocusedElement()) this.focusIfNeeded();}hide() {NavigationDialogManager.getInstance().hide();}getFocusedElement() {let $activeElement = document.activeElement;if (!$activeElement) return null;if (this.$container.contains($activeElement)) return $activeElement;return null;}onBeforeMount(configs = {}) {}onMounted(configs = {}) {for (let callback of this.onMountedCallbacks)callback.call(this);}onBeforeUnmount() {}onUnmounted() {}handleKeyPress(key) {return !1;}handleGamepad(button) {return !1;}}
class NavigationDialogManager {static instance;static getInstance = () => NavigationDialogManager.instance ?? (NavigationDialogManager.instance = new NavigationDialogManager);LOG_TAG = "NavigationDialogManager";static GAMEPAD_POLLING_INTERVAL = 50;static GAMEPAD_KEYS = [0,1,2,3,12,15,13,14,4,5,6,7,10,11,8,9];static GAMEPAD_DIRECTION_MAP = {12: 1,13: 3,14: 4,15: 2,100: 1,101: 3,102: 4,103: 2};static SIBLING_PROPERTY_MAP = {horizontal: {4: "previousElementSibling",2: "nextElementSibling"},vertical: {1: "previousElementSibling",3: "nextElementSibling"}};gamepadPollingIntervalId = null;gamepadLastStates = [];gamepadHoldingIntervalId = null;$overlay;$container;dialog = null;dialogsStack = [];constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.$overlay = CE("div", { class: "bx-navigation-dialog-overlay bx-gone" }), this.$overlay.addEventListener("click", (e) => {e.preventDefault(), e.stopPropagation(), this.dialog?.isCancellable() && this.hide();}), document.documentElement.appendChild(this.$overlay), this.$container = CE("div", { class: "bx-navigation-dialog bx-gone" }), document.documentElement.appendChild(this.$container), window.addEventListener(BxEvent.XCLOUD_GUIDE_MENU_SHOWN, (e) => this.hide()), new MutationObserver((mutationList) => {if (mutationList.length === 0 || mutationList[0].addedNodes.length === 0) return;let $dialog = mutationList[0].addedNodes[0];if (!$dialog || !($dialog instanceof HTMLElement)) return;calculateSelectBoxes($dialog);}).observe(this.$container, { childList: !0 });}updateActiveInput(input) {document.documentElement.dataset.activeInput = input;}handleEvent(event) {switch (event.type) {case "keydown":this.updateActiveInput("keyboard");let $target = event.target, keyboardEvent = event, keyCode = keyboardEvent.code || keyboardEvent.key, handled = this.dialog?.handleKeyPress(keyCode);if (handled) {event.preventDefault(), event.stopPropagation();return;}if (keyCode === "ArrowUp" || keyCode === "ArrowDown") handled = !0, this.focusDirection(keyCode === "ArrowUp" ? 1 : 3);else if (keyCode === "ArrowLeft" || keyCode === "ArrowRight") {if (!($target instanceof HTMLInputElement && ($target.type === "text" || $target.type === "range"))) handled = !0, this.focusDirection(keyCode === "ArrowLeft" ? 4 : 2);} else if (keyCode === "Enter" || keyCode === "NumpadEnter" || keyCode === "Space") {if (!($target instanceof HTMLInputElement && $target.type === "text")) handled = !0, $target.dispatchEvent(new MouseEvent("click", { bubbles: !0 }));} else if (keyCode === "Escape") handled = !0, this.hide();if (handled) event.preventDefault(), event.stopPropagation();break;}}isShowing() {return this.$container && !this.$container.classList.contains("bx-gone");}pollGamepad = () => {let gamepads = window.navigator.getGamepads();for (let gamepad of gamepads) {if (!gamepad || !gamepad.connected) continue;if (gamepad.id === VIRTUAL_GAMEPAD_ID) continue;let { axes, buttons } = gamepad, releasedButton = null, heldButton = null, lastState = this.gamepadLastStates[gamepad.index], lastTimestamp, lastKey, lastKeyPressed;if (lastState) [lastTimestamp, lastKey, lastKeyPressed] = lastState;if (lastTimestamp && lastTimestamp === gamepad.timestamp) continue;for (let key of NavigationDialogManager.GAMEPAD_KEYS)if (lastKey === key && !buttons[key].pressed) {releasedButton = key;break;} else if (buttons[key].pressed) {heldButton = key;break;}if (heldButton === null && releasedButton === null && axes && axes.length >= 2) {if (lastKey) {let releasedHorizontal = Math.abs(axes[0]) < 0.1 && (lastKey === 102 || lastKey === 103), releasedVertical = Math.abs(axes[1]) < 0.1 && (lastKey === 100 || lastKey === 101);if (releasedHorizontal || releasedVertical) releasedButton = lastKey;else heldButton = lastKey;} else if (axes[0] < -0.5) heldButton = 102;else if (axes[0] > 0.5) heldButton = 103;else if (axes[1] < -0.5) heldButton = 100;else if (axes[1] > 0.5) heldButton = 101;}if (heldButton !== null) {if (this.gamepadLastStates[gamepad.index] = [gamepad.timestamp, heldButton, !1], this.clearGamepadHoldingInterval(), NavigationDialogManager.GAMEPAD_DIRECTION_MAP[heldButton]) this.gamepadHoldingIntervalId = window.setInterval(() => {let lastState2 = this.gamepadLastStates[gamepad.index];if (lastState2) {if ([lastTimestamp, lastKey, lastKeyPressed] = lastState2, lastKey === heldButton) {this.handleGamepad(gamepad, heldButton);return;}}this.clearGamepadHoldingInterval();}, 100);continue;}if (releasedButton === null) {this.clearGamepadHoldingInterval();continue;}if (this.gamepadLastStates[gamepad.index] = null, lastKeyPressed) return;if (this.updateActiveInput("gamepad"), this.handleGamepad(gamepad, releasedButton)) return;if (releasedButton === 0) {document.activeElement?.dispatchEvent(new MouseEvent("click", { bubbles: !0 }));return;} else if (releasedButton === 1) {this.hide();return;}}};handleGamepad(gamepad, key) {let handled = this.dialog?.handleGamepad(key);if (handled) return !0;let direction = NavigationDialogManager.GAMEPAD_DIRECTION_MAP[key];if (!direction) return !1;if (document.activeElement instanceof HTMLInputElement && document.activeElement.type === "range") {let $range = document.activeElement;if (direction === 4 || direction === 2) {let $numberStepper = $range.closest(".bx-number-stepper");if ($numberStepper) BxNumberStepper.change.call($numberStepper, direction === 4 ? "dec" : "inc");else $range.value = (parseInt($range.value) + parseInt($range.step) * (direction === 4 ? -1 : 1)).toString(), $range.dispatchEvent(new InputEvent("input"));handled = !0;}}if (!handled) this.focusDirection(direction);return this.gamepadLastStates[gamepad.index] && (this.gamepadLastStates[gamepad.index][2] = !0), !0;}clearGamepadHoldingInterval() {this.gamepadHoldingIntervalId && window.clearInterval(this.gamepadHoldingIntervalId), this.gamepadHoldingIntervalId = null;}show(dialog, configs = {}, clearStack = !1) {this.clearGamepadHoldingInterval(), BxEventBus.Script.emit("dialog.shown", {}), window.BX_EXPOSED.disableGamepadPolling = !0, document.body.classList.add("bx-no-scroll"), this.unmountCurrentDialog(), this.dialogsStack.push(dialog), this.dialog = dialog, dialog.onBeforeMount(configs), this.$container.appendChild(dialog.getContent()), dialog.onMounted(configs), this.$overlay.classList.remove("bx-gone"), this.$overlay.classList.toggle("bx-invisible", !dialog.isOverlayVisible()), this.$container.classList.remove("bx-gone"), this.$container.addEventListener("keydown", this), this.startGamepadPolling();}hide() {if (this.clearGamepadHoldingInterval(), !this.isShowing()) return;if (document.body.classList.remove("bx-no-scroll"), BxEventBus.Script.emit("dialog.dismissed", {}), this.$overlay.classList.add("bx-gone"), this.$overlay.classList.remove("bx-invisible"), this.$container.classList.add("bx-gone"), this.$container.removeEventListener("keydown", this), this.stopGamepadPolling(), this.dialog) {let dialogIndex = this.dialogsStack.indexOf(this.dialog);if (dialogIndex > -1) this.dialogsStack = this.dialogsStack.slice(0, dialogIndex);}if (this.unmountCurrentDialog(), window.BX_EXPOSED.disableGamepadPolling = !1, this.dialogsStack.length) this.dialogsStack[this.dialogsStack.length - 1].show();}focus($elm) {if (!$elm) return !1;if ($elm.nearby && $elm.nearby.focus) if ($elm.nearby.focus instanceof HTMLElement) return this.focus($elm.nearby.focus);else return $elm.nearby.focus();return $elm.focus(), $elm === document.activeElement;}getOrientation($elm) {let nearby = $elm.nearby || {};if (nearby.selfOrientation) return nearby.selfOrientation;let orientation, $current = $elm.parentElement;while ($current !== this.$container) {let tmp = $current.nearby?.orientation;if ($current.nearby && tmp) {orientation = tmp;break;}$current = $current.parentElement;}return orientation = orientation || "vertical", setNearby($elm, {selfOrientation: orientation}), orientation;}findNextTarget($focusing, direction, checkParent = !1, checked = []) {if (!$focusing || $focusing === this.$container) return null;if (checked.includes($focusing)) return null;checked.push($focusing);let $target = $focusing, $parent = $target.parentElement, nearby = $target.nearby || {}, orientation = this.getOrientation($target);if (nearby[1] && direction === 1) return nearby[1];else if (nearby[3] && direction === 3) return nearby[3];else if (nearby[4] && direction === 4) return nearby[4];else if (nearby[2] && direction === 2) return nearby[2];let siblingProperty = NavigationDialogManager.SIBLING_PROPERTY_MAP[orientation][direction];if (siblingProperty) {let $sibling = $target;while ($sibling[siblingProperty]) {$sibling = $sibling[siblingProperty];let $focusable = this.findFocusableElement($sibling, direction);if ($focusable) return $focusable;}}if (nearby.loop) {if (nearby.loop(direction)) return null;}if (checkParent) return this.findNextTarget($parent, direction, checkParent, checked);return null;}findFocusableElement($elm, direction) {if (!$elm) return null;if (!!$elm.disabled) return null;if (!isElementVisible($elm)) return null;if ($elm.tabIndex > -1) return $elm;let focus = $elm.nearby?.focus;if (focus) {if (focus instanceof HTMLElement) return this.findFocusableElement(focus, direction);else if (typeof focus === "function") {if (focus()) return document.activeElement;}}let children = Array.from($elm.children), orientation = $elm.nearby?.orientation || "vertical";if (orientation === "horizontal" || orientation === "vertical" && direction === 1) children.reverse();for (let $child of children) {if (!$child || !($child instanceof HTMLElement)) return null;let $target = this.findFocusableElement($child, direction);if ($target) return $target;}return null;}startGamepadPolling() {this.stopGamepadPolling(), this.gamepadPollingIntervalId = window.setInterval(this.pollGamepad, NavigationDialogManager.GAMEPAD_POLLING_INTERVAL);}stopGamepadPolling() {this.gamepadLastStates = [], this.gamepadPollingIntervalId && window.clearInterval(this.gamepadPollingIntervalId), this.gamepadPollingIntervalId = null;}focusDirection(direction) {let dialog = this.dialog;if (!dialog) return;let $focusing = dialog.getFocusedElement();if (!$focusing || !this.findFocusableElement($focusing, direction)) return dialog.focusIfNeeded(), null;let $target = this.findNextTarget($focusing, direction, !0);this.focus($target);}unmountCurrentDialog() {let dialog = this.dialog;dialog && dialog.onBeforeUnmount(), this.$container.firstChild?.remove(), dialog && dialog.onUnmounted(), this.dialog = null;}}
var LOG_TAG = "TouchController";
class TouchController {static #EVENT_SHOW_DEFAULT_CONTROLLER = new MessageEvent("message", {data: JSON.stringify({content: '{"layoutId":""}',target: "/streaming/touchcontrols/showlayoutv2",type: "Message"}),origin: "better-xcloud"});static #$style;static #enabled = !1;static #dataChannel;static #customLayouts = {};static #baseCustomLayouts = {};static #currentLayoutId;static #customList;static #xboxTitleId = null;static setXboxTitleId(xboxTitleId) {TouchController.#xboxTitleId = xboxTitleId;}static getCustomLayouts() {let xboxTitleId = TouchController.#xboxTitleId;if (!xboxTitleId) return null;return TouchController.#customLayouts[xboxTitleId];}static enable() {TouchController.#enabled = !0;}static disable() {TouchController.#enabled = !1;}static isEnabled() {return TouchController.#enabled;}static #showDefault() {TouchController.#dispatchMessage(TouchController.#EVENT_SHOW_DEFAULT_CONTROLLER);}static #show() {document.querySelector("#BabylonCanvasContainer-main")?.parentElement?.classList.remove("bx-offscreen");}static toggleVisibility() {if (!TouchController.#dataChannel) return !1;let $container = document.querySelector("#BabylonCanvasContainer-main")?.parentElement;if (!$container) return !1;return $container.classList.toggle("bx-offscreen"), !$container.classList.contains("bx-offscreen");}static reset() {TouchController.#enabled = !1, TouchController.#dataChannel = null, TouchController.#xboxTitleId = null, TouchController.#$style && (TouchController.#$style.textContent = "");}static #dispatchMessage(msg) {TouchController.#dataChannel && window.setTimeout(() => {TouchController.#dataChannel.dispatchEvent(msg);}, 10);}static #dispatchLayouts(data) {TouchController.applyCustomLayout(null, 1000), BxEvent.dispatch(window, BxEvent.CUSTOM_TOUCH_LAYOUTS_LOADED);}static async requestCustomLayouts(retries = 1) {let xboxTitleId = TouchController.#xboxTitleId;if (!xboxTitleId) return;if (xboxTitleId in TouchController.#customLayouts) {TouchController.#dispatchLayouts(TouchController.#customLayouts[xboxTitleId]);return;}if (retries = retries || 1, retries > 2) {TouchController.#customLayouts[xboxTitleId] = null, window.setTimeout(() => TouchController.#dispatchLayouts(null), 1000);return;}try {let json = await (await NATIVE_FETCH(GhPagesUtils.getUrl(`touch-layouts/${xboxTitleId}.json`))).json(), layouts = {};json.layouts.forEach(async (layoutName) => {let baseLayouts = {};if (layoutName in TouchController.#baseCustomLayouts) baseLayouts = TouchController.#baseCustomLayouts[layoutName];else try {let layoutUrl = GhPagesUtils.getUrl(`touch-layouts/layouts/${layoutName}.json`);baseLayouts = (await (await NATIVE_FETCH(layoutUrl)).json()).layouts, TouchController.#baseCustomLayouts[layoutName] = baseLayouts;} catch (e) {}Object.assign(layouts, baseLayouts);}), json.layouts = layouts, TouchController.#customLayouts[xboxTitleId] = json, window.setTimeout(() => TouchController.#dispatchLayouts(json), 1000);} catch (e) {TouchController.requestCustomLayouts(retries + 1);}}static applyCustomLayout(layoutId, delay = 0) {if (!window.BX_EXPOSED.touchLayoutManager) {let listener = (e) => {if (TouchController.#enabled) TouchController.applyCustomLayout(layoutId, 0);};window.addEventListener(BxEvent.TOUCH_LAYOUT_MANAGER_READY, listener, { once: !0 });return;}let xboxTitleId = TouchController.#xboxTitleId;if (!xboxTitleId) {BxLogger.error(LOG_TAG, "Invalid xboxTitleId");return;}if (!layoutId) layoutId = TouchController.#customLayouts[xboxTitleId]?.default_layout || null;if (!layoutId) {BxLogger.warning(LOG_TAG, "Invalid layoutId, show default controller"), TouchController.#enabled && TouchController.#showDefault();return;}let layoutChanged = TouchController.#currentLayoutId !== layoutId;TouchController.#currentLayoutId = layoutId;let layoutData = TouchController.#customLayouts[xboxTitleId];if (!xboxTitleId || !layoutId || !layoutData) {TouchController.#enabled && TouchController.#showDefault();return;}let layout = layoutData.layouts[layoutId] || layoutData.layouts[layoutData.default_layout];if (!layout) return;let msg, html = !1;if (layout.author) {let author = `<b>${escapeHtml(layout.author)}</b>`;msg = t("touch-control-layout-by", { name: author }), html = !0;} else msg = t("touch-control-layout");layoutChanged && Toast.show(msg, layout.name, { html }), window.setTimeout(() => {window.BX_EXPOSED.shouldShowSensorControls = JSON.stringify(layout).includes("gyroscope"), window.BX_EXPOSED.touchLayoutManager.changeLayoutForScope({type: "showLayout",scope: xboxTitleId,subscope: "base",layout: {id: "System.Standard",displayName: "System",layoutFile: layout}});}, delay);}static updateCustomList() {TouchController.#customList = GhPagesUtils.getTouchControlCustomList();}static getCustomList() {return TouchController.#customList;}static hasCustomControl(productId) {return TouchController.#customList?.includes(productId);}static setup() {window.testTouchLayout = (layout) => {let { touchLayoutManager } = window.BX_EXPOSED;touchLayoutManager && touchLayoutManager.changeLayoutForScope({type: "showLayout",scope: "" + TouchController.#xboxTitleId,subscope: "base",layout: {id: "System.Standard",displayName: "Custom",layoutFile: layout}});};let $style = document.createElement("style");document.documentElement.appendChild($style), TouchController.#$style = $style;let PREF_STYLE_STANDARD = getGlobalPref("touchController.style.standard"), PREF_STYLE_CUSTOM = getGlobalPref("touchController.style.custom");BxEventBus.Stream.on("dataChannelCreated", (payload) => {let { dataChannel } = payload;if (dataChannel?.label !== "message") return;let filter = "";if (TouchController.#enabled) {if (PREF_STYLE_STANDARD === "white") filter = "grayscale(1) brightness(2)";else if (PREF_STYLE_STANDARD === "muted") filter = "sepia(0.5)";} else if (PREF_STYLE_CUSTOM === "muted") filter = "sepia(0.5)";if (filter) $style.textContent = `#babylon-canvas { filter: ${filter} !important; }`;else $style.textContent = "";TouchController.#dataChannel = dataChannel, dataChannel.addEventListener("open", () => {window.setTimeout(TouchController.#show, 1000);});let focused = !1;dataChannel.addEventListener("message", (msg) => {if (msg.origin === "better-xcloud" || typeof msg.data !== "string") return;if (msg.data.includes("touchcontrols/showtitledefault")) {if (TouchController.#enabled) if (focused) TouchController.requestCustomLayouts();else TouchController.#showDefault();return;}try {if (msg.data.includes("/titleinfo")) {let json = JSON.parse(JSON.parse(msg.data).content);if (focused = json.focused, !json.focused) TouchController.#show();TouchController.setXboxTitleId(parseInt(json.titleid, 16).toString());}} catch (e) {BxLogger.error(LOG_TAG, "Load custom layout", e);}});});}}
var controller_customization_default = "var shareButtonPressed=currentGamepad.buttons[17]?.pressed,shareButtonHandled=!1,xCloudGamepad=$xCloudGamepadVar$;if(currentGamepad.id in window.BX_STREAM_SETTINGS.controllers){let controller=window.BX_STREAM_SETTINGS.controllers[currentGamepad.id];if(controller?.customization){let{mapping,ranges}=controller.customization,pressedButtons={},releasedButtons={},isModified=!1;if(ranges.LeftTrigger){let[from,to]=ranges.LeftTrigger;xCloudGamepad.LeftTrigger=xCloudGamepad.LeftTrigger>to?1:xCloudGamepad.LeftTrigger,xCloudGamepad.LeftTrigger=xCloudGamepad.LeftTrigger<from?0:xCloudGamepad.LeftTrigger}if(ranges.RightTrigger){let[from,to]=ranges.RightTrigger;xCloudGamepad.RightTrigger=xCloudGamepad.RightTrigger>to?1:xCloudGamepad.RightTrigger,xCloudGamepad.RightTrigger=xCloudGamepad.RightTrigger<from?0:xCloudGamepad.RightTrigger}if(ranges.LeftThumb){let[from,to]=ranges.LeftThumb,xAxis=xCloudGamepad.LeftThumbXAxis,yAxis=xCloudGamepad.LeftThumbYAxis,range=Math.abs(Math.sqrt(xAxis*xAxis+yAxis*yAxis)),newRange=range>to?1:range;if(newRange=newRange<from?0:newRange,newRange!==range)xCloudGamepad.LeftThumbXAxis=xAxis*(newRange/range),xCloudGamepad.LeftThumbYAxis=yAxis*(newRange/range)}if(ranges.RightThumb){let[from,to]=ranges.RightThumb,xAxis=xCloudGamepad.RightThumbXAxis,yAxis=xCloudGamepad.RightThumbYAxis,range=Math.abs(Math.sqrt(xAxis*xAxis+yAxis*yAxis)),newRange=range>to?1:range;if(newRange=newRange<from?0:newRange,newRange!==range)xCloudGamepad.RightThumbXAxis=xAxis*(newRange/range),xCloudGamepad.RightThumbYAxis=yAxis*(newRange/range)}if(shareButtonPressed&&\"Share\"in mapping){let targetButton=mapping.Share;if(typeof targetButton===\"string\")pressedButtons[targetButton]=1;shareButtonHandled=!0,delete mapping.Share}let key;for(key in mapping){let mappedKey=mapping[key];if(key===\"LeftStickAxes\"||key===\"RightStickAxes\"){let sourceX,sourceY,targetX,targetY;if(key===\"LeftStickAxes\")sourceX=\"LeftThumbXAxis\",sourceY=\"LeftThumbYAxis\",targetX=\"RightThumbXAxis\",targetY=\"RightThumbYAxis\";else sourceX=\"RightThumbXAxis\",sourceY=\"RightThumbYAxis\",targetX=\"LeftThumbXAxis\",targetY=\"LeftThumbYAxis\";if(typeof mappedKey===\"string\"){let rangeX=xCloudGamepad[sourceX],rangeY=xCloudGamepad[sourceY];if(Math.abs(Math.sqrt(rangeX*rangeX+rangeY*rangeY))>=0.1)pressedButtons[targetX]=rangeX,pressedButtons[targetY]=rangeY}releasedButtons[sourceX]=0,releasedButtons[sourceY]=0,isModified=!0}else if(typeof mappedKey===\"string\"){let pressed=!1,value=0;if(key===\"LeftTrigger\"||key===\"RightTrigger\"){let currentRange=xCloudGamepad[key];if(mappedKey===\"LeftTrigger\"||mappedKey===\"RightTrigger\")pressed=currentRange>=0.1,value=currentRange;else pressed=!0,value=currentRange>=0.9?1:0}else if(xCloudGamepad[key])pressed=!0,value=xCloudGamepad[key];if(pressed)pressedButtons[mappedKey]=value,releasedButtons[key]=0,isModified=!0}else if(mappedKey===!1)pressedButtons[key]=0,isModified=!0}isModified&&Object.assign(xCloudGamepad,releasedButtons,pressedButtons)}}if(shareButtonPressed&&!shareButtonHandled)window.dispatchEvent(new Event(BxEvent.CAPTURE_SCREENSHOT));\n";
var poll_gamepad_default = "var self=this;if(window.BX_EXPOSED.disableGamepadPolling){self.inputConfiguration.useIntervalWorkerThreadForInput&&self.intervalWorker?self.intervalWorker.scheduleTimer(50):self.pollGamepadssetTimeoutTimerID=window.setTimeout(self.pollGamepads,50);return}var currentGamepad=$gamepadVar$,btnHome=currentGamepad.buttons[16];if(btnHome){if(!self.bxHomeStates)self.bxHomeStates={};let intervalMs=0,hijack=!1;if(btnHome.pressed)if(hijack=!0,intervalMs=16,self.gamepadIsIdle.set(currentGamepad.index,!1),self.bxHomeStates[currentGamepad.index]){let lastTimestamp=self.bxHomeStates[currentGamepad.index].timestamp;if(currentGamepad.timestamp!==lastTimestamp){if(self.bxHomeStates[currentGamepad.index].timestamp=currentGamepad.timestamp,window.BX_EXPOSED.handleControllerShortcut(currentGamepad))self.bxHomeStates[currentGamepad.index].shortcutPressed+=1}}else window.BX_EXPOSED.resetControllerShortcut(currentGamepad.index),self.bxHomeStates[currentGamepad.index]={shortcutPressed:0,timestamp:currentGamepad.timestamp};else if(self.bxHomeStates[currentGamepad.index]){hijack=!0;let info=structuredClone(self.bxHomeStates[currentGamepad.index]);if(self.bxHomeStates[currentGamepad.index]=null,info.shortcutPressed===0){let fakeGamepadMappings=[{GamepadIndex:currentGamepad.index,A:0,B:0,X:0,Y:0,LeftShoulder:0,RightShoulder:0,LeftTrigger:0,RightTrigger:0,View:0,Menu:0,LeftThumb:0,RightThumb:0,DPadUp:0,DPadDown:0,DPadLeft:0,DPadRight:0,Nexus:1,LeftThumbXAxis:0,LeftThumbYAxis:0,RightThumbXAxis:0,RightThumbYAxis:0,PhysicalPhysicality:0,VirtualPhysicality:0,Dirty:!0,Virtual:!1}];intervalMs=currentGamepad.timestamp-info.timestamp>=500?500:100,self.inputSink.onGamepadInput(performance.now()-intervalMs,fakeGamepadMappings)}else intervalMs=window.BX_STREAM_SETTINGS.controllerPollingRate}if(hijack&&intervalMs){self.inputConfiguration.useIntervalWorkerThreadForInput&&self.intervalWorker?self.intervalWorker.scheduleTimer(intervalMs):self.pollGamepadssetTimeoutTimerID=setTimeout(self.pollGamepads,intervalMs);return}}\n";
var expose_stream_session_default = 'var self=this;window.BX_EXPOSED.streamSession=self;var orgSetMicrophoneState=self.setMicrophoneState.bind(self);self.setMicrophoneState=(state)=>{orgSetMicrophoneState(state),window.BxEventBus.Stream.emit("microphone.state.changed",{state})};window.dispatchEvent(new Event(BxEvent.STREAM_SESSION_READY));var updateDimensionsStr=self.updateDimensions.toString();if(updateDimensionsStr.startsWith("function "))updateDimensionsStr=updateDimensionsStr.substring(9);var renderTargetVar=updateDimensionsStr.match(/if\\((\\w+)\\){/)[1];updateDimensionsStr=updateDimensionsStr.replaceAll(renderTargetVar+".scroll","scroll");updateDimensionsStr=updateDimensionsStr.replace(`if(${renderTargetVar}){`,`\nif (${renderTargetVar}) {\nconst scrollWidth = ${renderTargetVar}.dataset.width ? parseInt(${renderTargetVar}.dataset.width) : ${renderTargetVar}.scrollWidth;\nconst scrollHeight = ${renderTargetVar}.dataset.height ? parseInt(${renderTargetVar}.dataset.height) : ${renderTargetVar}.scrollHeight;\n`);eval(`this.updateDimensions = function ${updateDimensionsStr}`);\n';
var game_card_icons_default = `var supportedInputIcons=$supportedInputIcons$,productId=$productId$;supportedInputIcons.shift();if(window.BX_EXPOSED.localCoOpManager.isSupported(productId))supportedInputIcons.push(window.BX_EXPOSED.createReactLocalCoOpIcon);`;
var local_co_op_enable_default = 'this.orgOnGamepadChanged=this.onGamepadChanged;this.orgOnGamepadInput=this.onGamepadInput;var match,onGamepadChangedStr=this.onGamepadChanged.toString();if(onGamepadChangedStr.startsWith("function "))onGamepadChangedStr=onGamepadChangedStr.substring(9);onGamepadChangedStr=onGamepadChangedStr.replaceAll("0","arguments[1]");eval(`this.patchedOnGamepadChanged = function ${onGamepadChangedStr}`);var onGamepadInputStr=this.onGamepadInput.toString();if(onGamepadInputStr.startsWith("function "))onGamepadInputStr=onGamepadInputStr.substring(9);match=onGamepadInputStr.match(/(\\w+\\.GamepadIndex)/);if(match){let gamepadIndexVar=match[0];onGamepadInputStr=onGamepadInputStr.replace("this.gamepadStates.get(",`this.gamepadStates.get(${gamepadIndexVar},`),eval(`this.patchedOnGamepadInput = function ${onGamepadInputStr}`),BxLogger.info("supportLocalCoOp","✅ Successfully patched local co-op support")}else BxLogger.error("supportLocalCoOp","❌ Unable to patch local co-op support");this.toggleLocalCoOp=(enable)=>{BxLogger.info("toggleLocalCoOp",enable?"Enabled":"Disabled"),this.onGamepadChanged=enable?this.patchedOnGamepadChanged:this.orgOnGamepadChanged,this.onGamepadInput=enable?this.patchedOnGamepadInput:this.orgOnGamepadInput;let gamepads=window.navigator.getGamepads();for(let gamepad of gamepads){if(!gamepad?.connected)continue;if(gamepad.id.includes("H4YZ1N-Better Cloud"))continue;gamepad._noToast=!0,window.dispatchEvent(new GamepadEvent("gamepaddisconnected",{gamepad})),window.dispatchEvent(new GamepadEvent("gamepadconnected",{gamepad}))}};window.BX_EXPOSED.toggleLocalCoOp=this.toggleLocalCoOp.bind(null);\n';
var remote_play_keep_alive_default = `try{if(JSON.parse(e).reason==="WarningForBeingIdle"&&window.location.pathname.includes("/play/consoles/launch/")){this.sendKeepAlive();return}}catch(ex){console.log(ex)}`;
var vibration_adjust_default = `if(e?.gamepad?.connected){let gamepadSettings=window.BX_STREAM_SETTINGS.controllers[e.gamepad.id];if(gamepadSettings?.customization){let intensity=gamepadSettings.customization.vibrationIntensity;if(intensity<=0){e.repeat=0;return}else if(intensity<1)e.leftMotorPercent*=intensity,e.rightMotorPercent*=intensity,e.leftTriggerMotorPercent*=intensity,e.rightTriggerMotorPercent*=intensity}}`;
var stream_hud_default = `window.BX_EXPOSED.showStreamMenu=$onShowStreamMenu$;$guideUI$=null;window.BX_EXPOSED.reactUseEffect(()=>{window.BxEventBus.Stream.emit("ui.streamHud.rendered",{expanded:$offset$.x===0})});`;
var create_portal_default = `var $dom=arguments[1];if($dom&&$dom instanceof HTMLElement&&$dom.id==="gamepass-dialog-root"){let showing=!1,$dialog=$dom.firstElementChild?.firstElementChild;if($dialog)showing=!$dialog.className.includes("pageChangeExit");window.BxEventBus.Script.emit(showing?"dialog.shown":"dialog.dismissed",{})}`;
class PatcherUtils {static indexOf(txt, searchString, startIndex, maxRange = 0, after = !1) {if (startIndex < 0) return -1;let index = txt.indexOf(searchString, startIndex);if (index < 0 || maxRange && index - startIndex > maxRange) return -1;return after ? index + searchString.length : index;}static lastIndexOf(txt, searchString, startIndex, maxRange = 0, after = !1) {if (startIndex < 0) return -1;let index = txt.lastIndexOf(searchString, startIndex);if (index < 0 || maxRange && startIndex - index > maxRange) return -1;return after ? index + searchString.length : index;}static insertAt(txt, index, insertString) {return txt.substring(0, index) + insertString + txt.substring(index);}static replaceWith(txt, index, fromString, toString) {return txt.substring(0, index) + toString + txt.substring(index + fromString.length);}static replaceAfterIndex(txt, search, replaceWith, index) {let before = txt.slice(0, index), after = txt.slice(index).replace(search, replaceWith);return before + after;}static filterPatches(patches) {return patches.filter((item2) => !!item2);}static patchBeforePageLoad(str, page) {let index = str.indexOf(`chunkName:()=>"${page}-page",`);if (index < 0) return !1;return str = PatcherUtils.replaceAfterIndex(str, "requireAsync(e){", `requireAsync(e){window.BX_EXPOSED.beforePageLoad("${page}");`, index), str = PatcherUtils.replaceAfterIndex(str, "requireSync(e){", `requireSync(e){window.BX_EXPOSED.beforePageLoad("${page}");`, index), str;}static isVarCharacter(char) {let code = char.charCodeAt(0), isUppercase = code >= 65 && code <= 90, isLowercase = code >= 97 && code <= 122, isDigit = code >= 48 && code <= 57;return isUppercase || isLowercase || isDigit || (char === "_" || char === "$");}static getVariableNameBefore(str, index) {if (index < 0) return null;let end = index, start = end - 1;while (PatcherUtils.isVarCharacter(str[start]))start -= 1;return str.substring(start + 1, end);}static getVariableNameAfter(str, index) {if (index < 0) return null;let start = index, end = start + 1;while (PatcherUtils.isVarCharacter(str[end]))end += 1;return str.substring(start, end);}static injectUseEffect(str, index, group, eventName, separator = ";") {let newCode = `window.BX_EXPOSED.reactUseEffect(() => window.BxEventBus.${group}.emit('${eventName}', {}), [])${separator}`;return str = PatcherUtils.insertAt(str, index, newCode), str;}static findAndParseParams(str, index, maxRange) {let substr = str.substring(index, index + maxRange), startIndex = substr.indexOf("({");if (startIndex < 0) return !1;startIndex += 1;let endIndex = substr.indexOf("})", startIndex);if (endIndex < 0) return !1;endIndex += 1;try {let input = substr.substring(startIndex, endIndex);return PatcherUtils.parseObjectVariables(input);} catch {return null;}}static parseObjectVariables(input) {try {let pairs = [...input.matchAll(/(\w+)\s*:\s*([a-zA-Z_$][\w$]*)/g)], result = {};for (let [_, key, value] of pairs)result[key] = value;return result;} catch {return null;}}}
var LOG_TAG2 = "Patcher", PATCHES = {disableAiTrack(str) {let text = ".track=function(", index = str.indexOf('"AppInsightsCore.initialize"');if (index > -1 && (index = PatcherUtils.indexOf(str, '"AppInsightsCore.track"', index)), index > -1 && (index = PatcherUtils.lastIndexOf(str, text, index, 300)), index < 0) return !1;return PatcherUtils.replaceWith(str, index, text, ".track=function(e){},!!function(");},disableTelemetryProvider(str) {let text = "this.enableLightweightTelemetry=!";if (!str.includes(text)) return !1;let newCode = ["this.trackEvent","this.trackPageView","this.trackHttpCompleted","this.trackHttpFailed","this.trackError","this.trackErrorLike","this.onTrackEvent","()=>{}"].join("=");return str.replace(text, newCode + ";" + text);},disableIndexDbLogging(str) {let text = ",this.logsDb=new";if (!str.includes(text)) return !1;let newCode = ",this.log=()=>{}";return str.replace(text, newCode + text);},websiteLayout(str) {let text = '?"tv":"default"';if (!str.includes(text)) return !1;let layout = getGlobalPref("ui.layout") === "tv" ? "tv" : "default";return str.replace(text, `?"${layout}":"${layout}"`);},remotePlayPostStreamRedirectUrl(str) {let text = ".RemotePlayRoot.getLink()):";if (!str.includes(text)) return !1;return str = str.replace(text, ".Home.getLink()):"), str;},remotePlayKeepAlive(str) {let text = "onServerDisconnectMessage(e){";if (!str.includes(text)) return !1;return str = str.replace(text, text + remote_play_keep_alive_default), str;},remotePlayDisableAchievementToast(str) {let text = ".AchievementUnlock:{";if (!str.includes(text)) return !1;let newCode = "if (window.location.pathname.includes('/play/consoles/launch/')) return;";return str.replace(text, text + newCode);},blockWebRtcStatsCollector(str) {let text = "this.shouldCollectStats=!0";if (!str.includes(text)) return !1;return str.replace(text, "this.shouldCollectStats=!1");},patchPollGamepads(str) {let index = str.indexOf('()(this,"pollGamepads",');if (index < 0) return !1;let setTimeoutIndex = str.indexOf("setTimeout(this.pollGamepads", index);if (setTimeoutIndex < 0) return !1;let codeBlock = str.substring(index, setTimeoutIndex), tmp = str.substring(setTimeoutIndex, setTimeoutIndex + 150), tmpPatched = tmp.replaceAll("Math.max(0,4-", "Math.max(0,window.BX_STREAM_SETTINGS.controllerPollingRate - ");if (str = PatcherUtils.replaceWith(str, setTimeoutIndex, tmp, tmpPatched), getGlobalPref("block.tracking")) codeBlock = codeBlock.replace("this.inputPollingIntervalStats.addValue", ""), codeBlock = codeBlock.replace("this.inputPollingDurationStats.addValue", "");let match = codeBlock.match(/this\.gamepadTimestamps\.set\(([A-Za-z0-9_$]+)\.index/);if (!match) return !1;let newCode = renderString(poll_gamepad_default, {gamepadVar: match[1]});if (codeBlock = codeBlock.replace("this.gamepadTimestamps.set", newCode + "this.gamepadTimestamps.set"), match = codeBlock.match(/let ([A-Za-z0-9_$]+)=this\.gamepadMappings\.find/), !match) return !1;let xCloudGamepadVar = match[1], inputFeedbackManager = PatcherUtils.indexOf(codeBlock, "this.inputFeedbackManager.onGamepadConnected(", 0, 1e4), backetIndex = PatcherUtils.indexOf(codeBlock, "}", inputFeedbackManager, 100);if (backetIndex < 0) return !1;let customizationCode = ";";return customizationCode += renderString(controller_customization_default, { xCloudGamepadVar }), codeBlock = PatcherUtils.insertAt(codeBlock, backetIndex, customizationCode), str = str.substring(0, index) + codeBlock + str.substring(setTimeoutIndex), str;},enableXcloudLogger(str) {let index = str.indexOf("this.telemetryProvider.trackErrorLike");if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "}log(", index, 1500)), index > -1 && (index = PatcherUtils.indexOf(str, "{", index, 30, !0)), index < 0) return !1;let newCode = `
const [logTag, logLevel, logMessage] = Array.from(arguments);
const logFunc = [console.debug, console.log, console.warn, console.error][logLevel];
logFunc(logTag, '//', logMessage);
`;return str = PatcherUtils.insertAt(str, index, newCode), str;},enableConsoleLogging(str) {let text = "static isConsoleLoggingAllowed(){";if (!str.includes(text)) return !1;return str = str.replaceAll(text, text + "return true;"), str;},playVibration(str) {let text = "}playVibration(e){";if (!str.includes(text)) return !1;return str = str.replaceAll(text, text + vibration_adjust_default), str;},disableGamepadDisconnectedScreen(str) {let index = str.indexOf('"GamepadDisconnected_Title",');if (index < 0) return !1;let constIndex = PatcherUtils.lastIndexOf(str, "const[", index, 100);if (constIndex < 0) return !1;return str = PatcherUtils.insertAt(str, constIndex, "e();return null;"), str;},patchUpdateInputConfigurationAsync(str) {let text = "async updateInputConfigurationAsync(e){";if (!str.includes(text)) return !1;let newCode = "e.enableTouchInput = true;";return str = str.replace(text, text + newCode), str;},disableStreamGate(str) {let index = str.indexOf('case"partially-ready":');if (index < 0) return !1;let bracketIndex = str.indexOf("=>{", index - 150) + 3;return str = str.substring(0, bracketIndex) + "return 0;" + str.substring(bracketIndex), str;},exposeTouchLayoutManager(str) {let text = "this._perScopeLayoutsStream=new";if (!str.includes(text)) return !1;let newCode = `
true;
window.BX_EXPOSED["touchLayoutManager"] = this;
window.dispatchEvent(new Event("${BxEvent.TOUCH_LAYOUT_MANAGER_READY}"));
`;return str = str.replace(text, newCode + text), str;},patchBabylonRendererClass(str) {let index = str.indexOf(".current.render(),");if (index < 0) return !1;index -= 1;let newCode = `
if (window.BX_EXPOSED.stopTakRendering) {try {document.getElementById('BabylonCanvasContainer-main')?.parentElement.classList.add('bx-offscreen');${str[index]}.current.dispose();} catch (e) {}window.BX_EXPOSED.stopTakRendering = false;return;}
`;return str = str.substring(0, index) + newCode + str.substring(index), str;},supportLocalCoOp(str) {let text = "this.gamepadMappingsToSend=[],";if (!str.includes(text)) return !1;let newCode = `true; ${local_co_op_enable_default}; true,`;return str = str.replace(text, text + newCode), str;},forceFortniteConsole(str) {let text = "sendTouchInputEnabledMessage(e){";if (!str.includes(text)) return !1;let newCode = "window.location.pathname.includes('/launch/fortnite/') && (e = false);";return str = str.replace(text, text + newCode), str;},disableTakRenderer(str) {let text = "const{TakRenderer:";if (!str.includes(text)) return !1;let autoOffCode = "";if (getGlobalPref("touchController.mode") === "off") autoOffCode = "return;";else if (getGlobalPref("touchController.autoOff")) autoOffCode = `
const gamepads = window.navigator.getGamepads();
let gamepadFound = false;
for (let gamepad of gamepads) {if (gamepad && gamepad.connected) {gamepadFound = true;break;}}
if (gamepadFound) {return;}
`;let newCode = `
${autoOffCode}
const titleInfo = window.BX_EXPOSED.getTitleInfo();
if (titleInfo && !titleInfo.details.hasTouchSupport && !titleInfo.details.hasFakeTouchSupport) {return;}
`;return str = str.replace(text, newCode + text), str;},streamCombineSources(str) {let text = "this.useCombinedAudioVideoStream=!!this.deviceInformation.isTizen";if (!str.includes(text)) return !1;return str = str.replace(text, "this.useCombinedAudioVideoStream=true"), str;},patchStreamHud(str) {let index = str.indexOf("({onCollapse:");if (index < 0) return !1;try {if (!PatcherUtils.findAndParseParams(str, index, 1000)) return !1;let canShowTakHUDVar = PatcherUtils.getVariableNameAfter(str, PatcherUtils.indexOf(str, "canShowTakHUD", index, 500, !0) + 1), guideUIVar = PatcherUtils.getVariableNameAfter(str, PatcherUtils.indexOf(str, "guideUI", index, 500, !0) + 1), onShowStreamMenuVar = PatcherUtils.getVariableNameAfter(str, PatcherUtils.indexOf(str, "onShowStreamMenu", index, 500, !0) + 1), offsetVar = PatcherUtils.getVariableNameAfter(str, PatcherUtils.indexOf(str, "offset", index, 500, !0) + 1), newCode = renderString(stream_hud_default, {guideUI: guideUIVar,onShowStreamMenu: onShowStreamMenuVar,offset: offsetVar});if (getGlobalPref("touchController.mode") === "off") newCode += `${canShowTakHUDVar} = false;`;let bracketIndex = PatcherUtils.indexOf(str, "}){", index, 500, !0);return str = PatcherUtils.insertAt(str, bracketIndex, newCode), str;} catch (e) {return !1;}},broadcastPollingMode(str) {let text = ".setPollingMode=e=>{";if (!str.includes(text)) return !1;let newCode = `
window.BX_STREAM_SETTINGS.xCloudPollingMode = e.toLowerCase();
BxEvent.dispatch(window, BxEvent.XCLOUD_POLLING_MODE_CHANGED);
`;return str = str.replace(text, text + newCode), str;},patchGamepadPolling(str) {let index = str.indexOf(".shouldHandleGamepadInput)())return void");if (index < 0) return !1;return index = str.indexOf("{", index - 20) + 1, str = str.substring(0, index) + "if (window.BX_EXPOSED.disableGamepadPolling) return;" + str.substring(index), str;},patchXcloudTitleInfo(str) {let text = "async cloudConnect", index = str.indexOf(text);if (index < 0) return !1;let backetIndex = str.indexOf("{", index), params = str.substring(index, backetIndex).match(/\(([^)]+)\)/)[1];if (!params) return !1;let titleInfoVar = params.split(",")[0], newCode = `
${titleInfoVar} = window.BX_EXPOSED.modifyTitleInfo(${titleInfoVar});
BxLogger.info('patchXcloudTitleInfo', ${titleInfoVar});
`;return str = str.substring(0, backetIndex + 1) + newCode + str.substring(backetIndex + 1), str;},patchRemotePlayMkb(str) {let text = "async homeConsoleConnect", index = str.indexOf(text);if (index < 0) return !1;let backetIndex = str.indexOf("{", index), params = str.substring(index, backetIndex).match(/\(([^)]+)\)/)[1];if (!params) return !1;let configsVar = params.split(",")[1], newCode = `
Object.assign(${configsVar}.inputConfiguration, {enableMouseInput: false,enableKeyboardInput: false,enableAbsoluteMouse: false,});
BxLogger.info('patchRemotePlayMkb', ${configsVar});
`;return str = str.substring(0, backetIndex + 1) + newCode + str.substring(backetIndex + 1), str;},patchAudioMediaStream(str) {let text = ".srcObject=this.audioMediaStream,";if (!str.includes(text)) return !1;let newCode = "window.BX_EXPOSED.setupGainNode(arguments[1], this.audioMediaStream),";return str = str.replace(text, text + newCode), str;},patchCombinedAudioVideoMediaStream(str) {let text = ".srcObject=this.combinedAudioVideoStream";if (!str.includes(text)) return !1;let newCode = ",window.BX_EXPOSED.setupGainNode(arguments[0], this.combinedAudioVideoStream)";return str = str.replace(text, text + newCode), str;},patchTouchControlDefaultOpacity(str) {let text = "opacityMultiplier:1";if (!str.includes(text)) return !1;let newCode = `opacityMultiplier: ${(getGlobalPref("touchController.opacity.default") / 100).toFixed(1)}`;return str = str.replace(text, newCode), str;},patchShowSensorControls(str) {let text = ",{shouldShowSensorControls:";if (!str.includes(text)) return !1;let newCode = ",{shouldShowSensorControls: (window.BX_EXPOSED && window.BX_EXPOSED.shouldShowSensorControls) ||";return str = str.replace(text, newCode), str;},exposeStreamSession(str) {let text = ",this._connectionType=";if (!str.includes(text)) return !1;let newCode = `;
${expose_stream_session_default}
true` + text;return str = str.replace(text, newCode), str;},skipFeedbackDialog(str) {let index = str.indexOf("}shouldTransitionToFeedback(");if (index >= 0 && (index = PatcherUtils.indexOf(str, "}){", index, 200, !0)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, "return !1;"), str;},enableNativeMkb(str) {let index = str.indexOf(".mouseSupported&&");if (index < 0) return !1;let varName = str.charAt(index - 1), text = `${varName}.mouseSupported&&${varName}.keyboardSupported&&${varName}.fullscreenSupported;`;if (!str.includes(text)) return !1;return str = str.replace(text, text + "return true;"), str;},patchMouseAndKeyboardEnabled(str) {let text = "get mouseAndKeyboardEnabled(){";if (!str.includes(text)) return !1;return str = str.replace(text, text + "return true;"), str;},exposeInputChannelV1(str) {let text = '()(this,"flushData",(';if (!str.includes(text)) return !1;return str = str.replace(text, '()(window.BX_EXPOSED.inputChannel = this, "flushData", ('), str;},exposeInputChannelV2(str) {let text = '()(this,"reliableChannel",void';if (!str.includes(text)) return !1;return str = str.replace(text, '()(window.BX_EXPOSED.inputChannel = this, "reliableChannel",void'), str;},disableNativeRequestPointerLock(str) {let text = "async requestPointerLock(){";if (!str.includes(text)) return !1;return str = str.replace(text, text + "return;"), str;},patchRequestInfoCrash(str) {let text = 'if(!e)throw new Error("RequestInfo.origin is falsy");';if (!str.includes(text)) return !1;return str = str.replace(text, 'if (!e) e = "https://play.xbox.com";'), str;},exposeDialogRoutes(str) {let index = str.indexOf("return{goBack:function(){"), firstIndex = index;if (index >= 0 && (index = PatcherUtils.indexOf(str, "getIsAnyDialogOpen", index, 2000)), index >= 0 && (index = PatcherUtils.indexOf(str, "return ", index, 300)), index < 0) return !1;let endBracketIndex = PatcherUtils.indexOf(str, "}", index, 50), oldCode = str.substring(index, endBracketIndex), newCode = str.substring(index, endBracketIndex).replace("return", "const result=") + ";";return newCode += 'window.BxEventBus.Script.emit(result ? "dialog.shown" : "dialog.dismissed", {});', newCode += "return result;", str = PatcherUtils.replaceWith(str, index, oldCode, newCode), str = PatcherUtils.insertAt(str, firstIndex + 6, " window.BX_EXPOSED.dialogRoutes = "), str;},enableTvRoutes(str) {let index = str.indexOf(".LoginDeviceCode.path,");if (index < 0) return !1;let match = /render:.*?jsx\)\(([^,]+),/.exec(str.substring(index, index + 100));if (!match) return !1;let funcName = match[1];if (index = str.indexOf(`const ${funcName}=({children`), index > -1 && (index = PatcherUtils.indexOf(str, "return ", 300)), index > -1 && (index = PatcherUtils.indexOf(str, "?", 100)), index < 0) return !1;return str = str.substring(0, index) + "|| true" + str.substring(index), str;},ignoreNewsSection(str) {let index = str.indexOf('("CarouselRow"))');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "const ", index, 200)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, "return null;"), str;},ignorePlayWithFriendsSection(str) {let index = str.indexOf('location:"PlayWithFriendsRow",');if (index < 0) return !1;if (index = PatcherUtils.lastIndexOf(str, "=>", index, 50), index < 0) return !1;return str = PatcherUtils.replaceWith(str, index, "=>", "=> true ? null :"), str;},ignoreAllGamesSection(str) {let index = str.indexOf('className:"AllGamesRow-module__allGamesRowContainer');if (index > -1 && (index = PatcherUtils.indexOf(str, "grid:!0,", index, 1500)), index > -1 && (index = PatcherUtils.lastIndexOf(str, "(0,", index, 70)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, "true ? null :"), str;},ignoreByogSection(str) {let index = str.indexOf('"ShowcaseRow-module__container');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, ")=>(", index, 200)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index + 3, "null && "), str;},ignorePlayWithTouchSection(str) {let index = str.indexOf('("Play_With_Touch"),');if (index < 0) return !1;if (index = PatcherUtils.lastIndexOf(str, "const ", index, 30), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, "return null;"), str;},ignoreSiglSections(str) {let index = str.indexOf("SiglRow requires either id");if (index >= 0 && (index = PatcherUtils.lastIndexOf(str, "})=>{", index, 300, !0)), index < 0) return !1;let params = PatcherUtils.findAndParseParams(str, PatcherUtils.lastIndexOf(str, "const", index, 1000), 1000);if (!params || !params.id) return !1;let PREF_HIDE_SECTIONS = getGlobalPref("ui.hideSections"), siglIds = [], sections = {"native-mkb": "8fa264dd-124f-4af3-97e8-596fcdf4b486","most-popular": "e7590b22-e299-44db-ae22-25c61405454c","leaving-soon": "393f05bf-e596-4ef6-9487-6d4fa0eab987","recently-added": "44a55037-770f-4bbf-bde5-a9fa27dba1da"};for (let section of PREF_HIDE_SECTIONS) {let galleryId = sections[section];galleryId && siglIds.push(galleryId);}let checkSyntax = siglIds.map((item2) => `${params.id} === "${item2}"`).join(" || "), newCode = `if (${params.id} && (${checkSyntax})) return null;`;return str = PatcherUtils.insertAt(str, index, newCode), str;},ignoreGenresSection(str) {let index = str.indexOf('="GenresRow"');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "{", index)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index + 1, "return null;"), str;},overrideStorageGetSettings(str) {let text = "}getSetting(e){";if (!str.includes(text)) return !1;let newCode = `
// console.log('setting', this.baseStorageKey, e);
if (this.baseStorageKey in window.BX_EXPOSED.overrideSettings) {const settings = window.BX_EXPOSED.overrideSettings[this.baseStorageKey];if (e in settings) {return settings[e];}}
`;return str = str.replace(text, text + newCode), str;},alwaysShowStreamHud(str) {let index = str.indexOf(",{onShowStreamMenu:");if (index < 0) return !1;if (index = str.indexOf("&&(0,", index - 100), index < 0) return !1;let commaIndex = str.indexOf(",", index - 10);return str = str.substring(0, commaIndex) + ",true" + str.substring(index), str;},patchSetCurrentFocus(str) {let index = str.indexOf(".setCurrentFocus=(");if (index < 0) return !1;return index = str.indexOf("{", index) + 1, str = PatcherUtils.insertAt(str, index, "e && BxEvent.dispatch(window, BxEvent.NAVIGATION_FOCUS_CHANGED, { element: e });"), str;},detectProductDetailPage(str) {let index = str.indexOf('{location:"ProductDetailPage",');if (index >= 0 && (index = PatcherUtils.lastIndexOf(str, "return", index, 200)), index < 0) return !1;return str = str.substring(0, index) + 'BxEvent.dispatch(window, BxEvent.XCLOUD_RENDERING_COMPONENT, { component: "product-detail" });' + str.substring(index), str;},detectBrowserRouterReady(str) {let index = str.indexOf("{history:this.history,");if (index >= 0 && (index = PatcherUtils.lastIndexOf(str, "return", index, 100)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, "window.BxEvent.dispatch(window, window.BxEvent.XCLOUD_ROUTER_HISTORY_READY, {history: this.history});"), str;},guideAchievementsDefaultLocked(str) {let index = str.indexOf("FilterButton-module__container");if (index >= 0 && (index = PatcherUtils.lastIndexOf(str, '"All"', index, 150)), index < 0) return !1;if (str = PatcherUtils.replaceWith(str, index, '"All"', '"Locked"'), index = str.indexOf('"Guide_Achievements_Unlocked_Empty","Guide_Achievements_Locked_Empty"'), index >= 0 && (index = PatcherUtils.indexOf(str, '"All"', index, 250)), index < 0) return !1;return str = PatcherUtils.replaceWith(str, index, '"All"', '"Locked"'), str;},disableTouchContextMenu(str) {let index = str.indexOf('.addEventListener("touchstart",');if (index >= 0 && (index = PatcherUtils.indexOf(str, '.addEventListener("touchend"', index, 200)), index >= 0 && (index = PatcherUtils.lastIndexOf(str, "return ", index, 50)), index < 0) return !1;return str = PatcherUtils.replaceWith(str, index, "return", "return () => {};"), str;},modifyPreloadedState(str) {let text = "=window.__PRELOADED_STATE__;";if (!str.includes(text)) return !1;return str = str.replace(text, "=window.BX_EXPOSED.modifyPreloadedState(window.__PRELOADED_STATE__);"), str;},homePageBeforeLoad(str) {return PatcherUtils.patchBeforePageLoad(str, "home");},streamPageBeforeLoad(str) {return PatcherUtils.patchBeforePageLoad(str, "stream");},remotePlayStreamPageBeforeLoad(str) {return PatcherUtils.patchBeforePageLoad(str, "remote-play-stream");},disableAbsoluteMouse(str) {let text = "sendAbsoluteMouseCapableMessage(e){";if (!str.includes(text)) return !1;return str = str.replace(text, text + "return;"), str;},changeNotificationsSubscription(str) {let text = "}buildSubscriptionQueryParamsForNotifications(", index = str.indexOf(text);if (index < 0) return !1;index += text.length;let subsVar = str[index];index = str.indexOf("{", index) + 1;let blockFeatures = getGlobalPref("block.features"), filters = [];if (blockFeatures.includes("notifications-invites")) filters.push("GameInvite", "PartyInvite");if (blockFeatures.includes("friends")) filters.push("Follower");if (blockFeatures.includes("notifications-achievements")) filters.push("AchievementUnlock");let newCode = `
let subs = ${subsVar};
subs = subs.filter(val => !${JSON.stringify(filters)}.includes(val));
${subsVar} = subs;
`;return str = PatcherUtils.insertAt(str, index, newCode), str;},exposeReactCreateComponent(str) {let index = str.indexOf(".prototype.isReactComponent={}");if (index > -1 && (index = PatcherUtils.indexOf(str, ".createElement=", index)), index < 0) return !1;if (str = PatcherUtils.insertAt(str, index - 1, "window.BX_EXPOSED.reactCreateElement="), index = PatcherUtils.indexOf(str, ".useEffect=", index), index < 0) return !1;return str = PatcherUtils.insertAt(str, index - 1, "window.BX_EXPOSED.reactUseEffect="), str;},gameCardCustomIcons(str) {let initialIndex = str.indexOf("const{supportedInputIcons:");if (initialIndex < 0) return !1;let returnIndex = PatcherUtils.lastIndexOf(str, "return ", str.indexOf("SupportedInputsBadge"));if (returnIndex < 0) return !1;let productIdIndex = PatcherUtils.lastIndexOf(str, ",productId:", initialIndex, 300);if (productIdIndex < 0) return !1;let params = PatcherUtils.findAndParseParams(str, productIdIndex - 200, 400);if (!params || !params.productId) return !1;let productIdVar = params.productId, supportedInputIconsVar = PatcherUtils.getVariableNameAfter(str, PatcherUtils.indexOf(str, "supportedInputIcons:", initialIndex, 100, !0));if (!supportedInputIconsVar) return !1;let newCode = renderString(game_card_icons_default, {productId: productIdVar,supportedInputIcons: supportedInputIconsVar});return str = PatcherUtils.insertAt(str, returnIndex, newCode), str;},setImageQuality(str) {let index = str.indexOf("const{size:{width:");if (index > -1 && (index = PatcherUtils.indexOf(str, "=new URLSearchParams", index, 500)), index < 0) return !1;let paramVar = PatcherUtils.getVariableNameBefore(str, index);if (!paramVar) return !1;index = PatcherUtils.indexOf(str, "return", index, 200);let newCode = `${paramVar}.set('q', ${getGlobalPref("ui.imageQuality")});`;return str = PatcherUtils.insertAt(str, index, newCode), str;},setBackgroundImageQuality(str) {let index = str.indexOf("}?w=${");if (index > -1 && (index = PatcherUtils.indexOf(str, "}", index + 1, 10, !0)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, `&q=${getGlobalPref("ui.imageQuality")}`), str;},injectHeaderUseEffect(str) {let index = str.indexOf('className:"Header-module__header');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "return", index, 300)), index < 0) return !1;return PatcherUtils.injectUseEffect(str, index, "Script", "ui.header.rendered");},injectErrorPageUseEffect(str) {let index = str.indexOf('"PureErrorPage-module__container');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "})=>(0,", index, 200)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index + 4, "{return "), str = PatcherUtils.injectUseEffect(str, index + 5, "Script", "ui.error.rendered"), str += "}", str;},injectStreamMenuUseEffect(str) {let index = str.indexOf('"StreamMenu-module__container');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "return", index, 200)), index < 0) return !1;return PatcherUtils.injectUseEffect(str, index, "Stream", "ui.streamMenu.rendered");},injectGuideHomeUseEffect(str) {let index = str.indexOf('"HomeLandingPage-module__authenticatedContentContainer');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "return", index, 200)), index < 0) return !1;return PatcherUtils.injectUseEffect(str, index, "Script", "ui.guideHome.rendered");},injectCreatePortal(str) {let index = str.indexOf(".createPortal=function");if (index > -1 && (index = PatcherUtils.indexOf(str, "{", index, 50, !0)), index < 0) return !1;return str = PatcherUtils.insertAt(str, index, create_portal_default), str;},injectAchievementsProgressUseEffect(str) {let index = str.indexOf('"AchievementsButton-module__progressBarContainer');if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "return", index, 200)), index < 0) return !1;return PatcherUtils.injectUseEffect(str, index, "Script", "ui.guideAchievementProgress.rendered");},injectAchievementsDetailUseEffect(str) {let index = str.indexOf("GuideAchievementDetail.useParams()");if (index > -1 && (index = PatcherUtils.lastIndexOf(str, "const", index, 200)), index < 0) return !1;return PatcherUtils.injectUseEffect(str, index, "Script", "ui.guideAchievementDetail.rendered");},patchCustomInputIcon(str) {let index = str.indexOf('.MouseAndKeyboard="MouseAndKeyboard"');if (index < 0) return !1;let productIdMatch = /const (\w+)=(\w+)=>{/.exec(str.substring(index, index + 200));if (!productIdMatch) return !1;str = str.replace(productIdMatch[0], productIdMatch[0] + `const productId = ${productIdMatch[2]};`);let match = /(\w+)&&(\w+\.push\(\w+\.Touch\))/.exec(str);if (!match) return !1;if (str = str.replace(match[0], `(${match[1]} || window.BX_EXPOSED.hasCustomTouchControl(productId)) && ${match[2]}`), match = /(\w+)&&(\w+\.push\(\w+\.MouseAndKeyboard\))/.exec(str), match) str = str.replace(match[0], `(${match[1]} || window.BX_EXPOSED.hasCustomNativeMkb(productId)) && ${match[2]}`);return str;},patchStreamMetadata(str) {let index = str.indexOf("}onVideoFrame(");if (index >= 0 && (index = PatcherUtils.indexOf(str, "){", index, 30, !0)), index < 0) return !1;let maxDt = 10, code = `
try {const obj = arguments[0];if (true || obj.frameDecodedTimeMs - obj.frameSubmittedTimeMs > ${maxDt}) {const baseMs = obj.frameSubmittedTimeMs;const renderMs = obj.frameRenderedTimeMs - obj.frameDecodedTimeMs;obj.frameDecodedTimeMs = baseMs + ${maxDt};obj.frameRenderedTimeMs = obj.frameDecodedTimeMs + renderMs;obj.expectedDisplayTime = obj.frameRenderedTimeMs;arguments[0] = obj;}} catch (e) { alert(e) }
`;return str = PatcherUtils.insertAt(str, index, code), str;},disablePauseOnWindowBlur(str) {let index = str.indexOf("},this.onFocusChanged=");if (index >= 0 && (index = PatcherUtils.indexOf(str, "=>{", index, 30)), index < 0) return !1;let varName = PatcherUtils.getVariableNameBefore(str, index);if (!varName) return !1;return str = PatcherUtils.insertAt(str, index + 3, `try { ${varName} = "focus"; } catch (xxx) {}`), str;}}, PATCH_ORDERS = PatcherUtils.filterPatches([...AppInterface && getGlobalPref("nativeMkb.mode") === "on" ? ["enableNativeMkb","disableAbsoluteMouse"] : [],"exposeReactCreateComponent","injectCreatePortal","broadcastPollingMode",getGlobalPref("ui.gameCard.waitTime.show") && "patchSetCurrentFocus","patchGamepadPolling","modifyPreloadedState","detectBrowserRouterReady","exposeStreamSession","supportLocalCoOp","disableStreamGate","exposeDialogRoutes",...getGlobalPref("ui.imageQuality") < 90 ? ["setImageQuality"] : [],"patchRequestInfoCrash","injectErrorPageUseEffect","streamPageBeforeLoad","remotePlayStreamPageBeforeLoad","injectGuideHomeUseEffect","injectAchievementsProgressUseEffect","injectAchievementsDetailUseEffect","guideAchievementsDefaultLocked","injectHeaderUseEffect","homePageBeforeLoad","patchCustomInputIcon","gameCardCustomIcons","overrideStorageGetSettings","detectProductDetailPage",getGlobalPref("ui.layout") !== "default" && "websiteLayout",getGlobalPref("game.fortnite.forceConsole") && "forceFortniteConsole",...STATES.userAgent.capabilities.touch ? ["disableTouchContextMenu"] : [],...getGlobalPref("block.tracking") ? ["disableAiTrack","blockWebRtcStatsCollector","disableIndexDbLogging","disableTelemetryProvider"] : [],...!getGlobalPref("block.features").includes("remote-play") ? ["remotePlayKeepAlive","remotePlayDisableAchievementToast",STATES.userAgent.capabilities.touch && "patchUpdateInputConfigurationAsync"] : [],...BX_FLAGS.EnableXcloudLogging ? ["enableConsoleLogging","enableXcloudLogger"] : []
]), hideSections = getGlobalPref("ui.hideSections"), HOME_PAGE_PATCH_ORDERS = PatcherUtils.filterPatches([hideSections.includes("genres") && "ignoreGenresSection",hideSections.includes("byog") && "ignoreByogSection",STATES.browser.capabilities.touch && hideSections.includes("touch") && "ignorePlayWithTouchSection",getGlobalPref("ui.imageQuality") < 90 && "setBackgroundImageQuality",hideSections.some((value) => ["native-mkb", "most-popular"].includes(value)) && "ignoreSiglSections",hideSections.includes("news") && "ignoreNewsSection",(getGlobalPref("block.features").includes("friends") || hideSections.includes("friends")) && "ignorePlayWithFriendsSection",hideSections.includes("all-games") && "ignoreAllGamesSection",...blockSomeNotifications() ? ["changeNotificationsSubscription"] : []
]), STREAM_PAGE_PATCH_ORDERS = PatcherUtils.filterPatches(["exposeInputChannelV1","exposeInputChannelV2","patchXcloudTitleInfo","disableGamepadDisconnectedScreen","patchStreamHud","playVibration","alwaysShowStreamHud","injectStreamMenuUseEffect","disablePauseOnWindowBlur",getGlobalPref("stream.video.preventResolutionDrops") && "patchStreamMetadata",getGlobalPref("audio.volume.booster.enabled") && !getGlobalPref("stream.video.combineAudio") && "patchAudioMediaStream",getGlobalPref("audio.volume.booster.enabled") && getGlobalPref("stream.video.combineAudio") && "patchCombinedAudioVideoMediaStream",getGlobalPref("ui.feedbackDialog.disabled") && "skipFeedbackDialog",...STATES.userAgent.capabilities.touch ? [getGlobalPref("touchController.mode") === "all" && "patchShowSensorControls",getGlobalPref("touchController.mode") === "all" && "exposeTouchLayoutManager",(getGlobalPref("touchController.mode") === "off" || getGlobalPref("touchController.autoOff")) && "disableTakRenderer",getGlobalPref("touchController.opacity.default") !== 100 && "patchTouchControlDefaultOpacity",getGlobalPref("touchController.mode") !== "off" && (getGlobalPref("mkb.enabled") || getGlobalPref("nativeMkb.mode") === "on") && "patchBabylonRendererClass"] : [],"patchPollGamepads",getGlobalPref("stream.video.combineAudio") && "streamCombineSources",...!getGlobalPref("block.features").includes("remote-play") ? ["remotePlayPostStreamRedirectUrl","patchRemotePlayMkb"] : [],...AppInterface && getGlobalPref("nativeMkb.mode") === "on" ? ["patchMouseAndKeyboardEnabled","disableNativeRequestPointerLock"] : []
]), ALL_PATCHES = [...PATCH_ORDERS, ...HOME_PAGE_PATCH_ORDERS, ...STREAM_PAGE_PATCH_ORDERS];
class Patcher {static remainingPatches = {home: HOME_PAGE_PATCH_ORDERS,stream: STREAM_PAGE_PATCH_ORDERS,"remote-play-stream": STREAM_PAGE_PATCH_ORDERS};static patchPage(page) {let remaining = Patcher.remainingPatches[page];if (!remaining) return;PATCH_ORDERS = PATCH_ORDERS.concat(remaining), delete Patcher.remainingPatches[page];}static patchNativeBind() {let nativeBind = Function.prototype.bind;Function.prototype.bind = function() {let valid = !1;if (this.name.length <= 2 && arguments.length === 2 && arguments[0] === null) {if (arguments[1] === 0 || typeof arguments[1] === "function") valid = !0;}if (!valid) return nativeBind.apply(this, arguments);if (typeof arguments[1] === "function") BxLogger.info(LOG_TAG2, "Restored Function.prototype.bind()"), Function.prototype.bind = nativeBind;let orgFunc = this, newFunc = (a, item2) => {Patcher.checkChunks(item2), orgFunc(a, item2);};return nativeBind.apply(newFunc, arguments);};}static checkChunks(item) {let patchesToCheck, appliedPatches, chunkData = item[1], patchesMap = {}, patcherCache = PatcherCache.getInstance();for (let chunkId in chunkData) {appliedPatches = [];let cachedPatches = patcherCache.getPatches(chunkId);if (cachedPatches) patchesToCheck = cachedPatches.slice(0), patchesToCheck.push(...PATCH_ORDERS);else patchesToCheck = PATCH_ORDERS.slice(0);if (!patchesToCheck.length) continue;let func = chunkData[chunkId], funcStr = func.toString(), patchedFuncStr = funcStr, modified = !1, chunkAppliedPatches = [];for (let patchIndex = 0;patchIndex < patchesToCheck.length; patchIndex++) {let patchName = patchesToCheck[patchIndex];if (appliedPatches.indexOf(patchName) > -1) continue;if (!PATCHES[patchName]) continue;let tmpStr = PATCHES[patchName].call(null, patchedFuncStr);if (!tmpStr) continue;modified = !0, patchedFuncStr = tmpStr, appliedPatches.push(patchName), chunkAppliedPatches.push(patchName), patchesToCheck.splice(patchIndex, 1), patchIndex--, PATCH_ORDERS = PATCH_ORDERS.filter((item2) => item2 != patchName);}if (modified) {BxLogger.info(LOG_TAG2, `✅ [${chunkId}] ${chunkAppliedPatches.join(", ")}`), PATCH_ORDERS.length && BxLogger.info(LOG_TAG2, "Remaining patches", PATCH_ORDERS), BX_FLAGS.Debug && console.time(LOG_TAG2);try {chunkData[chunkId] = eval("(function " + patchedFuncStr.replace(/^\d+/, "") + ")");} catch (e) {if (e instanceof Error) BxLogger.error(LOG_TAG2, "Error", appliedPatches, e.message, patchedFuncStr);}BX_FLAGS.Debug && console.timeEnd(LOG_TAG2);}if (appliedPatches.length) patchesMap[chunkId] = appliedPatches;}if (Object.keys(patchesMap).length) patcherCache.saveToCache(patchesMap);}static init() {Patcher.patchNativeBind();}}
class PatcherCache {static instance;static getInstance = () => PatcherCache.instance ?? (PatcherCache.instance = new PatcherCache);KEY_CACHE = "BetterXcloud.Patches.Cache";KEY_SIGNATURE = "BetterXcloud.Patches.Cache.Signature";CACHE;constructor() {this.checkSignature(), this.CACHE = JSON.parse(window.localStorage.getItem(this.KEY_CACHE) || "{}"), BxLogger.info(LOG_TAG2, "Cache", this.CACHE);let pathName = window.location.pathname;if (pathName.includes("/play/consoles/launch/")) Patcher.patchPage("remote-play-stream"); else if (pathName.includes("/play/consoles")) Patcher.patchPage("remote-play-stream");else if (pathName.includes("/play/launch/")) Patcher.patchPage("stream");else if (pathName.endsWith("/play") || pathName.endsWith("/play/")) Patcher.patchPage("home");PATCH_ORDERS = this.cleanupPatches(PATCH_ORDERS), STREAM_PAGE_PATCH_ORDERS = this.cleanupPatches(STREAM_PAGE_PATCH_ORDERS), BxLogger.info(LOG_TAG2, "PATCH_ORDERS", PATCH_ORDERS.slice(0));}getSignature() {let scriptVersion = SCRIPT_VERSION, patches = JSON.stringify(ALL_PATCHES), clientHash = "", $link = document.querySelector('link[data-chunk="client"][as="script"][href*="/client."]');if ($link) {let match = /\/client\.([^\.]+)\.js/.exec($link.href);match && (clientHash = match[1]);}let webVersion = document.querySelector("meta[name=gamepass-app-version]")?.content ?? "", webVersionDate = document.querySelector("meta[name=gamepass-app-date]")?.content ?? "";return `${scriptVersion}:${clientHash}:${webVersion}:${webVersionDate}:${hashCode(patches)}`;}clear() {window.localStorage.removeItem(this.KEY_CACHE), this.CACHE = {};}checkSignature() {let storedSig = window.localStorage.getItem(this.KEY_SIGNATURE) || 0, currentSig = this.getSignature();if (currentSig !== storedSig) BxLogger.warning(LOG_TAG2, "Signature changed"), window.localStorage.setItem(this.KEY_SIGNATURE, currentSig.toString()), this.clear();else BxLogger.info(LOG_TAG2, "Signature unchanged");}cleanupPatches(patches) {return patches.filter((item2) => {for (let id in this.CACHE)if (this.CACHE[id].includes(item2)) return !1;return !0;});}getPatches(id) {return this.CACHE[id];}saveToCache(subCache) {for (let id in subCache) {let patchNames = subCache[id], data = this.CACHE[id];if (!data) this.CACHE[id] = patchNames;else for (let patchName of patchNames)if (!data.includes(patchName)) data.push(patchName);}window.localStorage.setItem(this.KEY_CACHE, JSON.stringify(this.CACHE));}}
class FullscreenText {static instance;static getInstance = () => FullscreenText.instance ?? (FullscreenText.instance = new FullscreenText);LOG_TAG = "FullscreenText";$text;constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.$text = CE("div", {class: "bx-fullscreen-text bx-gone"}), document.documentElement.appendChild(this.$text);}show(msg) {document.body.classList.add("bx-no-scroll"), this.$text.classList.remove("bx-gone"), this.$text.textContent = msg;}hide() {document.body.classList.remove("bx-no-scroll"), this.$text.classList.add("bx-gone");}}
class BaseProfileManagerDialog extends NavigationDialog {$container;title;presetsDb;allPresets;currentPresetId = null;activatedPresetId = null;$presets;$header;$defaultNote;$content;$btnRename;$btnDelete;constructor(title, presetsDb) {super();this.title = title, this.presetsDb = presetsDb;}async renderSummary(presetId) {return null;}updateButtonStates() {let isDefaultPreset = this.currentPresetId === null || this.currentPresetId <= 0;this.$btnRename.disabled = isDefaultPreset, this.$btnDelete.disabled = isDefaultPreset, this.$defaultNote.classList.toggle("bx-gone", !isDefaultPreset);}async renderPresetsList() {if (this.allPresets = await this.presetsDb.getPresets(), this.currentPresetId === null) this.currentPresetId = this.allPresets.default[0];renderPresetsList(this.$presets, this.allPresets, this.activatedPresetId, { selectedIndicator: !0 });}promptNewName(action, value = "") {let newName = "";while (!newName) {if (newName = prompt(`[${action}] ${t("prompt-preset-name")}`, value), newName === null) return !1;newName = newName.trim();}return newName ? newName : !1;}async renderDialog() {this.$presets = CE("select", {class: "bx-full-width",tabindex: -1});let $select = BxSelectElement.create(this.$presets);$select.addEventListener("input", (e) => {this.switchPreset(parseInt($select.value));});let $header = CE("div", {class: "bx-dialog-preset-tools",_nearby: {orientation: "horizontal",focus: $select}}, $select, this.$btnRename = createButton({title: t("rename"),icon: BxIcon.CURSOR_TEXT,style: 64,onClick: async () => {let preset = this.allPresets.data[this.currentPresetId], newName = this.promptNewName(t("rename"), preset.name);if (!newName) return;preset.name = newName, await this.presetsDb.updatePreset(preset), await this.refresh();}}), this.$btnDelete = createButton({icon: BxIcon.TRASH,title: t("delete"),style: 4 | 64,onClick: async (e) => {if (!confirm(t("confirm-delete-preset"))) return;await this.presetsDb.deletePreset(this.currentPresetId), delete this.allPresets.data[this.currentPresetId], this.currentPresetId = parseInt(Object.keys(this.allPresets.data)[0]), await this.refresh();}}), createButton({icon: BxIcon.NEW,title: t("new"),style: 64 | 1,onClick: async (e) => {let newName = this.promptNewName(t("new"));if (!newName) return;let newId = await this.presetsDb.newPreset(newName, this.presetsDb.BLANK_PRESET_DATA);this.currentPresetId = newId, await this.refresh();}}), createButton({icon: BxIcon.COPY,title: t("copy"),style: 64 | 1,onClick: async (e) => {let preset = this.allPresets.data[this.currentPresetId], newName = this.promptNewName(t("copy"), `${preset.name} (2)`);if (!newName) return;let newId = await this.presetsDb.newPreset(newName, preset.data);this.currentPresetId = newId, await this.refresh();}}));this.$header = $header, this.$container = CE("div", { class: "bx-centered-dialog" }, CE("div", { class: "bx-dialog-title" }, CE("p", !1, this.title), createButton({icon: BxIcon.CLOSE,style: 64 | 2048 | 8,onClick: (e) => this.hide()})), CE("div", !1, $header, this.$defaultNote = CE("div", { class: "bx-default-preset-note bx-gone" }, t("default-preset-note"))), CE("div", { class: "bx-dialog-content" }, this.$content));}async refresh() {await this.renderPresetsList(), this.$presets.value = this.currentPresetId.toString(), BxEvent.dispatch(this.$presets, "input", { manualTrigger: !0 });}async onBeforeMount(configs = {}) {await this.renderPresetsList();let valid = !1;if (typeof configs?.id === "number") {if (configs.id in this.allPresets.data) this.currentPresetId = configs.id, this.activatedPresetId = configs.id, valid = !0;}if (!valid) this.currentPresetId = this.allPresets.default[0], this.activatedPresetId = null;this.refresh();}getDialog() {return this;}getContent() {if (!this.$container) this.renderDialog();return this.$container;}focusIfNeeded() {this.dialogManager.focus(this.$header);}}
var SHORTCUT_ACTIONS = {[t("better-xcloud")]: {"bx.settings.show": [t("settings"), t("show")]},...STATES.browser.capabilities.mkb ? {[t("mouse-and-keyboard")]: {"mkb.toggle": [t("toggle")]}} : {},[t("controller")]: {"controller.xbox.press": [t("button-xbox"), t("press")]},...AppInterface ? {[t("device")]: {"device.sound.toggle": [t("sound"), t("toggle")],"device.volume.inc": [t("volume"), t("increase")],"device.volume.dec": [t("volume"), t("decrease")],"device.brightness.inc": [t("brightness"), t("increase")],"device.brightness.dec": [t("brightness"), t("decrease")]}} : {},[t("stream")]: {"stream.screenshot.capture": [t("take-screenshot")],"stream.video.toggle": [t("video"), t("toggle")],"stream.sound.toggle": [t("sound"), t("toggle")],...getGlobalPref("audio.volume.booster.enabled") ? {"stream.volume.inc": [t("volume"), t("increase")],"stream.volume.dec": [t("volume"), t("decrease")]} : {},"stream.menu.show": [t("menu"), t("show")],"stream.stats.toggle": [t("stats"), t("show-hide")],"stream.microphone.toggle": [t("microphone"), t("toggle")]},[t("other")]: {"ta.open": [t("true-achievements"), t("show")]}};
class ControllerShortcutsManagerDialog extends BaseProfileManagerDialog {static instance;static getInstance = () => ControllerShortcutsManagerDialog.instance ?? (ControllerShortcutsManagerDialog.instance = new ControllerShortcutsManagerDialog(t("controller-shortcuts")));$content;selectActions = {};BUTTONS_ORDER = [3,0,2,1,12,13,14,15,8,9,4,5,6,7,10,11];constructor(title) {super(title, ControllerShortcutsTable.getInstance());let $baseSelect = CE("select", {class: "bx-full-width",autocomplete: "off"}, CE("option", { value: "" }, "---"));for (let groupLabel in SHORTCUT_ACTIONS) {let items = SHORTCUT_ACTIONS[groupLabel];if (!items) continue;let $optGroup = CE("optgroup", { label: groupLabel });for (let action in items) {let crumbs = items[action];if (!crumbs) continue;let label = crumbs.join(" ❯ "), $option = CE("option", { value: action }, label);$optGroup.appendChild($option);}$baseSelect.appendChild($optGroup);}let $content = CE("div", {class: "bx-controller-shortcuts-manager-container"}), onActionChanged = (e) => {if (!e.ignoreOnChange) this.updatePreset();}, fragment = document.createDocumentFragment();fragment.appendChild(CE("p", { class: "bx-shortcut-note" }, CE("span", { class: "bx-prompt" }, ""), ": " + t("controller-shortcuts-xbox-note")));for (let button of this.BUTTONS_ORDER) {let prompt2 = GamepadKeyName[button][1], $row = CE("div", {class: "bx-shortcut-row",_nearby: {orientation: "horizontal"}}), $label = CE("label", { class: "bx-prompt" }, `${""}${prompt2}`), $select = BxSelectElement.create($baseSelect.cloneNode(!0));$select.dataset.button = button.toString(), $select.addEventListener("input", onActionChanged), this.selectActions[button] = $select, setNearby($row, {focus: $select}), $row.append($label, $select), fragment.appendChild($row);}$content.appendChild(fragment), this.$content = $content;}switchPreset(id) {let preset = this.allPresets.data[id];if (!preset) {this.currentPresetId = 0;return;}this.currentPresetId = id;let isDefaultPreset = id <= 0, actions = preset.data, button;for (button in this.selectActions) {let $select = this.selectActions[button];$select.value = actions.mapping[button] || "", $select.disabled = isDefaultPreset, BxEvent.dispatch($select, "input", {ignoreOnChange: !0,manualTrigger: !0});}super.updateButtonStates();}updatePreset() {let newData = deepClone(this.presetsDb.BLANK_PRESET_DATA), button;for (button in this.selectActions) {let action = this.selectActions[button].value;if (!action) continue;newData.mapping[button] = action;}let preset = this.allPresets.data[this.currentPresetId];preset.data = newData, this.presetsDb.updatePreset(preset);}onBeforeUnmount() {StreamSettings.refreshControllerSettings(), super.onBeforeUnmount();}}
class BxDualNumberStepper extends HTMLInputElement {controlValues;controlMin;controlMinDiff;controlMax;steps;options;onChange;$text;$rangeFrom;$rangeTo;$activeRange;onRangeInput;setValue;getValue;normalizeValue;static create(key, values, options, onChange) {options.suffix = options.suffix || "", options.disabled = !!options.disabled;let $text, $rangeFrom, $rangeTo, self = CE("div", {class: "bx-dual-number-stepper",id: `bx_setting_${escapeCssSelector(key)}`}, $text = CE("span"));if (self.$text = $text, self.onChange = onChange, self.onRangeInput = BxDualNumberStepper.onRangeInput.bind(self), self.controlMin = options.min, self.controlMax = options.max, self.controlMinDiff = options.minDiff, self.options = options, self.steps = Math.max(options.steps || 1, 1), options.disabled) return self.disabled = !0, self;return $rangeFrom = CE("input", {type: "range",min: self.controlMin,max: self.controlMax,step: self.steps,tabindex: 0}), $rangeTo = $rangeFrom.cloneNode(), self.$rangeFrom = $rangeFrom, self.$rangeTo = $rangeTo, self.$activeRange = $rangeFrom, self.getValue = BxDualNumberStepper.getValues.bind(self), self.setValue = BxDualNumberStepper.setValues.bind(self), $rangeFrom.addEventListener("input", self.onRangeInput), $rangeTo.addEventListener("input", self.onRangeInput), self.addEventListener("input", self.onRangeInput), self.append(CE("div", !1, $rangeFrom, $rangeTo)), BxDualNumberStepper.setValues.call(self, values), self.addEventListener("contextmenu", BxDualNumberStepper.onContextMenu), setNearby(self, {focus: $rangeFrom,orientation: "vertical"}), Object.defineProperty(self, "value", {get() {return self.controlValues;},set(value) {let from, to;if (typeof value === "string") {let tmp = value.split(",");from = parseInt(tmp[0]), to = parseInt(tmp[1]);} else if (Array.isArray(value)) [from, to] = value;if (typeof from < "u" && typeof to < "u") BxDualNumberStepper.setValues.call(self, [from, to]);}}), self;}static setValues(values) {let from, to;if (values) [from, to] = BxDualNumberStepper.normalizeValues.call(this, values);else from = this.controlMin, to = this.controlMax, values = [from, to];this.controlValues = [from, to], this.$text.textContent = BxDualNumberStepper.updateTextValue.call(this), this.$rangeFrom.value = from.toString(), this.$rangeTo.value = to.toString();let ratio = 100 / (this.controlMax - this.controlMin);this.style.setProperty("--from", ratio * (from - this.controlMin) + "%"), this.style.setProperty("--to", ratio * (to - this.controlMin) + "%");}static getValues() {return this.controlValues || [this.controlMin, this.controlMax];}static normalizeValues(values) {let [from, to] = values;if (this.$activeRange === this.$rangeFrom) to = Math.min(this.controlMax, to), from = Math.min(from, to), from = Math.min(to - this.controlMinDiff, from);else from = Math.max(this.controlMin, from), to = Math.max(from, to), to = Math.max(this.controlMinDiff + from, to);return to = Math.min(this.controlMax, to), from = Math.min(from, to), [from, to];}static onRangeInput(e) {this.$activeRange = e.target;let values = BxDualNumberStepper.normalizeValues.call(this, [parseInt(this.$rangeFrom.value), parseInt(this.$rangeTo.value)]);if (BxDualNumberStepper.setValues.call(this, values), !e.ignoreOnChange && this.onChange) this.onChange(e, values);}static onContextMenu(e) {e.preventDefault();}static updateTextValue() {let values = this.controlValues, textContent = null;if (this.options.customTextValue) textContent = this.options.customTextValue(values, this.controlMin, this.controlMax);if (textContent === null) {let [from, to] = values;if (from === this.controlMin && to === this.controlMax) textContent = t("default");else {let pad = to.toString().length;textContent = `${from.toString().padStart(pad)} - ${to.toString().padEnd(pad)}${this.options.suffix}`;}}return textContent;}}
class ControllerCustomizationsManagerDialog extends BaseProfileManagerDialog {static instance;static getInstance = () => ControllerCustomizationsManagerDialog.instance ?? (ControllerCustomizationsManagerDialog.instance = new ControllerCustomizationsManagerDialog(t("controller-customization")));$vibrationIntensity;$leftTriggerRange;$rightTriggerRange;$leftStickDeadzone;$rightStickDeadzone;$btnDetect;selectsMap = {};selectsOrder = [];isDetectingButton = !1;detectIntervalId = null;static BUTTONS_ORDER = [0,1,2,3,12,15,13,14,4,5,6,7,10,11,104,204,8,9,17];constructor(title) {super(title, ControllerCustomizationsTable.getInstance());this.render();}render() {let isControllerFriendly = getGlobalPref("ui.controllerFriendly"), $rows = CE("div", { class: "bx-buttons-grid" }), $baseSelect = CE("select", { class: "bx-full-width" }, CE("option", { value: "" }, "---"), CE("option", { value: "false", _dataset: { label: "🚫" } }, isControllerFriendly ? "🚫" : t("off"))), $baseButtonSelect = $baseSelect.cloneNode(!0), $baseStickSelect = $baseSelect.cloneNode(!0), onButtonChanged = (e) => {if (!e.ignoreOnChange) this.updatePreset();}, boundUpdatePreset = this.updatePreset.bind(this);for (let gamepadKey of ControllerCustomizationsManagerDialog.BUTTONS_ORDER) {if (gamepadKey === 17) continue;let name = GamepadKeyName[gamepadKey][isControllerFriendly ? 1 : 0];(gamepadKey === 104 || gamepadKey === 204 ? $baseStickSelect : $baseButtonSelect).appendChild(CE("option", {value: gamepadKey,_dataset: { label: GamepadKeyName[gamepadKey][1] }}, name));}for (let gamepadKey of ControllerCustomizationsManagerDialog.BUTTONS_ORDER) {let [buttonName, buttonPrompt] = GamepadKeyName[gamepadKey], $clonedSelect = (gamepadKey === 104 || gamepadKey === 204 ? $baseStickSelect : $baseButtonSelect).cloneNode(!0);$clonedSelect.querySelector(`option[value="${gamepadKey}"]`)?.remove();let $select = BxSelectElement.create($clonedSelect);$select.dataset.index = gamepadKey.toString(), $select.addEventListener("input", onButtonChanged), this.selectsMap[gamepadKey] = $select, this.selectsOrder.push(gamepadKey);let $row = CE("div", {class: "bx-controller-key-row",_nearby: { orientation: "horizontal" }}, CE("label", { title: buttonName }, buttonPrompt), $select);$rows.append($row);}if (getGlobalPref("ui.controllerFriendly")) for (let i = 0;i < this.selectsOrder.length; i++) {let $select = this.selectsMap[this.selectsOrder[i]], directions = {1: i - 2,3: i + 2,4: i - 1,2: i + 1};for (let dir in directions) {let idx = directions[dir];if (typeof this.selectsOrder[idx] > "u") continue;let $targetSelect = this.selectsMap[this.selectsOrder[idx]];setNearby($select, {[dir]: $targetSelect});}}let blankSettings = this.presetsDb.BLANK_PRESET_DATA.settings, params = {min: 0,minDiff: 1,max: 100,steps: 1};this.$content = CE("div", { class: "bx-controller-customizations-container" }, this.$btnDetect = createButton({label: t("detect-controller-button"),classes: ["bx-btn-detect"],style: 4096 | 64 | 128,onClick: () => {this.startDetectingButton();}}), $rows, createSettingRow(t("vibration-intensity"), this.$vibrationIntensity = BxNumberStepper.create("controller_vibration_intensity", 50, 0, 100, {steps: 10,suffix: "%",exactTicks: 20,customTextValue: (value) => {return value = parseInt(value), value === 0 ? t("off") : value + "%";}}, boundUpdatePreset)), createSettingRow(t("left-trigger-range"), this.$leftTriggerRange = BxDualNumberStepper.create("left-trigger-range", blankSettings.leftTriggerRange, params, boundUpdatePreset)), createSettingRow(t("right-trigger-range"), this.$rightTriggerRange = BxDualNumberStepper.create("right-trigger-range", blankSettings.rightTriggerRange, params, boundUpdatePreset)), createSettingRow(t("left-stick-deadzone"), this.$leftStickDeadzone = BxDualNumberStepper.create("left-stick-deadzone", blankSettings.leftStickDeadzone, params, boundUpdatePreset)), createSettingRow(t("right-stick-deadzone"), this.$rightStickDeadzone = BxDualNumberStepper.create("right-stick-deadzone", blankSettings.rightStickDeadzone, params, boundUpdatePreset)));}startDetectingButton() {this.isDetectingButton = !0;let { $btnDetect } = this;$btnDetect.classList.add("bx-monospaced", "bx-blink-me"), $btnDetect.disabled = !0;let count = 4;$btnDetect.textContent = `[${count}] ${t("press-any-button")}`, this.detectIntervalId = window.setInterval(() => {if (count -= 1, count === 0) {this.stopDetectingButton(), $btnDetect.focus();return;}$btnDetect.textContent = `[${count}] ${t("press-any-button")}`;}, 1000);}stopDetectingButton() {let { $btnDetect } = this;$btnDetect.classList.remove("bx-monospaced", "bx-blink-me"), $btnDetect.textContent = t("detect-controller-button"), $btnDetect.disabled = !1, this.isDetectingButton = !1, this.detectIntervalId && window.clearInterval(this.detectIntervalId), this.detectIntervalId = null;}async onBeforeMount() {this.stopDetectingButton(), super.onBeforeMount(...arguments);}onBeforeUnmount() {this.stopDetectingButton(), StreamSettings.refreshControllerSettings(), super.onBeforeUnmount();}handleGamepad(button) {if (!this.isDetectingButton) return super.handleGamepad(button);if (button in ControllerCustomizationsManagerDialog.BUTTONS_ORDER) {this.stopDetectingButton();let $select = this.selectsMap[button], $label = $select.previousElementSibling;if ($label.addEventListener("animationend", () => {$label.classList.remove("bx-horizontal-shaking");}, { once: !0 }), $label.classList.add("bx-horizontal-shaking"), getGlobalPref("ui.controllerFriendly"))this.dialogManager.focus($select);}return !0;}switchPreset(id) {let preset = this.allPresets.data[id];if (!preset) {this.currentPresetId = 0;return;}let {$btnDetect,$vibrationIntensity,$leftStickDeadzone,$rightStickDeadzone,$leftTriggerRange,$rightTriggerRange,selectsMap} = this, presetData = preset.data;this.currentPresetId = id;let isDefaultPreset = id <= 0;this.updateButtonStates(), $btnDetect.classList.toggle("bx-gone", isDefaultPreset);let buttonIndex;for (buttonIndex in selectsMap) {buttonIndex = buttonIndex;let $select = selectsMap[buttonIndex];if (!$select) continue;let mappedButton = presetData.mapping[buttonIndex];$select.value = typeof mappedButton > "u" ? "" : mappedButton.toString(), $select.disabled = isDefaultPreset, BxEvent.dispatch($select, "input", {ignoreOnChange: !0,manualTrigger: !0});}presetData.settings = Object.assign({}, this.presetsDb.BLANK_PRESET_DATA.settings, presetData.settings), $vibrationIntensity.value = presetData.settings.vibrationIntensity.toString(), $vibrationIntensity.dataset.disabled = isDefaultPreset.toString(), $leftStickDeadzone.dataset.disabled = $rightStickDeadzone.dataset.disabled = $leftTriggerRange.dataset.disabled = $rightTriggerRange.dataset.disabled = isDefaultPreset.toString(), $leftStickDeadzone.setValue(presetData.settings.leftStickDeadzone), $rightStickDeadzone.setValue(presetData.settings.rightStickDeadzone), $leftTriggerRange.setValue(presetData.settings.leftTriggerRange), $rightTriggerRange.setValue(presetData.settings.rightTriggerRange);}updatePreset() {let newData = deepClone(this.presetsDb.BLANK_PRESET_DATA), gamepadKey;for (gamepadKey in this.selectsMap) {let value = this.selectsMap[gamepadKey].value;if (!value) continue;let mapTo = value === "false" ? !1 : parseInt(value);newData.mapping[gamepadKey] = mapTo;}Object.assign(newData.settings, {vibrationIntensity: parseInt(this.$vibrationIntensity.value),leftStickDeadzone: this.$leftStickDeadzone.getValue(),rightStickDeadzone: this.$rightStickDeadzone.getValue(),leftTriggerRange: this.$leftTriggerRange.getValue(),rightTriggerRange: this.$rightTriggerRange.getValue()});let preset = this.allPresets.data[this.currentPresetId];preset.data = newData, this.presetsDb.updatePreset(preset);}async renderSummary(presetId) {let preset = await this.presetsDb.getPreset(presetId);if (!preset) return null;let presetData = preset.data, $content, showNote = !1;if (Object.keys(presetData.mapping).length > 0) {$content = CE("div", { class: "bx-controller-customization-summary" });for (let gamepadKey of ControllerCustomizationsManagerDialog.BUTTONS_ORDER) {if (!(gamepadKey in presetData.mapping)) continue;let mappedKey = presetData.mapping[gamepadKey];$content.append(CE("span", { class: "bx-prompt" }, getGamepadPrompt(gamepadKey) + " > " + (mappedKey === !1 ? "🚫" : getGamepadPrompt(mappedKey))));}showNote = !0;}let key;for (key in presetData.settings) {if (key === "vibrationIntensity") continue;let value = presetData.settings[key];if (Array.isArray(value) && (value[0] !== 0 || value[1] !== 100)) {showNote = !0;break;}}let fragment = document.createDocumentFragment();if (showNote) {let $note = CE("div", { class: "bx-settings-dialog-note" }, "ⓘ " + t("controller-customization-input-latency-note"));fragment.appendChild($note);}if ($content) fragment.appendChild($content);return fragment.childElementCount ? fragment : null;}}
class ControllerExtraSettings extends HTMLElement {currentControllerId;controllerIds;$selectControllers;$selectShortcuts;$selectCustomization;$summaryCustomization;updateLayout;switchController;getCurrentControllerId;saveSettings;updateCustomizationSummary;setValue;static renderSettings() {let $container = CE("label", {class: "bx-settings-row bx-controller-extra-settings"});$container.prefKey = "controller.settings", $container.addEventListener("contextmenu", this.boundOnContextMenu), this.settingsManager.setElement("controller.settings", $container), $container.updateLayout = ControllerExtraSettings.updateLayout.bind($container), $container.switchController = ControllerExtraSettings.switchController.bind($container), $container.getCurrentControllerId = ControllerExtraSettings.getCurrentControllerId.bind($container), $container.saveSettings = ControllerExtraSettings.saveSettings.bind($container), $container.setValue = ControllerExtraSettings.setValue.bind($container);let $selectControllers = BxSelectElement.create(CE("select", {class: "bx-full-width",autocomplete: "off",_on: {input: (e) => {$container.switchController($selectControllers.value);}}})), $selectShortcuts = BxSelectElement.create(CE("select", {autocomplete: "off",_on: { input: $container.saveSettings }})), $selectCustomization = BxSelectElement.create(CE("select", {autocomplete: "off",_on: {input: async () => {ControllerExtraSettings.updateCustomizationSummary.call($container), $container.saveSettings();}}})), $rowCustomization = createSettingRow(t("in-game-controller-customization"), CE("div", {class: "bx-preset-row",_nearby: { orientation: "horizontal" }}, $selectCustomization, createButton({title: t("manage"),icon: BxIcon.MANAGE,style: 64 | 1 | 512,onClick: () => ControllerCustomizationsManagerDialog.getInstance().show({id: $container.$selectCustomization.value ? parseInt($container.$selectCustomization.value) : null})})), { multiLines: !0 });return $rowCustomization.appendChild($container.$summaryCustomization = CE("div")), $container.append(CE("span", !1, t("no-controllers-connected")), CE("div", { class: "bx-controller-extra-wrapper" }, $selectControllers, CE("div", { class: "bx-sub-content-box" }, createSettingRow(t("in-game-controller-shortcuts"), CE("div", {class: "bx-preset-row",_nearby: { orientation: "horizontal" }}, $selectShortcuts, createButton({title: t("manage"),icon: BxIcon.MANAGE,style: 64 | 1 | 512,onClick: () => ControllerShortcutsManagerDialog.getInstance().show({id: parseInt($container.$selectShortcuts.value)})})), { multiLines: !0 }), $rowCustomization))), $container.$selectControllers = $selectControllers, $container.$selectShortcuts = $selectShortcuts, $container.$selectCustomization = $selectCustomization, $container.updateLayout(), window.addEventListener("gamepadconnected", $container.updateLayout), window.addEventListener("gamepaddisconnected", $container.updateLayout), this.onMountedCallbacks.push(() => {$container.updateLayout();}), $container;}static async updateCustomizationSummary() {let presetId = parseInt(this.$selectCustomization.value), $summaryContent = await ControllerCustomizationsManagerDialog.getInstance().renderSummary(presetId);if (removeChildElements(this.$summaryCustomization), $summaryContent) this.$summaryCustomization.appendChild($summaryContent);}static async updateLayout() {if (this.controllerIds = getUniqueGamepadNames(), this.dataset.hasGamepad = (this.controllerIds.length > 0).toString(), this.controllerIds.length === 0) return;let $fragment = document.createDocumentFragment();removeChildElements(this.$selectControllers);for (let name of this.controllerIds) {let $option = CE("option", { value: name }, simplifyGamepadName(name));$fragment.appendChild($option);}this.$selectControllers.appendChild($fragment);let allShortcutPresets = await ControllerShortcutsTable.getInstance().getPresets();renderPresetsList(this.$selectShortcuts, allShortcutPresets, null, { addOffValue: !0 });let allCustomizationPresets = await ControllerCustomizationsTable.getInstance().getPresets();renderPresetsList(this.$selectCustomization, allCustomizationPresets, null, { addOffValue: !0 });for (let name of this.controllerIds) {let $option = CE("option", { value: name }, name);$fragment.appendChild($option);}BxEvent.dispatch(this.$selectControllers, "input"), calculateSelectBoxes(this);}static async switchController(id) {if (this.currentControllerId = id, !this.getCurrentControllerId()) return;let controllerSetting = STORAGE.Stream.getControllerSetting(this.currentControllerId);ControllerExtraSettings.updateElements.call(this, controllerSetting);}static getCurrentControllerId() {if (this.currentControllerId) {if (this.controllerIds.includes(this.currentControllerId)) return this.currentControllerId;this.currentControllerId = "";}if (!this.currentControllerId) this.currentControllerId = this.controllerIds[0];if (this.currentControllerId) return this.currentControllerId;return null;}static async saveSettings() {if (!this.getCurrentControllerId()) return;let controllerSettings = getStreamPref("controller.settings");controllerSettings[this.currentControllerId] = {shortcutPresetId: parseInt(this.$selectShortcuts.value),customizationPresetId: parseInt(this.$selectCustomization.value)}, setStreamPref("controller.settings", controllerSettings, "ui"), StreamSettings.refreshControllerSettings();}static setValue(value) {ControllerExtraSettings.updateElements.call(this, value[this.currentControllerId]);}static updateElements(controllerSetting) {if (!controllerSetting) return;this.$selectShortcuts.value = controllerSetting.shortcutPresetId.toString(), this.$selectCustomization.value = controllerSetting.customizationPresetId.toString(), ControllerExtraSettings.updateCustomizationSummary.call(this);}}
class SuggestionsSetting {static async renderSuggestions(e) {let $btnSuggest = e.target.closest("div");$btnSuggest.toggleAttribute("bx-open");let $content = $btnSuggest.nextElementSibling;if ($content) {BxEvent.dispatch($content.querySelector("select"), "input");return;}let settingTabGroup;for (settingTabGroup in this.SETTINGS_UI) {let settingTab = this.SETTINGS_UI[settingTabGroup];if (!settingTab || !settingTab.items || typeof settingTab.items === "function") continue;for (let settingTabContent of settingTab.items) {if (!settingTabContent || settingTabContent instanceof HTMLElement || !settingTabContent.items) continue;for (let setting of settingTabContent.items) {let prefKey;if (typeof setting === "string") prefKey = setting;else if (typeof setting === "object") prefKey = setting.pref;if (prefKey) this.settingLabels[prefKey] = settingTabContent.label;}}}let recommendedDevice = "";if (BX_FLAGS.DeviceInfo.deviceType.includes("android")) {if (BX_FLAGS.DeviceInfo.androidInfo) recommendedDevice = await SuggestionsSetting.getRecommendedSettings.call(this, BX_FLAGS.DeviceInfo.androidInfo);}let hasRecommendedSettings = Object.keys(this.suggestedSettings.recommended).length > 0, deviceType = BX_FLAGS.DeviceInfo.deviceType;if (deviceType === "android-handheld") SuggestionsSetting.addDefaultSuggestedSetting.call(this, "touchController.mode", "off"), SuggestionsSetting.addDefaultSuggestedSetting.call(this, "deviceVibration.mode", "on");else if (deviceType === "android") SuggestionsSetting.addDefaultSuggestedSetting.call(this, "deviceVibration.mode", "auto");else if (deviceType === "android-tv") SuggestionsSetting.addDefaultSuggestedSetting.call(this, "touchController.mode", "off");SuggestionsSetting.generateDefaultSuggestedSettings.call(this);let $suggestedSettings = CE("div", { class: "bx-suggest-wrapper" }), $select = CE("select", !1, hasRecommendedSettings && CE("option", { value: "recommended" }, t("recommended")), !hasRecommendedSettings && CE("option", { value: "highest" }, t("highest-quality")), CE("option", { value: "default" }, t("default")), CE("option", { value: "lowest" }, t("lowest-quality")));$select.addEventListener("input", (e2) => {let profile = $select.value;removeChildElements($suggestedSettings);let fragment = document.createDocumentFragment(), note;if (profile === "recommended") note = t("recommended-settings-for-device", { device: recommendedDevice });else if (profile === "highest") note = "⚠️ " + t("highest-quality-note");note && fragment.appendChild(CE("div", { class: "bx-suggest-note" }, note));let settings = this.suggestedSettings[profile];for (let key in settings) {let { storage, definition } = getPrefInfo(key), prefKey;if (storage === STORAGE.Stream) prefKey = key;else prefKey = key;let suggestedValue;if (definition && definition.transformValue) suggestedValue = definition.transformValue.get.call(definition, settings[prefKey]);else suggestedValue = settings[prefKey];let currentValue = storage.getSetting(prefKey, !1), currentValueText = storage.getValueText(prefKey, currentValue), isSameValue = currentValue === suggestedValue, $child, $value;if (isSameValue) $value = currentValueText;else {let suggestedValueText = storage.getValueText(prefKey, suggestedValue);$value = currentValueText + " ➔ " + suggestedValueText;}let $checkbox, breadcrumb = this.settingLabels[prefKey] + " ❯ " + storage.getLabel(prefKey), id = escapeCssSelector(`bx_suggest_${prefKey}`);if ($child = CE("div", {class: `bx-suggest-row ${isSameValue ? "bx-suggest-ok" : "bx-suggest-change"}`}, $checkbox = CE("input", {type: "checkbox",tabindex: 0,checked: !0,id}), CE("label", {for: id}, CE("div", {class: "bx-suggest-label"}, breadcrumb), CE("div", {class: "bx-suggest-value"}, $value))), isSameValue)$checkbox.disabled = !0, $checkbox.checked = !0;fragment.appendChild($child);}$suggestedSettings.appendChild(fragment);}), BxEvent.dispatch($select, "input");let onClickApply = () => {let profile = $select.value, settings = this.suggestedSettings[profile], prefKey, settingsManager = SettingsManager.getInstance();for (prefKey in settings) {let suggestedValue = settings[prefKey], $checkBox = $content.querySelector(`#bx_suggest_${escapeCssSelector(prefKey)}`);if (!$checkBox.checked || $checkBox.disabled) continue;let $control = settingsManager.getElement(prefKey);if (!$control) {setPref(prefKey, suggestedValue, "direct");continue;}let { definition: settingDefinition } = getPrefInfo(prefKey);if (settingDefinition?.transformValue) suggestedValue = settingDefinition.transformValue.get.call(settingDefinition, suggestedValue);if ("setValue" in $control) $control.setValue(suggestedValue);else $control.value = suggestedValue;BxEvent.dispatch($control, "input", {manualTrigger: !0});}BxEvent.dispatch($select, "input");}, $btnApply = createButton({label: t("apply"),style: 128 | 64,onClick: onClickApply});$content = CE("div", {class: "bx-sub-content-box bx-suggest-box",_nearby: {orientation: "vertical"}}, BxSelectElement.create($select), $suggestedSettings, $btnApply, BX_FLAGS.DeviceInfo.deviceType.includes("android") && CE("a", {class: "bx-suggest-link bx-focusable",href: "https://better-xcloud.github.io/guide/android-webview-tweaks/",target: "_blank",tabindex: 0}, "🤓 " + t("how-to-improve-app-performance")), BX_FLAGS.DeviceInfo.deviceType.includes("android") && !hasRecommendedSettings && CE("a", {class: "bx-suggest-link bx-focusable",href: "https://github.com/redphx/better-xcloud-devices",target: "_blank",tabindex: 0}, t("suggest-settings-link"))), $btnSuggest.insertAdjacentElement("afterend", $content);}static async getRecommendedSettings(androidInfo) {function normalize(str) {return str.toLowerCase().trim().replaceAll(/\s+/g, "-").replaceAll(/-+/g, "-");}try {let { brand, board, model } = androidInfo;brand = normalize(brand), board = normalize(board), model = normalize(model);let url = GhPagesUtils.getUrl(`devices/${brand}/${board}-${model}.json`), json = await (await NATIVE_FETCH(url)).json(), recommended = {};if (json.schema_version !== 2) return null;let scriptSettings = json.settings.script;if (scriptSettings._base) {let base = typeof scriptSettings._base === "string" ? [scriptSettings._base] : scriptSettings._base;for (let profile of base)Object.assign(recommended, this.suggestedSettings[profile]);delete scriptSettings._base;}let key;for (key in scriptSettings)recommended[key] = scriptSettings[key];return BX_FLAGS.DeviceInfo.deviceType = json.device_type, this.suggestedSettings.recommended = recommended, json.device_name;} catch (e) {}return null;}static addDefaultSuggestedSetting(prefKey, value) {let key;for (key in this.suggestedSettings)if (key !== "default" && !(prefKey in this.suggestedSettings)) this.suggestedSettings[key][prefKey] = value;}static generateDefaultSuggestedSettings() {let key;for (key in this.suggestedSettings) {if (key === "default") continue;let prefKey;for (prefKey in this.suggestedSettings[key])if (!(prefKey in this.suggestedSettings.default)) this.suggestedSettings.default[prefKey] = getPrefInfo(prefKey).definition.default;}}}
class BxKeyBindingButton extends HTMLButtonElement {title;isPrompt = !1;allowedFlags;keyInfo = null;bindKey;unbindKey;static create(options) {let $btn = CE("button", {class: "bx-binding-button bx-focusable",type: "button"});return $btn.title = options.title, $btn.isPrompt = !!options.isPrompt, $btn.allowedFlags = options.allowedFlags, $btn.bindKey = BxKeyBindingButton.bindKey.bind($btn), $btn.unbindKey = BxKeyBindingButton.unbindKey.bind($btn), $btn.addEventListener("click", BxKeyBindingButton.onClick.bind($btn)), $btn.addEventListener("contextmenu", BxKeyBindingButton.onContextMenu), $btn.addEventListener("change", options.onChanged), $btn;}static onClick(e) {KeyBindingDialog.getInstance().show({$elm: this});}static onContextMenu = (e) => {e.preventDefault();let $btn = e.target;if (!$btn.disabled) $btn.unbindKey.apply($btn);};static bindKey(key, force = !1) {if (!key) return;if (force || this.keyInfo === null || key.code !== this.keyInfo?.code || key.modifiers !== this.keyInfo?.modifiers) {if (this.textContent = KeyHelper.codeToKeyName(key), this.keyInfo = key, !force) BxEvent.dispatch(this, "change");}}static unbindKey(force = !1) {this.textContent = "", this.keyInfo = null, !force && BxEvent.dispatch(this, "change");}constructor() {super();}}
class KeyBindingDialog {static instance;static getInstance = () => KeyBindingDialog.instance ?? (KeyBindingDialog.instance = new KeyBindingDialog);$dialog;$wait;$title;$inputList;$overlay;$currentElm;countdownIntervalId;constructor() {this.$overlay = CE("div", { class: "bx-key-binding-dialog-overlay bx-gone" }), this.$overlay.addEventListener("contextmenu", (e) => e.preventDefault()), document.documentElement.appendChild(this.$overlay), this.$dialog = CE("div", { class: "bx-key-binding-dialog bx-gone" }, this.$title = CE("h2", {}), CE("div", { class: "bx-key-binding-dialog-content" }, CE("div", !1, this.$wait = CE("p", { class: "bx-blink-me" }), this.$inputList = CE("ul", !1, CE("li", { _dataset: { flag: 1 } }, t("keyboard-key")), CE("li", { _dataset: { flag: 2 } }, t("modifiers-note")), CE("li", { _dataset: { flag: 4 } }, t("mouse-click")), CE("li", { _dataset: { flag: 8 } }, t("mouse-wheel"))), CE("i", !1, t("press-esc-to-cancel"))))), this.$dialog.addEventListener("contextmenu", (e) => e.preventDefault()), document.documentElement.appendChild(this.$dialog);}show(options) {this.$currentElm = options.$elm, this.addEventListeners();let allowedFlags = this.$currentElm.allowedFlags;this.$inputList.dataset.flags = "[" + allowedFlags.join("][") + "]", document.activeElement && document.activeElement.blur(), this.$title.textContent = this.$currentElm.title, this.$title.classList.toggle("bx-prompt", this.$currentElm.isPrompt), this.$dialog.classList.remove("bx-gone"), this.$overlay.classList.remove("bx-gone"), this.startCountdown();}startCountdown() {this.stopCountdown();let count = 9;this.$wait.textContent = `[${count}] ${t("waiting-for-input")}`, this.countdownIntervalId = window.setInterval(() => {if (count -= 1, count === 0) {this.stopCountdown(), this.hide();return;}this.$wait.textContent = `[${count}] ${t("waiting-for-input")}`;}, 1000);}stopCountdown() {this.countdownIntervalId && clearInterval(this.countdownIntervalId), this.countdownIntervalId = null;}hide = () => {this.clearEventListeners(), this.$dialog.classList.add("bx-gone"), this.$overlay.classList.add("bx-gone");};addEventListeners() {let allowedFlags = this.$currentElm.allowedFlags;if (allowedFlags.includes(1)) window.addEventListener("keyup", this);if (allowedFlags.includes(4)) window.addEventListener("mousedown", this);if (allowedFlags.includes(8)) window.addEventListener("wheel", this);}clearEventListeners() {window.removeEventListener("keyup", this), window.removeEventListener("mousedown", this), window.removeEventListener("wheel", this);}handleEvent(e) {let allowedFlags = this.$currentElm.allowedFlags, handled = !1, valid = !1;switch (e.type) {case "wheel":if (handled = !0, allowedFlags.includes(8)) valid = !0;break;case "mousedown":if (handled = !0, allowedFlags.includes(4)) valid = !0;break;case "keyup":if (handled = !0, allowedFlags.includes(1)) {let keyboardEvent = e;if (valid = keyboardEvent.code !== "Escape", valid && allowedFlags.includes(2)) {let key = keyboardEvent.key;valid = key !== "Control" && key !== "Shift" && key !== "Alt", handled = valid;}}break;}if (handled) {if (e.preventDefault(), e.stopPropagation(), valid) this.$currentElm.bindKey(KeyHelper.getKeyFromEvent(e)), this.stopCountdown();else this.startCountdown();window.setTimeout(this.hide, 200);}}}
class MkbMappingManagerDialog extends BaseProfileManagerDialog {static instance;static getInstance = () => MkbMappingManagerDialog.instance ?? (MkbMappingManagerDialog.instance = new MkbMappingManagerDialog(t("virtual-controller")));KEYS_PER_BUTTON = 2;BUTTONS_ORDER = [16,12,13,14,15,0,1,2,3,4,5,6,7,8,9,10,100,101,102,103,11,200,201,202,203];allKeyElements = [];$mouseMapTo;$mouseSensitivityX;$mouseSensitivityY;$mouseDeadzone;$unbindNote;constructor(title) {super(title, MkbMappingPresetsTable.getInstance());this.render();}onBindingKey = (e) => {if (e.target.disabled) return;if (e.button !== 0) return;};parseDataset($btn) {let dataset = $btn.dataset;return {keySlot: parseInt(dataset.keySlot),buttonIndex: parseInt(dataset.buttonIndex)};}onKeyChanged = (e) => {let $current = e.target, keyInfo = $current.keyInfo;if (keyInfo) {for (let $elm of this.allKeyElements)if ($elm !== $current && $elm.keyInfo?.code === keyInfo.code) $elm.unbindKey(!0);}this.savePreset();};render() {let $rows = CE("div", !1, this.$unbindNote = CE("i", { class: "bx-mkb-note" }, t("right-click-to-unbind")));for (let buttonIndex of this.BUTTONS_ORDER) {let [buttonName, buttonPrompt] = GamepadKeyName[buttonIndex], $elm, $fragment = document.createDocumentFragment();for (let i = 0;i < this.KEYS_PER_BUTTON; i++)$elm = BxKeyBindingButton.create({title: buttonPrompt,isPrompt: !0,allowedFlags: [1, 4, 8],onChanged: this.onKeyChanged}), $elm.dataset.buttonIndex = buttonIndex.toString(), $elm.dataset.keySlot = i.toString(), $elm.addEventListener("mouseup", this.onBindingKey), $fragment.appendChild($elm), this.allKeyElements.push($elm);let $keyRow = CE("div", {class: "bx-mkb-key-row",_nearby: { orientation: "horizontal" }}, CE("label", { title: buttonName }, buttonPrompt), $fragment);$rows.appendChild($keyRow);}let savePreset = () => this.savePreset(), $extraSettings = CE("div", !1, createSettingRow(t("map-mouse-to"), this.$mouseMapTo = BxSelectElement.create(CE("select", { _on: { input: savePreset } }, CE("option", { value: 2 }, t("right-stick")), CE("option", { value: 1 }, t("left-stick")), CE("option", { value: 0 }, t("off"))))), createSettingRow(t("horizontal-sensitivity"), this.$mouseSensitivityX = BxNumberStepper.create("hor_sensitivity", 0, 1, 300, {suffix: "%",exactTicks: 50}, savePreset)), createSettingRow(t("vertical-sensitivity"), this.$mouseSensitivityY = BxNumberStepper.create("ver_sensitivity", 0, 1, 300, {suffix: "%",exactTicks: 50}, savePreset)), createSettingRow(t("deadzone-counterweight"), this.$mouseDeadzone = BxNumberStepper.create("deadzone_counterweight", 0, 1, 50, {suffix: "%",exactTicks: 10}, savePreset)));this.$content = CE("div", !1, $rows, $extraSettings);}switchPreset(id) {let preset = this.allPresets.data[id];if (!preset) {this.currentPresetId = 0;return;}let presetData = preset.data;this.currentPresetId = id;let isDefaultPreset = id <= 0;this.updateButtonStates(), this.$unbindNote.classList.toggle("bx-gone", isDefaultPreset);for (let $elm of this.allKeyElements) {let { buttonIndex, keySlot } = this.parseDataset($elm), buttonKeys = presetData.mapping[buttonIndex];if (buttonKeys && buttonKeys[keySlot]) $elm.bindKey({code: buttonKeys[keySlot]}, !0);else $elm.unbindKey(!0);$elm.disabled = isDefaultPreset;}let mouse = presetData.mouse;this.$mouseMapTo.value = mouse.mapTo.toString(), this.$mouseSensitivityX.value = mouse.sensitivityX.toString(), this.$mouseSensitivityY.value = mouse.sensitivityY.toString(), this.$mouseDeadzone.value = mouse.deadzoneCounterweight.toString(), this.$mouseMapTo.disabled = isDefaultPreset, this.$mouseSensitivityX.dataset.disabled = isDefaultPreset.toString(), this.$mouseSensitivityY.dataset.disabled = isDefaultPreset.toString(), this.$mouseDeadzone.dataset.disabled = isDefaultPreset.toString();}savePreset() {let presetData = deepClone(this.presetsDb.BLANK_PRESET_DATA);for (let $elm of this.allKeyElements) {let { buttonIndex, keySlot } = this.parseDataset($elm), mapping = presetData.mapping;if (!mapping[buttonIndex]) mapping[buttonIndex] = [];if (!$elm.keyInfo) delete mapping[buttonIndex][keySlot];else mapping[buttonIndex][keySlot] = $elm.keyInfo.code;}let mouse = presetData.mouse;mouse.mapTo = parseInt(this.$mouseMapTo.value), mouse.sensitivityX = parseInt(this.$mouseSensitivityX.value), mouse.sensitivityY = parseInt(this.$mouseSensitivityY.value), mouse.deadzoneCounterweight = parseInt(this.$mouseDeadzone.value);let oldPreset = this.allPresets.data[this.currentPresetId], newPreset = {id: this.currentPresetId,name: oldPreset.name,data: presetData};this.presetsDb.updatePreset(newPreset), this.allPresets.data[this.currentPresetId] = newPreset;}onBeforeUnmount() {StreamSettings.refreshMkbSettings(), super.onBeforeUnmount();}}
class KeyboardShortcutsManagerDialog extends BaseProfileManagerDialog {static instance;static getInstance = () => KeyboardShortcutsManagerDialog.instance ?? (KeyboardShortcutsManagerDialog.instance = new KeyboardShortcutsManagerDialog(t("keyboard-shortcuts")));$content;$unbindNote;allKeyElements = [];constructor(title) {super(title, KeyboardShortcutsTable.getInstance());let $rows = CE("div", { class: "bx-keyboard-shortcuts-manager-container" });for (let groupLabel in SHORTCUT_ACTIONS) {let items = SHORTCUT_ACTIONS[groupLabel];if (!items) continue;let $fieldSet = CE("fieldset", !1, CE("legend", !1, groupLabel));for (let action in items) {let crumbs = items[action];if (!crumbs) continue;let label = crumbs.join(" ❯ "), $btn = BxKeyBindingButton.create({title: label,isPrompt: !1,onChanged: this.onKeyChanged,allowedFlags: [1, 2]});$btn.classList.add("bx-full-width"), $btn.dataset.action = action, this.allKeyElements.push($btn);let $row = createSettingRow(label, CE("div", { class: "bx-binding-button-wrapper" }, $btn));$fieldSet.appendChild($row);}if ($fieldSet.childElementCount > 1) $rows.appendChild($fieldSet);}this.$content = CE("div", !1, this.$unbindNote = CE("i", { class: "bx-mkb-note" }, t("right-click-to-unbind")), $rows);}onKeyChanged = (e) => {let $current = e.target, keyInfo = $current.keyInfo;if (keyInfo) for (let $elm of this.allKeyElements) {if ($elm === $current) continue;if ($elm.keyInfo?.code === keyInfo.code && $elm.keyInfo?.modifiers === keyInfo.modifiers) $elm.unbindKey(!0);}this.savePreset();};parseDataset($btn) {return {action: $btn.dataset.action};}switchPreset(id) {let preset = this.allPresets.data[id];if (!preset) {this.currentPresetId = 0;return;}let presetData = preset.data;this.currentPresetId = id;let isDefaultPreset = id <= 0;this.updateButtonStates(), this.$unbindNote.classList.toggle("bx-gone", isDefaultPreset);for (let $elm of this.allKeyElements) {let { action } = this.parseDataset($elm), keyInfo = presetData.mapping[action];if (keyInfo) $elm.bindKey(keyInfo, !0);else $elm.unbindKey(!0);$elm.disabled = isDefaultPreset;}}savePreset() {let presetData = deepClone(this.presetsDb.BLANK_PRESET_DATA);for (let $elm of this.allKeyElements) {let { action } = this.parseDataset($elm), mapping = presetData.mapping;if ($elm.keyInfo) mapping[action] = $elm.keyInfo;}let oldPreset = this.allPresets.data[this.currentPresetId], newPreset = {id: this.currentPresetId,name: oldPreset.name,data: presetData};this.presetsDb.updatePreset(newPreset), this.allPresets.data[this.currentPresetId] = newPreset;}onBeforeUnmount() {StreamSettings.refreshKeyboardShortcuts(), super.onBeforeUnmount();}}
class MkbExtraSettings extends HTMLElement {$mappingPresets;$shortcutsPresets;updateLayout;saveMkbSettings;saveShortcutsSettings;static renderSettings() {let $container = document.createDocumentFragment();$container.updateLayout = MkbExtraSettings.updateLayout.bind($container), $container.saveMkbSettings = MkbExtraSettings.saveMkbSettings.bind($container), $container.saveShortcutsSettings = MkbExtraSettings.saveShortcutsSettings.bind($container);let $mappingPresets = BxSelectElement.create(CE("select", {autocomplete: "off",_on: {input: $container.saveMkbSettings}})), $shortcutsPresets = BxSelectElement.create(CE("select", {autocomplete: "off",_on: {input: $container.saveShortcutsSettings}}));return $container.append(...getGlobalPref("mkb.enabled") ? [createSettingRow(t("virtual-controller"), CE("div", {class: "bx-preset-row",_nearby: {orientation: "horizontal"}}, $mappingPresets, createButton({title: t("manage"),icon: BxIcon.MANAGE,style: 64 | 1 | 512,onClick: () => MkbMappingManagerDialog.getInstance().show({id: parseInt($container.$mappingPresets.value)})})), {multiLines: !0,onContextMenu: this.boundOnContextMenu,pref: "mkb.p1.preset.mappingId"}),createSettingRow(t("virtual-controller-slot"), this.settingsManager.getElement("mkb.p1.slot"), {onContextMenu: this.boundOnContextMenu,pref: "mkb.p1.slot"})] : [], createSettingRow(t("in-game-keyboard-shortcuts"), CE("div", {class: "bx-preset-row",_nearby: {orientation: "horizontal"}}, $shortcutsPresets, createButton({title: t("manage"),icon: BxIcon.MANAGE,style: 64 | 1 | 512,onClick: () => KeyboardShortcutsManagerDialog.getInstance().show({id: parseInt($container.$shortcutsPresets.value)})})), {multiLines: !0,onContextMenu: this.boundOnContextMenu,pref: "keyboardShortcuts.preset.inGameId"})), $container.$mappingPresets = $mappingPresets, $container.$shortcutsPresets = $shortcutsPresets, this.settingsManager.setElement("keyboardShortcuts.preset.inGameId", $shortcutsPresets), this.settingsManager.setElement("mkb.p1.preset.mappingId", $mappingPresets), $container.updateLayout(), this.onMountedCallbacks.push(() => {$container.updateLayout();}), $container;}static async updateLayout() {let mappingPresets = await MkbMappingPresetsTable.getInstance().getPresets();renderPresetsList(this.$mappingPresets, mappingPresets, getStreamPref("mkb.p1.preset.mappingId"));let shortcutsPresets = await KeyboardShortcutsTable.getInstance().getPresets();renderPresetsList(this.$shortcutsPresets, shortcutsPresets, getStreamPref("keyboardShortcuts.preset.inGameId"), { addOffValue: !0 });}static async saveMkbSettings() {let presetId = parseInt(this.$mappingPresets.value);setStreamPref("mkb.p1.preset.mappingId", presetId, "ui");}static async saveShortcutsSettings() {let presetId = parseInt(this.$shortcutsPresets.value);setStreamPref("keyboardShortcuts.preset.inGameId", presetId, "ui");}}
class SettingsDialog extends NavigationDialog {static instance;static getInstance = () => SettingsDialog.instance ?? (SettingsDialog.instance = new SettingsDialog);LOG_TAG = "SettingsNavigationDialog";$container;$tabs;$tabContents;$btnReload;$btnGlobalReload;$noteGlobalReload;$btnSuggestion;$streamSettingsSelection;renderFullSettings;boundOnContextMenu;suggestedSettings = {recommended: {},default: {},lowest: {},highest: {}};settingLabels = {};settingsManager;TAB_GLOBAL_ITEMS = [{group: "general",label: t("better-xcloud"),helpUrl: "https://better-xcloud.github.io/features/",items: [($parent) => {let PREF_LATEST_VERSION = getGlobalPref("version.latest"), topButtons = [];if (!SCRIPT_VERSION.includes("beta") && PREF_LATEST_VERSION && PREF_LATEST_VERSION != SCRIPT_VERSION) {let opts = {label: "🌟 " + t("new-version-available", { version: PREF_LATEST_VERSION }),style: 1 | 64 | 128};if (AppInterface && AppInterface.updateLatestScript) opts.onClick = (e) => AppInterface.updateLatestScript();else opts.url = "https://github.com/redphx/better-xcloud/releases/latest";topButtons.push(createButton(opts));}if (AppInterface) topButtons.push(createButton({label: t("app-settings"),icon: BxIcon.STREAM_SETTINGS,style: 128 | 64,onClick: (e) => {AppInterface.openAppSettings && AppInterface.openAppSettings(), this.hide();}}));else if (UserAgent.getDefault().toLowerCase().includes("android")) topButtons.push(createButton({label: "🔥 " + t("install-android"),style: 128 | 64,url: "https://better-xcloud.github.io/android"}));this.$btnGlobalReload = createButton({label: t("settings-reload"),classes: ["bx-settings-reload-button", "bx-gone"],style: 64 | 128,onClick: (e) => {this.reloadPage();}}), topButtons.push(this.$btnGlobalReload), this.$noteGlobalReload = CE("span", {class: "bx-settings-reload-note"}, t("settings-reload-note")), topButtons.push(this.$noteGlobalReload), this.$btnSuggestion = CE("div", {class: "bx-suggest-toggler bx-focusable",tabindex: 0}, CE("label", !1, t("suggest-settings")), CE("span", !1, "❯")), this.$btnSuggestion.addEventListener("click", SuggestionsSetting.renderSuggestions.bind(this)), topButtons.push(this.$btnSuggestion);let $div = CE("div", {class: "bx-top-buttons",_nearby: {orientation: "vertical"}}, ...topButtons);$parent.appendChild($div);},{pref: "bx.locale",multiLines: !0},"server.bypassRestriction","ui.controllerFriendly"]}, {group: "server",label: t("server"),items: [{pref: "server.region",multiLines: !0},{pref: "stream.locale",multiLines: !0},"server.ipv6.prefer"]}, {group: "stream",label: t("stream"),items: ["stream.video.resolution","stream.video.codecProfile","stream.video.maxBitrate","stream.video.preventResolutionDrops","audio.volume.booster.enabled","screenshot.applyFilters","audio.mic.onPlaying","game.fortnite.forceConsole","stream.video.combineAudio"]}, {requiredVariants: "full",group: "mkb",label: t("mouse-and-keyboard"),items: ["nativeMkb.mode",{pref: "nativeMkb.forcedGames",multiLines: !0,note: CE("a", { href: "https://github.com/redphx/better-xcloud/discussions/574", target: "_blank" }, t("unofficial-game-list"))},"mkb.enabled","mkb.cursor.hideIdle"],...!STATES.browser.capabilities.emulatedNativeMkb && (!STATES.userAgent.capabilities.mkb || !STATES.browser.capabilities.mkb) ? {unsupported: !0,unsupportedNote: CE("a", {href: "https://github.com/redphx/better-xcloud/issues/206#issuecomment-1920475657",target: "_blank"}, "⚠️ " + t("browser-unsupported-feature"))} : {}}, {requiredVariants: "full",group: "touch-control",label: t("touch-controller"),items: [{pref: "touchController.mode",note: CE("a", { href: "https://github.com/redphx/better-xcloud/discussions/241", target: "_blank" }, t("unofficial-game-list"))},"touchController.autoOff","touchController.opacity.default","touchController.style.standard","touchController.style.custom"],...!STATES.userAgent.capabilities.touch ? {unsupported: !0,unsupportedNote: "⚠️ " + t("device-unsupported-touch")} : {}}, {group: "ui",label: t("ui"),items: ["ui.layout","ui.theme","ui.imageQuality","ui.gameCard.waitTime.show","ui.controllerStatus.show","ui.streamMenu.simplify","ui.splashVideo.skip",!AppInterface && "ui.hideScrollbar","ui.systemMenu.hideHandle","ui.feedbackDialog.disabled","ui.reduceAnimations",{pref: "ui.hideSections",multiLines: !0},{pref: "block.features",multiLines: !0}]}, {requiredVariants: "full",group: "game-bar",label: t("game-bar"),items: ["gameBar.position"]}, {group: "loading-screen",label: t("loading-screen"),items: ["loadingScreen.gameArt.show","loadingScreen.waitTime.show","loadingScreen.rocket"]}, {group: "other",label: t("other"),items: ["block.tracking"]}, {group: "advanced",label: t("advanced"),items: [{pref: "userAgent.profile",multiLines: !0,onCreated: (setting, $control) => {let defaultUserAgent = window.navigator.orgUserAgent || window.navigator.userAgent, $inpCustomUserAgent = CE("input", {type: "text",placeholder: defaultUserAgent,autocomplete: "off",class: "bx-settings-custom-user-agent",tabindex: 0});$inpCustomUserAgent.addEventListener("input", (e) => {let profile = $control.value, custom = e.target.value.trim();UserAgent.updateStorage(profile, custom), this.onGlobalSettingChanged(e);}), $control.insertAdjacentElement("afterend", $inpCustomUserAgent), setNearby($inpCustomUserAgent.parentElement, {orientation: "vertical"});}}]}, {group: "footer",items: [($parent) => {try {let appVersion = document.querySelector("meta[name=gamepass-app-version]").content, appDate = new Date(document.querySelector("meta[name=gamepass-app-date]").content).toISOString().substring(0, 10);$parent.appendChild(CE("div", {class: "bx-settings-app-version"}, `xCloud website version ${appVersion} (${appDate})`));} catch (e) {}},($parent) => {$parent.appendChild(CE("a", {class: "bx-donation-link",href: "https://ko-fi.com/redphx",target: "_blank",tabindex: 0}, `❤️ ${t("support-better-xcloud")}`));},($parent) => {$parent.appendChild(createButton({label: t("clear-data"),style: 4 | 16 | 128 | 64,onClick: (e) => {if (confirm(t("clear-data-confirm"))) clearAllData();}}));},($parent) => {$parent.appendChild(CE("div", { class: "bx-debug-info" }, createButton({label: "Debug info",style: 8 | 128 | 64,onClick: (e) => {let $button = e.target.closest("button");if (!$button) return;let $pre = $button.nextElementSibling;if (!$pre) {let debugInfo = deepClone(BX_FLAGS.DeviceInfo);debugInfo.settings = JSON.parse(window.localStorage.getItem("BetterXcloud") || "{}"), $pre = CE("pre", {class: "bx-focusable bx-gone",tabindex: 0,_on: {click: async (e2) => {await copyToClipboard(e2.target.innerText);}}}, "```\n" + JSON.stringify(debugInfo, null, "  ") + "\n```"), $button.insertAdjacentElement("afterend", $pre);}$pre.classList.toggle("bx-gone"), $pre.scrollIntoView();}})));}]}];TAB_DISPLAY_ITEMS = [{requiredVariants: "full",group: "audio",label: t("audio"),helpUrl: "https://better-xcloud.github.io/ingame-features/#audio",items: [{pref: "audio.volume",params: {disabled: !getGlobalPref("audio.volume.booster.enabled")},onCreated: (setting, $elm) => {let $range = $elm.querySelector("input[type=range");BxEventBus.Stream.on("setting.changed", (payload) => {let { settingKey } = payload;if (settingKey === "audio.volume") $range.value = getStreamPref(settingKey).toString(), BxEvent.dispatch($range, "input", { ignoreOnChange: !0 });});}}]}, {group: "video",label: t("video"),helpUrl: "https://better-xcloud.github.io/ingame-features/#video",items: ["video.player.type","video.maxFps","video.player.powerPreference","video.processing","video.processing.mode","video.ratio","video.position","video.processing.sharpness","video.saturation","video.contrast","video.brightness"]}];TAB_CONTROLLER_ITEMS = [{group: "controller",label: t("controller"),helpUrl: "https://better-xcloud.github.io/ingame-features/#controller",items: ["localCoOp.enabled","controller.pollingRate",($parent) => {$parent.appendChild(ControllerExtraSettings.renderSettings.apply(this));}]},STATES.userAgent.capabilities.touch && {group: "touch-control",label: t("touch-controller"),items: [{label: t("layout"),content: CE("select", {disabled: !0}, CE("option", !1, t("default"))),onCreated: (setting, $elm) => {$elm.addEventListener("input", (e) => {TouchController.applyCustomLayout($elm.value, 1000);}), window.addEventListener(BxEvent.CUSTOM_TOUCH_LAYOUTS_LOADED, (e) => {let customLayouts = TouchController.getCustomLayouts();while ($elm.firstChild)$elm.removeChild($elm.firstChild);if ($elm.disabled = !customLayouts, !customLayouts) {$elm.appendChild(CE("option", { value: "" }, t("default"))), $elm.value = "", $elm.dispatchEvent(new Event("input"));return;}let $fragment = document.createDocumentFragment();for (let key in customLayouts.layouts) {let layout = customLayouts.layouts[key], name;if (layout.author) name = `${layout.name} (${layout.author})`;else name = layout.name;let $option = CE("option", { value: key }, name);$fragment.appendChild($option);}$elm.appendChild($fragment), $elm.value = customLayouts.default_layout;});}}]},STATES.browser.capabilities.deviceVibration && {group: "device",label: t("device"),items: [{pref: "deviceVibration.mode",multiLines: !0,unsupported: !STATES.browser.capabilities.deviceVibration}, {pref: "deviceVibration.intensity",unsupported: !STATES.browser.capabilities.deviceVibration}]}];TAB_MKB_ITEMS = [{requiredVariants: "full",group: "mkb",label: t("mouse-and-keyboard"),helpUrl: "https://better-xcloud.github.io/mouse-and-keyboard/",items: [($parent) => {$parent.appendChild(MkbExtraSettings.renderSettings.apply(this));}]},NativeMkbHandler.isAllowed() && {requiredVariants: "full",group: "native-mkb",label: t("native-mkb"),items: ["nativeMkb.scroll.sensitivityY","nativeMkb.scroll.sensitivityX"]}];TAB_STATS_ITEMS = [{group: "stats",label: t("stream-stats"),helpUrl: "https://better-xcloud.github.io/stream-stats/",items: ["stats.showWhenPlaying","stats.quickGlance.enabled","stats.items","stats.position","stats.textSize","stats.opacity.all","stats.opacity.background","stats.colors"]}];SETTINGS_UI = {global: {group: "global",icon: BxIcon.HOME,items: this.TAB_GLOBAL_ITEMS},stream: {group: "stream",icon: BxIcon.DISPLAY,items: this.TAB_DISPLAY_ITEMS},controller: {group: "controller",icon: BxIcon.CONTROLLER,items: this.TAB_CONTROLLER_ITEMS,requiredVariants: "full"},mkb: {group: "mkb",icon: BxIcon.NATIVE_MKB,items: this.TAB_MKB_ITEMS,requiredVariants: "full"},stats: {group: "stats",icon: BxIcon.STREAM_STATS,items: this.TAB_STATS_ITEMS}};constructor() {super();BxLogger.info(this.LOG_TAG, "constructor()"), this.boundOnContextMenu = this.onContextMenu.bind(this), this.settingsManager = SettingsManager.getInstance(), this.renderFullSettings = STATES.supportedRegion && STATES.isSignedIn, this.setupDialog(), this.onMountedCallbacks.push(() => {if (onChangeVideoPlayerType(), STATES.userAgent.capabilities.touch) BxEvent.dispatch(window, BxEvent.CUSTOM_TOUCH_LAYOUTS_LOADED);let $selectUserAgent = document.querySelector(`#bx_setting_${escapeCssSelector("userAgent.profile")}`);if ($selectUserAgent) $selectUserAgent.disabled = !0, BxEvent.dispatch($selectUserAgent, "input", {}), $selectUserAgent.disabled = !1;}), BxEventBus.Stream.on("gameSettings.switched", ({ id }) => {this.$tabContents.dataset.gameId = id.toString();});}getDialog() {return this;}getContent() {return this.$container;}onMounted() {super.onMounted();}isOverlayVisible() {return !STATES.isPlaying;}reloadPage() {this.$btnGlobalReload.disabled = !0, this.$btnGlobalReload.firstElementChild.textContent = t("settings-reloading"), this.hide(), FullscreenText.getInstance().show(t("settings-reloading")), window.location.reload();}isSupportedVariant(requiredVariants) {if (typeof requiredVariants > "u") return !0;return requiredVariants = typeof requiredVariants === "string" ? [requiredVariants] : requiredVariants, requiredVariants.includes(SCRIPT_VARIANT);}onTabClicked = (e) => {let $svg = e.target.closest("svg"), $child, children = Array.from(this.$tabContents.children);for ($child of children)if ($child.dataset.tabGroup === $svg.dataset.group) $child.classList.remove("bx-gone"), calculateSelectBoxes($child);else if ($child.dataset.tabGroup) $child.classList.add("bx-gone");this.$streamSettingsSelection.classList.toggle("bx-gone", $svg.dataset.group === "global");for (let $child2 of Array.from(this.$tabs.children))$child2.classList.remove("bx-active");$svg.classList.add("bx-active");};renderTab(settingTab) {let $svg = createSvgIcon(settingTab.icon);return $svg.dataset.group = settingTab.group, $svg.tabIndex = 0, $svg.addEventListener("click", this.onTabClicked), $svg;}onGlobalSettingChanged = (e) => {PatcherCache.getInstance().clear(), this.$btnReload.classList.add("bx-danger"), this.$noteGlobalReload.classList.add("bx-gone"), this.$btnGlobalReload.classList.remove("bx-gone"), this.$btnGlobalReload.classList.add("bx-danger");};onContextMenu(e) {e.preventDefault();let $elm = e.target;$elm instanceof HTMLElement && this.resetHighlightedSetting($elm);}renderServerSetting(setting) {let selectedValue = getGlobalPref("server.region"), continents = {"america-north": {label: t("continent-north-america")},"america-south": {label: t("continent-south-america")},asia: {label: t("continent-asia")},australia: {label: t("continent-australia")},europe: {label: t("continent-europe")},other: {label: t("other")}}, $control = CE("select", {id: `bx_setting_${escapeCssSelector(setting.pref)}`,tabindex: 0});$control.name = $control.id, $control.addEventListener("input", (e) => {setGlobalPref(setting.pref, e.target.value, "ui"), this.onGlobalSettingChanged(e);}), setting.options = {};for (let regionName in STATES.serverRegions) {let region = STATES.serverRegions[regionName], value = regionName, label = `${region.shortName} - ${region.displayName ?? regionName}`;if (region.isDefault) {if (label += ` (${t("default")})`, value = "default", selectedValue === regionName) selectedValue = "default";}setting.options[value] = label;let $option = CE("option", { value }, label), continent = continents[region.contintent];if (!continent.children) continent.children = [];continent.children.push($option);}let fragment = document.createDocumentFragment(), key;for (key in continents) {let continent = continents[key];if (!continent.children) continue;fragment.appendChild(CE("optgroup", {label: continent.label}, ...continent.children));}return $control.appendChild(fragment), $control.disabled = Object.keys(STATES.serverRegions).length === 0, $control.value = selectedValue, $control;}renderSettingRow(settingTab, $tabContent, settingTabContent, setting) {if (typeof setting === "string") setting = {pref: setting};let pref = setting.pref, $control;if (setting.content) if (typeof setting.content === "function") $control = setting.content.apply(this);else $control = setting.content;else if (!setting.unsupported) {if (pref === "server.region") $control = this.renderServerSetting(setting);else if (pref === "bx.locale") $control = SettingElement.fromPref(pref, async (e) => {let newLocale = e.target.value;if (getGlobalPref("ui.controllerFriendly")) {let timeoutId = e.target.timeoutId;timeoutId && window.clearTimeout(timeoutId), e.target.timeoutId = window.setTimeout(() => {Translations.refreshLocale(newLocale), Translations.updateTranslations();}, 500);} else Translations.refreshLocale(newLocale), Translations.updateTranslations();this.onGlobalSettingChanged(e);});else if (pref === "userAgent.profile") $control = SettingElement.fromPref("userAgent.profile", (e) => {let value = e.target.value, isCustom = value === "custom", userAgent2 = UserAgent.get(value);UserAgent.updateStorage(value);let $inp = $control.nextElementSibling;$inp.value = userAgent2, $inp.readOnly = !isCustom, $inp.disabled = !isCustom, !e.target.disabled && this.onGlobalSettingChanged(e);});else if ($control = this.settingsManager.getElement(pref, setting.params), settingTab.group === "global") $control.addEventListener("input", this.onGlobalSettingChanged);if ($control instanceof HTMLSelectElement) $control = BxSelectElement.create($control);}let prefDefinition = null;if (pref) prefDefinition = getPrefInfo(pref).definition;if (prefDefinition && !this.isSupportedVariant(prefDefinition.requiredVariants)) return;let label = prefDefinition?.label || setting.label || "", note = prefDefinition?.note || setting.note, unsupportedNote = prefDefinition?.unsupportedNote || setting.unsupportedNote, experimental = prefDefinition?.experimental || setting.experimental;if (typeof note === "function") note = note();if (typeof unsupportedNote === "function") unsupportedNote = unsupportedNote();if (settingTabContent.label && setting.pref) {if (prefDefinition?.suggest) typeof prefDefinition.suggest.lowest < "u" && (this.suggestedSettings.lowest[setting.pref] = prefDefinition.suggest.lowest), typeof prefDefinition.suggest.highest < "u" && (this.suggestedSettings.highest[setting.pref] = prefDefinition.suggest.highest);}if (experimental) if (label = "🧪 " + label, !note) note = t("experimental");else note = `${t("experimental")}: ${note}`;let $note;if (unsupportedNote) $note = CE("div", { class: "bx-settings-dialog-note" }, unsupportedNote);else if (note) $note = CE("div", { class: "bx-settings-dialog-note" }, note);let $row = createSettingRow(label, !prefDefinition?.unsupported && $control, {$note,multiLines: setting.multiLines,icon: prefDefinition?.labelIcon,onContextMenu: this.boundOnContextMenu,pref});if (pref) $row.htmlFor = `bx_setting_${escapeCssSelector(pref)}`;if ($row.dataset.type = settingTabContent.group, !STATES.supportedRegion && setting.pref === "server.bypassRestriction") $row.classList.add("bx-settings-important-row");$tabContent.appendChild($row), !prefDefinition?.unsupported && setting.onCreated && setting.onCreated(setting, $control);}renderSettingsSection(settingTab, sections) {let $tabContent = CE("div", {class: "bx-gone",_dataset: {tabGroup: settingTab.group}});for (let section of sections) {if (!section) continue;if (section instanceof HTMLElement) {$tabContent.appendChild(section);continue;}if (!this.isSupportedVariant(section.requiredVariants)) continue;if (!this.renderFullSettings && settingTab.group === "global" && section.group !== "general" && section.group !== "footer" && section.group !== "advanced") continue;let label = section.label;if (label === t("better-xcloud")) {if (label += " " + SCRIPT_VERSION, SCRIPT_VARIANT === "lite") label += " (Lite)";label = createButton({label,url: "https://github.com/redphx/better-xcloud/releases",style: 4096 | 16 | 64});}if (label) {let $title = CE("h2", {_nearby: {orientation: "horizontal"}}, CE("span", !1, label), section.helpUrl && createButton({icon: BxIcon.QUESTION,style: 8 | 64,url: section.helpUrl,title: t("help")}));$tabContent.appendChild($title);}if (section.unsupportedNote) {let $note = CE("b", { class: "bx-note-unsupported" }, section.unsupportedNote);$tabContent.appendChild($note);}if (section.unsupported) continue;if (section.content) {$tabContent.appendChild(section.content);continue;}section.items = section.items || [];for (let setting of section.items) {if (setting === !1) continue;if (typeof setting === "function") {setting.apply(this, [$tabContent]);continue;}this.renderSettingRow(settingTab, $tabContent, section, setting);}}return $tabContent;}setupDialog() {let $tabs, $tabContents, $container = CE("div", {class: "bx-settings-dialog",_nearby: {orientation: "horizontal"}}, CE("div", {class: "bx-settings-tabs-container",_nearby: {orientation: "vertical",focus: () => {return this.dialogManager.focus($tabs);},loop: (direction) => {if (direction === 1 || direction === 3) return this.focusVisibleTab(direction === 1 ? "last" : "first"), !0;return !1;}}}, $tabs = CE("div", {class: "bx-settings-tabs bx-hide-scroll-bar",_nearby: {focus: () => this.focusActiveTab()}}), CE("div", !1, this.$btnReload = createButton({icon: BxIcon.REFRESH,style: 64 | 32,onClick: (e) => {this.reloadPage();}}), createButton({icon: BxIcon.CLOSE,style: 64 | 32,onClick: (e) => {this.dialogManager.hide();}}))), CE("div", {class: "bx-settings-tab-contents",_nearby: {orientation: "vertical",loop: (direction) => {if (direction === 1 || direction === 3) return this.focusVisibleSetting(direction === 1 ? "last" : "first"), !0;return !1;}}}, this.$streamSettingsSelection = SettingsManager.getInstance().getStreamSettingsSelection(), $tabContents = CE("div", {class: "bx-settings-tab-content",_nearby: {orientation: "vertical",focus: () => this.jumpToSettingGroup("next")}})));this.$container = $container, this.$tabs = $tabs, this.$tabContents = $tabContents, $container.addEventListener("click", (e) => {if (e.target === $container) e.preventDefault(), e.stopPropagation(), this.hide();});let settingTabGroup;for (settingTabGroup in this.SETTINGS_UI) {let settingTab = this.SETTINGS_UI[settingTabGroup];if (!settingTab) continue;if (!this.isSupportedVariant(settingTab.requiredVariants)) continue;if (settingTab.group !== "global" && !this.renderFullSettings) continue;let $svg = this.renderTab(settingTab);$tabs.appendChild($svg);let $tabContent = this.renderSettingsSection.call(this, settingTab, settingTab.items);$tabContents.appendChild($tabContent);}$tabs.firstElementChild.dispatchEvent(new Event("click"));}focusTab(tabId) {let $tab = this.$container.querySelector(`.bx-settings-tabs svg[data-group=${tabId}]`);$tab && $tab.dispatchEvent(new Event("click"));}focusIfNeeded() {this.jumpToSettingGroup("next");}focusActiveTab() {let $currentTab = this.$tabs.querySelector(".bx-active");return $currentTab && $currentTab.focus(), !0;}focusVisibleSetting(type = "first") {let controls = Array.from(this.$tabContents.querySelectorAll("div[data-tab-group]:not(.bx-gone) > *"));if (!controls.length) return !1;if (type === "last") controls.reverse();for (let $control of controls) {if (!($control instanceof HTMLElement)) continue;let $focusable = this.dialogManager.findFocusableElement($control);if ($focusable) {if (this.dialogManager.focus($focusable)) return !0;}}return !1;}focusVisibleTab(type = "first") {let tabs = Array.from(this.$tabs.querySelectorAll("svg:not(.bx-gone)"));if (!tabs.length) return !1;if (type === "last") tabs.reverse();for (let $tab of tabs)if (this.dialogManager.focus($tab)) return !0;return !1;}jumpToSettingGroup(direction) {let $tabContent = this.$tabContents.querySelector("div[data-tab-group]:not(.bx-gone)");if (!$tabContent) return !1;let $header, $focusing = document.activeElement;if (!$focusing || !$tabContent.contains($focusing)) $header = $tabContent.querySelector("h2");else {let $parent = $focusing.closest("[data-tab-group] > *"), siblingProperty = direction === "next" ? "nextSibling" : "previousSibling", $tmp = $parent, times = 0;while (!0) {if (!$tmp) break;if ($tmp.tagName === "H2") {if ($header = $tmp, !$tmp.nextElementSibling?.classList.contains("bx-note-unsupported")) {if (++times, direction === "next" || times >= 2) break;}}$tmp = $tmp[siblingProperty];}}let $target;if ($header) $target = this.dialogManager.findNextTarget($header, 3, !1);if ($target) return this.dialogManager.focus($target);return !1;}resetHighlightedSetting($elm) {let targetGameId = SettingsManager.getInstance().getTargetGameId();if (targetGameId < 0) return;if (!$elm) $elm = document.activeElement instanceof HTMLElement ? document.activeElement : void 0;let $row = $elm?.closest("div[data-tab-group] > .bx-settings-row");if (!$row) return;let pref = $row.prefKey;if (!pref) alert("Pref not found: " + $row.id);if (!isStreamPref(pref)) return;let deleted = STORAGE.Stream.deleteSettingByGame(targetGameId, pref);if (deleted) BxEventBus.Stream.emit("setting.changed", {storageKey: `${"BetterXcloud.Stream"}.${targetGameId}`,settingKey: pref});return deleted;}handleKeyPress(key) {let handled = !0;switch (key) {case "Tab":this.focusActiveTab();break;case "Home":this.focusVisibleSetting("first");break;case "End":this.focusVisibleSetting("last");break;case "PageUp":this.jumpToSettingGroup("previous");break;case "PageDown":this.jumpToSettingGroup("next");break;case "KeyQ":this.resetHighlightedSetting();break;default:handled = !1;break;}return handled;}handleGamepad(button) {let handled = !0;switch (button) {case 1:let $focusing = document.activeElement;if ($focusing && this.$tabs.contains($focusing)) this.hide();else this.focusActiveTab();break;case 4:case 5:this.focusActiveTab();break;case 6:this.jumpToSettingGroup("previous");break;case 7:this.jumpToSettingGroup("next");break;case 2:this.resetHighlightedSetting();break;default:handled = !1;break;}return handled;}}
class ScreenshotManager {static instance;static getInstance = () => ScreenshotManager.instance ?? (ScreenshotManager.instance = new ScreenshotManager);LOG_TAG = "ScreenshotManager";$download;$canvas;canvasContext;constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.$download = CE("a"), this.$canvas = CE("canvas", { class: "bx-gone" }), this.canvasContext = this.$canvas.getContext("2d", {alpha: !1,willReadFrequently: !1});}updateCanvasSize(width, height) {this.$canvas.width = width, this.$canvas.height = height;}updateCanvasFilters(filters) {this.canvasContext.filter = filters;}onAnimationEnd(e) {e.target.classList.remove("bx-taking-screenshot");}takeScreenshot(callback) {let currentStream = STATES.currentStream, streamPlayerManager = currentStream.streamPlayerManager, $canvas = this.$canvas;if (!streamPlayerManager || !$canvas) return;let $player;if (getGlobalPref("screenshot.applyFilters")) $player = streamPlayerManager.getPlayerElement();else $player = streamPlayerManager.getPlayerElement("video");if (!$player || !$player.isConnected) return;let canvasContext = this.canvasContext;if ($player instanceof HTMLCanvasElement) streamPlayerManager.getCanvasPlayer()?.updateFrame();canvasContext.drawImage($player, 0, 0);let $gameStream = $player.closest("#game-stream");if ($gameStream) $gameStream.addEventListener("animationend", this.onAnimationEnd, { once: !0 }), $gameStream.classList.add("bx-taking-screenshot");if (AppInterface) {let data = $canvas.toDataURL("image/png").split(";base64,")[1];AppInterface.saveScreenshot(currentStream.titleSlug, data), canvasContext.clearRect(0, 0, $canvas.width, $canvas.height), callback && callback();return;}$canvas.toBlob((blob) => {if (!blob) return;let now = +new Date, $download = this.$download;$download.download = `${currentStream.titleSlug}-${now}.png`, $download.href = URL.createObjectURL(blob), $download.click(), URL.revokeObjectURL($download.href), $download.href = "", $download.download = "", canvasContext.clearRect(0, 0, $canvas.width, $canvas.height), callback && callback();}, "image/png");}}
class RendererShortcut {static toggleVisibility() {let $mediaContainer = document.querySelector('#game-stream div[data-testid="media-container"]');if (!$mediaContainer) {BxEventBus.Stream.emit("video.visibility.changed", { isVisible: !0 });return;}$mediaContainer.classList.toggle("bx-gone");let isVisible = !$mediaContainer.classList.contains("bx-gone");limitVideoPlayerFps(isVisible ? getStreamPref("video.maxFps") : 0), BxEventBus.Stream.emit("video.visibility.changed", { isVisible });}}
class TrueAchievements {static instance;static getInstance = () => TrueAchievements.instance ?? (TrueAchievements.instance = new TrueAchievements);LOG_TAG = "TrueAchievements";$link;$button;$hiddenLink;constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.$link = createButton({label: t("true-achievements"),url: "#",icon: BxIcon.TRUE_ACHIEVEMENTS,style: 64 | 8 | 128 | 8192,onClick: this.onClick}), this.$button = createButton({label: t("true-achievements"),title: t("true-achievements"),icon: BxIcon.TRUE_ACHIEVEMENTS,style: 64,onClick: this.onClick}), this.$hiddenLink = CE("a", {target: "_blank"});}onClick = (e) => {e.preventDefault(), window.BX_EXPOSED.dialogRoutes?.closeAll();let dataset = this.$link.dataset;this.open(!0, dataset.xboxTitleId, dataset.id);};updateIds(xboxTitleId, id) {let $link = this.$link, $button = this.$button;if (clearDataSet($link), clearDataSet($button), xboxTitleId) $link.dataset.xboxTitleId = xboxTitleId, $button.dataset.xboxTitleId = xboxTitleId;if (id) $link.dataset.id = id, $button.dataset.id = id;}injectAchievementsProgress($elm) {if (SCRIPT_VARIANT !== "full") return;let $parent = $elm.parentElement, $div = CE("div", {class: "bx-guide-home-achievements-progress"}, $elm), xboxTitleId;try {let $container = $parent.closest("div[class*=AchievementsPreview-module__container]");if ($container) xboxTitleId = getReactProps($container).children.props.data.data.xboxTitleId;} catch (e) {}if (!xboxTitleId) xboxTitleId = this.getStreamXboxTitleId();if (typeof xboxTitleId < "u") xboxTitleId = xboxTitleId.toString();if (this.updateIds(xboxTitleId), document.body.dataset.mediaType === "tv") $div.appendChild(this.$link);else $div.appendChild(this.$button);$parent.appendChild($div);}injectAchievementDetailPage($parent) {if (SCRIPT_VARIANT !== "full") return;let props = getReactProps($parent);if (!props) return;try {let achievementList = props.children.props.data.data, $header = $parent.querySelector("div[class*=AchievementDetailHeader]"), achievementName = getReactProps($header).children[0].props.achievementName, id, xboxTitleId;for (let achiev of achievementList)if (achiev.name === achievementName) {id = achiev.id, xboxTitleId = achiev.title.id;break;}if (id) this.updateIds(xboxTitleId, id), $parent.appendChild(this.$link);} catch (e) {}}getStreamXboxTitleId() {return STATES.currentStream.xboxTitleId || STATES.currentStream.titleInfo?.details.xboxTitleId;}open(override, xboxTitleId, id) {if (!xboxTitleId || xboxTitleId === "undefined") xboxTitleId = this.getStreamXboxTitleId();if (AppInterface?.openTrueAchievementsLink) {AppInterface.openTrueAchievementsLink(override, xboxTitleId?.toString(), id?.toString());return;}let url = "https://www.trueachievements.com";if (xboxTitleId) {if (url += `/deeplink/${xboxTitleId}`, id) url += `/${id}`;}this.$hiddenLink.href = url, this.$hiddenLink.click();}}
class VirtualControllerShortcut {static pressXboxButton() {let streamSession = window.BX_EXPOSED.streamSession;if (!streamSession) return;let released = generateVirtualControllerMapping(0), pressed = generateVirtualControllerMapping(0, {Nexus: 1,VirtualPhysicality: 1024});streamSession.onVirtualGamepadInput("systemMenu", performance.now(), [pressed]), setTimeout(() => {streamSession.onVirtualGamepadInput("systemMenu", performance.now(), [released]);}, 100);}}
class ShortcutHandler {static runAction(action) {switch (action) {case "bx.settings.show":SettingsDialog.getInstance().show();break;case "stream.screenshot.capture":ScreenshotManager.getInstance().takeScreenshot();break;case "stream.video.toggle":RendererShortcut.toggleVisibility();break;case "stream.stats.toggle":StreamStats.getInstance().toggle();break;case "stream.microphone.toggle":MicrophoneShortcut.toggle();break;case "stream.menu.show":StreamUiShortcut.showHideStreamMenu();break;case "stream.sound.toggle":SoundShortcut.muteUnmute();break;case "stream.volume.inc":SoundShortcut.adjustGainNodeVolume(10);break;case "stream.volume.dec":SoundShortcut.adjustGainNodeVolume(-10);break;case "device.brightness.inc":case "device.brightness.dec":case "device.sound.toggle":case "device.volume.inc":case "device.volume.dec":AppInterface && AppInterface.runShortcut && AppInterface.runShortcut(action);break;case "mkb.toggle":if (STATES.currentStream.titleInfo?.details.hasMkbSupport) NativeMkbHandler.getInstance()?.toggle();else EmulatedMkbHandler.getInstance()?.toggle();break;case "ta.open":TrueAchievements.getInstance().open(!1);break;case "controller.xbox.press":VirtualControllerShortcut.pressXboxButton();break;}}}
class ControllerShortcut {static buttonsCache = {};static buttonsStatus = {};static reset(index) {ControllerShortcut.buttonsCache[index] = [], ControllerShortcut.buttonsStatus[index] = [];}static handle(gamepad) {let controllerSettings = window.BX_STREAM_SETTINGS.controllers[gamepad.id];if (!controllerSettings) return !1;let actions = controllerSettings.shortcuts;if (!actions) return !1;let gamepadIndex = gamepad.index;ControllerShortcut.buttonsCache[gamepadIndex] = ControllerShortcut.buttonsStatus[gamepadIndex].slice(0), ControllerShortcut.buttonsStatus[gamepadIndex] = [];let pressed = [], otherButtonPressed = !1, entries = gamepad.buttons.entries(), index, button;for ([index, button] of entries)if (button.pressed && index !== 16) {if (otherButtonPressed = !0, pressed[index] = !0, actions[index] && !ControllerShortcut.buttonsCache[gamepadIndex][index]) {let idx = index;setTimeout(() => ShortcutHandler.runAction(actions[idx]), 0);}}return ControllerShortcut.buttonsStatus[gamepadIndex] = pressed, otherButtonPressed;}}
var FeatureGates = {PwaPrompt: !1,EnableWifiWarnings: !1,EnableUpdateRequiredPage: !1,ShowForcedUpdateScreen: !1,EnableTakControlResizing: !0,EnableLazyLoadedHome: !1,EnableRemotePlay: !getGlobalPref("block.features").includes("remote-play"),EnableConsoles: !getGlobalPref("block.features").includes("remote-play")}, nativeMkbMode = getGlobalPref("nativeMkb.mode");
if (nativeMkbMode !== "default") FeatureGates.EnableMouseAndKeyboard = nativeMkbMode === "on";
var blockFeatures = getGlobalPref("block.features");
if (blockFeatures.includes("chat")) FeatureGates.EnableGuideChatTab = !1;
if (blockFeatures.includes("friends")) FeatureGates.EnableFriendsAndFollowers = !1;
if (BX_FLAGS.FeatureGates) FeatureGates = Object.assign(BX_FLAGS.FeatureGates, FeatureGates);
class LocalCoOpManager {static instance;static getInstance = () => LocalCoOpManager.instance ?? (LocalCoOpManager.instance = new LocalCoOpManager);supportedIds;constructor() {BxEventBus.Script.once("list.localCoOp.updated", (e) => {this.supportedIds = e.ids;}), this.supportedIds = GhPagesUtils.getLocalCoOpList(), console.log("this.supportedIds", this.supportedIds);}isSupported(productId) {return this.supportedIds.has(productId);}}
var BxExposed = {getTitleInfo: () => STATES.currentStream.titleInfo,modifyPreloadedState: (state) => {let LOG_TAG3 = "PreloadState";try {state.appContext.requestInfo.userAgent = window.navigator.userAgent;} catch (e) {BxLogger.error(LOG_TAG3, e);}try {for (let exp in FeatureGates)state.experiments.overrideFeatureGates[exp.toLocaleLowerCase()] = FeatureGates[exp];BxLogger.info("state.experiments", state.experiments);} catch (e) {BxLogger.error(LOG_TAG3, e);}try {let sigls = state.xcloud.sigls;if (STATES.userAgent.capabilities.touch) {let customList = TouchController.getCustomList(), siglId = "ce573635-7c18-4d0c-9d68-90b932393470";if (siglId in sigls) {let allGames = sigls[siglId].data.products;customList = customList.filter((id) => allGames.includes(id)), sigls["9c86f07a-f3e8-45ad-82a0-a1f759597059"]?.data.products.push(...customList);} else BxLogger.warning(LOG_TAG3, "Sigl not found: " + siglId);}} catch (e) {BxLogger.error(LOG_TAG3, e);}try {let sigls = state.xcloud.sigls;if (BX_FLAGS.ForceNativeMkbTitles) sigls["8fa264dd-124f-4af3-97e8-596fcdf4b486"]?.data.products.push(...BX_FLAGS.ForceNativeMkbTitles);} catch (e) {BxLogger.error(LOG_TAG3, e);}try {state.uhf.headerMode = "Off", state.uhf.footerMode = "Off";} catch (e) {BxLogger.error(LOG_TAG3, e);}try {let xCloud = state.xcloud.authentication.authStatusByStrategy.XCloud;if (xCloud.type === 3 && xCloud.error.type === "UnsupportedMarketError") window.stop(), window.location.href = "https://play.xbox.com/";} catch (e) {BxLogger.error(LOG_TAG3, e);}return state;},modifyTitleInfo: function(titleInfo) {titleInfo = deepClone(titleInfo);let supportedInputTypes = titleInfo.details.supportedInputTypes;if (BX_FLAGS.ForceNativeMkbTitles?.includes(titleInfo.details.productId)) supportedInputTypes.push("MKB");if (getGlobalPref("nativeMkb.mode") === "off") supportedInputTypes = supportedInputTypes.filter((i) => i !== "MKB");if (titleInfo.details.hasMkbSupport = supportedInputTypes.includes("MKB"), STATES.userAgent.capabilities.touch) {let touchControllerAvailability = getGlobalPref("touchController.mode");if (touchControllerAvailability !== "off" && getGlobalPref("touchController.autoOff")) {let gamepads = window.navigator.getGamepads(), gamepadFound = !1;for (let gamepad of gamepads)if (gamepad && gamepad.connected) {gamepadFound = !0;break;}gamepadFound && (touchControllerAvailability = "off");}if (touchControllerAvailability === "off") supportedInputTypes = supportedInputTypes.filter((i) => i !== "CustomTouchOverlay" && i !== "GenericTouch"), titleInfo.details.supportedTabs = [];if (titleInfo.details.hasNativeTouchSupport = supportedInputTypes.includes("NativeTouch"), titleInfo.details.hasTouchSupport = titleInfo.details.hasNativeTouchSupport || supportedInputTypes.includes("CustomTouchOverlay") || supportedInputTypes.includes("GenericTouch"), !titleInfo.details.hasTouchSupport && touchControllerAvailability === "all") titleInfo.details.hasFakeTouchSupport = !0, supportedInputTypes.push("GenericTouch");if (titleInfo.titleId === "FORZAHORIZON6") titleInfo.details.supportedTabs = [], titleInfo.details.hasTouchSupport = !1, supportedInputTypes = ["Controller"];}return titleInfo.details.supportedInputTypes = supportedInputTypes, STATES.currentStream.titleInfo = titleInfo, BxEventBus.Script.emit("titleInfo.ready", {}), titleInfo;},setupGainNode: ($media, audioStream) => {if ($media instanceof HTMLAudioElement) $media.muted = !0, $media.addEventListener("playing", (e) => {$media.muted = !0, $media.pause();});else $media.muted = !0, $media.addEventListener("playing", (e) => {$media.muted = !0;});try {let audioCtx = STATES.currentStream.audioContext, source = audioCtx.createMediaStreamSource(audioStream), gainNode = audioCtx.createGain();source.connect(gainNode).connect(audioCtx.destination);} catch (e) {BxLogger.error("setupGainNode", e), STATES.currentStream.audioGainNode = null;}},handleControllerShortcut: ControllerShortcut.handle,resetControllerShortcut: ControllerShortcut.reset,overrideSettings: {Tv_settings: {hasCompletedOnboarding: !0}},disableGamepadPolling: !1,backButtonPressed: () => {let navigationDialogManager = NavigationDialogManager.getInstance();if (navigationDialogManager.isShowing()) return navigationDialogManager.hide(), !0;let dict = {bubbles: !0,cancelable: !0,key: "XF86Back",code: "XF86Back",keyCode: 4,which: 4};return document.body.dispatchEvent(new KeyboardEvent("keydown", dict)), document.body.dispatchEvent(new KeyboardEvent("keyup", dict)), !1;},GameSlugRegexes: [/[;,/?:@&=+_`~$%#^*()!^™\xae\xa9]/g,/ {2,}/g,/ /g],toggleLocalCoOp(enable) {},beforePageLoad: (page) => {BxLogger.info("beforePageLoad", page), Patcher.patchPage(page);},localCoOpManager: LocalCoOpManager.getInstance(),reactCreateElement: function(...args) {},reactUseEffect: function(...args) {},createReactLocalCoOpIcon: (attrs) => {let reactCE = window.BX_EXPOSED.reactCreateElement;return reactCE("svg", { xmlns: "http://www.w3.org/2000/svg", width: "1em", height: "1em", viewBox: "0 0 32 32", "fill-rule": "evenodd", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, reactCE("g", null, reactCE("path", { d: "M24.272 11.165h-3.294l-3.14 3.564c-.391.391-.922.611-1.476.611a2.1 2.1 0 0 1-2.087-2.088 2.09 2.09 0 0 1 .031-.362l1.22-6.274a3.89 3.89 0 0 1 3.81-3.206h6.57c1.834 0 3.439 1.573 3.833 3.295l1.205 6.185a2.09 2.09 0 0 1 .031.362 2.1 2.1 0 0 1-2.087 2.088c-.554 0-1.085-.22-1.476-.611l-3.14-3.564", fill: "none", stroke: "#fff", "stroke-width": "2" }), reactCE("circle", { cx: "22.625", cy: "5.874", r: ".879" }), reactCE("path", { d: "M11.022 24.415H7.728l-3.14 3.564c-.391.391-.922.611-1.476.611a2.1 2.1 0 0 1-2.087-2.088 2.09 2.09 0 0 1 .031-.362l1.22-6.274a3.89 3.89 0 0 1 3.81-3.206h6.57c1.834 0 3.439 1.573 3.833 3.295l1.205 6.185a2.09 2.09 0 0 1 .031.362 2.1 2.1 0 0 1-2.087 2.088c-.554 0-1.085-.22-1.476-.611l-3.14-3.564", fill: "none", stroke: "#fff", "stroke-width": "2" }), reactCE("circle", { cx: "9.375", cy: "19.124", r: ".879" })));},hasCustomTouchControl: TouchController.hasCustomControl,hasCustomNativeMkb: (productId) => {return BX_FLAGS.ForceNativeMkbTitles?.includes(productId);}};
class XhomeInterceptor {static consoleAddrs = {};static async handleLogin(request) {try {let obj = await request.clone().json();obj.offeringId = "xhome", request = new Request("https://xhome.gssv-play-prod.xboxlive.com/v2/login/user", {method: "POST",body: JSON.stringify(obj),headers: {"Content-Type": "application/json"}});} catch (e) {alert(e), console.log(e);}return NATIVE_FETCH(request);}static async handleConfiguration(request) {BxEventBus.Stream.emit("state.starting", {});let response = await NATIVE_FETCH(request), obj = await response.clone().json(), serverDetails = obj.serverDetails, pairs = [["ipAddress", "port"],["ipV4Address", "ipV4Port"],["ipV6Address", "ipV6Port"]];XhomeInterceptor.consoleAddrs = {};for (let pair of pairs) {let [keyAddr, keyPort] = pair;if (keyAddr && keyPort && serverDetails[keyAddr]) {let port = serverDetails[keyPort], ports = new Set;port && ports.add(port), ports.add(9002), XhomeInterceptor.consoleAddrs[serverDetails[keyAddr]] = Array.from(ports);}}return response.json = () => Promise.resolve(obj), response.text = () => Promise.resolve(JSON.stringify(obj)), response;}static async handleInputConfigs(request, opts) {let response = await NATIVE_FETCH(request);if (getGlobalPref("touchController.mode") !== "all") return response;let obj = await response.clone().json(), xboxTitleId = JSON.parse(opts.body).titleIds[0];TouchController.setXboxTitleId(xboxTitleId);let inputConfigs = obj[0], hasTouchSupport = inputConfigs.supportedTabs.length > 0;if (!hasTouchSupport) {let supportedInputTypes = inputConfigs.supportedInputTypes;hasTouchSupport = supportedInputTypes.includes("NativeTouch") || supportedInputTypes.includes("CustomTouchOverlay");}if (hasTouchSupport) TouchController.disable(), BxEvent.dispatch(window, BxEvent.CUSTOM_TOUCH_LAYOUTS_LOADED, {data: null});else TouchController.enable(), TouchController.requestCustomLayouts();return response.json = () => Promise.resolve(obj), response.text = () => Promise.resolve(JSON.stringify(obj)), response;}static async handleTitles(request) {let clone = request.clone(), headers = {};for (let pair of clone.headers.entries())headers[pair[0]] = pair[1];let index = request.url.indexOf(".xboxlive.com");return request = new Request("https://wus.core.gssv-play-prod" + request.url.substring(index), {method: clone.method,body: await clone.text(),headers}), NATIVE_FETCH(request);}static async handlePlay(request) {BxEventBus.Stream.emit("state.loading", {});let body = await request.clone().json(), newRequest = new Request(request, {body: JSON.stringify(body)});return NATIVE_FETCH(newRequest);}static async handle(request) {TouchController.disable();let clone = request.clone(), headers = {};for (let pair of clone.headers.entries())headers[pair[0]] = pair[1];let osName = getOsNameFromResolution(getGlobalPref("xhome.video.resolution"));headers["x-ms-device-info"] = JSON.stringify(generateMsDeviceInfo(osName));let opts = {method: clone.method,headers};if (clone.method === "POST") opts.body = await clone.text();let url = request.url;if (request = new Request(url, opts), url.includes("/configuration")) return XhomeInterceptor.handleConfiguration(request);else if (url.endsWith("/sessions/home/play")) return XhomeInterceptor.handlePlay(request);else if (url.includes("inputconfigs")) return XhomeInterceptor.handleInputConfigs(request, opts);else if (url.includes("/login/user")) return XhomeInterceptor.handleLogin(request);else if (url.endsWith("/titles")) return XhomeInterceptor.handleTitles(request);else if (url && url.endsWith("/ice") && url.includes("/sessions/") && request.method === "GET") return patchIceCandidates(request, XhomeInterceptor.consoleAddrs);return await NATIVE_FETCH(request);}}
function getPreferredServerRegion(shortName = !1) {let preferredRegion = getGlobalPref("server.region"), serverRegions = STATES.serverRegions;if (preferredRegion in serverRegions) if (shortName && serverRegions[preferredRegion].shortName) return serverRegions[preferredRegion].shortName;else return preferredRegion;for (let regionName in serverRegions) {let region = serverRegions[regionName];if (!region.isDefault) continue;if (shortName && region.shortName) return region.shortName;else return regionName;}return null;}
class LoadingScreen {static $bgStyle;static $waitTimeBox;static waitTimeInterval = null;static orgWebTitle;static secondsToString(seconds) {let m = Math.floor(seconds / 60), s = Math.floor(seconds % 60), mDisplay = m > 0 ? `${m}m` : "", sDisplay = `${s}s`.padStart(s >= 0 ? 3 : 4, "0");return mDisplay + sDisplay;}static setup() {let titleInfo = STATES.currentStream.titleInfo;if (!titleInfo) return;if (!LoadingScreen.$bgStyle) {let $bgStyle = CE("style");document.documentElement.appendChild($bgStyle), LoadingScreen.$bgStyle = $bgStyle;}if (titleInfo.product) LoadingScreen.setBackground(titleInfo.product.heroImageUrl || titleInfo.product.titledHeroImageUrl || titleInfo.product.tileImageUrl);if (getGlobalPref("loadingScreen.rocket") === "hide") LoadingScreen.hideRocket();}static hideRocket() {let $bgStyle = LoadingScreen.$bgStyle;$bgStyle.textContent += "#game-stream div[class*=RocketAnimation-module__container] > svg{display:none}#game-stream video[class*=RocketAnimationVideo-module__video]{display:none}";}static setBackground(imageUrl) {let $bgStyle = LoadingScreen.$bgStyle;imageUrl = imageUrl + "?w=1920";let imageQuality = getGlobalPref("ui.imageQuality");if (imageQuality !== 90) imageUrl += "&q=" + imageQuality;$bgStyle.textContent += '#game-stream{background-color:transparent !important;background-position:center center !important;background-repeat:no-repeat !important;background-size:cover !important}#game-stream rect[width="800"]{transition:opacity .3s ease-in-out !important}' + `#game-stream {background-image: linear-gradient(#00000033, #000000e6), url(${imageUrl}) !important;}`;let bg = new Image;bg.onload = (e) => {$bgStyle.textContent += '#game-stream rect[width="800"]{opacity:0 !important}';}, bg.src = imageUrl;}static setupWaitTime(waitTime) {if (getGlobalPref("loadingScreen.rocket") === "hide-queue") LoadingScreen.hideRocket();let secondsLeft = waitTime, $countDown, $estimated;LoadingScreen.orgWebTitle = document.title;let endDate = new Date, timeZoneOffsetSeconds = endDate.getTimezoneOffset() * 60;endDate.setSeconds(endDate.getSeconds() + waitTime - timeZoneOffsetSeconds);let endDateStr = endDate.toISOString().slice(0, 19);endDateStr = endDateStr.substring(0, 10) + " " + endDateStr.substring(11, 19), endDateStr += ` (${LoadingScreen.secondsToString(waitTime)})`;let $waitTimeBox = LoadingScreen.$waitTimeBox;if (!$waitTimeBox) $waitTimeBox = CE("div", { class: "bx-wait-time-box" }, CE("label", !1, t("server")), CE("span", !1, getPreferredServerRegion()), CE("label", !1, t("wait-time-estimated")), $estimated = CE("span", {}), CE("label", !1, t("wait-time-countdown")), $countDown = CE("span", {})), document.documentElement.appendChild($waitTimeBox), LoadingScreen.$waitTimeBox = $waitTimeBox;else $waitTimeBox.classList.remove("bx-gone"), $estimated = $waitTimeBox.querySelector(".bx-wait-time-estimated"), $countDown = $waitTimeBox.querySelector(".bx-wait-time-countdown");$estimated.textContent = endDateStr, $countDown.textContent = LoadingScreen.secondsToString(secondsLeft), document.title = `[${$countDown.textContent}] ${LoadingScreen.orgWebTitle}`, LoadingScreen.waitTimeInterval = window.setInterval(() => {if (secondsLeft--, $countDown.textContent = LoadingScreen.secondsToString(secondsLeft), document.title = `[${$countDown.textContent}] ${LoadingScreen.orgWebTitle}`, secondsLeft <= 0) LoadingScreen.waitTimeInterval && clearInterval(LoadingScreen.waitTimeInterval), LoadingScreen.waitTimeInterval = null;}, 1000);}static hide() {if (LoadingScreen.orgWebTitle && (document.title = LoadingScreen.orgWebTitle), LoadingScreen.$waitTimeBox && LoadingScreen.$waitTimeBox.classList.add("bx-gone"), getGlobalPref("loadingScreen.gameArt.show") && LoadingScreen.$bgStyle) {let $rocketBg = document.querySelector('#game-stream rect[width="800"]');$rocketBg && $rocketBg.addEventListener("transitionend", (e) => {LoadingScreen.$bgStyle.textContent += "#game-stream{background:#000 !important}";}), LoadingScreen.$bgStyle.textContent += '#game-stream rect[width="800"]{opacity:1 !important}';}setTimeout(LoadingScreen.reset, 2000);}static reset() {LoadingScreen.$bgStyle && (LoadingScreen.$bgStyle.textContent = ""), LoadingScreen.$waitTimeBox && LoadingScreen.$waitTimeBox.classList.add("bx-gone"), LoadingScreen.waitTimeInterval && clearInterval(LoadingScreen.waitTimeInterval), LoadingScreen.waitTimeInterval = null;}}
function localRedirect(path) {let _isPlayDomain = window.location.hostname === "play.xbox.com"; let _localeMatch = window.location.pathname.match(/^\/[a-z]{2}-[A-Z]{2}/); let _locale = _localeMatch ? _localeMatch[0] : ""; let _isRemoteCtx = window.location.pathname.includes("/remoteplay") || window.location.pathname.includes("/consoles"); let url; if (_isPlayDomain) { if (_isRemoteCtx) { let _remoteBase = _locale + "/remoteplay"; if (path.startsWith(_remoteBase) || path.startsWith("/remoteplay")) url = window.location.origin + path; else if (path.startsWith("/play/consoles")) url = window.location.origin + _remoteBase + path.replace("/play/consoles", "/consoles"); else if (path.startsWith("/consoles")) url = window.location.origin + _remoteBase + path; else url = window.location.origin + _remoteBase + path; url = url.replace("/remoteplay/remoteplay", "/remoteplay"); } else { if (path === "/play") url = window.location.origin + _locale + "/"; else if (path.startsWith("/play/")) url = window.location.origin + _locale + path.substring(5); else url = window.location.origin + _locale + path; } } else { let _base = window.location.pathname.split("/play")[0] || ""; url = window.location.origin + _base + "/play" + path; } let $pageContent = document.getElementById("PageContent");if (!$pageContent) return;let $anchor = CE("a", {href: url,class: "bx-hidden bx-offscreen"}, "");$anchor.addEventListener("click", (e) => {window.setTimeout(() => {$pageContent.removeChild($anchor);}, 1000);}), $pageContent.appendChild($anchor), $anchor.click();}
window.localRedirect = localRedirect;
class HeaderSection {static instance;static getInstance = () => HeaderSection.instance ?? (HeaderSection.instance = new HeaderSection);LOG_TAG = "HeaderSection";$btnRemotePlay;$btnSettings;$buttonsWrapper;constructor() {BxLogger.info(this.LOG_TAG, "constructor()"), this.$btnRemotePlay = createButton({classes: ["bx-header-remote-play-button", "bx-gone"],icon: BxIcon.REMOTE_PLAY,title: t("remote-play"),style: 8 | 64 | 2048,onClick: (e) => RemotePlayManager.getInstance()?.togglePopup()});let $btnSettings = this.$btnSettings = createButton({classes: ["bx-header-settings-button", "bx-gone"],label: t("better-xcloud"),style: 16 | 32 | 64 | 256,onClick: (e) => SettingsDialog.getInstance().show()});this.$buttonsWrapper = CE("div", !1, !getGlobalPref("block.features").includes("remote-play") ? this.$btnRemotePlay : null, this.$btnSettings), BxEventBus.Script.on("xcloud.server", ({ status }) => {if (status === "ready") {STATES.isSignedIn = !0, $btnSettings.querySelector("span").textContent = getPreferredServerRegion(!0) || t("better-xcloud");let PREF_LATEST_VERSION = getGlobalPref("version.latest");if (!SCRIPT_VERSION.includes("beta") && PREF_LATEST_VERSION && PREF_LATEST_VERSION !== SCRIPT_VERSION) $btnSettings.setAttribute("data-update-available", "true");} else if (status === "error") Toast.show(t("server-list-error"), "❌", { instant: !0 });else if (status === "unavailable") {if (STATES.supportedRegion = !1, document.querySelector("div[class^=UnsupportedMarketPage-module__container]")) SettingsDialog.getInstance().show();}$btnSettings.classList.remove("bx-gone");});}checkHeader = () => {let $header = document.querySelector("#gamepass-root header[class^=Header-module__header]");if (!$header) return;let $target = $header.querySelector("div[class*=EdgewaterHeader-module__rightSectionSpacing], div[class*=RemotePlayHeader-module__rightSectionSpacing]");if (!$target) $target = document.querySelector("div[class^=UnsupportedMarketPage-module__buttons]");if ($target?.appendChild(this.$buttonsWrapper), !STATES.isSignedIn) BxEventBus.Script.emit("xcloud.server", { status: "signed-out" });};showRemotePlayButton() {this.$btnRemotePlay?.classList.remove("bx-gone");}}
class RemotePlayDialog extends NavigationDialog {static instance;static getInstance = () => RemotePlayDialog.instance ?? (RemotePlayDialog.instance = new RemotePlayDialog);LOG_TAG = "RemotePlayNavigationDialog";STATE_LABELS = {On: t("powered-on"),Off: t("powered-off"),ConnectedStandby: t("standby"),Unknown: t("unknown")};$container;constructor() {super();BxLogger.info(this.LOG_TAG, "constructor()"), this.setupDialog();}setupDialog() {let $fragment = CE("div", { class: "bx-centered-dialog" }, CE("div", { class: "bx-dialog-title" }, CE("p", !1, t("remote-play")))), $settingNote = CE("p", {}), currentResolution = getGlobalPref("xhome.video.resolution"), $resolutions = CE("select", !1, CE("option", { value: "720p" }, "720p"), CE("option", { value: "1080p" }, "1080p"), CE("option", { value: "1080p-hq" }, "1080p (HQ)"));$resolutions = BxSelectElement.create($resolutions), $resolutions.addEventListener("input", (e) => {let value = e.target.value;$settingNote.textContent = `✅ ${t("xbox-360-games")} ${value === "1080p-hq" ? "❌" : "✅"} ${t("xbox-apps")}`, setGlobalPref("xhome.video.resolution", value, "ui");}), $resolutions.value = currentResolution, BxEvent.dispatch($resolutions, "input", {manualTrigger: !0});let $qualitySettings = CE("div", {class: "bx-remote-play-settings"}, CE("div", !1, CE("label", !1, t("target-resolution"), $settingNote), $resolutions), CE("div", !1, CE("label", { for: `bx_setting_${escapeCssSelector("xhome.ipv6.prefer")}` }, t("prefer-ipv6-server")), SettingElement.fromPref("xhome.ipv6.prefer")));$fragment.appendChild($qualitySettings);let manager = RemotePlayManager.getInstance(), consoles = manager.getConsoles(), createConsoleShortcut = (e) => {let { serverId, deviceName } = e.target.dataset, optionsJson = JSON.stringify({resolution: getGlobalPref("xhome.video.resolution")});AppInterface?.createConsoleShortcut(serverId, deviceName, optionsJson);};for (let con of consoles) {let $connect, $child = CE("div", {class: "bx-remote-play-device-wrapper"}, CE("div", { class: "bx-remote-play-device-info" }, CE("div", !1, CE("span", { class: "bx-remote-play-device-name" }, con.deviceName), CE("span", { class: "bx-remote-play-console-type" }, con.consoleType.replace("Xbox", ""))), CE("div", { class: "bx-remote-play-power-state" }, this.STATE_LABELS[con.powerState])), AppInterface ? createButton({attributes: {"data-server-id": con.serverId,"data-device-name": con.deviceName},icon: BxIcon.CREATE_SHORTCUT,style: 8 | 64,title: t("create-shortcut"),onClick: createConsoleShortcut}) : null, $connect = createButton({classes: ["bx-remote-play-connect-button"],label: t("console-connect"),style: 1 | 64,onClick: (e) => manager.play(con.serverId)}));setNearby($child, {orientation: "horizontal",focus: $connect}), $fragment.appendChild($child);}$fragment.appendChild(CE("div", {class: "bx-remote-play-buttons",_nearby: {orientation: "horizontal"}}, createButton({icon: BxIcon.QUESTION,style: 8 | 64,url: "https://better-xcloud.github.io/remote-play",label: t("help")}), createButton({style: 8 | 64,label: t("close"),onClick: (e) => this.hide()}))), this.$container = $fragment;}getDialog() {return this;}getContent() {return this.$container;}focusIfNeeded() {let $btnConnect = this.$container.querySelector(".bx-remote-play-device-wrapper button:last-of-type");$btnConnect && $btnConnect.focus();}}
class RemotePlayManager {static instance;static getInstance() {if (typeof RemotePlayManager.instance > "u") if (!getGlobalPref("block.features").includes("remote-play")) RemotePlayManager.instance = new RemotePlayManager;else RemotePlayManager.instance = null;return RemotePlayManager.instance;}LOG_TAG = "RemotePlayManager";isInitialized = !1;XCLOUD_TOKEN;XHOME_TOKEN;consoles;regions = [];constructor() {BxLogger.info(this.LOG_TAG, "constructor()");}initialize() {if (this.isInitialized) return;this.isInitialized = !0, this.requestXhomeToken(() => {this.getConsolesList(() => {BxLogger.info(this.LOG_TAG, "Consoles", this.consoles), STATES.supportedRegion && HeaderSection.getInstance().showRemotePlayButton(), BxEvent.dispatch(window, BxEvent.REMOTE_PLAY_READY);});});}getXcloudToken() {return this.XCLOUD_TOKEN;}setXcloudToken(token) {this.XCLOUD_TOKEN = token;}getXhomeToken() {return this.XHOME_TOKEN;}getConsoles() {return this.consoles;}requestXhomeToken(callback) {if (this.XHOME_TOKEN) {callback();return;}let GSSV_TOKEN;try {GSSV_TOKEN = JSON.parse(localStorage.getItem("xboxcom_xbl_user_info")).tokens["http://gssv.xboxlive.com/"].token;} catch (e) {let today = new Date;for (let i = 0;i < localStorage.length; i++) {let key = localStorage.key(i);if (!key.startsWith("Auth.User.")) continue;let authUser = JSON.parse(localStorage.getItem(key));for (let token of authUser.tokens) {if (!token.relyingParty.includes("gssv.xboxlive.com")) continue;let tokenData = token.tokenData;if (new Date(tokenData.expiration) > today) {GSSV_TOKEN = tokenData.token;break;}}if (GSSV_TOKEN) break;}}if (!GSSV_TOKEN) {console.error("xHome: Could not get GSSV_TOKEN");return;}let request = new Request("https://xhome.gssv-play-prod.xboxlive.com/v2/login/user", {method: "POST",body: JSON.stringify({offeringId: "xhome",token: GSSV_TOKEN}),headers: {"Content-Type": "application/json; charset=utf-8"}});fetch(request).then((resp) => resp.json()).then((json) => {this.regions = json.offeringSettings.regions, this.XHOME_TOKEN = json.gsToken, callback();});}async getConsolesList(callback) {if (this.consoles) {callback();return;}let options = {method: "GET",headers: {Authorization: `Bearer ${this.XHOME_TOKEN}`}};this.regions.sort((a, b) => {return a.isDefault ? -1 : 0;});for (let region of this.regions)try {let request = new Request(`${region.baseUri}/v6/servers/home?mr=50`, options), json = await (await fetch(request)).json();if (json.results.length === 0) continue;this.consoles = json.results, STATES.remotePlay.server = region.baseUri;break;} catch (e) {}if (!STATES.remotePlay.server) this.consoles = [];callback();}play(serverId, resolution) {if (resolution) setGlobalPref("xhome.video.resolution", resolution, "ui");localRedirect("/consoles/launch/" + serverId);}togglePopup(force = null) {if (!this.isReady()) {Toast.show(t("getting-consoles-list"));return;}if (this.consoles.length === 0) {Toast.show(t("no-consoles-found"), "", { instant: !0 });return;}RemotePlayDialog.getInstance().show();}isReady() {return this.consoles !== null;}}
class GuideMenu {static instance;static getInstance = () => GuideMenu.instance ?? (GuideMenu.instance = new GuideMenu);$renderedButtons;closeGuideMenu() {if (window.BX_EXPOSED.dialogRoutes) {window.BX_EXPOSED.dialogRoutes.closeAll();return;}let $btnClose = document.querySelector("#gamepass-dialog-root button[class^=Header-module__closeButton]");$btnClose && $btnClose.click();}renderButtons() {if (this.$renderedButtons) return this.$renderedButtons;let buttons = {scriptSettings: createButton({label: t("better-xcloud"),icon: BxIcon.BETTER_XCLOUD,style: 128 | 64 | 1,onClick: () => {BxEventBus.Script.once("dialog.dismissed", () => {setTimeout(() => SettingsDialog.getInstance().show(), 50);}), this.closeGuideMenu();}}),closeApp: AppInterface && createButton({icon: BxIcon.POWER,label: t("close-app"),title: t("close-app"),style: 128 | 64 | 4,onClick: (e) => {AppInterface.closeApp();},attributes: {"data-state": "normal"}}),reloadPage: createButton({icon: BxIcon.REFRESH,label: t("reload-page"),title: t("reload-page"),style: 128 | 64,onClick: () => {if (this.closeGuideMenu(), STATES.isPlaying) confirm(t("confirm-reload-stream")) && window.location.reload();else window.location.reload();}}),backToHome: createButton({icon: BxIcon.HOME,label: t("back-to-home"),title: t("back-to-home"),style: 128 | 64,onClick: () => {this.closeGuideMenu(), confirm(t("back-to-home-confirm")) && (window.location.href = (window.location.origin + (window.location.pathname.split("/play")[0] || "") + "/play"));},attributes: {"data-state": "playing"}})}, buttonsLayout = [buttons.scriptSettings,[buttons.backToHome,buttons.reloadPage,buttons.closeApp]], $div = CE("div", {class: "bx-guide-home-buttons"});if (STATES.userAgent.isTv || getGlobalPref("ui.layout") === "tv") document.body.dataset.bxMediaType = "tv";for (let $button of buttonsLayout) {if (!$button) continue;if ($button instanceof HTMLElement) $div.appendChild($button);else if (Array.isArray($button)) {let $wrapper = CE("div", {});for (let $child of $button)$child && $wrapper.appendChild($child);$div.appendChild($wrapper);}}return this.$renderedButtons = $div, $div;}injectHome($root, isPlaying = !1) {let $buttons = this.renderButtons();if ($root.contains($buttons)) return;let $target = null;if (isPlaying) {$target = $root.querySelector("a[class*=QuitGameButton]");let $btnXcloudHome = $root.querySelector("div[class^=HomeButtonWithDivider]");$btnXcloudHome && ($btnXcloudHome.style.display = "none");} else {let $dividers = $root.querySelectorAll("div[class*=Divider-module__divider]");if ($dividers) $target = $dividers[$dividers.length - 1];}if (!$target) return !1;$buttons.dataset.isPlaying = isPlaying.toString(), $target.insertAdjacentElement("afterend", $buttons);}}
class StreamBadges {static instance;static getInstance = () => StreamBadges.instance ?? (StreamBadges.instance = new StreamBadges);LOG_TAG = "StreamBadges";serverInfo = {};videoCodec = "";badges = {playtime: {name: t("playtime"),icon: BxIcon.PLAYTIME,color: "#ff004d"},battery: {name: t("battery"),icon: BxIcon.BATTERY,color: "#00b543"},download: {name: t("download"),icon: BxIcon.DOWNLOAD,color: "#29adff"},upload: {name: t("upload"),icon: BxIcon.UPLOAD,color: "#ff77a8"},server: {name: t("server"),icon: BxIcon.SERVER,color: "#ff6c24"},video: {name: t("video"),icon: BxIcon.DISPLAY,color: "#742f29"},audio: {name: t("audio"),icon: BxIcon.AUDIO,color: "#5f574f"}};$container;intervalId;REFRESH_INTERVAL = 3000;constructor() {BxLogger.info(this.LOG_TAG, "constructor()");}setRegion(region) {this.serverInfo.server = {region};}renderBadge(name, value) {let badgeInfo = this.badges[name], $badge;if (badgeInfo.$element) return $badge = badgeInfo.$element, $badge.lastElementChild.textContent = value, $badge;if ($badge = CE("div", { class: "bx-badge", title: badgeInfo.name }, CE("span", { class: "bx-badge-name" }, createSvgIcon(badgeInfo.icon)), CE("span", { class: "bx-badge-value", style: `background-color: ${badgeInfo.color}` }, value)), name === "battery") $badge.classList.add("bx-badge-battery");return this.badges[name].$element = $badge, $badge;}updateBadges = async (forceUpdate = !1) => {if (!this.$container || !forceUpdate && !this.$container.isConnected) {this.stop();return;}let statsCollector = StreamStatsCollector.getInstance();await statsCollector.collect();let play = statsCollector.getStat("play"), batt = statsCollector.getStat("batt"), dl = statsCollector.getStat("dl"), ul = statsCollector.getStat("ul"), res = statsCollector.getStat("res"), badges = {video: res.toString() + (this.videoCodec ? "/" + this.videoCodec : ""),download: dl.toString(),upload: ul.toString(),playtime: play.toString(),battery: batt.toString()}, name;for (name in badges) {let value = badges[name];if (value === null) continue;let $elm = this.badges[name].$element;if (!$elm) continue;if ($elm.lastElementChild.textContent = value, name === "battery") if (batt.current === 100 && batt.start === 100) $elm.classList.add("bx-gone");else $elm.dataset.charging = batt.isCharging.toString(), $elm.classList.remove("bx-gone");}};async start() {await this.updateBadges(!0), this.stop(), this.intervalId = window.setInterval(this.updateBadges, this.REFRESH_INTERVAL);}stop() {this.intervalId && clearInterval(this.intervalId), this.intervalId = null;}destroy() {this.serverInfo = {}, delete this.$container;}async render() {if (this.$container) return this.start(), this.$container;await this.getServerStats();let batteryLevel = "";if (STATES.browser.capabilities.batteryApi) batteryLevel = "100%";let BADGES = [["playtime", "1m"],["battery", batteryLevel],["download", humanFileSize(0)],["upload", humanFileSize(0)],this.badges.server.$element ?? ["server", "?"],this.serverInfo.video ? this.badges.video.$element : ["video", "?"],this.serverInfo.audio ? this.badges.audio.$element : ["audio", "?"]], $container = CE("div", { class: "bx-badges" });for (let item2 of BADGES) {if (!item2) continue;let $badge;if (!(item2 instanceof HTMLElement)) $badge = this.renderBadge(...item2);else $badge = item2;$container.appendChild($badge);}return this.$container = $container, await this.start(), $container;}async getServerStats() {let stats = await STATES.currentStream.peerConnection.getStats(), allVideoCodecs = {}, videoCodecId, allAudioCodecs = {}, audioCodecId, allCandidatePairs = {}, allRemoteCandidates = {}, candidatePairId;if (stats.forEach((stat) => {if (stat.type === "codec") {let mimeType = stat.mimeType.split("/")[0];if (mimeType === "video") allVideoCodecs[stat.id] = stat;else if (mimeType === "audio") allAudioCodecs[stat.id] = stat;} else if (stat.type === "inbound-rtp" && stat.packetsReceived > 0) {if (stat.kind === "video") videoCodecId = stat.codecId;else if (stat.kind === "audio") audioCodecId = stat.codecId;} else if (stat.type === "transport" && stat.selectedCandidatePairId) candidatePairId = stat.selectedCandidatePairId;else if (stat.type === "candidate-pair") allCandidatePairs[stat.id] = stat.remoteCandidateId;else if (stat.type === "remote-candidate") allRemoteCandidates[stat.id] = stat.address;}), videoCodecId) {let videoStat = allVideoCodecs[videoCodecId], video = {codec: videoStat.mimeType.substring(6)};if (video.codec === "H264") {let match = /profile-level-id=([0-9a-f]{6})/.exec(videoStat.sdpFmtpLine);match && (video.profile = match[1]);}if (this.videoCodec = video.codec, video.profile) {let profile = video.profile, quality = profile;if (profile.startsWith("4d")) quality = t("visual-quality-high");else if (profile.startsWith("42e")) quality = t("visual-quality-normal");else if (profile.startsWith("420")) quality = t("visual-quality-low");this.videoCodec += ` (${quality})`;}this.badges.video.$element = this.renderBadge("video", this.videoCodec), this.serverInfo.video = video;}if (audioCodecId) {let audioStat = allAudioCodecs[audioCodecId], audio = {codec: audioStat.mimeType.substring(6),bitrate: audioStat.clockRate}, bitrate = audio.bitrate / 1000, text = `${audio.codec} (${bitrate} kHz)`;this.badges.audio.$element = this.renderBadge("audio", text), this.serverInfo.audio = audio;}if (candidatePairId) {BxLogger.info("candidate", candidatePairId, allCandidatePairs);let text = "", isIpv6 = allRemoteCandidates[allCandidatePairs[candidatePairId]].includes(":"), server = this.serverInfo.server;if (server && server.region) text += server.region;text += "@" + (isIpv6 ? "IPv6" : "IPv4"), this.badges.server.$element = this.renderBadge("server", text);}}static setupEvents() {}}
class XcloudInterceptor {static SERVER_EXTRA_INFO = {EASTUS: ["🇺🇸", "East US", "america-north"],EASTUS2: ["🇺🇸", "East US 2", "america-north"],NORTHCENTRALUS: ["🇺🇸", "North Central US", "america-north"],SOUTHCENTRALUS: ["🇺🇸", "South Central US", "america-north"],WESTUS: ["🇺🇸", "West US", "america-north"],WESTUS2: ["🇺🇸", "West US 2", "america-north"],WESTUS3: ["🇺🇸", "West US 3", "america-north"],MEXICOCENTRAL: ["🇲🇽", "Mexico Central", "america-north"],BRAZILSOUTH: ["🇧🇷", "Brazil South", "america-south"],CHILECENTRAL: ["🇨🇱", "Chile Central", "america-south"],JAPANEAST: ["🇯🇵", "Japan East", "asia"],KOREACENTRAL: ["🇰🇷", "Korea Central", "asia"],CENTRALINDIA: ["🇮🇳", "Central India", "asia"],SOUTHINDIA: ["🇮🇳", "South India", "asia"],AUSTRALIAEAST: ["🇦🇺", "Australia East", "australia"],AUSTRALIASOUTHEAST: ["🇦🇺", "Australia South East", "australia"],SWEDENCENTRAL: ["🇸🇪", "Sweden Central", "europe"],UKSOUTH: ["🇬🇧", "UK South", "europe"],WESTEUROPE: ["🇳🇱", "West Europe", "europe"]};static async handleLogin(request, init) {let bypassServer = getGlobalPref("server.bypassRestriction");if (bypassServer !== "off") {let ip = BypassServerIps[bypassServer];ip && request.headers.set("X-Forwarded-For", ip);}let response;try {response = await NATIVE_FETCH(request, init);} catch (e) {BxEventBus.Script.emit("xcloud.server", { status: "error" });return;}if (response.status !== 200) return !STATES.serverRegions && BxEventBus.Script.emit("xcloud.server", { status: "unavailable" }), response;let obj = await response.clone().json();RemotePlayManager.getInstance()?.setXcloudToken(obj.gsToken);let serverRegex = /\/\/(\w+)\./, serverExtra = XcloudInterceptor.SERVER_EXTRA_INFO, serverOrder = Object.keys(serverExtra), region;for (region of obj.offeringSettings.regions) {let regionName = region.name.toUpperCase(), shortName = region.name;if (region.isDefault) STATES.selectedRegion = Object.assign({}, region);let match = serverRegex.exec(region.baseUri);if (match) if (shortName = match[1], serverExtra[regionName]) {let info = serverExtra[regionName];shortName = info[0] + " " + shortName, region.displayName = info[1], region.contintent = info[2];} else region.contintent = "other", serverOrder.push(regionName), BX_FLAGS.Debug && alert("New server: " + regionName);region.shortName = shortName.toUpperCase(), STATES.serverRegions[region.name] = Object.assign({}, region);}STATES.serverRegions = Object.fromEntries(serverOrder.filter((k) => (k in STATES.serverRegions)).map((k) => [k, STATES.serverRegions[k]]));let preferredRegion = getPreferredServerRegion();if (preferredRegion && preferredRegion in STATES.serverRegions) {let tmp = Object.assign({}, STATES.serverRegions[preferredRegion]);tmp.isDefault = !0, obj.offeringSettings.regions = [tmp], STATES.selectedRegion = tmp;}return STATES.gsToken = obj.gsToken, BxEventBus.Script.emit("xcloud.server", { status: "ready" }), response.json = () => Promise.resolve(obj), response;}static async handlePlay(request, init) {BxEventBus.Stream.emit("state.loading", {});let PREF_STREAM_TARGET_RESOLUTION = getGlobalPref("stream.video.resolution"), PREF_STREAM_PREFERRED_LOCALE = getGlobalPref("stream.locale"), url = typeof request === "string" ? request : request.url, parsedUrl = new URL(url), badgeRegion = parsedUrl.host.split(".", 1)[0];for (let regionName in STATES.serverRegions) {let region = STATES.serverRegions[regionName];if (region && parsedUrl.origin === region.baseUri) {badgeRegion = regionName;break;}}StreamBadges.getInstance().setRegion(badgeRegion);let clone = request.clone(), body = await clone.json(), headers = {};for (let pair of clone.headers.entries())headers[pair[0]] = pair[1];if (PREF_STREAM_TARGET_RESOLUTION !== "auto") {let osName = getOsNameFromResolution(PREF_STREAM_TARGET_RESOLUTION);headers["x-ms-device-info"] = JSON.stringify(generateMsDeviceInfo(osName)), body.settings.osName = osName;}if (PREF_STREAM_PREFERRED_LOCALE !== "default") body.settings.locale = PREF_STREAM_PREFERRED_LOCALE;let newRequest = new Request(request, {body: JSON.stringify(body),headers});return NATIVE_FETCH(newRequest);}static async handleWaitTime(request, init) {let response = await NATIVE_FETCH(request, init);if (getGlobalPref("loadingScreen.waitTime.show")) {let json = await response.clone().json();if (json.estimatedAllocationTimeInSeconds > 0) LoadingScreen.setupWaitTime(json.estimatedTotalWaitTimeInSeconds);}return response;}static async handleConfiguration(request, init) {if (request.method !== "GET") return NATIVE_FETCH(request, init);if (getGlobalPref("touchController.mode") === "all") if (STATES.currentStream.titleInfo?.details.hasTouchSupport) TouchController.disable();else TouchController.enable();let response = await NATIVE_FETCH(request, init), text = await response.clone().text();if (!text.length) return response;BxEventBus.Stream.emit("state.starting", {});let obj = JSON.parse(text), overrides = JSON.parse(obj.clientStreamingConfigOverrides || "{}") || {};if (overrides.inputConfiguration = overrides.inputConfiguration || {}, overrides.inputConfiguration.enableVibration = !0, getStreamPref("localCoOp.enabled")) overrides.inputConfiguration.useUnreliableInput = !1;let overrideMkb = null;if (getGlobalPref("nativeMkb.mode") === "on" || STATES.currentStream.titleInfo && BX_FLAGS.ForceNativeMkbTitles?.includes(STATES.currentStream.titleInfo.details.productId)) overrideMkb = !0;if (getGlobalPref("nativeMkb.mode") === "off") overrideMkb = !1;if (overrideMkb !== null) overrides.inputConfiguration = Object.assign(overrides.inputConfiguration, {enableMouseInput: overrideMkb,enableKeyboardInput: overrideMkb});if (TouchController.isEnabled()) overrides.inputConfiguration.enableTouchInput = !0, overrides.inputConfiguration.maxTouchPoints = 10;if (getGlobalPref("audio.mic.onPlaying")) overrides.audioConfiguration = overrides.audioConfiguration || {}, overrides.audioConfiguration.enableMicrophone = !0;return obj.clientStreamingConfigOverrides = JSON.stringify(overrides), response.json = () => Promise.resolve(obj), response.text = () => Promise.resolve(JSON.stringify(obj)), response;}static async handle(request, init) {let url = typeof request === "string" ? request : request.url;if (url.endsWith("/v2/login/user")) return XcloudInterceptor.handleLogin(request, init);else if (url.endsWith("/sessions/cloud/play")) return XcloudInterceptor.handlePlay(request, init);else if (url.includes("xboxlive.com") && url.includes("/waittime/")) return XcloudInterceptor.handleWaitTime(request, init);else if (url.endsWith("/configuration")) return XcloudInterceptor.handleConfiguration(request, init);else if (url && url.endsWith("/ice") && url.includes("/sessions/") && request.method === "GET") return patchIceCandidates(request);return NATIVE_FETCH(request, init);}}
function clearApplicationInsightsBuffers() {window.sessionStorage.removeItem("AI_buffer"), window.sessionStorage.removeItem("AI_sentBuffer");}
function clearDbLogs(dbName, table) {let request = window.indexedDB.open(dbName);request.onsuccess = (e) => {let db = e.target.result;try {let objectStoreRequest = db.transaction(table, "readwrite").objectStore(table).clear();objectStoreRequest.onsuccess = () => BxLogger.info("clearDbLogs", `Cleared ${dbName}.${table}`);} catch (ex) {}};}
function clearAllLogs() {clearApplicationInsightsBuffers(), clearDbLogs("StreamClientLogHandler", "logs"), clearDbLogs("XCloudAppLogs", "logs");}
function updateIceCandidates(candidates, options) {let pattern = new RegExp(/a=candidate:(?<foundation>\d+) (?<component>\d+) UDP (?<priority>\d+) (?<ip>[^\s]+) (?<port>\d+) (?<the_rest>.*)/), lst = [];for (let item2 of candidates) {if (item2.candidate == "a=end-of-candidates") continue;let match = pattern.exec(item2.candidate);if (match && match.groups) {let groups = match.groups;lst.push(groups);}}if (options.preferIpv6Server) lst.sort((a, b) => {let firstIp = a.ip, secondIp = b.ip;return !firstIp.includes(":") && secondIp.includes(":") ? 1 : -1;});let newCandidates = [], foundation = 1, newCandidate = (candidate) => {return {candidate,messageType: "iceCandidate",sdpMLineIndex: "0",sdpMid: "0"};};if (lst.forEach((item2) => {item2.foundation = foundation, item2.priority = foundation == 1 ? 2130706431 : 1, newCandidates.push(newCandidate(`a=candidate:${item2.foundation} 1 UDP ${item2.priority} ${item2.ip} ${item2.port} ${item2.the_rest}`)), ++foundation;}), options.consoleAddrs)for (let ip in options.consoleAddrs)for (let port of options.consoleAddrs[ip])newCandidates.push(newCandidate(`a=candidate:${newCandidates.length + 1} 1 UDP 1 ${ip} ${port} typ host`));return newCandidates.push(newCandidate("a=end-of-candidates")), BxLogger.info("ICE Candidates", newCandidates), newCandidates;}
async function patchIceCandidates(request, consoleAddrs) {let response = await NATIVE_FETCH(request), text = await response.clone().text();if (!text.length) return response;let options = {preferIpv6Server: getGlobalPref(consoleAddrs ? "xhome.ipv6.prefer" : "server.ipv6.prefer"),consoleAddrs}, obj = JSON.parse(text), exchangeResponse = JSON.parse(obj.exchangeResponse);return exchangeResponse = updateIceCandidates(exchangeResponse, options), obj.exchangeResponse = JSON.stringify(exchangeResponse), response.json = () => Promise.resolve(obj), response.text = () => Promise.resolve(JSON.stringify(obj)), response;}
function interceptHttpRequests() {let BLOCKED_URLS = [];if (getGlobalPref("block.tracking")) clearAllLogs(), BLOCKED_URLS.push("https://arc.msn.com", "https://browser.events.data.microsoft.com", "https://dc.services.visualstudio.com", "https://2c06dea3f26c40c69b8456d319791fd0@o427368.ingest.sentry.io", "https://mscom.demdex.net");let blockFeatures2 = getGlobalPref("block.features");if (blockFeatures2.includes("chat")) BLOCKED_URLS.push("https://xblmessaging.xboxlive.com/network/xbox/users/me/inbox");if (blockFeatures2.includes("friends")) BLOCKED_URLS.push("https://peoplehub.xboxlive.com/users/me/people/social", "https://peoplehub.xboxlive.com/users/me/people/recommendations");if (blockAllNotifications()) BLOCKED_URLS.push("https://notificationinbox.xboxlive.com/");let xhrPrototype = XMLHttpRequest.prototype, nativeXhrOpen = xhrPrototype.open, nativeXhrSend = xhrPrototype.send;xhrPrototype.open = function(method, url) {return this._url = url, nativeXhrOpen.apply(this, arguments);}, xhrPrototype.send = function(...arg) {for (let url of BLOCKED_URLS)if (this._url.startsWith(url)) {if (url === "https://dc.services.visualstudio.com") window.setTimeout(clearAllLogs, 1000);return BxLogger.warning("Blocked URL", url), !1;}return nativeXhrSend.apply(this, arguments);};let gamepassAllGames = [], IGNORED_DOMAINS = ["accounts.xboxlive.com","chat.xboxlive.com","notificationinbox.xboxlive.com","peoplehub.xboxlive.com","peoplehub-public.xboxlive.com","rta.xboxlive.com","userpresence.xboxlive.com","xblmessaging.xboxlive.com","consent.config.office.com","arc.msn.com","browser.events.data.microsoft.com","dc.services.visualstudio.com","2c06dea3f26c40c69b8456d319791fd0@o427368.ingest.sentry.io"];window.BX_FETCH = window.fetch = async (request, init) => {let url = typeof request === "string" ? request : request.url;for (let blocked of BLOCKED_URLS)if (url.startsWith(blocked)) return BxLogger.warning("Blocked URL", url), new Response('{"acc":1,"webResult":{}}', {status: 200,statusText: "200 OK"});try {let domain = new URL(url).hostname;if (IGNORED_DOMAINS.includes(domain)) return NATIVE_FETCH(request, init);} catch (e) {return NATIVE_FETCH(request, init);}if (url.startsWith("https://emerald.xboxservices.com/xboxcomfd/experimentation")) try {let response = await NATIVE_FETCH(request, init), json = await response.json();if (json && json.exp && json.exp.treatments) for (let key in FeatureGates)json.exp.treatments[key] = FeatureGates[key];return response.json = () => Promise.resolve(json), response;} catch (e) {return console.log(e), NATIVE_FETCH(request, init);}if (STATES.userAgent.capabilities.touch && url.includes("catalog.gamepass.com/sigls/")) {let response = await NATIVE_FETCH(request, init), obj = await response.clone().json();if (url.includes("29a81209-df6f-41fd-a528-2ae6b91f719c") || url.includes("ce573635-7c18-4d0c-9d68-90b932393470")) for (let i = 1;i < obj.length; i++)gamepassAllGames.push(obj[i].id);else if (url.includes("9c86f07a-f3e8-45ad-82a0-a1f759597059")) try {let customList = TouchController.getCustomList();customList = customList.filter((id) => gamepassAllGames.includes(id));let newCustomList = customList.map((item2) => ({ id: item2 }));obj.push(...newCustomList);} catch (e) {console.log(e);}return response.json = () => Promise.resolve(obj), response;}if (BX_FLAGS.ForceNativeMkbTitles && url.includes("catalog.gamepass.com/sigls/") && url.includes("8fa264dd-124f-4af3-97e8-596fcdf4b486")) {let response = await NATIVE_FETCH(request, init), obj = await response.clone().json();try {let newCustomList = BX_FLAGS.ForceNativeMkbTitles.map((item2) => ({ id: item2 }));obj.push(...newCustomList);} catch (e) {console.log(e);}return response.json = () => Promise.resolve(obj), response;}let requestType;if (url.includes("/sessions/home") || url.includes("xhome.") || window.location.pathname.includes("/play/consoles/launch/") && url.endsWith("/inputconfigs")) requestType = "xhome";else requestType = "xcloud";if (requestType === "xhome") return XhomeInterceptor.handle(request);return XcloudInterceptor.handle(request, init);};}
function generateMsDeviceInfo(osName) {return {appInfo: {env: {clientAppId: window.location.host,clientAppType: "browser",clientAppVersion: "26.1.97",clientSdkVersion: "10.3.7",httpEnvironment: "prod",sdkInstallId: ""}},dev: {os: { name: osName, ver: "22631.2715", platform: "desktop" },hw: { make: "Microsoft", model: "unknown", sdktype: "web" },browser: { browserName: "chrome", browserVersion: "140.0.3485.54" },displayInfo: {dimensions: { widthInPixels: 4096, heightInPixels: 2160 },pixelDensity: { dpiX: 1, dpiY: 1 }}}};}
function getOsNameFromResolution(resolution) {let osName;switch (resolution) {case "1080p-hq":osName = "tizen";break;case "1080p":osName = "windows";break;default:osName = "android";break;}return osName;}
function addCss() {let css = ':root{--bx-title-font:Bahnschrift,Arial,Helvetica,sans-serif;--bx-title-font-semibold:Bahnschrift Semibold,Arial,Helvetica,sans-serif;--bx-normal-font:"Segoe UI",Arial,Helvetica,sans-serif;--bx-monospaced-font:Consolas,"Courier New",Courier,monospace;--bx-promptfont-font:promptfont;--bx-button-height:40px;--bx-default-button-color:#2d3036;--bx-default-button-rgb:45,48,54;--bx-default-button-hover-color:#515863;--bx-default-button-hover-rgb:81,88,99;--bx-default-button-active-color:#222428;--bx-default-button-active-rgb:34,36,40;--bx-default-button-disabled-color:#8e8e8e;--bx-default-button-disabled-rgb:142,142,142;--bx-primary-button-color:#008746;--bx-primary-button-rgb:0,135,70;--bx-primary-button-hover-color:#04b358;--bx-primary-button-hover-rgb:4,179,88;--bx-primary-button-active-color:#044e2a;--bx-primary-button-active-rgb:4,78,42;--bx-primary-button-disabled-color:#448262;--bx-primary-button-disabled-rgb:68,130,98;--bx-warning-button-color:#c16e04;--bx-warning-button-rgb:193,110,4;--bx-warning-button-hover-color:#fa9005;--bx-warning-button-hover-rgb:250,144,5;--bx-warning-button-active-color:#965603;--bx-warning-button-active-rgb:150,86,3;--bx-warning-button-disabled-color:#a2816c;--bx-warning-button-disabled-rgb:162,129,108;--bx-danger-button-color:#c10404;--bx-danger-button-rgb:193,4,4;--bx-danger-button-hover-color:#e61d1d;--bx-danger-button-hover-rgb:230,29,29;--bx-danger-button-active-color:#a26c6c;--bx-danger-button-active-rgb:162,108,108;--bx-danger-button-disabled-color:#bd8282;--bx-danger-button-disabled-rgb:189,130,130;--bx-fullscreen-text-z-index:9999;--bx-toast-z-index:6000;--bx-key-binding-dialog-z-index:5010;--bx-key-binding-dialog-overlay-z-index:5000;--bx-stats-bar-z-index:4010;--bx-navigation-dialog-z-index:3010;--bx-navigation-dialog-overlay-z-index:3000;--bx-mkb-pointer-lock-msg-z-index:2000;--bx-game-bar-z-index:1000;--bx-screenshot-animation-z-index:200;--bx-wait-time-box-z-index:100}@font-face{font-family:\'promptfont\';src:url("https://redphx.github.io/better-xcloud/fonts/promptfont.otf");unicode-range:U+2196-E011,U+27F6,U+FF31}#StreamHud div[class^=HUDButton-module__hiddenContainer] ~ div:not([class^=HUDButton-module__hiddenContainer]){opacity:0;pointer-events:none !important;position:absolute;top:-9999px;left:-9999px}@media screen and (min-width:641px) and (max-width:767px){header button[class^="ExperienceDropdown-module__toggleButton"],header button[class^="XboxButton-module__headerXboxButton"]{margin-right:10px !important}header a[href="/play"] > div > div,header button[class^="ExperienceDropdown-module__toggleButton"] > div > div{font-size:12px}header a[href="/play"] > div > svg,header button[class^="ExperienceDropdown-module__toggleButton"] > div > svg{width:20px;height:20px}}@media screen and (max-width:640px){header a[href="/play"],header button[class^="ExperienceDropdown-module__toggleButton"]{display:none}}.bx-full-width{width:100% !important}.bx-full-height{height:100% !important}.bx-auto-height{height:auto !important}.bx-no-scroll{overflow:hidden !important}.bx-hide-scroll-bar{scrollbar-width:none}.bx-hide-scroll-bar::-webkit-scrollbar{display:none}.bx-gone{display:none !important}.bx-offscreen{position:absolute !important;top:-9999px !important;left:-9999px !important;visibility:hidden !important}.bx-hidden{visibility:hidden !important}.bx-invisible{opacity:0}.bx-unclickable{pointer-events:none}.bx-pixel{width:1px !important;height:1px !important}.bx-no-margin{margin:0 !important}.bx-no-padding{padding:0 !important}.bx-prompt{font-family:var(--bx-promptfont-font) !important}.bx-monospaced{font-family:var(--bx-monospaced-font) !important}.bx-line-through{text-decoration:line-through !important}.bx-normal-case{text-transform:none !important}.bx-normal-link{text-transform:none !important;text-align:left !important;font-weight:400 !important;font-family:var(--bx-normal-font) !important}.bx-frosted{backdrop-filter:blur(4px) brightness(1.5)}select[multiple],select[multiple]:focus{overflow:auto;border:none}select[multiple] option,select[multiple]:focus option{padding:4px 6px}select[multiple] option:checked,select[multiple]:focus option:checked{background:#1a7bc0 linear-gradient(0deg,#1a7bc0 0%,#1a7bc0 100%)}select[multiple] option:checked::before,select[multiple]:focus option:checked::before{content:\'☑️\';font-size:12px;display:inline-block;margin-right:6px;height:100%;line-height:100%;vertical-align:middle}#headerArea,#uhfSkipToMain,.uhf-footer{display:none}#game-stream div[class^=NotFocusedDialog]{position:absolute !important;top:-9999px !important;left:-9999px !important;width:0 !important;height:0 !important}#game-stream video:not([src]){visibility:hidden}.bx-game-tile-wait-time{position:absolute;top:0;left:0;z-index:1;background:rgba(0,0,0,0.5);display:flex;border-radius:4px 0 4px 0;align-items:center;padding:4px 8px}.bx-game-tile-wait-time svg{width:14px;height:16px;margin-right:2px}.bx-game-tile-wait-time span{display:inline-block;height:16px;line-height:16px;font-size:12px;font-weight:bold;margin-left:2px}.bx-game-tile-wait-time[data-duration=short]{background-color:rgba(0,133,133,0.75)}.bx-game-tile-wait-time[data-duration=medium]{background-color:rgba(213,133,0,0.75)}.bx-game-tile-wait-time[data-duration=long]{background-color:rgba(150,0,0,0.75)}.bx-fullscreen-text{position:fixed;top:0;bottom:0;left:0;right:0;background:rgba(0,0,0,0.8);z-index:var(--bx-fullscreen-text-z-index);line-height:100vh;color:#fff;text-align:center;font-weight:400;font-family:var(--bx-normal-font);font-size:1.3rem;user-select:none;-webkit-user-select:none}#root section[class*=DeviceCodePage-module__page]{margin-left:20px !important;margin-right:20px !important;margin-top:20px !important;max-width:800px !important}#root div[class*=DeviceCodePage-module__back]{display:none}.bx-blink-me{animation:bx-blinker 1s linear infinite}.bx-horizontal-shaking{animation:bx-horizontal-shaking .4s ease-in-out 2}@-moz-keyframes bx-blinker{100%{opacity:0}}@-webkit-keyframes bx-blinker{100%{opacity:0}}@-o-keyframes bx-blinker{100%{opacity:0}}@keyframes bx-blinker{100%{opacity:0}}@-moz-keyframes bx-horizontal-shaking{0%{transform:translateX(0)}25%{transform:translateX(5px)}50%{transform:translateX(-5px)}75%{transform:translateX(5px)}100%{transform:translateX(0)}}@-webkit-keyframes bx-horizontal-shaking{0%{transform:translateX(0)}25%{transform:translateX(5px)}50%{transform:translateX(-5px)}75%{transform:translateX(5px)}100%{transform:translateX(0)}}@-o-keyframes bx-horizontal-shaking{0%{transform:translateX(0)}25%{transform:translateX(5px)}50%{transform:translateX(-5px)}75%{transform:translateX(5px)}100%{transform:translateX(0)}}@keyframes bx-horizontal-shaking{0%{transform:translateX(0)}25%{transform:translateX(5px)}50%{transform:translateX(-5px)}75%{transform:translateX(5px)}100%{transform:translateX(0)}}.bx-button{--button-rgb:var(--bx-default-button-rgb);--button-hover-rgb:var(--bx-default-button-hover-rgb);--button-active-rgb:var(--bx-default-button-active-rgb);--button-disabled-rgb:var(--bx-default-button-disabled-rgb);background-color:rgb(var(--button-rgb));user-select:none;-webkit-user-select:none;color:#fff;font-family:var(--bx-title-font-semibold);font-size:14px;border:none;font-weight:400;height:var(--bx-button-height);border-radius:4px;padding:0 8px;text-transform:uppercase;cursor:pointer;overflow:hidden}.bx-button:not([disabled]):active{background-color:rgb(var(--button-active-rgb))}.bx-button:focus{outline:none !important}.bx-button:not([disabled]):not(:active):hover,.bx-button:not([disabled]):not(:active).bx-focusable:focus{background-color:rgb(var(--button-hover-rgb))}.bx-button:disabled{cursor:default;background-color:rgb(var(--button-disabled-rgb));opacity:.5}.bx-button.bx-ghost{background-color:transparent}.bx-button.bx-ghost:not([disabled]):not(:active):hover,.bx-button.bx-ghost:not([disabled]):not(:active).bx-focusable:focus{background-color:rgb(var(--button-hover-rgb))}.bx-button.bx-primary{--button-rgb:var(--bx-primary-button-rgb)}.bx-button.bx-primary:not([disabled]):active{--button-active-rgb:var(--bx-primary-button-active-rgb)}.bx-button.bx-primary:not([disabled]):not(:active):hover,.bx-button.bx-primary:not([disabled]):not(:active).bx-focusable:focus{--button-hover-rgb:var(--bx-primary-button-hover-rgb)}.bx-button.bx-primary:disabled{--button-disabled-rgb:var(--bx-primary-button-disabled-rgb)}.bx-button.bx-warning{--button-rgb:var(--bx-warning-button-rgb)}.bx-button.bx-warning:not([disabled]):active{--button-active-rgb:var(--bx-warning-button-active-rgb)}.bx-button.bx-warning:not([disabled]):not(:active):hover,.bx-button.bx-warning:not([disabled]):not(:active).bx-focusable:focus{--button-hover-rgb:var(--bx-warning-button-hover-rgb)}.bx-button.bx-warning:disabled{--button-disabled-rgb:var(--bx-warning-button-disabled-rgb)}.bx-button.bx-danger{--button-rgb:var(--bx-danger-button-rgb)}.bx-button.bx-danger:not([disabled]):active{--button-active-rgb:var(--bx-danger-button-active-rgb)}.bx-button.bx-danger:not([disabled]):not(:active):hover,.bx-button.bx-danger:not([disabled]):not(:active).bx-focusable:focus{--button-hover-rgb:var(--bx-danger-button-hover-rgb)}.bx-button.bx-danger:disabled{--button-disabled-rgb:var(--bx-danger-button-disabled-rgb)}.bx-button.bx-frosted{--button-alpha:.2;background-color:rgba(var(--button-rgb), var(--button-alpha))}.bx-button.bx-frosted:not([disabled]):not(:active):hover,.bx-button.bx-frosted:not([disabled]):not(:active).bx-focusable:focus{background-color:rgba(var(--button-hover-rgb), var(--button-alpha))}.bx-button.bx-drop-shadow{box-shadow:0 0 4px rgba(0,0,0,0.502)}.bx-button.bx-tall{height:calc(var(--bx-button-height) * 1.5) !important}.bx-button.bx-circular{border-radius:var(--bx-button-height);width:var(--bx-button-height);height:var(--bx-button-height)}.bx-button svg{display:inline-block;width:16px;height:var(--bx-button-height)}.bx-button span{display:inline-block;line-height:var(--bx-button-height);vertical-align:middle;color:#fff;overflow:hidden;white-space:nowrap}.bx-button span:not(:only-child){margin-inline-start:8px}.bx-button.bx-button-multi-lines{height:auto;text-align:left;padding:10px}.bx-button.bx-button-multi-lines span{line-height:unset;display:block}.bx-button.bx-button-multi-lines span:last-of-type{text-transform:none;font-weight:normal;font-family:"Segoe Sans Variable Text";font-size:12px;margin-top:4px}.bx-focusable{position:relative;overflow:visible}.bx-focusable::after{border:2px solid transparent;border-radius:10px}.bx-focusable:focus::after{content:\'\';border-color:#fff;position:absolute;top:-6px;left:-6px;right:-6px;bottom:-6px}html[data-active-input=touch] .bx-focusable:focus::after,html[data-active-input=mouse] .bx-focusable:focus::after{border-color:transparent !important}.bx-focusable.bx-circular::after{border-radius:var(--bx-button-height)}a.bx-button{display:inline-block}a.bx-button.bx-full-width{text-align:center}button.bx-inactive{pointer-events:none;opacity:.2;background:transparent !important}.bx-header-remote-play-button{height:auto;margin-right:8px !important}.bx-header-remote-play-button svg{width:24px;height:24px}.bx-header-settings-button{line-height:30px;font-size:14px;text-transform:uppercase;position:relative}.bx-header-settings-button[data-update-available]::before{content:\'🌟\' !important;line-height:var(--bx-button-height);display:inline-block;margin-left:4px}.bx-key-binding-dialog-overlay{position:fixed;inset:0;z-index:var(--bx-key-binding-dialog-overlay-z-index);background:#000;opacity:50%}.bx-key-binding-dialog{display:flex;flex-flow:column;max-height:90vh;position:fixed;top:50%;left:50%;margin-right:-50%;transform:translate(-50%,-50%);min-width:420px;padding:16px;border-radius:8px;z-index:var(--bx-key-binding-dialog-z-index);background:#1a1b1e;color:#fff;font-weight:400;font-size:16px;font-family:var(--bx-normal-font);box-shadow:0 0 6px #000;user-select:none;-webkit-user-select:none}.bx-key-binding-dialog *:focus{outline:none !important}.bx-key-binding-dialog h2{margin-bottom:12px;color:#fff;display:block;font-family:var(--bx-title-font);font-size:32px;font-weight:400;line-height:var(--bx-button-height)}.bx-key-binding-dialog > div{overflow:auto;padding:2px 0}.bx-key-binding-dialog > button{padding:8px 32px;margin:10px auto 0;border:none;border-radius:4px;display:block;background-color:#2d3036;text-align:center;color:#fff;text-transform:uppercase;font-family:var(--bx-title-font);font-weight:400;line-height:18px;font-size:14px}@media (hover:hover){.bx-key-binding-dialog > button:hover{background-color:#515863}}.bx-key-binding-dialog > button:focus{background-color:#515863}.bx-key-binding-dialog ul{margin-bottom:1rem}.bx-key-binding-dialog ul li{display:none}.bx-key-binding-dialog ul[data-flags*="[1]"] > li[data-flag="1"],.bx-key-binding-dialog ul[data-flags*="[2]"] > li[data-flag="2"],.bx-key-binding-dialog ul[data-flags*="[4]"] > li[data-flag="4"],.bx-key-binding-dialog ul[data-flags*="[8]"] > li[data-flag="8"]{display:list-item}@media screen and (max-width:450px){.bx-key-binding-dialog{min-width:100%}}.bx-navigation-dialog{position:absolute;z-index:var(--bx-navigation-dialog-z-index);font-family:var(--bx-title-font)}.bx-navigation-dialog *:focus{outline:none !important}.bx-navigation-dialog select:disabled{-webkit-appearance:none;text-align-last:right;text-align:right;color:#fff;background:#131416;border:none;border-radius:4px;padding:0 5px}.bx-navigation-dialog .bx-focusable::after{border-radius:4px}.bx-navigation-dialog .bx-focusable:focus::after{top:0;left:0;right:0;bottom:0}.bx-navigation-dialog-overlay{position:fixed;background:rgba(11,11,11,0.89);top:0;left:0;right:0;bottom:0;z-index:var(--bx-navigation-dialog-overlay-z-index)}.bx-navigation-dialog-overlay[data-is-playing="true"]{background:transparent}.bx-centered-dialog{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#fff;background:#1a1b1e;border-radius:10px;min-width:min(calc(100vw - 20px), 500px);max-width:calc(100vw - 20px);margin:0 0 0 auto;padding:16px;max-height:95vh;flex-direction:column;overflow:hidden;display:flex;flex-direction:column}.bx-centered-dialog .bx-dialog-title{display:flex;flex-direction:row;align-items:center;margin-bottom:10px}.bx-centered-dialog .bx-dialog-title p{padding:0;margin:0;flex:1;font-size:1.5rem;font-weight:bold}.bx-centered-dialog .bx-dialog-title button{flex-shrink:0}.bx-centered-dialog .bx-dialog-content{flex:1;padding:6px;overflow:auto;overflow-x:hidden}.bx-centered-dialog .bx-dialog-preset-tools{display:flex;margin-bottom:12px;gap:6px}.bx-centered-dialog .bx-dialog-preset-tools button{align-self:center;min-height:50px}.bx-centered-dialog .bx-default-preset-note{font-size:12px;font-style:italic;text-align:center;margin-bottom:10px}.bx-centered-dialog input,.bx-settings-dialog input{accent-color:var(--bx-primary-button-color)}.bx-centered-dialog input:focus,.bx-settings-dialog input:focus{accent-color:var(--bx-danger-button-color)}.bx-centered-dialog select:disabled,.bx-settings-dialog select:disabled{-webkit-appearance:none;background:transparent;text-align-last:right;border:none;color:#fff}.bx-centered-dialog select option:disabled,.bx-settings-dialog select option:disabled{display:none}.bx-centered-dialog input[type=checkbox]:focus,.bx-settings-dialog input[type=checkbox]:focus,.bx-centered-dialog select:focus,.bx-settings-dialog select:focus{filter:drop-shadow(1px 0 0 #fff) drop-shadow(-1px 0 0 #fff) drop-shadow(0 1px 0 #fff) drop-shadow(0 -1px 0 #fff)}.bx-centered-dialog a,.bx-settings-dialog a{color:#1c9d1c;text-decoration:none}.bx-centered-dialog a:hover,.bx-settings-dialog a:hover,.bx-centered-dialog a:focus,.bx-settings-dialog a:focus{color:#5dc21e}.bx-centered-dialog label,.bx-settings-dialog label{margin:0}.bx-controller-shortcuts-manager-container .bx-shortcut-note{margin-top:10px;font-size:14px;text-align:center}.bx-controller-shortcuts-manager-container .bx-shortcut-row{display:flex;gap:10px;margin-bottom:10px;align-items:center}.bx-controller-shortcuts-manager-container .bx-shortcut-row label.bx-prompt{flex-shrink:0;font-size:32px;margin:0}.bx-controller-shortcuts-manager-container .bx-shortcut-row label.bx-prompt::first-letter{letter-spacing:6px}.bx-controller-shortcuts-manager-container select:disabled{text-align:left;text-align-last:left}.bx-keyboard-shortcuts-manager-container{display:flex;flex-direction:column;gap:16px}.bx-keyboard-shortcuts-manager-container fieldset{background:#2a2a2a;border:1px solid #2a2a2a;border-radius:4px;padding:4px}.bx-keyboard-shortcuts-manager-container legend{width:auto;padding:4px 8px;margin:0 4px 4px;background:#004f87;box-shadow:0 2px 0 #071e3d;border-radius:4px;font-size:14px;font-weight:bold;text-transform:uppercase}.bx-keyboard-shortcuts-manager-container .bx-settings-row{background:none;padding:10px}.bx-settings-dialog{display:flex;position:fixed;top:0;right:0;bottom:0;opacity:.98;user-select:none;-webkit-user-select:none}.bx-settings-dialog .bx-settings-reload-note{font-size:.8rem;display:block;padding:8px;font-style:italic;font-weight:normal;height:var(--bx-button-height)}.bx-settings-tabs-container{position:fixed;width:48px;max-height:100vh;display:flex;flex-direction:column}.bx-settings-tabs-container > div:last-of-type{display:flex;flex-direction:column;align-items:end}.bx-settings-tabs-container > div:last-of-type button{flex-shrink:0;border-top-right-radius:0;border-bottom-right-radius:0;margin-top:8px;height:unset;padding:8px 10px}.bx-settings-tabs-container > div:last-of-type button svg{width:16px;height:16px}.bx-settings-tabs{display:flex;flex-direction:column;border-radius:0 0 0 8px;box-shadow:0 0 6px #000;overflow:overlay;flex:1}.bx-settings-tabs svg{width:24px;height:24px;padding:10px;flex-shrink:0;box-sizing:content-box;background:#131313;cursor:pointer;border-left:4px solid #1e1e1e}.bx-settings-tabs svg.bx-active{background:#222;border-color:#008746}.bx-settings-tabs svg:not(.bx-active):hover{background:#2f2f2f;border-color:#484848}.bx-settings-tabs svg:focus{border-color:#fff}.bx-settings-tabs svg[data-group=global][data-need-refresh=true]{background:var(--bx-danger-button-color) !important}.bx-settings-tabs svg[data-group=global][data-need-refresh=true]:hover{background:var(--bx-danger-button-hover-color) !important}.bx-settings-tab-contents{flex-direction:column;margin-left:48px;width:450px;background:#1a1b1e;color:#fff;font-weight:400;font-size:16px;font-family:var(--bx-title-font);text-align:center;box-shadow:0 0 6px #000;overflow:overlay;z-index:1}.bx-settings-tab-contents .bx-top-buttons{display:flex;flex-direction:column;gap:8px;margin-bottom:8px}.bx-settings-tab-contents .bx-top-buttons .bx-button{display:block}.bx-settings-tab-contents h2{margin:16px 0 8px 0;display:flex;align-items:center}.bx-settings-tab-contents h2:first-of-type{margin-top:0}.bx-settings-tab-contents h2 span{display:inline-block;font-size:20px;font-weight:bold;text-align:left;flex:1;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;min-height:var(--bx-button-height);align-content:center}@media (max-width:500px){.bx-settings-tab-contents{width:calc(100vw - 48px)}}.bx-settings-row{display:flex;gap:10px;padding:16px 10px;background:#2a2a2a;border-bottom:1px solid #343434}.bx-settings-row:hover,.bx-settings-row:focus-within{background-color:#242424}.bx-settings-row:not(:has(> input[type=checkbox])){flex-wrap:wrap}.bx-settings-row > span.bx-settings-label{font-size:14px;display:block;text-align:left;align-self:center;margin-bottom:0 !important;flex:1}.bx-settings-row > span.bx-settings-label svg{width:20px;height:20px;margin-inline-end:8px}.bx-settings-row > span.bx-settings-label + *{margin:0 0 0 auto}.bx-settings-row[data-multi-lines="true"]{flex-direction:column}.bx-settings-row[data-multi-lines="true"] > span.bx-settings-label{align-self:start}.bx-settings-row[data-multi-lines="true"] > span.bx-settings-label + *{margin:unset}.bx-settings-row.bx-settings-important-row{background:#733b00}.bx-settings-dialog-note{display:block;color:#afafb0;font-size:12px;font-weight:lighter;font-style:italic}.bx-settings-dialog-note:not(:has(a)){margin-top:4px}.bx-settings-dialog-note a{display:inline-block;padding:4px}.bx-settings-custom-user-agent{display:block;width:100%;padding:6px}.bx-donation-link{display:block;text-align:center;text-decoration:none;height:20px;line-height:20px;font-size:14px;margin-top:10px;margin-bottom:10px}.bx-debug-info button{margin-top:10px}.bx-debug-info pre{margin-top:10px;cursor:copy;color:#fff;padding:8px;border:1px solid #2d2d2d;background:#212121;white-space:break-spaces;text-align:left}.bx-debug-info pre:hover{background:#272727}.bx-settings-app-version{margin-top:10px;text-align:center;color:#747474;font-size:12px}.bx-note-unsupported{display:block;font-size:12px;font-style:italic;font-weight:normal;color:#828282}.bx-settings-tab-content{padding:10px}.bx-settings-tab-content > div *:not(.bx-settings-row):has(+ .bx-settings-row) + .bx-settings-row:has(+ .bx-settings-row){border-top-left-radius:6px;border-top-right-radius:6px}.bx-settings-tab-content > div .bx-settings-row:not(:has(+ .bx-settings-row)){border:none;border-bottom-left-radius:6px;border-bottom-right-radius:6px}.bx-settings-tab-content > div *:not(.bx-settings-row):has(+ .bx-settings-row) + .bx-settings-row:not(:has(+ .bx-settings-row)){border:none;border-radius:6px}.bx-settings-tab-content:not([data-game-id="-1"]) .bx-settings-row[data-override=true],.bx-settings-tab-content:not([data-game-id="-1"]) .bx-settings-row:has(*[data-override=true]){border-left:4px solid #ffa500 !important;border-top-left-radius:0 !important;border-bottom-left-radius:0 !important;padding-left:6px !important}.bx-suggest-toggler{text-align:left;display:flex;border-radius:4px;overflow:hidden;background:#003861;height:45px;align-items:center}.bx-suggest-toggler label{flex:1;align-content:center;padding:0 10px;background:#004f87;height:100%}.bx-suggest-toggler span{display:inline-block;align-self:center;padding:10px;width:45px;text-align:center}.bx-suggest-toggler:hover,.bx-suggest-toggler:focus{cursor:pointer;background:#005da1}.bx-suggest-toggler:hover label,.bx-suggest-toggler:focus label{background:#006fbe}.bx-suggest-toggler[bx-open] span{transform:rotate(90deg)}.bx-suggest-toggler[bx-open]+ .bx-suggest-box{display:block}.bx-suggest-box{display:none}.bx-suggest-wrapper{display:flex;flex-direction:column;gap:10px;margin:10px}.bx-suggest-note{font-size:11px;color:#8c8c8c;font-style:italic;font-weight:100}.bx-suggest-link{font-size:14px;display:inline-block;margin-top:4px;padding:4px}.bx-suggest-row{display:flex;flex-direction:row;gap:10px}.bx-suggest-row label{flex:1;overflow:overlay;border-radius:4px}.bx-suggest-row label .bx-suggest-label{background:#323232;padding:4px 10px;font-size:12px;text-align:left}.bx-suggest-row label .bx-suggest-value{padding:6px;font-size:14px}.bx-suggest-row label .bx-suggest-value.bx-suggest-change{background-color:var(--bx-warning-color)}.bx-suggest-row.bx-suggest-ok input{visibility:hidden}.bx-suggest-row.bx-suggest-ok .bx-suggest-label{background-color:#008114}.bx-suggest-row.bx-suggest-ok .bx-suggest-value{background-color:#13a72a}.bx-suggest-row.bx-suggest-change .bx-suggest-label{background-color:#a65e08}.bx-suggest-row.bx-suggest-change .bx-suggest-value{background-color:#d57f18}.bx-suggest-row.bx-suggest-change:hover label{cursor:pointer}.bx-suggest-row.bx-suggest-change:hover .bx-suggest-label{background-color:#995707}.bx-suggest-row.bx-suggest-change:hover .bx-suggest-value{background-color:#bd7115}.bx-suggest-row.bx-suggest-change input:not(:checked) + label{opacity:.5}.bx-suggest-row.bx-suggest-change input:not(:checked) + label .bx-suggest-label{background-color:#2a2a2a}.bx-suggest-row.bx-suggest-change input:not(:checked) + label .bx-suggest-value{background-color:#393939}.bx-suggest-row.bx-suggest-change:hover input:not(:checked) + label{opacity:1}.bx-suggest-row.bx-suggest-change:hover input:not(:checked) + label .bx-suggest-label{background-color:#202020}.bx-suggest-row.bx-suggest-change:hover input:not(:checked) + label .bx-suggest-value{background-color:#303030}.bx-sub-content-box{background:#161616;padding:10px;box-shadow:0 0 12px #0f0f0f inset;border-radius:10px}.bx-settings-row .bx-sub-content-box{background:#202020;padding:12px;box-shadow:0 0 4px #000 inset;border-radius:6px}.bx-controller-extra-settings[data-has-gamepad=true] > :first-child{display:none}.bx-controller-extra-settings[data-has-gamepad=true] > :last-child{display:block}.bx-controller-extra-settings[data-has-gamepad=false] > :first-child{display:block}.bx-controller-extra-settings[data-has-gamepad=false] > :last-child{display:none}.bx-controller-extra-settings .bx-controller-extra-wrapper{flex:1;min-width:1px}.bx-controller-extra-settings .bx-sub-content-box{flex:1;text-align:left;display:flex;flex-direction:column;margin-top:10px}.bx-controller-extra-settings .bx-sub-content-box > label{font-size:14px}.bx-preset-row{display:flex;gap:8px}.bx-preset-row .bx-select{flex:1}.bx-stream-settings-selection{margin-bottom:8px;position:sticky;z-index:1000;top:0}.bx-stream-settings-selection > div{display:flex;gap:8px;background:#222;padding:10px;border-bottom:4px solid #353638;box-shadow:0 0 6px #000;position:relative;z-index:1}.bx-stream-settings-selection > div .bx-select{flex:1}.bx-stream-settings-selection > div .bx-select label{font-weight:bold;font-size:1.1rem;line-height:initial}.bx-stream-settings-selection > div .bx-select label span{line-height:initial}.bx-stream-settings-selection > div .bx-select .bx-select-indicators{display:none}.bx-stream-settings-selection p{font-family:var(--bx-promptfont-font),var(--bx-normal-font);margin:0;font-size:13px;background:rgba(80,80,80,0.949);height:25px;line-height:23px;position:absolute;bottom:-25px;left:0;right:0;text-shadow:0 1px #000}.bx-toast{user-select:none;-webkit-user-select:none;position:fixed;left:50%;top:24px;transform:translate(-50%,0);background:#212121;border-radius:10px;color:#fff;z-index:var(--bx-toast-z-index);font-family:var(--bx-normal-font);border:2px solid #fff;display:flex;align-items:center;opacity:0;overflow:clip;transition:opacity .2s ease-in;box-shadow:0 0 6px #000}.bx-toast.bx-show{opacity:.95}.bx-toast.bx-hide{opacity:0;pointer-events:none}.bx-toast-msg{font-size:14px;display:inline-block;padding:12px 16px;white-space:pre}.bx-toast-status{font-weight:bold;font-size:14px;text-transform:uppercase;display:inline-block;background:#fff;padding:12px 16px;color:#212121;white-space:pre}.bx-wait-time-box{position:fixed;top:0;right:0;background-color:rgba(0,0,0,0.8);color:#fff;z-index:var(--bx-wait-time-box-z-index);padding:12px;border-radius:0 0 0 8px}.bx-wait-time-box label{display:block;text-transform:uppercase;text-align:right;font-size:12px;font-weight:bold;margin:0}.bx-wait-time-box span{display:block;font-family:var(--bx-monospaced-font);text-align:right;font-size:16px;margin-bottom:10px}.bx-wait-time-box span:last-of-type{margin-bottom:0}.bx-remote-play-settings{margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #2d2d2d;display:flex;flex-direction:column;gap:10px}.bx-remote-play-settings > div{display:flex;min-height:30px}.bx-remote-play-settings > div > label{flex:1;font-size:14px;align-self:center}.bx-remote-play-settings > div > label p{margin:4px 0 0;padding:0;color:#888;font-size:12px}.bx-remote-play-resolution{display:block}.bx-remote-play-resolution input[type="radio"]{accent-color:var(--bx-primary-button-color);margin-right:6px}.bx-remote-play-resolution input[type="radio"]:focus{accent-color:var(--bx-primary-button-hover-color)}.bx-remote-play-device-wrapper{display:flex;margin-bottom:12px;gap:10px}.bx-remote-play-device-wrapper:last-child{margin-bottom:2px}.bx-remote-play-device-info{flex:1;align-self:center}.bx-remote-play-device-name{font-size:14px;font-weight:bold;display:inline-block;vertical-align:middle}.bx-remote-play-console-type{font-size:8px;background:#004c87;color:#fff;display:inline-block;border-radius:8px;padding:2px 6px;margin-left:8px;vertical-align:middle}.bx-remote-play-power-state{color:#888;font-size:12px}.bx-remote-play-connect-button{min-height:100%}.bx-remote-play-buttons{display:flex;justify-content:space-between}select.bx-select{min-height:30px}div.bx-select{display:flex;align-items:stretch;flex:0 1 auto;gap:8px}div.bx-select select:disabled ~ button{display:none}div.bx-select select:disabled ~ div{background:#131416;color:#fff;pointer-events:none}div.bx-select select:disabled ~ div .bx-select-indicators{visibility:hidden}div.bx-select > div,div.bx-select button.bx-select-value{min-width:120px;text-align:left;line-height:24px;vertical-align:middle;background:#fff;color:#000;border-radius:4px;padding:2px 8px;display:flex;flex:1;flex-direction:column}div.bx-select > div{min-height:24px}div.bx-select > div input{display:inline-block;margin-right:8px}div.bx-select > div label{margin-bottom:0;font-size:14px;width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-height:15px}div.bx-select > div label span{display:block;font-size:10px;font-weight:bold;text-align:left;line-height:20px;white-space:pre;min-height:15px;align-content:center}div.bx-select button.bx-select-value{border:none;cursor:pointer;min-height:30px;font-size:.9rem;align-items:center}div.bx-select button.bx-select-value > div{display:flex;width:100%}div.bx-select button.bx-select-value span{flex:1;text-align:left;display:inline-block}div.bx-select button.bx-select-value input{margin:0 4px;accent-color:var(--bx-primary-button-color);pointer-events:none}div.bx-select button.bx-select-value:hover input,div.bx-select button.bx-select-value:focus input{accent-color:var(--bx-danger-button-color)}div.bx-select button.bx-select-value:hover::after,div.bx-select button.bx-select-value:focus::after{border-color:#4d4d4d !important}div.bx-select button.bx-button{border:none;width:24px;height:auto;padding:0;color:#fff;border-radius:4px;font-weight:bold;font-size:12px;font-family:var(--bx-monospaced-font);flex-shrink:0}div.bx-select button.bx-button span{line-height:unset}div.bx-select[data-controller-friendly=true] > div{box-sizing:content-box}div.bx-select[data-controller-friendly=true] select{position:absolute !important;top:-9999px !important;left:-9999px !important;visibility:hidden !important}div.bx-select[data-controller-friendly=false]{position:relative}div.bx-select[data-controller-friendly=false] > div{box-sizing:border-box}div.bx-select[data-controller-friendly=false] > div label{margin-right:24px}div.bx-select[data-controller-friendly=false] select:disabled{display:none}div.bx-select[data-controller-friendly=false] select:not(:disabled){cursor:pointer;position:absolute;top:0;right:0;bottom:0;display:block;opacity:0;z-index:calc(var(--bx-settings-z-index) + 1)}div.bx-select[data-controller-friendly=false] select:not(:disabled):hover + div{background:#f0f0f0}div.bx-select[data-controller-friendly=false] select:not(:disabled) + div label::after{content:\'▾\';font-size:14px;position:absolute;right:8px;pointer-events:none}.bx-select-indicators{display:flex;height:4px;gap:2px;margin-bottom:2px}.bx-select-indicators span{content:\' \';display:inline-block;flex:1;background:#cfcfcf;border-radius:4px;min-width:1px}.bx-select-indicators span[data-highlighted]{background:#9c9c9c;min-width:6px}.bx-select-indicators span[data-selected]{background:#aacfe7}.bx-select-indicators span[data-highlighted][data-selected]{background:#5fa3d0}.bx-guide-home-achievements-progress{display:flex;gap:10px;flex-direction:row}.bx-guide-home-achievements-progress .bx-button{margin-bottom:0 !important}body[data-bx-media-type=tv] .bx-guide-home-achievements-progress{flex-direction:column}body:not([data-bx-media-type=tv]) .bx-guide-home-achievements-progress{flex-direction:row}body:not([data-bx-media-type=tv]) .bx-guide-home-achievements-progress > button:first-of-type{flex:1}body:not([data-bx-media-type=tv]) .bx-guide-home-achievements-progress > button:last-of-type{width:40px}body:not([data-bx-media-type=tv]) .bx-guide-home-achievements-progress > button:last-of-type span{display:none}.bx-guide-home-buttons > div{display:flex;flex-direction:row;gap:12px}body[data-bx-media-type=tv] .bx-guide-home-buttons > div{flex-direction:column}body[data-bx-media-type=tv] .bx-guide-home-buttons > div button{margin-bottom:0 !important}body:not([data-bx-media-type=tv]) .bx-guide-home-buttons > div button span{display:none}.bx-guide-home-buttons[data-is-playing="true"] button[data-state=\'normal\']{display:none}.bx-guide-home-buttons[data-is-playing="false"] button[data-state=\'playing\']{display:none}#game-stream div[class^=StreamMenu-module__menuContainer] > div[class^=Menu-module]{overflow:visible}.bx-stream-menu-button-on{fill:#000 !important;background-color:#2d2d2d !important;color:#000 !important}.bx-stream-refresh-button{top:calc(env(safe-area-inset-top, 0px) + 10px + 50px) !important}body[data-media-type=default] .bx-stream-refresh-button{left:calc(env(safe-area-inset-left, 0px) + 11px) !important}body[data-media-type=tv] .bx-stream-refresh-button{top:calc(var(--gds-focus-borderSize) + 80px) !important}.bx-stream-home-button{top:calc(env(safe-area-inset-top, 0px) + 10px + 50px * 2) !important}body[data-media-type=default] .bx-stream-home-button{left:calc(env(safe-area-inset-left, 0px) + 12px) !important}body[data-media-type=tv] .bx-stream-home-button{top:calc(var(--gds-focus-borderSize) + 80px * 2) !important}div[data-testid=media-container][data-position=center]{display:flex}div[data-testid=media-container][data-position=top] video,div[data-testid=media-container][data-position=top] canvas{top:0}div[data-testid=media-container][data-position=bottom] video,div[data-testid=media-container][data-position=bottom] canvas{bottom:0}#game-stream video{margin:auto;align-self:center;background:#000;position:absolute;left:0;right:0}#game-stream canvas{align-self:center;margin:auto;position:absolute;left:0;right:0}#game-stream.bx-taking-screenshot:before{animation:bx-anim-taking-screenshot .5s ease;content:\' \';position:absolute;width:100%;height:100%;z-index:var(--bx-screenshot-animation-z-index)}#gamepass-dialog-root div[class^=Guide-module__guide] .bx-button{overflow:visible;margin-bottom:12px}@-moz-keyframes bx-anim-taking-screenshot{0%{border:0 solid rgba(255,255,255,0.502)}50%{border:8px solid rgba(255,255,255,0.502)}100%{border:0 solid rgba(255,255,255,0.502)}}@-webkit-keyframes bx-anim-taking-screenshot{0%{border:0 solid rgba(255,255,255,0.502)}50%{border:8px solid rgba(255,255,255,0.502)}100%{border:0 solid rgba(255,255,255,0.502)}}@-o-keyframes bx-anim-taking-screenshot{0%{border:0 solid rgba(255,255,255,0.502)}50%{border:8px solid rgba(255,255,255,0.502)}100%{border:0 solid rgba(255,255,255,0.502)}}@keyframes bx-anim-taking-screenshot{0%{border:0 solid rgba(255,255,255,0.502)}50%{border:8px solid rgba(255,255,255,0.502)}100%{border:0 solid rgba(255,255,255,0.502)}}.bx-number-stepper{text-align:center}.bx-number-stepper > div{display:flex;align-items:center}.bx-number-stepper > div span{flex:1;display:inline-block;min-width:40px;font-family:var(--bx-monospaced-font);white-space:pre;font-size:13px;margin:0 4px}.bx-number-stepper > div button{flex-shrink:0;border:none;width:24px;height:24px;margin:0;line-height:24px;background-color:var(--bx-default-button-color);color:#fff;border-radius:4px;font-weight:bold;font-size:14px;font-family:var(--bx-monospaced-font)}@media (hover:hover){.bx-number-stepper > div button:hover{background-color:var(--bx-default-button-hover-color)}}.bx-number-stepper > div button:active{background-color:var(--bx-default-button-hover-color)}.bx-number-stepper > div button:disabled + span{font-family:var(--bx-title-font)}.bx-number-stepper input[type=range]{display:block;margin:8px 0 2px auto;min-width:180px;width:100%;color:#959595 !important}.bx-number-stepper input[type=range]:disabled,.bx-number-stepper button:disabled{display:none}.bx-number-stepper[data-disabled=true] input[type=range],.bx-number-stepper[disabled=true] input[type=range],.bx-number-stepper[data-disabled=true] button,.bx-number-stepper[disabled=true] button{display:none}.bx-dual-number-stepper > span{display:block;font-family:var(--bx-monospaced-font);font-size:13px;white-space:pre;margin:0 4px;text-align:center}.bx-dual-number-stepper > div input[type=range]{display:block;width:100%;min-width:180px;background:transparent;color:#959595 !important;appearance:none;padding:8px 0}.bx-dual-number-stepper > div input[type=range]::-webkit-slider-runnable-track{background:linear-gradient(90deg,#fff var(--from),var(--bx-primary-button-color) var(--from) var(--to),#fff var(--to) 100%);height:8px;border-radius:2px}.bx-dual-number-stepper > div input[type=range]::-moz-range-track{background:linear-gradient(90deg,#fff var(--from),var(--bx-primary-button-color) var(--from) var(--to),#fff var(--to) 100%);height:8px;border-radius:2px}.bx-dual-number-stepper > div input[type=range]::-webkit-slider-thumb{margin-top:-4px;appearance:none;width:4px;height:16px;background:#00b85f;border:none;border-radius:2px}.bx-dual-number-stepper > div input[type=range]::-moz-range-thumb{margin-top:-4px;appearance:none;width:4px;height:16px;background:#00b85f;border:none;border-radius:2px}.bx-dual-number-stepper > div input[type=range]:hover::-webkit-slider-runnable-track,.bx-dual-number-stepper > div input[type=range].bx-dual-number-stepper > div input[type=range]:active::-webkit-slider-runnable-track,.bx-dual-number-stepper > div input[type=range]:focus::-webkit-slider-runnable-track{background:linear-gradient(90deg,#fff var(--from),#006635 var(--from) var(--to),#fff var(--to) 100%)}.bx-dual-number-stepper > div input[type=range]:hover::-moz-range-track,.bx-dual-number-stepper > div input[type=range].bx-dual-number-stepper > div input[type=range]:active::-moz-range-track,.bx-dual-number-stepper > div input[type=range]:focus::-moz-range-track{background:linear-gradient(90deg,#fff var(--from),#006635 var(--from) var(--to),#fff var(--to) 100%)}.bx-dual-number-stepper > div input[type=range]:hover::-webkit-slider-thumb,.bx-dual-number-stepper > div input[type=range].bx-dual-number-stepper > div input[type=range]:active::-webkit-slider-thumb,.bx-dual-number-stepper > div input[type=range]:focus::-webkit-slider-thumb{background:#fb3232}.bx-dual-number-stepper > div input[type=range]:hover::-moz-range-thumb,.bx-dual-number-stepper > div input[type=range].bx-dual-number-stepper > div input[type=range]:active::-moz-range-thumb,.bx-dual-number-stepper > div input[type=range]:focus::-moz-range-thumb{background:#fb3232}.bx-dual-number-stepper[data-disabled=true] input[type=range],.bx-dual-number-stepper[disabled=true] input[type=range]{display:none}#bx-game-bar{z-index:var(--bx-game-bar-z-index);position:fixed;bottom:0;width:40px;height:90px;overflow:visible;cursor:pointer}#bx-game-bar > svg{display:none;pointer-events:none;position:absolute;height:28px;margin-top:16px}@media (hover:hover){#bx-game-bar:hover > svg{display:block}}#bx-game-bar .bx-game-bar-container{opacity:0;position:absolute;display:flex;overflow:hidden;background:rgba(26,27,30,0.91);box-shadow:0 0 6px #1c1c1c;transition:opacity .1s ease-in}#bx-game-bar .bx-game-bar-container.bx-show{opacity:.9}#bx-game-bar .bx-game-bar-container.bx-show + svg{display:none !important}#bx-game-bar .bx-game-bar-container.bx-hide{opacity:0;pointer-events:none}#bx-game-bar .bx-game-bar-container button{width:60px;height:60px;border-radius:0}#bx-game-bar .bx-game-bar-container button svg{width:28px;height:28px;transition:transform .08s ease 0s}#bx-game-bar .bx-game-bar-container button:hover{border-radius:0}#bx-game-bar .bx-game-bar-container button:active svg{transform:scale(.75)}#bx-game-bar .bx-game-bar-container button.bx-activated{background-color:#fff}#bx-game-bar .bx-game-bar-container button.bx-activated svg{filter:invert(1)}#bx-game-bar .bx-game-bar-container div[data-activated] button{display:none}#bx-game-bar .bx-game-bar-container div[data-activated=\'false\'] button:first-of-type{display:block}#bx-game-bar .bx-game-bar-container div[data-activated=\'true\'] button:last-of-type{display:block}#bx-game-bar[data-position="bottom-left"]{left:0;direction:ltr}#bx-game-bar[data-position="bottom-left"] .bx-game-bar-container{border-radius:0 10px 10px 0}#bx-game-bar[data-position="bottom-right"]{right:0;direction:rtl}#bx-game-bar[data-position="bottom-right"] .bx-game-bar-container{direction:ltr;border-radius:10px 0 0 10px}.bx-badges{margin-left:0;user-select:none;-webkit-user-select:none}.bx-badge{border:none;display:inline-block;line-height:24px;color:#fff;font-family:var(--bx-title-font-semibold);font-size:14px;font-weight:400;margin:0 8px 8px 0;box-shadow:0 0 6px #000;border-radius:4px}.bx-badge-name{background-color:#2d3036;border-radius:4px 0 0 4px}.bx-badge-name svg{width:16px;height:16px}.bx-badge-value{background-color:#808080;border-radius:0 4px 4px 0}.bx-badge-name,.bx-badge-value{display:inline-block;padding:0 8px;line-height:30px;vertical-align:bottom}.bx-badge-battery[data-charging=true] span:first-of-type::after{content:\' ⚡️\'}div[class^=StreamMenu-module__container] .bx-badges{position:absolute;max-width:500px}#gamepass-dialog-root .bx-badges{position:fixed;top:60px;left:460px;max-width:500px}@media (min-width:568px) and (max-height:480px){#gamepass-dialog-root .bx-badges{position:unset;top:unset;left:unset;margin:8px 0}}.bx-stats-bar{display:flex;flex-direction:row;gap:8px;user-select:none;-webkit-user-select:none;position:fixed;top:0;background-color:#000;color:#fff;font-family:var(--bx-monospaced-font);font-size:.9rem;padding-left:8px;z-index:var(--bx-stats-bar-z-index);text-wrap:nowrap}.bx-stats-bar[data-stats*="[time]"] > .bx-stat-time,.bx-stats-bar[data-stats*="[play]"] > .bx-stat-play,.bx-stats-bar[data-stats*="[batt]"] > .bx-stat-batt,.bx-stats-bar[data-stats*="[res]"] > .bx-stat-res,.bx-stats-bar[data-stats*="[fps]"] > .bx-stat-fps,.bx-stats-bar[data-stats*="[ping]"] > .bx-stat-ping,.bx-stats-bar[data-stats*="[jit]"] > .bx-stat-jit,.bx-stats-bar[data-stats*="[btr]"] > .bx-stat-btr,.bx-stats-bar[data-stats*="[dt]"] > .bx-stat-dt,.bx-stats-bar[data-stats*="[pl]"] > .bx-stat-pl,.bx-stats-bar[data-stats*="[fl]"] > .bx-stat-fl,.bx-stats-bar[data-stats*="[dl]"] > .bx-stat-dl,.bx-stats-bar[data-stats*="[ul]"] > .bx-stat-ul{display:inline-flex;align-items:baseline}.bx-stats-bar[data-stats$="[time]"] > .bx-stat-time,.bx-stats-bar[data-stats$="[play]"] > .bx-stat-play,.bx-stats-bar[data-stats$="[batt]"] > .bx-stat-batt,.bx-stats-bar[data-stats$="[res]"] > .bx-stat-res,.bx-stats-bar[data-stats$="[fps]"] > .bx-stat-fps,.bx-stats-bar[data-stats$="[ping]"] > .bx-stat-ping,.bx-stats-bar[data-stats$="[jit]"] > .bx-stat-jit,.bx-stats-bar[data-stats$="[btr]"] > .bx-stat-btr,.bx-stats-bar[data-stats$="[dt]"] > .bx-stat-dt,.bx-stats-bar[data-stats$="[pl]"] > .bx-stat-pl,.bx-stats-bar[data-stats$="[fl]"] > .bx-stat-fl,.bx-stats-bar[data-stats$="[dl]"] > .bx-stat-dl,.bx-stats-bar[data-stats$="[ul]"] > .bx-stat-ul{border-right:none}.bx-stats-bar::before{display:none;content:\'👀\';vertical-align:middle;margin-right:8px}.bx-stats-bar[data-display=glancing]::before{display:inline-block}.bx-stats-bar[data-position=top-left]{left:0;border-radius:0 0 4px 0}.bx-stats-bar[data-position=top-right]{right:0;border-radius:0 0 0 4px}.bx-stats-bar[data-position=top-center]{transform:translate(-50%,0);left:50%;border-radius:0 0 4px 4px}.bx-stats-bar[data-shadow=true]{background:none;filter:drop-shadow(1px 0 0 rgba(0,0,0,0.941)) drop-shadow(-1px 0 0 rgba(0,0,0,0.941)) drop-shadow(0 1px 0 rgba(0,0,0,0.941)) drop-shadow(0 -1px 0 rgba(0,0,0,0.941))}.bx-stats-bar > div{display:none;border-right:1px solid #fff;padding-right:8px}.bx-stats-bar label{margin:0 8px 0 0;font-family:var(--bx-title-font);font-size:70%;font-weight:bold;vertical-align:middle;cursor:help}.bx-stats-bar span{display:inline-block;text-align:right;vertical-align:middle;white-space:pre}.bx-stats-bar span[data-grade=good]{color:#6bffff}.bx-stats-bar span[data-grade=ok]{color:#fff16b}.bx-stats-bar span[data-grade=bad]{color:#ff5f5f}.bx-mkb-settings{display:flex;flex-direction:column;flex:1;padding-bottom:10px;overflow:hidden}.bx-mkb-pointer-lock-msg{user-select:none;-webkit-user-select:none;position:fixed;left:50%;bottom:40px;transform:translateX(-50%);margin:auto;background:#151515;z-index:var(--bx-mkb-pointer-lock-msg-z-index);color:#fff;font-weight:400;font-family:"Segoe UI",Arial,Helvetica,sans-serif;font-size:1.3rem;padding:12px;border-radius:8px;align-items:center;box-shadow:0 0 6px #000;min-width:300px;opacity:.9;display:flex;flex-direction:column;gap:10px}.bx-mkb-pointer-lock-msg:hover{opacity:1}.bx-mkb-pointer-lock-msg > p{margin:0;width:100%;font-size:22px;margin-bottom:4px;font-weight:bold;text-align:left}.bx-mkb-pointer-lock-msg > div{width:100%;display:flex;flex-direction:row;gap:10px}.bx-mkb-pointer-lock-msg > div button:first-of-type{flex-shrink:1}.bx-mkb-pointer-lock-msg > div button:last-of-type{flex-grow:1}.bx-mkb-key-row{display:flex;margin-bottom:10px;align-items:center;gap:20px}.bx-mkb-key-row label{margin-bottom:0;font-family:var(--bx-promptfont-font);font-size:32px;text-align:center}.bx-mkb-settings.bx-editing .bx-mkb-key-row button{background:#393939;border-radius:4px;border:none}.bx-mkb-settings.bx-editing .bx-mkb-key-row button:hover{background:#333;cursor:pointer}.bx-mkb-action-buttons > div{text-align:right;display:none}.bx-mkb-action-buttons button{margin-left:8px}.bx-mkb-settings:not(.bx-editing) .bx-mkb-action-buttons > div:first-child{display:block}.bx-mkb-settings.bx-editing .bx-mkb-action-buttons > div:last-child{display:block}.bx-mkb-note{display:block;margin:0 0 10px;font-size:12px;text-align:center}button.bx-binding-button{flex:1;min-height:38px;border:none;border-radius:4px;font-size:14px;color:#fff;display:flex;align-items:center;align-self:center;padding:0 6px}button.bx-binding-button:disabled{background:#131416;padding:0 8px}button.bx-binding-button:not(:disabled){border:2px solid transparent;border-top:none;border-bottom:4px solid #252525;background:#3b3b3b;cursor:pointer}button.bx-binding-button:not(:disabled):hover,button.bx-binding-button:not(:disabled).bx-focusable:focus{background:#20b217;border-bottom-color:#186c13}button.bx-binding-button:not(:disabled):active{background:#16900f;border-bottom:3px solid #0c4e08;border-left-width:2px;border-right-width:2px}button.bx-binding-button:not(:disabled).bx-focusable:focus::after{top:-6px;left:-8px;right:-8px;bottom:-10px}.bx-settings-row .bx-binding-button-wrapper button.bx-binding-button{min-width:60px}.bx-controller-customizations-container .bx-btn-detect{display:block;margin-bottom:20px}.bx-controller-customizations-container .bx-btn-detect.bx-monospaced{background:none;font-weight:bold;font-size:12px}.bx-controller-customizations-container .bx-buttons-grid{display:grid;grid-template-columns:auto auto;column-gap:20px;row-gap:10px;margin-bottom:20px}.bx-controller-key-row{display:flex;align-items:stretch}.bx-controller-key-row > label{margin-bottom:0;font-family:var(--bx-promptfont-font);font-size:32px;text-align:center;min-width:50px;flex-shrink:0;display:flex;align-self:center}.bx-controller-key-row > label::after{content:\'❯\';margin:0 12px;font-size:16px;align-self:center}.bx-controller-key-row .bx-select{width:100% !important}.bx-controller-key-row .bx-select > div{min-width:50px}.bx-controller-key-row .bx-select label{font-family:var(--bx-promptfont-font),var(--bx-normal-font);font-size:32px;text-align:center;margin-bottom:6px;height:40px;line-height:40px}.bx-controller-key-row:hover > label{color:#ffe64b}.bx-controller-key-row:hover > label::after{color:#fff}.bx-controller-customization-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.bx-controller-customization-summary span{font-family:var(--bx-promptfont);font-size:24px;border-radius:6px;background:#131313;color:#fff;display:inline-block;padding:2px;text-align:center}.bx-product-details-icons{padding:8px;border-radius:4px}.bx-product-details-icons svg{margin-right:8px}.bx-product-details-buttons{display:flex;gap:10px;flex-direction:row}.bx-product-details-buttons button{max-width:max-content;margin:10px 0 0 0;display:flex}@media (min-width:568px) and (max-height:480px){.bx-product-details-buttons{flex-direction:column}.bx-product-details-buttons button{margin:8px 0 0 10px}}', PREF_HIDE_SECTIONS = getGlobalPref("ui.hideSections"), selectorToHide = [];if (PREF_HIDE_SECTIONS.includes("news")) selectorToHide.push("#BodyContent > div[class*=CarouselRow-module]");if (getGlobalPref("ui.hideSections").includes("byog")) selectorToHide.push("#BodyContent > div[class*=ShowcaseRow-module__container___]");if (PREF_HIDE_SECTIONS.includes("all-games")) selectorToHide.push("#BodyContent div[class*=AllGamesRow-module__gridContainer]"), selectorToHide.push("#BodyContent div[class*=AllGamesRow-module__rowHeader]");if (PREF_HIDE_SECTIONS.includes("most-popular")) selectorToHide.push('#BodyContent div[class*=HomePage-module__bottomSpacing]:has(a[href="/play/gallery/popular"])');if (PREF_HIDE_SECTIONS.includes("touch")) selectorToHide.push('#BodyContent div[class*=HomePage-module__bottomSpacing]:has(a[href="/play/gallery/touch"])');if (PREF_HIDE_SECTIONS.includes("recently-added")) selectorToHide.push('#BodyContent div[class*=HomePage-module__bottomSpacing]:has(a[href="/play/gallery/recently-added"])');if (PREF_HIDE_SECTIONS.includes("genres")) selectorToHide.push("#BodyContent div[class*=HomePage-module__genresRow]");if (containsAll(PREF_HIDE_SECTIONS, ["recently-added", "leaving-soon", "genres", "all-games"])) selectorToHide.push("#BodyContent div[class*=GamePassPromoSection-module__container]");if (getGlobalPref("block.features").includes("friends")) selectorToHide.push("#gamepass-dialog-root div[class^=AchievementsPreview-module__container] + button[class*=HomeLandingPage-module__button]");if (selectorToHide) css += selectorToHide.join(",") + "{ display: none; }";if (getGlobalPref("ui.theme") === "dark-oled") css += 'body[data-theme=dark]{--gds-containerSolidAppBackground:#000 !important}div[aria-hidden=true][class^=BackgroundImageAbsoluteContainer][class*=ProductDetailPage-module__backgroundImageGradient]:after{background:radial-gradient(ellipse 100% 100% at 50% 0,rgba(21,21,23,0.549) 0,rgba(26,27,30,0.651) 32%,#000 100%) !important}a[href="/play/gallery/all-games"][class*=AllGamesRow-module__seeAllCloudGames]{background:none !important}';if (getGlobalPref("ui.reduceAnimations")) css += "div[class^=GameCard-module__gameTitleInnerWrapper],div[class^=ScrollArrows-module],div[class^=ContextMenu-module__][class*=Dropdown-module__dropdownWrapper]{animation:none !important;transition:none !important}";if (getGlobalPref("ui.systemMenu.hideHandle")) css += "#StreamHud div[class^=Grip-module__container]{visibility:hidden}@media (hover:hover){#StreamHud button[class^=GripHandle-module__container]:hover div[class^=Grip-module__container]{visibility:visible}}#StreamHud button[class^=GripHandle-module__container][aria-expanded=true] div[class^=Grip-module__container]{visibility:visible}#StreamHud button[class^=GripHandle-module__container][aria-expanded=false]{background-color:transparent !important}#StreamHud div[class^=StreamHUD-module__buttonsContainer]{padding:0 !important}";if (css += "#game-stream div[class*=StreamMenu-module__menu]{min-width:100vw !important}", getGlobalPref("ui.streamMenu.simplify")) css += "#game-stream div[class*=Menu-module__scrollable]{--bxStreamMenuItemSize:80px;--streamMenuItemSize:calc(var(--bxStreamMenuItemSize) + 40px) !important}.bx-badges{top:calc(var(--streamMenuItemSize) - 20px)}body[data-media-type=tv] .bx-badges{top:calc(var(--streamMenuItemSize) - 10px) !important}#game-stream button[class*=MenuItem-module__container]{min-width:auto !important;min-height:auto !important;width:var(--bxStreamMenuItemSize) !important;height:var(--bxStreamMenuItemSize) !important}#game-stream div[class*=MenuItem-module__label]{display:none !important}#game-stream svg[class*=MenuItem-module__icon]{width:36px;height:100% !important;padding:0 !important;margin:0 !important}";else css += "body[data-media-type=tv] .bx-badges{top:calc(var(--streamMenuItemSize) + 30px)}body:not([data-media-type=tv]) .bx-badges{top:calc(var(--streamMenuItemSize) + 20px)}body:not([data-media-type=tv]) button[class*=MenuItem-module__container]{min-width:auto !important;width:100px !important}body:not([data-media-type=tv]) button[class*=MenuItem-module__container]:nth-child(n+2){margin-left:10px !important}body:not([data-media-type=tv]) div[class*=MenuItem-module__label]{margin-left:8px !important;margin-right:8px !important}";if (getGlobalPref("ui.hideScrollbar")) css += "html{scrollbar-width:none}body::-webkit-scrollbar{display:none}";let $style = CE("style", !1, css);document.documentElement.appendChild($style);}
function preloadFonts() {let $link = CE("link", {rel: "preload",href: "https://redphx.github.io/better-xcloud/fonts/promptfont.otf",as: "font",type: "font/otf",crossorigin: ""});document.querySelector("head")?.appendChild($link);}
class MouseCursorHider {static instance;static getInstance() {if (typeof MouseCursorHider.instance > "u") if (!getGlobalPref("mkb.enabled") && getGlobalPref("mkb.cursor.hideIdle")) MouseCursorHider.instance = new MouseCursorHider;else MouseCursorHider.instance = null;return MouseCursorHider.instance;}timeoutId;isCursorVisible = !0;show() {document.body && (document.body.style.cursor = "unset"), this.isCursorVisible = !0;}hide() {document.body && (document.body.style.cursor = "none"), this.timeoutId = null, this.isCursorVisible = !1;}onMouseMove = (e) => {!this.isCursorVisible && this.show(), this.timeoutId && clearTimeout(this.timeoutId), this.timeoutId = window.setTimeout(this.hide, 3000);};start() {this.show(), document.addEventListener("mousemove", this.onMouseMove);}stop() {this.timeoutId && clearTimeout(this.timeoutId), this.timeoutId = null, document.removeEventListener("mousemove", this.onMouseMove), this.show();}}
function patchHistoryMethod(type) {let orig = window.history[type];return function(...args) {let dest = args && args[2] ? String(args[2]) : ""; if (dest.indexOf("/launch/") !== -1 || dest.indexOf("/consoles/launch/") !== -1) { return orig.apply(this, arguments); } return BxEvent.dispatch(window, BxEvent.POPSTATE, {arguments: args}), orig.apply(this, arguments);};}
function onHistoryChanged(e) {if (e && e.arguments && e.arguments[0] && e.arguments[0].origin === "better-xcloud") return; if (e && e.arguments && e.arguments[2] && String(e.arguments[2]).indexOf("/launch/") !== -1) return; if (window.location.pathname.indexOf("/consoles/launch/") !== -1 || window.location.pathname.indexOf("/launch/") !== -1) return; NavigationDialogManager.getInstance().hide(), LoadingScreen.reset(), BxEventBus.Stream.emit("state.stopped", {});}
function setCodecPreferences(sdp, preferredCodec) {let h264Pattern = /a=fmtp:(\d+).*profile-level-id=([0-9a-f]{6})/g, profilePrefix = preferredCodec === "high" ? "4d" : preferredCodec === "low" ? "420" : "42e", preferredCodecIds = [], matches = sdp.matchAll(h264Pattern) || [];for (let match of matches) {let id = match[1];if (match[2].startsWith(profilePrefix)) preferredCodecIds.push(id);}if (!preferredCodecIds.length) return sdp;let lines = sdp.split(`\r
`);for (let lineIndex = 0;lineIndex < lines.length; lineIndex++) {let line = lines[lineIndex];if (!line.startsWith("m=video")) continue;let tmp = line.trim().split(" "), ids = tmp.slice(3);ids = ids.filter((item2) => !preferredCodecIds.includes(item2)), ids = preferredCodecIds.concat(ids), lines[lineIndex] = tmp.slice(0, 3).concat(ids).join(" ");break;}return lines.join(`\r
`);}
function patchSdpBitrate(sdp, video, audio) {let lines = sdp.split(`\r
`), mediaSet = new Set;!!video && mediaSet.add("video"), !!audio && mediaSet.add("audio");let bitrate = {video,audio};for (let lineNumber = 0;lineNumber < lines.length; lineNumber++) {let media = "", line = lines[lineNumber];if (!line.startsWith("m=")) continue;for (let m of mediaSet)if (line.startsWith(`m=${m}`)) {media = m, mediaSet.delete(media);break;}if (!media) continue;let bLine = `b=AS:${bitrate[media]}`;while (lineNumber++, lineNumber < lines.length) {if (line = lines[lineNumber], line.startsWith("i=") || line.startsWith("c=")) continue;if (line.startsWith("b=AS:")) {lines[lineNumber] = bLine;break;}if (line.startsWith("m=")) {lines.splice(lineNumber, 0, bLine);break;}}}return lines.join(`\r
`);}
class WebGL2Player extends BaseCanvasPlayer {gl = null;resources = [];program = null;constructor($video) {super("webgl2", $video, "WebGL2Player");}updateCanvas() {console.log("updateCanvas", this.options);let gl = this.gl, program = this.program, filterId = this.toFilterId(this.options.processing);gl.uniform2f(gl.getUniformLocation(program, "iResolution"), this.$canvas.width, this.$canvas.height), gl.uniform1i(gl.getUniformLocation(program, "filterId"), filterId), gl.uniform1i(gl.getUniformLocation(program, "qualityMode"), this.options.processingMode === "quality" ? 1 : 0), gl.uniform1f(gl.getUniformLocation(program, "sharpenFactor"), this.options.sharpness / (this.options.processingMode === "quality" ? 1 : 1.2)), gl.uniform1f(gl.getUniformLocation(program, "brightness"), this.options.brightness / 100), gl.uniform1f(gl.getUniformLocation(program, "contrast"), this.options.contrast / 100), gl.uniform1f(gl.getUniformLocation(program, "saturation"), this.options.saturation / 100);}updateFrame() {let gl = this.gl;gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.$video), gl.drawArrays(gl.TRIANGLES, 0, 3);}async setupShaders() {let gl = this.$canvas.getContext("webgl2", {isBx: !0,antialias: !0,alpha: !1,depth: !1,preserveDrawingBuffer: !1,stencil: !1,powerPreference: getStreamPref("video.player.powerPreference")});this.gl = gl, gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferWidth);let vShader = gl.createShader(gl.VERTEX_SHADER);gl.shaderSource(vShader, `#version 300 es
in vec4 position;void main() {gl_Position = position;}`), gl.compileShader(vShader);let fShader = gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(fShader, `#version 300 es
precision mediump float;uniform sampler2D data;uniform vec2 iResolution;const int FILTER_UNSHARP_MASKING = 1;const int FILTER_CAS = 2;const float CAS_CONTRAST_PEAK = 0.8 * -3.0 + 8.0;const vec3 LUMINOSITY_FACTOR = vec3(0.299, 0.587, 0.114);uniform int filterId;uniform bool qualityMode;uniform float sharpenFactor;uniform float brightness;uniform float contrast;uniform float saturation;out vec4 fragColor;vec3 clarityBoost(sampler2D tex, vec2 coord, vec3 e) {vec2 texelSize = 1.0 / iResolution.xy;vec3 b = texture(tex, coord + texelSize * vec2(0, 1)).rgb;vec3 d = texture(tex, coord + texelSize * vec2(-1, 0)).rgb;vec3 f = texture(tex, coord + texelSize * vec2(1, 0)).rgb;vec3 h = texture(tex, coord + texelSize * vec2(0, -1)).rgb;vec3 a;vec3 c;vec3 g;vec3 i;if (filterId == FILTER_UNSHARP_MASKING || qualityMode) {a = texture(tex, coord + texelSize * vec2(-1, 1)).rgb;c = texture(tex, coord + texelSize * vec2(1, 1)).rgb;g = texture(tex, coord + texelSize * vec2(-1, -1)).rgb;i = texture(tex, coord + texelSize * vec2(1, -1)).rgb;}if (filterId == FILTER_UNSHARP_MASKING) {vec3 gaussianBlur = (a + c + g + i) * 1.0 + (b + d + f + h) * 2.0 + e * 4.0;gaussianBlur /= 16.0;return e + (e - gaussianBlur) * sharpenFactor / 3.0;}vec3 minRgb = min(min(min(d, e), min(f, b)), h);vec3 maxRgb = max(max(max(d, e), max(f, b)), h);if (qualityMode) {minRgb += min(min(a, c), min(g, i));maxRgb += max(max(a, c), max(g, i));}vec3 reciprocalMaxRgb = 1.0 / maxRgb;vec3 amplifyRgb = clamp(min(minRgb, 2.0 - maxRgb) * reciprocalMaxRgb, 0.0, 1.0);amplifyRgb = inversesqrt(amplifyRgb);vec3 weightRgb = -(1.0 / (amplifyRgb * CAS_CONTRAST_PEAK));vec3 reciprocalWeightRgb = 1.0 / (4.0 * weightRgb + 1.0);vec3 window = b + d + f + h;vec3 outColor = clamp((window * weightRgb + e) * reciprocalWeightRgb, 0.0, 1.0);return mix(e, outColor, sharpenFactor / 2.0);}void main() {vec2 uv = gl_FragCoord.xy / iResolution.xy;vec3 color = texture(data, uv).rgb;if (sharpenFactor > 0.0) {color = clarityBoost(data, uv, color);}color = mix(vec3(dot(color, LUMINOSITY_FACTOR)), color, saturation);color = contrast * (color - 0.5) + 0.5;color = brightness * color;fragColor = vec4(color, 1.0);}`), gl.compileShader(fShader);let program = gl.createProgram();if (this.program = program, gl.attachShader(program, vShader), gl.attachShader(program, fShader), gl.linkProgram(program), gl.useProgram(program), !gl.getProgramParameter(program, gl.LINK_STATUS)) console.error(`Link failed: ${gl.getProgramInfoLog(program)}`), console.error(`vs info-log: ${gl.getShaderInfoLog(vShader)}`), console.error(`fs info-log: ${gl.getShaderInfoLog(fShader)}`);this.updateCanvas();let buffer = gl.createBuffer();this.resources.push(buffer), gl.bindBuffer(gl.ARRAY_BUFFER, buffer), gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW), gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 2, gl.FLOAT, !1, 0, 0);let texture = gl.createTexture();this.resources.push(texture), gl.bindTexture(gl.TEXTURE_2D, texture), gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !0), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR), gl.uniform1i(gl.getUniformLocation(program, "data"), 0), gl.activeTexture(gl.TEXTURE0);}destroy() {super.destroy();let gl = this.gl;if (!gl) return;gl.getExtension("WEBGL_lose_context")?.loseContext(), gl.useProgram(null);for (let resource of this.resources)if (resource instanceof WebGLProgram) gl.deleteProgram(resource);else if (resource instanceof WebGLShader) gl.deleteShader(resource);else if (resource instanceof WebGLTexture) gl.deleteTexture(resource);else if (resource instanceof WebGLBuffer) gl.deleteBuffer(resource);this.gl = null;}refreshPlayer() {this.updateCanvas();}}
class VideoPlayer extends BaseStreamPlayer {$videoCss;$usmMatrix;constructor($video, logTag) {super("default", "video", $video, logTag);}init() {super.init();let xmlns = "http://www.w3.org/2000/svg", $svg = CE("svg", {id: "bx-video-filters",class: "bx-gone",xmlns}, CE("defs", { xmlns: "http://www.w3.org/2000/svg" }, CE("filter", {id: "bx-filter-usm",xmlns}, this.$usmMatrix = CE("feConvolveMatrix", {id: "bx-filter-usm-matrix",order: "3",xmlns}))));this.$videoCss = CE("style", { id: "bx-video-css" });let $fragment = document.createDocumentFragment();$fragment.append(this.$videoCss, $svg), document.documentElement.appendChild($fragment);}setupRendering() {}forceDrawFrame() {}updateCanvas() {}refreshPlayer() {let filters = this.getVideoPlayerFilterStyle(), videoCss = "";if (filters) videoCss += `filter: ${filters} !important;`;if (getGlobalPref("screenshot.applyFilters")) ScreenshotManager.getInstance().updateCanvasFilters(filters);let css = "";if (videoCss) css = `#game-stream video { ${videoCss} }`;this.$videoCss.textContent = css;}clearFilters() {this.$videoCss.textContent = "";}getVideoPlayerFilterStyle() {let filters = [], sharpness = this.options.sharpness || 0;if (this.options.processing === "usm" && sharpness != 0) {let matrix = `0 -1 0 -1 ${(7 - (sharpness / 2 - 1) * 0.5).toFixed(1)} -1 0 -1 0`;this.$usmMatrix?.setAttributeNS(null, "kernelMatrix", matrix), filters.push("url(#bx-filter-usm)");}let saturation = this.options.saturation || 100;if (saturation != 100) filters.push(`saturate(${saturation}%)`);let contrast = this.options.contrast || 100;if (contrast != 100) filters.push(`contrast(${contrast}%)`);let brightness = this.options.brightness || 100;if (brightness != 100) filters.push(`brightness(${brightness}%)`);return filters.join(" ");}}
class StreamPlayerManager {static instance;static getInstance = () => StreamPlayerManager.instance ?? (StreamPlayerManager.instance = new StreamPlayerManager);$video;videoPlayer;canvasPlayer;playerType = "default";constructor() {}setVideoElement($video) {this.$video = $video, this.videoPlayer = new VideoPlayer($video, "VideoPlayer"), this.videoPlayer.init();}resizePlayer() {let PREF_RATIO = getStreamPref("video.ratio"), $video = this.$video, isNativeTouchGame = STATES.currentStream.titleInfo?.details.hasNativeTouchSupport, targetWidth, targetHeight, targetObjectFit;if (PREF_RATIO.includes(":")) {let tmp = PREF_RATIO.split(":"), videoRatio = parseFloat(tmp[0]) / parseFloat(tmp[1]), width = 0, height = 0, parentRect = $video.parentElement.getBoundingClientRect();if (parentRect.width / parentRect.height > videoRatio) height = parentRect.height, width = height * videoRatio;else width = parentRect.width, height = width / videoRatio;width = Math.ceil(Math.min(parentRect.width, width)), height = Math.ceil(Math.min(parentRect.height, height)), $video.dataset.width = width.toString(), $video.dataset.height = height.toString();let $parent = $video.parentElement, position = getStreamPref("video.position");if ($parent.style.removeProperty("padding-top"), $parent.dataset.position = position, position === "top-half" || position === "bottom-half") {let padding = Math.floor((window.innerHeight - height) / 4);if (padding > 0) {if (position === "bottom-half") padding *= 3;$parent.style.paddingTop = padding + "px";}}targetWidth = `${width}px`, targetHeight = `${height}px`, targetObjectFit = PREF_RATIO === "16:9" ? "contain" : "fill";} else targetWidth = "100%", targetHeight = "100%", targetObjectFit = PREF_RATIO, $video.dataset.width = window.innerWidth.toString(), $video.dataset.height = window.innerHeight.toString();if ($video.style.width = targetWidth, $video.style.height = targetHeight, $video.style.objectFit = targetObjectFit, this.canvasPlayer) {let $canvas = this.canvasPlayer.getCanvas();$canvas.style.width = targetWidth, $canvas.style.height = targetHeight, $canvas.style.objectFit = targetObjectFit, $video.dispatchEvent(new Event("resize"));}if (isNativeTouchGame && this.playerType !== "default") window.BX_EXPOSED.streamSession.updateDimensions();}switchPlayerType(type, refreshPlayer = !1) {if (this.playerType !== type) {let videoClass = BX_FLAGS.DeviceInfo.deviceType === "android-tv" ? "bx-pixel" : "bx-gone";if (this.cleanUpCanvasPlayer(), type === "default") this.$video.classList.remove(videoClass);else {if (BX_FLAGS.EnableWebGPURenderer && type === "webgpu") this.canvasPlayer = new WebGPUPlayer(this.$video);else this.canvasPlayer = new WebGL2Player(this.$video);this.canvasPlayer.init(), this.videoPlayer.clearFilters(), this.$video.classList.add(videoClass);}this.playerType = type;}refreshPlayer && this.refreshPlayer();}updateOptions(options, refreshPlayer = !1) {(this.canvasPlayer || this.videoPlayer).updateOptions(options, refreshPlayer);}getPlayerElement(elementType) {if (typeof elementType > "u") elementType = this.playerType === "default" ? "video" : "canvas";if (elementType !== "video") return this.canvasPlayer?.getCanvas();return this.$video;}getCanvasPlayer() {return this.canvasPlayer;}refreshPlayer() {if (this.playerType === "default") this.videoPlayer.refreshPlayer();else ScreenshotManager.getInstance().updateCanvasFilters("none"), this.canvasPlayer?.refreshPlayer();this.resizePlayer();}getVideoPlayerFilterStyle() {throw Error("Method not implemented.");}cleanUpCanvasPlayer() {this.canvasPlayer?.destroy(), this.canvasPlayer = null;}destroy() {this.cleanUpCanvasPlayer();}}
function patchVideoApi() {let PREF_SKIP_SPLASH_VIDEO = getGlobalPref("ui.splashVideo.skip"), showFunc = function() {if (this.style.visibility = "visible", !this.videoWidth) return;let playerOptions = {processing: getStreamPref("video.processing"),processingMode: getStreamPref("video.processing.mode"),sharpness: getStreamPref("video.processing.sharpness"),saturation: getStreamPref("video.saturation"),contrast: getStreamPref("video.contrast"),brightness: getStreamPref("video.brightness")}, streamPlayerManager = StreamPlayerManager.getInstance();streamPlayerManager.setVideoElement(this), streamPlayerManager.updateOptions(playerOptions, !1), streamPlayerManager.switchPlayerType(getStreamPref("video.player.type")), STATES.currentStream.streamPlayerManager = streamPlayerManager, BxEventBus.Stream.emit("state.playing", {$video: this});}, nativePlay = HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.nativePlay = nativePlay, HTMLMediaElement.prototype.play = function() {if (this.className && this.className.startsWith("XboxSplashVideo")) {if (PREF_SKIP_SPLASH_VIDEO) return this.volume = 0, this.style.display = "none", this.dispatchEvent(new Event("ended")), new Promise(() => {});return nativePlay.apply(this);}let $parent = this.parentElement;if (!this.src && $parent?.dataset.testid === "media-container") this.addEventListener("loadedmetadata", showFunc, { once: !0 });return nativePlay.apply(this);};}
function patchRtcCodecs() {if (getGlobalPref("stream.video.codecProfile") === "default") return;if (typeof RTCRtpTransceiver > "u" || !("setCodecPreferences" in RTCRtpTransceiver.prototype)) return !1;}
function patchRtcPeerConnection() {let nativeCreateDataChannel = RTCPeerConnection.prototype.createDataChannel;RTCPeerConnection.prototype.createDataChannel = function() {let dataChannel = nativeCreateDataChannel.apply(this, arguments);return BxEventBus.Stream.emit("dataChannelCreated", { dataChannel }), dataChannel;};let maxVideoBitrateDef = getGlobalPrefDefinition("stream.video.maxBitrate"), maxVideoBitrate = getGlobalPref("stream.video.maxBitrate"), codec = getGlobalPref("stream.video.codecProfile");if (codec !== "default" || maxVideoBitrate < maxVideoBitrateDef.max) {let nativeSetLocalDescription = RTCPeerConnection.prototype.setLocalDescription;RTCPeerConnection.prototype.setLocalDescription = function(description) {if (codec !== "default") arguments[0].sdp = setCodecPreferences(arguments[0].sdp, codec);try {if (maxVideoBitrate < maxVideoBitrateDef.max && description) arguments[0].sdp = patchSdpBitrate(arguments[0].sdp, Math.round(maxVideoBitrate / 1000));} catch (e) {BxLogger.error("setLocalDescription", e);}return nativeSetLocalDescription.apply(this, arguments);};}let OrgRTCPeerConnection = window.RTCPeerConnection;window.RTCPeerConnection = function() {let conn = new OrgRTCPeerConnection;return STATES.currentStream.peerConnection = conn, conn.addEventListener("connectionstatechange", (e) => {BxLogger.info("connectionstatechange", conn.connectionState);}), conn;};}
function patchAudioContext() {let OrgAudioContext = window.AudioContext, nativeCreateGain = OrgAudioContext.prototype.createGain;window.AudioContext = function(options) {if (options && options.latencyHint) options.latencyHint = 0;let ctx = new OrgAudioContext(options);return BxLogger.info("patchAudioContext", ctx, options), ctx.createGain = function() {let gainNode = nativeCreateGain.apply(this);return gainNode.gain.value = getStreamPref("audio.volume") / 100, STATES.currentStream.audioGainNode = gainNode, gainNode;}, STATES.currentStream.audioContext = ctx, ctx;};}
function patchMeControl() {let overrideConfigs = {enableAADTelemetry: !1,enableTelemetry: !1,telEvs: "",oneDSUrl: ""}, MSA = {MeControl: {API: {setDisplayMode: () => {},setMobileState: () => {},addEventListener: () => {},removeEventListener: () => {}}}}, MeControl = {}, MsaHandler = {get(target, prop, receiver) {return target[prop];},set(obj, prop, value) {if (prop === "MeControl" && value.Config) value.Config = Object.assign(value.Config, overrideConfigs);return obj[prop] = value, !0;}}, MeControlHandler = {get(target, prop, receiver) {return target[prop];},set(obj, prop, value) {if (prop === "Config") value = Object.assign(value, overrideConfigs);return obj[prop] = value, !0;}};window.MSA = new Proxy(MSA, MsaHandler), window.MeControl = new Proxy(MeControl, MeControlHandler);}
function disableAdobeAudienceManager() {Object.defineProperty(window, "adobe", {get() {return Object.freeze({});}});}
function patchCanvasContext() {let nativeGetContext = HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext = function(contextType, contextAttributes) {if (contextType.includes("webgl")) {if (contextAttributes = contextAttributes || {}, !contextAttributes.isBx) {if (contextAttributes.antialias = !1, contextAttributes.powerPreference === "high-performance") contextAttributes.powerPreference = "low-power";}}return nativeGetContext.apply(this, [contextType, contextAttributes]);};}
function patchPointerLockApi() {Object.defineProperty(document, "fullscreenElement", {configurable: !0,get() {return document.documentElement;}}), HTMLElement.prototype.requestFullscreen = function(options) {return Promise.resolve();};let pointerLockElement = null;Object.defineProperty(document, "pointerLockElement", {configurable: !0,get() {return pointerLockElement;}}), HTMLElement.prototype.requestPointerLock = function() {pointerLockElement = document.documentElement, window.dispatchEvent(new Event(BxEvent.POINTER_LOCK_REQUESTED));}, Document.prototype.exitPointerLock = function() {pointerLockElement = null, window.dispatchEvent(new Event(BxEvent.POINTER_LOCK_EXITED));};}
class BaseGameBarAction {constructor() {}reset() {}onClick(e) {BxEventBus.Stream.emit("gameBar.activated", {});}render() {return this.$content;}}
class ScreenshotAction extends BaseGameBarAction {$content;constructor() {super();this.$content = createButton({style: 8,icon: BxIcon.SCREENSHOT,title: t("take-screenshot"),onClick: this.onClick});}onClick = (e) => {super.onClick(e), ScreenshotManager.getInstance().takeScreenshot();};}
class TouchControlAction extends BaseGameBarAction {$content;constructor() {super();let $btnEnable = createButton({style: 8,icon: BxIcon.TOUCH_CONTROL_ENABLE,title: t("show-touch-controller"),onClick: this.onClick}), $btnDisable = createButton({style: 8,icon: BxIcon.TOUCH_CONTROL_DISABLE,title: t("hide-touch-controller"),onClick: this.onClick,classes: ["bx-activated"]});this.$content = CE("div", !1, $btnEnable, $btnDisable);}onClick = (e) => {super.onClick(e);let isVisible = TouchController.toggleVisibility();this.$content.dataset.activated = (!isVisible).toString();};reset() {this.$content.dataset.activated = "false";}}
class MicrophoneAction extends BaseGameBarAction {$content;constructor() {super();let $btnDefault = createButton({style: 8,icon: BxIcon.MICROPHONE,onClick: this.onClick,classes: ["bx-activated"]}), $btnMuted = createButton({style: 8,icon: BxIcon.MICROPHONE_MUTED,onClick: this.onClick});this.$content = CE("div", !1, $btnMuted, $btnDefault), BxEventBus.Stream.on("microphone.state.changed", (payload) => {let enabled = payload.state === "Enabled";this.$content.dataset.activated = enabled.toString(), this.$content.classList.remove("bx-gone");});}onClick = (e) => {super.onClick(e);let enabled = MicrophoneShortcut.toggle(!1);this.$content.dataset.activated = enabled.toString();};reset() {this.$content.classList.add("bx-gone"), this.$content.dataset.activated = "false";}}
class TrueAchievementsAction extends BaseGameBarAction {$content;constructor() {super();this.$content = createButton({style: 8,icon: BxIcon.TRUE_ACHIEVEMENTS,onClick: this.onClick});}onClick = (e) => {super.onClick(e), TrueAchievements.getInstance().open(!1);};}
class SpeakerAction extends BaseGameBarAction {$content;constructor() {super();let $btnEnable = createButton({style: 8,icon: BxIcon.AUDIO,onClick: this.onClick}), $btnMuted = createButton({style: 8,icon: BxIcon.SPEAKER_MUTED,onClick: this.onClick,classes: ["bx-activated"]});this.$content = CE("div", !1, $btnEnable, $btnMuted), BxEventBus.Stream.on("speaker.state.changed", (payload) => {let enabled = payload.state === 0;this.$content.dataset.activated = (!enabled).toString();});}onClick = (e) => {super.onClick(e), SoundShortcut.muteUnmute();};reset() {this.$content.dataset.activated = "false";}}
class RendererAction extends BaseGameBarAction {$content;constructor() {super();let $btnDefault = createButton({style: 8,icon: BxIcon.EYE,onClick: this.onClick}), $btnActivated = createButton({style: 8,icon: BxIcon.EYE_SLASH,onClick: this.onClick,classes: ["bx-activated"]});this.$content = CE("div", !1, $btnDefault, $btnActivated), BxEventBus.Stream.on("video.visibility.changed", (payload) => {this.$content.dataset.activated = (!payload.isVisible).toString();});}onClick = (e) => {super.onClick(e), RendererShortcut.toggleVisibility();};reset() {this.$content.dataset.activated = "false";}}
class GameBar {static instance;static getInstance() {if (typeof GameBar.instance > "u") if (getGlobalPref("gameBar.position") !== "off") GameBar.instance = new GameBar;else GameBar.instance = null;return GameBar.instance;}LOG_TAG = "GameBar";static VISIBLE_DURATION = 2000;$gameBar;$container;timeoutId = null;actions = [];constructor() {BxLogger.info(this.LOG_TAG, "constructor()");let $container, position = getGlobalPref("gameBar.position"), $gameBar = CE("div", { id: "bx-game-bar", class: "bx-gone", "data-position": position }, $container = CE("div", { class: "bx-game-bar-container bx-offscreen" }), createSvgIcon(position === "bottom-left" ? BxIcon.CARET_RIGHT : BxIcon.CARET_LEFT));if (this.actions = [new ScreenshotAction,...STATES.userAgent.capabilities.touch && getGlobalPref("touchController.mode") !== "off" ? [new TouchControlAction] : [],new SpeakerAction,new RendererAction,new MicrophoneAction,new TrueAchievementsAction], position === "bottom-right")this.actions.reverse();for (let action of this.actions)$container.appendChild(action.render());$gameBar.addEventListener("click", (e) => {if (e.target !== $gameBar) return;$container.classList.contains("bx-show") ? this.hideBar() : this.showBar();}), BxEventBus.Stream.on("gameBar.activated", this.hideBar), $container.addEventListener("pointerover", this.clearHideTimeout), $container.addEventListener("pointerout", this.beginHideTimeout), $container.addEventListener("transitionend", (e) => {$container.classList.replace("bx-hide", "bx-offscreen");}), document.documentElement.appendChild($gameBar), this.$gameBar = $gameBar, this.$container = $container, position !== "off" && window.addEventListener(BxEvent.XCLOUD_POLLING_MODE_CHANGED, ((e) => {if (STATES.isPlaying) window.BX_STREAM_SETTINGS.xCloudPollingMode !== "none" ? this.disable() : this.enable();}).bind(this));}beginHideTimeout = () => {this.clearHideTimeout(), this.timeoutId = window.setTimeout(() => {this.timeoutId = null, this.hideBar();}, GameBar.VISIBLE_DURATION);};clearHideTimeout = () => {this.timeoutId && clearTimeout(this.timeoutId), this.timeoutId = null;};enable() {this.$gameBar.classList.remove("bx-gone");}disable() {this.hideBar(), this.$gameBar.classList.add("bx-gone");}showBar() {this.$container.classList.remove("bx-offscreen", "bx-hide", "bx-gone"), this.$container.classList.add("bx-show"), this.beginHideTimeout();}hideBar = () => {this.clearHideTimeout(), this.$container.classList.replace("bx-show", "bx-hide");};reset() {for (let action of this.actions)action.reset();}}
class XcloudApi {static instance;static getInstance = () => XcloudApi.instance ?? (XcloudApi.instance = new XcloudApi);LOG_TAG = "XcloudApi";CACHE_TITLES = {};CACHE_WAIT_TIME = {};constructor() {BxLogger.info(this.LOG_TAG, "constructor()");}async getTitleInfo(id) {if (id in this.CACHE_TITLES) return this.CACHE_TITLES[id];let baseUri = STATES.selectedRegion.baseUri;if (!baseUri || !STATES.gsToken) return;let json;try {json = (await (await NATIVE_FETCH(`${baseUri}/v2/titles`, {method: "POST",headers: {Authorization: `Bearer ${STATES.gsToken}`,"Content-Type": "application/json"},body: JSON.stringify({alternateIds: [id],alternateIdType: "productId"})})).json()).results[0];} catch (e) {json = {};}return this.CACHE_TITLES[id] = json, json;}async getWaitTime(id) {if (id in this.CACHE_WAIT_TIME) return this.CACHE_WAIT_TIME[id];let baseUri = STATES.selectedRegion.baseUri;if (!baseUri || !STATES.gsToken) return null;let json;try {json = await (await NATIVE_FETCH(`${baseUri}/v1/waittime/${id}`, {method: "GET",headers: {Authorization: `Bearer ${STATES.gsToken}`}})).json();} catch (e) {json = {};}return this.CACHE_WAIT_TIME[id] = json, json;}}
class GameTile {static timeoutId;static async showWaitTime($elm, productId) {if ($elm.hasWaitTime) return;$elm.hasWaitTime = !0;let totalWaitTime, api = XcloudApi.getInstance(), info = await api.getTitleInfo(productId);if (info) {let waitTime = await api.getWaitTime(info.titleId);if (waitTime) totalWaitTime = waitTime.estimatedAllocationTimeInSeconds;}if (typeof totalWaitTime === "number" && isElementVisible($elm)) {let $div = CE("div", { class: "bx-game-tile-wait-time" }, createSvgIcon(BxIcon.PLAYTIME), CE("span", !1, totalWaitTime < 60 ? totalWaitTime + "s" : secondsToHm(totalWaitTime))), duration = totalWaitTime >= 900 ? "long" : totalWaitTime >= 600 ? "medium" : totalWaitTime >= 300 ? "short" : "";if (duration) $div.dataset.duration = duration;$elm.insertAdjacentElement("afterbegin", $div);}}static requestWaitTime($elm, productId) {GameTile.timeoutId && clearTimeout(GameTile.timeoutId), GameTile.timeoutId = window.setTimeout(async () => {GameTile.showWaitTime($elm, productId);}, 500);}static findProductId($elm) {let productId = null;try {if ($elm.tagName === "BUTTON" && $elm.className.includes("MruGameCard") || $elm.tagName === "A" && $elm.className.includes("GameCard")) {let props = getReactProps($elm.parentElement);if (Array.isArray(props.children)) productId = props.children[0].props.productId;else productId = props.children.props.productId;} else if ($elm.tagName === "A" && $elm.className.includes("GameItem")) {let props = getReactProps($elm.parentElement);if (props = props.children.props, props.location !== "NonStreamableGameItem") if ("productId" in props) productId = props.productId;else productId = props.children.props.productId;}} catch (e) {}return productId;}static setup() {window.addEventListener(BxEvent.NAVIGATION_FOCUS_CHANGED, (e) => {let $elm = e.element;if (($elm.className || "").includes("MruGameCard")) {let $ol = $elm.closest("ol");if ($ol && !$ol.hasWaitTime) $ol.hasWaitTime = !0, $ol.querySelectorAll("button[class*=MruGameCard]").forEach(($elm2) => {let productId = GameTile.findProductId($elm2);productId && GameTile.showWaitTime($elm2, productId);});} else {let productId = GameTile.findProductId($elm);productId && GameTile.requestWaitTime($elm, productId);}});}}
class ProductDetailsPage {static $btnShortcut = AppInterface && createButton({icon: BxIcon.CREATE_SHORTCUT,label: t("create-shortcut"),style: 64,onClick: (e) => {AppInterface.createShortcut(window.location.pathname.match(/^\/[a-z]{2}-[A-Z]{2}\//) ? window.location.pathname.substring(6) : window.location.pathname);}});static $btnWallpaper = AppInterface && createButton({icon: BxIcon.DOWNLOAD,label: t("wallpaper"),style: 64,onClick: (e) => {let details = parseDetailsPath(window.location.pathname);details && AppInterface.downloadWallpapers(details.titleSlug, details.productId);}});static injectTimeoutId = null;static injectButtons() {ProductDetailsPage.injectTimeoutId && clearTimeout(ProductDetailsPage.injectTimeoutId), ProductDetailsPage.injectTimeoutId = window.setTimeout(() => {let $inputsContainer = document.querySelector('div[class*="Header-module__gamePassAndInputsContainer"]');if ($inputsContainer && !$inputsContainer.dataset.bxInjected) {$inputsContainer.dataset.bxInjected = "true";let { productId } = parseDetailsPath(window.location.pathname);if (LocalCoOpManager.getInstance().isSupported(productId || "")) $inputsContainer.insertAdjacentElement("afterend", CE("div", {class: "bx-product-details-icons bx-frosted"}, createSvgIcon(BxIcon.LOCAL_CO_OP), t("local-co-op")));}if (AppInterface) {let $container = document.querySelector("div[class*=ActionButtons-module__container]");if ($container && $container.parentElement) $container.parentElement.appendChild(CE("div", {class: "bx-product-details-buttons"}, ["android-handheld", "android"].includes(BX_FLAGS.DeviceInfo.deviceType) && ProductDetailsPage.$btnShortcut, ProductDetailsPage.$btnWallpaper));}}, 500);}}
class KeyboardShortcutHandler {static instance;static getInstance = () => KeyboardShortcutHandler.instance ?? (KeyboardShortcutHandler.instance = new KeyboardShortcutHandler);start() {window.addEventListener("keydown", this.onKeyDown);}stop() {window.removeEventListener("keydown", this.onKeyDown);}onKeyDown = (e) => {if (window.BX_STREAM_SETTINGS.xCloudPollingMode !== "none") return;if (e.repeat) return;let fullKeyCode = KeyHelper.getFullKeyCodeFromEvent(e);if (!fullKeyCode) return;let action = window.BX_STREAM_SETTINGS.keyboardShortcuts?.[fullKeyCode];if (action) e.preventDefault(), e.stopPropagation(), ShortcutHandler.runAction(action);};}
var VIBRATION_DATA_MAP = {gamepadIndex: 8,leftMotorPercent: 8,rightMotorPercent: 8,leftTriggerMotorPercent: 8,rightTriggerMotorPercent: 8,durationMs: 16};
class DeviceVibrationManager {static instance;static getInstance() {if (typeof DeviceVibrationManager.instance > "u") if (STATES.browser.capabilities.deviceVibration) DeviceVibrationManager.instance = new DeviceVibrationManager;else DeviceVibrationManager.instance = null;return DeviceVibrationManager.instance;}dataChannel = null;boundOnMessage;constructor() {this.boundOnMessage = this.onMessage.bind(this), BxEventBus.Stream.on("dataChannelCreated", (payload) => {let { dataChannel } = payload;if (dataChannel?.label === "input") this.reset(), this.dataChannel = dataChannel, this.setupDataChannel();}), BxEventBus.Stream.on("deviceVibration.updated", () => this.setupDataChannel());}setupDataChannel() {if (!this.dataChannel) return;if (this.removeEventListeners(), window.BX_STREAM_SETTINGS.deviceVibrationIntensity > 0) this.dataChannel.addEventListener("message", this.boundOnMessage);}playVibration(data) {let vibrationIntensity = StreamSettings.settings.deviceVibrationIntensity;if (AppInterface) {AppInterface.vibrate(JSON.stringify(data), vibrationIntensity);return;}let realIntensity = Math.min(100, data.leftMotorPercent + data.rightMotorPercent / 2) * vibrationIntensity;if (realIntensity === 0 || realIntensity === 100) {window.navigator.vibrate(realIntensity ? data.durationMs : 0);return;}let pulseDuration = 200, onDuration = Math.floor(pulseDuration * realIntensity / 100), offDuration = pulseDuration - onDuration, repeats = Math.ceil(data.durationMs / pulseDuration), pulses = Array(repeats).fill([onDuration, offDuration]).flat();window.navigator.vibrate(pulses);}onMessage(e) {if (typeof e !== "object" || !(e.data instanceof ArrayBuffer)) return;let dataView = new DataView(e.data), offset = 0, messageType;if (dataView.byteLength === 13) messageType = dataView.getUint16(offset, !0), offset += Uint16Array.BYTES_PER_ELEMENT;else messageType = dataView.getUint8(offset), offset += Uint8Array.BYTES_PER_ELEMENT;if (!(messageType & 128)) return;let vibrationType = dataView.getUint8(offset);if (offset += Uint8Array.BYTES_PER_ELEMENT, vibrationType !== 0) return;let data = {}, key;for (key in VIBRATION_DATA_MAP)if (VIBRATION_DATA_MAP[key] === 16) data[key] = dataView.getUint16(offset, !0), offset += Uint16Array.BYTES_PER_ELEMENT;else data[key] = dataView.getUint8(offset), offset += Uint8Array.BYTES_PER_ELEMENT;this.playVibration(data);}removeEventListeners() {try {this.dataChannel?.removeEventListener("message", this.boundOnMessage);} catch (e) {}}reset() {this.removeEventListeners(), this.dataChannel = null;}}
class StreamUiHandler {static $btnStreamSettings;static $btnStreamStats;static $btnRefresh;static $btnHome;static cloneStreamHudButton($btnOrg, label, svgIcon) {if (!$btnOrg) return null;let $container = $btnOrg.cloneNode(!0), timeout;if (STATES.browser.capabilities.touch) {let onTransitionStart = (e) => {if (e.propertyName !== "opacity") return;timeout && clearTimeout(timeout), e.target.style.pointerEvents = "none";}, onTransitionEnd = (e) => {if (e.propertyName !== "opacity") return;let $streamHud = e.target.closest("#StreamHud");if (!$streamHud) return;if ($streamHud.style.left === "0px") {let $target = e.target;timeout && clearTimeout(timeout), timeout = window.setTimeout(() => {$target.style.pointerEvents = "auto";}, 100);}};$container.addEventListener("transitionstart", onTransitionStart), $container.addEventListener("transitionend", onTransitionEnd);}let $button = $container.querySelector("button");if (!$button) return null;$button.setAttribute("title", label);let $orgSvg = $button.querySelector("svg");if (!$orgSvg) return null;let $svg = createSvgIcon(svgIcon);return $svg.style.fill = "none", $svg.setAttribute("class", $orgSvg.getAttribute("class") || ""), $svg.ariaHidden = "true", $orgSvg.replaceWith($svg), $container;}static cloneCloseButton($btnOrg, icon, className, onChange) {if (!$btnOrg) return null;let $btn = $btnOrg.cloneNode(!0), $svg = createSvgIcon(icon);return $svg.setAttribute("class", $btn.firstElementChild.getAttribute("class") || ""), $svg.style.fill = "none", $btn.classList.add(className), $btn.removeChild($btn.firstElementChild), $btn.appendChild($svg), $btn.addEventListener("click", onChange), $btn;}static async handleStreamMenu() {let $btnCloseHud = document.querySelector("button[class*=StreamMenu-module__backButton]");if (!$btnCloseHud) return;let { $btnRefresh, $btnHome } = StreamUiHandler;if (typeof $btnRefresh > "u") $btnRefresh = StreamUiHandler.cloneCloseButton($btnCloseHud, BxIcon.REFRESH, "bx-stream-refresh-button", () => {confirm(t("confirm-reload-stream")) && window.location.reload();});if (typeof $btnHome > "u") $btnHome = StreamUiHandler.cloneCloseButton($btnCloseHud, BxIcon.HOME, "bx-stream-home-button", () => {confirm(t("back-to-home-confirm")) && (window.location.href = (window.location.origin + (window.location.pathname.split("/play")[0] || "") + "/play"));});if ($btnRefresh && $btnHome) $btnCloseHud.insertAdjacentElement("afterend", $btnRefresh), $btnRefresh.insertAdjacentElement("afterend", $btnHome);document.querySelector("div[class*=StreamMenu-module__menuContainer] > div[class*=Menu-module]")?.appendChild(await StreamBadges.getInstance().render());}static handleSystemMenu($streamHud) {let $orgButton = $streamHud.querySelector("div[class^=HUDButton]");if (!$orgButton) return;if (StreamUiHandler.$btnStreamSettings && $streamHud.contains(StreamUiHandler.$btnStreamSettings)) return;let hideGripHandle = () => {let $gripHandle = document.querySelector("#StreamHud button[class^=GripHandle]");if ($gripHandle && $gripHandle.ariaExpanded === "true") $gripHandle.dispatchEvent(new PointerEvent("pointerdown")), $gripHandle.click(), $gripHandle.dispatchEvent(new PointerEvent("pointerdown")), $gripHandle.click();}, $btnStreamSettings = StreamUiHandler.$btnStreamSettings;if (typeof $btnStreamSettings > "u") $btnStreamSettings = StreamUiHandler.cloneStreamHudButton($orgButton, t("better-xcloud"), BxIcon.BETTER_XCLOUD), $btnStreamSettings?.addEventListener("click", (e) => {hideGripHandle(), e.preventDefault(), SettingsDialog.getInstance().show();}), StreamUiHandler.$btnStreamSettings = $btnStreamSettings;let streamStats = StreamStats.getInstance(), $btnStreamStats = StreamUiHandler.$btnStreamStats;if (typeof $btnStreamStats > "u") $btnStreamStats = StreamUiHandler.cloneStreamHudButton($orgButton, t("stream-stats"), BxIcon.STREAM_STATS), $btnStreamStats?.addEventListener("click", async (e) => {hideGripHandle(), e.preventDefault(), await streamStats.toggle();let btnStreamStatsOn = !streamStats.isHidden() && !streamStats.isGlancing();$btnStreamStats.classList.toggle("bx-stream-menu-button-on", btnStreamStatsOn);}), StreamUiHandler.$btnStreamStats = $btnStreamStats;let $btnParent = $orgButton.parentElement;if ($btnStreamSettings && $btnStreamStats) {let btnStreamStatsOn = !streamStats.isHidden() && !streamStats.isGlancing();$btnStreamStats.classList.toggle("bx-stream-menu-button-on", btnStreamStatsOn), $btnParent.insertBefore($btnStreamStats, $btnParent.lastElementChild), $btnParent.insertBefore($btnStreamSettings, $btnStreamStats);}let $dotsButton = $btnParent.lastElementChild;$dotsButton.parentElement.insertBefore($dotsButton, $dotsButton.parentElement.firstElementChild);}static reset() {StreamUiHandler.$btnStreamSettings = void 0, StreamUiHandler.$btnStreamStats = void 0, StreamUiHandler.$btnRefresh = void 0, StreamUiHandler.$btnHome = void 0;}}
function handleDeepLink() {let deepLinkData = JSON.parse(AppInterface.getDeepLinkData());if (console.log("deepLinkData", deepLinkData), !deepLinkData.host) return;let onReady = () => {if (deepLinkData.host === "PLAY") localRedirect("/launch/" + deepLinkData.data.join("/"));else if (deepLinkData.host === "DEVICE_CODE") localRedirect("/login/deviceCode");else if (deepLinkData.host === "REMOTE_PLAY") {let serverId = deepLinkData.data[0], resolution = deepLinkData.data[1] || "1080p", manager = RemotePlayManager.getInstance();if (!manager) return;if (manager.isReady()) {manager.play(serverId, resolution);return;}window.addEventListener(BxEvent.REMOTE_PLAY_READY, () => {manager.play(serverId, resolution);});}}, handled = !1, observer = new MutationObserver((mutationList) => {mutationList.forEach((mutation) => {if (handled || mutation.type !== "childList") return;let $target = mutation.target;if (!handled && $target.className && $target.className.startsWith && $target.className.includes("HomePage-module__homePage")) {handled = !0, observer.disconnect(), setTimeout(onReady, 1000);return;}});});observer.observe(document.documentElement, { subtree: !0, childList: !0 });}
SettingsManager.getInstance();
if (window.location.pathname.includes("/auth/msa")) {let nativePushState = window.history.pushState;throw window.history.pushState = function(...args) {let url = args[2];if (url && (url.startsWith("/play") || url.substring(6).startsWith("/play") || url.startsWith("/remoteplay") || url.substring(6).startsWith("/remoteplay") || url.startsWith("/launch") || url.substring(6).startsWith("/launch"))) {console.log("Redirecting to play.xbox.com"), window.stop(); let _target = url; if (_target.startsWith("/play")) _target = _target.substring(5) || "/"; else if (/^\/[a-z]{2}-[A-Z]{2}\/play(\/.*)?$/.test(_target)) _target = _target.replace("/play", ""); window.location.href = "https://play.xbox.com" + _target;return;}return nativePushState.apply(this, arguments);}, Error("[H4YZ1N-Better Cloud] Refreshing the page after logging in");}
BxLogger.info("readyState", document.readyState);
if (BX_FLAGS.SafariWorkaround && window.location.hostname !== "play.xbox.com" && document.readyState !== "loading" && !window.location.pathname.includes("/play/consoles") && !window.location.pathname.includes("/consoles/launch/") && !window.location.pathname.includes("/launch/") && !window.location.pathname.includes("/remoteplay")) {window.stop();let css = "";css += '.bx-reload-overlay{position:fixed;top:0;bottom:0;left:0;right:0;display:flex;align-items:center;background:rgba(0,0,0,0.8);z-index:9999;color:#fff;text-align:center;font-weight:400;font-family:"Segoe UI",Arial,Helvetica,sans-serif;font-size:1.3rem}.bx-reload-overlay *:focus{outline:none !important}.bx-reload-overlay > div{margin:0 auto}.bx-reload-overlay a{text-decoration:none;display:inline-block;background:#107c10;color:#fff;border-radius:4px;padding:6px}';let isSafari = UserAgent.isSafari(), $secondaryAction;if (isSafari) $secondaryAction = CE("p", !1, t("settings-reloading"));else $secondaryAction = CE("a", {href: "https://better-xcloud.github.io/troubleshooting",target: "_blank"}, "🤓 " + t("how-to-fix"));let $fragment = document.createDocumentFragment();throw $fragment.appendChild(CE("style", !1, css)), $fragment.appendChild(CE("div", {class: "bx-reload-overlay"}, CE("div", !1, CE("p", !1, t("load-failed-message")), $secondaryAction))), document.documentElement.appendChild($fragment), isSafari && window.location.reload(!0), Error("[H4YZ1N-Better Cloud] Executing workaround for Safari");}
// REMOTE PLAY PATCH v2: Allow any /play and /remoteplay page including ro-RO
if (window.location.hostname !== "play.xbox.com" && !window.location.href.includes("/play") && !window.location.href.includes("remoteplay") && !window.location.href.includes("remote-play") && window.location.pathname !== "/" && window.location.pathname !== "") {
  throw Error("[H4YZ1N-Better Cloud Remote Play] Not Remote Play page");
}
// Force consoles detection
console.log("[H4YZ1N-Better Cloud] Path:", window.location.pathname, "Href:", window.location.href);

window.addEventListener("load", (e) => {window.setTimeout(() => {if (document.body.classList.contains("legacyBackground") && !window.location.pathname.includes("/play/consoles") && !window.location.pathname.includes("/launch/") && !window.location.pathname.includes("/remoteplay")) window.stop(), window.location.reload(!0);}, 3000);});
document.addEventListener("readystatechange", (e) => {if (document.readyState !== "interactive") return;
// FIX: On /play/consoles page, force isSignedIn true and initialize RemotePlayManager even without xbcUser
let isConsolesPage = window.location.pathname.includes("/play/consoles") || window.location.href.includes("/play/consoles") || window.location.pathname.includes("/remoteplay") || window.location.pathname.includes("/consoles");
let isLaunchPage = window.location.pathname.includes("/play/consoles/launch/") || window.location.pathname.includes("/consoles/launch/") || (window.location.pathname.includes("/remoteplay") && window.location.pathname.includes("/launch/")) || window.location.pathname.includes("/remoteplay/launch/");
if (isLaunchPage) { console.log("[H4YZ1N-Better Cloud] Launch direto detectado:", window.location.pathname); [1500, 4000, 8000, 15000].forEach(function(delay){ setTimeout(function(){ try { if (!document.querySelector("video")) { STATES.isSignedIn = true; RemotePlayManager.getInstance()?.initialize(); } } catch(e){} }, delay); }); }
if (isConsolesPage) {
  STATES.isSignedIn = true;
  console.log("[H4YZ1N-Better Cloud] Consoles page detected, forcing init");
  setTimeout(() => { try { RemotePlayManager.getInstance()?.initialize(); } catch(e){ console.error(e); } }, 1000);
  setTimeout(() => { try { RemotePlayManager.getInstance()?.initialize(); } catch(e){} }, 3000);
}
if (STATES.isSignedIn = !!window.xbcUser?.isSignedIn || isConsolesPage, STATES.isSignedIn) RemotePlayManager.getInstance()?.initialize();if (getGlobalPref("ui.hideSections").includes("friends") || getGlobalPref("block.features").includes("friends")) {let $parent = document.querySelector("div[class*=PlayWithFriendsSkeleton]")?.closest("div[class*=HomePage-module]");$parent && ($parent.style.display = "none");}preloadFonts();});
if (AppInterface) window.addEventListener(BxEvent.XCLOUD_ROUTER_HISTORY_READY, (e) => {if (window.location.pathname.includes("/fireos-browser-update")) localRedirect("/play");else handleDeepLink();}, { once: !0 });
window.BX_EXPOSED = BxExposed;
window.addEventListener(BxEvent.POPSTATE, onHistoryChanged);
window.addEventListener("popstate", onHistoryChanged);
window.history.pushState = patchHistoryMethod("pushState");
window.history.replaceState = patchHistoryMethod("replaceState");
BxEventBus.Script.on("ui.header.rendered", () => {HeaderSection.getInstance().checkHeader();});
BxEventBus.Stream.on("state.loading", () => {if (window.location.pathname.includes("/launch/") && STATES.currentStream.titleInfo) STATES.currentStream.titleSlug = productTitleToSlug(STATES.currentStream.titleInfo.product.title);else STATES.currentStream.titleSlug = "remote-play";}); // remote-play forced
getGlobalPref("loadingScreen.gameArt.show") && BxEventBus.Script.on("titleInfo.ready", LoadingScreen.setup);
BxEventBus.Stream.on("state.starting", () => {LoadingScreen.hide();{let cursorHider = MouseCursorHider.getInstance();if (cursorHider) cursorHider.start(), cursorHider.hide();}});
BxEventBus.Stream.on("state.playing", (payload) => {window.BX_STREAM_SETTINGS = StreamSettings.settings, StreamSettings.refreshAllSettings(), STATES.isPlaying = !0;{let gameBar = GameBar.getInstance();if (gameBar) gameBar.reset(), gameBar.enable(), gameBar.showBar();KeyboardShortcutHandler.getInstance().start();let $video = payload.$video;if (ScreenshotManager.getInstance().updateCanvasSize($video.videoWidth, $video.videoHeight), getStreamPref("localCoOp.enabled")) BxExposed.toggleLocalCoOp(!0), Toast.show(t("local-co-op"), t("enabled"));}updateVideoPlayer();});
BxEventBus.Script.on("ui.error.rendered", () => {BxEventBus.Stream.emit("state.stopped", {});});
BxEventBus.Script.on("ui.guideHome.rendered", () => {let $root = document.querySelector("#gamepass-dialog-root div[role=dialog] div[role=tabpanel] div[class*=HomeLandingPage]");$root && GuideMenu.getInstance().injectHome($root, STATES.isPlaying);});
BxEventBus.Script.on("ui.guideAchievementProgress.rendered", () => {let $elm = document.querySelector("#gamepass-dialog-root button[class*=AchievementsButton-module__progressBarContainer]");if ($elm) TrueAchievements.getInstance().injectAchievementsProgress($elm);});
BxEventBus.Script.on("ui.guideAchievementDetail.rendered", () => {let $elm = document.querySelector("#gamepass-dialog-root div[class^=AchievementDetailPage-module]");if ($elm) TrueAchievements.getInstance().injectAchievementDetailPage($elm);});
BxEventBus.Stream.on("ui.streamMenu.rendered", async () => {await StreamUiHandler.handleStreamMenu();});
BxEventBus.Stream.on("ui.streamHud.rendered", async () => {let $elm = document.querySelector("#StreamHud");$elm && StreamUiHandler.handleSystemMenu($elm);});
window.addEventListener(BxEvent.XCLOUD_RENDERING_COMPONENT, (e) => {if (e.component === "product-detail") ProductDetailsPage.injectButtons();});
BxEventBus.Stream.on("dataChannelCreated", (payload) => {let { dataChannel } = payload;if (dataChannel?.label !== "message") return;dataChannel.addEventListener("message", async (msg) => {if (msg.origin === "better-xcloud" || typeof msg.data !== "string") return;if (!msg.data.includes("/titleinfo")) return;let currentStream = STATES.currentStream, json = JSON.parse(JSON.parse(msg.data).content), currentId = currentStream.xboxTitleId ?? null, newId = parseInt(json.titleid, 16);if (window.location.pathname.includes("/play/consoles/launch/") || (window.location.pathname.includes("/remoteplay") && window.location.pathname.includes("/launch/"))) if (currentStream.titleSlug = "remote-play", json.focused) {let productTitle = await XboxApi.getProductTitle(newId);if (productTitle) currentStream.titleSlug = productTitleToSlug(productTitle);else newId = -1;} else newId = 0;if (currentId !== newId) currentStream.xboxTitleId = newId, BxEventBus.Stream.emit("xboxTitleId.changed", {id: newId});});});
function unload() {if (!STATES.isPlaying) return;BxLogger.warning("Unloading"), KeyboardShortcutHandler.getInstance().stop(), EmulatedMkbHandler.getInstance()?.destroy(), NativeMkbHandler.getInstance()?.destroy(), DeviceVibrationManager.getInstance()?.reset(), STATES.currentStream.streamPlayerManager?.destroy(), STATES.isPlaying = !1, STATES.currentStream = {}, window.BX_EXPOSED.shouldShowSensorControls = !1, window.BX_EXPOSED.stopTakRendering = !1, NavigationDialogManager.getInstance().hide(), StreamStats.getInstance().destroy(), StreamBadges.getInstance().destroy(), MouseCursorHider.getInstance()?.stop(), TouchController.reset(), GameBar.getInstance()?.disable(), BxEventBus.Stream.emit("xboxTitleId.changed", { id: -1 });}
BxEventBus.Stream.on("state.stopped", unload);
window.addEventListener("pagehide", (e) => {BxEventBus.Stream.emit("state.stopped", {});});
window.addEventListener(BxEvent.CAPTURE_SCREENSHOT, (e) => {ScreenshotManager.getInstance().takeScreenshot();});

window.addEventListener("load", () => {
  setTimeout(() => {
    if (window.location.pathname.includes("/play/consoles") || window.location.pathname.includes("/remoteplay")) {
      try {
        // Try to show remote play button if hidden
        let header = document.querySelector("div[class*=EdgewaterHeader-module__rightSectionSpacing], div[class*=RemotePlayHeader-module__rightSectionSpacing]");
        console.log("[H4YZ1N-Better Cloud] Load check header", !!header);
      } catch(e){}
    }
  }, 2000);
});

function main() {if (GhPagesUtils.fetchLatestCommit(), getGlobalPref("nativeMkb.mode") !== "off") {let customList = getGlobalPref("nativeMkb.forcedGames");BX_FLAGS.ForceNativeMkbTitles.push(...customList);}if (StreamSettings.setup(), patchRtcPeerConnection(), patchRtcCodecs(), interceptHttpRequests(), patchVideoApi(), patchCanvasContext(), AppInterface && patchPointerLockApi(), getGlobalPref("audio.volume.booster.enabled") && patchAudioContext(), getGlobalPref("block.tracking")) patchMeControl(), disableAdobeAudienceManager();if (addCss(), StreamStatsCollector.setupEvents(), StreamBadges.setupEvents(), StreamStats.setupEvents(), WebGPUPlayer.prepare(), STATES.userAgent.capabilities.touch && TouchController.updateCustomList(), DeviceVibrationManager.getInstance(), BX_FLAGS.CheckForUpdate && checkForUpdate(), Patcher.init(), disablePwa(), getGlobalPref("touchController.mode") === "all") TouchController.setup();if (AppInterface && (getGlobalPref("mkb.enabled") || getGlobalPref("nativeMkb.mode") === "on")) STATES.pointerServerPort = AppInterface.startPointerServer() || 9269, BxLogger.info("startPointerServer", "Port", STATES.pointerServerPort.toString());if (getGlobalPref("ui.gameCard.waitTime.show") && GameTile.setup(), EmulatedMkbHandler.setupEvents(), getGlobalPref("ui.controllerStatus.show")) window.addEventListener("gamepadconnected", (e) => showGamepadToast(e.gamepad)), window.addEventListener("gamepaddisconnected", (e) => showGamepadToast(e.gamepad));}
main();


// ==================== UNIFIED PANEL - DLSS 5 + RHI + GTA | DUAL-MODE: REMOTE + XCLOUD ====================
// Por que este bloco existe:
// - No xCloud (Play na Nuvem) o stream é um <video>.
// - No Remote Play (console) o H4YZ1N-Better Cloud renderiza o stream num <canvas> (WebGPU/Canvas player).
// O painel antigo só procurava <video> -> no Remote NADA aplicava (DLSS/RHI/bitrate mortos).
// Aqui TUDO passa por getStreamElements() (video + canvas) e por getBxMode() (remote/xcloud),
// então as mesmas funções funcionam nos 2 modos, inclusive trocando de modo sem recarregar (SPA).
(function BXDualUnified() {
  'use strict';
  if (window.__BX_DUAL_UNIFIED_LOADED__) return;
  window.__BX_DUAL_UNIFIED_LOADED__ = true;

  // ---------- 1. DETECÇÃO DUAL: REMOTE vs XCLOUD ----------
  function getBxMode() {
    try {
      var p = (location.pathname || '').toLowerCase();
      var h = (location.hostname || '').toLowerCase();
      var href = (location.href || '').toLowerCase();
      // Remote Play tem SEMPRE /consoles ou /remoteplay na URL (novo e antigo site)
      if (p.indexOf('/consoles') !== -1 || p.indexOf('/remoteplay') !== -1 || p.indexOf('/play/remote') !== -1) return 'remote';
      if (href.indexOf('remoteplay') !== -1) return 'remote';
      // xCloud: /play/launch/*, /launch/*, ou lobby /play (sem /consoles)
      if (p.indexOf('/launch/') !== -1) return 'xcloud';
      if (h === 'play.xbox.com') return 'xcloud'; // site antigo = xCloud (Remote já foi filtrado acima)
      if (p.indexOf('/play') !== -1) return 'xcloud';
      // Fallback: o core do H4YZ1N-Better Cloud marca o stream atual
      try {
        if (window.BX_EXPOSED && window.BX_EXPOSED.getTitleInfo) { /* mantém xcloud como padrão */ }
      } catch (e) {}
      return 'lobby';
    } catch (e) { return 'lobby'; }
  }
  function getModeLabel(mode) {
    return mode === 'remote' ? 'REMOTE PLAY (CONSOLE)' : mode === 'xcloud' ? 'XCLOUD (NUVEM)' : 'LOBBY';
  }

  // ---------- 2. ELEMENTOS DO STREAM NOS 2 MODOS ----------
  function isInsidePanel(el) {
    try { return !!(el && el.closest && el.closest('#bx-unified-panel, #bx-toggle-btn')); } catch (e) { return false; }
  }
  function getStreamElements() {
    var out = [];
    try {
      // xCloud = <video> | Remote Play = <canvas> do player WebGPU/Canvas
      document.querySelectorAll('video').forEach(function (v) {
        if (isInsidePanel(v)) return;
        // ignora vídeos de preview/thumbnail (pequenos ou pausados sem tamanho)
        var w = v.videoWidth || v.clientWidth || 0;
        if (w > 0 && w < 320) return;
        out.push(v);
      });
      document.querySelectorAll('canvas').forEach(function (c) {
        if (isInsidePanel(c)) return;
        var w = c.width || c.clientWidth || 0, h = c.height || c.clientHeight || 0;
        if (w < 640 || h < 360) return; // canvas do stream é grande; ignora ícones/miniaturas
        var cls = (c.className || '').toString().toLowerCase();
        var id = (c.id || '').toLowerCase();
        if (cls.indexOf('bx-') !== -1 && cls.indexOf('stream') === -1 && cls.indexOf('player') === -1) return;
        if (id.indexOf('bx-') !== -1 && id.indexOf('stream') === -1 && id.indexOf('player') === -1) return;
        out.push(c);
      });
    } catch (e) {}
    return out;
  }

  // ---------- 3. PREFS REAIS DO BETTER-XCLOUD ----------
  // ATENÇÃO: o formato real é um JSON dentro da chave "BetterXcloud" (global)
  // e "BetterXcloud.Stream" (stream). A versão antiga escrevia chaves soltas
  // "BetterXcloud.Prefs.stream.video.resolution" que o H4YZ1N-Better Cloud IGNORA.
  function mergeLocalJson(key, obj) {
    try {
      var cur = {};
      try { cur = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { cur = {}; }
      Object.keys(obj).forEach(function (k) { cur[k] = obj[k]; });
      localStorage.setItem(key, JSON.stringify(cur));
    } catch (e) {}
  }
  function setBxStreamPref(key, value) {
    var o = {}; o[key] = value; mergeLocalJson('BetterXcloud.Stream', o);
    try {
      // Se o core já carregou, usa a API oficial também (aplica sem reload)
      if (window.BX_EXPOSED && window.BX_EXPOSED.setStreamPref) window.BX_EXPOSED.setStreamPref(key, value);
    } catch (e) {}
  }
  function setBxGlobalPref(key, value) {
    var o = {}; o[key] = value; mergeLocalJson('BetterXcloud', o);
  }

  // ---------- 4. BITRATE BOOST NOS 2 MODOS (ambos são WebRTC) ----------
  // Reescreve o SDP em setRemoteDescription: sobe o teto de bitrate do vídeo.
  // Funciona em Remote e xCloud porque os 2 negociam WebRTC do mesmo jeito.
  var sdpPatched = false;
  var bitrateEnabled = true;
  function patchSdpBitrate() {
    if (sdpPatched) return;
    try {
      var Proto = window.RTCPeerConnection && window.RTCPeerConnection.prototype;
      if (!Proto || !Proto.setRemoteDescription) return;
      var orig = Proto.setRemoteDescription;
      Proto.setRemoteDescription = function (desc) {
        try {
          if (bitrateEnabled && desc && typeof desc.sdp === 'string' && desc.sdp.indexOf('m=video') !== -1) {
            var sdp = desc.sdp;
            // v9.4: remove qualquer teto antigo. So injeta b=AS:5000 quando a
            // trava esta ligada (fallback, BTR destravado DESLIGADO). Destravado,
            // deixa o SDP sem teto: o servidor negocia o BTR livre.
            sdp = sdp.replace(/b=AS:\d+\r?\n/g, '');
            sdp = sdp.replace(/b=TIAS:\d+\r?\n/g, '');
            var _locked = false;
            try { _locked = !!(window.H4YZ1N_BTR && window.H4YZ1N_BTR.isLocked()); } catch (e) {}
            if (_locked) sdp = sdp.replace(/(m=video[^\r\n]*\r?\n)/, '$1b=AS:5000\r\n'); // trava de 5 Mb (fallback)
            desc = new RTCSessionDescription({ type: desc.type, sdp: sdp });
          }
        } catch (e) {}
        return orig.call(this, desc);
      };
      sdpPatched = true;
      console.log('[H4YZ1N-Better Cloud Dual] SDP bitrate patch ativo (Remote + xCloud)');
    } catch (e) {}
  }

  // ---------- 5. ESTADO ----------
  var dlssState = { enabled: false, mode: 'quality', sharpness: 0.7 };
  var rhiState = { backend: 'auto', resolution: 'auto', fps: '60' };
  var globalSharp = 0.5;
  try {
    dlssState.enabled = JSON.parse(localStorage.getItem('bx-dlss5-enabled') || 'false');
    dlssState.mode = localStorage.getItem('bx-dlss5-mode') || 'quality';
    dlssState.sharpness = parseFloat(localStorage.getItem('bx-dlss5-sharpness') || '0.7');
    rhiState.backend = localStorage.getItem('bx-rhi-backend') || 'auto';
    rhiState.resolution = localStorage.getItem('bx-rhi-res') || 'auto';
    rhiState.fps = localStorage.getItem('bx-rhi-fps') || '60';
    globalSharp = parseFloat(localStorage.getItem('bx-sharp-global') || '0.5');
  } catch (e) {}
  if (window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) { dlssState.enabled = false; rhiState.backend = 'auto'; rhiState.resolution = 'auto'; rhiState.fps = '60'; } // v9.3: DLSS5/RHI OFF por padrao

  function saveStates() {
    try {
      localStorage.setItem('bx-dlss5-enabled', JSON.stringify(dlssState.enabled));
      localStorage.setItem('bx-dlss5-mode', dlssState.mode);
      localStorage.setItem('bx-dlss5-sharpness', String(dlssState.sharpness));
      localStorage.setItem('bx-rhi-backend', rhiState.backend);
      localStorage.setItem('bx-rhi-res', rhiState.resolution);
      localStorage.setItem('bx-rhi-fps', rhiState.fps);
      localStorage.setItem('bx-sharp-global', String(globalSharp));
    } catch (e) {}
  }

  // ---------- 6. DLSS 5 (video + canvas) ----------
  function applyDLSS5() {
    if (window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) dlssState.enabled = false; // BAIXO LAG: DLSS nao aplica
    var els = getStreamElements();
    if (!els.length) return false;
    els.forEach(function (el) {
      if (!dlssState.enabled) {
        el.style.filter = '';
        el.style.imageRendering = 'auto';
        el.style.willChange = '';
        return;
      }
      var filter = '';
      if (dlssState.mode === 'performance') { filter = 'contrast(1.08) brightness(1.05) saturate(1.15)'; el.style.imageRendering = 'auto'; }
      else if (dlssState.mode === 'balanced') { filter = 'contrast(1.10) brightness(1.06) saturate(1.18)'; }
      else if (dlssState.mode === 'ultra') { filter = 'contrast(1.15) brightness(1.08) saturate(1.25)'; }
      else { filter = 'contrast(1.12) brightness(1.07) saturate(1.20)'; } // quality
      // Nitidez global soma ao filtro (vale p/ video E canvas)
      if (globalSharp > 0) filter += ' contrast(' + (1 + globalSharp * 0.06).toFixed(3) + ')';
      el.style.filter = filter;
      el.style.imageRendering = 'auto'; // v9.3: pixelated forcava reamostragem por frame
      el.style.willChange = ''; // v9.3: willChange+filter por frame custava GPU no Xbox One
      el.style.setProperty('--bx-sharpness', String(dlssState.sharpness));
    });
    // Remote Play usa o player WebGPU do H4YZ1N-Better Cloud: pede o backend certo
    if (!(window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) && (rhiState.backend === 'd3d12' || rhiState.backend === 'vulkan')) {
      try { if (window.BX_EXPOSED && window.BX_EXPOSED.setVideoPlayerType) window.BX_EXPOSED.setVideoPlayerType('webgpu'); } catch (e) {}
    }
    return true;
  }

  // ---------- 7. RHI (video + canvas + prefs reais) ----------
  function applyRHI() {
    if (window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) return; // BAIXO LAG: RHI OFF
    getStreamElements().forEach(function (el) {
      if (rhiState.backend === 'auto' || rhiState.backend === 'd3d11') el.style.transform = '';
      else el.style.transform = 'translateZ(0)'; // D3D12 / Vulkan / OpenGL: força camada GPU
    });
    // Backend -> player do H4YZ1N-Better Cloud (funciona nos 2 modos)
    try {
      if (window.BX_EXPOSED && window.BX_EXPOSED.setVideoPlayerType) {
        if (rhiState.backend === 'd3d12' || rhiState.backend === 'vulkan') window.BX_EXPOSED.setVideoPlayerType('webgpu');
        else if (rhiState.backend === 'd3d11') window.BX_EXPOSED.setVideoPlayerType('webcodecs');
      }
    } catch (e) {}
    setBxStreamPref('video.player.type', rhiState.backend === 'd3d12' || rhiState.backend === 'vulkan' ? 'webgpu' : rhiState.backend === 'd3d11' ? 'webcodecs' : 'auto');
    if (rhiState.resolution !== 'auto') setBxStreamPref('video.resolution', rhiState.resolution + 'p');
    if (rhiState.fps !== 'auto') setBxStreamPref('video.maxFps', parseInt(rhiState.fps, 10));
    saveStates();
  }

  // ---------- 8. FIXES POR MODO (switches agora fazem algo de verdade) ----------
  // v9.4: pref video.maxBitrate e em bps (padrao 5120000, max 15360000 = ilimitado).
  // Destravado = 15360000 (ilimitado, o core nao injeta teto no SDP).
  // Travado (fallback) = 5000000 bps (~5 Mb).
  function btrPrefValue() {
    try { if (window.H4YZ1N_BTR && window.H4YZ1N_BTR.isLocked()) return 5000000; } catch (e) {}
    return 15360000;
  }
  function applyRemoteFix(on) {
    // Remote Play: o console é o servidor — o gargalo é queda de resolução/bitrate
    setBxStreamPref('video.preventResolutionDrops', !!on);
    setBxStreamPref('video.maxBitrate', btrPrefValue()); // v9.4: ilimitado se destravado, 5 Mb se travado
    bitrateEnabled = true; // o patch SDP fica ativo para tirar/por o teto conforme o toggle
    if (on) patchSdpBitrate();
  }
  function applyXcloudFix(on) {
    // xCloud: força codec/qualidade mais estável e impede queda de resolução
    setBxStreamPref('video.preventResolutionDrops', !!on);
    setBxStreamPref('video.maxBitrate', btrPrefValue()); // v9.4: ilimitado se destravado, 5 Mb se travado
    if (on) patchSdpBitrate();
  }
  function applyBitrateBoost(on) {
    // v9.4: o switch "BTR destravado" — on = destravado (livre), off = travado em 5 Mb.
    bitrateEnabled = true;
    try { if (window.H4YZ1N_BTR_SET) window.H4YZ1N_BTR_SET(!!on); } catch (e) {}
    setBxStreamPref('video.maxBitrate', btrPrefValue());
    if (on) patchSdpBitrate();
  }

  // ---------- 9. GTA V CHEATS (gamepad virtual — Remote + xCloud) ----------
  var BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  var CHEATS = [
    { name: 'Invencibilidade', seq: ['RIGHT','A','RIGHT','LEFT','RIGHT','RB','RIGHT','LEFT','A','Y'], phone: '1-999-724-654-5537', cat: 'vida' },
    { name: 'Vida e Colete', seq: ['B','LB','Y','RT','A','X','B','RIGHT','X','LB','LB','LB'], phone: '1-999-887-853', cat: 'vida' },
    { name: 'Armas', seq: ['Y','RT','LEFT','LB','A','RIGHT','Y','DOWN','X','LB','LB','LB'], phone: '1-999-866-587', cat: 'armas' },
    { name: 'Super Pulo', seq: ['LEFT','LEFT','Y','Y','RIGHT','RIGHT','LEFT','RIGHT','X','RB','RT'], cat: 'habilidades' },
    { name: 'Gravidade Lunar', seq: ['LEFT','LEFT','LB','RB','LB','RIGHT','LEFT','LB','LEFT'], phone: '1-999-356-2837', cat: 'mundo' },
    { name: 'Diminuir Procurado', seq: ['RB','RB','B','RT','RIGHT','LEFT','RIGHT','LEFT','RIGHT','LEFT'], phone: '1-999-529-3787', cat: 'policia' },
    { name: 'Aumentar Procurado', seq: ['RB','RB','B','RT','LEFT','RIGHT','LEFT','RIGHT','LEFT','RIGHT'], cat: 'policia' },
    { name: 'Paraquedas', seq: ['LEFT','RIGHT','LB','LT','RB','RT','RT','LEFT','LEFT','RIGHT','LB'], phone: '1-999-759-3483', cat: 'geral' },
    { name: 'Skyfall', seq: ['LB','LT','RB','RT','LEFT','RIGHT','LEFT','RIGHT','LB','LT','RB','RT','LEFT','RIGHT','LEFT','RIGHT'], phone: '1-999-759-3255', cat: 'geral' },
    { name: 'Munição Explosiva', seq: ['RIGHT','X','A','LEFT','RB','RT','LEFT','RIGHT','RIGHT','LB','LB','LB'], cat: 'armas' },
    { name: 'Munição Flamejante', seq: ['LB','RB','X','RB','LEFT','RT','RB','LEFT','X','RIGHT','LB','LB'], phone: '1-999-462-363-4279', cat: 'armas' },
    { name: 'Buzzard', seq: ['B','B','LB','B','B','B','LB','LT','RB','Y','B','Y'], phone: '1-999-289-9633', cat: 'veiculos' },
    { name: 'Comet', seq: ['RB','B','RT','RIGHT','LB','LT','A','A','X','RB'], phone: '1-999-266-38', cat: 'veiculos' },
    { name: 'Rapid GT', seq: ['RT','LB','B','RIGHT','LB','RB','RIGHT','LEFT','B','RT'], phone: '1-999-727-4348', cat: 'veiculos' }
  ];
    var virtualState = null;
  var isAutomating = false;
  var origGetGamepads = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : function () { return []; };
  function createEmptyGamepad() {
    return { id: 'Xbox 360 Controller', index: 0, connected: true, timestamp: performance.now(), mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, function () { return { pressed: false, touched: false, value: 0 }; }), hapticActuators: [] };
  }
  // ==================== XPAD — TECLADO + MOUSE VIRAM CONTROLE XBOX ====================
  // Como funciona: o xCloud / Remote Play lê o controle por navigator.getGamepads().
  // O XPAD cria um controle virtual no slot 0 e traduz teclado + mouse + toque p/ ele.
  // Funciona nos 2 modos (video = nuvem, canvas = Remote) porque os 2 usam a mesma API.
  // Se um controle físico (ex: GameSir) já estiver conectado, o XPAD cede o slot 0 p/ ele
  // — a não ser que "Forçar XPAD" esteja ligado. Cheat do GTA tem prioridade sobre o XPAD.
  // MAPA OFICIAL XPAD (teclado -> Xbox) — também aparece na aba XPAD do painel:
  //   WASD / Setas-esq = Analógico ESQ (mover) | MOUSE = Analógico DIR (mira)
  //   Clique ESQ / T = RT (atirar) | Clique DIR / G = LT (mirar)
  //   ESPAÇO = A (pular/confirmar) | SHIFT ESQ / C = B (cancelar/correr)
  //   R = X (recarregar) | F = Y (interagir) | Q = LB | E = RB
  //   TAB = View (voltar) | ENTER / P = Menu / PAUSE | G = Nexus (Xbox) | H = Share
  //   CTRL ESQ / Z = L3 (agachar) | ALT / V = R3 | SETAS = D-Pad
  //   ESC = solta o mouse / abre o painel (NÃO vai p/ o jogo, p/ não travar)
  var xpad = { enabled: false, force: false, sens: 0.9, showTouch: false, mouseMode: 'lock' }; // v9.3: XPAD OFF por padrao (BAIXO LAG)
  try {
    var _xe = localStorage.getItem('h4yz1n-xpad-enabled'); if (_xe !== null) xpad.enabled = (_xe === '1');
    var _xf = localStorage.getItem('h4yz1n-xpad-force'); if (_xf !== null) xpad.force = (_xf === '1');
    var _xs = parseFloat(localStorage.getItem('h4yz1n-xpad-sens') || '0.9'); if (!isNaN(_xs)) xpad.sens = Math.max(0.2, Math.min(2, _xs));
    var _xt = localStorage.getItem('h4yz1n-xpad-touch'); if (_xt !== null) xpad.showTouch = (_xt === '1');
    else { try { xpad.showTouch = (('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0) && !(window.matchMedia && window.matchMedia('(pointer:fine)').matches)); } catch (e) {} }
    var _xm = localStorage.getItem('h4yz1n-xpad-mouse'); if (_xm) xpad.mouseMode = _xm;
  } catch (e) {}
  if (window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) xpad.enabled = false; // v9.3: XPAD OFF por padrao
  function saveXpad() {
    try {
      localStorage.setItem('h4yz1n-xpad-enabled', xpad.enabled ? '1' : '0');
      localStorage.setItem('h4yz1n-xpad-force', xpad.force ? '1' : '0');
      localStorage.setItem('h4yz1n-xpad-sens', String(xpad.sens));
      localStorage.setItem('h4yz1n-xpad-touch', xpad.showTouch ? '1' : '0');
      localStorage.setItem('h4yz1n-xpad-mouse', xpad.mouseMode);
    } catch (e) {}
  }
  // BAIXO LAG: quando ligado, desliga XPAD/DLSS de verdade (nao so o botao)
  window.__H4YZ1N_DUAL_SET_LOWLAG = function (on) {
    try { if (on) { dlssState.enabled = false; xpad.enabled = false; saveStates(); saveXpad(); applyDLSS5(); } } catch (e) {}
  };
  // ---------- XPAD KEYMAP — REDEFINIR TECLAS + PRESETS DE PC ----------
  // Cada ação tem 1 ou mais teclas (ex: B = SHIFT ESQ / C de fábrica).
  // "Trocar" substitui pela tecla nova — a antiga deixa de funcionar p/ aquela ação.
  // Se a tecla nova já era de outra ação, ela muda de dono (rouba) p/ não disparar 2 botões.
  // Presets podem ter a MESMA tecla em 2 ações de propósito (ex: Forza W = stick + RT,
  // Brawlhalla K = B + Y) — por isso preset aplica direto, sem roubar.
  var XPAD_DEFAULT_MAP = {
    MOVE_UP: ['KeyW'], MOVE_DOWN: ['KeyS'], MOVE_LEFT: ['KeyA'], MOVE_RIGHT: ['KeyD'],
    A: ['Space'], B: ['ShiftLeft', 'ShiftRight', 'KeyC'], X: ['KeyR'], Y: ['KeyF'],
    LB: ['KeyQ'], RB: ['KeyE'], LT: ['KeyG'], RT: ['KeyT'],
    VIEW: ['Tab'], MENU: ['Enter', 'KeyP'], L3: ['ControlLeft', 'KeyZ'], R3: ['AltLeft', 'KeyV'],
    UP: ['ArrowUp'], DOWN: ['ArrowDown'], LEFT: ['ArrowLeft'], RIGHT: ['ArrowRight'],
    NEXUS: ['KeyN'], SHARE: ['KeyH']
  };
  var XPAD_ACTION_ORDER = ['MOVE_UP','MOVE_DOWN','MOVE_LEFT','MOVE_RIGHT','A','B','X','Y','LB','RB','LT','RT','UP','DOWN','LEFT','RIGHT','VIEW','MENU','NEXUS','SHARE','L3','R3'];
  var XPAD_ACTION_LABELS = {
    MOVE_UP: 'Mover ↑', MOVE_DOWN: 'Mover ↓', MOVE_LEFT: 'Mover ←', MOVE_RIGHT: 'Mover →',
    A: 'A — pular / confirmar', B: 'B — cancelar / correr', X: 'X — recarregar', Y: 'Y — interagir',
    LB: 'LB', RB: 'RB', LT: 'LT — mirar (teclado)', RT: 'RT — atirar (teclado)',
    UP: 'D-Pad ↑', DOWN: 'D-Pad ↓', LEFT: 'D-Pad ←', RIGHT: 'D-Pad →',
    VIEW: 'View (voltar)', MENU: 'Menu / Pause', NEXUS: 'Nexus (Xbox)', SHARE: 'Share',
    L3: 'L3 — agachar', R3: 'R3'
  };
  function xpadCloneMap(m) { var o = {}; Object.keys(m).forEach(function (k) { o[k] = (m[k] || []).slice(); }); return o; }
  // ---------- PRESETS — TECLAS IGUAIS DE PC ----------
  // A tecla que você aperta é a do PC, e ela dispara o botão do Xbox que faz a mesma ação no console.
  var XPAD_PRESETS = {
    padrao: { label: 'Padrão H4YZ1N', emoji: '🎮', desc: 'Mapa equilibrado p/ qualquer jogo: WASD mover, Espaço = A, Shift = B, R = X, F = Y, Q = LB, E = RB, T = RT, G = LT.', map: null },
    gta5: { label: 'GTA 5 — PC', emoji: '🚗', desc: 'Igual PC: Shift = correr (A), Espaço = pular / freio de mão no carro (X), F = entrar no carro (Y), E/R = interagir / recarregar (RB), Q = cobertura (LB), C = agachar (B). No carro, W = acelerar, S = frear, Espaço = freio de mão.',
      map: { MOVE_UP: ['KeyW'], MOVE_DOWN: ['KeyS'], MOVE_LEFT: ['KeyA'], MOVE_RIGHT: ['KeyD'], A: ['ShiftLeft', 'ShiftRight'], B: ['KeyC'], X: ['Space'], Y: ['KeyF'], LB: ['KeyQ'], RB: ['KeyE', 'KeyR'], LT: ['KeyG'], RT: ['KeyT'], VIEW: ['Tab'], MENU: ['Enter', 'KeyP'], L3: ['ControlLeft'], R3: ['AltLeft'], UP: ['ArrowUp'], DOWN: ['ArrowDown'], LEFT: ['ArrowLeft'], RIGHT: ['ArrowRight'], NEXUS: ['KeyN'], SHARE: ['KeyH'] } },
    brawlhalla: { label: 'Brawlhalla — PC', emoji: '⚔️', desc: 'Igual PC (J/K/L/I): Espaço = pular (A), J = ataque leve (X), K = ataque pesado (B + Y), L = esquiva (LT + RT), I = pegar / jogar (LB + RB). WASD move — W pra cima também pula, como no jogo.',
      map: { MOVE_UP: ['KeyW'], MOVE_DOWN: ['KeyS'], MOVE_LEFT: ['KeyA'], MOVE_RIGHT: ['KeyD'], A: ['Space'], B: ['KeyK'], X: ['KeyJ'], Y: ['KeyK'], LB: ['KeyI'], RB: ['KeyI'], LT: ['KeyL'], RT: ['KeyL'], VIEW: ['Tab'], MENU: ['Enter', 'KeyP'], L3: ['ShiftLeft'], R3: ['KeyV'], UP: ['ArrowUp'], DOWN: ['ArrowDown'], LEFT: ['ArrowLeft'], RIGHT: ['ArrowRight'], NEXUS: ['KeyN'], SHARE: ['KeyH'] } },
    forza6: { label: 'Forza 6 — PC', emoji: '🏎️', desc: 'Igual PC de corrida: W = acelerar (RT), S = frear (LT), A/D = virar (stick), Espaço = freio de mão (A), R = rewind / voltar no tempo (Y), E = subir marcha (X), Q = descer marcha (B), C = câmera (LB).',
      map: { MOVE_UP: ['KeyW'], MOVE_DOWN: ['KeyS'], MOVE_LEFT: ['KeyA'], MOVE_RIGHT: ['KeyD'], A: ['Space'], B: ['KeyQ'], X: ['KeyE'], Y: ['KeyR'], LB: ['KeyC'], RB: ['KeyF'], LT: ['KeyS'], RT: ['KeyW'], VIEW: ['Tab'], MENU: ['Enter', 'KeyP'], L3: ['ControlLeft'], R3: ['AltLeft'], UP: ['ArrowUp'], DOWN: ['ArrowDown'], LEFT: ['ArrowLeft'], RIGHT: ['ArrowRight'], NEXUS: ['KeyN'], SHARE: ['KeyH'] } }
  };
  XPAD_PRESETS.padrao.map = xpadCloneMap(XPAD_DEFAULT_MAP);
  var XPAD_PRESET_ORDER = ['padrao', 'gta5', 'brawlhalla', 'forza6'];
  var xpadKeymap = {};
  var xpadPreset = 'padrao';
  try { var _pp = localStorage.getItem('h4yz1n-xpad-preset'); if (_pp && XPAD_PRESETS[_pp]) xpadPreset = _pp; else if (_pp === 'custom') xpadPreset = 'custom'; } catch (e) {}
  function saveXpadPreset() { try { localStorage.setItem('h4yz1n-xpad-preset', xpadPreset); } catch (e) {} }
  function xpadLoadKeymap() {
    try {
      var raw = localStorage.getItem('h4yz1n-xpad-keymap');
      if (raw) {
        var saved = JSON.parse(raw) || {};
        Object.keys(XPAD_DEFAULT_MAP).forEach(function (k) {
          var v = saved[k];
          if (typeof v === 'string' && v) xpadKeymap[k] = [v];
          else if (Array.isArray(v) && v.length) xpadKeymap[k] = v.slice();
          else xpadKeymap[k] = XPAD_DEFAULT_MAP[k].slice();
        });
        return;
      }
      xpadKeymap = xpadCloneMap(XPAD_PRESETS[xpadPreset === 'custom' ? 'padrao' : xpadPreset].map);
    } catch (e) { xpadKeymap = xpadCloneMap(XPAD_DEFAULT_MAP); }
  }
  xpadLoadKeymap();
  function saveXpadKeymap() { try { localStorage.setItem('h4yz1n-xpad-keymap', JSON.stringify(xpadKeymap)); } catch (e) {} }
  function xpadHas(action) {
    var arr = xpadKeymap[action] || [];
    for (var i = 0; i < arr.length; i++) if (xpadKeys[arr[i]]) return true;
    return false;
  }
  function xpadAllCodes() {
    var out = [];
    Object.keys(xpadKeymap).forEach(function (k) { (xpadKeymap[k] || []).forEach(function (c) { if (out.indexOf(c) === -1) out.push(c); }); });
    return out;
  }
  function xpadKeyLabel(code) {
    var m = { Space: 'ESPAÇO', ShiftLeft: 'SHIFT ESQ', ShiftRight: 'SHIFT DIR', ControlLeft: 'CTRL ESQ', ControlRight: 'CTRL DIR', AltLeft: 'ALT ESQ', AltRight: 'ALT DIR', Tab: 'TAB', Enter: 'ENTER', Escape: 'ESC', ArrowUp: 'SETA ↑', ArrowDown: 'SETA ↓', ArrowLeft: 'SETA ←', ArrowRight: 'SETA →', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' };
    if (m[code]) return m[code];
    if (code.indexOf('Key') === 0) return code.slice(3);
    if (code.indexOf('Digit') === 0) return code.slice(5);
    if (code.indexOf('Numpad') === 0) return 'NUM ' + code.slice(6);
    return code;
  }
  function xpadKeymapLabel(action) {
    var arr = xpadKeymap[action] || [];
    if (!arr.length) return '— SEM TECLA —';
    return arr.map(xpadKeyLabel).join(' / ');
  }
  function xpadMarkCustom() { if (xpadPreset !== 'custom') { xpadPreset = 'custom'; saveXpadPreset(); } }
  function xpadSetKey(action, newCode) {
    Object.keys(xpadKeymap).forEach(function (k) {
      if (k === action) return;
      xpadKeymap[k] = (xpadKeymap[k] || []).filter(function (c) { return c !== newCode; });
    });
    xpadKeymap[action] = [newCode];
    xpadMarkCustom();
  }
  function xpadApplyPreset(id) {
    if (!XPAD_PRESETS[id]) return false;
    xpadKeymap = xpadCloneMap(XPAD_PRESETS[id].map);
    xpadPreset = id;
    saveXpadKeymap(); saveXpadPreset();
    xpadKeys = {}; try { xpadRefreshFromKeys(); } catch (e) {}
    return true;
  }
  function xpadResetKeymap() {
    xpadApplyPreset('padrao');
  }
  var xpadRebinding = null;
  function xpadCancelRebind() {
    if (xpadRebinding && xpadRebinding.onDone) { try { xpadRebinding.onDone(null); } catch (e) {} }
    xpadRebinding = null;
  }
  var xpadState = null;
  var xpadKeys = {}; // e.code -> true
  var xpadMouse = { rx: 0, ry: 0, lastMove: 0, locked: false, dragging: false, lastX: 0, lastY: 0 };
  var xpadTouch = { lx: 0, ly: 0, active: false };
  function xpadEnsureState() {
    if (!xpadState) xpadState = createEmptyGamepad();
    xpadState.id = 'Xbox 360 Controller (H4YZ1N XPAD)';
    xpadState.index = 0; xpadState.connected = true; xpadState.mapping = 'standard';
    return xpadState;
  }
  function xpadSetBtn(idx, down, val) {
    var st = xpadEnsureState();
    var b = st.buttons[idx]; if (!b) return;
    b.pressed = !!down; b.touched = !!down; b.value = down ? (typeof val === 'number' ? val : 1) : 0;
  }
  function xpadRefreshFromKeys() {
    var st = xpadEnsureState();
    var x = ((xpadHas('MOVE_RIGHT') ? 1 : 0) - (xpadHas('MOVE_LEFT') ? 1 : 0));
    var y = ((xpadHas('MOVE_DOWN') ? 1 : 0) - (xpadHas('MOVE_UP') ? 1 : 0));
    if (xpadTouch.active) { x = xpadTouch.lx; y = xpadTouch.ly; }
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    st.axes[0] = Math.max(-1, Math.min(1, x));
    st.axes[1] = Math.max(-1, Math.min(1, y));
    xpadSetBtn(BTN.A, xpadHas('A'));
    xpadSetBtn(BTN.B, xpadHas('B'));
    xpadSetBtn(BTN.X, xpadHas('X'));
    xpadSetBtn(BTN.Y, xpadHas('Y'));
    xpadSetBtn(BTN.LB, xpadHas('LB'));
    xpadSetBtn(BTN.RB, xpadHas('RB'));
    xpadSetBtn(BTN.LT, !!(xpadHas('LT') || xpadMouse._ltKey));
    xpadSetBtn(BTN.RT, !!(xpadHas('RT') || xpadMouse._rtKey));
    xpadSetBtn(BTN.VIEW, xpadHas('VIEW'));
    xpadSetBtn(BTN.MENU, xpadHas('MENU'));
    xpadSetBtn(BTN.L3, xpadHas('L3'));
    xpadSetBtn(BTN.R3, xpadHas('R3'));
    xpadSetBtn(BTN.UP, xpadHas('UP'));
    xpadSetBtn(BTN.DOWN, xpadHas('DOWN'));
    xpadSetBtn(BTN.LEFT, xpadHas('LEFT'));
    xpadSetBtn(BTN.RIGHT, xpadHas('RIGHT'));
    xpadSetBtn(16, xpadHas('NEXUS'));
    xpadSetBtn(17, xpadHas('SHARE'));
    st.timestamp = performance.now();
  }
  // Mouse -> Analógico DIR (mira). Decai p/ 0 quando para, como um analógico real.
  function xpadOnMouseMove(dx, dy) {
    var st = xpadEnsureState();
    var f = (xpad.sens || 0.9) / 220;
    xpadMouse.rx = Math.max(-1, Math.min(1, xpadMouse.rx + dx * f));
    xpadMouse.ry = Math.max(-1, Math.min(1, xpadMouse.ry + dy * f));
    xpadMouse.lastMove = performance.now();
    st.axes[2] = xpadMouse.rx; st.axes[3] = xpadMouse.ry; st.timestamp = performance.now();
    xpadStartDecay();
  }
  // v9.3: o loop de decay rodava rAF P/ SEMPRE, mesmo com XPAD desligado.
  // Agora so roda quando o XPAD esta ligado, e para sozinho quando desliga.
  var xpadDecayRunning = false;
  function xpadDecayLoop() {
    if (!xpad.enabled) { xpadDecayRunning = false; return; }
    xpadDecayRunning = true;
    // v9.7: para sozinho quando o mouse esta parado (antes rodava rAF para sempre com XPAD ligado)
    if (performance.now() - xpadMouse.lastMove > 600 && Math.abs(xpadMouse.rx) < 0.02 && Math.abs(xpadMouse.ry) < 0.02) { xpadDecayRunning = false; return; }
    try {
      if (xpadState && performance.now() - xpadMouse.lastMove > 60) {
        xpadMouse.rx *= 0.82; xpadMouse.ry *= 0.82;
        if (Math.abs(xpadMouse.rx) < 0.02) xpadMouse.rx = 0;
        if (Math.abs(xpadMouse.ry) < 0.02) xpadMouse.ry = 0;
        xpadState.axes[2] = xpadMouse.rx; xpadState.axes[3] = xpadMouse.ry;
      }
    } catch (e) {}
    requestAnimationFrame(xpadDecayLoop);
  }
  function xpadStartDecay() { if (xpad.enabled && !xpadDecayRunning) requestAnimationFrame(xpadDecayLoop); }
  xpadStartDecay();
  function xpadIsTypingTarget(t) {
    try {
      if (!t) return false;
      var tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
      if (t.isContentEditable) return true;
      if (t.closest && t.closest('#bx-unified-panel, #bx-toggle-btn, #bx-xpad-touch, input, textarea, select')) return true;
    } catch (e) {}
    return false;
  }
  function xpadOnKey(e, down) {
    try {
      var code = e.code || e.key || '';
      if (xpadRebinding && down) {
        if (code === 'Escape') { xpadCancelRebind(); if (e.preventDefault) e.preventDefault(); return; }
        if (code === 'F5' || code === 'MetaLeft' || code === 'MetaRight' || code === 'OSLeft' || code === 'OSRight') return;
        if (!code) return;
        var act = xpadRebinding.action;
        xpadSetKey(act, code);
        saveXpadKeymap(); saveXpadPreset(); xpadRefreshFromKeys();
        var cb = xpadRebinding.onDone; xpadRebinding = null;
        if (cb) { try { cb(code); } catch (err2) {} }
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        return;
      }
      if (xpadRebinding && !down) return;
      if (!xpad.enabled) return;
      if (isAutomating) return;
      if (xpadIsTypingTarget(e.target)) return;
      var used = xpadAllCodes();
      if (used.indexOf(code) === -1) return;
      if (!getStreamElements().length) return;
      if (down) { if (xpadKeys[code]) return; xpadKeys[code] = true; } else { delete xpadKeys[code]; }
      xpadRefreshFromKeys();
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
    } catch (err) {}
  }
  window.addEventListener('keydown', function (e) { xpadOnKey(e, true); }, true);
  window.addEventListener('keyup', function (e) { xpadOnKey(e, false); }, true);
  window.addEventListener('blur', function () { xpadKeys = {}; try { xpadRefreshFromKeys(); } catch (e) {} });
  // Mouse — clique = gatilho | movimento = mira
  document.addEventListener('mousemove', function (e) {
    try {
      if (!xpad.enabled || isAutomating) return;
      if (xpadMouse.locked) { xpadOnMouseMove(e.movementX || 0, e.movementY || 0); return; }
      if (xpad.mouseMode === 'drag' && xpadMouse.dragging) {
        var dx = e.clientX - xpadMouse.lastX, dy = e.clientY - xpadMouse.lastY;
        xpadMouse.lastX = e.clientX; xpadMouse.lastY = e.clientY;
        xpadOnMouseMove(dx * 2.2, dy * 2.2);
      }
    } catch (err) {}
  }, true);
  document.addEventListener('mousedown', function (e) {
    try {
      if (!xpad.enabled || isAutomating) return;
      if (xpadIsTypingTarget(e.target)) return;
      if (!getStreamElements().length) return;
      if (xpad.mouseMode === 'drag') { xpadMouse.dragging = true; xpadMouse.lastX = e.clientX; xpadMouse.lastY = e.clientY; }
      if (e.button === 0) { xpadMouse._rtKey = true; xpadRefreshFromKeys(); }
      if (e.button === 2) { xpadMouse._ltKey = true; xpadRefreshFromKeys(); }
      if (e.button === 1) { xpadSetBtn(BTN.R3, true); }
    } catch (err) {}
  }, true);
  window.addEventListener('mouseup', function (e) {
    try {
      xpadMouse.dragging = false;
      if (e.button === 0) { xpadMouse._rtKey = false; xpadRefreshFromKeys(); }
      if (e.button === 2) { xpadMouse._ltKey = false; xpadRefreshFromKeys(); }
      if (e.button === 1) { xpadSetBtn(BTN.R3, false); }
    } catch (err) {}
  }, true);
  document.addEventListener('contextmenu', function (e) {
    try { if (xpad.enabled && !isAutomating && getStreamElements().length && !xpadIsTypingTarget(e.target)) e.preventDefault(); } catch (err) {}
  });
  document.addEventListener('pointerlockchange', function () {
    xpadMouse.locked = !!(document.pointerLockElement);
  });
  function xpadRequestMouseLock() {
    try {
      var el = getStreamElements()[0] || document.querySelector('video') || document.body;
      if (el && el.requestPointerLock) el.requestPointerLock();
      else if (document.body && document.body.requestPointerLock) document.body.requestPointerLock();
    } catch (e) {}
  }

  // ---------- XPAD TOUCH — overlay p/ Safari no iPhone (sem teclado/mouse) ----------
  function xpadBuildTouch() {
    try {
      if (document.getElementById('bx-xpad-touch')) return;
      if (!document.body) { setTimeout(xpadBuildTouch, 800); return; }
      var st = document.createElement('style');
      st.textContent = [
        '#bx-xpad-touch{position:fixed;left:0;right:0;bottom:0;z-index:9999990;pointer-events:none;display:none;padding:10px 10px calc(10px + env(safe-area-inset-bottom));justify-content:space-between;align-items:flex-end;gap:10px;}',
        '#bx-xpad-touch.on{display:flex;}',
        '.xpad-stick{width:128px;height:128px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.35);position:relative;pointer-events:auto;touch-action:none;}',
        '.xpad-knob{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(0,255,136,.85);box-shadow:0 4px 14px rgba(0,0,0,.5);}',
        '.xpad-btns{display:grid;grid-template-columns:repeat(4,52px);gap:7px;pointer-events:auto;}',
        '.xpad-btn{width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900;font-size:13px;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;}',
        '.xpad-btn.hit{background:#00ff88;color:#000;border-color:#00ff88;}',
        '.xpad-btn.wide{grid-column:span 2;width:auto;border-radius:26px;font-size:11px;}',
        '#bx-xpad-touch .xpad-lbl{position:absolute;left:0;right:0;bottom:-18px;text-align:center;font-size:9px;color:rgba(255,255,255,.6);}'
      ].join('\n');
      document.documentElement.appendChild(st);
      var wrap = document.createElement('div'); wrap.id = 'bx-xpad-touch';
      wrap.innerHTML = '<div class="xpad-stick" id="xpad-stick"><div class="xpad-knob" id="xpad-knob"></div><div class="xpad-lbl">MOVER</div></div>' +
        '<div class="xpad-btns">' +
        '<div class="xpad-btn" data-btn="LB">LB</div><div class="xpad-btn" data-btn="RB">RB</div><div class="xpad-btn" data-btn="LT">LT</div><div class="xpad-btn" data-btn="RT">RT</div>' +
        '<div class="xpad-btn" data-btn="X">X</div><div class="xpad-btn" data-btn="Y">Y</div><div class="xpad-btn" data-btn="A">A</div><div class="xpad-btn" data-btn="B">B</div>' +
        '<div class="xpad-btn wide" data-btn="VIEW">VIEW</div><div class="xpad-btn wide" data-btn="MENU">PAUSE</div>' +
        '</div>';
      document.body.appendChild(wrap);
      // Botões — toque = aperta, solta = solta
      wrap.querySelectorAll('.xpad-btn').forEach(function (b) {
        var name = b.getAttribute('data-btn');
        var idx = BTN[name]; if (idx === undefined) return;
        function down(e) { try { e.preventDefault(); } catch (_) {} b.classList.add('hit'); xpadSetBtn(idx, true); if (xpadState) xpadState.timestamp = performance.now(); }
        function up(e) { try { e.preventDefault(); } catch (_) {} b.classList.remove('hit'); xpadSetBtn(idx, false); }
        b.addEventListener('touchstart', down, { passive: false });
        b.addEventListener('touchend', up, { passive: false });
        b.addEventListener('touchcancel', up, { passive: false });
        b.addEventListener('mousedown', down); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
      });
      // Analógico esquerdo por toque
      var stick = wrap.querySelector('#xpad-stick'), knob = wrap.querySelector('#xpad-knob'), tid = null;
      function stickMove(t) {
        var r = stick.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = Math.max(-1, Math.min(1, (t.clientX - cx) / (r.width / 2)));
        var dy = Math.max(-1, Math.min(1, (t.clientY - cy) / (r.height / 2)));
        var len = Math.sqrt(dx * dx + dy * dy); if (len > 1) { dx /= len; dy /= len; }
        xpadTouch.lx = dx; xpadTouch.ly = dy; xpadTouch.active = true;
        knob.style.transform = 'translate(' + (dx * 34) + 'px,' + (dy * 34) + 'px)';
        xpadRefreshFromKeys();
      }
      function stickEnd() { tid = null; xpadTouch.lx = 0; xpadTouch.ly = 0; xpadTouch.active = false; knob.style.transform = ''; xpadRefreshFromKeys(); }
      stick.addEventListener('touchstart', function (e) { try { e.preventDefault(); } catch (_) {} var t = e.changedTouches[0]; tid = t.identifier; stickMove(t); }, { passive: false });
      stick.addEventListener('touchmove', function (e) { try { e.preventDefault(); } catch (_) {} for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === tid) stickMove(e.changedTouches[i]); }, { passive: false });
      stick.addEventListener('touchend', stickEnd, { passive: false });
      stick.addEventListener('touchcancel', stickEnd, { passive: false });
      xpadUpdateTouchVisibility();
    } catch (e) {}
  }
  function xpadUpdateTouchVisibility() {
    try {
      var w = document.getElementById('bx-xpad-touch'); if (!w) return;
      w.classList.toggle('on', !!(xpad.enabled && xpad.showTouch));
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(xpadBuildTouch, 1500); });
  else setTimeout(xpadBuildTouch, 1500);
  // v9.7: antes reconstruia o overlay de toque INTEIRO (DOM + listeners) a cada 4s; agora constroi 1x e so reconstrói ao girar/redimensionar
  var _xpadTouchRebuildT = null;
  function _xpadTouchRebuildSoon(){ if (_xpadTouchRebuildT) return; _xpadTouchRebuildT = setTimeout(function(){ _xpadTouchRebuildT = null; if (xpad.enabled && xpad.showTouch) xpadBuildTouch(); }, 300); }
  window.addEventListener('orientationchange', _xpadTouchRebuildSoon);
  window.addEventListener('resize', _xpadTouchRebuildSoon);

  // ==================== FIM XPAD (lógica) — overlay de toque vem em xpadBuildTouch() ====================
  // Re-instala o patch se o Xbox / H4YZ1N-Better Cloud sobrescrever getGamepads
  // (acontece nos 2 modos ao trocar de jogo/modo — era o que matava o cheat no Remote)
  function installGamepadPatch() {
    try {
      if (navigator.getGamepads && navigator.getGamepads._h4yz1nXpad) return; // v9.7: flag propria (antes usava _bxDualPatched, que o CONTROLE tambem marcava — o XPAD as vezes nem instalava)
      var base = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : origGetGamepads;
      // Guarda o original REAL (sem o nosso patch) para não encadear patches
      if (!navigator.getGamepads._bxDualOriginal) origGetGamepads = base;
      var patched = function () {
        var real = [];
        try { real = origGetGamepads() || []; } catch (e) { real = []; }
        var hasReal = false;
        for (var i = 0; i < real.length; i++) { if (real[i] && real[i].connected) { hasReal = true; break; } }
        // 1) Cheat do GTA tem prioridade total
        if (isAutomating && virtualState) {
          virtualState.timestamp = performance.now();
          var resCheat = [virtualState];
          for (var c = 0; c < 3; c++) resCheat.push(real[c] || null);
          return resCheat;
        }
        // 2) XPAD ligado + (sem controle físico OU forçado) -> virtual no slot 0
        if (xpad.enabled && (!hasReal || xpad.force)) {
          var xs = xpadEnsureState();
          xs.timestamp = performance.now();
          var resX = [xs];
          for (var j = 0; j < 3; j++) resX.push(real[j] || null);
          return resX;
        }
        // 3) Senão, deixa o controle físico / site como está
        return real;
      };
      patched._h4yz1nXpad = true;
      navigator.getGamepads = patched;
    } catch (e) {}
  }
  installGamepadPatch();
  // v9.7: reinstala no evento gamepadconnected + watchdog lento (antes a cada 5s para sempre)
  window.addEventListener('gamepadconnected', function(){ setTimeout(installGamepadPatch, 300); });
  setInterval(installGamepadPatch, 30000);

  function pressButton(idx, hold) {
    hold = hold || 120;
    return new Promise(function (resolve) {
      if (!virtualState) virtualState = createEmptyGamepad();
      virtualState.buttons[idx].pressed = true; virtualState.buttons[idx].value = 1; virtualState.buttons[idx].touched = true;
      setTimeout(function () {
        virtualState.buttons[idx].pressed = false; virtualState.buttons[idx].value = 0; virtualState.buttons[idx].touched = false;
        resolve();
      }, hold);
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function runCheatSequence(seq, statusEl) {
    if (isAutomating) return Promise.resolve();
    isAutomating = true; virtualState = createEmptyGamepad();
    installGamepadPatch();
    if (statusEl) statusEl.textContent = 'Executando cheat... (' + getModeLabel(getBxMode()) + ')';
    var chain = Promise.resolve();
    seq.forEach(function (t) {
      chain = chain.then(function () {
        var idx = BTN[String(t).toUpperCase()];
        if (idx === undefined) return Promise.resolve();
        return pressButton(idx).then(function () { return wait(220); });
      });
    });
    return chain.then(function () {
      if (statusEl) statusEl.textContent = 'Concluído ✅';
    }).catch(function () {
      if (statusEl) statusEl.textContent = 'Falhou — tente de novo dentro do jogo';
    }).finally(function () {
      setTimeout(function () { isAutomating = false; virtualState = null; if (statusEl) statusEl.textContent = 'Pronto'; }, 1500);
    });
  }

  // ---------- 10. PAINEL ----------
  // eDEX-UI v9.8: logo redonda H4YZ1N embutida (base64, 128px) — sem host externo, funciona offline no Safari/Edge
  var H4YZ1N_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAA+aElEQVR42u2dd7wdVbn3v89aM3ufXtIrgdAJVYogoHRQEbEEsCtesVCUKyBXLyZ5uUoXFLgKXLArN4GLFKWDtNBCDyUECBBCek5OTtllZq3n/WPNPmfnJCQhOScEdfjM5+wws2fPzPNbTy/CP9qmKjBZYILA8wKjBFo9TAvHZZpb8/cnGXhBwj9aTfh7iIfnFSYrIvqP9LrkH4Pg00wg9gu6dgJfVAuD8rB8NQeNR767Yu0AwcAEhecVmeL/BYCNTvQKEfCrEEAvqoWaIZBuBaVd8HELWt4Zb1vBK7A1Ko2IVzR7fkFREYQUw/N4cRhNEXkM1QI2/zj4uVB6GzmzfeXfQ2CShRcUpnkE/RcABpToU9xKL1kvGgS6G073AT6AZw9gMHGuDmLA9nlUD+gaHt30ULZ3TyAtOpQ20Gex8XSMeRLiGciJc/vcZ7ROnOhfAFgXoiMw1azCavXnO+D8YeAPQHU/omgw5PsQOfWkRS8ryrC4U2TeCogi5PkFIkuLQmRAMxyJBOYQG/zuozwCNOXRLQap1lioqzMQmQAm6QVFUuzG8DTW3gH2Thj5KHKMW1k0TfSbst6waQKg8vIqLxNAL9wO4iNx6afw/oPE9TasVgUST1e3lzfaxcyYK/Jam5iZS0XmLkcWdkFXCZYVwAqSFAD3jq9Do7pwydoYHVwPTTl0XCt++8GqY1vQfcZ4v9UgpaVeIGd7OUY3JO5F4uiv4G5ATpvee+9T7aaqL8imR/jJFpmSZis9D/5wnP866g8nqs+HF+4gLaTy8hKxd79m5OG3xDyzEFnQgSzrAMp9iGzRhjpwHh05BurqwoqXKm4vgPfI3DdAPZTLSFLqIxpitKEBHd6AThiC32u0+oPHe7/TCKW+3kIsgfsUwTEdK78BuQn53sJNFQiySbH6HvZ5yXC8fhvVY7HRdkGWe6CcmkfeFHPjLGPvelXktbaM4KXsOOjgoeiwkei4rdDRY9Ex49DBo6G+FlIPYjNw2FVuoud1iAMHsuh1WLgY89Yc5I2XkYULkAXzQSvgyqH1DehmLfj9N8Mdua33h27pqam3YAIY0uJCjLkZIz9HvjezFwibhmh47wGgU20v4X8yHF/3bdR/C1szPNye8/LWErXTnjfmr7PFPDIX6erKiA46aCi6xda4fQ5AR49DR28OLkEWvI0sWoi8+QrS0Ym8NgsiiyyYB4VuMFU6QEWuG4uOHgfq0RFjYPgw/JDRMGYMOnQk2tiMLJiLLHob8+gDmJdnIvMrgIjRqBbdZQTusK3wx07wfpfRGsQEkBbKGPNHTPoz5PSZvQpjH6X2nwYAQasHmeLRSTloOYNUTybKDwsnJKl5+A1jf/e0sTe+BPNXIHSFr44cg9t9H/z+h6LDRiCdXcjcOZinZyCzX0AWvo10d/SsajUW8jWB4HEOjM2OrWYrFcNrSctImvZylnwdDBmO32IrdJfd8VtuCy2t0N2NeeQ+zCP3Ia/ORtQBebS5Ef/hzUm/sbv6w7dy5OqiAIRiGSN/xHSfhfznvFUWwT8FAFZa9Rcdhzc/wkQ7Bjmbpuau2Ta6ZLqYe+YghQJQRBsa8Xvuh//Yp/FDhmHmvok8/RjmqceRN19DXBk1USB0Lh9WOJKtcu1d7bqWxSbS+7fyGQHvIE2gVELSEohFh43E77w7fre90G22g3IJc+/t2L/fjixe0MsVdh1BevLe6o7dyZOvtQFgpUVEciksPx+ZUn6vxMLGBUDFTStTPHrhNhBdAvJRiABNzb2zbHThQ2Lufi28aAroqM1wBxyBP+Tj0N2BmX4f5p7bMQveBAxaWw/5PIgJypvq2om83m9LVgZGkkB3J+JTtKEVv/9BuA8fgo7bEjv9Xszdf0VefA4hh9o8ulsGhC9/wEEcgYJPnse47yOn3d7DGTeikijvzar/2ck4ORsbNwNOZs+X6MIHjf3js9BVDIQfOQZ39Jfwe++LvP4Kdurvwsv0KdrQBHE+I7YfOIKvy2ZMAJ9LoWMFoik6ZgvST34Ov/d+mFkvYq//HfLiswEIksMfviXpGR9Wf+A2DojwKRi9FEpnIWe2o5OiHkvoHwIAlQfS80ZBfA3kDgeFtOzsVY/beMq9yMJOkAI6dDjus8fj99gXM+NB7PW/RRbOCzK4rj5cz/l3luHv5VYBQ6mIdK9A65pwRxyNP+KTyFtvYq+9Gnl5JlAHNTnct/ck/Y8DvA5tBsTgyy9jkuORMx7aWCJBNiLLPxwnv8bmRoKk5vHXbfz9v4k8NBeREhoJ7ugv4SZ+HXPPLUTX/RpZ9Dba0BIUN+/e25X+bkWFMcGv0N6G1tbhjzia9NjjMU88RnTNRciypSj16BbNpOcehpu4awpEpGlKJKcjp16yMRREGcBV3yvL9KLJYCZlXjMXXTbdRj+8EwoJknbg99iP9N9OR5bMw179C8ycl3oJ71Le15u1GRCWoq1DcZ//Jm7vA4mmXYP565/B1IIzuBN2Jzn/Y57GGhPeUzKV9uXfpmXKsoEEwcAAoHLDel4j5C+B3PGQOmnrkujkm4z900zIpRBZ0m/9EL/znkRXnIedfhda2wC1dZC+zwm/OiCkKdLRhh+/PelJZ4FAfNEPkQVvoa4W3WskyRWfVr/LGAcSQflxKH8B+cHsgdILZOCIf04rPn87Jr8naGKefCOOvzwNeXEZQgd+651JfvQzzDOPEl3+EyiXg13t3kesfn22KILuLqTYRfqZr+GO/QbRNRdjb5uGxk3QlCe55GO4L+6VQhrh/TJMegRy+uMDAYL+BUCPsnfOblB7NdjdwKT2D49F8ff+BitKSLKC9DPH4z73DaKfT8Y+cDvaPDgoT97xT7GJgLXIskX4zbYmmfwLzKyZRJecBWpBItz39iY596MOjMWlbVj3LeT0qf0NAul/4v90T6i9HaJWcC66fLqNvn87aAIW0jMvQoeNIJ50IixZBC2Dg4Pln3HLuAFpQnraT/HbTCA36USYPxfSPO6ED5BcdKSnIZ/pBYUTkDOu6k8Q9A8Aetj+T/fE196OkVYQF598o7WXPQp1QEMTyaTLkddmEV/0H2h9E+Rq3v9KXn+YjgrSvoT045/DfelE4nO+j7z0FJTy+P3HkNz0Fa8tNSFYQbFfQSD9R/xzd8LX3IehFYyPT77B2Mseh1qHDhlJcsmfia7+GfZv/4u2DMmSbTz/2nq5gSxbjN9mAsm51xBddjbm77eANOH3GUly81dUW+qycGbpq8jpv+0PEGwYACqmnp7TCvn7IN4JvItP/ovtIf6wMSQX/4nosrOx99yEDhr+z8vy1wqCGGlfhh85luQX/0v03z/B3HsT0BhAcMtXvTbXgU+LGHdAUAw3zERcfwCoZt+dXAvNf4d4T3AuPuUmay99LBB/5Oakp0wi+t2lmKceRluH/ov4azUXI+jqgJZBJKedg739euzfb0ZXAkGtwfs2TOkjyJnPbQgIzPrf6WQb3JSN/w35PcGk9r+nW3vpoz0rPz1lEtEvpmw84gtoZTer2auOb7LZkC6F+gZY0U7842/jDz4K9+GPAyuwD84jOukvBsRhbCvk/oj+dDA8r70LcmMAoEfjv2Ay1H0FNLF/fiyKv3c71IIOHhnY/u8uxcyZNbDErya4ZE9kJSTkrHZf9TubHCCcg5paMIbovNNJv/0f+I98Ao26sX96gfjUGy1ICrmdIHdt8LhOWy9a2vVT+k5y6LmHovmrEVLz1Jtx7rhpkBShqZnk8uuILj8b+/A9A0b8HmILVcQ1gfg2+xuZ7HO2VwNBJHy38rciEKvBkH2W9wIgqhDloFTEPHgH6eTLkDmzkbdfwTyyGB1Xb3TXMQnEWzP5QEFOuBedFDHlPv8u18+7VPqYonDJMLx7BhMNk+Xdmtv3CiOzl0GUklz0R+wt1wZtfyAUPsnigBXCV/5mRNfKy3MK3gfqqWbOF9NDfPEaoopeq0oAqjyQWvWhr2Oykk+6MRyW1kJHOzpmc5KfXEn8oxNCWpvJUb7va/g9tnCos0jxMOTMO9+tPiDvfvUf49AL7oCaQ0Fd/KU/W/un5xFdQTL5l7CijfiiHw4I8XtYtWSs3AjEBjUGUhcIWhNDcw06tAFtDZnAWEG6E2TBClhRhK5yuEYuy/NPPaLaCwLtQ/i+ANFe0GwUIEQx0rYYd9AnSL/2PXLf/AQkBt16MOUHT/DaUieQLgK/M3QuCZRdt6QSeffEP/9EqLsMSO0v74/i79wKphP3qa/hD/4Eue98Cm0Z2u9u3R7iV1h4ZNDIQDmFfISOH4zfYwy682j8qGZoyENdnKV/CyQpdJSRJZ2YFxZgnpiLzF4MHaUAGqjiBppVkfUSWyrHXXZMNSsy0o0DhChGli0kOfHHMHwU8Y+/hUoT7osTSH53nANr8d3TsGcc8264gKw765+s8LMtQZ6EXL155nXJ7XuNkBTQLbYh+a9fkTvxM9DVGWRXPzp5euR9hfi5CFUfUvX2Goc/akf8DiMCwZ1C4nrZe6WQRyToBbGFyEI5Rd5sw9z5Evah16CQhvNKaS+XqQDC+XDNHjFiEO9DmrnvAwQdWHEgbUso//f/Ye6+GfuX34CrJ7nqSNy/7ZeCi6B0bIgZrBsI1hEAEy0yzeHOvwNTdyiu5HIH/o81D78FOaX8qxuJrjwfO/1utHlQv7p3tVrRswbNB+LpqGbc8R/Ef3jLQKRiEojfV7HrI7t7cgYzIJGPkFkLsdc+CalHtxyCjm2BQfWBwFags4zMWYq8sgQzZyks7IBUw3edh6QChAEGgRhIy1DfSPnyacQ/+iYy5xVoaaL02De8bj5c8KXFmGQ7KLavSzm7rDvrv2giRFPBOnvVgzb+5t9AV5B+/6cAVXK/3H8hhuqVXyF+4vD7bI47aX90WENg4WTnrI+m7RXqctnKF6jP9RKz+i1ZA2UH7QXMs29j7p2NmTE3gM4apJxWiYcMBAMBBBshy5fiDvw47rhvEJ/0GSjncV/ZieQ3x4Xooe+6HPuDk9aFC8javX2TBYjwDTMxdVvJa29rbp//MbK0Dd1lL9LvTiL+5tG9efcDIfMjg9ZEUCjjP7UT6Yn7B2KU00CYDd289gLI+ap08D5gqVgbNTF4j3niLew1jyCzlwRuUHaBM3gfQDBQoY6KPjDll8icl4l+czFqm0mmfUbdp3ZXfNFj0h2RH8xC1SDvfCdreXvTgq/f1Z+Oqdka1EfnP2hkUSdEQnrC6dgrzkeScmBP/Wjq9bJ9CSu/lPQSvzsJMtn2029Wc4++/oLKbk0AhlPoLEF3gt9jLMkFn8R/ckdIHZqzEJssOTQTXwPkLdSGFqJfTMEfchR+sy1By0Rn3y8k3YrJR2B+kXls19MTqCow0aOXDkbk38GoeWCWsb97FqQbd/RXkMULsNPvRJta+1XrD3Z+ePGajyBx6AfGkH5z3yDr0fVj+f0FzgooOktgDel3P0J6yofBa7BMItPjo9CBuM2swkmWLsDc/GfcN85AKCJPLyL6+fSs+DF3GHrxASFYN9WuBweYZhBRfPFkTN0gSF10/oNCsQhDRuAmfg17zcUhh68/iV/tzo3DSmJwHenJ+2fo19Wz6PckcBMyf2kv4D+5E+kp+wOK5jYCCFyKNg/B/t9v8ZtvjfvgwQjd2MseQ5a1gcbgk0nh5Of13QFAVeAYj144BOUkQM19s625cw6iBdLPHo+5+xbMnJegpq7fZL/2Zf25kFHrvrgHOnZQWP1mE4viVEzDZd34T+yI+/TOwUrJ2Sq38wC5kgVEPdGvzsUdczxEIG+0Y6+YYRH1SO4AkosOXBMXMO8c6UNxnIitGwxlH104XSiX0BFj0D32I7ru1yF1u79MvpUcPQaNA/F1++G4g7cJTR7WJPOrO7r4Pnv1sXWRP2u7zjtxg/YC7st7oruOCp7JCghkgMp/vUcbW7AP3x2YwgcPRkwRe+UTyOKlCjkw7qw1cQGz+tU/xYVmS/7LYNQ88aaYu8Pqd0d/GTPjQWTx2yFvv1+1/mzlR5mb1hrcR3cIWrfTdyaYr3jpfHjxaRo8f0mafXa9ThunvcTse41K/CDNHD99r1NxN6/uGhWHkzWkX98HGvOorRIFZgD1AWOx1/0G9+kvgwXzehv22mfDIla7P/qzCYELrKqWmtXLfhT0YGzNeEjVXv20kWIo1PT7HIi5/jdoQ3O/rf4eZ08lkpePIBZ0aD1+l1FQegfWr9WET4NZWEyQQoJ0l7M9QYoJlJNASOdX8uX3rnYfjpUdlMJ3pKvqOoUEitlvpC6c7/sEioxAdxndYQT+oK2DZZC34blkgPQB79HG5sAF4hzuQ4eBFDF/mAmlToeti/Du+IyzrwsAMlbh/DfRGJm/RM0NL4EWcQd8HJkzG7NoXijO7Fe5b3pNvkig7PD7jofBmUdO3sF+92HVS9FhusvYjjK2vUS0vEjUVsQuL2JWlDCdGRGTKgL2cI+Mc5RTpJBgusrY9iK2vUDUViRaXgz/7ihhuhOklHGVCgj66gSJwx24NTTlgw8jrgpHD4Q+kIHY3Ps3/OGfBhzmibcxd79is0XyOXRSQ8jhWBmCZhWfv0zx6HlbgzkY0dCZY2F7qM8/5JPYqVeHQs1+0PxXUfpqorAK63OkJ+6P+8IevR66VYifsb/UI6UU010mXpFQuyKhoT2hsT2lqT2lsT2hvj0h35FgOsuYQjXxfIhZ+MDyTSHBdpapXZFQvyJ8P1wjpaE9pbYjwXZkHKFcxU18Hy5QTNAth+C3GxaeryYKoM44Qf9zARe4wG3XBS697S6ILxD97llBEkdUOxLX+Mke/a7ap7QajuDBHI2tq4VSam6eHaFF/J4fhe5OzMvPBuVvQwHQJ7oXfPwO3WE46cn7o1sNDW5eWYPsy4I0ppgQdyWwokiyokCcGmIviEIqSsl60hpLvrWBsmqWIiahpxNA4pGyw3YnxJ0JpbZOpOTJOYvNuHzRekqRJ2qpR3wNqUgIQxuzKh9VIGfxO4/GPP025CxaEyGFNADOhXvoV0+hjZAVy5AnH8Yd9inMS88gD85F5i9FR44ACl8A/sjKcF0FAB5VIT3/M1iDmfGmmOlzAY/72DGY6XeHGL/0D9fqcfbkoiAvdxpJ8uPDQyh3eSEoUGuRfyZxREWPriiyV8MYjtllb2IVclgESNST4JndsZCrZ99PZAWNHS62vVaF85iSw3an1Hd7/n3XIxlV00KMIcoa+JRxlMRzzQt/56WOZdjYoLEL7N2blXUUI8FTeMT2pEMbsNc+gbyxPANBElifV1T6MXDkHZqvw955I8mkn6O/vhgzrw079XmTfncEIPui549AzliAqlSCRFHVigo+Y23cDol2Q5yam2ZZ6e4KrdWGjMDc81e0vjnkrPVLkIfg7FGFkU0kZx4SAjNd5TUTvxLVc4oknrjsSbvK7DFmHCd96KjVfuX5+a/z+6fvQWo9adkhqUej8PYl9diyI1dyNJYNJ+91JMMaW1d7nemvP8+sBQuI62twNQ51EUQaHkpWdTH7A7ZCdxiB/eVDmOlz0FyEaMYJREOkuj9AoAq19cjs55BF8/G77Y29/07MX2cL393XYWubcIWPAr/OxEDaRwfINETnj8DW5UgLzt7xWsD+7vshc18LbVly/aD8VZt8WSpXetL+QeErJGv38WcAEK+BeImnITVEDlLvSFyC8w6XfU69o6tUoNFFxGWPSXxv5M4r4jySeHJlaPQRHYXu7Dpp73V8Suod+VSoSwWTeKQq8POO24oi2lRDetZh+E9MgCTttQyM9LtCKGmKmX4Pfu+DAY88MR+ZvYis1V6mB7ygq1MCfdY8+WAwmFeWiMxeFt73/ocjTz0aTt9Ar1+PAmSy5IxSijtqAn6vcT2+9XeDenEemyq1aqkzMZGx2D57ZCx5E1GHJUrDihdf1U/IKdYpOQf1xORstMp1omyvMzF5J9jUB+Aoa/YwWROUzu6E9Dv74ffZPCi2Odv/pqF6tKYOM+NBdMcPoM2tmLZOzMNvhfozlT3Rc5uRaa5iDZge549M8XBRK579wCN3vWqkbQU6aDA6bBTm6UfQ2roNz/Sp1vq9wqgm3Gd3DSvfmHenRGQhV+MhhyEndg1RLyFPROTBVCVvoIqoIk6xKtSYCOlpIr7qlpOIWA2m4nxSXbuH0WSJqWVHetJ+MLo5PHvcz65iVcjXInNfhUI3fusJoCXs7a8IJJ4oPwrs7j3+nl4OUMkp192Ic82QePvIPIEE3WJb6OxA5r624TF/6eM/Txxun81hSH1wsMh6PHDGtixCtAYAGRFyErR64xRJFUld9lcxXok8xGLXGG6IxGCRAJp3k/RhJDzj8CbSL+weHDhRFRfoLxlgDFIqILNmojt8AHDIM4uQri4POUj1I5lWVMUBsn/g3AehRqTQ7eWZhYDD7XMQ8uarSLrhMX+tMv8UoC4OKV2pX/8IX5Z9Y1QwrAkAhryxxF6wqWLKDlNMMcUEU3ZEiRKrIS8WYc1AMj0P8C7JZg10lvD7jUe3GxZEQ2TeOYVtPcUAJsLMfAK/5/4hj/D15cjLizN/tO5d5UmpPGlFKZDdQeCtduHtjkDw0VtgnnkMTNQ/iZ6Z6Yfz6OhmdLOWbPXLhouWNS0MhDoTU+st+ZKS60qIOspEHWVy3Qk1CdSqpdbGa7yVDaZT5ujyH58QOJit6jvYT2JAa2qRF5+G2jq0uRXp7kZeXFxB7fboBfVZbEBMkP/THDqpDq8fBMU8PFfMso4g/0dvhsx+Hu2PlK9qBdArOqwR6vO9yZwDE68NrNtYWuI6WsjRXDY0dnrq21MaVqQ0dinNZUur5GmO67AyUKk8mcu7lOJ2HgWD64IuYOi/iKEq5PLIwnmhD+VWO4CWMPe/aSBRbG40yHaVl2OynD+gYShiW8CrvNomUEKHjwKXhovlcv2X85cpRbpZKysNbhgw8kNsLUNrmhgW1TPc5RlasAzpgCEdMLRgGebzDIvqGZJvwJgBBIAQWP+QenRMSxB/WQpZ//2GQcrF0F9xsy2DOfh6O5B6TGTAj6+Y/lGYrgVgxhNF9ZB689JSA4putiWyYB5S7ELzgzfYAbTK1pjfaNk9NXGObYePobW7kRGFDjrTEmXvEIG8iWiMaxlS28iY5iHENhrYm/EKuQi/+SCiJ+f1uuOE/tEGswUls59HN9sqfH59OdJZVG0YBJR2CCeOkgiGVtJhd4FapNCh8vpyQNFRm8Oi+cHZMRA82g98cZ1kABvaOphvHHUciqKqvTWEmV4i2blGhCgDgAwkOI3A0HoUHYDfUTARMu9NdPtdQ5xgcRfy5nLRHQaB013CeXf5CF6WTCdsxVgop8qi7nCZMVsgzz9Fb9ftft6c32gdX0WEXByzSW2pDszCUkVzeeTNV9FBQ9BcHpYXYUlXhc20VnkCWyuq/Y4AzO8QOktoFKNDhiEd7Wvur7++LEoEeX3ZO+fhD8AWzPaMA/Tds/826mZk4GZFGAOFLqitD/0XSZC5K8IUE9Ut0csaYJo3PRM1laEgyLwVyLLu0KCgvhF57SU0109FH1plgQrI4s6Nm+iZee36JgMp1WMFNgYIghksby1HKzWI/f2ccQ5Z+DYUu9GhwxFfJCj3GbfHxMhKpQsaaqzyUXBYuCwnLor7f/V7D5EhTPXqCH7xjfDeRaRHzq9urxwf8M1K6JP8Zluvmxj6/x3YzDWeZOV6NRVtU7OsGIhgmkcvayDp2g6ryLMLRNJu/GbjA5te8FZI/uyHlSGVleYDMXRFEfPw67jxu69bFHC98BaUrLYV7dz75MO0FbpoL3fTnZZJvQOBnImoi/K05OsY2tjCgR/Ym7qa2p7v9rscytsA/nntoVI5GYD2uJK5hBfNR7fYDl6ciTy3SKCsRDUNUNwGmBHyHbQjRqUFFFlWEDTt7c3f3RWaN/eXCKigILN/zQOv4j6104AQv3rrKHTx4ItPM6+7jQWlFbS7EmVCyXcNltaolhH5JrZsHck+O+5GXU3tAJmAHnJ5zMOvQ3sRyUU9GcbSv+wuZG0VutHGFkCRtmJ4+cZGQHOVK7hGQ9MhskQMyUw/3l2Ebp01sSw9O7LIK0uxd70csoBc/1dTVmCbes/SchdLfJGlcUpbPbQ1W5Y3GZbVw5IoYYkv0lbuwg+UHpClirGoA3vriyEc7vzAiYAK/SrZ21H1oMSob0JIBsABlsU9ETQfonFYg/39DOSNZVnV7cDcQOpTlhY7WaoFlkYJbfVKe5OwvMmwvE5ZFiUs8d0sK3Xh/ACV9ToP9flA/HntiMmKTdclpLyh3GAV2nrpC4CNt1W4QKrh3toKRJfe36sg9SsIsix3Vbp8mW5xFPNCqT6i3Jin3JijWBdRyEG3pHT78sBwAOehMY88Mw97/TNB2U78wDeVWBuDeC9+VKptr7KD2CJPziP61UNQmwtiyPXvG1FVyuooG08SC74mQutitDbG1ViSSEhEKXvX//4A56E2hvYi0SX3QXfS26VsoFf/WrYqp7euLAJ62MYAysNspUvZofkI85eZRKkn/eaHoD4OyaFG1uoo6m3upWs4R3Hq8RJSwjUy+MgEndQKagUnHsea2b9XxfdobLIOJq9CQx5Z2kX0kzuD8yuyUHI9NYcDu/p1jSIgA0BJybJEiTMlsBL4sf3sBaziAr09/TxSAq2JMLc8T/z6MtLv7IduPzyYh4nr1VJWAkNvTp0Tj1tDvoKqkvYAoLcWUbNeAz4b+5yoX6MzyKnHBw/+6lO5qsvOaiKoiTCPvoH9xf3I/I6g+JZcTzrZgHodRIIXtzJ+p0LbsKozJVAnWvjBCqyZCQa/+0ivUR3y1hvheUZvDqXSgLhrpboo0ylSTCEfIy8uJP7BTdjfPYYsL4S+PQ35oDX3dO+qOHaDOyvBU15DsYpDKeFwlaKQlTqFhms4E8SEzwC/OhiU1ZGK4i3Bi1fJDKroLbEN99uUR+a2Ef3s70STb0MWdiKR6SV+dYPKATE3Q52AjhiDmT0TMPjdRijEhnKxA+pe6OUAIkp6vuu1H+ntsjlQkcC+nMB7UAkgyFm05LC/eQx7ywv4vcfh9xqHjmtFG2uCnpCGPAItOVxnSlE8BZ/g1IcWcj0sO5Az8Y4CjtTakIrek5ItqBG8NSTG0Z2mJN5l19Eq4yh87taUkvF4E/oXaF0M+TiYd6UUWdQZ2s899gbmgdegrRD6BykZ29eNpPhltDPZRNVqsaVKmNq1cmVQaJTXlA/FGUkXOIeOHIN5YzZaUzNg+oBkA0B70FBKEWsgjtDlBcwtL2BuewkG1aGD6tBRTYGAiUN2HUO61QjSpR2UjYZsnqqMHpN9zuVydJiUJI7wcVaPUJkgbgUfCaUYOtKE2lw+u86q91o0jm7jg46ypJNo6pO9onZpF/J2eyB62UPOIhVtv09bWhlos88laMug4MTr6gSJ0dbaChDSKiXwEAPTHCKPA4fqloNUh9RjXl+KLHwbHTaqX1u/rVEcVFaap6eGTqxAZAPbXl5E2ovInKWhx58F5izDfbUe11LDnO4lPPrmSxgN2b0AqToUeHrR6xRqBJe3+NiGXj4VPSAy+JwlyRs6Es+Db77A5s3DMCrYLFXL4UiBt8sdpPUxCJjrnwlFFxLSvHq6kopBYskIr73K4MbsMZym0DwIyiVk4XzU1KAThnqwFmuehxNWoHdVpb6odEHwztGYNX5YOA+GjljZKhhohVUrClolPBecJWKCV0utBI+Wapie0taNv/5J7Jf25q72V7jvT1No0Ii8Dxp+gqfLOAp5wTfVkNQYfD7q7SQOqLX4vCWpjej0Kf9256+oK0Odt0QqeJSCCddxjTlkWCN647PISwsD+690EVVFErdy91CvKz3bRjK0IU3QYSNh+bJQz1nXEHSTgL5uRBSdSNSTD2Dd01BGG+qMbtECzwny1mvonh/e6E2ZqmkfXqAGq0Uc4gRSAevRsoecgVeWoL9/hOQre8OoJjpXlCgQqoOdMaRxjMsZkhqLq4uz0izT+1yxQX2E80pJIGfrKJY9aeoxPih7qXhcXQ3lpjx6wzPI/bPRXGaqukqZ2MoFJxuf8L0iQNIyOnY8smQhUi7hRw9HtxqU2d3yTDjxEBPBxMqdzsElRWxNXrcdBAjmzVdIP3ZsyAd4D2b69TiMJIvTVywYL+AEscGE1JyFWYvg1w9T/NJeFMc2YpYXwlNlTaV9zuBzUSB+3AcANutJBDgrFHOOcjkr/XJBQfGN9aj3yHVPYe5/JRC/mCKpX7mB9MbsIr4W16+O3wZ5fXb4PK4ZbagVSEB5KZy4jUa9t9kwF9/VibU1fvOWULe08G20qRkdPBxpXxZyA96LqZ5VL7RHPFRkhYaVrrGFlxcjF9+L+/zupHtvnjWPSILCV5H7leERlfoEMlM00zPUGiTn8ZW+QrGFuhgzezHm948jsxaj+Th0CUn9Kibde0r4nvflURuj47bCTL8zrKAxjRDlQqTX6svhxMUaegHqJAOLu0GeBUH3Huu1oQGzaAFm/lvoFttAqcimMFdFKi1YK7V5aaVLSOiYzvIi9vIHsf/zCCzvxo9oQgfXozVxRvjMGVIt1jJfQE9b2nyEttaho5pRwPzlOey5dyOzl0IuI35FwcsaRokfwP7A66MADhoawu2zngPJ4T40ViEyuPISMLPCiRN91BMTkCkpyXmPAgfpVoNVRzQiryyFhW/jd/kg9qE7QkcMt2nM+uuxGrRXRxDVnjkC5p7ZmBlv4j+yFe7ArdAthoQ09EpnkTTzw1dSsaMoK9k2odHUW+2YR+Zgbp+FzG+HOArJIcVk1VW/KY06FgPFTvzOe4V/L1mExnXoLsN9ltz5EnLaktAOSCoAmBAeITIzoIw21YnuMBheeRPz2N9xR30hlIaxiQ11rtCv2ofgM7kdG7Q7wdw0E3PnrDBQYqeR6LhBMLwRP6IxcIRKguqiTmRJJ/LGMsyLC5GXFkF7MVhFcRS0e+d7Oc+mRvgex4dB0jJ+5z2Qpx9FkjJ+/Ah026Hhpg1PVgUCKwCYWMn+eJS02E3UUOf3Gq32pufEzHoW13wyOmQEdHdkINq0tlW4QdaCRbIeBOoUeXEhdub8rA2dhebaXh1ABNoLoQ1c4jJRYJE4yrqHrWZCyKY64FwVbIRuuxP2ht8Eb/8OQ9DBjUEBNObe6kVvelzBOsnAIwvAPwOCP2S81/oGZNF8KHThd9kL6e7q/wyhfvYhrNw00kPRIaUUQUL6lbXggMVdsLAz7As6gpvWGCQXIcYgiQ/OnZVkvfbon5vkJgJJCT9iLDp8VJD/5PAHj1fIWdJiO7jHqhd9NTUNMs0BdwDoziNUx7WAc5iH78Hvtjf4tH/bwm8MJdH5oCiWXS8YSinidOW97EIcougCGNIq92014XVTfniDFLrwO++FefUlZNECtK4O/5FxHiyofwr5wduZ/Nc+AKjoAfYOfMFrbYPxH94MiDGP3otuMyEkF75Ppn1XgCCVvINqrpBmY16q9wrBq4i+yWn368IBvEP3PRh59O8hWDZhKH7CCAUHxtxWJf9X/hDGwiDQMQNXfgUi447axmtUi5nzMpRL+P0OQzrbN0k9YG2iYSVC+ipQVBG7kpwh1YR/v2wiUCrgx26F32ZH7OP3ATncYeMhV29xhTJWbggnT/arAgCASRaZUsaam0DxB27ldZcRoY/evX/Fffjw3jDx+3HTXh/SO+3o+/PREIN0d+L3Pwzz4tMhkNfajP/8Ti5E0tKnoOOVivn3DgDIxIDhOnzRU9Ng3Ee3AvLYe2+BcVvix2wBpcL7FwT/sJuGoNZBH8fceh1g8buPwO8wShEH2OuyYZIr0XxlAMgxLlgDnY/jy0+AiP/cjk6bG0JQYfo9uKO+gGyi5uA/7WYM0tWB3+cQ6OrEPvkgSC3u8zsG7d91d2LNHzP2794ZAL1eQU8UXQVe/A6j8AdsDhJj77oR3ecAtK6x/5TBzP3a0yyperNVx95pq/Tkj6ratVZfs2/hqdB7zJqV//1Ou+3jNrZ9jvdlhn2vKX1k9Ts97wYAgKSEO/IYzAO3Q7mMHz8I/8kdglND9Gbk3+eH+Y8razarebOTM2VQb8B1LYGcSb+1u6qtxcx6Bpk1E3fEZ5CO5RvOBST01JVlnciyzpU7g4tAeyk71rX6WgERpK2ALOsK3+9Owve6qq5ZySyuZHd5es6Xtu7QKHpZ1xr2Tlhe1bS6lELPb4adxK88cbzPNXsSjYXQkn51z7tB77ALv83O0DIIe9t1QB3uuAnooEEGX1CMvSqz/Vf5erSaC2o2cHAJ7vwbga/7A7ZMddcRkTxZwl7/a9JTz0ZvvW7DuoYZQQoJft/NSA/bFlDs9c8hzy0KI2ALCf6Lu+C3HwmlItFVT4QmB5WeQiZU2KYn7hV67SDYO2djHnoFd9h2+I+E9nPmgVexd76GNuWDL6AmIjn1IMjnoauAvXkW6cQJq67gHjdxhHl5Eeba50Ku4mbN6A7D8DsOC/cpgv3NU8ib7VBjgx9hbBPJ13YLFyokRP/9WDaIwqHbDyU9ZufAvCrPWxutfzGMsUixi/S4b2DuvAnp6kBbh+C+uHOWzJm8BF0PZA2i3doBEJCS5T2bC/GFL1LTEKff21vjLy8Q89LTyFuv4w7/DNFffou2Dls/cWAkzAL80FjSMz8G+DDCdca8kJFUTHBf3Bl36F5AG3bqTGRpdw/7lGUF3LETSC6bmNl1tUjX9Zh7ZiHzVpCeshfkW5F/m4/5wC9hRQk6S6Rn7kf6oyOBmOi8m6A5T3rWROhJk6usyALBZViHeXwmud88BbUx5Rs/h263LZBk3zGYu19FZi+Duii0vB/dRHrm4dl95ZEVRezPHwkZTdsOIT3zo+GXXsqet249S/BFoNCJ32pHdMzmRD/7Eap1uGMnoNuNUXAGI+eFQRETsnFyfeX96i/sYapBTnsJn/4vYNzEnbx+YARIHnvtlbhj/w1tHbqBI+KDCCDtzPYs/h6ZkGXbUQr/v61KBBiBYoqOaSK55EgoF6CjHdIu6CqjkkOeXkDuq9eD70SHtpJccDiyYgW6z2ak398fXBHz2HNE/3EnLOwiOvt6orNvIPqvG4jO/j+iydchixYHa4dO7O+f6eluLgu7MH99HHP7U5AUw/2tRgSQdkG5C9IO0tP2RUc2grpsFlH2vKWUDQqxG4sUu0lP+k/MrdchXR3QWkd66t4hHdgXZ0Hu2qDYT1wtu16DdpVxgYifQqFErl7SU/dW1Rwy+znMk9Nxn/sW0tEGNu4HJdDCihKSdCKLupBy9mIju7ISKIJ0JyQ//xg6YhDRufdm4dxQMyDqYWg99tqZ2P97FgB33C64z+5GMvnAMOYuLROfemvgJAs6iX98B/GP7yI+6x7iH9+MdCdoawPk67FXPoy99BFoqoFUyR07lfyRV2Gvez6MzYnknZXAXOjKrqNH4L6zJ+KLfZTDDSR+x3LcvodBXT321v9FtT7I/m1Gh/i4cg7y3RJMkHcaIm3WwF4yLvCDWXh3Lahxn9/N+yO2BOqIrr4Av88B+PHbQbFzw5UZn+K/uAvJj44gOfsgkv88At1peGC1ValbLOsi/equuE/vS3TJvdipM0MqeyU2nOURam1MfNodyKI2UKH8x8/iD9kCEKKLHsBMfyPkBxjQQfXo8CbUQHrCh0nOPxLiPOaeF4hPuTUQv9JZvOTA5KEhtw5s22BvfAm6O3AnfQgdMihUOvVT1E9FcMefir3ivCB6NmsmnXSgBwmr36559a+FAwA8r6gKhjPx3csgL+kPP6zkctC2DDv1GtKTfowUujbQIgh57G7i3qT/dQzpD48mPfsY/A6jAwAqAxiLCbr1YNKLP4m89CrRD24Pma6VNLUsfy8MT4iQN9qIz7i9ZzYBJo958jWicx5Am2pX7lK2uBO//7ggVgCZPZ/4i9f1/rZWmaZ9p4uvlkBB/pvbZmP//AzaPBJ30gehs8wG1+RGMdK+BPflU5A5L2OfeBB8De7kvdDhQxRSwegpa1v9aweATPFhjNwZC1D9GXjj99vGuZP3BOoxf7s2ZCB/+mtI2yJY7waLCjbGTnuE6D+nEv30L0RnTcW8MA/o7Rkg3pFeeATaVE/8w9ugxqJD6nrLs+pjaMo6e6Qeba3D/P5pzJ0vgqkBlwa5351k1kRG0K4yOq6V5I/HQG0t0tFF7vNTkSXdQbHT1UwG61Oi+I4Nn2NLdP6D4NpJv/1BdOcR4DegzsIY6OrAb70j7pBPEP3yp6htwH94LOl393WgFpI7kDPuCHb/msfHrwPFJvrARrouwMuXkZpt0h8d4M31Lxp5yxNd+EOSi/+EmfEAsnhBaCm/Pg0WTIT5wzNENz0Fph58F+Udh8MO43oqiTWfw+80HExC8j9Hh8HSlfkDvkhy1kGkX9iF/EeuCWZXFL4nc1eEGoKkC1nUGRTNShFHVsGTXDsRHT0YkhLxl6/DzJiLNtVBd5rNMjY9wELdyuXraTZ2bpWSdoXGHObludj/nYH7/D6kp3wwWE0mt96sX3xKcuYFRFddCMuXgm0gPedQJa4BX0ow/pRgxU1da+OZtfMiEQ1sZEoZoyeCQ1uaNb3oMEgNsvAtomsuJp18WRgjr+v3UKiHpjwaNaDD6tG4IWTuqF9pBcrCTmgvhVTwntz7tdTY9/QjllV7E6eO5Iqj8HuNB5cE/eDO1/BbDAm6xZA6aK7pPb+pBm2uC6ZbRS9oqoFB2f9b6ZmyRBKJic6bDl0rQm4isn4+lChG2peS/PtPkJdnYu69CVwN7uQ98R/a2gEW0p8iP5gV9Le1zyVbN54tx7jMOXQX7vz/RuLvuE/tmprvvBbZy5/A3DYNv8teJN//CfF5p6ODhq+7eWgkrM5KD/60KmZfORb34jQ38X9Rk8306ErQPUdRuvXLYGuJJ99C9POHQ4p4X7nd5zo9A5+P3Qn3ub2BrjCq9pt7kJ68Nz0Vv5JDXp5P/uDfQjENyuRuYyFyZEEWytdODAGzPzxO7tvX46OsLBublaDnkOcWYK+egTvlILBpuJ93ozhHEbJsEe7wz6Lb7kT8rU+CbUJ3H0E65RCHaoQWn8K0/CRUfE9cJ4S9C21kokcnWoyeCYXXgCg5/+Ne9xoJcRPRJf+Jbrsj6cc/h7QtzvoLrosjI0WWdyPLuwPbrranO8rh2NJCr9K1vBhk87ICLO2GpQVkWfb9pd3QUVz1N3qu092nNb2iNRZp60CWhmtoPkt+1TXFlIMvQpZ3hd/tGXiRHUs90pbdUzEN/78hR3TJI8hrbyPt5VWfdy0mH91d+C22JT3hDKIpJwUANeVJrv60an0taOIw8nXkmwlMZE2KX1+L9V2w6spk0XP3xucexESYF942uf2vFjq70GHDSS78PfFZ30JemwVNrWv2EqpCTYTWBrBIVznI5Eqqdn3cw+qlo9wrt6u/Hxm0PhdS/Qtp5lzp8xv1uew6IB2lXhAokDNoXa7nbUi1eNAMQM5n2jvB6siCSJVhT6JZImqSZgqmRbP6SulOwj0ZE/SEhhyaD56/lZ53DXF+XArlEsmVN2J/eynmgdsgrSH5w6dwX/hgChpB96nIGZdknHqdy7jevSqqk6LgWjz/e1B3MZDYPz8ex1/5C2g3usMHSCZfSnzKsUEprGtYc5v5apPK9inYqFTWVuT4OyzInloFI6tvO1t9HdsnOleR02t7S1VDJt+RO1SbjKu7p4w79N7LWtrfZAWndHdSvvw67P23E/3xctQ0407Zg+Tio1OQCArXI6d/toc2784AXx+lrQKCC6+D2s8AafTDm6PonAchV8bvezjpyT8m962jg5s2X7vm2sJ36kdU3YdnTSVpa+tntLbrrFUWV4mENfYG0rX3WHo3zyQC7ctILp2KvPw80eVTgEb8R8ZSvvv40G/Xp3Mwpd2h2A6TdV1Z/wYCQCVMGqlphpo7wOwBuPhb11t7xVNgOvAHHY07/NPEZ307yLBc/j0pMH1fbhJcmtK+hOTkSeCV+PL/h8bN6K7DKN/xda8ttYBvh/JhyA9m9Ijnd++CW29XZDZq9oIt8NETGNtKoeRzh19jzPS3ETpwB3wCd/BRxOedHvoM1db1/9SRfzjih5Yu0rGc5KSzkHKZ6Mpz0NpB0BhRvufr6ncY5YOJ0TUROfO69WH962EFrCZWoFMtcvocTHo43rVRmye5+Sve7zMSpRHz91uwd/2F8lW3hJblHe3rZh38s27GBoWvu5PypVNBFXvluWhtKzRFlG/9ivodRjlwFgonbCjxNwwAPf6BSRFy+uOY0gkgRptrNLn5K+r3GQk0YO77K9GvziX5xVT8mC2QZYv/BYLVbTaCYjckJZLLrwsy/7L/B7Wt0BRT/ttX8LttloYTk0uQM67aUOJvOABCvCANN3LmdVA4AYzVljqf3PxV7/cZCa4ec//fiM7/AclPrsAdchSybGEo0fpXZnGvh69tETpyDOUrbsQ8cHtQ+OLmwPYD8RMwMXRfhZx+KjopgikbLE/7jwK95uE3oOZKAFne5aOTbjL22ucRuvBjxpP85ErMI/cSX3Y2Wt8IuZr3TbVR/7P8EJCS9iW4Iz5L+o3TiS77L+y9N6NRM7rbMMr/8xnVnUdliRHdVyGnnRBiM+9e4x9YAKxsHh6Piy7BSiOIi797o7WXPw5xSFJNz7wQHTKcePKJoX5t0NAAAtV/qlVPVwe4lPS0n+K3mUA85RRk3uugdfiPjCX5vy94bW7QIPPTS5DTTu1P4vePCFitODjtGmzxELxvA2zy86PT5IpPgA0NHuMffwtz982UL78Od/CRQSQ4twHh5PfZqjcGWbYQHbcl5StvBFVy3/4UMv/tENc/cQ/Ktx/vtLnWhPCuOyEQf6qFKf1G/P7nAKtwgnN2g9qrId4NfGIemRPH37gBeWEp0IluPYH0+z+FBW8R/3wysnQR2jI48xD6fyzCS9Z9ZEU7GIP7ykm4g48i+p8LsffehNomaM6TXPBR3Ff3TIEIl7Zh028hp0/tD4Vv4wEA6PFJ6zmtUPtniA4H9dLWSXTKTcb+cWYYWiEO94UTcQd/AnvLn7DX/T4LDbf0Dph6vxPehmCOFLtx+x5Cevy/Y+a8TPTLnyDLl6GuBv3gKJIrPq1+l7EONMK72ZjyF5DTHx8o4g8sAKpBAKAXTQYzKZuUnNpfPhzFU+6BRV2IduI32xL3jX/Hb74d0a/Owz50F2ojaGrOEkLeZw6kjNUHwnfht55AetJ/QG0T0ZUXYGY8gNp6iGPct/ck+X+HOBpqs1KmZCos/A5y7lL03gg5cMC05IG3wypuY5ni0QsPx8mvsfmRgJPZC0x09r1ir50JaRmhhN/nINKJxxMKRX6LfejukADZ3BIcJd5vuspihc0r0NkeevVsuzPu2K+hY8Zhbr0Be+s0pORQrcHvP5b0/x2i/oBtwqp3aYrldOTUS1ZZQO9bAKyiF5w3CnIXgT0u+/nUTn3KRufdL/L0QsQXIBbc3gfhPvUliMH+/Q7MrX9Buleg+bowDVPYNMBQCdqIgVIxK5yNcPsehPv4p6FlEObOW7C334B0dqLUopu14L69F+lp+zqivAUDPnkUk3wXOf3R/tb0Nw0ArCoSjsOZi7DxKADKRRf97CFrf/k48uZyhCJE4PY9FHf4UeioMdgnH8bcdSvy0kzEp2htfchBzPznPWlYG4O9V5xY5RLS3Q2a4sduid//EPxBh0NXF+bBu7C33YB0dACh07mbOIH0xwd5HTUYUENaLhPJObD8v8ICGfhV/94BYBWRcMEwiP6TVL9JlMuBeFm0TO2VM6y9+gnk9TaEAopHt98Zd+gn0A99BBYtxDx8P2bGdOSNOUi5GzVRKPrI5bI+RroyIN4tMKqLVLPoHOpDE8ZiAUlLqEToqLHoLrvjP3QAfpvtMC/OxNx2I3bGQ9nEzjp0UH0g/Ml7e50wOutynYL3t2LcGcjpM8M9TrRZnyb+cQGwWm5wwY54ez7GfBRiAC8Ll6r903PGXvusyJPzkbQAJGhTC37XPfH7HIhO2BUK3cjLL2KeexJ58Tlk4TyknPUJNlEIQxsbpp+ivav3nfDgHZU6BVIXdJM0ITRgiGHwMPzW26E7747fdofQjevVl5FH78M+9lCY14ug1KPjB+GOmYD74s5eJ4zRTIkBn8zEyBnIqbf2vAuO8QM3SXpTBEAPN5hmeoFwyaF4fzrGHBqAIFDuSs3ts230h2dFHnoTmbccoRAI0jwI3Xo7/ITd8HvsB7W1gIUFczGzX0TmzUXmvgrd3aHdnQldtNaUQqw19WGlNw9CW1rQoaPRsZuh47dDx43PsnsUeeZxzLMzMC+/gCx4O7tmHm1twn9gJO64ndR/Yjuvw1tNzxgWl8zEysWw/A/IlHKQ9bA+cfx/DAD0KogrKz0VIDh/EHGdzSounby1FDvteWP+OlvMk/ORtk6gCHhULLS2olttj99sPLrZVuiwETBoMFrbghQ7wm8tWoQUu0Ln05XEQligOmIMGI/WNiHlFbC8E1m6AHnjZWTeXMysmbBkUUiBB6AGra9Dtx+KO2RL9Z/fyfudRirEUTB5i+D1WYz8vIfwG0nDf/8AoFos8Lz2rAi9ZGe8fgnvjiPKjwlZ7GH4jrywCDPjLbG3vWLkmYXIG8uRrkIGCO3xdGttLTS3okOHQuLQ8duijY1ZHqKs/Cacw7w8MxR+dHYFrlEqIa46xT2P5mvR0U3oDkPwB49Xv98473cdoUR1GdE9pIUVYG8kkt/DqHt6udx7x+43fQCsBISJvpcjnNeIiz4F8hnUHUBU2xREhAcST1eXNy8sEXlxsZjpbxp5ox15dTmytCsMaHZloLJi18ZtK+GRCLV5qM2hQ+rRzZvRkY3ovmPV7zLC6/ZDVAc3STZ8AHCQdDmseRQjN4C9FvnuWys/06ZD+E0bACuJhqyTec//+/kYSA/FyZF4vxdxPAZyGeEUSEL/+PaCytvtIgu6kfntIq+2CXGEvLBIZFmhtzawSgIQV0argQ6qRbcf6mnKoVsMUh1UK5DLSot6fguSQgfGPgZyG1b+ipz64spEh02R8O8PAPRVFqvFQ4UzEO+Jdx/G6YdAtyOOxwbukCmRlcZAPU2Cyrrm9OHY9BYNVA/NzDqCJKVlGPscwlOY6H6Qx1de6QhMsjDZbQxHzj8HAFbHFZigqyhRekUdFCaAjsXpTuB2wUsL4rZCTVNIr41bAjhWRxuFpLgCFUVIEV5ApIDEj6PJq1jzGpRmIj9cuvp7wr+XGv0/BwBWzxlkjS9fL6qF2powIre8VahW6VNCFhRMB8UXoNZBSZEz29cKwmpd5X24/WMl5a0EiFESJqJNY729azrJwAsC3xH4O/8IBO+7/X8w7gMguiBXggAAAABJRU5ErkJggg==';
  function initUnifiedPanel() {
    if (document.getElementById('bx-unified-panel')) {
      // SPA: painel já existe, só atualiza o modo (Remote <-> Nuvem sem reload)
      var badge = document.getElementById('bx-platform');
      if (badge) badge.textContent = getModeLabel(getBxMode());
      return;
    }
    if (!document.body) { setTimeout(initUnifiedPanel, 500); return; }

    var style = document.createElement('style');
    style.textContent = [
      '#bx-unified-panel { position:fixed; top:60px; right:12px; width:380px; max-width:calc(100vw - 24px); max-height:88vh; z-index:9999999; background:rgba(6,12,14,0.92); background-image:linear-gradient(rgba(0,255,140,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,140,0.03) 1px, transparent 1px), repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 3px); background-size:24px 24px, 24px 24px, 100% 3px; border:1px solid rgba(0,255,140,0.45); border-radius:12px; box-shadow:0 0 0 1px rgba(0,229,255,0.15), 0 0 28px rgba(0,255,140,0.22), 0 16px 50px rgba(0,0,0,0.85); font-family:ui-monospace, Menlo, Consolas, "JetBrains Mono", monospace; color:#c8f5dd; display:flex; flex-direction:column; backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); box-sizing:border-box; overflow:hidden; }',
      '#bx-unified-panel * { box-sizing:border-box; }',
      '#bx-unified-panel button, #bx-unified-panel select, #bx-unified-panel input { font-family:ui-monospace, Menlo, Consolas, monospace; }',
      '#bx-unified-header { padding:10px 14px; background:rgba(0,20,14,0.85); color:#00ff8c; font-weight:900; font-size:13px; letter-spacing:1px; border-bottom:1px solid rgba(0,255,140,0.35); border-radius:12px 12px 0 0; cursor:move; display:flex; justify-content:space-between; align-items:center; touch-action:none; text-shadow:0 0 10px rgba(0,255,140,0.7); }',
      '#bx-unified-header .bx-header-brand { display:flex; align-items:center; gap:10px; min-width:0; }',
      '#bx-logo { width:42px; height:42px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2px solid #00ff8c; box-shadow:0 0 12px rgba(0,255,140,0.8), 0 0 22px rgba(0,229,255,0.45); background:#061014; }',
      '#bx-unified-header .bx-ver { color:#00e5ff; font-size:11px; }',
      '#bx-tabs { display:flex; gap:4px; padding:8px 10px; background:rgba(4,10,12,0.9); border-bottom:1px solid rgba(0,255,140,0.25); flex-wrap:wrap; }',
      '.bx-tab { padding:7px 6px; border-radius:6px; background:rgba(0,255,140,0.06); border:1px solid rgba(0,255,140,0.22); color:#8fd8b0; font-size:10px; font-weight:700; letter-spacing:0.5px; cursor:pointer; flex:1 1 30%; min-width:0; max-width:100%; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.bx-tab.active { background:#00ff8c; color:#00140a; border-color:#00ff8c; box-shadow:0 0 12px rgba(0,255,140,0.6); }',
      '.bx-tab-content { display:none; padding:12px; overflow-y:auto; overflow-x:hidden; flex:1; max-height:62vh; min-width:0; word-break:break-word; scrollbar-width:thin; scrollbar-color:#00ff8c transparent; }',
      '.bx-tab-content.active { display:block; }',
      '.bx-tab-content::-webkit-scrollbar { width:5px; }',
      '.bx-tab-content::-webkit-scrollbar-thumb { background:#00ff8c; border-radius:3px; }',
      '.bx-section-title { font-size:11px; font-weight:800; color:#00e5ff; margin:12px 0 8px 0; letter-spacing:1.5px; text-transform:uppercase; text-shadow:0 0 8px rgba(0,229,255,0.6); }',
      '.bx-control { display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; padding:8px 10px; background:rgba(0,255,140,0.05); border-radius:8px; margin-bottom:8px; border:1px solid rgba(0,255,140,0.18); min-width:0; }',
      '.bx-control label { font-size:12px; font-weight:600; flex:1 1 120px; min-width:0; color:#c8f5dd; }',
      '.bx-control select, .bx-control input { background:#061014; border:1px solid rgba(0,255,140,0.35); color:#c8f5dd; border-radius:6px; padding:4px 8px; font-size:12px; max-width:100%; min-width:0; }',
      '.bx-control input[type=range] { flex:1 1 110px; min-width:80px; accent-color:#00ff8c; }',
      '.bx-switch { width:42px; height:24px; background:#1a2b24; border:1px solid rgba(0,255,140,0.35); border-radius:12px; position:relative; cursor:pointer; transition:.2s; flex-shrink:0; }',
      '.bx-switch.on { background:#00ff8c; box-shadow:0 0 12px rgba(0,255,140,0.8); }',
      '.bx-switch::after { content:""; position:absolute; top:2px; left:2px; width:18px; height:18px; background:#fff; border-radius:50%; transition:.2s; }',
      '.bx-switch.on::after { left:20px; }',
      '.gta-item { padding:9px 11px; margin-bottom:7px; background:rgba(0,255,140,0.05); border-radius:8px; border:1px solid rgba(0,255,140,0.2); cursor:pointer; }',
      '.gta-item:hover { border-color:#00ff8c; background:rgba(0,255,140,0.12); box-shadow:0 0 10px rgba(0,255,140,0.3); }',
      '.gta-name { font-weight:800; font-size:12px; }',
      '.gta-seq { font-size:10px; color:#8fd8b0; margin-top:3px; }',
      '.gta-phone { font-size:10px; color:#00e5ff; }',
      '#bx-status { padding:9px 14px; font-size:11px; background:rgba(4,10,12,0.9); border-top:1px solid rgba(0,255,140,0.25); color:#00e5ff; border-radius:0; }',
      '#bx-credits { padding:10px 14px; font-size:11px; text-align:center; background:rgba(4,10,12,0.9); border-top:1px solid rgba(0,255,140,0.25); color:#8fd8b0; border-radius:0 0 12px 12px; }',
      '#bx-toggle-btn { position:fixed; top:18px; right:18px; z-index:9999998; background:rgba(6,16,20,0.9); border:2px solid #00ff8c; border-radius:50%; width:56px; height:56px; padding:0; overflow:hidden; cursor:pointer; box-shadow:0 0 16px rgba(0,255,140,0.65), 0 6px 20px rgba(0,0,0,0.6); display:none; }',
      '#bx-toggle-btn img { width:100%; height:100%; border-radius:50%; object-fit:cover; display:block; }',
      '#bx-toggle-btn .bx-toggle-fallback { display:flex; align-items:center; justify-content:center; width:100%; height:100%; color:#00ff8c; font-weight:900; font-size:16px; }'
    ].join('\n');
    document.documentElement.appendChild(style);

    var panel = document.createElement('div');
    panel.id = 'bx-unified-panel';
    panel.innerHTML =
      '<div id="bx-unified-header"><span class="bx-header-brand"><img id="bx-logo" src="' + H4YZ1N_LOGO + '" alt="H4YZ1N" onerror="this.style.display=\'none\'"><span>H4YZ1N-BETTER CLOUD <span class="bx-ver">v9.8</span></span></span><div><span id="bx-min" style="cursor:pointer; margin-right:10px;">—</span><span id="bx-close" style="cursor:pointer">✕</span></div></div>' +
      '<div id="bx-tabs">' +
        '<div class="bx-tab active" data-tab="geral">GERAL</div>' +
        '<div class="bx-tab" data-tab="lowlag">BAIXO LAG ⚡</div>' +
        '<div class="bx-tab" data-tab="xpad">XPAD 🎮</div>' +
        '<div class="bx-tab" data-tab="dlss">DLSS 5</div>' +
        '<div class="bx-tab" data-tab="rhi">RHI</div>' +
        '<div class="bx-tab" data-tab="gta">GTA V</div>' +
      '</div>' +
      '<div id="bx-content-geral" class="bx-tab-content active">' +
        '<div class="bx-section-title">MODO (AUTO — REMOTE + NUVEM)</div>' +
        '<div class="bx-control"><label>Plataforma detectada</label><span id="bx-platform" style="font-size:11px; color:#00ff88;">Detectando...</span></div>' +
        '<div class="bx-control"><label>Remote Play Fix</label><div class="bx-switch on" id="sw-remote"></div></div>' +
        '<div class="bx-control"><label>H4YZ1N-Better Cloud Optimizer</label><div class="bx-switch on" id="sw-xcloud"></div></div>' +
        '<div class="bx-section-title">VIDEO BASE</div>' +
        '<div class="bx-control"><label>BTR destravado</label><div class="bx-switch on" id="sw-bitrate"></div></div>' +
        '<div id="bx-btr-status" style="font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;">BTR destravado (livre) — sem teto de 5 Mb. Se o PL voltar a subir, desligue aqui para travar de novo em 5 Mb.</div>' +
        '<div class="bx-control"><label>Sharpness Global</label><input type="range" id="sharp-global" min="0" max="1" step="0.1" value="' + globalSharp + '"></div>' +
        '<button id="btn-apply-both" style="width:100%; padding:10px; background:#00ff88; color:#000; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;">APLICAR EM REMOTE + NUVEM</button>' +
        '<div style="font-size:10px; color:#666; padding:6px;">Aplica DLSS + RHI + Bitrate no stream atual — seja &lt;video&gt; (nuvem) ou &lt;canvas&gt; (Remote).</div>' +
        '<div style="margin-top:10px; padding:10px; background:#111; border:1px solid #00ff88; border-radius:10px; text-align:center;"><div style="font-size:12px; font-weight:800; color:#00ff88;">H4YZ1N-Better Cloud</div><div style="font-size:11px; color:#ccc; margin-top:4px;">Feito por <b>H4YZ1N</b></div><a href="https://www.instagram.com/xzfelipezs" target="_blank" style="display:inline-block; margin-top:8px; padding:8px 14px; background:linear-gradient(90deg,#00ff88,#00ccff); color:#000; border-radius:20px; font-weight:800; font-size:12px; text-decoration:none;">📸 Seguir no Instagram — @xzfelipezs</a><div style="font-size:10px; color:#666; margin-top:6px;">© 2026 H4YZ1N • Todos os direitos reservados</div></div>' +
      '</div>' +
      '<div id="bx-content-lowlag" class="bx-tab-content">' +
        '<div class="bx-section-title">⚡ BAIXO LAG — ZERO INPUT LAG</div>' +
        '<div class="bx-control"><label>Baixo Lag (ligado por padrão)</label><div class="bx-switch on" id="bx-lowlag-switch"></div></div>' +
        '<div id="bx-lowlag-status" style="font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;">ON — Veyra, DLSS5, RHI, XPAD e CONTROLE desligados. BTR destravado (livre).</div>' +
        '<div style="font-size:10px;color:#aaa;padding:8px;background:#111;border:1px solid #222;border-radius:10px;line-height:1.5;">Por que lagava: o painel subia o bitrate p/ 30 Mbps por cima do fix de 5 Mb, o servidor perdia pacotes (PL 7.1%) e derrubava o BTR p/ 0.5 Mbps. Veyra copiava o vídeo por frame em WebGL e DLSS5 / XPAD / CONTROLE rodavam juntos.<br><br>Na v9.4 o BTR foi destravado: sem a trava de 5 Mb, o servidor negocia o bitrate livre. Se o PL voltar a subir, desligue o BTR destravado na aba GERAL para travar de novo em 5 Mb.<br><br>Com BAIXO LAG ON, o controle físico passa direto, sem curva nem suavização. Desligue o BAIXO LAG e ligue Veyra / DLSS5 / XPAD / CONTROLE um por um, se quiser — ligar qualquer um deles desliga o BAIXO LAG sozinho.</div>' +
        '<button id="btn-lowlag-test" style="width:100%; padding:10px; background:#00ff88; color:#000; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;">📶 TESTAR BTR AGORA (reaplica jitter 120ms)</button>' +
      '</div>' +
      '<div id="bx-content-dlss" class="bx-tab-content">' +
        '<div class="bx-section-title">DLSS 5 - SUPER RESOLUTION</div>' +
        '<div class="bx-control"><label>Ativar DLSS 5</label><div class="bx-switch" id="sw-dlss"></div></div>' +
        '<div class="bx-control"><label>Modo</label><select id="dlss-mode"><option value="performance">Performance (FPS)</option><option value="balanced">Balanced</option><option value="quality" selected>Quality</option><option value="ultra">Ultra Quality</option></select></div>' +
        '<div class="bx-control"><label>Nitidez (Sharpness)</label><input type="range" id="dlss-sharp" min="0" max="1" step="0.1" value="' + dlssState.sharpness + '"></div>' +
        '<div style="font-size:10px; color:#666; padding:6px;">Funciona em Remote (canvas) e Nuvem (video). Performance = mais FPS, Quality = mais nítido.</div>' +
        '<div class="bx-control"><label>Auto-Aplicar ao iniciar stream</label><div class="bx-switch on" id="sw-dlss-auto"></div></div>' +
        '<button id="btn-apply-dlss" style="width:100%; padding:10px; background:#00ff88; color:#000; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;">APLICAR DLSS 5 AGORA</button>' +
      '</div>' +
      '<div id="bx-content-rhi" class="bx-tab-content">' +
        '<div class="bx-section-title">RHI - RENDER HARDWARE INTERFACE</div>' +
        '<div class="bx-control"><label>Backend</label><select id="rhi-backend"><option value="auto">Auto</option><option value="d3d12">D3D12 (WebGPU)</option><option value="vulkan">Vulkan (WebGPU)</option><option value="d3d11">D3D11 (WebCodecs)</option><option value="opengl">OpenGL (Canvas)</option></select></div>' +
        '<div class="bx-control"><label>Resolução Alvo</label><select id="rhi-res"><option value="auto">Auto</option><option value="720">720p (Performance)</option><option value="1080">1080p (Equilibrado)</option><option value="1440">1440p (Quality)</option><option value="2160">4K (Ultra)</option></select></div>' +
        '<div class="bx-control"><label>Max FPS</label><select id="rhi-fps"><option value="auto">Auto</option><option value="30">30 FPS</option><option value="60" selected>60 FPS</option><option value="120">120 FPS</option></select></div>' +
        '<div style="font-size:10px; color:#666; padding:6px;">RHI agora salva nas prefs REAIS do H4YZ1N-Better Cloud (BetterXcloud.Stream) — antes salvava numa chave que o core ignorava. Funciona no xCloud e no Remote Play.</div>' +
        '<button id="btn-apply-rhi" style="width:100%; padding:10px; background:#7a5cff; color:#fff; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;">APLICAR RHI</button>' +
      '</div>' +
      '<div id="bx-content-gta" class="bx-tab-content">' +
        '<div class="bx-section-title">GTA V - CHEATS OFICIAIS (SÓ HISTÓRIA)</div>' +
        '<div style="font-size:10px; color:#888; padding:0 0 8px;">Entre no jogo (Remote ou Nuvem) e toque no cheat. O controle virtual injeta os botões nos 2 modos.</div>' +
        '<div id="gta-filters" style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px;"></div>' +
        '<div id="gta-list"></div>' +
      '</div>' +
      '<div id="bx-content-xpad" class="bx-tab-content">' +
        '<div class="bx-section-title">XPAD — TECLADO + MOUSE VIRAM CONTROLE</div>' +
        '<div style="font-size:10px; color:#888; padding:0 0 8px;">Funciona em Remote (canvas) e Nuvem (video). Se um controle físico estiver conectado, o XPAD cede o slot 0 — ligue "Forçar XPAD" p/ passar por cima dele.</div>' +
        '<div class="bx-control"><label>XPAD ligado</label><div class="bx-switch on" id="sw-xpad"></div></div>' +
        '<div class="bx-control"><label>Forçar XPAD (mesmo com controle físico)</label><div class="bx-switch" id="sw-xpad-force"></div></div>' +
        '<div class="bx-control"><label>Mostrar botões na tela (iPhone / toque)</label><div class="bx-switch" id="sw-xpad-touch"></div></div>' +
        '<div class="bx-control"><label>Mouse</label><select id="xpad-mouse"><option value="lock">Travar mouse (clique no jogo)</option><option value="drag">Arrastar p/ mirar</option></select></div>' +
        '<div class="bx-control"><label>Sens. mira (mouse)</label><input type="range" id="xpad-sens" min="0.2" max="2" step="0.1" value="0.9"></div>' +
        '<button id="btn-xpad-lock" style="width:100%; padding:10px; background:#00ccff; color:#000; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;">🎯 TRAVAR MOUSE NO JOGO (clique p/ mirar)</button>' +
        '<div class="bx-section-title">🎮 PRESETS — TECLAS DE PC</div>' +
        '<div style="font-size:10px; color:#888; padding:0 0 8px;">Um toque e todas as teclas mudam p/ o jeito de PC daquele jogo. Depois você ainda pode trocar tecla por tecla abaixo.</div>' +
        '<div id="xpad-preset-btns" style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:6px;"></div>' +
        '<div id="xpad-preset-desc" style="font-size:11px; line-height:1.5; background:#111; border:1px solid #222; border-radius:10px; padding:10px; margin-bottom:4px;"></div>' +
        '<div class="bx-section-title">⌨️ REDEFINIR TECLAS — TECLA → BOTÃO XBOX</div>' +
        '<div style="font-size:10px; color:#888; padding:0 0 8px;">Aperta <b>Trocar</b> e depois aperta a tecla nova. Se a tecla já era de outro botão, ela muda de dono. <b>ESC</b> cancela. Clique do mouse continua valendo p/ LT/RT.</div>' +
        '<div id="xpad-remap-list"></div>' +
        '<div id="xpad-remap-hint" style="font-size:10px; color:#00ccff; padding:6px; min-height:16px;"></div>' +
        '<button id="btn-xpad-reset-keys" style="width:100%; padding:10px; background:#222; color:#eee; border:1px solid #333; border-radius:10px; font-weight:800; margin-top:4px; cursor:pointer;">↩ RESTAURAR TECLAS PADRÃO</button>' +
        '<div id="xpad-status" style="font-size:10px; color:#666; padding:6px;">XPAD: aguardando stream…</div>' +
      '</div>' +
      '<div id="bx-status">Unificado pronto - H4YZ1N-Better Cloud + Remote Play</div>' +
      '<div id="bx-credits">© 2026 <b style="color:#00ff88;">H4YZ1N-Better Cloud</b> • por <b>H4YZ1N</b> — <a href="https://www.instagram.com/xzfelipezs" target="_blank" style="color:#00ccff; font-weight:800; text-decoration:none;">📸 @xzfelipezs</a><br><span style="font-size:10px; color:#666;">Todos os direitos reservados • Base: H4YZ1N-Better</span></div>';
    document.body.appendChild(panel);

    var toggleBtn = document.createElement('button');
    toggleBtn.id = 'bx-toggle-btn'; toggleBtn.title = 'Abrir Painel H4YZ1N-Better Cloud';
    toggleBtn.innerHTML = '<img src="' + H4YZ1N_LOGO + '" alt="H4YZ1N" onerror="this.outerHTML=\'<span class=\\\'bx-toggle-fallback\\\'>H4</span>\'">';
    document.body.appendChild(toggleBtn);

    // Tabs
    panel.querySelectorAll('.bx-tab').forEach(function (tab) {
      tab.onclick = function () {
        panel.querySelectorAll('.bx-tab').forEach(function (t) { t.classList.remove('active'); });
        panel.querySelectorAll('.bx-tab-content').forEach(function (c) { c.classList.remove('active'); });
        tab.classList.add('active');
        panel.querySelector('#bx-content-' + tab.dataset.tab).classList.add('active');
      };
    });

    // Badge de modo (atualiza sozinha ao trocar Remote <-> Nuvem)
    var platformEl = panel.querySelector('#bx-platform');
    var statusEl = panel.querySelector('#bx-status');
    function refreshModeBadge() { if (platformEl) platformEl.textContent = getModeLabel(getBxMode()); }
    refreshModeBadge();

    // Switches FUNCIONAIS (antes só trocavam de cor)
    function makeSwitch(id, onChange) {
      var el = panel.querySelector('#' + id);
      if (!el) return null;
      el.onclick = function () {
        el.classList.toggle('on');
        var on = el.classList.contains('on');
        try { onChange(on); } catch (e) {}
        statusEl.textContent = (id + (on ? ' LIGADO' : ' DESLIGADO')) + ' — ' + getModeLabel(getBxMode());
      };
      return el;
    }
    // Aplica os fixes já ligados no boot (vale p/ modo atual; reaplica ao trocar de modo)
    applyRemoteFix(true); applyXcloudFix(true); applyBitrateBoost(true); patchSdpBitrate();
    makeSwitch('sw-remote', function (on) { applyRemoteFix(on); });
    makeSwitch('sw-xcloud', function (on) { applyXcloudFix(on); });
    makeSwitch('sw-bitrate', function (on) { applyBitrateBoost(on); });
    var dlssAutoEl = panel.querySelector('#sw-dlss-auto');
    if (dlssAutoEl) dlssAutoEl.onclick = function () { dlssAutoEl.classList.toggle('on'); };

    // BAIXO LAG — switch da aba (v9.3)
    var lowlagOn = !!(window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn());
    var swLow = panel.querySelector('#bx-lowlag-switch');
    var lowStatus = panel.querySelector('#bx-lowlag-status');
    if (swLow) {
      if (lowlagOn) swLow.classList.add('on'); else swLow.classList.remove('on');
      swLow.onclick = function () {
        swLow.classList.toggle('on');
        var on = swLow.classList.contains('on');
        if (window.H4YZ1N_LOWLAG_SET) window.H4YZ1N_LOWLAG_SET(on);
        if (lowStatus) lowStatus.textContent = on ? 'ON — Veyra, DLSS5, RHI, XPAD e CONTROLE desligados. BTR destravado (livre).' : 'OFF — recursos pesados podem ser ligados um por um nos seus toggles.';
        statusEl.textContent = 'BAIXO LAG ' + (on ? 'LIGADO' : 'DESLIGADO') + ' — ' + getModeLabel(getBxMode());
      };
    }
    var btnLowTest = panel.querySelector('#btn-lowlag-test');
    if (btnLowTest) btnLowTest.onclick = function () {
      try { if (window.H4YZ1N_FIX_PL && window.H4YZ1N_FIX_PL.applyJitter) window.H4YZ1N_FIX_PL.applyJitter(); } catch (e) {}
      try { patchSdpBitrate(); } catch (e) {}
      // v9.4: o teste so reaplica o jitter de 120ms. A trava de 5 Mb so volta
      // se o "BTR destravado" estiver desligado, e vale p/ a proxima negociacao.
      statusEl.textContent = 'BTR destravado (livre) | jitter 120ms — olha o overlay do jogo: o BTR agora negocia livre, sem teto de 5 Mbps. Se o PL subir, desligue o BTR destravado na aba GERAL.';
    };
    // v9.4: sincroniza o toggle "BTR destravado" com o valor salvo.
    try { if (window.H4YZ1N_BTR) window.H4YZ1N_BTR.syncUI(); } catch (e) {}

    // Sharpness global (antes não tinha handler nenhum)
    var sharpGlobal = panel.querySelector('#sharp-global');
    if (sharpGlobal) sharpGlobal.oninput = function () {
      globalSharp = parseFloat(sharpGlobal.value) || 0;
      saveStates();
      if (dlssState.enabled) applyDLSS5();
    };

    // DLSS
    var swDlss = panel.querySelector('#sw-dlss');
    if (dlssState.enabled) swDlss.classList.add('on');
    swDlss.onclick = function () {
      swDlss.classList.toggle('on');
      dlssState.enabled = swDlss.classList.contains('on');
      if (dlssState.enabled && window.H4YZ1N_LOWLAG_SET) window.H4YZ1N_LOWLAG_SET(false); // ligar DLSS desliga BAIXO LAG
      saveStates(); applyDLSS5();
      statusEl.textContent = 'DLSS 5 ' + (dlssState.enabled ? 'ligado' : 'desligado') + ' — ' + getModeLabel(getBxMode());
    };
    var dlssMode = panel.querySelector('#dlss-mode');
    dlssMode.value = dlssState.mode;
    dlssMode.onchange = function () { dlssState.mode = dlssMode.value; saveStates(); if (dlssState.enabled) applyDLSS5(); };
    var dlssSharp = panel.querySelector('#dlss-sharp');
    dlssSharp.value = dlssState.sharpness;
    dlssSharp.oninput = function () { dlssState.sharpness = parseFloat(dlssSharp.value) || 0; saveStates(); if (dlssState.enabled) applyDLSS5(); };
    panel.querySelector('#btn-apply-dlss').onclick = function () {
      var ok = applyDLSS5();
      statusEl.textContent = ok ? 'DLSS 5 aplicado: ' + dlssState.mode.toUpperCase() + ' (' + getModeLabel(getBxMode()) + ')' : 'DLSS: nenhum stream (video/canvas) encontrado — entre em um jogo';
    };

    // RHI
    var rhiBackend = panel.querySelector('#rhi-backend');
    rhiBackend.value = rhiState.backend;
    rhiBackend.onchange = function () { rhiState.backend = rhiBackend.value; saveStates(); };
    var rhiRes = panel.querySelector('#rhi-res');
    rhiRes.value = rhiState.resolution;
    rhiRes.onchange = function () { rhiState.resolution = rhiRes.value; saveStates(); };
    var rhiFps = panel.querySelector('#rhi-fps');
    rhiFps.value = rhiState.fps;
    rhiFps.onchange = function () { rhiState.fps = rhiFps.value; saveStates(); };
    panel.querySelector('#btn-apply-rhi').onclick = function () {
      applyRHI(); applyDLSS5();
      statusEl.textContent = 'RHI aplicado: ' + rhiState.backend.toUpperCase() + ' | ' + rhiState.resolution + ' | ' + rhiState.fps + 'FPS (' + getModeLabel(getBxMode()) + ')';
    };

    // Aplicar TUDO nos 2 modos
    panel.querySelector('#btn-apply-both').onclick = function () {
      applyBitrateBoost(true); applyRHI(); applyDLSS5();
      statusEl.textContent = 'Aplicado em ' + getModeLabel(getBxMode()) + ' — DLSS + RHI + BTR destravado';
    };

    // GTA
    var gtaList = panel.querySelector('#gta-list');
    var gtaFilters = panel.querySelector('#gta-filters');
    var cats = ['todos', 'vida', 'armas', 'veiculos', 'habilidades', 'mundo', 'policia', 'geral'];
    var activeCat = 'todos';
    function renderGtaFilters() {
      gtaFilters.innerHTML = '';
      cats.forEach(function (c) {
        var b = document.createElement('div');
        b.textContent = c.toUpperCase();
        b.style.cssText = 'padding:3px 9px; border-radius:20px; background:' + (activeCat === c ? '#00ff88' : '#222') + '; color:' + (activeCat === c ? '#000' : '#aaa') + '; font-size:10px; cursor:pointer; border:1px solid #333;';
        b.onclick = function () { activeCat = c; renderGtaFilters(); renderGta(); };
        gtaFilters.appendChild(b);
      });
    }
    function renderGta() {
      gtaList.innerHTML = '';
      var filtered = activeCat === 'todos' ? CHEATS : CHEATS.filter(function (x) { return x.cat === activeCat; });
      filtered.forEach(function (ch) {
        var d = document.createElement('div'); d.className = 'gta-item';
        d.innerHTML = '<div class="gta-name">' + ch.name + '</div><div class="gta-seq">' + ch.seq.join(' → ') + '</div>' + (ch.phone ? '<div class="gta-phone">📱 ' + ch.phone + '</div>' : '');
        d.onclick = function () {
          if (getStreamElements().length === 0 && !confirm('Nenhum stream detectado. Ativar "' + ch.name + '" mesmo assim? Só funciona dentro do jogo (Remote ou Nuvem).')) return;
          if (!confirm('Ativar "' + ch.name + '"? Só modo história!')) return;
          runCheatSequence(ch.seq, statusEl);
        };
        gtaList.appendChild(d);
      });
    }
    renderGtaFilters(); renderGta();

    // XPAD — wiring da aba
    try {
      var swXpad = panel.querySelector('#sw-xpad');
      var swXpadForce = panel.querySelector('#sw-xpad-force');
      var swXpadTouch = panel.querySelector('#sw-xpad-touch');
      var xpadMouseSel = panel.querySelector('#xpad-mouse');
      var xpadSens = panel.querySelector('#xpad-sens');
      var xpadStatusEl = panel.querySelector('#xpad-status');
      if (swXpad) {
        if (xpad.enabled) swXpad.classList.add('on'); else swXpad.classList.remove('on');
        swXpad.onclick = function () { swXpad.classList.toggle('on'); xpad.enabled = swXpad.classList.contains('on'); if (xpad.enabled && window.H4YZ1N_LOWLAG_SET) window.H4YZ1N_LOWLAG_SET(false); saveXpad(); xpadStartDecay(); xpadUpdateTouchVisibility(); statusEl.textContent = 'XPAD ' + (xpad.enabled ? 'LIGADO' : 'DESLIGADO') + ' — ' + getModeLabel(getBxMode()); };
      }
      if (swXpadForce) {
        if (xpad.force) swXpadForce.classList.add('on');
        swXpadForce.onclick = function () { swXpadForce.classList.toggle('on'); xpad.force = swXpadForce.classList.contains('on'); saveXpad(); statusEl.textContent = 'XPAD forçado: ' + (xpad.force ? 'SIM (passa por cima do controle físico)' : 'NÃO (cede p/ controle físico)'); };
      }
      if (swXpadTouch) {
        if (xpad.showTouch) swXpadTouch.classList.add('on');
        swXpadTouch.onclick = function () { swXpadTouch.classList.toggle('on'); xpad.showTouch = swXpadTouch.classList.contains('on'); saveXpad(); xpadBuildTouch(); xpadUpdateTouchVisibility(); };
      }
      if (xpadMouseSel) {
        xpadMouseSel.value = xpad.mouseMode || 'lock';
        xpadMouseSel.onchange = function () { xpad.mouseMode = xpadMouseSel.value; saveXpad(); };
      }
      if (xpadSens) {
        xpadSens.value = xpad.sens;
        xpadSens.oninput = function () { xpad.sens = parseFloat(xpadSens.value) || 0.9; saveXpad(); };
      }
      var btnLock = panel.querySelector('#btn-xpad-lock');
      if (btnLock) btnLock.onclick = function () { xpadRequestMouseLock(); statusEl.textContent = 'XPAD: mouse travado — mexe o mouse p/ mirar, ESC solta'; };
      // Status do XPAD: mostra se o jogo está lendo o virtual ou o físico
      setInterval(function () {
        try {
          if (!xpadStatusEl) return;
          if (panel.style.display === 'none') return; // v9.3: nao pollea gamepad com painel fechado
          var gp = null; try { var all = navigator.getGamepads() || []; gp = all[0] || null; } catch (e) {}
          if (!xpad.enabled) xpadStatusEl.textContent = 'XPAD: desligado — o jogo usa o controle físico / toque do Xbox.';
          else if (gp && gp.id && gp.id.indexOf('XPAD') !== -1) xpadStatusEl.textContent = 'XPAD: ATIVO — o jogo está lendo o controle virtual (teclado+mouse). Aperta WASD p/ testar.';
          else if (gp && gp.connected) xpadStatusEl.textContent = 'XPAD: em espera — controle físico detectado (' + gp.id + '). Ligue "Forçar XPAD" p/ usar teclado+mouse.';
          else xpadStatusEl.textContent = 'XPAD: ligado, aguardando o jogo ler o controle virtual…';
        } catch (e) {}
      }, 2000);
      // XPAD — PRESETS + REDEFINIR TECLAS
      var presetBtns = panel.querySelector('#xpad-preset-btns');
      var presetDesc = panel.querySelector('#xpad-preset-desc');
      var remapList = panel.querySelector('#xpad-remap-list');
      var remapHint = panel.querySelector('#xpad-remap-hint');
      function renderXpadPresets() {
        if (presetDesc) {
          if (xpadPreset === 'custom') presetDesc.textContent = '✏️ Personalizado — você trocou tecla(s) na mão. Aperta um preset p/ voltar p/ um mapa pronto.';
          else { var p = XPAD_PRESETS[xpadPreset] || XPAD_PRESETS.padrao; presetDesc.textContent = p.emoji + ' ' + p.label + ' — ' + p.desc; }
        }
        if (!presetBtns) return;
        presetBtns.innerHTML = '';
        XPAD_PRESET_ORDER.forEach(function (id) {
          var p = XPAD_PRESETS[id];
          var b = document.createElement('button');
          b.textContent = p.emoji + ' ' + p.label;
          var active = (xpadPreset === id);
          b.style.cssText = 'padding:10px 6px; border-radius:10px; font-weight:800; font-size:12px; cursor:pointer; border:1px solid ' + (active ? '#00ff88' : '#333') + '; background:' + (active ? '#00ff88' : '#1e1e1e') + '; color:' + (active ? '#000' : '#eee') + ';';
          b.onclick = function () {
            if (xpadPreset === id) return;
            if (xpadPreset === 'custom' && !confirm('Trocar p/ "' + p.label + '" vai sobrescrever suas teclas personalizadas. Continuar?')) return;
            if (xpadRebinding) xpadCancelRebind();
            xpadApplyPreset(id);
            renderXpadPresets(); renderXpadRemap();
            if (remapHint) remapHint.textContent = '✅ Preset aplicado: ' + p.label;
            statusEl.textContent = 'XPAD preset: ' + p.label;
          };
          presetBtns.appendChild(b);
        });
        if (xpadPreset === 'custom') {
          var c = document.createElement('div');
          c.textContent = '✏️ Personalizado';
          c.style.cssText = 'padding:10px 6px; border-radius:10px; font-weight:800; font-size:12px; text-align:center; border:1px solid #ffcc00; background:#2a2200; color:#ffcc00; grid-column:span 2;';
          presetBtns.appendChild(c);
        }
      }
      function renderXpadRemap() {
        if (!remapList) return;
        remapList.innerHTML = '';
        XPAD_ACTION_ORDER.forEach(function (action) {
          var row = document.createElement('div');
          row.className = 'bx-control';
          row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:7px 10px; background:#171717; border-radius:10px; margin-bottom:6px; border:1px solid #252525;';
          var left = document.createElement('div');
          left.style.cssText = 'display:flex; flex-direction:column; gap:1px;';
          var lab = document.createElement('span');
          lab.textContent = XPAD_ACTION_LABELS[action] || action;
          lab.style.cssText = 'font-size:12px; font-weight:600;';
          var keySpan = document.createElement('span');
          keySpan.textContent = xpadKeymapLabel(action);
          keySpan.style.cssText = 'font-size:11px; color:#00ff88; font-weight:800;';
          left.appendChild(lab); left.appendChild(keySpan);
          var btn = document.createElement('button');
          btn.textContent = 'Trocar';
          btn.style.cssText = 'background:#00ccff; color:#000; border:none; border-radius:8px; padding:6px 12px; font-weight:800; font-size:11px; cursor:pointer; flex-shrink:0; margin-left:8px;';
          btn.onclick = function (ev) {
            try { ev.stopPropagation(); } catch (e2) {}
            if (xpadRebinding) { xpadCancelRebind(); renderXpadRemap(); renderXpadPresets(); if (remapHint) remapHint.textContent = ''; return; }
            btn.textContent = 'Aperte uma tecla…';
            btn.style.background = '#ffcc00';
            if (remapHint) remapHint.textContent = '⏳ Apertando tecla p/ ' + (XPAD_ACTION_LABELS[action] || action) + ' — aperta a tecla nova ou ESC p/ cancelar.';
            xpadRebinding = { action: action, onDone: function (code) {
              if (remapHint) remapHint.textContent = code ? ('✅ ' + (XPAD_ACTION_LABELS[action] || action) + ' agora é ' + xpadKeyLabel(code) + ' — salvo!') : 'Cancelado.';
              renderXpadRemap(); renderXpadPresets();
              statusEl.textContent = code ? ('XPAD: ' + (XPAD_ACTION_LABELS[action] || action) + ' = ' + xpadKeyLabel(code)) : 'XPAD: redefinição cancelada';
            } };
          };
          row.appendChild(left); row.appendChild(btn);
          remapList.appendChild(row);
        });
      }
      renderXpadPresets(); renderXpadRemap();
      var btnResetKeys = panel.querySelector('#btn-xpad-reset-keys');
      if (btnResetKeys) btnResetKeys.onclick = function () {
        if (!confirm('Restaurar todas as teclas do XPAD p/ o padrão? (WASD, Espaço=A, Shift=B, Enter=Pause…)')) return;
        xpadResetKeymap(); renderXpadPresets(); renderXpadRemap();
        if (remapHint) remapHint.textContent = '↩ Teclas restauradas p/ o padrão.';
        statusEl.textContent = 'XPAD: teclas restauradas p/ o padrão';
      };
    } catch (e) {}


    // Arrastar (mouse + touch p/ Safari mobile)
    var isDragging = false, offX = 0, offY = 0;
    var header = panel.querySelector('#bx-unified-header');
    function dragStart(x, y) { isDragging = true; offX = x - panel.offsetLeft; offY = y - panel.offsetTop; }
    function dragMove(x, y) { if (!isDragging) return; var maxL = Math.max(0, window.innerWidth - panel.offsetWidth - 4); var maxT = Math.max(0, window.innerHeight - 60); var nx = Math.max(0, Math.min(maxL, x - offX)); var ny = Math.max(0, Math.min(maxT, y - offY)); panel.style.left = nx + 'px'; panel.style.top = ny + 'px'; panel.style.right = 'auto'; }
    header.addEventListener('mousedown', function (e) { dragStart(e.clientX, e.clientY); });
    window.addEventListener('mousemove', function (e) { dragMove(e.clientX, e.clientY); });
    window.addEventListener('mouseup', function () { isDragging = false; });
    header.addEventListener('touchstart', function (e) { if (e.touches[0]) dragStart(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (e.touches[0]) dragMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    window.addEventListener('touchend', function () { isDragging = false; });

    panel.querySelector('#bx-close').onclick = function () { panel.style.display = 'none'; toggleBtn.style.display = 'block'; };
    panel.querySelector('#bx-min').onclick = function () { panel.style.display = 'none'; toggleBtn.style.display = 'block'; };
    toggleBtn.onclick = function () { panel.style.display = 'flex'; toggleBtn.style.display = 'none'; };

    // Auto-apply quando o stream nasce (video OU canvas) + ao trocar de modo
    var _dlssObsT = null;
    var observer = new MutationObserver(function () {
      if (!dlssState.enabled) return;
      if (_dlssObsT) return;
      _dlssObsT = setTimeout(function () { _dlssObsT = null; applyDLSS5(); }, 250); // v9.7: antes reaplicava o filtro CSS a cada mutacao do DOM
    });
    try { observer.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    // v9.7: intervalo de 3s removido — o MutationObserver com debounce ja reaplica o DLSS quando o stream nasce

    // Reaplica fixes ao trocar Remote <-> Nuvem sem reload (SPA do Xbox)
    var lastMode = getBxMode();
    setInterval(function () {
      var m = getBxMode();
      if (m !== lastMode) {
        lastMode = m;
        refreshModeBadge();
        applyRemoteFix(true); applyXcloudFix(true); applyBitrateBoost(true);
        applyRHI(); if (dlssState.enabled) applyDLSS5();
        statusEl.textContent = 'Modo mudou: ' + getModeLabel(m) + ' — DLSS/RHI reaplicados';
      }
    }, 3000); // v9.7: 3s em vez de 1,5s

    console.log('[H4YZ1N-Better Cloud Dual] Painel DLSS5+RHI+GTA carregado - Remote Play + xCloud (video + canvas)');
  }

  // v9.8.2: painel imediato + retry (Safari iOS / play.xbox.com)
  [0, 500, 1500, 3000, 6000, 10000].forEach(function (ms) { setTimeout(function () { try { initUnifiedPanel(); var pn = document.getElementById('bx-unified-panel'); if (pn) pn.style.display = 'flex'; } catch (e) { console.error('[H4YZ1N] painel', e); } }, ms); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initUnifiedPanel(); });

  var lastUrl = location.href;
  setInterval(function () {
    if (location.href !== lastUrl) { lastUrl = location.href; setTimeout(initUnifiedPanel, 2000); }
    if (!document.getElementById('bx-unified-panel') && (location.pathname.indexOf('/play') !== -1 || location.pathname.indexOf('/remoteplay') !== -1 || location.pathname.indexOf('/consoles/launch/') !== -1 || location.pathname.indexOf('/launch/') !== -1 || location.hostname.indexOf('play.xbox.com') !== -1)) initUnifiedPanel();
  }, 2000);
})();


// ==================== VEYRA PIPELINE (PORTADO DO Veyra-NRVideo) ====================
// O que é o Veyra original: player Windows C++ / DirectX 12 com pipeline em tempo real:
// Super Resolution (RTX Video SR / DLSS / FSR / XeSS), NR em camadas, Anti-Aliasing
// (FXAA/SMAA/MLAA), Cor (curvas/mixer/wheels/LUT), HDR, Frame Generation (DLSS/FSR FG)
// e baixa latência — fonte: README do Likely7/Veyra-NRVideo.
// O QUE NÃO DÁ PRA PORTAR: DLLs, DLSS real, RTX Video SR e NR neural — o navegador
// não tem acesso a tensor cores, driver NVIDIA nem ao stream descriptografado.
// O QUE FOI PORTADO (equivalentes WebGL1, rodam em Remote + Nuvem):
//  SR  -> CAS (FidelityFX Contrast Adaptive Sharpening, shader aberto) + modo FSR-like
//  NR  -> 2 camadas: temporal (mistura com frame anterior) + espacial (blur 3x3),
//         com Proteção HUD (topo/base fora do NR, p/ HUD/legendas — como o Veyra)
//  AA  -> FXAA simplificado (detecção de borda por luma)
//  Cor -> brilho/contraste/saturação/matiz/temperatura/sombras/realces/vibrância/gama
//  HDR -> tone mapping ACES / Reinhard + exposição
//  FG  -> FG Lite: interpolação por blend com o frame anterior (NÃO é DLSS FG real —
//         FG real precisa de motion vectors, que o WebRTC não expõe no navegador)
//  Baixa latência -> canvas desynchronized + powerPreference high-performance
//  Extras do Veyra -> screenshot F7 / gravar F8 (imagem processada, como no 2.1.1)
// O pipeline desenha o stream (video no xCloud, canvas no Remote) num canvas WebGL
// por cima do stream original, na mesma posição/tamanho. Sem WebGL, ele desliga
// sozinho e o DLSS por CSS antigo continua valendo.
(function BXVeyra() {
  'use strict';
  if (window.__BX_VEYRA_LOADED__) return;
  window.__BX_VEYRA_LOADED__ = true;

  // ---------- Estado ----------
  var DEFAULTS = {
    enabled: false, sr: 'cas', srStrength: 0.7,
    nrTemporal: 0.4, nrSpatial: 0.3, protectHud: true,
    aa: 'fxaa',
    brightness: 0, contrast: 1.0, saturation: 1.0, hue: 0, temp: 0,
    shadows: 0, highlights: 0, vibrance: 0.15, gamma: 1.0,
    hdr: 'off', exposure: 1.0,
    vibe: 'off', vibeStrength: 0.85,
    fg: 'off', lowLatency: true
  };
  var S = {};
  try {
    var saved = JSON.parse(localStorage.getItem('bx-veyra-v1') || '{}') || {};
    Object.keys(DEFAULTS).forEach(function (k) { S[k] = (k in saved) ? saved[k] : DEFAULTS[k]; });
  } catch (e) { Object.keys(DEFAULTS).forEach(function (k) { S[k] = DEFAULTS[k]; }); }
  if (window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) S.enabled = false; // v9.3: Veyra OFF por padrao
  function save() { try { localStorage.setItem('bx-veyra-v1', JSON.stringify(S)); } catch (e) {} }

  // ---------- Acha o stream (mesma lógica dual: video = nuvem, canvas = Remote) ----------
  function findStreamEl() {
    var best = null, bestArea = 0;
    try {
      document.querySelectorAll('video').forEach(function (v) {
        if (v.closest && v.closest('#bx-unified-panel, #bx-toggle-btn')) return;
        var a = (v.clientWidth || 0) * (v.clientHeight || 0);
        if (a > bestArea && v.clientWidth >= 320) { bestArea = a; best = v; }
      });
      document.querySelectorAll('canvas').forEach(function (c) {
        if (c.id === 'bx-veyra-canvas') return;
        if (c.closest && c.closest('#bx-unified-panel, #bx-toggle-btn')) return;
        var w = c.clientWidth || c.width || 0, h = c.clientHeight || c.height || 0;
        var a = w * h;
        if (a > bestArea && w >= 640 && h >= 360) { bestArea = a; best = c; }
      });
    } catch (e) {}
    return best;
  }

  // ---------- WebGL ----------
  var canvas = document.createElement('canvas');
  canvas.id = 'bx-veyra-canvas';
  canvas.style.cssText = 'position:fixed; z-index:999990; pointer-events:none; display:none; background:#000;';
  var gl = null, prog = null, U = {}, texCurr = null, texPrev = null, buf = null;
  var renderScale = 1.0, fpsEMA = 60, lastT = 0, frameCount = 0, statEl = null;

  var VS = 'attribute vec2 a_pos; varying vec2 vUv; void main(){ vUv = a_pos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(a_pos, 0.0, 1.0); }';
  var FS = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'uniform sampler2D u_tex; uniform sampler2D u_prev; uniform vec2 u_res; uniform float u_time;',
    'uniform float u_nrTemporal; uniform float u_nrSpatial; uniform float u_protect;',
    'uniform float u_cas; uniform float u_aa;',
    'uniform float u_brightness; uniform float u_contrast; uniform float u_saturation; uniform float u_hue; uniform float u_temp;',
    'uniform float u_shadows; uniform float u_highlights; uniform float u_vibrance; uniform float u_gamma;',
    'uniform float u_hdr; uniform float u_exposure; uniform float u_fgMix;',
    'uniform float u_vibe; uniform float u_vibeStrength;',
    'float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }',
    'vec3 hueRot(vec3 c, float a){',
    '  float s = sin(a), co = cos(a);',
    '  mat3 m = mat3(0.299+0.701*co+0.168*s, 0.587-0.587*co+0.330*s, 0.114-0.114*co-0.497*s,',
    '                0.299-0.299*co-0.328*s, 0.587+0.413*co+0.035*s, 0.114-0.114*co+0.292*s,',
    '                0.299-0.299*co+0.500*s, 0.587-0.587*co-0.500*s, 0.114+0.886*co+0.000*s);',
    '  return m * c;',
    '}',
    'vec3 aces(vec3 x){',
    '  float a=2.51, b=0.03, c=2.43, d=0.59, e=0.14;',
    '  return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);',
    '}',
    'void main(){',
    '  vec2 px = 1.0 / u_res;',
    '  vec3 col = texture2D(u_tex, vUv).rgb;',
    '  vec3 prv = texture2D(u_prev, vUv).rgb;',
    '  bool inProtect = u_protect > 0.5 && (vUv.y < 0.12 || vUv.y > 0.88 || (vUv.y < 0.20 && (vUv.x < 0.28 || vUv.x > 0.72)));',
    // NR temporal (camada 1) — fora da proteção HUD
    '  if (u_nrTemporal > 0.001 && !inProtect) col = mix(col, prv, u_nrTemporal * 0.6);',
    // NR espacial (camada 2) — blur 3x3 leve
    '  if (u_nrSpatial > 0.001 && !inProtect) {',
    '    vec3 b = texture2D(u_tex, vUv + vec2(px.x, 0.0)).rgb + texture2D(u_tex, vUv - vec2(px.x, 0.0)).rgb',
    '         + texture2D(u_tex, vUv + vec2(0.0, px.y)).rgb + texture2D(u_tex, vUv - vec2(0.0, px.y)).rgb;',
    '    col = mix(col, b * 0.25, u_nrSpatial * 0.7);',
    '  }',
    // FG Lite — interpola com o frame anterior
    '  if (u_fgMix > 0.001) col = mix(col, prv, u_fgMix);',
    // CAS / FSR-like — nitidez com clamp p/ não criar halo
    '  if (u_cas > 0.001) {',
    '    vec3 n0 = texture2D(u_tex, vUv + vec2(px.x, 0.0)).rgb;',
    '    vec3 n1 = texture2D(u_tex, vUv - vec2(px.x, 0.0)).rgb;',
    '    vec3 n2 = texture2D(u_tex, vUv + vec2(0.0, px.y)).rgb;',
    '    vec3 n3 = texture2D(u_tex, vUv - vec2(0.0, px.y)).rgb;',
    '    vec3 mn = min(min(n0, n1), min(n2, n3));',
    '    vec3 mx = max(max(n0, n1), max(n2, n3));',
    '    vec3 blur = (n0 + n1 + n2 + n3) * 0.25;',
    '    col = clamp(col + (col - blur) * u_cas * 1.4, mn, mx);',
    '  }',
    // FXAA simplificado
    '  if (u_aa > 0.5) {',
    '    float l0 = luma(col);',
    '    float lL = luma(texture2D(u_tex, vUv - vec2(px.x, 0.0)).rgb);',
    '    float lR = luma(texture2D(u_tex, vUv + vec2(px.x, 0.0)).rgb);',
    '    float lU = luma(texture2D(u_tex, vUv - vec2(0.0, px.y)).rgb);',
    '    float lD = luma(texture2D(u_tex, vUv + vec2(0.0, px.y)).rgb);',
    '    float edge = max(max(abs(lL - l0), abs(lR - l0)), max(abs(lU - l0), abs(lD - l0)));',
    '    if (edge > 0.08) {',
    '      vec3 blur2 = (texture2D(u_tex, vUv + vec2(px.x, 0.0)).rgb + texture2D(u_tex, vUv - vec2(px.x, 0.0)).rgb + texture2D(u_tex, vUv + vec2(0.0, px.y)).rgb + texture2D(u_tex, vUv - vec2(0.0, px.y)).rgb) * 0.25;',
    '      col = mix(col, blur2, 0.5);',
    '    }',
    '  }',
    // Cor
    '  col += u_brightness;',
    '  col = (col - 0.5) * u_contrast + 0.5;',
    '  float lum = luma(col);',
    '  col = mix(vec3(lum), col, u_saturation);',
    '  float satAmt = max(max(col.r, col.g), col.b) - min(min(col.r, col.g), col.b);',
    '  col = mix(vec3(lum), col, 1.0 + u_vibrance * (1.0 - satAmt));',
    '  col = hueRot(col, u_hue * 3.14159);',
    '  col.r += u_temp * 0.20; col.b -= u_temp * 0.20;',
    '  float l = luma(col);',
    '  col += u_shadows * smoothstep(0.35, 0.0, l) * 0.30;',
    '  col += u_highlights * smoothstep(0.55, 1.0, l) * 0.30;',
    '  col = pow(max(col, vec3(0.0)), vec3(1.0 / max(u_gamma, 0.2)));',
    // --- H4YZ1N VIBES GTA: grade por cima dos ajustes de COR (nao zera sliders) ---
    '  if (u_vibe > 0.5 && u_vibeStrength > 0.001) {',
    '    vec3 vc = col; float vl = luma(col);',
    '    vec2 q = vUv - 0.5; float vig = 1.0 - dot(q, q) * 0.55;',
    '    if (u_vibe > 0.5 && u_vibe < 1.5) {',
    '      vec3 warm = vc; warm.r *= 1.10; warm.g *= 1.02; warm.b *= 0.88;',
    '      vec3 sepia = vec3(dot(warm, vec3(0.393, 0.769, 0.189)), dot(warm, vec3(0.349, 0.686, 0.168)), dot(warm, vec3(0.272, 0.534, 0.131)));',
    '      warm = mix(warm, sepia, 0.22);',
    '      warm = warm * 0.96 + vec3(0.045, 0.030, 0.015);',
    '      warm.r += (vl * 0.08); warm.b -= (1.0 - vl) * 0.03;',
    '      warm *= mix(1.0, vig, 0.35); warm += vec3(0.03, 0.015, 0.0) * (1.0 - vig);',
    '      vc = warm;',
    '    } else if (u_vibe >= 1.5 && u_vibe < 2.5) {',
    '      vec3 cold = mix(vec3(vl), vc, 0.62);',
    '      cold = (cold - 0.5) * 1.14 + 0.5;',
    '      cold.r *= 0.96; cold.g *= 1.01; cold.b *= 1.08;',
    '      cold *= 0.94 + vl * 0.06;',
    '      cold = mix(cold, cold * vec3(0.92, 0.95, 1.05), 1.0 - vl);',
    '      vc = cold;',
    '    } else if (u_vibe >= 2.5) {',
    '      vec3 neon = vc;',
    '      float nl = luma(neon); neon = mix(vec3(nl), neon, 1.28);',
    '      neon.r *= 1.10; neon.g *= 0.92; neon.b *= 1.14;',
    '      neon += vec3(0.10, 0.01, 0.16) * (1.0 - nl) * (1.0 - nl);',
    '      neon += vec3(0.12, 0.03, 0.07) * nl * nl;',
    '      neon.g += 0.035 * (1.0 - abs(nl - 0.5) * 2.0);',
    '      neon = neon * mix(1.0, vig, 0.45) + vec3(0.05, 0.0, 0.09) * (1.0 - vig);',
    '      vc = neon;',
    '    }',
    '    col = mix(col, vc, clamp(u_vibeStrength, 0.0, 1.0));',
    '  }',
    '  col *= u_exposure;',
    // HDR tone mapping
    '  if (u_hdr > 0.5 && u_hdr < 1.5) col = aces(col);',
    '  else if (u_hdr >= 1.5) col = col / (1.0 + col);',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn('[H4YZ1N-Better Cloud Veyra] shader erro', gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }
  function initGL() {
    if (gl) return true;
    try {
      gl = canvas.getContext('webgl', { alpha: false, desynchronized: true, powerPreference: 'high-performance', preserveDrawingBuffer: true, antialias: false })
        || canvas.getContext('experimental-webgl', { alpha: false, desynchronized: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
      if (!gl) return false;
      var vs = compile(gl.VERTEX_SHADER, VS);
      var fs = compile(gl.FRAGMENT_SHADER, FS);
      if (!vs || !fs) { gl = null; return false; }
      prog = gl.createProgram();
      gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
      gl.useProgram(prog);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['u_tex', 'u_prev', 'u_res', 'u_time', 'u_nrTemporal', 'u_nrSpatial', 'u_protect', 'u_cas', 'u_aa',
       'u_brightness', 'u_contrast', 'u_saturation', 'u_hue', 'u_temp', 'u_shadows', 'u_highlights',
       'u_vibrance', 'u_gamma', 'u_hdr', 'u_exposure', 'u_fgMix', 'u_vibe', 'u_vibeStrength'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      function mkTex() {
        var tx = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return tx;
      }
      texCurr = mkTex(); texPrev = mkTex();
      gl.uniform1i(U.u_tex, 0); gl.uniform1i(U.u_prev, 1);
      return true;
    } catch (e) { gl = null; return false; }
  }
  function upload(texUnit, tex, src) {
    try {
      gl.activeTexture(texUnit); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      return true;
    } catch (e) { return false; }
  }

  // ---------- Loop ----------
  var fgToggle = false;
  var _uCache = {}; // v9.7: uniforms so sao reenviados quando o valor muda (antes ~20 gl.uniform1f por frame)
  function u1f(loc, v) { if (_uCache[loc] !== v) { _uCache[loc] = v; gl.uniform1f(loc, v); } }
  var _veyraEl = null, _veyraElAt = 0, _veyraRect = null, _veyraRectAt = 0;
  var veyraLoopRunning = false; // v9.3: loop so existe quando Veyra ligado
  function loop(ts) {
    if (!S.enabled) { if (canvas.style.display !== 'none') canvas.style.display = 'none'; veyraLoopRunning = false; return; } // v9.3: loop PARA quando OFF — antes rodava rAF p/ sempre
    veyraLoopRunning = true;
    requestAnimationFrame(loop);
    // v9.7: iOS/Xbox rodam o Veyra a 30 FPS (antes 60) — o stream do xCloud ja e 30 FPS na maioria dos jogos
    var _nowTs = ts || performance.now();
    if (window.H4YZ1N_PLATFORM && !window.H4YZ1N_PLATFORM.fg && _nowTs - (loop._last || 0) < 33) return;
    loop._last = _nowTs;
    try {
      if (!S.enabled) { if (canvas.style.display !== 'none') canvas.style.display = 'none'; return; }
      var el = null;
      if (_veyraEl && document.contains(_veyraEl) && performance.now() - _veyraElAt < 2000) el = _veyraEl;
      else { el = findStreamEl(); _veyraEl = el; _veyraElAt = performance.now(); } // v9.7: findStreamEl varria video/canvas a cada frame
      if (!el) { canvas.style.display = 'none'; return; }
      if (el.tagName === 'VIDEO' && el.currentTime === loop._lastCT) return; // v9.7: nao redesenha o mesmo frame
      loop._lastCT = el.currentTime;
      var rect = null;
      if (performance.now() - _veyraRectAt < 500 && _veyraRect) rect = _veyraRect;
      else { rect = el.getBoundingClientRect(); _veyraRect = rect; _veyraRectAt = performance.now(); } // v9.7: getBoundingClientRect forca layout — agora 2x por segundo
      if (!rect || rect.width < 320 || rect.height < 180) { canvas.style.display = 'none'; return; }
      if (el.tagName === 'VIDEO' && (!el.videoWidth || el.readyState < 2)) { canvas.style.display = 'none'; return; }
      if (!initGL()) { canvas.style.display = 'none'; S.enabled = false; save(); return; }
      // Posiciona o overlay exatamente sobre o stream
      var dpr = Math.min(window.devicePixelRatio || 1, window.H4YZ1N_PLATFORM ? window.H4YZ1N_PLATFORM.dprCap : 1.25); // v9.7: iOS/Xbox travam em 1x
      var w = Math.min(1920, Math.max(320, Math.round(rect.width * dpr * renderScale)));
      var h = Math.min(1080, Math.max(180, Math.round(rect.height * dpr * renderScale)));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      canvas.style.display = 'block';
      canvas.style.left = rect.left + 'px'; canvas.style.top = rect.top + 'px';
      canvas.style.width = rect.width + 'px'; canvas.style.height = rect.height + 'px';
      if (!upload(gl.TEXTURE0, texCurr, el)) return;
      if (frameCount === 0) upload(gl.TEXTURE1, texPrev, el); // 1º frame: prev = curr p/ não misturar com preto
      // FPS + qualidade adaptativa (se pesar, baixa a resolução interna)
      if (lastT) {
        var dt = ts - lastT;
        if (dt > 0 && dt < 200) fpsEMA = fpsEMA * 0.95 + (1000 / dt) * 0.05;
        frameCount++;
        if (frameCount % 60 === 0) {
          if (fpsEMA < 28 && renderScale > 0.51) renderScale = Math.max(0.5, renderScale - 0.25);
          else if (fpsEMA > 55 && renderScale < 1.0) renderScale = Math.min(window.H4YZ1N_PLATFORM ? window.H4YZ1N_PLATFORM.veyraCap : 1.0, renderScale + 0.25); // v9.7: o teto da plataforma vale tambem na subida
          if (statEl) statEl.textContent = 'Veyra: ' + Math.round(fpsEMA) + ' FPS · render ' + Math.round(renderScale * 100) + '% · ' + w + 'x' + h;
        }
      }
      lastT = ts;
      if (loop._vw !== w || loop._vh !== h) { loop._vw = w; loop._vh = h; gl.viewport(0, 0, w, h); }
      if (loop._rw !== w || loop._rh !== h) { loop._rw = w; loop._rh = h; gl.uniform2f(U.u_res, w, h); }
      u1f(U.u_time, ts / 1000);
      u1f(U.u_nrTemporal, S.nrTemporal);
      u1f(U.u_nrSpatial, S.nrSpatial);
      u1f(U.u_protect, S.protectHud ? 1 : 0);
      var cas = 0;
      if (S.sr === 'cas') cas = S.srStrength;
      else if (S.sr === 'fsr') cas = S.srStrength * 1.25; // FSR-like: CAS mais agressivo
      u1f(U.u_cas, cas);
      u1f(U.u_aa, S.aa === 'fxaa' ? 1 : 0);
      u1f(U.u_brightness, S.brightness);
      u1f(U.u_contrast, S.contrast);
      u1f(U.u_saturation, S.saturation);
      u1f(U.u_hue, S.hue);
      u1f(U.u_temp, S.temp);
      u1f(U.u_shadows, S.shadows);
      u1f(U.u_highlights, S.highlights);
      u1f(U.u_vibrance, S.vibrance);
      u1f(U.u_gamma, S.gamma);
      u1f(U.u_hdr, S.hdr === 'aces' ? 1 : S.hdr === 'reinhard' ? 2 : 0);
      u1f(U.u_exposure, S.exposure);
      var vibeId = S.vibe === 'sa' ? 1 : S.vibe === 'iv' ? 2 : S.vibe === 'vi' ? 3 : 0;
      u1f(U.u_vibe, vibeId);
      u1f(U.u_vibeStrength, (typeof S.vibeStrength === 'number' ? S.vibeStrength : 0.85));
      fgToggle = !fgToggle;
      u1f(U.u_fgMix, S.fg === '2x' ? (fgToggle ? 0.5 : 0.0) : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // Swap: o frame atual vira o 'prev' da próxima iteração — é assim que o NR temporal / FG Lite enxergam o frame anterior
      var tmp = texCurr; texCurr = texPrev; texPrev = tmp;
    } catch (e) { /* nunca deixa o Veyra derrubar o stream */ }
  }

  // ---------- Screenshot (F7) / Gravação (F8) — imagem processada ----------
  function download(href, name) {
    var a = document.createElement('a'); a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ try { URL.revokeObjectURL(href); } catch (e) {} }, 60000); // v9.7: blob URL nunca era revogada
  }
  function screenshot() {
    try {
      var el = findStreamEl();
      if (S.enabled && canvas.width > 0) { download(canvas.toDataURL('image/png'), 'veyra-screenshot-' + Date.now() + '.png'); return; }
      if (!el) return;
      var c = document.createElement('canvas');
      c.width = el.videoWidth || el.clientWidth || 1280; c.height = el.videoHeight || el.clientHeight || 720;
      c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
      download(c.toDataURL('image/png'), 'veyra-screenshot-' + Date.now() + '.png');
    } catch (e) { console.warn('[H4YZ1N-Better Cloud Veyra] screenshot falhou', e); }
  }
  var recorder = null, chunks = [];
  function toggleRecord() {
    try {
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop(); return;
      }
      var srcCanvas = S.enabled ? canvas : findStreamEl();
      if (!srcCanvas) return;
      var stream = srcCanvas.captureStream ? srcCanvas.captureStream(30) : null;
      if (!stream) { alert('Gravação não suportada neste navegador.'); return; }
      chunks = [];
      var _rm = '';
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported) { if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) _rm = 'video/webm;codecs=vp9'; else if (MediaRecorder.isTypeSupported('video/mp4')) _rm = 'video/mp4'; } } catch (e) {}
      recorder = _rm ? new MediaRecorder(stream, { mimeType: _rm }) : new MediaRecorder(stream); // v9.7: Safari nao tem vp9 — antes a gravacao falhava
      recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = function () {
        var blob = new Blob(chunks, { type: 'video/webm' });
        download(URL.createObjectURL(blob), 'veyra-gravacao-' + Date.now() + '.webm');
      };
      recorder.start(1000);
    } catch (e) { console.warn('[H4YZ1N-Better Cloud Veyra] gravação falhou', e); }
  }
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'F7') { e.preventDefault(); screenshot(); }
    if (e.key === 'F8') { e.preventDefault(); toggleRecord(); }
  });

  window.BX_VEYRA = {
    state: S, save: save, screenshot: screenshot, toggleRecord: toggleRecord,
    set: function (k, v) { S[k] = v; save(); },
    reset: function () { Object.keys(DEFAULTS).forEach(function (k) { S[k] = DEFAULTS[k]; }); save(); }
  };

  // ---------- Injeta a aba VEYRA no painel existente ----------
  function el(tag, cls, html) {
    var d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d;
  }
  function row(label, control) {
    var r = el('div', 'bx-control');
    r.appendChild(el('label', '', label)); r.appendChild(control); return r;
  }
  function slider(min, max, step, val, oninput) {
    var i = document.createElement('input');
    i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val;
    i.style.width = '140px'; i.oninput = function () { oninput(parseFloat(i.value)); };
    return i;
  }
  function select(options, val, onchange) {
    var s = document.createElement('select');
    options.forEach(function (o) {
      var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1];
      if (o[0] === val) op.selected = true; s.appendChild(op);
    });
    s.onchange = function () { onchange(s.value); }; return s;
  }
  function sw(on, onclick) {
    var d = el('div', 'bx-switch' + (on ? ' on' : ''));
    d.onclick = function () { d.classList.toggle('on'); onclick(d.classList.contains('on')); };
    return d;
  }
  function injectTab() {
    var panel = document.getElementById('bx-unified-panel');
    if (!panel || document.getElementById('bx-content-veyra')) return false;
    var tabs = panel.querySelector('#bx-tabs');
    if (!tabs) return false;
    var tab = el('div', 'bx-tab', 'VEYRA');
    tab.dataset.tab = 'veyra';
    tab.onclick = function () {
      panel.querySelectorAll('.bx-tab').forEach(function (t) { t.classList.remove('active'); });
      panel.querySelectorAll('.bx-tab-content').forEach(function (c) { c.classList.remove('active'); });
      tab.classList.add('active');
      panel.querySelector('#bx-content-veyra').classList.add('active');
    };
    tabs.appendChild(tab);

    var content = el('div', 'bx-tab-content');
    content.id = 'bx-content-veyra';
    var note = el('div', '', 'Portado do Veyra — <b>sem DLSS/RTX real</b>. No navegador não há acesso a tensor cores nem DLL NVIDIA. Estes são os equivalentes WebGL (CAS, FXAA, NR, FG por interpolação). Funciona em Remote (canvas) e Nuvem (video).');
    note.style.cssText = 'font-size:10px; color:#888; padding:6px; background:#111; border:1px solid #222; border-radius:8px; margin-bottom:8px;';
    content.appendChild(note);

    var sec = function (t) { var d = el('div', 'bx-section-title', t); content.appendChild(d); };
    sec('VEYRA — PIPELINE');
    content.appendChild(row('Veyra Master', sw(S.enabled, function (on) { S.enabled = on; save(); if (on) { if (window.H4YZ1N_LOWLAG_SET) window.H4YZ1N_LOWLAG_SET(false); if (!veyraLoopRunning) requestAnimationFrame(loop); } else canvas.style.display = 'none'; })));
    content.appendChild(row('Super Resolution', select([['off', 'Off'], ['cas', 'CAS (nitidez)'], ['fsr', 'FSR-like (CAS+)']], S.sr, function (v) { S.sr = v; save(); })));
    content.appendChild(row('Força SR', slider(0, 1, 0.05, S.srStrength, function (v) { S.srStrength = v; save(); })));
    sec('NR — REDUÇÃO DE RUÍDO (CAMADAS)');
    content.appendChild(row('NR Temporal', slider(0, 1, 0.05, S.nrTemporal, function (v) { S.nrTemporal = v; save(); })));
    content.appendChild(row('NR Espacial', slider(0, 1, 0.05, S.nrSpatial, function (v) { S.nrSpatial = v; save(); })));
    content.appendChild(row('Proteção HUD / Legenda', sw(S.protectHud, function (on) { S.protectHud = on; save(); })));
    sec('ANTI-ALIASING');
    content.appendChild(row('AA', select([['off', 'Off'], ['fxaa', 'FXAA']], S.aa, function (v) { S.aa = v; save(); })));
    sec('COR');
    content.appendChild(row('Brilho', slider(-0.3, 0.3, 0.01, S.brightness, function (v) { S.brightness = v; save(); })));
    content.appendChild(row('Contraste', slider(0.5, 1.5, 0.01, S.contrast, function (v) { S.contrast = v; save(); })));
    content.appendChild(row('Saturação', slider(0, 2, 0.01, S.saturation, function (v) { S.saturation = v; save(); })));
    content.appendChild(row('Matiz', slider(-1, 1, 0.01, S.hue, function (v) { S.hue = v; save(); })));
    content.appendChild(row('Temperatura', slider(-0.3, 0.3, 0.01, S.temp, function (v) { S.temp = v; save(); })));
    content.appendChild(row('Sombras', slider(-0.5, 0.5, 0.01, S.shadows, function (v) { S.shadows = v; save(); })));
    content.appendChild(row('Realces', slider(-0.5, 0.5, 0.01, S.highlights, function (v) { S.highlights = v; save(); })));
    content.appendChild(row('Vibrância', slider(0, 1, 0.01, S.vibrance, function (v) { S.vibrance = v; save(); })));
    content.appendChild(row('Gama', slider(0.6, 1.8, 0.01, S.gamma, function (v) { S.gamma = v; save(); })));
    sec('🎨 FILTROS — VIBE GTA');
    var vibeNote = el('div', '', 'Precisa do <b>Veyra Master ON</b>. O vibe aplica por cima dos teus ajustes de COR — não zera Brilho / Contraste / Saturação.');
    vibeNote.style.cssText = 'font-size:10px; color:#aaa; padding:6px; background:#1a0f22; border:1px solid #3a1a55; border-radius:8px; margin-bottom:6px;';
    content.appendChild(vibeNote);
    var vibeSelect = select([['off', 'Desligado — Normal'], ['sa', '🟠 GTA SA — Pôr do sol / poeira'], ['iv', '🌫️ GTA IV — Frio / cinza Liberty City'], ['vi', '🟣 GTA VI Vice City — Roxo / neon rosa']], S.vibe, function (v) { S.vibe = v; save(); });
    content.appendChild(row('Vibe GTA', vibeSelect));
    content.appendChild(row('Intensidade Vibe', slider(0, 1, 0.05, (typeof S.vibeStrength === 'number' ? S.vibeStrength : 0.85), function (v) { S.vibeStrength = v; save(); })));
    var vibeBtns = el('div', '', '');
    vibeBtns.style.cssText = 'display:flex; gap:6px; margin:2px 0 10px;';
    [['off', '⛔ Off', '#222'], ['sa', '🟠 SA', '#ff8c1a'], ['iv', '🌫️ IV', '#5a6b7a'], ['vi', '🟣 VI', '#c44dff']].forEach(function (b) {
      var btn = el('button', '', b[1]);
      btn.style.cssText = 'flex:1; padding:9px 4px; background:' + b[2] + '; color:' + (b[0] === 'sa' ? '#000' : '#fff') + '; border:none; border-radius:10px; font-weight:800; font-size:12px; cursor:pointer;';
      btn.onclick = function () { S.vibe = b[0]; vibeSelect.value = b[0]; save(); };
      vibeBtns.appendChild(btn);
    });
    content.appendChild(vibeBtns);
    sec('HDR + FRAME GENERATION');
    content.appendChild(row('HDR', select([['off', 'Off'], ['aces', 'ACES'], ['reinhard', 'Reinhard']], S.hdr, function (v) { S.hdr = v; save(); })));
    content.appendChild(row('Exposição', slider(0.5, 2, 0.01, S.exposure, function (v) { S.exposure = v; save(); })));
    content.appendChild(row('FG Lite (2x blend)', select([['off', 'Off'], ['2x', '2x Interpolado']], S.fg, function (v) { S.fg = v; save(); })));
    content.appendChild(row('Baixa Latência', sw(S.lowLatency, function (on) { S.lowLatency = on; save(); })));
    sec('CAPTURA');
    var btnShot = el('button', '', '📸 Screenshot (F7)');
    btnShot.style.cssText = 'width:100%; padding:10px; background:#00ff88; color:#000; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;';
    btnShot.onclick = screenshot; content.appendChild(btnShot);
    var btnRec = el('button', '', '⏺ Gravar / Parar (F8)');
    btnRec.style.cssText = 'width:100%; padding:10px; background:#ff4444; color:#fff; border:none; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;';
    btnRec.onclick = toggleRecord; content.appendChild(btnRec);
    var btnReset = el('button', '', 'Resetar Veyra');
    btnReset.style.cssText = 'width:100%; padding:10px; background:#222; color:#eee; border:1px solid #333; border-radius:10px; font-weight:800; margin-top:8px; cursor:pointer;';
    btnReset.onclick = function () { window.BX_VEYRA.reset(); alert('Veyra resetado. Recarregue a página para aplicar.'); };
    content.appendChild(btnReset);
    statEl = el('div', '', 'Veyra: aguardando stream…');
    statEl.style.cssText = 'font-size:10px; color:#666; padding:6px;';
    content.appendChild(statEl);
    panel.appendChild(content);
    // move o conteúdo p/ antes do status (o status é o último filho)
    var status = panel.querySelector('#bx-status');
    if (status) panel.insertBefore(content, status);
    return true;
  }

  function boot() {
    if (document.body && !document.getElementById('bx-veyra-canvas')) document.body.appendChild(canvas);
    injectTab();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.H4YZ1N_BOOTWATCH(boot); // v9.7: watchdog com teto de 90s (antes rodava PARA SEMPRE)
  if (S.enabled) requestAnimationFrame(loop); // v9.3: so inicia o loop se Veyra ligado
})();
// ==================== FIM VEYRA PIPELINE ====================



// ==================== H4YZ1N CONTROLE — PAINEL ESTILO IA CONTROL (VERSÃO LEGÍTIMA) ====================
// Recriação do visual / organização do painel do vídeo OHPSYCO IA CONTROL,
// SÓ com funções legítimas que funcionam no xCloud / Remote Play:
// deadzone, curva de resposta, sensibilidade normal + ADS, gatilho hair-trigger,
// suavização, giroscópio, presets e testador ao vivo.
// NÃO tem aimbot, trava de mira automática, anti-recoil automático, tiro automático,
// auto-build ou rapid-fire — isso é cheat no Fortnite multiplayer e dá ban.
// O que dá a sensação de "mira mais presa" aqui é: deadzone baixa + curva certa +
// sens ADS certa + suavização, que é exatamente o que ReWASD / DS4Windows / app GameSir
// fazem de forma legítima. A assistência de mira em si continua sendo a do próprio jogo.
(function H4YZ1NControle(){
  "use strict";
  var KEY = 'h4yz1n-controle-v1';
  var DEFAULTS = {
    enabled: false, // v9.3: CONTROLE OFF por padrao — fisico passa direto, zero lag
    kb: false, // v9.3: teclado no controle OFF por padrao
    dzL: 0.08, dzR: 0.05, outer: 0.98,
    sens: 1.00, sensADS: 1.00, // v9.3: sens 1x = passthrough, sem amplificar o eixo
    curve: 'linear', smoothing: 0, // v9.3: curva linear + sem suavizacao = sem atraso
    triggerDZ: 0.05, hairTrigger: false,
    gyro: false, gyroSens: 1.0,
    preset: 'gamesir'
  };
  var S = {};
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    Object.keys(DEFAULTS).forEach(function(k){ S[k] = (k in saved) ? saved[k] : DEFAULTS[k]; });
  } catch(e){ Object.keys(DEFAULTS).forEach(function(k){ S[k] = DEFAULTS[k]; }); }
  if (window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()) { S.enabled = false; S.kb = false; } // v9.3: CONTROLE OFF por padrao
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
  window.H4YZ1N_CONTROLE = { get: function(){ return S; }, set: function(k,v){ S[k]=v; save(); }, reset: function(){ Object.keys(DEFAULTS).forEach(function(k){ S[k]=DEFAULTS[k]; }); save(); } };

  // ---------- Matemática do controle ----------
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function applyDeadzone(v, dz, outer){
    var a = Math.abs(v);
    if (a < dz) return 0;
    var out = (a - dz) / (Math.max(0.01, outer - dz));
    if (out > 1) out = 1;
    return (v < 0 ? -1 : 1) * out;
  }
  function applyCurve(v, curve){
    var a = Math.abs(v), s = v < 0 ? -1 : 1;
    if (curve === 'linear') return v;
    if (curve === 'exponential') return s * Math.pow(a, 1.6);
    if (curve === 'precise') return s * Math.pow(a, 2.2);
    if (curve === 'smooth') return s * (a * a * 0.4 + a * 0.6);
    // dynamic — estilo Fortnite Dynamic: responde rápido no início, fino no fim
    return s * (Math.pow(a, 1.35) * 0.75 + a * 0.25);
  }
  var lastAxes = [0,0,0,0];
  var gyroBase = null, gyroDelta = {x:0, y:0};
  var gyroOn = false;

  // ---------- TECLADO NO CONTROLE (estilo IA Control) ----------
  // Antes o CONTROLE so tunava o controle fisico. Agora ele tambem CRIA entrada
  // de teclado e mistura no gamepad que o jogo le, ANTES de aplicar deadzone /
  // curva / sens / ADS. Assim WASD + Setas + Espaco funcionam mesmo com o
  // GameSir conectado, sem precisar ligar o XPAD e sem brigar com ele.
  // Mapa: WASD = stick ESQ | Setas / IJKL = stick DIR (mira) | Mouse = stick DIR
  // Espaco=A Shift/C=B R=X F=Y Q=LB E=RB G=LT T=RT Tab=View Enter/P=Menu N=Nexus H=Share Ctrl/Z=L3 Alt/V=R3
  var KB_KEYS = {};
  var KB_MOUSE = { x: 0, y: 0 };
  var KB_BTN_MAP = { Space:0, ShiftLeft:1, ShiftRight:1, KeyC:1, KeyR:2, KeyF:3, KeyQ:4, KeyE:5, KeyG:6, KeyT:7, Tab:8, Enter:9, KeyP:9, KeyN:10, KeyH:11, ControlLeft:10, KeyZ:10, AltLeft:11, KeyV:11 };
  function kbIsTyping(e){
    try {
      var tg = e.target || document.activeElement;
      if (!tg) return false;
      var tag = (tg.tagName||'').toLowerCase();
      if (tag==='input'||tag==='textarea'||tag==='select'||tg.isContentEditable) return true;
    } catch(err){}
    return false;
  }
  function kbPressed(code){ return !!KB_KEYS[code]; }
  function kbAxes(){
    var lx = (kbPressed('KeyD')?1:0) - (kbPressed('KeyA')?1:0);
    var ly = (kbPressed('KeyS')?1:0) - (kbPressed('KeyW')?1:0);
    var rx = (kbPressed('ArrowRight')?1:0) - (kbPressed('ArrowLeft')?1:0);
    var ry = (kbPressed('ArrowDown')?1:0) - (kbPressed('ArrowUp')?1:0);
    if (!rx && !ry){
      rx = (kbPressed('KeyL')?1:0) - (kbPressed('KeyJ')?1:0);
      ry = (kbPressed('KeyK')?1:0) - (kbPressed('KeyI')?1:0);
    }
    rx += KB_MOUSE.x; ry += KB_MOUSE.y;
    rx = Math.max(-1, Math.min(1, rx)); ry = Math.max(-1, Math.min(1, ry));
    if (!lx && !ly && !rx && !ry) return null;
    return [lx, ly, rx, ry];
  }
  function kbActive(){ return !!(S.kb && kbAxes()); }
  try {
    window.addEventListener('keydown', function(e){
      if (!S.kb) return;
      if (kbIsTyping(e)) return;
      if (e.code) KB_KEYS[e.code] = true; _kbDecayStart();
    }, true);
    window.addEventListener('keyup', function(e){ if (e.code) KB_KEYS[e.code]=false; }, true);
    window.addEventListener('blur', function(){ KB_KEYS={}; KB_MOUSE={x:0,y:0}; });
    window.addEventListener('mousemove', function(e){
      if (!S.kb) return;
      try { var p=document.getElementById('bx-unified-panel'); if (p && p.style.display!=='none') return; } catch(err){}
      var dx = e.movementX||0, dy = e.movementY||0;
      if (!dx && !dy) return;
      KB_MOUSE.x = Math.max(-1, Math.min(1, KB_MOUSE.x + dx*0.004));
      KB_MOUSE.y = Math.max(-1, Math.min(1, KB_MOUSE.y + dy*0.004));
    });
    var _kbDecayIdle = 0, _kbDecayTimer = null;
    function _kbDecayStart(){ if (_kbDecayTimer) return; _kbDecayTimer = setInterval(function(){ if (!S.kb) { _kbDecayIdle++; if (_kbDecayIdle > 25) { clearInterval(_kbDecayTimer); _kbDecayTimer = null; _kbDecayIdle = 0; } return; } _kbDecayIdle = 0; KB_MOUSE.x*=0.82; KB_MOUSE.y*=0.82; if (Math.abs(KB_MOUSE.x)<0.01) KB_MOUSE.x=0; if (Math.abs(KB_MOUSE.y)<0.01) KB_MOUSE.y=0; }, 200); } // v9.7: 200ms em vez de 100ms, e para sozinho apos 5s sem teclado
    _kbDecayStart();
  } catch(err){}


  function tuneGamepad(gp){
    if (!gp || !gp.connected) return gp;
    if (!S.enabled) return gp;
    try {
      var axes = gp.axes ? Array.prototype.slice.call(gp.axes) : [0,0,0,0];
      while (axes.length < 4) axes.push(0);
      // TECLADO NO CONTROLE: se alguma tecla de mover/mirar estiver apertada,
      // o teclado VENCE o analogico fisico naquele eixo. Assim WASD funciona
      // mesmo com o GameSir conectado. O teclado entra CRU aqui e passa por
      // deadzone + curva + sens + suavizacao igual ao controle fisico.
      var kb = null;
      try { if (S.kb) kb = kbAxes(); } catch(e){ kb = null; }
      if (kb){
        if (kb[0] || kb[1]){ axes[0]=kb[0]; axes[1]=kb[1]; }
        if (kb[2] || kb[3]){ axes[2]=kb[2]; axes[3]=kb[3]; }
      }
      var isADS = false;
      try { if (gp.buttons && gp.buttons[6] && gp.buttons[6].value > 0.4) isADS = true; } catch(e){}
      try { if (S.kb && kbPressed('KeyG')) isADS = true; } catch(e){}
      var sensR = isADS ? S.sensADS : S.sens;

      // Stick esquerdo — movimento (só deadzone + outer, sem curva de mira)
      axes[0] = applyDeadzone(axes[0], S.dzL, S.outer);
      axes[1] = applyDeadzone(axes[1], S.dzL, S.outer);
      // Stick direito — mira (deadzone + curva + sens + suavização)
      var tx = applyCurve(applyDeadzone(axes[2], S.dzR, S.outer), S.curve) * sensR;
      var ty = applyCurve(applyDeadzone(axes[3], S.dzR, S.outer), S.curve) * sensR;
      // Giroscópio soma no stick direito (só quando o stick está quase parado)
      if (gyroOn && S.gyro && (Math.abs(axes[2]) < 0.15 && Math.abs(axes[3]) < 0.15)) {
        tx = clamp(tx + gyroDelta.x * 0.35 * S.gyroSens, -1, 1);
        ty = clamp(ty + gyroDelta.y * 0.35 * S.gyroSens, -1, 1);
      }
      // Suavizacao (filtro = LAG: com sm 0.12 o eixo demora varios frames p/
      // convergir. BAIXO LAG usa sm 0 = passthrough direto, sem filtro.)
      var sm = clamp(S.smoothing, 0, 0.6);
      if (sm <= 0) { lastAxes[0] = axes[0]; lastAxes[1] = axes[1]; lastAxes[2] = tx; lastAxes[3] = ty; }
      else {
        for (var i=0;i<4;i++){
          var target = (i===2?tx:(i===3?ty:axes[i]));
          lastAxes[i] = lastAxes[i] + (target - lastAxes[i]) * (1 - sm);
        }
      }
      axes[2] = clamp(lastAxes[2], -1, 1);
      axes[3] = clamp(lastAxes[3], -1, 1);
      axes[0] = clamp(axes[0], -1, 1);
      axes[1] = clamp(axes[1], -1, 1);

      // Botões — gatilhos com deadzone / hair-trigger
      var buttons = [];
      if (gp.buttons) {
        for (var b=0;b<gp.buttons.length;b++){
          var ob = gp.buttons[b] || {};
          var nb = { pressed: !!ob.pressed, touched: !!ob.touched, value: ob.value || 0 };
          if (b===6 || b===7) {
            var v = nb.value;
            if (v < S.triggerDZ) v = 0;
            else v = (v - S.triggerDZ) / (1 - S.triggerDZ);
            if (S.hairTrigger && v > 0.25) v = 1;
            nb.value = clamp(v, 0, 1);
            nb.pressed = nb.value > 0.3;
            nb.touched = nb.value > 0.02;
          }
          buttons.push(nb);
        }
      }
      // TECLADO NO CONTROLE: botoes do teclado fazem OR com os fisicos.
      // Ex: Espaco aperta A mesmo que o botao fisico esteja solto.
      try {
        if (S.kb){
          Object.keys(KB_BTN_MAP).forEach(function(code){
            if (!KB_KEYS[code]) return;
            var bi = KB_BTN_MAP[code];
            while (buttons.length <= bi) buttons.push({pressed:false,touched:false,value:0});
            buttons[bi] = { pressed:true, touched:true, value:1 };
          });
          // LT/RT do teclado respeitam hair-trigger / deadzone igual ao fisico
          if (KB_KEYS['KeyG'] && buttons[6]){ buttons[6].value = S.hairTrigger ? 1 : 1; buttons[6].pressed = true; buttons[6].touched = true; }
          if (KB_KEYS['KeyT'] && buttons[7]){ buttons[7].value = 1; buttons[7].pressed = true; buttons[7].touched = true; }
        }
      } catch(e){}
      var out = {
        id: gp.id, index: gp.index, connected: true,
        timestamp: gp.timestamp || performance.now(),
        mapping: gp.mapping || 'standard',
        axes: axes, buttons: buttons,
        vibrationActuator: gp.vibrationActuator || null,
        hapticActuator: gp.hapticActuator || null,
        hand: gp.hand || '', pose: gp.pose || null
      };
      // Mantém vibrar funcionando se o jogo chamar
      try { if (gp.vibrationActuator && gp.vibrationActuator.playEffect) out.vibrationActuator = gp.vibrationActuator; } catch(e){}
      return out;
    } catch(e){ return gp; }
  }

  // ---------- Patch do getGamepads (encadeia com o patch XPAD que já existe) ----------
  var patchedControle = false;
  function installControlePatch(){
    try {
      if (patchedControle && navigator.getGamepads && navigator.getGamepads._h4yz1nControle) return;
      var prev = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : function(){ return []; };
      var fn = function(){
        var list = [];
        try { list = prev() || []; } catch(e){ list = []; }
        var out = [];
        for (var i=0;i<list.length;i++){ out.push(tuneGamepad(list[i])); }
        // TECLADO SEM CONTROLE FISICO: se nao tem nenhum gamepad mas o teclado
        // esta sendo usado, cria um gamepad virtual no slot 0 so com o teclado.
        // E isso que faz o CONTROLE funcionar com teclado mesmo sem GameSir.
        try {
          var hasReal = false;
          for (var k=0;k<out.length;k++){ if (out[k] && out[k].connected) hasReal = true; }
          if (!hasReal && S.enabled && S.kb && kbActive()){
            var fake = {
              id: 'Xbox 360 Controller (H4YZ1N CONTROLE Teclado)',
              index: 0, connected: true, timestamp: performance.now(),
              mapping: 'standard', axes: [0,0,0,0],
              buttons: [], vibrationActuator: null, hapticActuator: null, hand:'', pose:null
            };
            for (var b2=0;b2<17;b2++) fake.buttons.push({pressed:false,touched:false,value:0});
            out[0] = tuneGamepad(fake);
          }
        } catch(e){}
        while (out.length < 4) out.push(null);
        return out;
      };
      fn._h4yz1nControle = true; // v9.7: _bxDualPatched removido daqui — ele fazia o XPAD achar que ja estava instalado
      navigator.getGamepads = fn;
      patchedControle = true;
    } catch(e){}
  }
  installControlePatch();
  // v9.7: reinstala no evento gamepadconnected + watchdog lento (antes a cada 5s para sempre)
  window.addEventListener('gamepadconnected', function(){ setTimeout(installControlePatch, 300); });
  setInterval(installControlePatch, 30000);

  // ---------- Giroscópio (iPhone / Safari) ----------
  function enableGyro(){
    function onOrient(e){
      if (gyroBase === null) { gyroBase = {b: e.beta||0, g: e.gamma||0}; return; }
      var db = (e.beta||0) - gyroBase.b;
      var dg = (e.gamma||0) - gyroBase.g;
      gyroDelta.y = clamp(-db / 25, -1, 1);
      gyroDelta.x = clamp(dg / 25, -1, 1);
    }
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
        DeviceOrientationEvent.requestPermission().then(function(res){
          if (res === 'granted') { gyroOn = true; window.addEventListener('deviceorientation', onOrient); }
          else { alert('Permissão do giroscópio negada. Ative em Ajustes > Safari > Movimento.'); S.gyro=false; save(); }
        }).catch(function(){});
      } else { gyroOn = true; window.addEventListener('deviceorientation', onOrient); }
    } catch(e){}
  }
  function disableGyro(){ gyroOn=false; gyroBase=null; gyroDelta={x:0,y:0}; }

  // ---------- Presets ----------
  var PRESETS = {
    'fortnite-pro': {label:'🎯 Fortnite Pro', dzL:0.08, dzR:0.04, sens:1.25, sensADS:0.65, curve:'exponential', smoothing:0.10, hairTrigger:true, triggerDZ:0.04},
    'fortnite-zero': {label:'🏗️ Fortnite Zero Build', dzL:0.08, dzR:0.05, sens:1.15, sensADS:0.70, curve:'dynamic', smoothing:0.12, hairTrigger:false, triggerDZ:0.05},
    'fortnite-build': {label:'🧱 Fortnite Build', dzL:0.07, dzR:0.05, sens:1.10, sensADS:0.72, curve:'dynamic', smoothing:0.12, hairTrigger:false, triggerDZ:0.05},
    'gta': {label:'🚗 GTA V', dzL:0.10, dzR:0.08, sens:1.00, sensADS:0.85, curve:'linear', smoothing:0.15, hairTrigger:false, triggerDZ:0.08},
    'forza': {label:'🏎️ Forza Horizon 6', dzL:0.12, dzR:0.10, sens:0.90, sensADS:0.80, curve:'smooth', smoothing:0.35, hairTrigger:false, triggerDZ:0.06},
    'brawlhalla': {label:'⚔️ Brawlhalla', dzL:0.08, dzR:0.07, sens:1.10, sensADS:0.85, curve:'linear', smoothing:0.08, hairTrigger:false, triggerDZ:0.05},
    'gamesir': {label:'🎮 Padrão GameSir', dzL:0.08, dzR:0.06, sens:1.00, sensADS:0.75, curve:'linear', smoothing:0.10, hairTrigger:false, triggerDZ:0.05}
  };
  function applyPreset(id){
    var p = PRESETS[id]; if (!p) return;
    Object.keys(p).forEach(function(k){ if (k!=='label') S[k]=p[k]; });
    S.preset = id; save();
    var st = document.getElementById('bx-controle-status');
    if (st) st.textContent = 'Preset aplicado: ' + p.label + ' — mexe o analógico pra sentir na hora.';
  }

  // ---------- UI ----------
  function el(tag, cls, html){ var d=document.createElement(tag); if(cls) d.className=cls; if(html!==undefined) d.innerHTML=html; return d; }
  function row(label, control){
    var r=el('div','bx-control'); var l=el('label','',label); r.appendChild(l); r.appendChild(control); return r;
  }
  function slider(min,max,step,val,oninput){
    var i=el('input',''); i.type='range'; i.min=min; i.max=max; i.step=step; i.value=val; i.style.cssText='flex:1 1 110px;min-width:80px;max-width:180px;width:auto;';
    i.oninput=function(){ oninput(parseFloat(i.value)); }; return i;
  }
  function select(options, val, onchange){
    var s=el('select',''); options.forEach(function(o){ var op=el('option','',o[1]); op.value=o[0]; if(o[0]===val) op.selected=true; s.appendChild(op); });
    s.onchange=function(){ onchange(s.value); }; return s;
  }
  function sw(on, onclick){
    var d=el('div','bx-switch'+(on?' on':'')); d.onclick=function(){ d.classList.toggle('on'); onclick(d.classList.contains('on')); }; return d;
  }
  function valLabel(v){ var s=el('span',''); s.style.cssText='font-size:11px;color:#00ff88;font-weight:800;min-width:42px;text-align:right;'; s.textContent=v; return s; }

  function injectTab(){
    var panel = document.getElementById('bx-unified-panel');
    if (!panel || document.getElementById('bx-content-controle')) return false;
    var tabs = panel.querySelector('#bx-tabs'); if (!tabs) return false;
    var tab = el('div','bx-tab','CONTROLE 🎯');
    tab.onclick = function(){
      panel.querySelectorAll('.bx-tab').forEach(function(t){ t.classList.remove('active'); });
      panel.querySelectorAll('.bx-tab-content').forEach(function(c){ c.classList.remove('active'); });
      tab.classList.add('active');
      var c = panel.querySelector('#bx-content-controle'); if (c) c.classList.add('active');
    };
    tabs.appendChild(tab);

    var content = el('div','bx-tab-content'); content.id='bx-content-controle';
    var note = el('div','','<b>H4YZ1N CONTROLE</b> — estilo IA Control, <b>sem cheat</b>. Tudo aqui aplica na hora no controle físico (【entity-GameSir¦canonical_name=GameSir】 Tarantula Pro) antes do xCloud ler. Funciona em Nuvem + Remote Play. A mira assistida continua sendo a do jogo — aqui você só deixa o controle mais preciso.');
    note.style.cssText='font-size:10px;color:#aaa;padding:8px;background:#0f1a12;border:1px solid #1e3a2a;border-radius:10px;margin-bottom:8px;line-height:1.45;';
    content.appendChild(note);

    // Status + testador
    var sec = function(t){ var d=el('div','bx-section-title',t); content.appendChild(d); };
    sec('🎮 CONTROLE DETECTADO + TESTE AO VIVO');
    var status = el('div','','Detectando controle…'); status.id='bx-controle-status';
    status.style.cssText='font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;';
    content.appendChild(status);
    // --- TECLADO NO CONTROLE (IA Control) - switch + mapa ---
    sec('⌨️ TECLADO NO CONTROLE — ESTILO IA CONTROL');
    var kbRow = row('Teclado controla o CONTROLE', sw(S.kb, function(on){ S.kb=on; save(); if (on && window.H4YZ1N_LOWLAG_SET) window.H4YZ1N_LOWLAG_SET(false); status.textContent = on ? 'Teclado no CONTROLE LIGADO — fecha o painel e aperta WASD / Setas pra testar.' : 'Teclado no CONTROLE desligado — so o controle fisico vale.'; }));
    content.appendChild(kbRow);
    var kbInfo = el('div','','<b>WASD</b> = mover (stick esq) &nbsp;•&nbsp; <b>Setas / IJKL</b> = mira (stick dir) &nbsp;•&nbsp; <b>Mouse</b> = mira &nbsp;•&nbsp; <b>Espaço</b>=A &nbsp;<b>Shift/C</b>=B &nbsp;<b>R</b>=X &nbsp;<b>F</b>=Y &nbsp;<b>Q</b>=LB &nbsp;<b>E</b>=RB &nbsp;<b>G</b>=LT (mirar / ADS) &nbsp;<b>T</b>=RT (atirar)<br>Fecha o painel pra jogar — com o painel aberto o teclado e do painel, nao do jogo. O teclado passa pela MESMA deadzone, curva, sens e ADS do controle fisico.');
    kbInfo.style.cssText='font-size:10px;color:#ccc;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;line-height:1.5;';
    content.appendChild(kbInfo);
    var kbStatus = el('div','','⌨️ Teclado: parado — aperta WASD ou Setas');
    kbStatus.id='bx-controle-kb-status';
    kbStatus.style.cssText='font-size:11px;color:#00ccff;padding:8px;background:#0a1418;border:1px solid #1a3a44;border-radius:10px;margin-bottom:8px;';
    content.appendChild(kbStatus);
    var tester = el('div','');
    tester.style.cssText='display:flex;gap:10px;margin-bottom:8px;flex-wrap:wrap;';
    function stickBox(title){
      var box=el('div',''); box.style.cssText='flex:1 1 130px;min-width:0;background:#111;border:1px solid #222;border-radius:12px;padding:8px;text-align:center;';
      var t=el('div','',title); t.style.cssText='font-size:10px;color:#888;margin-bottom:6px;';
      var area=el('div',''); area.style.cssText='width:84px;height:84px;margin:0 auto;background:#1a1a1a;border-radius:50%;position:relative;border:1px solid #333;';
      var dot=el('div',''); dot.style.cssText='width:18px;height:18px;background:#00ff88;border-radius:50%;position:absolute;left:33px;top:33px;';
      area.appendChild(dot); box.appendChild(t); box.appendChild(area);
      var val=el('div','','0.00 / 0.00'); val.style.cssText='font-size:10px;color:#aaa;margin-top:6px;';
      box.appendChild(val); return {box:box, dot:dot, val:val};
    }
    var leftBox = stickBox('ESQUERDO — Movimento'); var rightBox = stickBox('DIREITO — Mira (com curva + ADS)');
    tester.appendChild(leftBox.box); tester.appendChild(rightBox.box); content.appendChild(tester);
    var btnsRow = el('div',''); btnsRow.style.cssText='display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap;';
    var btnCal = el('button','','🎯 Recalibrar centro (deixa os analógicos parados e clica)');
    btnCal.style.cssText='flex:1 1 200px;min-width:0;padding:10px;background:#00ff88;color:#000;border:none;border-radius:10px;font-weight:800;font-size:12px;cursor:pointer;';
    btnCal.onclick=function(){ lastAxes=[0,0,0,0]; gyroBase=null; status.textContent='Centro recalibrado. Se o analógico puxar sozinho, aumenta a Deadzone.'; };
    btnsRow.appendChild(btnCal); content.appendChild(btnsRow);

    sec('🕹️ DEADZONE + CURVA — O QUE MAIS MUDA A MIRA');
    var dzLVal = valLabel(S.dzL.toFixed(2));
    var dzLRow = row('Deadzone Esquerdo', slider(0,0.30,0.01,S.dzL,function(v){ S.dzL=v; save(); dzLVal.textContent=v.toFixed(2); }));
    dzLRow.appendChild(dzLVal); content.appendChild(dzLRow);
    var dzRVal = valLabel(S.dzR.toFixed(2));
    var dzRRow = row('Deadzone Direito (mira)', slider(0,0.30,0.01,S.dzR,function(v){ S.dzR=v; save(); dzRVal.textContent=v.toFixed(2); }));
    dzRRow.appendChild(dzRVal); content.appendChild(dzRRow);
    content.appendChild(row('Curva de Resposta', select([['dynamic','Dynamic — igual Fortnite'],['exponential','Exponencial — mais presa'],['linear','Linear — crua'],['precise','Precisa — fina no início'],['smooth','Suave']], S.curve, function(v){ S.curve=v; save(); })));
    var smVal = valLabel(S.smoothing.toFixed(2));
    var smRow = row('Suavização (anti-tremida)', slider(0,0.5,0.01,S.smoothing,function(v){ S.smoothing=v; save(); smVal.textContent=v.toFixed(2); }));
    smRow.appendChild(smVal); content.appendChild(smRow);

    sec('🎯 SENSIBILIDADE');
    var sensVal = valLabel(S.sens.toFixed(2)+'x');
    var sensRow = row('Sens. Normal', slider(0.3,2.5,0.05,S.sens,function(v){ S.sens=v; save(); sensVal.textContent=v.toFixed(2)+'x'; }));
    sensRow.appendChild(sensVal); content.appendChild(sensRow);
    var adsVal = valLabel(S.sensADS.toFixed(2)+'x');
    var adsRow = row('Sens. Mirando (LT / ADS)', slider(0.2,1.5,0.05,S.sensADS,function(v){ S.sensADS=v; save(); adsVal.textContent=v.toFixed(2)+'x'; }));
    adsRow.appendChild(adsVal); content.appendChild(adsRow);
    var adsNote = el('div','','Segura LT no jogo: a sens troca sozinha pra ADS. É isso que faz a mira “travar” mais sem ser cheat.');
    adsNote.style.cssText='font-size:10px;color:#888;padding:6px;'; content.appendChild(adsNote);

    sec('🔫 GATILHOS');
    content.appendChild(row('Hair-Trigger (tiro mais rápido)', sw(S.hairTrigger, function(on){ S.hairTrigger=on; save(); })));
    var trgVal = valLabel(S.triggerDZ.toFixed(2));
    var trgRow = row('Deadzone Gatilho', slider(0,0.30,0.01,S.triggerDZ,function(v){ S.triggerDZ=v; save(); trgVal.textContent=v.toFixed(2); }));
    trgRow.appendChild(trgVal); content.appendChild(trgRow);

    sec('🔄 GIROSCÓPIO (MIRA COM O CELULAR)');
    var gyroRow = row('Gyro ON (iPhone)', sw(S.gyro, function(on){
      S.gyro=on; save();
      if (on) enableGyro(); else disableGyro();
      status.textContent = on ? 'Gyro ligado — mexe o celular devagar pra mirar.' : 'Gyro desligado.';
    }));
    content.appendChild(gyroRow);
    var gyroVal = valLabel(S.gyroSens.toFixed(1)+'x');
    var gyroSensRow = row('Sens. Gyro', slider(0.2,2.5,0.1,S.gyroSens,function(v){ S.gyroSens=v; save(); gyroVal.textContent=v.toFixed(1)+'x'; }));
    gyroSensRow.appendChild(gyroVal); content.appendChild(gyroSensRow);

    sec('⚡ PRESETS — 1 CLIQUE');
    var presetGrid = el('div',''); presetGrid.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
    Object.keys(PRESETS).forEach(function(id){
      var b=el('button','',PRESETS[id].label);
      b.style.cssText='flex:1 1 42%;padding:10px 6px;background:'+(S.preset===id?'#00ff88':'#1e1e1e')+';color:'+(S.preset===id?'#000':'#eee')+';border:1px solid '+(S.preset===id?'#00ff88':'#333')+';border-radius:10px;font-weight:800;font-size:11px;cursor:pointer;';
      b.onclick=function(){ applyPreset(id); presetGrid.querySelectorAll('button').forEach(function(x){ x.style.background='#1e1e1e'; x.style.color='#eee'; x.style.borderColor='#333'; }); b.style.background='#00ff88'; b.style.color='#000'; b.style.borderColor='#00ff88'; };
      presetGrid.appendChild(b);
    });
    content.appendChild(presetGrid);

    sec('🏆 FORTNITE — DEIXA O JOGO IGUAL AO PAINEL');
    var fn = el('div','','No Fortnite, abre <b>Configurações → Controle</b> e deixa assim (a assistência é do jogo, não do script):<br>• Sens. Construção / Edição: igual à do painel<br>• Força da Assistência de Mira: <b>100%</b><br>• Deadzone analógico direito: <b>o mesmo do painel</b><br>• Vibração: OFF pra mira não tremer');
    fn.style.cssText='font-size:11px;color:#ddd;padding:8px;background:#141414;border:1px solid #222;border-radius:10px;line-height:1.5;margin-bottom:8px;';
    content.appendChild(fn);
    var btnCopy = el('button','','📋 Copiar ajustes do Fortnite');
    btnCopy.style.cssText='width:100%;padding:10px;background:#222;color:#eee;border:1px solid #333;border-radius:10px;font-weight:800;cursor:pointer;margin-bottom:8px;';
    btnCopy.onclick=function(){
      var txt='Fortnite — H4YZ1N CONTROLE | Deadzone R: '+S.dzR.toFixed(2)+' | Sens: '+S.sens.toFixed(2)+'x | ADS: '+S.sensADS.toFixed(2)+'x | Curva: '+S.curve+' | Assistencia: 100% | Vibracao: OFF';
      try { navigator.clipboard.writeText(txt).then(function(){ status.textContent='Copiado! Cola no bloco de notas / Discord.'; }); } catch(e){ prompt('Copia os ajustes:', txt); }
    };
    content.appendChild(btnCopy);

    sec('⚙️ GERAL');
    content.appendChild(row('CONTROLE ligado (aplica tuning)', sw(S.enabled, function(on){ S.enabled=on; save(); if (on && window.H4YZ1N_LOWLAG_SET) window.H4YZ1N_LOWLAG_SET(false); })));
    var btnReset = el('button','','↩ Resetar CONTROLE');
    btnReset.style.cssText='width:100%;padding:10px;background:#222;color:#eee;border:1px solid #333;border-radius:10px;font-weight:800;cursor:pointer;margin-top:4px;';
    btnReset.onclick=function(){ window.H4YZ1N_CONTROLE.reset(); alert('CONTROLE resetado. Recarrega a página pra aplicar tudo.'); };
    content.appendChild(btnReset);

    // Status para antes do status global do painel
    var st = panel.querySelector('#bx-status'); if (st) panel.insertBefore(content, st); else panel.appendChild(content);

    // Loop do testador
    setInterval(function(){
      try {
        var _p = document.getElementById('bx-unified-panel'); if (!_p || _p.style.display === 'none') return; var _tab = document.getElementById('bx-content-controle'); if (_tab && !_tab.classList.contains('active')) return; // v9.7: testador so roda com a aba CONTROLE aberta
        var gps = navigator.getGamepads ? navigator.getGamepads() : [];
        var gp = null;
        for (var i=0;i<gps.length;i++){ if (gps[i] && gps[i].connected) { gp=gps[i]; break; } }
        if (!gp) {
          if (S.kb && kbActive()){
            status.textContent='⌨️ Sem controle fisico — jogando SÓ no TECLADO (CONTROLE ativo).';
            try {
              var kax = kbAxes() || [0,0,0,0];
              place(leftBox, kax[0]||0, kax[1]||0); place(rightBox, kax[2]||0, kax[3]||0);
              var kbEl = document.getElementById('bx-controle-kb-status');
              if (kbEl) kbEl.textContent='⌨️ TECLADO ATIVO — WASD / Setas movendo o stick agora. Fecha o painel pra jogar.';
            } catch(e){}
            return;
          }
          status.textContent='Nenhum controle detectado — conecta o GameSir no iPhone ou usa o TECLADO (liga acima) e abre o jogo.'; return;
        }
        var name = gp.id || 'Controle';
        status.textContent = '✅ ' + name + ' | Preset: ' + (PRESETS[S.preset] ? PRESETS[S.preset].label : S.preset) + ' | LT = ADS (' + S.sensADS.toFixed(2) + 'x)';
        try {
          var kbEl2 = document.getElementById('bx-controle-kb-status');
          if (kbEl2){
            if (S.kb && kbActive()) kbEl2.textContent='⌨️ TECLADO ATIVO — teclado vencendo o analogico agora (WASD / Setas / Espaco). Fecha o painel pra jogar.';
            else if (S.kb) kbEl2.textContent='⌨️ Teclado: ligado, parado — aperta WASD ou Setas. Fecha o painel pra jogar.';
            else kbEl2.textContent='⌨️ Teclado: desligado.';
          }
        } catch(e){}
        var ax = gp.axes || [0,0,0,0];
        function place(box, x, y){ box.dot.style.left = (33 + x*28) + 'px'; box.dot.style.top = (33 + y*28) + 'px'; box.val.textContent = x.toFixed(2) + ' / ' + y.toFixed(2); }
        place(leftBox, ax[0]||0, ax[1]||0); place(rightBox, ax[2]||0, ax[3]||0);
      } catch(e){}
    }, 500); // v9.7: 500ms em vez de 250ms
    return true;
  }
  function boot(){
    if (document.getElementById('bx-unified-panel')) injectTab();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.H4YZ1N_BOOTWATCH(boot); // v9.7: watchdog com teto de 90s (antes rodava PARA SEMPRE)
  // Se o painel demorar, tenta de novo quando o botão aparecer
  // v9.7: boot por clique removido — o watchdog H4YZ1N_BOOTWATCH ja cobre
})();
// ==================== FIM H4YZ1N CONTROLE ====================

// ==================== H4YZ1N KEEPER — ABA NO PAINEL DO BETTER CLOUD ====================
// Segue o mesmo padrao das abas VEYRA e CONTROLE: injeta uma aba KEEPER em
// #bx-unified-panel, com o mesmo switch (.bx-switch), dentro dos limites do
// painel. NAO cria painel flutuante proprio (nada de #h4yz1n-keeper).
// Funciona com controle e teclado: o switch tem tabindex e responde a
// Enter / Espaco, e o botao ATIVAR / DESATIVAR e um <button> de verdade.
(function H4YZ1NKeeperPanel() {
  'use strict';
  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
  function row(label, control) {
    var r = el('div', 'bx-control');
    r.appendChild(el('label', '', label)); r.appendChild(control); return r;
  }
  function sw(on, onclick) {
    var d = el('div', 'bx-switch' + (on ? ' on' : ''));
    d.id = 'bx-keeper-switch';
    d.setAttribute('tabindex', '0');
    d.setAttribute('role', 'switch');
    d.setAttribute('aria-checked', on ? 'true' : 'false');
    d.setAttribute('aria-label', 'Keeper — manter aba viva');
    function toggle() {
      var isOn = !d.classList.contains('on');
      d.classList.toggle('on', isOn);
      d.setAttribute('aria-checked', isOn ? 'true' : 'false');
      onclick(isOn);
    }
    d.onclick = toggle;
    d.onkeydown = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    };
    return d;
  }
  function isOn() {
    try { return !!(window.H4YZ1N_KEEPER && window.H4YZ1N_KEEPER.isEnabled()); } catch (e) { return false; }
  }
  function injectTab() {
    var panel = document.getElementById('bx-unified-panel');
    if (!panel || document.getElementById('bx-content-keeper')) return false;
    var tabs = panel.querySelector('#bx-tabs');
    if (!tabs) return false;
    var tab = el('div', 'bx-tab', 'KEEPER ⏰');
    tab.dataset.tab = 'keeper';
    tab.onclick = function () {
      panel.querySelectorAll('.bx-tab').forEach(function (t) { t.classList.remove('active'); });
      panel.querySelectorAll('.bx-tab-content').forEach(function (c) { c.classList.remove('active'); });
      tab.classList.add('active');
      var c = panel.querySelector('#bx-content-keeper');
      if (c) c.classList.add('active');
    };
    tabs.appendChild(tab);

    var content = el('div', 'bx-tab-content');
    content.id = 'bx-content-keeper';
    var sec = function (t) { var d = el('div', 'bx-section-title', t); content.appendChild(d); };
    sec('⏰ KEEPER — MANTER ABA VIVA');
    var note = el('div', '', '<b>H4YZ1N Keeper v1.0</b> — para o Edge do Xbox One S nao suspender a aba no meio do jogo. Desligado por padrao. Quando ligado: mantem a aba como visivel, salva o estado a cada 5 segundos (10s no iOS/Xbox) e restaura a rolagem na volta, com Wake Lock e audio silencioso.');
    note.style.cssText = 'font-size:10px;color:#aaa;padding:8px;background:#0f1a12;border:1px solid #1e3a2a;border-radius:10px;margin-bottom:8px;line-height:1.45;';
    content.appendChild(note);

    var status = el('div', '', isOn() ? 'ON — tentando manter a aba viva (Wake Lock + audio silencioso)' : 'OFF — Keeper desligado');
    status.id = 'bx-keeper-status';
    status.style.cssText = 'font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;';
    content.appendChild(status);

    content.appendChild(row('Keeper — Manter aba viva', sw(isOn(), function (on) {
      try { if (window.H4YZ1N_KEEPER) window.H4YZ1N_KEEPER.setEnabled(on); } catch (e) {}
    })));

    var btn = el('button', '', isOn() ? 'DESATIVAR KEEPER' : 'ATIVAR KEEPER');
    btn.id = 'bx-keeper-btn';
    btn.style.cssText = 'width:100%;padding:10px;background:#00ff88;color:#000;border:none;border-radius:10px;font-weight:800;margin-top:4px;cursor:pointer;';
    btn.onclick = function () {
      var next = !isOn();
      try { if (window.H4YZ1N_KEEPER) window.H4YZ1N_KEEPER.setEnabled(next); } catch (e) {}
      try { if (window.H4YZ1N_KEEPER) window.H4YZ1N_KEEPER.updateStatus(); } catch (e2) {}
    };
    content.appendChild(btn);

    var info = el('div', '', 'O que faz quando ligado:<br>• Aba sempre como visivel (document.hidden = false)<br>• Bloqueia a pausa por visibilitychange / pagehide / beforeunload<br>• Salva estado a cada 5s (ultima vez viva, URL e rolagem) e restaura a rolagem<br>• Wake Lock + audio silencioso<br>Quando desligado, os intervalos param, o Wake Lock e liberado e os eventos voltam ao normal.');
    info.style.cssText = 'font-size:10px;color:#ccc;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-top:8px;line-height:1.5;';
    content.appendChild(info);

    var st = panel.querySelector('#bx-status');
    if (st) panel.insertBefore(content, st); else panel.appendChild(content);
    return true;
  }
  function boot() {
    if (document.getElementById('bx-unified-panel')) injectTab();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.H4YZ1N_BOOTWATCH(boot); // v9.7: watchdog com teto de 90s (antes rodava PARA SEMPRE)
  // v9.7: boot por clique removido — o watchdog H4YZ1N_BOOTWATCH ja cobre
})();
// ==================== FIM H4YZ1N KEEPER — ABA NO PAINEL ====================

// ==================== H4YZ1N STROKES — KEYSTROKES + CONTROLSTROKES v9.5 ====================
// Estilo Minecraft: teclas WASD / Espaco / Shift e cliques LMB / RMB acendem na
// tela quando pressionados, e botoes do controle Xbox (A B X Y, LB RB, LT RT,
// D-pad, Start / Back, sticks) acendem via Gamepad API.
// Segue o mesmo padrao da aba KEEPER: injeta uma aba STROKES em
// #bx-unified-panel, com os mesmos switches (.bx-switch), dentro dos limites
// do painel. Padrao: OFF nos dois, para nao voltar o input lag da v9.3.
// Quando o XPAD mapeia teclado para gamepad, o ControlStrokes acende o botao
// correspondente tambem, porque ele le o mesmo navigator.getGamepads() ja
// com o patch do XPAD / CONTROLE. Overlay com pointer-events none, nao
// bloqueia o jogo. Funciona com controle e teclado.
(function H4YZ1NStrokes() {
  'use strict';
  var KEY_ON = 'h4yz1n_keystrokes_enabled';
  var CTRL_ON = 'h4yz1n_controlstrokes_enabled';
  var SIZE_K = 'h4yz1n_strokes_size';
  var OP_K = 'h4yz1n_strokes_opacity';
  var POS_K = 'h4yz1n_strokes_pos';
  var XY_K = 'h4yz1n_strokes_xy';
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var keyOn = lsGet(KEY_ON, '0') === '1';
  var ctrlOn = lsGet(CTRL_ON, '0') === '1';
  var sizeVal = lsGet(SIZE_K, '1');
  if (['0.8', '1', '1.25'].indexOf(sizeVal) === -1) sizeVal = '1';
  var opacityVal = parseFloat(lsGet(OP_K, '0.85')) || 0.85;
  var posVal = lsGet(POS_K, 'bl');
  if (['bl', 'br', 'tl'].indexOf(posVal) === -1) posVal = 'bl';

  var keysDown = {};
  var mouseDown = { LMB: false, RMB: false, MMB: false };
  var clicks = [];
  var cpsEl = null;
  var ctrlLoopRunning = false;
  var lastCtrlState = '';
  var _ctrlRoot = null, _ctrlEls = null, _ctrlStatusEl = null, _ctrlLs = null, _ctrlRs = null, _ctrlFrame = 0; // v9.7: refs em cache (antes getElementById/querySelectorAll a cada frame)

  function isTypingTarget(t) {
    try {
      if (!t) return false;
      var tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
      if (t.isContentEditable) return true;
      if (t.closest && t.closest('#bx-unified-panel, #bx-toggle-btn, #bx-xpad-touch, input, textarea, select')) return true;
    } catch (e) {}
    return false;
  }

  function buildCSS() {
    if (document.getElementById('h4yz1n-strokes-style')) return;
    var s = document.createElement('style');
    s.id = 'h4yz1n-strokes-style';
    s.textContent = [
      '#h4yz1n-strokes { position:fixed; z-index:9999997; display:none; flex-direction:column; gap:8px; pointer-events:none; font-family:Inter,Segoe UI,sans-serif; color:#eee; }',
      '#h4yz1n-strokes .h4-stk-head { pointer-events:auto; cursor:move; font-size:10px; font-weight:800; color:#00ff88; background:rgba(12,12,12,0.85); border:1px solid #222; border-radius:8px; padding:4px 8px; text-align:center; touch-action:none; }',
      '#h4yz1n-strokes .h4-stk-box { background:rgba(12,12,12,0.82); border:1px solid #2a2a2a; border-radius:12px; padding:8px; }',
      '#h4yz1n-strokes .h4-stk-title { font-size:10px; font-weight:800; color:#00ccff; margin-bottom:6px; letter-spacing:0.5px; }',
      '#h4yz1n-strokes .h4-stk-row { display:flex; gap:4px; justify-content:center; margin-bottom:4px; }',
      '#h4yz1n-strokes .h4-stk-key { min-width:26px; height:26px; padding:0 6px; display:inline-flex; align-items:center; justify-content:center; background:#1e1e1e; border:1px solid #333; border-bottom:3px solid #000; border-radius:6px; font-size:11px; font-weight:800; color:#aaa; }',
      '#h4yz1n-strokes .h4-stk-key.on { background:#00ff88; border-color:#00ff88; color:#000; }',
      '#h4yz1n-strokes .h4-stk-wide { min-width:76px; }',
      '#h4yz1n-strokes .h4-stk-cps { font-size:10px; color:#aaa; align-self:center; padding-left:4px; }',
      '#h4yz1n-strokes .h4-stk-cps b { color:#00ff88; }',
      '#h4yz1n-strokes .h4-stk-diamond { display:grid; grid-template-columns:repeat(3,26px); grid-template-rows:repeat(3,26px); gap:4px; justify-content:center; margin:2px 0 6px; }',
      '#h4yz1n-strokes .h4-stk-diamond .h4-stk-key { min-width:26px; height:26px; }',
      '#h4yz1n-strokes .h4-stk-bar { display:block; width:26px; height:4px; background:#222; border-radius:2px; margin-top:2px; overflow:hidden; }',
      '#h4yz1n-strokes .h4-stk-bar i { display:block; height:100%; width:0%; background:#00ff88; }',
      '#h4yz1n-strokes .h4-stk-stick { width:34px; height:34px; background:#1e1e1e; border:1px solid #333; border-radius:50%; position:relative; display:inline-block; }',
      '#h4yz1n-strokes .h4-stk-dot { width:12px; height:12px; background:#00ccff; border-radius:50%; position:absolute; left:11px; top:11px; }',
      '#h4yz1n-strokes .h4-stk-status { font-size:10px; color:#888; text-align:center; }'
    ].join('\n');
    document.documentElement.appendChild(s);
  }

  function buildOverlay() {
    buildCSS();
    if (document.getElementById('h4yz1n-strokes')) return;
    if (!document.body) return;
    var c = document.createElement('div');
    c.id = 'h4yz1n-strokes';
    c.innerHTML =
      '<div class="h4-stk-head">⌨️ STROKES — arraste aqui p/ mover</div>' +
      '<div class="h4-stk-box" id="h4-stk-keys">' +
        '<div class="h4-stk-title">⌨️ KEYSTROKES</div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-key="KeyW">W</span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-key="KeyA">A</span><span class="h4-stk-key" data-key="KeyS">S</span><span class="h4-stk-key" data-key="KeyD">D</span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key h4-stk-wide" data-key="Space">ESPAÇO</span><span class="h4-stk-key h4-stk-wide" data-key="Shift">SHIFT</span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-key="LMB">LMB</span><span class="h4-stk-key" data-key="RMB">RMB</span><span class="h4-stk-cps">CPS <b id="h4-stk-cps">0</b></span></div>' +
      '</div>' +
      '<div class="h4-stk-box" id="h4-stk-ctrl">' +
        '<div class="h4-stk-title">🎮 CONTROLSTROKES</div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-btn="4">LB</span><span class="h4-stk-key" data-btn="5">RB</span><span class="h4-stk-key" data-btn="8">VIEW</span><span class="h4-stk-key" data-btn="9">MENU</span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-btn="6">LT<i class="h4-stk-bar"><i></i></i></span><span class="h4-stk-key" data-btn="7">RT<i class="h4-stk-bar"><i></i></i></span></div>' +
        '<div class="h4-stk-diamond"><span></span><span class="h4-stk-key" data-btn="3">Y</span><span></span><span class="h4-stk-key" data-btn="2">X</span><span class="h4-stk-key" data-btn="0">A</span><span class="h4-stk-key" data-btn="1">B</span><span></span><span></span><span></span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-btn="12">▲</span><span class="h4-stk-key" data-btn="14">◀</span><span class="h4-stk-key" data-btn="15">▶</span><span class="h4-stk-key" data-btn="13">▼</span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-key" data-btn="10">L3</span><span class="h4-stk-key" data-btn="11">R3</span><span class="h4-stk-key" data-btn="16">XBOX</span></div>' +
        '<div class="h4-stk-row"><span class="h4-stk-stick" id="h4-stk-ls"><span class="h4-stk-dot"></span></span><span class="h4-stk-stick" id="h4-stk-rs"><span class="h4-stk-dot"></span></span></div>' +
        '<div class="h4-stk-status" id="h4-stk-ctrl-status">Sem controle</div>' +
      '</div>';
    document.body.appendChild(c);
    _ctrlRoot = c; _ctrlEls = c.querySelectorAll('#h4-stk-ctrl [data-btn]'); _ctrlStatusEl = c.querySelector('#h4-stk-ctrl-status'); _ctrlLs = c.querySelector('#h4-stk-ls'); _ctrlRs = c.querySelector('#h4-stk-rs');
    cpsEl = c.querySelector('#h4-stk-cps');
    // Arrastar pelo cabecalho, salva a posicao
    var head = c.querySelector('.h4-stk-head');
    var drag = null;
    head.addEventListener('pointerdown', function (e) {
      var r = c.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      if (head.setPointerCapture) { try { head.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    head.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - drag.dx));
      var y = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - drag.dy));
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.right = 'auto'; c.style.bottom = 'auto';
    });
    head.addEventListener('pointerup', function () {
      if (!drag) return;
      drag = null;
      try { lsSet(XY_K, JSON.stringify({ x: c.style.left, y: c.style.top })); } catch (e) {}
    });
    applyLook();
  }

  function applyLook() {
    var c = document.getElementById('h4yz1n-strokes');
    if (!c) return;
    c.style.opacity = String(opacityVal);
    c.style.transform = 'scale(' + sizeVal + ')';
    c.style.transformOrigin = (posVal === 'br') ? 'bottom right' : (posVal === 'tl' ? 'top left' : 'bottom left');
    var xy = null;
    try { xy = JSON.parse(lsGet(XY_K, 'null')); } catch (e) { xy = null; }
    c.style.left = ''; c.style.top = ''; c.style.right = ''; c.style.bottom = '';
    if (xy && xy.x && xy.y) { c.style.left = xy.x; c.style.top = xy.y; }
    else if (posVal === 'br') { c.style.right = '12px'; c.style.bottom = '12px'; }
    else if (posVal === 'tl') { c.style.left = '12px'; c.style.top = '60px'; }
    else { c.style.left = '12px'; c.style.bottom = '12px'; }
    var kb = document.getElementById('h4-stk-keys');
    var ct = document.getElementById('h4-stk-ctrl');
    if (kb) kb.style.display = keyOn ? '' : 'none';
    if (ct) ct.style.display = ctrlOn ? '' : 'none';
    c.style.display = (keyOn || ctrlOn) ? 'flex' : 'none';
  }

  function updateKeys() {
    var c = document.getElementById('h4yz1n-strokes');
    if (!c || !keyOn) return;
    var map = {
      KeyW: !!keysDown.KeyW, KeyA: !!keysDown.KeyA, KeyS: !!keysDown.KeyS, KeyD: !!keysDown.KeyD,
      Space: !!(keysDown.Space || keysDown.Spacebar),
      Shift: !!(keysDown.ShiftLeft || keysDown.ShiftRight),
      LMB: !!mouseDown.LMB, RMB: !!mouseDown.RMB
    };
    var els = c.querySelectorAll('#h4-stk-keys [data-key]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-key');
      if (map[k]) els[i].classList.add('on'); else els[i].classList.remove('on');
    }
    var now = Date.now();
    while (clicks.length && now - clicks[0] > 1000) clicks.shift();
    if (cpsEl) { var v = String(clicks.length); if (cpsEl.textContent !== v) cpsEl.textContent = v; }
  }

  function ctrlLoop() {
    if (!ctrlOn) { ctrlLoopRunning = false; return; }
    ctrlLoopRunning = true;
    _ctrlFrame++; if (_ctrlFrame % 2 === 0) { requestAnimationFrame(ctrlLoop); return; } // v9.7: 30Hz em vez de 60Hz
    try {
      var gp = (window.H4YZ1N_GP ? window.H4YZ1N_GP.get() : null); // v9.7: gamepad compartilhado e cacheado
      var c = _ctrlRoot || document.getElementById('h4yz1n-strokes');
      if (c) {
        var state = '';
        if (gp) {
          for (var b = 0; b < 18; b++) state += (gp.buttons && gp.buttons[b] && gp.buttons[b].pressed) ? '1' : '0';
          var ax = gp.axes || [];
          for (var a = 0; a < 4; a++) state += '|' + (ax[a] ? ax[a].toFixed(1) : '0');
        } else { state = 'none'; }
        if (state !== lastCtrlState) {
          lastCtrlState = state;
          var els = _ctrlEls || c.querySelectorAll('#h4-stk-ctrl [data-btn]');
          for (var j = 0; j < els.length; j++) {
            var idx = parseInt(els[j].getAttribute('data-btn'), 10);
            var pressed = !!(gp && gp.buttons && gp.buttons[idx] && gp.buttons[idx].pressed);
            if (pressed) els[j].classList.add('on'); else els[j].classList.remove('on');
            var bar = els[j].querySelector('.h4-stk-bar i');
            if (bar) bar.style.width = (gp && gp.buttons && gp.buttons[idx]) ? Math.round((gp.buttons[idx].value || 0) * 100) + '%' : '0%';
          }
          var st = _ctrlStatusEl || document.getElementById('h4-stk-ctrl-status');
          if (st) st.textContent = gp ? ('Controle: ' + String(gp.id || '').slice(0, 28)) : 'Sem controle';
          var ax2 = (gp && gp.axes) || [0, 0, 0, 0];
          var ls = _ctrlLs;
          var rs = _ctrlRs;
          if (ls) { var d1 = ls.querySelector('.h4-stk-dot'); if (d1) { d1.style.left = (11 + (ax2[0] || 0) * 10) + 'px'; d1.style.top = (11 + (ax2[1] || 0) * 10) + 'px'; } }
          if (rs) { var d2 = rs.querySelector('.h4-stk-dot'); if (d2) { d2.style.left = (11 + (ax2[2] || 0) * 10) + 'px'; d2.style.top = (11 + (ax2[3] || 0) * 10) + 'px'; } }
        }
      }
    } catch (e) {}
    requestAnimationFrame(ctrlLoop);
  }
  function ctrlStart() { if (ctrlOn && !ctrlLoopRunning) requestAnimationFrame(ctrlLoop); }

  function setKey(on) {
    keyOn = !!on; lsSet(KEY_ON, keyOn ? '1' : '0');
    if (!keyOn) { keysDown = {}; mouseDown = { LMB: false, RMB: false, MMB: false }; clicks = []; }
    buildOverlay(); applyLook(); updateKeys(); updatePanelStatus();
  }
  function setCtrl(on) {
    ctrlOn = !!on; lsSet(CTRL_ON, ctrlOn ? '1' : '0');
    lastCtrlState = '';
    buildOverlay(); applyLook();
    if (ctrlOn) ctrlStart();
    updatePanelStatus();
  }
  window.H4YZ1N_STROKES = {
    isKeyOn: function () { return keyOn; },
    isCtrlOn: function () { return ctrlOn; },
    setKey: setKey, setCtrl: setCtrl,
    setSize: function (v) { sizeVal = v; lsSet(SIZE_K, v); applyLook(); },
    setOpacity: function (v) { opacityVal = v; lsSet(OP_K, String(v)); applyLook(); },
    setPos: function (v) { posVal = v; lsSet(POS_K, v); try { localStorage.removeItem(XY_K); } catch (e) {} applyLook(); },
    updateStatus: updatePanelStatus
  };

  function updatePanelStatus() {
    try {
      var s = document.getElementById('bx-strokes-status');
      if (s) s.textContent = 'KeyStrokes: ' + (keyOn ? 'ON' : 'OFF') + ' • ControlStrokes: ' + (ctrlOn ? 'ON' : 'OFF') + ' — desligado por padrao, para nao pesar no input.';
    } catch (e) {}
  }

  // Teclado e mouse: so atualiza o overlay, nunca bloqueia a tecla.
  // Sem polling por frame quando desligado.
  window.addEventListener('keydown', function (e) {
    if (!keyOn || !e.code) return;
    if (isTypingTarget(e.target)) return;
    keysDown[e.code] = true; updateKeys();
  }, true);
  window.addEventListener('keyup', function (e) {
    if (!keyOn || !e.code) return;
    delete keysDown[e.code]; updateKeys();
  }, true);
  window.addEventListener('blur', function () { keysDown = {}; mouseDown = { LMB: false, RMB: false, MMB: false }; updateKeys(); });
  document.addEventListener('mousedown', function (e) {
    if (!keyOn) return;
    if (isTypingTarget(e.target)) return;
    if (e.button === 0) { mouseDown.LMB = true; clicks.push(Date.now()); }
    if (e.button === 2) { mouseDown.RMB = true; }
    if (e.button === 1) { mouseDown.MMB = true; }
    updateKeys();
  }, true);
  window.addEventListener('mouseup', function (e) {
    if (!keyOn) return;
    if (e.button === 0) mouseDown.LMB = false;
    if (e.button === 2) mouseDown.RMB = false;
    if (e.button === 1) mouseDown.MMB = false;
    updateKeys();
  }, true);

  // ---------- Aba STROKES no painel (mesmo padrao da aba KEEPER) ----------
  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
  function row(label, control) { var r = el('div', 'bx-control'); r.appendChild(el('label', '', label)); r.appendChild(control); return r; }
  function sw(on, onclick, label) {
    var d = el('div', 'bx-switch' + (on ? ' on' : ''));
    d.setAttribute('tabindex', '0'); d.setAttribute('role', 'switch');
    d.setAttribute('aria-checked', on ? 'true' : 'false'); d.setAttribute('aria-label', label);
    function toggle() {
      var isOn = !d.classList.contains('on');
      d.classList.toggle('on', isOn);
      d.setAttribute('aria-checked', isOn ? 'true' : 'false');
      onclick(isOn);
    }
    d.onclick = toggle;
    d.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    return d;
  }
  function injectTab() {
    var panel = document.getElementById('bx-unified-panel');
    if (!panel || document.getElementById('bx-content-strokes')) return false;
    var tabs = panel.querySelector('#bx-tabs');
    if (!tabs) return false;
    var tab = el('div', 'bx-tab', 'STROKES ⌨️');
    tab.dataset.tab = 'strokes';
    tab.onclick = function () {
      panel.querySelectorAll('.bx-tab').forEach(function (t) { t.classList.remove('active'); });
      panel.querySelectorAll('.bx-tab-content').forEach(function (c) { c.classList.remove('active'); });
      tab.classList.add('active');
      var c = panel.querySelector('#bx-content-strokes');
      if (c) c.classList.add('active');
    };
    tabs.appendChild(tab);
    var content = el('div', 'bx-tab-content');
    content.id = 'bx-content-strokes';
    var sec = function (t) { content.appendChild(el('div', 'bx-section-title', t)); };
    sec('⌨️ STROKES — TECLAS E CONTROLE NA TELA');
    var note = el('div', '', '<b>Estilo Minecraft:</b> as teclas WASD, Espaço, Shift e os cliques LMB / RMB acendem quando você aperta. No controle, A B X Y, LB RB, LT RT, D-pad, Start / Back e os sticks acendem na hora. Quando o XPAD mapeia teclado para controle, o botão do controle acende junto.');
    note.style.cssText = 'font-size:10px;color:#aaa;padding:8px;background:#0f1a12;border:1px solid #1e3a2a;border-radius:10px;margin-bottom:8px;line-height:1.45;';
    content.appendChild(note);
    var status = el('div', '', '');
    status.id = 'bx-strokes-status';
    status.style.cssText = 'font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;';
    content.appendChild(status);
    content.appendChild(row('KeyStrokes — teclas na tela', sw(keyOn, function (on) { setKey(on); }, 'KeyStrokes')));
    content.appendChild(row('ControlStrokes — controle na tela', sw(ctrlOn, function (on) { setCtrl(on); }, 'ControlStrokes')));
    var sizeSel = el('select', '', '<option value="0.8">Pequeno</option><option value="1">Médio</option><option value="1.25">Grande</option>');
    sizeSel.value = sizeVal;
    sizeSel.onchange = function () { window.H4YZ1N_STROKES.setSize(sizeSel.value); };
    content.appendChild(row('Tamanho do overlay', sizeSel));
    var opInput = el('input', '', '');
    opInput.type = 'range'; opInput.min = '0.3'; opInput.max = '1'; opInput.step = '0.05'; opInput.value = String(opacityVal);
    opInput.oninput = function () { window.H4YZ1N_STROKES.setOpacity(parseFloat(opInput.value)); };
    content.appendChild(row('Opacidade', opInput));
    var posSel = el('select', '', '<option value="bl">Embaixo à esquerda</option><option value="br">Embaixo à direita</option><option value="tl">Em cima à esquerda</option>');
    posSel.value = posVal;
    posSel.onchange = function () { window.H4YZ1N_STROKES.setPos(posSel.value); };
    content.appendChild(row('Posição', posSel));
    var info = el('div', '', 'Desligado por padrão, para não pesar no input. O overlay não bloqueia o jogo (toque passa direto) e dá para arrastar pelo cabeçalho ⌨️ STROKES. CPS é quantos cliques com o botão esquerdo por segundo.');
    info.style.cssText = 'font-size:10px;color:#ccc;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-top:8px;line-height:1.5;';
    content.appendChild(info);
    var st = panel.querySelector('#bx-status');
    if (st) panel.insertBefore(content, st); else panel.appendChild(content);
    updatePanelStatus();
    return true;
  }
  function boot() {
    buildOverlay();
    if (document.getElementById('bx-unified-panel')) injectTab();
    if (ctrlOn) ctrlStart();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.H4YZ1N_BOOTWATCH(boot); // v9.7: watchdog com teto de 90s (antes rodava PARA SEMPRE)
  // v9.7: boot por clique removido — o watchdog H4YZ1N_BOOTWATCH ja cobre
})();
// ==================== FIM H4YZ1N STROKES ====================

// ==================== H4YZ1N TOP10 — 10 RECURSOS v9.6 (HUD RTC v9.8) ====================
// v9.8: HUD (recurso 3) mostra BTR/PL/Ping REAIS via RTC getStats() quando o HUD
// do Better Cloud nao esta presente; sem dados validos continua "—" (nunca inventa
// numero). Coleta dentro do intervalo que o HUD ja tinha (2s PC / 3s iOS-Xbox),
// so com o HUD ligado, reaproveitando as PCs rastreadas pelo FIX PL.
// 1 Perfis por jogo | 2 Replay instantaneo | 3 HUD Ping/FPS/BTR/PL + grafico
// 4 Botoes de toque | 5 Abrir painel pelo controle | 6 Limite de FPS
// 7 Backup da config | 8 Bateria do controle | 9 Teste de servidor/regiao
// 10 Macros. Tudo OFF por padrao, cada um atras do seu toggle, salvo em
// localStorage. Um unico loop de gamepad compartilhado (rAF) so roda quando
// algum recurso que precisa dele esta ligado. Nao remove nada da v9.5.
(function H4YZ1NTop10() {
  'use strict';
  var P = 'h4yz1n_top10_';
  function lsGet(k, d) { try { var v = localStorage.getItem(P + k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(P + k, v); } catch (e) {} }
  function lsGetRaw(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
  function row(label, control) { var r = el('div', 'bx-control'); r.appendChild(el('label', '', label)); r.appendChild(control); return r; }
  function sw(on, onclick, label) {
    var d = el('div', 'bx-switch' + (on ? ' on' : ''));
    d.setAttribute('tabindex', '0'); d.setAttribute('role', 'switch');
    d.setAttribute('aria-checked', on ? 'true' : 'false'); d.setAttribute('aria-label', label || '');
    function toggle() { var isOn = !d.classList.contains('on'); d.classList.toggle('on', isOn); d.setAttribute('aria-checked', isOn ? 'true' : 'false'); onclick(isOn); }
    d.onclick = toggle;
    d.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    return d;
  }
  function statusEl(id, txt) { var d = el('div', '', txt || ''); d.id = id; d.style.cssText = 'font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;'; return d; }
  function setStatus(id, txt) { try { var d = document.getElementById(id); if (d) d.textContent = txt; } catch (e) {} }
  function findStream() {
    var best = null, bestArea = 0;
    try {
      document.querySelectorAll('video').forEach(function (v) { if (v.closest && v.closest('#bx-unified-panel, #bx-toggle-btn')) return; var a = (v.clientWidth || 0) * (v.clientHeight || 0); if (a > bestArea && v.clientWidth >= 320) { bestArea = a; best = v; } });
      document.querySelectorAll('canvas').forEach(function (c) { if (c.id === 'bx-veyra-canvas') return; if (c.closest && c.closest('#bx-unified-panel, #bx-toggle-btn')) return; var w = c.clientWidth || c.width || 0, h = c.clientHeight || c.height || 0, a = w * h; if (a > bestArea && w >= 640 && h >= 360) { bestArea = a; best = c; } });
    } catch (e) {}
    return best;
  }
  function firstPad() { try { var ps = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < ps.length; i++) if (ps[i] && ps[i].connected) return ps[i]; } catch (e) {} return null; }
  function keyEv(type, code, key) { try { document.dispatchEvent(new KeyboardEvent(type, { code: code, key: key || code, bubbles: true, cancelable: true })); } catch (e) {} }

  // ---------- Estado ----------
  var S = {
    profiles: lsGet('profiles', '0') === '1',
    profile: lsGet('profile', 'padrao'),
    replay: lsGet('replay', '0') === '1',
    hud: lsGet('hud', '0') === '1',
    touch: lsGet('touch', '0') === '1',
    panelCombo: lsGet('panelcombo', '0') === '1',
    fpsCap: lsGet('fpscap', '0'),
    backup: true,
    battery: lsGet('battery', '0') === '1',
    server: lsGet('server', '0') === '1',
    macros: lsGet('macros', '0') === '1'
  };
  if (['0', '30', '60'].indexOf(S.fpsCap) === -1) S.fpsCap = '0';

  // ---------- 1. Perfis por jogo ----------
  var PROFILES = {
    padrao: { label: 'Padrão', sens: 1.0, btr: 'livre', veyra: false, strokes: false },
    gta: { label: 'GTA V', sens: 1.0, btr: 'livre', veyra: false, strokes: false },
    forza: { label: 'Forza Horizon 6', sens: 0.9, btr: 'livre', veyra: true, strokes: true },
    cod: { label: 'COD', sens: 1.2, btr: '5mb', veyra: false, strokes: true }
  };
  var _gameHay = '', _gameHayAt = 0, _gameUrl = '';
  function detectGame() {
    try {
      var now0 = Date.now();
      // v9.7: innerText forca reflow da pagina inteira; antes rodava a cada 5s. Agora so rele a cada 30s ou quando a URL muda.
      if (now0 - _gameHayAt > 30000 || location.href !== _gameUrl) { _gameHayAt = now0; _gameUrl = location.href; _gameHay = ((document.title || '') + ' ' + (location.href || '') + ' ' + (document.body ? document.body.innerText.slice(0, 4000) : '')).toLowerCase(); }
      var hay = _gameHay;
      if (hay.indexOf('grand theft auto') !== -1 || hay.indexOf('gta v') !== -1) return 'gta';
      if (hay.indexOf('forza') !== -1) return 'forza';
      if (hay.indexOf('call of duty') !== -1 || hay.indexOf('cod ') !== -1) return 'cod';
    } catch (e) {}
    return 'padrao';
  }
  function applyProfile(key, silent) {
    var pr = PROFILES[key] || PROFILES.padrao;
    S.profile = key; lsSet('profile', key);
    // v9.7: perfil nao liga Veyra/STROKES por cima do BAIXO LAG (bug: o perfil Forza ligava o Veyra mesmo com BAIXO LAG ON)
    var _ll = false; try { _ll = !!(window.H4YZ1N_LOWLAG && window.H4YZ1N_LOWLAG.isOn()); } catch (e) {}
    try { if (window.BX_VEYRA) window.BX_VEYRA.set('enabled', _ll ? false : !!pr.veyra); } catch (e) {}
    try { if (window.H4YZ1N_STROKES) { window.H4YZ1N_STROKES.setKey ? window.H4YZ1N_STROKES.setKey(_ll ? false : !!pr.strokes) : null; } } catch (e) {}
    try {
      var sens = document.getElementById('xpad-sens'); if (sens) { sens.value = String(pr.sens); sens.dispatchEvent(new Event('input', { bubbles: true })); }
      var btr = document.getElementById('sw-bitrate');
      if (btr) { var destravado = btr.classList.contains('on'); var want = (pr.btr === 'livre'); if (destravado !== want) btr.click(); }
    } catch (e) {}
    lsSet('sens', String(pr.sens));
    setStatus('bx-top10-profile-status', 'Perfil ativo: ' + pr.label + ' — sens ' + pr.sens + 'x, BTR ' + pr.btr + ', Veyra ' + (pr.veyra ? 'ON' : 'OFF') + ', STROKES ' + (pr.strokes ? 'ON' : 'OFF'));
    if (!silent) { try { console.log('[H4YZ1N TOP10] perfil', key); } catch (e) {} }
  }
  var profileTimer = null;
  function profilesStart() { if (profileTimer) return; profileTimer = setInterval(function () { if (!S.profiles) return; var g = detectGame(); if (g !== S.profile) applyProfile(g); }, (window.H4YZ1N_PLATFORM ? window.H4YZ1N_PLATFORM.detectMs : 5000)); } // v9.7: 10s no iOS/Xbox
  function profilesStop() { if (profileTimer) { clearInterval(profileTimer); profileTimer = null; } }

  // ---------- 2. Replay instantaneo (ultimos 30s) ----------
  var rep = { rec: null, chunks: [], timer: null, on: false };
  function repDownload() {
    try {
      if (!rep.chunks.length) { setStatus('bx-top10-replay-status', 'Replay: sem clip ainda — jogue uns segundos com ele ligado.'); return; }
      var blob = new Blob(rep.chunks.slice(-30), { type: 'video/webm' });
      var _href = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = _href; a.download = 'h4yz1n-replay-' + Date.now() + '.webm'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ try { URL.revokeObjectURL(_href); } catch (e) {} }, 60000); // v9.7: blob URL nunca era revogada
      setStatus('bx-top10-replay-status', 'Replay: clip dos últimos 30s salvo.');
    } catch (e) { setStatus('bx-top10-replay-status', 'Replay: não foi possível salvar (' + (e && e.message ? e.message : 'erro') + ').'); }
  }
  function repStart() {
    try {
      var src = findStream(); if (!src || !src.captureStream) { setStatus('bx-top10-replay-status', 'Replay: este navegador/modo não deixa capturar o stream.'); return; }
      rep.chunks = [];
      var _rm2 = '';
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported) { if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) _rm2 = 'video/webm;codecs=vp9'; else if (MediaRecorder.isTypeSupported('video/mp4')) _rm2 = 'video/mp4'; } } catch (e) {}
      rep.rec = _rm2 ? new MediaRecorder(src.captureStream(30), { mimeType: _rm2 }) : new MediaRecorder(src.captureStream(30)); // v9.7: Safari nao tem vp9
      rep.rec.ondataavailable = function (e) { if (e.data && e.data.size) { rep.chunks.push(e.data); if (rep.chunks.length > 40) rep.chunks.shift(); } };
      rep.rec.onstop = function () {};
      rep.rec.start(1000);
      rep.on = true;
      setStatus('bx-top10-replay-status', 'Replay: gravando em buffer (últimos 30s). Aperte SALVAR CLIP ou LB+RB no controle.');
    } catch (e) { setStatus('bx-top10-replay-status', 'Replay: não suportado aqui (' + (e && e.message ? e.message : 'erro') + ').'); }
  }
  function repStop() { try { if (rep.rec && rep.rec.state !== 'inactive') rep.rec.stop(); } catch (e) {} rep.rec = null; rep.on = false; setStatus('bx-top10-replay-status', 'Replay: desligado.'); }

  // ---------- 3. HUD Ping/FPS/BTR/PL + grafico ----------
  var hud = { el: null, cv: null, fps: 0, frames: 0, last: 0, hist: [], timer: null, raf: 0 };
  var _hudStatCache = null, _hudStatCacheAt = 0;
  function hudReadStat(name) {
    // v9.7: antes varria TODOS os span/div/td da pagina a cada 2s; agora procura 1x e guarda os nos, so re-procurando a cada 30s.
    try {
      var now = Date.now();
      if (!_hudStatCache || now - _hudStatCacheAt > 30000) {
        _hudStatCache = {}; _hudStatCacheAt = now;
        var nodes = document.querySelectorAll('span, div, td');
        for (var i = 0; i < nodes.length; i++) {
          var tt = (nodes[i].textContent || '').toLowerCase();
          if (tt.indexOf('ping') === 0) _hudStatCache.ping = nodes[i];
          else if (tt.indexOf('bitrate') === 0) _hudStatCache.bitrate = nodes[i];
          else if (tt.indexOf('packets') === 0) _hudStatCache.packets = nodes[i];
        }
      }
      var nn = _hudStatCache[name.toLowerCase()];
      if (nn) { var m = (nn.textContent || '').match(/([\d.,]+)/); if (m) return m[1]; }
    } catch (e) {}
    return '—';
  }
  // ---------- v9.8: BTR/PL/Ping REAIS via RTC getStats() ----------
  // Antes o HUD lia Ping/BTR/PL do HUD do Better Cloud e mostrava "—" quando
  // ele nao estava presente. Agora, quando nao ha valor do Better Cloud, usa
  // getStats() das RTCPeerConnections JA EXISTENTES (rastreadas pelo FIX PL
  // via window.H4YZ1N_FIX_PL.getPCs(), sem criar PeerConnection nova).
  // BTR = delta de bytesReceived do inbound-rtp de video / tempo (Mb/s).
  // PL = packetsLost / (packetsLost + packetsReceived) (%).
  // Ping = currentRoundTripTime do candidate-pair ativo (ms).
  // Sem dados validos, continua "—": nunca inventa numero. So roda dentro
  // do hudDraw (intervalo que o HUD ja tinha, 2s PC / 3s iOS-Xbox) e so com
  // o HUD ligado — sem loop proprio e sem nada quando o HUD esta desligado.
  var rtc = { btr: null, pl: null, ping: null, lastBytes: -1, lastAt: 0, busy: false };
  function rtcCollect() {
    if (rtc.busy) return;
    var pcs = [];
    try { if (window.H4YZ1N_FIX_PL && window.H4YZ1N_FIX_PL.getPCs) pcs = window.H4YZ1N_FIX_PL.getPCs() || []; } catch (e) {}
    if (!pcs.length) return;
    rtc.busy = true;
    var pending = pcs.length, done = false;
    var bestBytes = -1, bestLost = 0, bestRecv = 0, bestRtt = null;
    function finish() {
      if (done) return; done = true; rtc.busy = false;
      var tNow = Date.now();
      if (bestBytes >= 0) {
        if (rtc.lastBytes >= 0 && tNow > rtc.lastAt) {
          var dBytes = bestBytes - rtc.lastBytes, dT = (tNow - rtc.lastAt) / 1000;
          if (dBytes >= 0 && dT > 0) rtc.btr = (dBytes * 8 / dT / 1e6).toFixed(1) + ' Mb/s';
        }
        rtc.lastBytes = bestBytes; rtc.lastAt = tNow;
      }
      if (bestRecv + bestLost > 0) rtc.pl = ((bestLost / (bestRecv + bestLost)) * 100).toFixed(1) + '%';
      if (bestRtt !== null && bestRtt > 0) rtc.ping = Math.round(bestRtt * 1000) + ' ms';
    }
    pcs.forEach(function (pc) {
      var pr = null;
      try { pr = pc.getStats ? pc.getStats() : null; } catch (e) { pr = null; }
      if (!pr || !pr.then) { if (--pending === 0) finish(); return; }
      pr.then(function (rep) {
        try {
          rep.forEach(function (r) {
            if (!r) return;
            if (r.type === 'inbound-rtp' && (r.kind === 'video' || r.mediaType === 'video')) {
              var b = (typeof r.bytesReceived === 'number') ? r.bytesReceived : -1;
              if (b > bestBytes) { bestBytes = b; bestLost = r.packetsLost || 0; bestRecv = r.packetsReceived || 0; }
            } else if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded' && typeof r.currentRoundTripTime === 'number') {
              if (bestRtt === null || r.currentRoundTripTime < bestRtt) bestRtt = r.currentRoundTripTime;
            }
          });
        } catch (e) {}
        if (--pending === 0) finish();
      }, function () { if (--pending === 0) finish(); });
    });
  }
  function hudBuild() {
    if (document.getElementById('h4yz1n-top10-hud')) return;
    var d = el('div', '', ''); d.id = 'h4yz1n-top10-hud';
    d.style.cssText = 'position:fixed;top:12px;left:12px;z-index:9999996;background:rgba(12,12,12,0.85);border:1px solid #00ff88;border-radius:10px;padding:8px 10px;font:11px Inter,Segoe UI,sans-serif;color:#eee;pointer-events:none;display:none;';
    d.innerHTML = '<b style="color:#00ff88">H4YZ1N HUD</b><br><span id="h4-hud-line">Ping — | FPS — | BTR — | PL —</span><br><canvas id="h4-hud-cv" width="180" height="36" style="margin-top:4px;background:#111;border-radius:6px"></canvas>';
    document.body.appendChild(d); hud.el = d;
  }
  function hudTick() {
    if (!S.hud) return;
    var now = performance.now();
    if (hud.last) { var dt = (now - hud.last) / 1000; if (dt >= 1) { hud.fps = Math.round(hud.frames / dt); hud.frames = 0; hud.last = now; } } else hud.last = now;
    hud.frames++;
    hud.raf = requestAnimationFrame(hudTick);
  }
  function hudDraw() {
    if (!hud.el || !S.hud) return;
    rtcCollect(); // v9.8: BTR/PL/Ping reais via getStats(); sem dados, continua "—"
    var _ping = hudReadStat('ping'); if (_ping === '—' && rtc.ping) _ping = rtc.ping;
    var _btr = hudReadStat('bitrate'); if (_btr === '—' && rtc.btr) _btr = rtc.btr;
    var _pl = hudReadStat('packets'); if (_pl === '—' && rtc.pl) _pl = rtc.pl;
    var line = document.getElementById('h4-hud-line');
    if (line) line.textContent = 'Ping ' + _ping + ' | FPS ' + (hud.fps || '—') + ' | BTR ' + _btr + ' | PL ' + _pl + ' — FPS medido aqui; Ping/BTR/PL via HUD do Better Cloud ou RTC.';
    hud.hist.push(hud.fps || 0); if (hud.hist.length > 60) hud.hist.shift();
    var cv = document.getElementById('h4-hud-cv');
    if (cv) { var c = cv.getContext('2d'); c.clearRect(0, 0, 180, 36); c.strokeStyle = '#00ff88'; c.beginPath(); hud.hist.forEach(function (v, i) { var x = i * 3, y = 34 - Math.min(30, v / 2); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke(); }
  }
  function hudStart() { hudBuild(); if (hud.el) hud.el.style.display = 'block'; if (!hud.raf) hud.raf = requestAnimationFrame(hudTick); if (!hud.timer) hud.timer = setInterval(hudDraw, (window.H4YZ1N_PLATFORM ? window.H4YZ1N_PLATFORM.hudMs : 2000)); } // v9.7: 3s no iOS/Xbox
  function hudStop() { if (hud.el) hud.el.style.display = 'none'; if (hud.timer) { clearInterval(hud.timer); hud.timer = null; } if (hud.raf) { cancelAnimationFrame(hud.raf); hud.raf = 0; } }

  // ---------- 4. Botoes de toque ----------
  var touch = { el: null };
  function touchBuild() {
    if (document.getElementById('h4yz1n-top10-touch')) return;
    var d = el('div', '', ''); d.id = 'h4yz1n-top10-touch';
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999995;display:none;justify-content:space-between;align-items:flex-end;padding:10px 12px calc(10px + env(safe-area-inset-bottom));pointer-events:none;font-family:Inter,Segoe UI,sans-serif;';
    d.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(3,54px);gap:6px;pointer-events:auto;">' +
      '<span></span><button data-k="KeyW" style="width:54px;height:54px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">▲</button><span></span>' +
      '<button data-k="KeyA" style="width:54px;height:54px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">◀</button>' +
      '<button data-k="KeyS" style="width:54px;height:54px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">▼</button>' +
      '<button data-k="KeyD" style="width:54px;height:54px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">▶</button></div>' +
      '<div style="display:flex;gap:6px;pointer-events:auto;flex-wrap:wrap;justify-content:flex-end;max-width:220px;">' +
      '<button data-k="Space" style="padding:12px;border-radius:26px;border:2px solid rgba(255,255,255,.4);background:rgba(0,255,136,.7);color:#000;font-weight:900">PULAR</button>' +
      '<button data-k="ShiftLeft" style="padding:12px;border-radius:26px;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">MIRAR</button>' +
      '<button data-k="KeyE" style="padding:12px;border-radius:26px;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">AÇÃO</button>' +
      '<button data-k="KeyF" style="padding:12px;border-radius:26px;border:2px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;font-weight:900">USAR</button></div>';
    document.body.appendChild(d); touch.el = d;
    d.querySelectorAll('button').forEach(function (b) {
      var code = b.getAttribute('data-k');
      function dn(e) { try { e.preventDefault(); } catch (x) {} keyEv('keydown', code); }
      function up(e) { try { e.preventDefault(); } catch (x) {} keyEv('keyup', code); }
      b.addEventListener('touchstart', dn, { passive: false }); b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
      b.addEventListener('mousedown', dn); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
    });
    // Arrastar: toca e arrasta o bloco todo pela borda inferior
    var sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    d.addEventListener('touchstart', function (e) { if (e.target === d) { drag = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  }
  function touchStart() { touchBuild(); if (touch.el) touch.el.style.display = 'flex'; }
  function touchStop() { if (touch.el) touch.el.style.display = 'none'; }

  // ---------- 5/8/10 + 2 (atalho) — loop unico de gamepad ----------
  var gp = { running: false, prev: [], comboAt: 0, replayAt: 0, macroAt: 0, lastBatt: 0, lastTick: 0 };
  var macros = { rec: false, cur: [], slots: {} };
  try { macros.slots = JSON.parse(lsGet('macros_data', '{}') || '{}'); } catch (e) { macros.slots = {}; }
  function macroSave() { lsSet('macros_data', JSON.stringify(macros.slots)); }
  function macroRun(slot) {
    var steps = macros.slots[slot]; if (!steps || !steps.length) { setStatus('bx-top10-macro-status', 'Macro ' + slot + ': vazia — grave primeiro.'); return; }
    setStatus('bx-top10-macro-status', 'Macro ' + slot + ': executando ' + steps.length + ' passos.');
    var i = 0;
    function next() {
      if (i >= steps.length) { setStatus('bx-top10-macro-status', 'Macro ' + slot + ': pronta.'); return; }
      var s = steps[i++]; keyEv('keydown', s.code); setTimeout(function () { keyEv('keyup', s.code); }, 90);
      setTimeout(next, Math.max(60, s.delay || 150));
    }
    next();
  }
  function gpLoop() {
    if (!gp.running) return;
    var _t0 = Date.now(); if (_t0 - (gp.lastTick || 0) < 100) { if (gp.running) requestAnimationFrame(gpLoop); return; } gp.lastTick = _t0; // v9.7: combos so precisam de 10Hz, nao de 60Hz
    var pad = (window.H4YZ1N_GP ? window.H4YZ1N_GP.get() : firstPad()); // v9.7: gamepad compartilhado e cacheado
    if (pad) {
      var b = pad.buttons || [];
      function pressed(i) { return !!(b[i] && b[i].pressed); }
      var now = Date.now();
      // 5. Guide(16)+Start(9) ou View(8)+Menu(9) abre/fecha o painel
      if (S.panelCombo && ((pressed(16) && pressed(9)) || (pressed(8) && pressed(9)))) {
        if (now - gp.comboAt > 800) { gp.comboAt = now; var p = document.getElementById('bx-unified-panel'); if (p) p.style.display = (p.style.display === 'none') ? '' : 'none'; var t = document.getElementById('bx-toggle-btn'); if (t) t.style.display = (p && p.style.display === 'none') ? 'block' : 'none'; }
      }
      // 2. LB(4)+RB(5) salva o clip do replay
      if (S.replay && pressed(4) && pressed(5)) { if (now - gp.replayAt > 1500) { gp.replayAt = now; repDownload(); } }
      // 10. View(8)+A(0) executa a macro 1
      if (S.macros && pressed(8) && pressed(0)) { if (now - gp.macroAt > 1500) { gp.macroAt = now; macroRun('1'); } }
      // 8. Bateria (le a cada 5s)
      if (S.battery && now - gp.lastBatt > 5000) {
        gp.lastBatt = now;
        var txt = 'Bateria do controle: indisponível nesta API — o navegador não devolve o nível do controle.';
        try {
          if (pad.battery !== undefined && pad.battery !== null) txt = 'Bateria do controle: ' + Math.round(pad.battery * 100) + '%';
          else if (pad.id) txt = 'Bateria do controle: indisponível (' + pad.id.slice(0, 40) + ') — API não devolve nível.';
        } catch (e) {}
        setStatus('bx-top10-battery-status', txt);
        if (typeof pad.battery === 'number' && pad.battery < 0.2) setStatus('bx-top10-battery-status', 'Bateria do controle BAIXA: ' + Math.round(pad.battery * 100) + '% — carregue antes da partida.');
      }
    }
    if (gp.running) requestAnimationFrame(gpLoop);
  }
  function gpNeed() { return S.panelCombo || S.replay || S.macros || S.battery; }
  function gpStart() { if (!gp.running && gpNeed()) { gp.running = true; requestAnimationFrame(gpLoop); } }
  function gpStop() { if (!gpNeed()) gp.running = false; }

  // ---------- 6. Limite de FPS ----------
  function applyFpsCap() {
    try {
      var sel = document.getElementById('rhi-fps');
      if (sel) { sel.value = S.fpsCap === '0' ? 'auto' : S.fpsCap; var btn = document.getElementById('btn-apply-rhi'); if (btn && S.fpsCap !== '0') btn.click(); setStatus('bx-top10-fps-status', S.fpsCap === '0' ? 'Limite de FPS: desligado.' : 'Limite de FPS: ' + S.fpsCap + ' FPS (aplicado via RHI).'); }
      else setStatus('bx-top10-fps-status', 'Limite de FPS: RHI não está aberto neste modo — o valor fica salvo e aplica quando o painel RHI existir.');
    } catch (e) { setStatus('bx-top10-fps-status', 'Limite de FPS: não foi possível aplicar aqui.'); }
  }

  // ---------- 7. Backup ----------
  function backupExport() {
    try {
      var out = {};
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('h4yz1n') === 0) out[k] = localStorage.getItem(k); }
      var blob = new Blob([JSON.stringify({ app: 'H4YZ1N-Better Cloud', version: '9.8.0-h4yz1n-rtcstats', savedAt: new Date().toISOString(), data: out }, null, 2)], { type: 'application/json' });
      var _href2 = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = _href2; a.download = 'h4yz1n-backup-' + Date.now() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ try { URL.revokeObjectURL(_href2); } catch (e) {} }, 60000); // v9.7: blob URL nunca era revogada
      setStatus('bx-top10-backup-status', 'Backup: arquivo JSON baixado com ' + Object.keys(out).length + ' chaves.');
    } catch (e) { setStatus('bx-top10-backup-status', 'Backup: falhou ao exportar.'); }
  }
  function backupImport(file) {
    try {
      var r = new FileReader();
      r.onload = function () {
        try {
          var j = JSON.parse(r.result); var data = j.data || j;
          var n = 0; Object.keys(data).forEach(function (k) { if (k.indexOf('h4yz1n') === 0) { try { localStorage.setItem(k, data[k]); n++; } catch (e) {} } });
          setStatus('bx-top10-backup-status', 'Backup: ' + n + ' chaves importadas. Recarregue a página para aplicar.');
        } catch (e) { setStatus('bx-top10-backup-status', 'Backup: arquivo inválido.'); }
      };
      r.readAsText(file);
    } catch (e) { setStatus('bx-top10-backup-status', 'Backup: falhou ao ler o arquivo.'); }
  }

  // ---------- 9. Teste de servidor/regiao ----------
  function serverTest() {
    setStatus('bx-top10-server-status', 'Teste de servidor: medindo… (aproximado, não troca o servidor sozinho)');
    var urls = [
      { name: 'play.xbox.com', url: 'https://play.xbox.com/' },
      { name: 'xbox.com', url: 'https://www.xbox.com/' },
      { name: 'microsoft.com', url: 'https://www.microsoft.com/' },
      { name: 'cloudflare', url: 'https://www.cloudflare.com/' }
    ];
    var done = 0, results = [];
    urls.forEach(function (u) {
      var t0 = performance.now();
      fetch(u.url, { mode: 'no-cors', cache: 'no-store' }).then(function () { finish(u, Math.round(performance.now() - t0)); }).catch(function () { finish(u, Math.round(performance.now() - t0)); });
      setTimeout(function () { finish(u, -1); }, 5000);
      var finished = false;
      function finish(uu, ms) { if (finished) return; finished = true; results.push({ name: uu.name, ms: ms }); done++; if (done === urls.length) show(); }
    });
    function show() {
      results.sort(function (a, b) { return (a.ms < 0 ? 9999 : a.ms) - (b.ms < 0 ? 9999 : b.ms); });
      var best = results[0];
      setStatus('bx-top10-server-status', 'Teste de servidor: melhor ' + best.name + ' (' + (best.ms < 0 ? 'sem resposta' : best.ms + 'ms') + ') — ' + results.map(function (r) { return r.name + ' ' + (r.ms < 0 ? '—' : r.ms + 'ms'); }).join(' | ') + '. Isso mede a página, não o servidor do jogo; use só como referência.');
    }
  }

  // ---------- 10. Macros: gravar ----------
  var macroRec = { on: false, start: 0, steps: [] };
  function macroRecToggle(on) {
    macroRec.on = on; macroRec.steps = []; macroRec.start = Date.now();
    setStatus('bx-top10-macro-status', on ? 'Macro: gravando — aperte até 12 teclas. Aperte PARAR para salvar no slot 1.' : 'Macro: parada.');
    if (!on && macroRec.steps.length) { macros.slots['1'] = macroRec.steps.slice(0, 12); macroSave(); setStatus('bx-top10-macro-status', 'Macro 1 salva com ' + macros.slots['1'].length + ' passos.'); }
  }
  document.addEventListener('keydown', function (e) {
    if (!macroRec.on || !S.macros) return;
    var tag = (e.target && e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (macroRec.steps.length >= 12) { macroRecToggle(false); return; }
    macroRec.steps.push({ code: e.code, delay: Date.now() - macroRec.start }); macroRec.start = Date.now();
    setStatus('bx-top10-macro-status', 'Macro: gravando — ' + macroRec.steps.length + ' passos.');
  });

  // ---------- Aba TOP10 no painel ----------
  function injectTab() {
    var panel = document.getElementById('bx-unified-panel');
    if (!panel || document.getElementById('bx-content-top10')) return false;
    var tabs = panel.querySelector('#bx-tabs'); if (!tabs) return false;
    var tab = el('div', 'bx-tab', 'TOP10 ⭐'); tab.dataset.tab = 'top10';
    tab.onclick = function () { panel.querySelectorAll('.bx-tab').forEach(function (t) { t.classList.remove('active'); }); panel.querySelectorAll('.bx-tab-content').forEach(function (c) { c.classList.remove('active'); }); tab.classList.add('active'); var c = panel.querySelector('#bx-content-top10'); if (c) c.classList.add('active'); };
    tabs.appendChild(tab);
    var content = el('div', 'bx-tab-content'); content.id = 'bx-content-top10';
    var sec = function (t) { content.appendChild(el('div', 'bx-section-title', t)); };
    var note = function (t) { var d = el('div', '', t); d.style.cssText = 'font-size:10px;color:#aaa;padding:8px;background:#0f1a12;border:1px solid #1e3a2a;border-radius:10px;margin-bottom:8px;line-height:1.45;'; content.appendChild(d); };
    sec('⭐ TOP10 — v9.6');
    note('Os 10 recursos novos, todos OFF por padrão. Liga só o que for usar, para não pesar no input.');
    // 1
    sec('1️⃣ PERFIS POR JOGO');
    content.appendChild(statusEl('bx-top10-profile-status', 'Perfil ativo: ' + (PROFILES[S.profile] ? PROFILES[S.profile].label : 'Padrão')));
    content.appendChild(row('Perfis automáticos', sw(S.profiles, function (on) { S.profiles = on; lsSet('profiles', on ? '1' : '0'); if (on) { profilesStart(); applyProfile(detectGame()); } else profilesStop(); }, 'Perfis por jogo')));
    var profSel = el('select', '', '<option value="padrao">Padrão</option><option value="gta">GTA V</option><option value="forza">Forza Horizon 6</option><option value="cod">COD</option>');
    profSel.value = S.profile; profSel.onchange = function () { applyProfile(profSel.value); };
    content.appendChild(row('Perfil manual', profSel));
    // 2
    sec('2️⃣ REPLAY INSTANTÂNEO');
    content.appendChild(statusEl('bx-top10-replay-status', 'Replay: desligado.'));
    content.appendChild(row('Replay (últimos 30s)', sw(S.replay, function (on) { S.replay = on; lsSet('replay', on ? '1' : '0'); if (on) { repStart(); gpStart(); } else { repStop(); gpStop(); } }, 'Replay')));
    var repBtn = el('button', '', '💾 SALVAR CLIP (30s)'); repBtn.style.cssText = 'width:100%;padding:10px;background:#00ccff;color:#000;border:none;border-radius:10px;font-weight:800;margin-top:4px;cursor:pointer;'; repBtn.onclick = repDownload; content.appendChild(repBtn);
    note('Atalho no controle: LB+RB juntos salva o clip. Só grava o buffer quando ligado.');
    // 3
    sec('3️⃣ HUD — PING / FPS / BTR / PL');
    content.appendChild(statusEl('bx-top10-hud-status', 'HUD: desligado. Atualiza a cada 2s quando ligado.'));
    content.appendChild(row('HUD na tela', sw(S.hud, function (on) { S.hud = on; lsSet('hud', on ? '1' : '0'); if (on) hudStart(); else hudStop(); }, 'HUD')));
    // 4
    sec('4️⃣ BOTÕES DE TOQUE');
    content.appendChild(row('Botões na tela (iPhone)', sw(S.touch, function (on) { S.touch = on; lsSet('touch', on ? '1' : '0'); if (on) touchStart(); else touchStop(); }, 'Botões de toque')));
    note('Setas = WASD, PULAR = Espaço, MIRAR = Shift, AÇÃO = E, USAR = F. Funciona com o XPAD, que já lê o teclado.');
    // 5
    sec('5️⃣ PAINEL PELO CONTROLE');
    content.appendChild(row('Abrir painel: Guide+Start', sw(S.panelCombo, function (on) { S.panelCombo = on; lsSet('panelcombo', on ? '1' : '0'); if (on) gpStart(); else gpStop(); }, 'Painel pelo controle')));
    note('Guide+Start, ou View+Menu como alternativa, abre e fecha o painel.');
    // 6
    sec('6️⃣ LIMITE DE FPS');
    content.appendChild(statusEl('bx-top10-fps-status', 'Limite de FPS: desligado.'));
    var fpsSel = el('select', '', '<option value="0">Desligado</option><option value="30">30 FPS</option><option value="60">60 FPS</option>');
    fpsSel.value = S.fpsCap; fpsSel.onchange = function () { S.fpsCap = fpsSel.value; lsSet('fpscap', S.fpsCap); applyFpsCap(); };
    content.appendChild(row('Travar FPS em', fpsSel));
    // 7
    sec('7️⃣ BACKUP DA CONFIG');
    content.appendChild(statusEl('bx-top10-backup-status', 'Backup: exporta todas as chaves h4yz1n_* para um JSON.'));
    var expBtn = el('button', '', '⬇ EXPORTAR BACKUP (JSON)'); expBtn.style.cssText = 'width:100%;padding:10px;background:#00ff88;color:#000;border:none;border-radius:10px;font-weight:800;margin-top:4px;cursor:pointer;'; expBtn.onclick = backupExport; content.appendChild(expBtn);
    var impInput = el('input', '', ''); impInput.type = 'file'; impInput.accept = '.json,application/json'; impInput.style.cssText = 'width:100%;margin-top:6px;'; impInput.onchange = function () { if (impInput.files && impInput.files[0]) backupImport(impInput.files[0]); }; content.appendChild(impInput);
    note('Importar não aplica sozinho: depois de importar, recarregue a página.');
    // 8
    sec('8️⃣ BATERIA DO CONTROLE');
    content.appendChild(statusEl('bx-top10-battery-status', 'Bateria: desligada.'));
    content.appendChild(row('Bateria na tela', sw(S.battery, function (on) { S.battery = on; lsSet('battery', on ? '1' : '0'); if (on) gpStart(); else gpStop(); }, 'Bateria do controle')));
    // 9
    sec('9️⃣ TESTE DE SERVIDOR / REGIÃO');
    content.appendChild(statusEl('bx-top10-server-status', 'Teste: ainda não rodado.'));
    content.appendChild(row('Teste de servidor', sw(S.server, function (on) { S.server = on; lsSet('server', on ? '1' : '0'); }, 'Teste de servidor')));
    var srvBtn = el('button', '', '📶 TESTAR SERVIDORES AGORA'); srvBtn.style.cssText = 'width:100%;padding:10px;background:#00ccff;color:#000;border:none;border-radius:10px;font-weight:800;margin-top:4px;cursor:pointer;'; srvBtn.onclick = serverTest; content.appendChild(srvBtn);
    note('Não troca o servidor sozinho. Mede a página, não o servidor do jogo — use só como referência.');
    // 10
    sec('🔟 MACROS');
    content.appendChild(statusEl('bx-top10-macro-status', 'Macro 1: ' + ((macros.slots['1'] || []).length) + ' passos salvos.'));
    content.appendChild(row('Macros', sw(S.macros, function (on) { S.macros = on; lsSet('macros', on ? '1' : '0'); if (on) gpStart(); else gpStop(); }, 'Macros')));
    var recBtn = el('button', '', '🔴 GRAVAR MACRO 1 (até 12 teclas)'); recBtn.style.cssText = 'width:100%;padding:10px;background:#ff5566;color:#fff;border:none;border-radius:10px;font-weight:800;margin-top:4px;cursor:pointer;'; recBtn.onclick = function () { macroRecToggle(!macroRec.on); recBtn.textContent = macroRec.on ? '⏹ PARAR E SALVAR MACRO 1' : '🔴 GRAVAR MACRO 1 (até 12 teclas)'; }; content.appendChild(recBtn);
    var runBtn = el('button', '', '▶ EXECUTAR MACRO 1'); runBtn.style.cssText = 'width:100%;padding:10px;background:#00ff88;color:#000;border:none;border-radius:10px;font-weight:800;margin-top:4px;cursor:pointer;'; runBtn.onclick = function () { macroRun('1'); }; content.appendChild(runBtn);
    note('Atalho no controle: View+A executa a macro 1. Macros só de teclado, até 12 passos.');
    var st = panel.querySelector('#bx-status'); if (st) panel.insertBefore(content, st); else panel.appendChild(content);
    return true;
  }
  function boot() {
    if (document.getElementById('bx-unified-panel')) injectTab();
    if (S.profiles) profilesStart();
    if (S.replay) repStart();
    if (S.hud) hudStart();
    if (S.touch) touchStart();
    if (S.fpsCap !== '0') applyFpsCap();
    gpStart();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.H4YZ1N_BOOTWATCH(boot); // v9.7: watchdog com teto de 90s (antes rodava PARA SEMPRE)
  // v9.7: boot por clique removido — o watchdog H4YZ1N_BOOTWATCH ja cobre
  window.H4YZ1N_TOP10 = {
    version: '9.8.0-h4yz1n-rtcstats',
    applyProfile: applyProfile, detectGame: detectGame,
    saveReplay: repDownload, runMacro: macroRun,
    testServers: serverTest, exportBackup: backupExport
  };
})();
// ==================== FIM H4YZ1N TOP10 ====================

// ==================== H4YZ1N PLATAFORMA — ABA NO PAINEL v9.7 ====================
// Mostra a plataforma detectada e deixa o usuario trocar o perfil na mao
// (se a deteccao errar). Nao recarrega a pagina: os intervalos e os tetos
// leem window.H4YZ1N_PLATFORM a cada tick.
(function H4YZ1NPlatformPanel() {
  'use strict';
  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
  function injectTab() {
    var panel = document.getElementById('bx-unified-panel');
    if (!panel || document.getElementById('bx-content-plataforma')) return false;
    var tabs = panel.querySelector('#bx-tabs');
    if (!tabs) return false;
    var tab = el('div', 'bx-tab', 'PLATAFORMA 📱');
    tab.dataset.tab = 'plataforma';
    tab.onclick = function () {
      panel.querySelectorAll('.bx-tab').forEach(function (t) { t.classList.remove('active'); });
      panel.querySelectorAll('.bx-tab-content').forEach(function (c) { c.classList.remove('active'); });
      tab.classList.add('active');
      var c = panel.querySelector('#bx-content-plataforma');
      if (c) c.classList.add('active');
    };
    tabs.appendChild(tab);
    var content = el('div', 'bx-tab-content');
    content.id = 'bx-content-plataforma';
    var sec = function (t) { content.appendChild(el('div', 'bx-section-title', t)); };
    sec('📱 PLATAFORMA — OTIMIZAÇÃO v9.7');
    var PF = window.H4YZ1N_PLATFORM || { detected: '?', label: '?', isIOS: false, isAndroid: false, isXbox: false, isSafari: false, isTouch: false };
    var status = el('div', '', 'Detectado: ' + PF.detected + ' • Perfil ativo: ' + PF.label + ' • Toque: ' + (PF.isTouch ? 'sim' : 'não'));
    status.id = 'bx-plataforma-status';
    status.style.cssText = 'font-size:11px;color:#00ff88;padding:8px;background:#111;border:1px solid #222;border-radius:10px;margin-bottom:8px;';
    content.appendChild(status);
    var note = el('div', '', '<b>PC:</b> qualidade e FPS, Veyra até 100%. <b>iOS / Safari:</b> bateria e memória, Veyra até 60-75%, sem WebGL pesado. <b>Android:</b> toque e bateria, Veyra até 60%. <b>Xbox Edge:</b> BAIXO LAG, Veyra até 50%, intervalos mais longos. Trocar o perfil aqui vale na hora, sem recarregar.');
    note.style.cssText = 'font-size:10px;color:#aaa;padding:8px;background:#0f1a12;border:1px solid #1e3a2a;border-radius:10px;margin-bottom:8px;line-height:1.45;';
    content.appendChild(note);
    var row = el('div', 'bx-control');
    row.appendChild(el('label', '', 'Perfil de plataforma'));
    var sel = el('select', '', '<option value="auto">Automático (detectado)</option><option value="pc">PC</option><option value="ios">iOS / Safari</option><option value="android">Android</option><option value="xbox">Xbox Edge</option><option value="safari">Safari</option>');
    try { sel.value = localStorage.getItem('h4yz1n_platform') || 'auto'; } catch (e) { sel.value = 'auto'; }
    sel.onchange = function () {
      try {
        var np = window.H4YZ1N_PLATFORM.set(sel.value);
        var s = document.getElementById('bx-plataforma-status');
        if (s) s.textContent = 'Detectado: ' + window.H4YZ1N_PLATFORM.detected + ' • Perfil ativo: ' + window.H4YZ1N_PLATFORM.label + ' • Toque: ' + (window.H4YZ1N_PLATFORM.isTouch ? 'sim' : 'não') + ' — aplicado na hora.';
      } catch (e) {}
    };
    row.appendChild(sel);
    content.appendChild(row);
    var st = panel.querySelector('#bx-status');
    if (st) panel.insertBefore(content, st); else panel.appendChild(content);
    return true;
  }
  function boot() { if (document.getElementById('bx-unified-panel')) injectTab(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.H4YZ1N_BOOTWATCH(boot); // v9.7: watchdog com teto, como as outras abas
})();
// ==================== FIM H4YZ1N PLATAFORMA — ABA NO PAINEL ====================

// ==================== H4YZ1N v10.1 — PAINEL + ANTI-AFK/RECONEXAO (corrigido) ====================
// Correcoes vs v10: (1) atividade do CONTROLE FISICO conta como input — na v10
// so teclado/toque contavam, entao o pulso disparava no meio do jogo;
// (2) pulso de verdade no analógico via getGamepads (o xCloud le o controle
// por ai) — na v10 era um Shift sintetico: com XPAD desligado nao fazia nada
// pra sessao, com XPAD ligado apertava o B; (3) fechar o painel minimiza pra
// um botao H4 que reabre — na v10 fechava pra sempre ate recarregar;
// (4) so roda nos dominios do Xbox — no IPA a v10 aparecia ate na tela de
// login da Microsoft.
(function(){
  if (window.__H4YZ1N_V10__) return; window.__H4YZ1N_V10__ = true;
  var host = location.hostname || '';
  if (host !== 'play.xbox.com' && host !== 'www.xbox.com' && host !== 'xbox.com') return;
  var KEY='h4yz1n_v10_antiafk';
  var ligado=false; try { ligado = localStorage.getItem(KEY)==='1'; } catch(e){}
  var inicio = Date.now(), ultimoInput = Date.now(), pulsoAte = 0;
  ['keydown','pointerdown','touchstart'].forEach(function(ev){
    window.addEventListener(ev,function(){ ultimoInput=Date.now(); },{passive:true});
  });
  // Controle fisico: qualquer botao ou analogico fora da zona morta = input.
  // O pulso do anti-AFK usa 0.18 (< 0.25), entao ele nao se conta como input.
  setInterval(function(){
    try {
      var ps = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i=0;i<ps.length;i++){
        var p=ps[i]; if(!p || !p.connected) continue;
        for (var a=0;a<p.axes.length;a++) if (Math.abs(p.axes[a])>0.25){ ultimoInput=Date.now(); return; }
        for (var b=0;b<p.buttons.length;b++) if (p.buttons[b] && (p.buttons[b].pressed || p.buttons[b].value>0.3)){ ultimoInput=Date.now(); return; }
      }
    } catch(e){}
  },500);
  // Pulso anti-AFK: empurra o analogico direito 0.18 por 350ms na leitura do
  // getGamepads, que e por onde o xCloud recebe o controle. So mexe se ja
  // existe um controle conectado (nao inventa controle fantasma).
  try {
    var prevGetGamepads = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : null;
    if (prevGetGamepads && !navigator.getGamepads._h4yz1nV101){
      var patched = function(){
        var list = prevGetGamepads() || [];
        if (Date.now() > pulsoAte) return list;
        var out = [];
        for (var i=0;i<list.length;i++){
          var p=list[i];
          if (p && p.connected && p.axes && p.axes.length>2){
            var axes=p.axes.slice(); axes[2]=Math.max(-1,Math.min(1,axes[2]+0.18));
            var clone={id:p.id,index:p.index,connected:true,timestamp:performance.now(),
              mapping:p.mapping||'standard',axes:axes,buttons:p.buttons,
              hapticActuators:p.hapticActuators||[],vibrationActuator:p.vibrationActuator||null};
            out.push(clone);
          } else out.push(p);
        }
        return out;
      };
      patched._h4yz1nV101 = true;
      navigator.getGamepads = patched;
    }
  } catch(e){}
  function fmt(ms){ var s=Math.floor(ms/1000); return Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m '+(s%60)+'s'; }
  function painel(){
    if (!document.body) return;
    var atual=document.getElementById('h4yz1n-v10');
    if (atual && atual.isConnected) return;
    var d=document.createElement('div'); d.id='h4yz1n-v10';
    d.style.cssText='position:fixed;right:12px;bottom:12px;z-index:2147483647;width:230px;'+
      'background:rgba(5,10,18,.92);border:1px solid #00ff88;border-radius:16px;color:#eafff3;'+
      'font:13px system-ui;padding:12px;box-shadow:0 0 24px rgba(0,255,136,.35);backdrop-filter:blur(8px)';
    d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center">'+
      '<b style="color:#00ff88">H4YZ1N v10.1</b><button id="h4x" style="background:none;border:0;color:#fff;font-size:16px">✕</button></div>'+
      '<div id="h4sessao" style="opacity:.85;margin:6px 0">Tempo aberto: 0s</div>'+
      '<button id="h4afk" style="width:100%;padding:10px;border:0;border-radius:10px;background:#00ff88;color:#03130a;font-weight:700"></button>'+
      '<div style="opacity:.7;font-size:11px;margin-top:6px">Anti-AFK: parado 4 min (controle, teclado e toque contam), mexe o analógico direito de leve e clica em reconectar se a sessão cair. Precisa de controle conectado.</div>';
    document.body.appendChild(d);
    var mini=document.createElement('button'); mini.id='h4yz1n-v10-mini'; mini.textContent='H4';
    mini.style.cssText='position:fixed;right:12px;bottom:12px;z-index:2147483647;width:44px;height:44px;'+
      'border-radius:50%;border:1px solid #00ff88;background:rgba(5,10,18,.92);color:#00ff88;'+
      'font:700 13px system-ui;display:none;box-shadow:0 0 18px rgba(0,255,136,.35)';
    document.body.appendChild(mini);
    var btn=d.querySelector('#h4afk');
    function rotulo(){ btn.textContent = ligado ? 'ANTI-AFK: LIGADO' : 'ANTI-AFK: DESLIGADO';
      btn.style.background = ligado ? '#00ff88' : '#233'; btn.style.color = ligado ? '#03130a' : '#fff'; }
    rotulo();
    btn.onclick=function(){ ligado=!ligado; try{localStorage.setItem(KEY, ligado?'1':'0');}catch(e){} rotulo(); };
    d.querySelector('#h4x').onclick=function(){ d.style.display='none'; mini.style.display='block'; };
    mini.onclick=function(){ d.style.display='block'; mini.style.display='none'; };
    setInterval(function(){ var el=document.getElementById('h4sessao');
      if(el) el.textContent='Tempo aberto: '+fmt(Date.now()-inicio); },1000);
  }
  setInterval(painel,1500); painel();
  // Anti-AFK + reconexão automática
  setInterval(function(){
    if (!ligado) return;
    // reconectar: procura botão de reconectar/continuar na tela
    var botoes=document.querySelectorAll('button,[role="button"]');
    for (var i=0;i<botoes.length;i++){
      var t=(botoes[i].textContent||'').toLowerCase();
      if (t.indexOf('reconectar')>-1 || t.indexOf('reconnect')>-1 || t.indexOf('continuar jogando')>-1){
        botoes[i].click(); ultimoInput=Date.now(); return;
      }
    }
    // parado há 4 min e com stream na tela: pulso no analógico direito
    if (Date.now()-ultimoInput > 4*60*1000){
      var video=document.querySelector('video');
      if (video && !video.paused) pulsoAte = Date.now()+350;
      ultimoInput=Date.now();
    }
  },10000);
})();
