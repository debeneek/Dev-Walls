const ACCESS_KEY = 'x4GODudnZoLMo5d4i9EbiAB0lkjL7SXrUcneU7Diba8';
const PER_PAGE = 12;

let wallpapers = [];
let personalWalls = [];
let personalLoaded = false;
let page = 1;
let totalPages = 1;
let isLoading = false;
let category = 'All';
let device = 'All';
let query = '';
let showSaved = false;
let current = null;
let searchDebounce = null;

const saved = new Set(JSON.parse(localStorage.getItem('devwalls-saved') || '[]'));
const $ = s => document.querySelector(s);
const gallery = $('#gallery');
const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

const categoryQueries = {
  Nature: '1499877',
  Minimal: '1130917',
  Dark: '1127828'
};

async function fetchFromAPI(endpoint, params = {}) {
  const url = new URL(`https://api.unsplash.com${endpoint}`);
  url.searchParams.set('client_id', ACCESS_KEY);
  url.searchParams.set('per_page', PER_PAGE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Unsplash API error: ${res.status}`);
  return res.json();
}

function normalizePhoto(p) {
  const isPortrait = p.width < p.height;
  return {
    id: p.id,
    title: p.alt_description || p.description || 'Untitled',
    category: guessCategory(p),
    tags: (p.tags || []).slice(0, 4).map(t => t.title || t.type),
    device: isPortrait ? 'Mobile' : 'Desktop',
    size: `${p.width} × ${p.height}`,
    w: p.width,
    h: p.height,
    popularity: Math.floor(Math.random() * 30) + 70,
    photo: p.urls.regular,
    fullUrl: p.urls.full,
    user: p.user?.name || 'Unknown',
    unsplashId: p.id,
    unsplashLink: p.links?.html || '#'
  };
}

function guessCategory(p) {
  const desc = (p.alt_description || p.description || '').toLowerCase();
  const topic = (p.tags || []).map(t => (t.title || '').toLowerCase()).join(' ');
  const all = desc + ' ' + topic;
  if (/mountain|forest|ocean|sea|lake|river|nature|tree|flower|sunset|sunrise|sky|cloud|space|galaxy|star|aurora/.test(all)) return 'Nature';
  if (/minimal|clean|simple|white|solid/.test(all)) return 'Minimal';
  if (/dark|black|moody|night|shadow/.test(all)) return 'Dark';
  return 'Nature';
}

const REPO_OWNER = 'debeneek';
const REPO_NAME = 'Dev-Walls';

async function loadPersonal() {
  if (personalLoaded) return;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/personal`);
    if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
    const files = await res.json();
    const images = files.filter(f => /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(f.name));
    personalWalls = images.map(f => {
      const baseName = f.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
      const isMobile = /mobile|portrait|phone|\(\d+\)\.png$/i.test(f.name) && /\.png$/i.test(f.name);
      return {
        id: f.sha,
        title: baseName,
        category: 'Personal',
        tags: ['personal', 'curated'],
        device: isMobile ? 'Mobile' : 'Desktop',
        size: 'Original',
        w: 1920,
        h: 1080,
        popularity: 60,
        photo: f.download_url,
        fullUrl: f.download_url,
        user: 'debeneek',
        unsplashId: null,
        unsplashLink: null,
        isPersonal: true
      };
    });
    personalLoaded = true;
  } catch (err) {
    console.error('Failed to load personal wallpapers:', err);
    toast('Could not load personal collection');
  }
}

function getImageUrl(wall, width = 900) {
  if (wall.photo && wall.photo.includes('unsplash.com')) {
    const base = wall.photo.split('?')[0];
    return `${base}?auto=format&fit=crop&w=${width}&q=88`;
  }
  return wall.photo;
}

async function loadPage(append = false) {
  if (category === 'Personal') {
    showLoadState(true);
    await loadPersonal();
    showLoadState(false);
    render();
    return;
  }
  if (isLoading || page > totalPages || $('#wallpaperDialog').open) return;
  isLoading = true;
  showLoadState(true);

  try {
    let data;
    if (query) {
      data = await fetchFromAPI('/search/photos', {
        query,
        page,
        order_by: 'relevant'
      });
      totalPages = data.total_pages;
      const normalized = data.results.map(normalizePhoto);
      if (append) {
        wallpapers.push(...normalized);
      } else {
        wallpapers = normalized;
      }
    } else if (category !== 'All') {
      const collectionId = categoryQueries[category];
      if (collectionId) {
        data = await fetchFromAPI(`/collections/${collectionId}/photos`, {
          page
        });
        const photos = Array.isArray(data) ? data : [];
        const normalized = photos.map(normalizePhoto);
        if (append) {
          wallpapers.push(...normalized);
        } else {
          wallpapers = normalized;
        }
        totalPages = normalized.length < PER_PAGE ? page : 50;
      } else {
        data = await fetchFromAPI('/search/photos', {
          query: category.toLowerCase(),
          page,
          order_by: 'latest'
        });
        totalPages = data.total_pages;
        const normalized = data.results.map(normalizePhoto);
        if (append) {
          wallpapers.push(...normalized);
        } else {
          wallpapers = normalized;
        }
      }
      if (append) {
        wallpapers.push(...normalized);
      } else {
        wallpapers = normalized;
      }
    } else {
      data = await fetchFromAPI('/photos', {
        page,
        order_by: 'popular'
      });
      totalPages = 999;
      const normalized = data.map(normalizePhoto);
      if (append) {
        wallpapers.push(...normalized);
      } else {
        wallpapers = normalized;
      }
    }
    page++;
  } catch (err) {
    console.error('Failed to fetch wallpapers:', err);
    toast('Failed to load wallpapers. Check your connection.');
  } finally {
    isLoading = false;
    showLoadState(false);
    render();
  }
}

