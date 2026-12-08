/* ============================================================
   CONFIG
   ============================================================ */
const CONFIG = {
    user: 'ilynn-zip',
    repo: 'links',
    branch: 'data',
    file: 'data.json',
    pollInterval: 60000,
};

/* ============================================================
   Internal
   ============================================================ */
const ENDPOINT = `https://raw.githubusercontent.com/${CONFIG.user}/${CONFIG.repo}/${CONFIG.branch}/${CONFIG.file}`;

const $name = document.getElementById('name');
const $bio = document.getElementById('bio');
const $avatar = document.getElementById('avatar');
const $links = document.getElementById('links');
const $socials = document.getElementById('socials');
const $footer = document.getElementById('footer-name');
const $toast = document.getElementById('toast');
const $share = document.getElementById('share-btn');
const $shareTxt = $share.querySelector('.share-text');
const $shareIcon = $share.querySelector('i');

document.getElementById('year').textContent = new Date().getFullYear();

let lastHash = null;
let toastTimer = null;
let shareTimer = null;

/* ============================================================
   Helpers
   ============================================================ */
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );
}

function showToast(text) {
    $toast.textContent = text;
    $toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.classList.remove('show'), 1800);
}

/* ============================================================
   Copy-to-clipboard
   ============================================================ */
async function copyUrl() {
    const url = window.location.href;

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(url);
        } else {
            // Fallback for older browsers / http
            const ta = document.createElement('textarea');
            ta.value = url;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            if (!ok) throw new Error('execCommand failed');
        }
        showCopiedState();
    } catch (err) {
        console.warn('[share] copy failed:', err);
        window.prompt('Copy this link:', url);
    }
}

function showCopiedState() {
    $share.classList.add('copied');
    $shareTxt.textContent = 'Copied';
    $shareIcon.className = 'fas fa-check';
    $share.setAttribute('aria-label', 'Link copied');

    clearTimeout(shareTimer);
    shareTimer = setTimeout(() => {
        $share.classList.remove('copied');
        $shareTxt.textContent = 'Copy link';
        $shareIcon.className = 'fas fa-link';
        $share.setAttribute('aria-label', 'Copy link');
    }, 2000);
}

$share.addEventListener('click', copyUrl);

/* ============================================================
   Render
   ============================================================ */
function render(data, isFirst) {
    if (data.profile) {
        if (data.profile.name != null) $name.textContent = data.profile.name;
        if (data.profile.bio != null) $bio.textContent = data.profile.bio;
        if (data.profile.avatar != null) $avatar.src = data.profile.avatar;
        document.title = (data.profile.name || 'Links') + ' — Links';
    }

    if (data.footer != null) $footer.textContent = data.footer;

    $links.setAttribute('aria-busy', 'false');
    $links.innerHTML = (data.links || []).map((l, i) => {
        const num = String(i + 1).padStart(2, '0');
        const cls = isFirst ? 'link fade' : 'link';
        const isMail = /^mailto:/i.test(l.url || '');
        const target = isMail ? '' : ' target="_blank" rel="noopener"';
        return `
        <a class="${cls}" href="${esc(l.url)}"${target}>
          <span class="num">${num}</span>
          <span class="text">
            <span class="title">${esc(l.title)}</span>
            <span class="desc">${esc(l.description)}</span>
          </span>
          <span class="arrow">↗</span>
        </a>`;
    }).join('');

    $socials.innerHTML = (data.socials || []).map(s => `
      <a href="${esc(s.url)}" target="_blank" rel="noopener"
         aria-label="${esc(s.label || '')}">
        <i class="${esc(s.icon)}"></i>
      </a>`).join('');
}

/* ============================================================
   Load data
   ============================================================ */
async function load() {
    try {
        const bust = `${ENDPOINT}?t=${Date.now()}`;
        const res = await fetch(bust, { cache: 'no-store', mode: 'cors' });
        if (!res.ok) throw new Error('HTTP ' + res.status);

        const text = await res.text();
        const data = JSON.parse(text);
        const hash = JSON.stringify(data);

        if (hash === lastHash) return;

        const isFirst = lastHash === null;
        lastHash = hash;
        render(data, isFirst);

        if (!isFirst) showToast('Updated');
    } catch (err) {
        console.warn('[links] fetch failed:', err);
        if (lastHash === null) {
            $links.setAttribute('aria-busy', 'false');
            $links.innerHTML = `
          <div class="error">
            Failed to load data.<br>
            Check <code>CONFIG</code> in <code>script.js</code> and make sure the
            <code>${esc(CONFIG.branch)}</code> branch contains <code>${esc(CONFIG.file)}</code>.
          </div>`;
        }
    }
}

/* ============================================================
   Bootstrap
   ============================================================ */
load();

// Poll while the tab is visible
setInterval(() => {
    if (document.visibilityState === 'visible') load();
}, CONFIG.pollInterval);

// Refresh immediately when returning to the tab
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') load();
});

// Refresh when the network comes back
window.addEventListener('online', load);