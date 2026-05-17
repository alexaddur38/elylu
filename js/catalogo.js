// ═══════════════════════════════════════════
//  CONFIGURACIÓN
// ═══════════════════════════════════════════
const CONFIG = { whatsapp: '543815711756' };

const categoriasConfig = {
    joyeria:     { nombre: "Joyería",         icon: "◈", subcats: ["anillos","collares","gargantillas","pulseras","tobilleras","aros","sets_joya","dijes"] },
    belleza:     { nombre: "Belleza",          icon: "◉", subcats: ["labiales","brillos","bases","mascaras","sombras","skincare","splash"] },
    unas:        { nombre: "Uñas",             icon: "◇", subcats: ["esmaltes","semipermanentes","postizas","tips","nailart","pinceles","limas"] },
    cabello:     { nombre: "Cabello",          icon: "◌", subcats: ["coleros","scrunchies","hebillas","vinchas","broches","clips","monos"] },
    sets_regalos:{ nombre: "Sets & Regalos",   icon: "✦", subcats: ["kits_cumple","combo_belleza","combo_unas","joya_set","box_regalo"] },
    ofertas:     { nombre: "Ofertas",          icon: "⊹", subcats: [] },
    novedades:   { nombre: "Novedades",        icon: "✧", subcats: [] },
    favoritos:   { nombre: "Mis Favoritos",    icon: "♡", subcats: [] }
};

let productos = [];
let favoritosSet = new Set(JSON.parse(localStorage.getItem('elylu_fav') || '[]'));

const estado = {
    mainCat: 'joyeria',
    subCat: 'todos',
    busqueda: '',
    orden: 'default'
};

let lastRenderedIds = [];

// ═══════════════════════════════════════════
//  CARGAR PRODUCTOS DESDE JSON
// ═══════════════════════════════════════════
async function cargarProductos() {
    try {
        const response = await fetch('/data/productos.json');
        productos = await response.json();
        renderMainMenu();
        actualizarSubcategorias();
        renderMenuHamburguesa();
        updateWishlistCounter();
        renderProductos();
    } catch (error) {
        console.error('Error cargando productos:', error);
        document.getElementById('productsGrid').innerHTML = '<div style="text-align:center;padding:40px">Error al cargar productos. Recargá la página.</div>';
    }
}

function saveFavoritos() {
    localStorage.setItem('elylu_fav', JSON.stringify([...favoritosSet]));
}

function filtrarProductos() {
    let list = [...productos];

    if (estado.busqueda) {
        const q = estado.busqueda.toLowerCase();
        list = list.filter(p =>
            p.nombre.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            (p.subcategoria && p.subcategoria.toLowerCase().includes(q)) ||
            (p.material && p.material.toLowerCase().includes(q)) ||
            (p.categoria && p.categoria.toLowerCase().includes(q))
        );
    } else {
        if (estado.mainCat === 'ofertas')        list = list.filter(p => p.esOferta);
        else if (estado.mainCat === 'novedades') list = list.filter(p => p.esNovedad);
        else if (estado.mainCat === 'favoritos') list = list.filter(p => favoritosSet.has(p.id));
        else if (estado.mainCat !== 'todos') {
            list = list.filter(p => p.categoria === estado.mainCat);
            if (estado.subCat !== 'todos') list = list.filter(p => p.subcategoria === estado.subCat);
        }
    }

    switch (estado.orden) {
        case 'price-asc':  list.sort((a,b) => a.precio - b.precio); break;
        case 'price-desc': list.sort((a,b) => b.precio - a.precio); break;
        case 'name-asc':   list.sort((a,b) => a.nombre.localeCompare(b.nombre)); break;
        case 'discount':   list = list.filter(p => p.esOferta).concat(list.filter(p => !p.esOferta)); break;
    }
    return list;
}

