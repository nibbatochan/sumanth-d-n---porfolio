// The home page's Lenis instance, so a section can pause the page scroll while it plays an intro.
let instance = null;
export const setHomeLenis = (l) => { instance = l; };
export const getHomeLenis = () => instance;
