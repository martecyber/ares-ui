/** This UI build's own version (package.json, baked in at build time). */
export const uiVersion: string = typeof __ARES_UI_VERSION__ !== 'undefined' ? __ARES_UI_VERSION__ : 'dev';
