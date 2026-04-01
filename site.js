const itemsData = [
    { title: "EFA Español", color: "#ff6a00", url: "efaespagnol_page.html", bgUrl: "images/projects_covers/EFA PROJECT.png" }, 
    { title: "Sawtlook", color: "#ff6a00", url: "sawtlook_page.html", bgUrl: "images/projects_covers/SAWTLOOK PROJECT.png" }, 
    { title: "Elite Force", color: "#ff6a00", url: "eliteforce_page.html", bgUrl: "images/projects_covers/ELITE FORCE PROJECT.png" }, 
    { title: "Elm Jersey", color: "#ff6a00", url: "elmjerssey_page.html", bgUrl: "images/projects_covers/ELM JERSEY PROJECT.png" }, 
    { title: "Lalla Zaho", color: "#ff6a00", url: "lallaZahoshein_page.html", bgUrl: "images/projects_covers/LALLA ZAHO PROJECT.png" }, 
    { title: "Nord Phone", color: "#ff6a00", url: "nordphone_page.html", bgUrl: "images/projects_covers/NORD PHONE PROJECT.png" }, 
    { title: "Mille Events", color: "#ff6a00", url: "#", bgUrl: "images/projects_covers/MILLE EVENT PROJECT.png" } 
];

let currentIndex = 0; 
let isDragging = false;
let startX = 0;
let currentX = 0;
const dragThreshold = 40; 
const N = itemsData.length;

const tickSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3');
tickSound.volume = 0.2; 
let audioEnabled = false;

document.body.addEventListener('click', () => audioEnabled = true, { once: true });
document.body.addEventListener('touchstart', () => audioEnabled = true, { once: true });

function playTick() {
    if (audioEnabled) {
        tickSound.currentTime = 0; 
        tickSound.play().catch(e => console.log("Audio bloqueado"));
    }
}

let carouselTrack, paginationCont, prevBtn, nextBtn;

function initCarousel() {
    console.log('initCarousel: locating DOM elements');
    carouselTrack = document.getElementById('carousel-track');
    paginationCont = document.getElementById('carousel-pagination');
    prevBtn = document.getElementById('prev-btn');
    nextBtn = document.getElementById('next-btn');

    if (!carouselTrack || !paginationCont || !prevBtn || !nextBtn) {
        console.error('Carousel elements not found. Check your HTML IDs.', { carouselTrack, paginationCont, prevBtn, nextBtn });
        return;
    }

    try {
        console.log('initCarousel: calling renderCarousel()');
        renderCarousel();
        const wrappers = document.querySelectorAll('.card-wrapper');
        console.log('initCarousel: card-wrapper count =', wrappers.length);
    } catch (err) {
        console.error('initCarousel: renderCarousel failed', err);
    }

    // set initial accent color
    document.documentElement.style.setProperty('--accent-color', itemsData[currentIndex].color);

    prevBtn.addEventListener('click', () => navigate('prev'));
    nextBtn.addEventListener('click', () => navigate('next'));

    carouselTrack.addEventListener('mousedown', handleDragStart);
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
    carouselTrack.addEventListener('touchstart', handleDragStart, { passive: true });
    document.addEventListener('touchmove', handleDragMove, { passive: false });
    document.addEventListener('touchend', handleDragEnd);
    
    // Enable touchpad/wheel horizontal navigation: only intercept mostly-horizontal gestures
    let wheelAccum = 0;
    let wheelTimer = null;
    function onWheelForCarousel(e) {
        // Determine dominant axis
        const absX = Math.abs(e.deltaX || 0);
        const absY = Math.abs(e.deltaY || 0);

        // If vertical scroll is dominant, allow page to scroll normally
        if (absY > absX && absY > 6) {
            // reset accumulator so a later horizontal gesture starts fresh
            wheelAccum = 0;
            return; // don't preventDefault
        }

        // At this point horizontal movement is dominant (or roughly equal)
        // We'll intercept and convert to carousel navigation.
        e.preventDefault();

        // Accumulate horizontal deltas (use sign of deltaX)
        const deltaX = e.deltaX || 0;
        wheelAccum += deltaX;

        const THRESH = 80; // pixels accumulated before switching slide
        if (wheelAccum > THRESH) {
            navigate('next');
            wheelAccum = 0;
        } else if (wheelAccum < -THRESH) {
            navigate('prev');
            wheelAccum = 0;
        }

        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(() => { wheelAccum = 0; }, 150);
    }

    // attach wheel handler to carousel track container (passive: false so we can preventDefault)
    carouselTrack.addEventListener('wheel', onWheelForCarousel, { passive: false });

    // Small hint to guide users: show then auto-hide
    const hintEl = document.getElementById('carousel-hint');
    function showHint() {
        if (!hintEl) return;
        hintEl.setAttribute('aria-hidden', 'false');
        hintEl.classList.add('visible');
        // auto-hide after 5.5s
        setTimeout(() => {
            hintEl.classList.remove('visible');
            hintEl.setAttribute('aria-hidden', 'true');
        }, 5500);
    }
    function hideHint() {
        if (!hintEl) return;
        hintEl.classList.remove('visible');
        hintEl.setAttribute('aria-hidden', 'true');
    }

    // hide hint when user interacts with carousel
    carouselTrack.addEventListener('click', hideHint);
    prevBtn.addEventListener('click', hideHint);
    nextBtn.addEventListener('click', hideHint);
    document.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') hideHint(); });

    // show the hint once on init
    showHint();

    window.addEventListener('resize', () => updateCarousel(true));
}

