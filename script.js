document.querySelectorAll('.reveal').forEach(el => {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: .08 });
  io.observe(el);
});

const nav = document.getElementById('main-nav');
const menu = document.querySelector('.menu-toggle');

menu?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
});

nav?.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    nav.classList.remove('open');
    document.body.style.overflow = '';
  });
});

document.querySelectorAll('#year').forEach(el => {
  el.textContent = new Date().getFullYear();
});

// EMAILJS
const EMAILJS_SERVICE_ID = 'service_jsa9lmi';
const EMAILJS_BOOKING_TEMPLATE_ID = 'template_2d1xr1j';
const EMAILJS_AUTOREPLY_TEMPLATE_ID = 'template_gma81ux';
const EMAILJS_PUBLIC_KEY = 'WGyBfyHcUlBZah5nO';

if (window.emailjs) {
  emailjs.init({
    publicKey: EMAILJS_PUBLIC_KEY
  });
}

const form = document.getElementById('booking-form');
const statusEl = document.getElementById('form-status');

if (form && statusEl) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Simple honeypot: bots often fill hidden fields.
    const honeypot = form.querySelector('[name="website"]');
    if (honeypot && honeypot.value.trim() !== '') {
      statusEl.className = 'form-status ok';
      statusEl.textContent = 'Verstuurd — thanks!';
      form.reset();
      return;
    }

    if (!window.emailjs) {
      statusEl.className = 'form-status error';
      statusEl.innerHTML = 'Mailservice kon niet laden. Mail ons direct via <a href="mailto:snaapselik@gmail.com">snaapselik@gmail.com</a>.';
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);

    const params = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      type: String(formData.get('type') || '').trim(),
      date: String(formData.get('date') || '').trim() || 'Niet opgegeven',
      message: String(formData.get('message') || '').trim()
    };

    button.disabled = true;
    statusEl.className = 'form-status';
    statusEl.textContent = 'Versturen…';

    try {
      // 1. Mail the booking request to Snaapse Lik.
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_BOOKING_TEMPLATE_ID,
        params
      );

      // 2. Send an automatic confirmation to the person who filled in the form.
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_AUTOREPLY_TEMPLATE_ID,
        params
      );

      form.reset();
      statusEl.className = 'form-status ok';
      statusEl.textContent = 'Verstuurd — check je inbox voor de bevestiging.';
    } catch (error) {
      console.error('EmailJS error:', error);
      statusEl.className = 'form-status error';
      statusEl.innerHTML = 'Versturen lukte niet. Mail ons direct via <a href="mailto:snaapselik@gmail.com">snaapselik@gmail.com</a>.';
    } finally {
      button.disabled = false;
    }
  });
}

// Start muted reliably; enable sound only from a user gesture.
const bankoe = document.getElementById('bankoe');
if (bankoe) {
  const videos = [...bankoe.querySelectorAll('video')];
  const liveVideo = document.getElementById('koningsdag-video');
  const soundButton = bankoe.querySelector('.bankoe-sound');
  const pending = new WeakSet();
  const retries = new WeakMap();
  const updateButton = () => {
    if (!soundButton || !liveVideo) return;
    const label = liveVideo.error || liveVideo.paused ? 'VIDEO AFSPELEN' :
      liveVideo.muted ? 'GELUID AAN' : 'GELUID UIT';
    soundButton.textContent = label;
    soundButton.setAttribute('aria-label', label);
  };
  const playVideo = async video => {
    if (document.hidden || pending.has(video)) return;
    pending.add(video);
    try {
      await video.play();
    } catch (error) {
      if (error.name === 'NotAllowedError' && !video.muted) {
        video.muted = true;
        try { await video.play(); } catch {}
      }
    } finally {
      pending.delete(video);
      updateButton();
    }
  };
  videos.forEach(video => {
    video.muted = true;
    const source = video.querySelector('source');
    // Also supports pages cached with the old lazy-source markup.
    if (source && !source.hasAttribute('src')) {
      source.src = source.dataset.src;
      video.load();
    }
    video.addEventListener('canplay', () => {
      if (video.paused) playVideo(video);
    });
    video.addEventListener('error', () => {
      updateButton();
      if ((retries.get(video) || 0) < 1) {
        retries.set(video, 1);
        setTimeout(() => { video.load(); playVideo(video); }, 1500);
      }
    });
    ['playing', 'pause', 'volumechange'].forEach(event =>
      video.addEventListener(event, updateButton));
    playVideo(video);
  });
  if (soundButton && liveVideo) {
    soundButton.hidden = false;
    soundButton.addEventListener('click', () => {
      if (liveVideo.error) liveVideo.load();
      liveVideo.muted = liveVideo.paused ? false : !liveVideo.muted;
      playVideo(liveVideo);
    });
    updateButton();
  }
  // Resume after returning to the tab without pausing on every scroll.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) videos.forEach(playVideo);
  });
  window.addEventListener('pageshow', () => videos.forEach(playVideo));
}
