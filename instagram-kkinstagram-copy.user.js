// ==UserScript==
// @name         Instagram: copy links as oginstagram
// @namespace    https://github.com/AFriendlyPug/fluffy-succotash
// @version      1.0.4
// @description  Rewrites copied Instagram post/reel links to www.oginstagram.com and strips tracking parameters.
// @author       AFriendlyPug
// @match        https://www.instagram.com/*
// @run-at       document-start
// @grant        none
// @updateURL    https://github.com/AFriendlyPug/fluffy-succotash/raw/refs/heads/main/instagram-kkinstagram-copy.user.js
// @downloadURL  https://github.com/AFriendlyPug/fluffy-succotash/raw/refs/heads/main/instagram-kkinstagram-copy.user.js
// ==/UserScript==

(function () {
  'use strict';

  // Matches text that is only a post link; captures /p/ID, /reel/ID, /reels/ID
  // or /tv/ID, optionally preceded by /username.
  // /share/ links are left alone: their IDs aren't normal post IDs.
  const POST_LINK = /^\s*https?:\/\/(?:www\.)?instagram\.com(?!\/share\/)((?:\/[\w.]+)?\/(?:p|reels?|tv)\/[\w-]+\/?)(?:[?#]\S*)?\s*$/i;

  // Returns the rewritten link, or the text unchanged if it isn't a post link.
  function rewrite(text) {
    const path = POST_LINK.exec(text)?.[1];
    if (!path) return text;
    // Only img_index is kept: it says which carousel slide is linked.
    const slide = /[?&](img_index=\d+)/.exec(text)?.[1];
    return `https://www.oginstagram.com${path}${slide ? `?${slide}` : ''}`;
  }

  // Instagram's "Copy link" button, via either clipboard method
  const { writeText, write } = Clipboard.prototype;

  Clipboard.prototype.writeText = function (text) {
    return writeText.call(this, rewrite(text));
  };

  Clipboard.prototype.write = function (items) {
    return write.call(this, Array.from(items, (item) => {
      const data = Object.fromEntries(item.types.map((type) => [type, item.getType(type)]));
      if (!data['text/plain']) return item;
      data['text/plain'] = data['text/plain']
        .then((blob) => blob.text())
        .then((text) => new Blob([rewrite(text)], { type: 'text/plain' }));
      return new ClipboardItem(data);
    }));
  };

  // Ctrl+C on a selected link, and the older execCommand('copy') method
  function onCopy(event) {
    const box = document.activeElement;
    const text = event.clipboardData.getData('text/plain')
      // Firefox leaves text box selections out of getSelection()
      || box?.value?.slice?.(box.selectionStart, box.selectionEnd)
      || String(getSelection());
    const result = rewrite(text);
    if (result === text) return;
    event.clipboardData.setData('text/plain', result);
    event.preventDefault();
  }

  // Capture still runs if the page stops the event; bubble sees text the page set itself.
  window.addEventListener('copy', onCopy, true);
  window.addEventListener('copy', onCopy);
})();