function renderPagination() {
    paginationCont.innerHTML = '';
    itemsData.forEach((_, index) => {
        const tab = document.createElement('div');
        tab.classList.add('pagination-tab');
        tab.addEventListener('click', () => {
            if (currentIndex !== index) {
                currentIndex = index;
                playTick();
                updateCarousel();
            }
        });
        paginationCont.appendChild(tab);
    });
}

function renderCarousel() {
    carouselTrack.innerHTML = '';

    itemsData.forEach((item, index) => {
        const wrapperEl = document.createElement('div');
        wrapperEl.classList.add('card-wrapper');
    // center each wrapper at 50% so transforms move them from the center
    wrapperEl.style.position = 'absolute';
    wrapperEl.style.left = '50%';
    wrapperEl.style.top = '50%';

        const titleEl = document.createElement('h3');
        titleEl.classList.add('carousel-title');
        titleEl.textContent = item.title;

        const cardEl = document.createElement('div');
        cardEl.classList.add('card');
        // encode image path to handle spaces
        const bgPath = encodeURI(item.bgUrl);
        cardEl.style.backgroundImage = `url("${bgPath}")`;
    // fallback background in case image fails to load
    cardEl.style.backgroundColor = '#111';

        // Add a stylish discover overlay (SVG target + label) - non-blocking (pointer-events:none)
        const overlayEl = document.createElement('div');
        overlayEl.className = 'discover-overlay';
        overlayEl.innerHTML = `
            <span class="discover-button" role="button" tabindex="0" aria-label="Open project">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="white" stroke-opacity="0.18" stroke-width="1.6" />
                    <circle cx="12" cy="12" r="5" stroke="white" stroke-opacity="0.22" stroke-width="1.6" />
                    <circle cx="12" cy="12" r="2" fill="white" />
                </svg>
                <span class="discover-label">Click to discover</span>
            </span>
        `;
        cardEl.appendChild(overlayEl);

        // make the discover button interactive: open project or select card
        const discoverBtn = overlayEl.querySelector('.discover-button');
        if (discoverBtn) {
            // allow pointer events on the button only
            discoverBtn.style.pointerEvents = 'auto';

            discoverBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                // if the project has an external page, open it; otherwise select
                if (item.url && item.url !== '#') {
                    window.open(item.url, '_blank');
                } else {
                    currentIndex = index;
                    playTick();
                    updateCarousel();
                }
            });

            // keyboard support for the overlay button
            discoverBtn.addEventListener('keydown', (evt) => {
                if (evt.key === 'Enter' || evt.key === ' ') {
                    evt.preventDefault();
                    discoverBtn.click();
                }
            });
        }

        wrapperEl.appendChild(titleEl);
        wrapperEl.appendChild(cardEl);

        wrapperEl.addEventListener('click', (e) => {
            if (startX !== currentX && Math.abs(currentX - startX) > 10) return;
            if (index === currentIndex) {
                if(item.url !== "#") window.open(item.url, '_blank'); 
            } else {
                currentIndex = index;
                playTick();
                updateCarousel();
            }
        });

        carouselTrack.appendChild(wrapperEl);
    });

    renderPagination();
    updateCarousel(true);
}

