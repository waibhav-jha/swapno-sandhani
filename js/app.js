/**
 * SWAPNO SANDHANI (DREAM ~ FINDER) • CLIENT APPLICATION
 * Features: Lenis Smooth Scroll, GSAP ScrollTrigger, 225-Item Masonry Gallery,
 * Fullscreen Provenance Lightbox, WhatsApp Direct Booking
 */

document.addEventListener('DOMContentLoaded', () => {
  initSmoothScroll();
  initGallerySystem();
  initLightbox();
  initBookingForm();
  initScrollAnimations();
});

/* ==========================================================================
   1. LENIS SMOOTH SCROLL & SCROLL SPY
   ========================================================================== */
let lenis = null;

function initSmoothScroll() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Sync Lenis with GSAP ScrollTrigger if present
    if (typeof ScrollTrigger !== 'undefined') {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }
  }

  // Smooth scroll anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { offset: -30 });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });
}

/* ==========================================================================
   2. 225-ITEM MASONRY GALLERY SYSTEM
   ========================================================================== */
let currentCategory = 'all';
let searchQuery = '';
let visibleCount = 24;
const CHUNK_SIZE = 24;
let filteredCatalog = [];

function initGallerySystem() {
  const catalog = window.SWAPNO_CATALOG || [];
  filteredCatalog = [...catalog];

  const galleryGrid = document.getElementById('masonryGalleryGrid');
  const filterTabs = document.querySelectorAll('.filter-pill-btn');
  const searchInput = document.getElementById('gallerySearchInput');
  const loadMoreBtn = document.getElementById('loadMoreGalleryBtn');

  if (!galleryGrid) return;

  updateRootTabCounts();
  renderGalleryItems();

  function updateRootTabCounts() {
    const counts = { all: catalog.length, marriage: 0, celebrity: 0, fashion: 0, interior: 0 };
    catalog.forEach(it => { if (counts[it.category] !== undefined) counts[it.category]++; });

    filterTabs.forEach(tab => {
      const cat = tab.getAttribute('data-category');
      if (cat === 'all') tab.textContent = `All Productions (${counts.all})`;
      else if (cat === 'marriage') tab.textContent = `Marriage Shoots (${counts.marriage})`;
      else if (cat === 'celebrity') tab.textContent = `Celebrity Shoots (${counts.celebrity})`;
      else if (cat === 'fashion') tab.textContent = `Fashion Shoots (${counts.fashion})`;
      else if (cat === 'interior') tab.textContent = `Heritage Interiors (${counts.interior})`;
    });
  }

  // Filter Tab Click Handlers
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentCategory = tab.getAttribute('data-category');
      applyFilters();
    });
  });

  // Search input handler
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      applyFilters();
    });
  }

  // Load More button
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      visibleCount += CHUNK_SIZE;
      renderGalleryItems();
    });
  }
}

function applyFilters() {
  const catalog = window.SWAPNO_CATALOG || [];
  
  filteredCatalog = catalog.filter(item => {
    const matchesCategory = (currentCategory === 'all') || (item.category === currentCategory);
    const matchesSearch = !searchQuery || 
      item.title.toLowerCase().includes(searchQuery) ||
      item.origin.toLowerCase().includes(searchQuery) ||
      item.categoryLabel.toLowerCase().includes(searchQuery) ||
      item.id.toLowerCase().includes(searchQuery);

    return matchesCategory && matchesSearch;
  });

  visibleCount = CHUNK_SIZE;
  renderGalleryItems();
}