function showLoadState(loading) {
  const btn = $('#loadMore');
  if (loading) {
    btn.disabled = true;
    btn.innerHTML = '<span class="loading-spinner"></span> Loading...';
  } else {
    btn.disabled = false;
    btn.innerHTML = '<span>Explore more walls</span> <i>↓</i>';
  }
}

function filtered() {
  let source = category === 'Personal' ? personalWalls : wallpapers;
  let list = source.filter(w =>
    (category === 'Personal' || category === 'All' || w.category === category) &&
    (device === 'All' || w.device === device) &&
    (!showSaved || saved.has(w.id))
  );
  const sort = $('#sortSelect').value;
  return list.sort((a, b) =>
    sort === 'resolution' ? b.w * b.h - a.w * a.h :
    sort === 'newest' ? 0 :
    b.popularity - a.popularity
  );
}

function render() {
  const list = filtered();
  gallery.innerHTML = '';

  if (list.length === 0 && !isLoading) {
    $('#emptyState').hidden = false;
    if (category === 'Personal') {
      $('#emptyState').querySelector('h3').textContent = 'No personal wallpapers yet';
      $('#emptyState').querySelector('p').textContent = 'Wallpapers will appear here once added to the repository.';
    } else {
      $('#emptyState').querySelector('h3').textContent = 'No walls found';
      $('#emptyState').querySelector('p').textContent = 'Try another keyword or clear your filters.';
    }
    $('#savedCount').textContent = saved.size;
    return;
  }

  $('#emptyState').hidden = true;

  const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Crect fill='%232a2a2a' width='600' height='400'/%3E%3Ctext fill='%23666' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle' dy='.3em'%3EImage unavailable%3C/text%3E%3C/svg%3E";

  list.forEach((w, i) => {
    const card = document.createElement('article');
    card.className = 'wall-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `View ${esc(w.title)}`);
    const imgSrc = getImageUrl(w, w.device === 'Mobile' ? 700 : 1100);
    card.innerHTML = `
      <img src="${imgSrc}" alt="${esc(w.title)}" loading="lazy"
        onerror="this.onerror=null;this.src='${fallbackSvg}'">
      <div class="card-shade"></div>
      <button class="save-card ${saved.has(w.id) ? 'saved' : ''}" aria-label="Save ${esc(w.title)}">
        ${saved.has(w.id) ? '♥' : '♡'}
      </button>
      <span class="resolution-badge">${w.w >= 7000 ? '8K' : w.w >= 3800 ? '4K' : 'HD'}</span>`;
    card.addEventListener('click', e => {
      if (e.target.closest('.save-card')) toggleSave(w.id);
      else openWall(w);
    });
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openWall(w);
      }
    });
    gallery.appendChild(card);
  });

  $('#savedCount').textContent = saved.size;
  $('#loadMore').hidden = category === 'Personal' || showSaved || page > totalPages;
}

function toggleSave(id) {
  saved.has(id) ? saved.delete(id) : saved.add(id);
  try {
    localStorage.setItem('devwalls-saved', JSON.stringify([...saved]));
  } catch (e) {
    toast('Storage full — remove some saved walls');
    saved.has(id) ? saved.delete(id) : saved.add(id);
    return;
  }
  render();
  if (current?.id === id) $('#dialogSave').textContent = saved.has(id) ? '♥' : '♡';
  toast(saved.has(id) ? 'Saved to your collection' : 'Removed from saved');
}

function resetAndLoad() {
  wallpapers = [];
  page = 1;
  totalPages = 1;
  loadPage(false);
}

function clearAll() {
  category = 'All';
  device = 'All';
  query = '';
  showSaved = false;
  $('#searchInput').value = '';
  document.querySelectorAll('.category').forEach(b => b.classList.toggle('active', b.dataset.category === 'All'));
  document.querySelectorAll('[data-device]').forEach(b => b.classList.toggle('active', b.dataset.device === 'All'));
  resetAndLoad();
}

document.querySelectorAll('.category').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.category').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  category = b.dataset.category;
  showSaved = false;
  resetAndLoad();
  $('#collections').scrollIntoView({ behavior: 'smooth' });
}));

document.querySelectorAll('[data-device]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-device]').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  device = b.dataset.device;
  render();
}));

