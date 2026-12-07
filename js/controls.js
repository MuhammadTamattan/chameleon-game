(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Input controller for keyboard and logical-coordinate mouse handling.
   */
  class Controls {
    constructor(canvas, logicalWidth = 1280, logicalHeight = 720) {
      this.canvas = canvas;
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;

      this.keysDown = new Set();
      this.keysJustPressed = new Set();

      this.mouse = {
        x: logicalWidth * 0.5,
        y: logicalHeight * 0.5,
        inside: false,
        leftDown: false,
        leftPressed: false,
        rightDown: false,
        rightPressed: false,
        wheelDelta: 0,
      };

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onMouseMove = this._onMouseMove.bind(this);
      this._onMouseDown = this._onMouseDown.bind(this);
      this._onMouseUp = this._onMouseUp.bind(this);
      this._onMouseLeave = this._onMouseLeave.bind(this);
      this._onContextMenu = this._onContextMenu.bind(this);
      this._onWheel = this._onWheel.bind(this);
      this._onBlur = this._onBlur.bind(this);

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);

      canvas.addEventListener('mousemove', this._onMouseMove);
      canvas.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('mouseup', this._onMouseUp);
      canvas.addEventListener('mouseleave', this._onMouseLeave);
      canvas.addEventListener('contextmenu', this._onContextMenu);
      canvas.addEventListener('wheel', this._onWheel, { passive: true });
    }

    _normalizeKey(e) {
      if (e.code === 'Space') return 'Space';
      return e.key.length === 1 ? e.key.toLowerCase() : e.key;
    }

    _onKeyDown(e) {
      const key = this._normalizeKey(e);
      if (
        key === 'Space' ||
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'ArrowLeft' ||
        key === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (!this.keysDown.has(key)) {
        this.keysJustPressed.add(key);
      }
      this.keysDown.add(key);
    }

    _onKeyUp(e) {
      const key = this._normalizeKey(e);
      this.keysDown.delete(key);
    }

    _updateMousePosition(e) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scaleX = this.logicalWidth / rect.width;
      const scaleY = this.logicalHeight / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
    }

    _onMouseMove(e) {
      this.mouse.inside = true;
      this._updateMousePosition(e);
    }

    _onMouseDown(e) {
      this.mouse.inside = true;
      this._updateMousePosition(e);
      if (e.button === 0) {
        if (!this.mouse.leftDown) this.mouse.leftPressed = true;
        this.mouse.leftDown = true;
      } else if (e.button === 2) {
        if (!this.mouse.rightDown) this.mouse.rightPressed = true;
        this.mouse.rightDown = true;
      }
    }

    _onMouseUp(e) {
      if (e.button === 0) {
        this.mouse.leftDown = false;
      } else if (e.button === 2) {
        this.mouse.rightDown = false;
      }
    }

    _onMouseLeave() {
      this.mouse.inside = false;
    }

    _onContextMenu(e) {
      e.preventDefault();
    }

    _onWheel(e) {
      this.mouse.wheelDelta += Math.sign(e.deltaY);
    }

    _onBlur() {
      this.keysDown.clear();
      this.keysJustPressed.clear();
      this.mouse.leftDown = false;
      this.mouse.rightDown = false;
    }

    isDown(...keys) {
      return keys.some((k) => this.keysDown.has(k));
    }

    justPressed(...keys) {
      return keys.some((k) => this.keysJustPressed.has(k));
    }

    get moveX() {
      const left = this.isDown('a', 'ArrowLeft') ? 1 : 0;
      const right = this.isDown('d', 'ArrowRight') ? 1 : 0;
      return right - left;
    }

    get jumpHeld() {
      return this.isDown('w', 'ArrowUp', 'Space');
    }

    get jumpPressed() {
      return this.justPressed('w', 'ArrowUp', 'Space');
    }

    get interactHeld() {
      return this.isDown('e');
    }

    get interactPressed() {
      return this.justPressed('e');
    }

    get shiftHeld() {
      return this.isDown('Shift');
    }

    get pigmentPressed() {
      return this.justPressed('q');
    }

    get restartPressed() {
      return this.justPressed('r');
    }

    get pausePressed() {
      return this.justPressed('Escape');
    }

    endFrame() {
      this.keysJustPressed.clear();
      this.mouse.leftPressed = false;
      this.mouse.rightPressed = false;
      this.mouse.wheelDelta = 0;
    }

    destroy() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
      this.canvas.removeEventListener('mousemove', this._onMouseMove);
      this.canvas.removeEventListener('mousedown', this._onMouseDown);
      window.removeEventListener('mouseup', this._onMouseUp);
      this.canvas.removeEventListener('mouseleave', this._onMouseLeave);
      this.canvas.removeEventListener('contextmenu', this._onContextMenu);
      this.canvas.removeEventListener('wheel', this._onWheel);
    }
  }

  App.Controls = Controls;
})();
