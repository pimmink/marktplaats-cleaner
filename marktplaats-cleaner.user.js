// ==UserScript==
// @name         Marktplaats Cleaner
// @namespace    https://github.com/pimmink/marktplaats-cleaner
// @version      1.0.0
// @description  Verberg advertenties met een website en gemarkeerde zoekresultaten.
// @match        https://www.marktplaats.nl/*
// @match        http://www.marktplaats.nl/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const listingSelector = 'li.hz-Listing, article.search-result, div.search-result';
  const hidden = new WeakMap();

  function shouldHide(listing) {
    const website = Array.from(listing.querySelectorAll('a'))
      .some(link => link.textContent.includes('Bezoek website'));
    const top = Array.from(listing.querySelectorAll(
      'article.search-result span, [class*="Listing-priority"]'
    )).some(label => label.textContent.includes('Topadvertentie'));

    return website || top ||
      listing.matches('article.horizontalRichSnippet') ||
      (listing.matches('article.defaultSnippet') && listing.querySelector('span[class*="thumb"]'));
  }

  function update(listing) {
    if (shouldHide(listing)) {
      if (!hidden.has(listing)) {
        hidden.set(listing, {
          value: listing.style.getPropertyValue('display'),
          priority: listing.style.getPropertyPriority('display')
        });
      }
      listing.style.setProperty('display', 'none', 'important');
    } else if (hidden.has(listing)) {
      const original = hidden.get(listing);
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
  }

  function collect(node, listings) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element) return;
    const parent = element.closest(listingSelector);
    if (parent) listings.add(parent);
    if (node.nodeType === Node.ELEMENT_NODE) {
      element.querySelectorAll(listingSelector).forEach(listing => listings.add(listing));
    }
  }

  const observer = new MutationObserver(mutations => {
    const listings = new Set();
    mutations.forEach(mutation => {
      const element = mutation.target.nodeType === Node.ELEMENT_NODE
        ? mutation.target : mutation.target.parentElement;
      const parent = element && element.closest(listingSelector);
      if (parent) listings.add(parent);
      mutation.addedNodes.forEach(node => collect(node, listings));
    });
    listings.forEach(update);
  });

  observer.observe(document, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class']
  });
  document.querySelectorAll(listingSelector).forEach(update);
}());
