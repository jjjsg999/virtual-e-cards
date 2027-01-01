// Runs before anything is drawn: somebody who is about to be let in never sees "This page is private"
if (/^#(key|pass)\./.test(location.hash)) { document.documentElement.classList.add('opening'); setTimeout(() => document.documentElement.classList.remove('opening'), 8000); }