function renderProductos() {
    const grid = document.getElementById('productsGrid');
    const empty = document.getElementById('emptyState');
    const list = filtrarProductos();

    document.getElementById('resultsInfo').innerHTML = `✦ ${list.length} pieza${list.length !== 1 ? 's' : ''} ✦`;

    if (list.length === 0) {
        grid.innerHTML = '';
        empty.style.display = 'block';
        lastRenderedIds = [];
        return;
    }
    empty.style.display = 'none';

    const newIds = list.map(p => p.id + (favoritosSet.has(p.id) ? '_fav' : ''));
    if (JSON.stringify(newIds) === JSON.stringify(lastRenderedIds)) return;
    lastRenderedIds = newIds;

    grid.innerHTML = list.map((p, i) => {
        const isFav = favoritosSet.has(p.id);
        const delay = Math.min(i * 40, 320);
        let badge = '';
        if (p.esOferta) badge = `<span class="product-badge badge-sale">−${p.descuento}%</span>`;
        else if (p.esNovedad) badge = `<span class="product-badge badge-new">Nuevo</span>`;
        
        return `
        <div class="product-card" style="animation-delay:${delay}ms" onclick="openModal('${p.id}')">
            ${badge}
            <button class="product-wishlist ${isFav ? 'liked' : ''}"
                onclick="event.stopPropagation(); toggleFavorito('${p.id}', this)">${isFav ? '❤' : '♡'}</button>
            <div class="product-image-wrap">
                <img class="product-image" src="${p.imagen}" loading="lazy" alt="${p.nombre}"
                    onerror="this.src='https://placehold.co/400x400/f5ede3/c9a96e?text=ElyLu'">
            </div>
            <div class="product-info">
                <div class="product-meta-row">
                    <div class="product-category-label">${(p.subcategoria || '').replace(/_/g,' ')}</div>
                    <div class="product-code-label">Cód. ${p.id}</div>
                </div>
                <div class="product-name">${capitalize(p.nombre)}</div>
                <div class="price-row">
                    <span class="price-current">$${p.precio.toLocaleString('es-AR')}</span>
                    ${p.precioOriginal ? `<span class="price-old">$${p.precioOriginal.toLocaleString('es-AR')}</span>` : ''}
                    ${p.descuento ? `<span class="price-discount">−${p.descuento}%</span>` : ''}
                </div>
                <div class="card-actions">
                    <a class="btn-consultar"
                       href="https://wa.me/${CONFIG.whatsapp}?text=Hola!%20Me%20interesa%20${encodeURIComponent(p.nombre)}%20(${p.id})"
                       onclick="event.stopPropagation()" target="_blank">⋆ Consultar ⋆</a>
                    <span class="material-tag">${(p.material || '').split('·')[0].trim()}</span>
                </div>
            </div>
        </div>`;
    }).join('');
}

function toggleFavorito(id, btn) {
    const wasLiked = favoritosSet.has(id);
    if (wasLiked) {
        favoritosSet.delete(id);
        if (btn) { btn.classList.remove('liked'); btn.innerHTML = '♡'; }
        showToast('♡ Eliminado de favoritos');
    } else {
        favoritosSet.add(id);
        if (btn) { btn.classList.add('liked'); btn.innerHTML = '❤'; }
        showToast('❤ Agregado a favoritos');
    }
    saveFavoritos();
    updateWishlistCounter();
    updateWishlistPanel();
    lastRenderedIds = [];
    
    const cardBtn = document.querySelector(`.product-wishlist[onclick*="'${id}'"]`);
    if (cardBtn) {
        const nowLiked = favoritosSet.has(id);
        cardBtn.classList.toggle('liked', nowLiked);
        cardBtn.innerHTML = nowLiked ? '❤' : '♡';
    }
    
    if (estado.mainCat === 'favoritos') renderProductos();
    
    const modalFavBtn = document.getElementById('modalFavBtn');
    if (modalFavBtn && modalFavBtn.dataset.id === id) {
        modalFavBtn.classList.toggle('liked', favoritosSet.has(id));
        modalFavBtn.innerHTML = favoritosSet.has(id) ? '❤' : '♡';
    }
}

function updateWishlistCounter() {
    const count = favoritosSet.size;
    const el = document.getElementById('wishlistCount');
    el.textContent = count;
    el.classList.toggle('visible', count > 0);
}

