// ==UserScript==
// @name         Marktplaats Cleaner
// @namespace    https://github.com/pimmink/marktplaats-cleaner
// @version      2.0.0
// @description  Hide business listings, top ads, and unwanted sellers or keywords.
// @match        https://www.marktplaats.nl/*
// @match        http://www.marktplaats.nl/*
// @match        https://marktplaats.nl/*
// @match        http://marktplaats.nl/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const listingSelector = 'li.hz-Listing, article.search-result, div.search-result';
  const storageKey = 'marktplaats-cleaner-settings-v2';
  const defaults = {
    enabled: true,
    websites: true,
    top: true,
    legacy: true,
    sellers: '',
    keywords: ''
  };
  const hidden = new Map();
  let settings = readSettings();
  let panel;
  let counter;

  function readSettings() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch (error) {
      saved = {};
    }
    if (!saved || typeof saved !== 'object') saved = {};
    const result = {};
    Object.keys(defaults).forEach(key => {
      result[key] = typeof saved[key] === typeof defaults[key] ? saved[key] : defaults[key];
    });
    return result;
  }

  function saveSettings() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch (error) {
      // Filtering still works for this page when storage is unavailable.
    }
  }

  function textMatches(elements, terms) {
    const needles = terms.split('\n').map(term => term.trim().toLocaleLowerCase()).filter(Boolean);
    return needles.length > 0 && Array.from(elements).some(element => {
      const text = element.textContent.toLocaleLowerCase();
      return needles.some(needle => text.includes(needle));
    });
  }

  function shouldHide(listing) {
    if (!settings.enabled) return false;
    const website = settings.websites && Array.from(listing.querySelectorAll('a'))
      .some(link => link.textContent.includes('Bezoek website'));
    const top = settings.top && Array.from(listing.querySelectorAll(
      'article.search-result span, [class*="Listing-priority"]'
    )).some(label => label.textContent.trim() === 'Topadvertentie');
    const legacy = settings.legacy && (
      listing.matches('article.horizontalRichSnippet') ||
      (listing.matches('article.defaultSnippet') && listing.querySelector('span[class*="thumb"]'))
    );
    const seller = textMatches(listing.querySelectorAll(
      '.hz-Listing-seller-name-new, [class*="ListingSellerName_"]'
    ), settings.sellers);
    const keyword = textMatches(listing.querySelectorAll(
      '.hz-Listing-title, [class*="ListingTitle_hz-Listing-title"], h3'
    ), settings.keywords);
    return Boolean(website || top || legacy || seller || keyword);
  }

  function restore(listing) {
    const original = hidden.get(listing);
    if (!original) return;
    if (listing.style.getPropertyValue('display') === 'none' &&
        listing.style.getPropertyPriority('display') === 'important') {
      if (original.value) {
        listing.style.setProperty('display', original.value, original.priority);
      } else {
        listing.style.removeProperty('display');
      }
    }
    hidden.delete(listing);
  }

  function update(listing) {
    if (listing.isConnected && listing.matches(listingSelector) && shouldHide(listing)) {
      if (!hidden.has(listing)) {
        hidden.set(listing, {
          value: listing.style.getPropertyValue('display'),
          priority: listing.style.getPropertyPriority('display')
        });
      }
      listing.style.setProperty('display', 'none', 'important');
    } else {
      restore(listing);
    }
  }

  function updateCounter() {
    const text = `${hidden.size} listing${hidden.size === 1 ? '' : 's'} hidden`;
    if (counter && counter.textContent !== text) counter.textContent = text;
  }

  function refresh() {
    const listings = new Set(hidden.keys());
    document.querySelectorAll(listingSelector).forEach(listing => listings.add(listing));
    listings.forEach(update);
    updateCounter();
  }

  function collect(node, listings, includeDescendants) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element || (panel && panel.contains(element))) return;
    if (hidden.has(element)) listings.add(element);
    const parent = element.closest(listingSelector);
    if (parent) listings.add(parent);
    if (includeDescendants && node.nodeType === Node.ELEMENT_NODE) {
      element.querySelectorAll(listingSelector).forEach(listing => listings.add(listing));
    }
  }

  const observer = new MutationObserver(mutations => {
    const listings = new Set();
    mutations.forEach(mutation => {
      collect(mutation.target, listings, false);
      mutation.addedNodes.forEach(node => collect(node, listings, true));
    });
    hidden.forEach((value, listing) => {
      if (!listing.isConnected) listings.add(listing);
    });
    listings.forEach(update);
    updateCounter();
  });

  observer.observe(document, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class']
  });
  refresh();

  function createPanel() {
    panel = document.createElement('details');
    panel.id = 'marktplaats-cleaner-panel';
    const style = document.createElement('style');
    style.textContent = `
      #marktplaats-cleaner-panel { position: fixed; right: 12px; bottom: 12px; z-index: 2147483647;
        width: 280px; max-width: calc(100vw - 24px); max-height: 80vh; overflow: auto;
        padding: 10px; box-sizing: border-box; background: #fff; color: #222;
        border: 1px solid #777; border-radius: 6px; box-shadow: 0 2px 8px #0003;
        font: 14px/1.4 sans-serif; }
      #marktplaats-cleaner-panel summary { cursor: pointer; font-weight: bold; }
      #marktplaats-cleaner-panel label { display: block; margin: 8px 0; }
      #marktplaats-cleaner-panel input { margin-right: 6px; }
      #marktplaats-cleaner-panel textarea { display: block; box-sizing: border-box; width: 100%;
        min-height: 48px; margin-top: 3px; font: inherit; }
      #marktplaats-cleaner-panel button { cursor: pointer; font: inherit; }
    `;
    document.head.appendChild(style);
    const summary = document.createElement('summary');
    summary.textContent = 'Marktplaats Cleaner';
    panel.appendChild(summary);
    counter = document.createElement('p');
    counter.setAttribute('aria-live', 'polite');
    panel.appendChild(counter);

    const controls = {};
    function addControl(key, labelText, multiline) {
      const label = document.createElement('label');
      const input = document.createElement(multiline ? 'textarea' : 'input');
      if (!multiline) input.type = 'checkbox';
      input.dataset.setting = key;
      if (!multiline) label.appendChild(input);
      label.appendChild(document.createTextNode(labelText));
      if (multiline) label.appendChild(input);
      input.addEventListener(multiline ? 'input' : 'change', () => {
        settings[key] = multiline ? input.value : input.checked;
        saveSettings();
        refresh();
      });
      controls[key] = input;
      panel.appendChild(label);
    }

    addControl('enabled', 'Enable filtering', false);
    addControl('websites', 'Hide listings with a website link', false);
    addControl('top', 'Hide top ads', false);
    addControl('legacy', 'Hide older promotional formats', false);
    addControl('sellers', 'Blocked sellers (one per line)', true);
    addControl('keywords', 'Blocked title keywords (one per line)', true);

    function syncControls() {
      Object.keys(controls).forEach(key => {
        if (typeof defaults[key] === 'boolean') controls[key].checked = settings[key];
        else controls[key].value = settings[key];
      });
    }

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = 'Reset settings';
    reset.addEventListener('click', () => {
      settings = { ...defaults };
      saveSettings();
      syncControls();
      refresh();
    });
    panel.appendChild(reset);
    window.addEventListener('storage', event => {
      if (event.key !== storageKey && event.key !== null) return;
      settings = readSettings();
      syncControls();
      refresh();
    });
    syncControls();
    document.body.appendChild(panel);
    updateCounter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createPanel, { once: true });
  } else {
    createPanel();
  }
}());