function updateCarousel(instant = false) {
    document.documentElement.style.setProperty('--accent-color', itemsData[currentIndex].color);

    const wrappers = document.querySelectorAll('.card-wrapper');
    const vw = window.innerWidth;
    const isMobile = vw <= 768;
    const currentCardWidth = isMobile ? 140 : 230;
    
    // FÓRMULA MÁGICA PARA 7 CARTAS:
    // Dividimos la mitad de la pantalla entre 3. Así, la carta que está a 3 posiciones
    // del centro quedará con su eje central JUSTO en el borde de tu pantalla.
    let xOffsetMultiplier = (vw / 2) / 3;
    
    // Mantenemos este seguro para que, si achicas mucho la ventana del PC, no se monten.
    xOffsetMultiplier = Math.max(xOffsetMultiplier, currentCardWidth + 15);

    wrappers.forEach((wrapper, index) => {
        let position = (index - currentIndex) % N;
        if (position < 0) position += N; 
        
        let dist = position;
        if (position > Math.floor(N / 2)) {
            dist = position - N;
        }

        const absDist = Math.abs(dist);
        wrapper.classList.toggle('center', dist === 0);

        // Mostrar solo 7 cartas (del centro hasta 3 a la izquierda y 3 a la derecha)
        if (absDist > 3) {
            wrapper.style.opacity = '0';
            wrapper.style.pointerEvents = 'none';
            wrapper.style.transform = `translateX(${dist * xOffsetMultiplier}px) translateY(-50%) translateZ(0) rotateY(0deg) scale(1)`;
            return;
        } else {
            wrapper.style.pointerEvents = 'auto';
        }

        const titleEl = wrapper.querySelector('.carousel-title');
        if (dist < 0) {
            titleEl.style.webkitMaskImage = 'linear-gradient(to right, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 95%)';
        } else if (dist > 0) {
            titleEl.style.webkitMaskImage = 'linear-gradient(to right, rgba(0,0,0,0) 5%, rgba(0,0,0,1) 80%)';
        } else {
            titleEl.style.webkitMaskImage = 'none';
        }

        // MATEMÁTICAS: Mismo tamaño, misma línea (0 profundidad), solo rotación
        let scale = 1; 
        let translateZ = 0; 
        let translateX = dist * xOffsetMultiplier; 
        let rotateY = dist * -15; 

        // TU PETICIÓN: Opacidad a todos menos al activo
        let opacity = 1;
        if (absDist === 0) {
            opacity = 1; // Activo al 100%
        } else {
            opacity = 0.5; // Todos los inactivos (incluidos los de los bordes) al 50%
        }

        let zIndex = 10 - absDist;

    wrapper.style.transition = instant ? 'none' : 'all 0.6s cubic-bezier(0.23, 1, 0.32, 1)';
    wrapper.style.transform = `translateX(${translateX}px) translateY(-50%) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
        wrapper.style.zIndex = zIndex;
        wrapper.style.opacity = opacity;
    });

    const tabs = document.querySelectorAll('.pagination-tab');
    tabs.forEach((tab, index) => {
        tab.classList.toggle('active', index === currentIndex);
    });
}

function handleDragStart(e) {
    isDragging = true;
    startX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
    currentX = startX;
}

function handleDragMove(e) {
    if (!isDragging) return;
    currentX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
    if (e.type === 'touchmove' && Math.abs(currentX - startX) > 10) {
        if(e.cancelable) e.preventDefault();
    }
}

function handleDragEnd() {
    if (!isDragging) return;
    isDragging = false;
    const deltaX = currentX - startX;
    if (Math.abs(deltaX) > dragThreshold) {
        if (deltaX > 0) navigate('prev');
        else navigate('next');
    }
}

function navigate(direction) {
    if (direction === 'next') currentIndex = (currentIndex + 1) % N;
    else if (direction === 'prev') currentIndex = (currentIndex - 1 + N) % N;
    playTick();
    updateCarousel();
}
// Initialize carousel when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCarousel);
} else {
    initCarousel();
}












(() => {
  const section = document.querySelector('.testimonial-section');
  if (!section) return;

    const container = section.querySelector('.testimonial-container');
    const track = section.querySelector('#testimonialTrack');
    let cards = Array.from(section.querySelectorAll('.testimonial-card'));
    let origCount = cards.length;

    // Create clones before and after the original items to enable seamless infinite scroll
    if (origCount > 0) {
        const originals = cards.slice();
        // prepend clones (reverse order so originals keep same visual order)
        for (let i = originals.length - 1; i >= 0; i--) {
            track.insertBefore(originals[i].cloneNode(true), track.firstChild);
        }
        // append clones
        for (let i = 0; i < originals.length; i++) {
            track.appendChild(originals[i].cloneNode(true));
        }
        // refresh cards list to include clones
        cards = Array.from(track.querySelectorAll('.testimonial-card'));
    }

  if (!container || !track || cards.length === 0) return;

  let currentTranslate = 0;
  let maxTranslate = 0;
  let isDragging = false;
  let startX = 0;
  let startTranslate = 0;
  let wheelTimeout = null;
  let rafId = null;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function measure() {
    maxTranslate = Math.max(0, track.scrollWidth - container.clientWidth);
    currentTranslate = clamp(currentTranslate, -maxTranslate, 0);
  }

  function setTranslate(value, instant = false) {
    measure();
    currentTranslate = clamp(value, -maxTranslate, 0);

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      track.style.transition = instant ? 'none' : 'transform 0.22s ease';
      track.style.transform = `translateX(${currentTranslate}px)`;
      updateActiveCard();
    });
  }

  function updateActiveCard() {
    const containerRect = container.getBoundingClientRect();
    const centerX = containerRect.left + containerRect.width / 2;

    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const distance = Math.abs(centerX - cardCenter);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    cards.forEach((card, index) => {
      card.classList.toggle('testimonial-card-active', index === closestIndex);
    });
  }

  function snapToClosest() {
    const containerRect = container.getBoundingClientRect();
    const centerX = containerRect.left + containerRect.width / 2;

        let bestIndex = 0;
        let bestDistance = Infinity;

        cards.forEach((card, idx) => {
            const rect = card.getBoundingClientRect();
            const cardCenter = rect.left + rect.width / 2;
            const distance = cardCenter - centerX;

            if (Math.abs(distance) < Math.abs(bestDistance)) {
                bestDistance = distance;
                bestIndex = idx;
            }
        });

        const bestCard = cards[bestIndex];
        if (!bestCard) return;

        const bestRect = bestCard.getBoundingClientRect();
        const bestCenter = bestRect.left + bestRect.width / 2;
        const delta = bestCenter - centerX;

        // Snap to the closest (could be a clone)
        setTranslate(currentTranslate - delta);

        // If we snapped to a cloned copy (not the middle/original set), normalize to the equivalent original
        if (origCount > 0) {
            const middleStart = origCount; // originals start index after prepended clones
            const middleEnd = origCount * 2 - 1;
            if (bestIndex < middleStart || bestIndex > middleEnd) {
                const logical = ((bestIndex - middleStart) % origCount + origCount) % origCount;
                const middleIndex = middleStart + logical;
                // after the transition finishes, jump to the middle original without animation
                setTimeout(() => {
                    const rectMiddle = cards[middleIndex].getBoundingClientRect();
                    const center = rectMiddle.left + rectMiddle.width / 2;
                    const deltaMiddle = center - centerX;
                    setTranslate(currentTranslate - deltaMiddle, true);
                }, 260);
            }
        }
  }

    /* ---------- Autoplay (slow) for testimonials ---------- */
    const AUTOPLAY_DELAY = 7000; // legacy interval delay (unused when continuous)
    let autoplayId = null;
    // continuous autoplay variables
    let continuousRAF = null;
    let lastRAFTime = 0;
    const CONTINUOUS_SPEED = 28; // px per second (adjust for faster/slower)
    let continuousBase = 0; // translate value at which the middle originals start

    function getActiveIndex() {
        const containerRect = container.getBoundingClientRect();
        const centerX = containerRect.left + containerRect.width / 2;
        let closestIndex = 0;
        let closestDistance = Infinity;
        cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            const cardCenter = rect.left + rect.width / 2;
            const distance = Math.abs(centerX - cardCenter);
            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = index;
            }
        });
        if (origCount > 0) {
            // map to logical index within the original set
            const logical = ((closestIndex - origCount) % origCount + origCount) % origCount;
            return logical;
        }
        return closestIndex;
    }

    function goToIndex(index) {
        const containerRect = container.getBoundingClientRect();
        const centerX = containerRect.left + containerRect.width / 2;
        if (origCount > 0) {
            const middleStart = origCount;
            // candidate positions: middle, left clone, right clone
            const candidates = [middleStart + index, middleStart + index - origCount, middleStart + index + origCount];
            let bestIdx = candidates[0];
            let bestDist = Infinity;
            candidates.forEach((ci) => {
                const c = cards[ci];
                if (!c) return;
                const rect = c.getBoundingClientRect();
                const cardCenter = rect.left + rect.width / 2;
                const dist = Math.abs(centerX - cardCenter);
                if (dist < bestDist) { bestDist = dist; bestIdx = ci; }
            });
            const rect = cards[bestIdx].getBoundingClientRect();
            const cardCenter = rect.left + rect.width / 2;
            const delta = cardCenter - centerX;
            setTranslate(currentTranslate - delta);
            return;
        }
        if (!cards[index]) return;
        const rect = cards[index].getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const delta = cardCenter - centerX;
        setTranslate(currentTranslate - delta);
    }

    function continuousStep(ts) {
        if (!lastRAFTime) lastRAFTime = ts;
        const dt = (ts - lastRAFTime) / 1000; // seconds
        lastRAFTime = ts;
        if (!isDragging) {
            // advance leftwards
            currentTranslate -= CONTINUOUS_SPEED * dt;
            // apply transform directly (bypass clamp to allow wrap handling)
            track.style.transition = 'none';
            track.style.transform = `translateX(${currentTranslate}px)`;

            // compute originals width (we cloned so track contains 3 sets)
            const totalWidth = track.scrollWidth;
            const originalsWidth = totalWidth / 3;

            // if we've moved past one originalsWidth to the left relative to base, jump forward by originalsWidth
            if (currentTranslate <= continuousBase - originalsWidth) {
                currentTranslate += originalsWidth;
                // immediately apply the corrected transform
                track.style.transition = 'none';
                track.style.transform = `translateX(${currentTranslate}px)`;
            }
        }
        continuousRAF = requestAnimationFrame(continuousStep);
    }

    function startAutoplay() {
        // stop any interval based autoplay
        if (autoplayId) { clearInterval(autoplayId); autoplayId = null; }
        if (continuousRAF) return;
        lastRAFTime = 0;
        continuousRAF = requestAnimationFrame(continuousStep);
    }

    function stopAutoplay() {
        if (autoplayId) { clearInterval(autoplayId); autoplayId = null; }
        if (continuousRAF) { cancelAnimationFrame(continuousRAF); continuousRAF = null; lastRAFTime = 0; }
    }

    // Pause autoplay while the user hovers or drags
    container.addEventListener('mouseenter', stopAutoplay);
    container.addEventListener('mouseleave', () => { if (!isDragging) startAutoplay(); });
    container.addEventListener('pointerdown', () => stopAutoplay());
    window.addEventListener('pointerup', () => { if (!isDragging) startAutoplay(); });

    container.addEventListener('pointerdown', (e) => {
        // don't start dragging when interacting with interactive controls inside a card
        if (e.target.closest && e.target.closest('.testimonial-toggle, button, a, .discover-button')) return;
        isDragging = true;
        startX = e.clientX;
        startTranslate = currentTranslate;
        container.setPointerCapture?.(e.pointerId);
    });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const delta = e.clientX - startX;
    setTranslate(startTranslate + delta, true);
  });

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    snapToClosest();
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  container.addEventListener('wheel', (e) => {
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);

    if (absY > absX && !e.shiftKey) return;

    e.preventDefault();

    const delta = e.shiftKey && absX < absY ? e.deltaY : e.deltaX;
    setTranslate(currentTranslate - delta, true);

    clearTimeout(wheelTimeout);
    wheelTimeout = setTimeout(() => {
      snapToClosest();
    }, 120);
  }, { passive: false });

  window.addEventListener('resize', () => {
    measure();
    setTranslate(currentTranslate, true);
  });

  measure();
  setTranslate(0, true);
    // If we created clones, center the first original item (so the visible set starts on the original items)
    if (origCount > 0) {
        const middleStart = origCount;
        const firstOriginal = cards[middleStart];
        if (firstOriginal) {
            const containerRect = container.getBoundingClientRect();
            const centerX = containerRect.left + containerRect.width / 2;
            const rect = firstOriginal.getBoundingClientRect();
            const delta = rect.left + rect.width / 2 - centerX;
            setTranslate(currentTranslate - delta, true);
                    // set base translate used for continuous wrapping
                    continuousBase = currentTranslate;
        }
    }
    // start autoplay after initial layout
    try { startAutoplay(); } catch (e) { /* noop if autoplay functions missing */ }

    // Pause autoplay when the document is not visible (tab hidden) to save resources
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopAutoplay();
        else startAutoplay();
    });
})();


/* =========================================
   CONTACT SECTION REVEAL ANIMATION
========================================= */

(() => {
  const cards = document.querySelectorAll('.contact-card');
  if (!cards.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = "1";
        entry.target.style.transform = "translateY(0)";
      }
    });
  }, { threshold: 0.2 });

  cards.forEach((card, i) => {
    card.style.opacity = "0";
    card.style.transform = "translateY(40px)";
    card.style.transition = `all 0.6s cubic-bezier(0.23, 1, 0.32, 1) ${i * 0.08}s`;
    observer.observe(card);
  });
})();


/* ---------- Project gallery carousel initializer ---------- */
(function() {
    const carousel = document.querySelector('.project-carousel');
    if (!carousel) return;

    const track = carousel.querySelector('.pc-track');
    const items = Array.from(carousel.querySelectorAll('.pc-item'));
    const prev = carousel.querySelector('.pc-prev');
    const next = carousel.querySelector('.pc-next');
    const viewport = carousel.querySelector('.pc-viewport');

    if (!track || items.length === 0) return;

    let idx = 0;
    let animating = false;
    const GAP = 16; // must match CSS gap

    function update() {
        if (!items[idx]) return;
        const vpRect = viewport.getBoundingClientRect();
        const itemRect = items[idx].getBoundingClientRect();
        // compute desired transform so that item is centered in viewport
        const offset = (itemRect.left - vpRect.left) - (vpRect.width - itemRect.width) / 2;
        const currentTransform = getCurrentTranslateX(track);
        const target = currentTransform - offset;
        track.style.transition = 'transform 0.45s cubic-bezier(0.22,1,0.36,1)';
        track.style.transform = `translateX(${target}px)`;
    }

    function getCurrentTranslateX(el) {
        const st = window.getComputedStyle(el);
        const tr = st.transform || 'none';
        if (tr === 'none') return 0;
        const match = tr.match(/matrix\(([^,]+),[^,]+,[^,]+,[^,]+,\s*([^,]+),\s*([^\)]+)\)/);
        if (match) return parseFloat(match[5]);
        // fallback for matrix3d
        const m3 = tr.match(/matrix3d\((.+)\)/);
        if (m3) {
            const parts = m3[1].split(',');
            return parseFloat(parts[12]);
        }
        return 0;
    }

    function go(delta) {
        if (animating) return;
        idx = (idx + delta + items.length) % items.length;
        update();
    }

    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));

    // basic drag support (pointer)
    let dragging = false, startX = 0, startTx = 0;
    viewport.addEventListener('pointerdown', (e) => {
        dragging = true;
        startX = e.clientX;
        startTx = getCurrentTranslateX(track);
        track.style.transition = 'none';
        viewport.setPointerCapture?.(e.pointerId);
    });
    window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        track.style.transform = `translateX(${startTx + dx}px)`;
    });
    window.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        dragging = false;
        // snap to the closest item
        const vpRect = viewport.getBoundingClientRect();
        let closest = 0; let best = Infinity;
        items.forEach((it, i) => {
            const r = it.getBoundingClientRect();
            const center = r.left + r.width/2;
            const distance = Math.abs((vpRect.left + vpRect.width/2) - center);
            if (distance < best) { best = distance; closest = i; }
        });
        idx = closest; update();
    });

    // autoplay (small interval) with pause on hover
    let autoId = null;
    function startAuto() { if (autoId) return; autoId = setInterval(() => go(1), 3500); }
    function stopAuto() { if (!autoId) return; clearInterval(autoId); autoId = null; }
    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);

    window.addEventListener('resize', () => { /* recompute positions */ update(); });

    // initial center first item
    setTimeout(() => { update(); startAuto(); }, 80);

})();


    /* ---------- Testimonial expand/collapse toggles ---------- */
    (function() {
        const toggles = Array.from(document.querySelectorAll('.testimonial-toggle'));
        if (!toggles.length) return;

        toggles.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = btn.closest('.testimonial-card');
                if (!card) return;
                const expanded = card.classList.toggle('expanded');
                btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
                btn.textContent = expanded ? 'See less' : 'See more';
                // smooth scroll card into view when expanded (if partially off-screen)
                if (expanded) {
                    const rect = card.getBoundingClientRect();
                    if (rect.top < 80 || rect.bottom > (window.innerHeight || document.documentElement.clientHeight) - 80) {
                        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            });
        });

    })();


/* Smooth same-page anchor scrolling with header offset */
(function() {
    // only run on pages that include the sections
    const header = document.querySelector('header');
    const headerOffset = () => (header ? header.offsetHeight + 24 : 24);

    function smoothScrollToId(id) {
        if (!id) return;
        const el = document.getElementById(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const targetY = window.scrollY + rect.top - headerOffset();
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    }

    document.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a) return;
        const href = a.getAttribute('href');
        if (!href || href === '#') return;
        // if it's a same-page anchor (no path), handle it
        if (href.startsWith('#')) {
            const id = href.slice(1);
            const el = document.getElementById(id);
            if (el) {
                e.preventDefault();
                // small timeout to allow focus changes if any
                setTimeout(() => smoothScrollToId(id), 0);
            }
        }
    });
})();