function updateWishlistPanel() {
    const body = document.getElementById('wishlistPanelBody');
    const totalBar = document.getElementById('wishlistTotalBar');
    const totalAmountEl = document.getElementById('wishlistTotalAmount');
    const totalCountEl = document.getElementById('wishlistTotalCount');
    const fav = [...favoritosSet];

    if (fav.length === 0) {
        body.innerHTML = '<div class="wishlist-empty">Aún no tienes favoritos.<br>Tocá el ♡ para guardar productos.</div>';
        totalBar.classList.add('hidden');
        document.getElementById('btnEnviarPedido').classList.add('hidden');
        return;
    }

    let total = 0;
    body.innerHTML = fav.map(id => {
        const p = productos.find(x => x.id === id);
        if (!p) return '';
        total += p.precio;
        return `
        <div class="wishlist-item" onclick="openModal('${p.id}')">
            <img src="${p.imagen}" alt="${p.nombre}"
                onerror="this.src='https://placehold.co/52x52/f5ede3/c9a96e?text=✨'">
            <div class="wishlist-item-info">
                <div class="wishlist-item-name">${capitalize(p.nombre)}</div>
                <div class="wishlist-item-price">$${p.precio.toLocaleString('es-AR')}</div>
            </div>
            <button class="wishlist-remove" onclick="event.stopPropagation(); toggleFavorito('${p.id}', null)">✕</button>
        </div>`;
    }).join('');

    totalAmountEl.textContent = `$${total.toLocaleString('es-AR')}`;
    totalCountEl.textContent = `${fav.length} producto${fav.length !== 1 ? 's' : ''} seleccionado${fav.length !== 1 ? 's' : ''}`;
    totalBar.classList.remove('hidden');

    const lineas = fav.map(id => {
        const p = productos.find(x => x.id === id);
        if (!p) return '';
        return `• ${capitalize(p.nombre)} (${p.id}) — $${p.precio.toLocaleString('es-AR')}`;
    }).filter(Boolean);
    const mensaje = `Hola! Quiero hacer un pedido de los siguientes productos:%0A%0A${lineas.map(l => encodeURIComponent(l)).join('%0A')}%0A%0ATotal estimado: $${total.toLocaleString('es-AR')}`;
    const btn = document.getElementById('btnEnviarPedido');
    btn.href = `https://wa.me/${CONFIG.whatsapp}?text=${mensaje}`;
    btn.classList.remove('hidden');
}