function renderGalleryItems() {
  const galleryGrid = document.getElementById('masonryGalleryGrid');
  const loadMoreWrap = document.getElementById('loadMoreWrap');
  const loadMoreBtn = document.getElementById('loadMoreGalleryBtn');
  const countBadge = document.getElementById('galleryCountBadge');

  if (!galleryGrid) return;

  if (countBadge) {
    countBadge.textContent = `Showing ${Math.min(visibleCount, filteredCatalog.length)} of ${filteredCatalog.length} Sets`;
  }

  const itemsToRender = filteredCatalog.slice(0, visibleCount);

  if (itemsToRender.length === 0) {
    galleryGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
        <p style="font-size: 16px; margin-bottom: 8px;">No shoot sets found matching your search.</p>
        <p style="font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;">Try selecting "All Productions" or clearing the search keyword.</p>
      </div>
    `;
    if (loadMoreWrap) loadMoreWrap.style.display = 'none';
    return;
  }

  galleryGrid.innerHTML = itemsToRender.map((item, index) => `
    <div class="masonry-item" data-index="${index}" onclick="openLightbox(${index})">
      <img src="${item.src}" alt="${item.title}" loading="lazy" onerror="this.src='https://picsum.photos/seed/${item.id}/600/800'">
      <div class="masonry-item-info">
        <div class="item-title-text">${item.title}</div>
        <div class="item-category-tag">${item.category.toUpperCase()}</div>
      </div>
    </div>
  `).join('');

  // Handle Load More button visibility & count
  if (loadMoreWrap && loadMoreBtn) {
    const remaining = filteredCatalog.length - visibleCount;
    if (remaining > 0) {
      loadMoreWrap.style.display = 'block';
      loadMoreBtn.textContent = `Load More Artifacts (${remaining} Remaining)`;
    } else {
      loadMoreWrap.style.display = 'none';
    }
  }

  // Refresh ScrollTrigger calculations after DOM change
  if (typeof ScrollTrigger !== 'undefined') {
    ScrollTrigger.refresh();
  }
}

/* ==========================================================================
   3. FULLSCREEN PROVENANCE LIGHTBOX SYSTEM
   ========================================================================== */
let activeLightboxIndex = 0;

function initLightbox() {
  const modal = document.getElementById('lightboxModal');
  const closeBtn = document.getElementById('lightboxCloseBtn');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');

  if (!modal) return;

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if (prevBtn) prevBtn.addEventListener('click', () => navigateLightbox(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => navigateLightbox(1));

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigateLightbox(-1);
    if (e.key === 'ArrowRight') navigateLightbox(1);
  });

  // Close when clicking media viewport background (outside drawer and image)
  const mediaViewport = document.getElementById('lightboxMediaViewport');
  if (mediaViewport) {
    mediaViewport.addEventListener('click', (e) => {
      if (e.target === mediaViewport) closeLightbox();
    });
  }
}

window.openLightbox = function(index) {
  if (index < 0 || index >= filteredCatalog.length) return;
  activeLightboxIndex = index;
  updateLightboxContent();

  const modal = document.getElementById('lightboxModal');
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  }
};

window.openHeroLightbox = function(src, title, category, origin, lighting) {
  const modal = document.getElementById('lightboxModal');
  if (!modal) return;

  const imgEl = document.getElementById('lightboxActiveImg');
  const tagEl = document.getElementById('lightboxTag');
  const titleEl = document.getElementById('lightboxTitle');
  const originEl = document.getElementById('lightboxOrigin');
  const lightingEl = document.getElementById('lightboxLighting');
  const notesEl = document.getElementById('lightboxNotes');

  if (imgEl) imgEl.src = src;
  if (tagEl) tagEl.textContent = category || 'Featured Shooting Set';
  if (titleEl) titleEl.textContent = title || 'Swapno Sandhani Heritage Set';
  if (originEl) originEl.textContent = origin || 'Bengal & Pan-Indian Antiquities';
  if (lightingEl) lightingEl.textContent = lighting || 'Natural Diffused North Daylight • 180 sq.m.';
  if (notesEl) notesEl.textContent = 'Part of the 30-year living collection curated by Indrakshi & Vinay at 12 Deshapriya Park Road, Kolkata.';

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
};

function closeLightbox() {
  const modal = document.getElementById('lightboxModal');
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
  }
}

function navigateLightbox(direction) {
  if (filteredCatalog.length === 0) return;
  activeLightboxIndex = (activeLightboxIndex + direction + filteredCatalog.length) % filteredCatalog.length;
  updateLightboxContent();
}

function updateLightboxContent() {
  const item = filteredCatalog[activeLightboxIndex];
  if (!item) return;

  const imgEl = document.getElementById('lightboxActiveImg');
  const tagEl = document.getElementById('lightboxTag');
  const titleEl = document.getElementById('lightboxTitle');
  const originEl = document.getElementById('lightboxOrigin');
  const lightingEl = document.getElementById('lightboxLighting');
  const notesEl = document.getElementById('lightboxNotes');
  const counterEl = document.getElementById('lightboxCounter');

  if (imgEl) {
    imgEl.style.opacity = '0.35';
    imgEl.src = item.src;
    imgEl.alt = item.title;
    imgEl.onload = () => {
      imgEl.style.opacity = '1';
    };
  }
  if (tagEl) tagEl.textContent = item.categoryLabel;
  if (titleEl) titleEl.textContent = item.title;
  if (originEl) originEl.textContent = item.origin;
  if (lightingEl) lightingEl.textContent = item.lightingSpecs;
  if (notesEl) notesEl.textContent = item.custodianNotes;
  if (counterEl) counterEl.textContent = `${activeLightboxIndex + 1} / ${filteredCatalog.length}`;

  // Preload adjacent images for smooth next/prev
  const nextItem = filteredCatalog[(activeLightboxIndex + 1) % filteredCatalog.length];
  const prevItem = filteredCatalog[(activeLightboxIndex - 1 + filteredCatalog.length) % filteredCatalog.length];
  if (nextItem) new Image().src = nextItem.src;
  if (prevItem) new Image().src = prevItem.src;
}

window.copyRootSetInfo = function() {
  const item = filteredCatalog[activeLightboxIndex];
  if (!item) return;
  const shareText = `Swapno Sandhani (Dream ~ Finder) Shoot Set\n` +
    `Title: ${item.title}\n` +
    `Category: ${item.categoryLabel || item.category}\n` +
    `Lighting: ${item.lightingSpecs}\n` +
    `Location: 12 Deshapriya Park Road, Kolkata 700026\n` +
    `Bookings: +91 85848 32277 / +91 97484 86524`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareText).then(() => {
      showRootToast("Set specs copied to clipboard! 📋");
    }).catch(() => {
      showRootToast("Contact: +91 85848 32277");
    });
  } else {
    showRootToast("Contact: +91 85848 32277");
  }
};

function showRootToast(msg) {
  const toast = document.getElementById('rootToastNotification');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2600);
}

window.inquireAboutItem = function() {
  const item = filteredCatalog[activeLightboxIndex];
  closeLightbox();
  
  const inquirySection = document.getElementById('inquiry');
  const notesField = document.getElementById('shootRequirements');
  
  if (inquirySection) {
    inquirySection.scrollIntoView({ behavior: 'smooth' });
  }
  if (notesField && item) {
    notesField.value = `Interested in shooting set / curio: ${item.title} (${item.origin}) - ${item.categoryLabel}`;
    notesField.focus();
  }
};

/* ==========================================================================
   4. WHATSAPP DIRECT BOOKING & INQUIRY FORM
   ========================================================================== */
function initBookingForm() {
  const form = document.getElementById('shootBookingForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('productionName')?.value || 'Guest';
    const phone = document.getElementById('productionPhone')?.value || '';
    const shootType = document.getElementById('shootType')?.value || 'Film / Ad Shoot';
    const shootDate = document.getElementById('shootDate')?.value || 'Upcoming Dates';
    const crewSize = document.getElementById('crewSize')?.value || '10-25 Crew';
    const requirements = document.getElementById('shootRequirements')?.value || 'Standard Recce & Space Inquiry';

    // Format WhatsApp message
    const message = `*SWAPNO SANDHANI SHOOT INQUIRY*%0A` +
      `------------------------------------%0A` +
      `*Client / Production:* ${encodeURIComponent(name)}%0A` +
      `*Contact Phone:* ${encodeURIComponent(phone)}%0A` +
      `*Shoot Category:* ${encodeURIComponent(shootType)}%0A` +
      `*Preferred Dates:* ${encodeURIComponent(shootDate)}%0A` +
      `*Crew Capacity:* ${encodeURIComponent(crewSize)}%0A` +
      `*Specific Details:* ${encodeURIComponent(requirements)}%0A` +
      `------------------------------------%0A` +
      `_Location: 12 Deshapriya Park Road, Kolkata 700026_%0A` +
      `_Contacts: +91 85848 32277 / +91 97484 86524_`;

    const whatsappUrl = `https://wa.me/918584832277?text=${message}`;

    // Open WhatsApp
    window.open(whatsappUrl, '_blank');

    // UI Feedback
    showToast('Inquiry pre-filled! Connecting with +91 85848 32277 & +91 97484 86524.');
  });
}

function showToast(msg) {
  let toast = document.getElementById('siteToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'siteToast';
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: var(--bg-surface-elevated);
      color: var(--text-primary);
      border: 1px solid var(--accent-crimson);
      box-shadow: 0 10px 30px rgba(0,0,0,0.8);
      padding: 14px 24px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      z-index: 999999;
      letter-spacing: 0.5px;
      transition: opacity 0.3s ease, transform 0.3s ease;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  toast.style.transform = 'translateY(0)';

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
  }, 4500);
}

/* ==========================================================================
   5. GSAP SCROLLTRIGGER & CHOREOGRAPHY
   ========================================================================== */
function initScrollAnimations() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || typeof gsap === 'undefined') return;

  // Staggered reveal for section headings
  gsap.utils.toArray('.section-heading').forEach(heading => {
    gsap.from(heading, {
      y: 30,
      opacity: 0,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: heading,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    });
  });

  // Subtle parallax for mosaic cells
  gsap.utils.toArray('.mosaic-cell img').forEach(img => {
    gsap.to(img, {
      yPercent: 4,
      ease: 'none',
      scrollTrigger: {
        trigger: img,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.5
      }
    });
  });
}
