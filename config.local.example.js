// Copy to config.local.js (git-ignored) to override config.js on your own machine. It is loaded only when the page is
// served from localhost or 127.0.0.1 (or file://), so the deployed site never uses it. List only what you want to change.
// (None of this is secret: anything the page uses is visible in the browser.)
Object.assign(window.CHATTHILLS_CONFIG, {
    apiUrl: 'http://localhost', // the local platform (Sail) instead of the development platform in config.js
    // googleMapsKey: '', googleMapId: '',  // a key restricted to http://localhost:5192/* gives interactive maps while developing
});
