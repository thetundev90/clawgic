// iPhone app only: keeps progress in the phone's own storage, because iOS can empty a web page's storage, and adds taps you can feel.
window.Phone = (() => {
  const { registerPlugin } = capacitorExports, Prefs = registerPlugin('Preferences'), Haptics = registerPlugin('Haptics');
  return {
    async start() { // put saved progress back, then run the game
      try { const { value } = await Prefs.get({ key: 'clawgic' }); if (value) localStorage.clawgic = value; } catch {}
      const s = document.createElement('script'); s.src = 'game.js'; s.onload = () => Ads.start(); document.body.append(s);
    },
    save: value => Prefs.set({ key: 'clawgic', value }).catch(() => {}),
    buzz: () => Haptics.impact({ style: 'LIGHT' }).catch(() => {}),
  };
})();
