class PhosphorField extends HTMLElement {
  private dispose?: () => void;

  connectedCallback() {
    const glow = this.querySelector<HTMLElement>('.glow');
    const echo = this.querySelector<HTMLElement>('.echo');
    const dots = this.querySelector<HTMLElement>('.dots');
    if (!glow || !echo || !dots) return;

    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
    const mobile = matchMedia('(width < 48rem)');
    let idle = 0, hide = 0, frame = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0, last = 0;
    const sleep = () => {
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      frame = 0;
      glow.style.opacity = '0';
      this.removeAttribute('data-active');
      clearTimeout(hide);
      hide = window.setTimeout(() => {
        dots.hidden = true;
      }, 750);
    };
    const wake = () => {
      if (reduced.matches) return;
      clearTimeout(hide);
      if (!this.hasAttribute('data-active')) {
        dots.hidden = false;
        this.setAttribute('data-active', '');
      }
      clearTimeout(idle);
      idle = window.setTimeout(sleep, 1100);
    };
    const tick = (now: number) => {
      const blend = 1 - Math.exp(-Math.min(now - last, 64) / 75);
      last = now;
      x += (targetX - x) * blend;
      y += (targetY - y) * blend;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      frame = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.25 ? requestAnimationFrame(tick) : 0;
    };
    const follow = (event: PointerEvent) => {
      if (reduced.matches || !event.isPrimary) return;
      wake();
      targetX = event.clientX;
      targetY = mobile.matches ? 20 : event.clientY;
      if (glow.style.opacity !== '1') {
        x = targetX;
        y = targetY;
        glow.style.opacity = '1';
      }
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const pulse = (x: number, y: number, strong = false) => {
      if (reduced.matches) return;
      wake();
      const compact = mobile.matches;
      const point = `translate3d(${compact && strong ? innerWidth / 2 : x}px, ${compact ? 20 : y}px, 0)`;
      const end = compact ? 1.2 : strong ? 8 : 3;
      echo.getAnimations().forEach(animation => animation.cancel());
      echo.animate([
        { transform: point + ' scale(.05)', opacity: .75 },
        { transform: point + ' scale(' + end + ')', opacity: 0 },
      ], { duration: strong ? 1250 : 850, easing: 'cubic-bezier(.17,.52,.37,1)' });
    };
    window.addEventListener('pointermove', follow, options);
    window.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      follow(event);
      pulse(event.clientX, event.clientY);
    }, options);
    window.addEventListener('pointercancel', sleep, options);
    document.documentElement.addEventListener('pointerleave', sleep, options);
    window.addEventListener('blur', sleep, options);
    document.addEventListener('terminal:echo', event => {
      if (!(event.target instanceof Element)) return;
      const box = event.target.getBoundingClientRect();
      pulse(box.left + box.width / 2, box.top + box.height / 2, true);
    }, options);
    reduced.addEventListener('change', () => {
      sleep();
      dots.hidden = true;
      echo.getAnimations().forEach(animation => animation.cancel());
    }, options);
    this.dispose = () => { listeners.abort(); sleep(); clearTimeout(hide); };
  }

  disconnectedCallback() { this.dispose?.(); }
}
customElements.define('phosphor-field', PhosphorField);
