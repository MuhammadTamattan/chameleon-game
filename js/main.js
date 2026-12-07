(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  function init() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;

    const logicalW = 1280;
    const logicalH = 720;

    const applyDpr = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = logicalW * dpr;
      canvas.height = logicalH * dpr;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    applyDpr();
    window.addEventListener('resize', applyDpr);

    const game = new App.Game(canvas);
    App.instance = game;
    game.startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