$('#searchForm').addEventListener('submit', e => {
  e.preventDefault();
  query = $('#searchInput').value.trim();
  showSaved = false;
  resetAndLoad();
  $('#collections').scrollIntoView({ behavior: 'smooth' });
});

$('#searchInput').addEventListener('input', e => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    query = e.target.value.trim();
    if (query.length >= 2 || query.length === 0) {
      showSaved = false;
      resetAndLoad();
    }
  }, 500);
});

document.querySelectorAll('[data-query]').forEach(b => b.addEventListener('click', () => {
  $('#searchInput').value = b.dataset.query;
  query = b.dataset.query;
  showSaved = false;
  resetAndLoad();
  $('#collections').scrollIntoView({ behavior: 'smooth' });
}));

$('#sortSelect').addEventListener('change', render);

$('#savedButton').addEventListener('click', () => {
  showSaved = !showSaved;
  query = '';
  $('#searchInput').value = '';
  if (!showSaved) {
    category = 'All';
    device = 'All';
    document.querySelectorAll('.category').forEach(b => b.classList.toggle('active', b.dataset.category === 'All'));
    document.querySelectorAll('[data-device]').forEach(b => b.classList.toggle('active', b.dataset.device === 'All'));
    resetAndLoad();
  } else {
    render();
  }
  $('#collections').scrollIntoView({ behavior: 'smooth' });
  toast(showSaved ? 'Showing your saved walls' : 'Showing all walls');
});

$('#emptyClear').onclick = clearAll;

$('#loadMore').addEventListener('click', () => {
  if (page > totalPages) {
    toast("You've seen it all! Try a different search.");
    return;
  }
  loadPage(true);
});

const scrollObserver = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && !isLoading && !showSaved && page <= totalPages && !$('#wallpaperDialog').open) {
    loadPage(true);
  }
}, { rootMargin: '400px' });

scrollObserver.observe($('#loadMore'));

function openWall(w) {
  current = w;
  const imgSrc = getImageUrl(w, 1600);
  $('#dialogImage').src = imgSrc;
  $('#dialogImage').alt = w.title;
  $('#dialogCategory').textContent = `${w.category} · ${w.device}`;
  $('#dialogTitle').textContent = w.title;
  $('#dialogMeta').textContent = `Original: ${w.size} · By ${w.user}`;
  $('#dialogSource').href = w.unsplashLink || '#';
  $('#dialogSource').textContent = w.isPersonal ? 'Your personal wallpaper' : 'View original on Unsplash ↗';
  $('#dialogSave').textContent = saved.has(w.id) ? '♥' : '♡';

  if (w.isPersonal) {
    $('#resolutionSelect').innerHTML = `<option value="${w.w}x${w.h}">Original — ${w.w} × ${w.h}</option>`;
  } else {
    const options = w.device === 'Mobile'
      ? [[1080, 1920, 'Full HD Mobile'], [1440, 2560, 'QHD Mobile'], [2160, 3840, '4K Mobile']]
      : [[1920, 1080, 'Full HD'], [2560, 1440, 'QHD'], [3840, 2160, '4K UHD'], [w.w, w.h, 'Original']];
    $('#resolutionSelect').innerHTML = options.map(([x, y, n]) =>
      `<option value="${x}x${y}">${n} — ${x} × ${y}</option>`
    ).join('');
  }
  $('#wallpaperDialog').showModal();
}

$('#dialogClose').onclick = () => $('#wallpaperDialog').close();
$('#wallpaperDialog').addEventListener('click', e => {
  if (e.target === $('#wallpaperDialog')) $('#wallpaperDialog').close();
});
$('#dialogSave').onclick = () => toggleSave(current.id);

$('#downloadButton').addEventListener('click', async () => {
  const [w, h] = $('#resolutionSelect').value.split('x');
  let url;
  if (current.isPersonal) {
    url = current.fullUrl || current.photo;
  } else {
    const baseUrl = current.fullUrl || current.photo;
    const separator = baseUrl.includes('?') ? '&' : '?';
    url = `${baseUrl}${separator}w=${w}&h=${h}&q=95&fm=jpg`;
  }
  try {
    toast('Preparing download...');
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    const slug = current.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    a.download = `dev-walls-${slug}-${w}x${h}.jpg`;
    a.click();
    URL.revokeObjectURL(blobUrl);
    toast('Download started');
  } catch (e) {
    window.open(url, '_blank');
    toast('Opened in new tab');
  }
});

$('#themeButton').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('devwalls-theme', isDark ? 'dark' : 'light');
  $('#themeButton').setAttribute('aria-pressed', isDark);
});
if (localStorage.getItem('devwalls-theme') === 'dark') {
  document.body.classList.add('dark');
  $('#themeButton').setAttribute('aria-pressed', 'true');
}

document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    $('#searchInput').focus();
  }
});

let toastTimer;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

document.querySelectorAll('kbd').forEach(k => k.textContent = isMac ? '⌘ K' : 'Ctrl+K');

$('#wallpaperDialog').addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const dialog = $('#wallpaperDialog');
  const focusable = dialog.querySelectorAll('button, select, a[href]');
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

loadPage(false);