function openModal(id) {
    const p = productos.find(x => x.id === id);
    if (!p) return;
    const isFav = favoritosSet.has(id);
    document.getElementById('modalImg').src = p.imagen;
    document.getElementById('modalImg').alt = p.nombre;
    document.getElementById('modalBody').innerHTML = `
        <div class="modal-name">${capitalize(p.nombre)}</div>
        <div class="modal-desc">${p.descripcion || ''} Material: ${p.material || ''}.</div>
        <div class="modal-price-row">
            <span class="modal-price">$${p.precio.toLocaleString('es-AR')}</span>
            ${p.precioOriginal ? `<span class="price-old" style="font-size:1rem">$${p.precioOriginal.toLocaleString('es-AR')}</span>` : ''}
            ${p.descuento ? `<span class="price-discount">−${p.descuento}%</span>` : ''}
        </div>
        <div class="modal-divider"></div>
        <div class="modal-actions">
            <a class="btn-modal-primary"
               href="https://wa.me/${CONFIG.whatsapp}?text=Hola!%20Quiero%20consultar%20sobre%20${encodeURIComponent(p.nombre)}%20(${p.id})"
               target="_blank">💬 SOLICITAR POR WHATSAPP</a>
            <button class="btn-modal-fav ${isFav ? 'liked' : ''}" id="modalFavBtn"
                    data-id="${id}" onclick="toggleFavorito('${id}', this)">${isFav ? '❤' : '♡'}</button>
        </div>
    `;
    document.getElementById('productModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    document.getElementById('productModal').classList.remove('active');
    document.body.style.overflow = '';
}

function handleModalClick(e) {
    if (e.target === document.getElementById('productModal')) closeModal();
}

function renderMainMenu() {
    const container = document.getElementById('mainCatsContainer');
    const keys = ['joyeria','belleza','unas','cabello','sets_regalos','ofertas','novedades'];
    container.innerHTML = keys.map(c =>
        `<button class="cat-btn ${estado.mainCat === c ? 'active' : ''}" onclick="setMainCategory('${c}')">${categoriasConfig[c].nombre}</button>`
    ).join('');
}

function setMainCategory(cat) {
    estado.mainCat = cat;
    estado.subCat = 'todos';
    lastRenderedIds = [];
    renderMainMenu();
    actualizarSubcategorias();
    renderProductos();
    closeDropdown();
    window.scrollTo({ top: document.querySelector('.main-categories').offsetTop - 2, behavior: 'smooth' });
}

function actualizarSubcategorias() {
    const bar = document.getElementById('subcategoriesBar');
    const subcats = categoriasConfig[estado.mainCat]?.subcats || [];
    if (subcats.length === 0) { bar.style.display = 'none'; return; }
    bar.style.display = 'block';
    bar.innerHTML = `<div class="subcats-inner">
        <button class="subcat-chip ${estado.subCat === 'todos' ? 'active' : ''}" onclick="setSubCat('todos')">✦ Todos</button>
        ${subcats.map(sc => `<button class="subcat-chip ${estado.subCat === sc ? 'active' : ''}" onclick="setSubCat('${sc}')">${sc.replace(/_/g,' ')}</button>`).join('')}
    </div>`;
}

function setSubCat(sub) {
    estado.subCat = sub;
    lastRenderedIds = [];
    actualizarSubcategorias();
    renderProductos();
}

function renderMenuHamburguesa() {
    const container = document.getElementById('menuContent');
    let html = `<div class="menu-section-title">Categorías</div>`;
    for (let [key, data] of Object.entries(categoriasConfig)) {
        if (['ofertas','novedades','favoritos'].includes(key)) continue;
        if (data.subcats.length === 0) {
            html += `<div class="menu-accordion-item"><button class="menu-main-btn" onclick="setMainCategory('${key}'); closeDropdown()">${data.icon} ${data.nombre}</button></div>`;
            continue;
        }
        html += `<div class="menu-accordion-item">
            <button class="menu-main-btn" onclick="toggleSubAccordion(this)"><span>${data.icon} ${data.nombre}</span><span class="chevron">▼</span></button>
            <div class="submenu-accordion" id="subAcc_${key}">${data.subcats.map(sub => `<button onclick="setMainCategory('${key}'); setSubCat('${sub}'); closeDropdown()">${sub.replace(/_/g,' ')}</button>`).join('')}</div>
        </div>`;
    }
    html += `<div class="menu-section-title" style="margin-top:8px">Especiales</div>`;
    html += `<div class="menu-accordion-item"><button class="menu-main-btn" onclick="setMainCategory('ofertas'); closeDropdown()">⊹ Ofertas especiales</button></div>`;
    html += `<div class="menu-accordion-item"><button class="menu-main-btn" onclick="setMainCategory('novedades'); closeDropdown()">✧ Novedades</button></div>`;
    html += `<div class="menu-accordion-item"><button class="menu-main-btn" onclick="setMainCategory('favoritos'); closeDropdown()">♡ Mis favoritos</button></div>`;
    container.innerHTML = html;
}

function toggleSubAccordion(btn) {
    const sub = btn.parentElement.querySelector('.submenu-accordion');
    const isOpen = sub.classList.contains('open');
    document.querySelectorAll('.submenu-accordion.open').forEach(el => {
        el.classList.remove('open');
        el.closest('.menu-accordion-item')?.querySelector('.menu-main-btn')?.classList.remove('open');
    });
    if (!isOpen) { sub.classList.add('open'); btn.classList.add('open'); }
}

let wishlistPanelOpen = false;

function toggleWishlistPanel() {
    wishlistPanelOpen = !wishlistPanelOpen;
    const panel = document.getElementById('wishlistPanel');
    const overlay = document.getElementById('sidebarOverlay');
    panel.classList.toggle('active', wishlistPanelOpen);
    overlay.classList.toggle('active', wishlistPanelOpen);
    if (wishlistPanelOpen) { updateWishlistPanel(); document.body.style.overflow = 'hidden'; }
    else { document.body.style.overflow = ''; }
}

function closeDropdown() {
    document.getElementById('dropdownMenu').classList.remove('active');
    document.getElementById('menuToggle').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
    if (!wishlistPanelOpen) document.body.style.overflow = '';
}

function closeAll() {
    closeDropdown();
    if (wishlistPanelOpen) {
        wishlistPanelOpen = false;
        document.getElementById('wishlistPanel').classList.remove('active');
        document.getElementById('sidebarOverlay').classList.remove('active');
        document.body.style.overflow = '';
    }
}

function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Event Listeners
document.getElementById('menuToggle').addEventListener('click', e => {
    e.stopPropagation();
    const menu = document.getElementById('dropdownMenu');
    const toggle = document.getElementById('menuToggle');
    const overlay = document.getElementById('sidebarOverlay');
    const isOpen = menu.classList.contains('active');
    if (isOpen) { closeDropdown(); }
    else {
        menu.classList.add('active');
        toggle.classList.add('open');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
});

document.querySelector('.menu-close-btn')?.addEventListener('click', closeDropdown);
document.getElementById('wishlistToggleBtn')?.addEventListener('click', toggleWishlistPanel);
document.querySelectorAll('.modal-close-btn').forEach(btn => btn.addEventListener('click', closeModal));
document.getElementById('scrollTop').addEventListener('click', () => window.scrollTo({top:0,behavior:'smooth'}));
document.getElementById('sidebarOverlay').addEventListener('click', closeAll);

let searchTimer;
document.getElementById('searchInput').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        estado.busqueda = e.target.value;
        lastRenderedIds = [];
        renderProductos();
    }, 280);
});

document.getElementById('sortSelect').addEventListener('change', e => {
    estado.orden = e.target.value;
    lastRenderedIds = [];
    renderProductos();
});

window.addEventListener('scroll', () => {
    document.getElementById('scrollTop').classList.toggle('visible', window.scrollY > 500);
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeAll(); }
});

// Iniciar
cargarProductos();