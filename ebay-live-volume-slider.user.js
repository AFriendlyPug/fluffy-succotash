// ==UserScript==
// @name         eBay Live Volume Slider
// @version      2.6.1
// @description  Volume slider next to eBay Live's mute button, plus a play/pause button. Remembers your volume.
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTYiIGZpbGw9IiMzNjM2MzYiLz48cGF0aCBkPSJNNi41IDEyLjVoNGw1LTQuNXYxNmwtNS00LjVoLTR6IiBmaWxsPSIjZjdmN2Y3Ii8+PHBhdGggZD0iTTE5IDEyLjVhNSA1IDAgMCAxIDAgN00yMiA5LjVhOS41IDkuNSAwIDAgMSAwIDEzIiBmaWxsPSJub25lIiBzdHJva2U9IiNmN2Y3ZjciIHN0cm9rZS13aWR0aD0iMi4yIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz4=
// @match        *://*.ebay.co.uk/ebaylive/*
// @match        *://*.ebay.com/ebaylive/*
// @grant        none
// @updateURL    https://github.com/AFriendlyPug/fluffy-succotash/raw/refs/heads/main/ebay-live-volume-slider.user.js
// @downloadURL  https://github.com/AFriendlyPug/fluffy-succotash/raw/refs/heads/main/ebay-live-volume-slider.user.js
// ==/UserScript==

(function () {
  'use strict';

  let vol = parseFloat(localStorage.getItem('elvVolume')); // parseFloat(null) is NaN, so first run gets 0.5
  if (!(vol >= 0 && vol <= 1)) vol = 0.5; // a bad saved value would make v.volume throw
  let slider, play, input;

  // Never unmute automatically: browsers pause unmuted autoplay, and eBay re-mutes, causing a stutter loop.
  const apply = v => { if (v.volume !== vol) v.volume = vol; };
  const muteBtn = () => document.querySelector('[data-testid="mute-button"]');
  // Show an empty bar while muted; keep vol so unmuting returns to the same level.
  const fill = v => input.style.setProperty('--fill', (v?.muted ? 0 : Math.round(vol * 100)) + '%');
  const setVol = x => { vol = x; input.value = x; localStorage.setItem('elvVolume', x); };

  function tick() {
    const btn = muteBtn();
    if (!btn) return;

    if (!slider) {
      // Matches eBay's mute button: 32px tall, translucent grey, blurred backdrop, #f7f7f7.
      document.head.append(Object.assign(document.createElement('style'), { textContent: `
        #elv-pill,#elv-play{box-sizing:border-box;height:32px;border:2px solid transparent;border-radius:50px;
          background:rgba(54,54,54,.5);backdrop-filter:blur(100px)}
        #elv-pill{position:absolute;z-index:1;pointer-events:auto;width:124px;padding:0 12px;display:flex;align-items:center}
        #elv-pill input{-webkit-appearance:none;appearance:none;width:100%;height:4px;margin:0;border-radius:2px;cursor:pointer;
          background:linear-gradient(to right,#f7f7f7 var(--fill),rgba(247,247,247,.3) var(--fill))}
        #elv-pill input::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#f7f7f7}
        #elv-pill input::-moz-range-thumb{width:12px;height:12px;border:0;border-radius:50%;background:#f7f7f7}
        #elv-pill input:focus-visible{outline:2px solid #f7f7f7;outline-offset:4px}
        #elv-play{position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:3;width:32px;
          padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#f7f7f7}
        body>#elv-play{top:16px}
        #elv-play:focus-visible{outline:2px solid #f7f7f7;outline-offset:2px}` }));

      // Play/pause toggle, top middle of the stream.
      play = Object.assign(document.createElement('button'), { id: 'elv-play', type: 'button' });
      const icon = () => {
        const paused = document.querySelector('video')?.paused;
        play.setAttribute('aria-label', paused ? 'Play' : 'Pause');
        play.innerHTML = paused
          ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z"/></svg>'
          : '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z"/></svg>';
      };
      // .catch: play() rejects harmlessly if a pause interrupts it.
      play.onclick = () => { const v = document.querySelector('video'); v && (v.paused ? v.play().catch(() => {}) : v.pause()); };
      document.addEventListener('play', icon, true); // media events don't bubble, so listen in capture phase
      document.addEventListener('pause', icon, true);
      icon();
      slider = Object.assign(document.createElement('div'), { id: 'elv-pill' });
      input = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 1, step: 0.01, value: vol, title: 'Volume' });
      input.setAttribute('aria-label', 'Stream volume');
      fill(document.querySelector('video'));
      slider.append(input);
      input.oninput = () => {
        setVol(+input.value);
        // Unmuting here is fine (user gesture). Press eBay's own button so its mute icon stays in sync.
        document.querySelectorAll('video').forEach(v => {
          apply(v);
          const mute = vol === 0;
          if (v.muted !== mute) {
            // Only press eBay's toggle when its label offers what we want; it can disagree with the video.
            const b = muteBtn();
            if (b?.getAttribute('aria-label') === (mute ? 'Mute' : 'Unmute')) b.click();
            v.muted = mute; // eBay's button sometimes ignores the click, so set it directly too
          }
          fill(v);
        });
      };
    }

    for (const v of document.querySelectorAll('video')) {
      if (v.dataset.elv) continue;
      v.dataset.elv = 1;
      apply(v);
      fill(v);
      let wasMuted = v.muted;
      v.addEventListener('volumechange', () => {
        // eBay's unmute with the slider at 0 would stay silent: bring the volume back up.
        if (wasMuted && !v.muted && vol === 0) setVol(0.5);
        wasMuted = v.muted;
        apply(v); // eBay resets volume when a stream loads: put ours back.
        fill(v);
      });
      v.addEventListener('play', () => apply(v));
    }

    // (Re)attach beside the mute button; eBay may re-render the player and drop it.
    if (slider.previousElementSibling !== btn) {
      btn.after(slider);
      slider.style.left = btn.offsetLeft + btn.offsetWidth + 8 + 'px';
      slider.style.top = btn.offsetTop + 'px';
    }
    // Live in eBay's button header (centred across the stream) so it hides and shows with eBay's buttons.
    const header = btn.closest('[class*="_header_"]') || document.body;
    if (play.parentElement !== header) header.append(play);
  }

  // eBay Live is a single-page app, so watch for the player appearing.
  new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true });
  tick();
})();
