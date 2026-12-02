// ── Configuración Backend ──
// URL ofuscada para dificultar inspección directa del endpoint
const _k = ['aHR0cHM6Ly9zY3JpcHQuZ29vZ2xlLmNvbS9tYWNyb3Mvcy9BS2Z5', 'Y2J5MWNxVWRBMkhXMnF0VUhvbkxNQUdXVi1KbHZHMGNQZnZIYy1Q', 'eG91V0NvUVRSTHdsUDB0azU4WDJVZHRINU4yblcvZXhlYw=='];
const SCRIPT_URL = atob(_k.join(''));
let selectedFile = null;

// ── Seguridad Anti-Bot (Cloudflare Turnstile) ──
const TURNSTILE_SITE_KEY = "0x4AAAAAAFh4cDVGwsCVmILu";
let _turnstileWidgetId = null;
let _currentTurnstileToken = "";

function initTurnstile(targetContainerId = "turnstile-container") {
    if (!window.turnstile) return;
    const container = document.getElementById(targetContainerId);
    if (!container) return;

    try {
        container.innerHTML = "";
        _turnstileWidgetId = turnstile.render(container, {
            sitekey: TURNSTILE_SITE_KEY,
            callback: function (token) {
                _currentTurnstileToken = token;
            },
            "expired-callback": function () {
                _currentTurnstileToken = "";
            },
            "error-callback": function (code) {
                console.warn("Turnstile error callback code:", code);
                _currentTurnstileToken = "";
            }
        });
        // Si el widget es invisible, se requiere execute() explícito
        if (typeof turnstile.execute === "function" && _turnstileWidgetId !== null) {
            turnstile.execute(_turnstileWidgetId);
        }
    } catch (e) {
        console.warn("Turnstile render error:", e);
    }
}

window.onTurnstileLoaded = function () {
    initTurnstile("turnstile-container");
};

function getSecurityToken(targetContainerId = "turnstile-container") {
    return new Promise(function (resolve) {
        if (!window.turnstile) {
            console.warn("Turnstile SDK no detectado.");
            return resolve("");
        }

        // Si ya hay token en memoria o respuesta activa
        if (_currentTurnstileToken && _currentTurnstileToken.trim() !== "") {
            return resolve(_currentTurnstileToken);
        }
        if (_turnstileWidgetId !== null) {
            const resp = turnstile.getResponse(_turnstileWidgetId);
            if (resp && resp.trim() !== "") {
                _currentTurnstileToken = resp;
                return resolve(resp);
            }
        }

        const container = document.getElementById(targetContainerId);
        if (!container) return resolve("");

        // Timeout de seguridad: 5 segundos
        const timer = setTimeout(function () {
            console.warn("Turnstile timed out esperando token.");
            resolve("");
        }, 5000);

        try {
            container.innerHTML = "";
            _turnstileWidgetId = turnstile.render(container, {
                sitekey: TURNSTILE_SITE_KEY,
                callback: function (token) {
                    clearTimeout(timer);
                    _currentTurnstileToken = token;
                    resolve(token);
                },
                "error-callback": function (err) {
                    clearTimeout(timer);
                    console.warn("Turnstile error:", err);
                    resolve("");
                }
            });

            if (typeof turnstile.execute === "function" && _turnstileWidgetId !== null) {
                turnstile.execute(_turnstileWidgetId);
            }
        } catch (err) {
            clearTimeout(timer);
            console.warn("Error ejecutando Turnstile:", err);
            resolve("");
        }
    });
}

function pushModalState() {
    history.pushState({ isModal: true }, '', '#modal-' + Date.now());
}

// Anti-spam: rate limiting client-side
const _rl = { last: 0, min: 3000 }; // mínimo 3 segundos entre requests
function canRequest() {
    const now = Date.now();
    if (now - _rl.last < _rl.min) return false;
    _rl.last = now;
    return true;
}

// ── File Picker & Drag-Drop ──
function openFilePicker(e) {
    e.preventDefault();
    trackEvent('open_upload');
    const overlay = document.getElementById('dropzoneOverlay');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeDropzone() {
    const overlay = document.getElementById('dropzoneOverlay');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
}

function closeUploadForm() {
    document.getElementById('uploadFormOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

function submitDesign(e) {
    e.preventDefault();
    if (!selectedFile) return;

    const email = getSavedUserEmail();
    if (!email) {
        openLoginModal('Ingresa tu correo una sola vez para registrar tu propuesta y poder votar después.', (savedEmail) => {
            document.getElementById('uploadUserEmailDisplay').textContent = savedEmail;
            submitDesign(e);
        });
        return;
    }

    const titulo = document.getElementById('upTitulo').value.trim();
    const nombre = document.getElementById('upNombre').value.trim();
    const unidad = document.getElementById('upUnidad').value.trim();
    const categoria = document.getElementById('upCategoria').value;

    const submitBtn = document.getElementById('uploadSubmitBtn');
    const loadingBtn = document.getElementById('uploadLoadingBtn');
    const errorDiv = document.getElementById('uploadError');

    submitBtn.style.display = 'none';
    loadingBtn.style.display = 'inline-block';
    errorDiv.style.display = 'none';

    async function sendPayload(base64Data, mimeType, fileName) {
        const securityToken = await getSecurityToken();
        const payload = {
            turnstileToken: securityToken,
            action: 'submit_design',
            file: {
                base64: base64Data,
                mimeType: mimeType,
                name: fileName
            },
            nombre: nombre,
            unidad: unidad,
            contacto: email,
            categoria: categoria,
            titulo: titulo
        };

        fetch(SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify(payload)
        })
            .then(response => response.json())
            .then(data => {
                if (data.status === 'success') {
                    document.getElementById('uploadForm').style.display = 'none';
                    document.getElementById('uploadSuccess').style.display = 'flex';
                    setTimeout(() => {
                        closeUploadForm();
                        document.getElementById('uploadForm').reset();
                        document.getElementById('uploadForm').style.display = 'block';
                        document.getElementById('uploadSuccess').style.display = 'none';
                        submitBtn.style.display = 'inline-block';
                        loadingBtn.style.display = 'none';
                    }, 3000);
                } else {
                    throw new Error(data.message || 'Error desconocido');
                }
            })
            .catch(err => {
                errorDiv.textContent = 'Ocurrió un error: ' + err.message;
                errorDiv.style.display = 'block';
                submitBtn.style.display = 'inline-block';
                loadingBtn.style.display = 'none';
            });
    }

    if (selectedFile.type.startsWith('image/')) {
        const img = new Image();
        img.onload = function () {
            let width = img.width;
            let height = img.height;
            const MAX_WIDTH = 1200;
            const MAX_HEIGHT = 1200;
            if (width > MAX_WIDTH || height > MAX_HEIGHT) {
                if (width > height) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                } else {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            const base64Content = dataUrl.split(',')[1];

            let cleanName = titulo.replace(/[^a-z0-9]/gi, '_').toLowerCase() + ".jpg";
            sendPayload(base64Content, 'image/jpeg', cleanName);
        };
        img.onerror = function () {
            errorDiv.textContent = 'Error al procesar la imagen.';
            errorDiv.style.display = 'block';
            submitBtn.style.display = 'inline-block';
            loadingBtn.style.display = 'none';
        }
        img.src = URL.createObjectURL(selectedFile);
    } else {
        const reader = new FileReader();
        reader.onload = function (event) {
            const base64Content = event.target.result.split(',')[1];
            let cleanName = titulo.replace(/[^a-z0-9]/gi, '_').toLowerCase() + ".pdf";
            sendPayload(base64Content, selectedFile.type, cleanName);
        };
        reader.readAsDataURL(selectedFile);
    }
}

// Drag & Drop global listeners
; (function () {
    let dragCounter = 0;

    document.addEventListener('dragenter', function (e) {
        e.preventDefault();
        dragCounter++;
        if (dragCounter === 1) {
            document.getElementById('dropzoneOverlay').classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    });

    document.addEventListener('dragleave', function (e) {
        e.preventDefault();
        dragCounter--;
        if (dragCounter <= 0) {
            dragCounter = 0;
            closeDropzone();
        }
    });

    document.addEventListener('dragover', function (e) {
        e.preventDefault();
    });

    document.addEventListener('drop', function (e) {
        e.preventDefault();
        dragCounter = 0;
        const card = document.querySelector('.card-zona-soltar');
        card.classList.remove('arrastrar-sobre');

        if (e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
            if (allowed.includes(file.type)) {
                // Assign to file input for consistency
                const dt = new DataTransfer();
                dt.items.add(file);
                const fileInput = document.getElementById('fileUpload');
                fileInput.files = dt.files;
                fileInput.dispatchEvent(new Event('change'));
            }
        }
        closeDropzone();
    });

    // Dropzone card-specific feedback
    document.addEventListener('DOMContentLoaded', function () {
    initTurnstile();
        const card = document.querySelector('.card-zona-soltar');
        if (!card) return;

        card.addEventListener('dragenter', function (e) {
            e.preventDefault();
            card.classList.add('arrastrar-sobre');
        });
        card.addEventListener('dragleave', function (e) {
            e.preventDefault();
            card.classList.remove('arrastrar-sobre');
        });

        // Close on overlay background click
        document.getElementById('dropzoneOverlay').addEventListener('click', function (e) {
            if (e.target === this) closeDropzone();
        });

        // Close on file selected via browse
        document.getElementById('fileUpload').addEventListener('change', function (e) {
            if (e.target.files.length > 0) {
                selectedFile = e.target.files[0];
                closeDropzone();
                const openUploadModal = (email) => {
                    trackEvent('open_upload');
                    document.getElementById('uploadUserEmailDisplay').textContent = email;
                    pushModalState();
                    document.getElementById('uploadFormOverlay').classList.add('active');
                    document.body.style.overflow = 'hidden';
                };
                requireUserEmail('Ingresa tu correo una sola vez para registrar tu propuesta y poder votar después.', openUploadModal);
            } else {
                closeDropzone();
            }
        });
    });
})();

// ── Galería Modal ──
function openGallery(e) {
    e.preventDefault();
    trackEvent('open_gallery');
    pushModalState();
    const overlay = document.getElementById('galleryOverlay');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeGallery() {
    const overlay = document.getElementById('galleryOverlay');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
}

// ── Lightbox ──
function openLightbox(item) {
    pushModalState();
    const img = item.querySelector('img');
    document.getElementById('lightboxImg').src = img.src;
    document.getElementById('lightboxImg').alt = img.alt;
    document.getElementById('lightboxOverlay').classList.add('active');
}

function closeLightbox() {
    document.getElementById('lightboxOverlay').classList.remove('active');
}

// ── Card Detail Modal ──
const cardData = {
    formato: {
        tag: 'Formato',
        title: 'Dibuja a mano o en digital',
        description: 'Usa la técnica que prefieras. Si es a mano, asegúrate de tomarle una foto bien iluminada.',
        details: [
            'Formatos digitales aceptados: PNG, JPG o PDF en alta resolución (mínimo 300 dpi).',
            'Si dibujas a mano, fotografía tu diseño con buena luz natural y fondo blanco.',
            'El tamaño final de la insignia será de aprox. 8 cm, tenlo en cuenta al diseñar los detalles.',
            'Evita fondos con texturas o sombras que dificulten la digitalización.'
        ],
        theme: 'oscura'
    },
    colores: {
        tag: 'Colores',
        title: 'Colores y Forma',
        description: 'Máximo 5 colores para que pueda ser bordada o no se sature la impresión. La forma es totalmente libre (escudo, circular, irregular, etc.).',
        details: [
            'Usa colores sólidos y bien definidos, evita degradados sutiles.',
            'Usar los colores del grupo bien definidos dentro del o los diseños que subas.',
            'Formas sugeridas: circular, escudo, rombo, ovalada o irregular.',
            'Sugerencia: Incluye un borde claro que defina la silueta de la insignia.',
            'Los colores deben tener buen contraste entre sí para facilitar el bordado o impresión.'
        ],
        theme: 'clara'
    },
    tematica: {
        tag: 'Temática',
        title: 'Temática',
        description: 'Debe representar el espíritu del campamento de verano y los valores de nuestro Grupo Scout.',
        details: [
            'Elementos sugeridos: naturaleza, fuego, flor de lis, montañas, estrellas, tiendas de campaña.',
            'Puedes incluir el nombre del grupo o un lema del campamento.',
            'Refleja valores como compañerismo, aventura, servicio y vida al aire libre.',
            'Sé creativo: la originalidad será un criterio clave de evaluación.'
        ],
        theme: 'clara'
    },
    plazos: {
        tag: 'Plazos',
        title: 'Fechas Clave',
        description: 'Tienes hasta el 18 de diciembre del 2026 para enviar tu propuesta a través de nuestro formulario.',
        details: [
            '<strong>Inicio de convocatoria:</strong>  7 de noviembre',
            '<strong>Cierre de envíos:</strong> 18 de diciembre',
            '<strong>Anuncio del ganador:</strong> 19 de diciembre en nuestra navidad scout'
        ],
        theme: 'oscura'
    },
    votaciones: {
        tag: 'Vota',
        title: 'Elige tu categoría',
        description: 'Selecciona una categoría para ver los diseños y elegir tu favorito. Un voto por categoría, que puedes cambiar en cualquier momento.',
        theme: 'oscura',
        type: 'voting_categories',
        categories: [
            {
                key: 'innato',
                label: 'A MANO',
                desc: 'Diseños a mano alzada, con lápiz, pincel u otra técnica tradicional.',
                color: '#C9920A',
                images: []
            },
            {
                key: 'digital',
                label: 'Talento Digital',
                desc: 'Diseños con herramientas digitales: Illustrator, Canva, Photoshop, etc.',
                color: '#0A7FC9',
                images: []
            },
            {
                key: 'ia',
                label: "Talento IA",
                desc: 'Diseños asistidos por IA: Gemini, Chatgpt, Claude, etc.',
                color: '#B4F556',
                images: []
            }
        ]
    }
};

let designsLoaded = false;
let isFetchingDesigns = false;

function openCardDetail(e, key, isGoingBack = false) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const data = cardData[key];
    if (!data) return;

    if (!isGoingBack && !document.getElementById('cardDetailOverlay').classList.contains('active')) {
        pushModalState();
    }

    if (key === 'votaciones' && !isGoingBack) {
        trackEvent('open_votaciones');
    }

    if (key === 'votaciones' && !designsLoaded) {
        const body = document.getElementById('cardDetailBody');
        body.innerHTML = `
            <div class="etiqueta-card" style="background: var(--bg-dark); color: #fff;">
                ${data.tag}
            </div>
            <h2>${data.title}</h2>
            <p>${data.description}</p>
            <div style="text-align:center; padding: 40px; color: var(--accent-green);">
                <i class="fas fa-circle-notch fa-spin fa-3x"></i>
                <p style="margin-top: 15px;">Cargando diseños en competencia...</p>
            </div>
        `;
        const detail = document.getElementById('cardDetailContent');
        detail.className = 'detalle-card detalle-card--' + data.theme;
        document.getElementById('cardDetailOverlay').classList.add('active');
        document.body.style.overflow = 'hidden';

        if (!isFetchingDesigns) {
            isFetchingDesigns = true;
            fetch(SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify({ action: 'get_designs' })
            })
                .then(response => response.json())
                .then(res => {
                    if (res.status === 'success') {
                        cardData.votaciones.categories.forEach(c => {
                            c.images = res.designs[c.key] || [];
                        });
                        designsLoaded = true;
                        openCardDetail(null, 'votaciones'); // Re-render
                    } else {
                        body.innerHTML += `<p style="color:red; text-align:center;">Error: ${res.message}</p>`;
                    }
                })
                .catch(err => {
                    body.innerHTML += `<p style="color:red; text-align:center;">Error de red: no se pudieron cargar las insignias.</p>`;
                })
                .finally(() => {
                    isFetchingDesigns = false;
                });
        }
        return;
    }

    const detail = document.getElementById('cardDetailContent');
    const body = document.getElementById('cardDetailBody');

    detail.className = 'detalle-card detalle-card--' + data.theme;

    if (data.type === 'voting_categories') {
        // Render de la lista de categorías
        const cats = data.categories.map(cat => {
            const hasImages = cat.images && cat.images.length > 0;
            const imgHtml = hasImages ? `<img src="${cat.images[0].src}" alt="${cat.label}">` : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #222; color: #666; font-size: 0.9rem;">Sin diseños aún</div>`;
            const total = hasImages ? cat.images.length : 0;

            return `
                <div class="item-categoria-voto" style="cursor: pointer;" onclick="openVoteCategory('${cat.key}')">
                    <div class="img-categoria-voto">
                        ${imgHtml}
                    </div>
                    <div class="info-categoria-voto">
                        <div class="etiqueta-card" style="background:${cat.color}; color:${cat.color === '#B4F556' ? '#151515' : '#fff'};">${cat.label}</div>
                        <p>${cat.desc}</p>
                        <div class="pie-categoria-voto" style="justify-content: space-between;">
                            <span style="color: #888; font-size: 0.8rem;">${total} diseño(s)</span>
                            <span style="color: ${cat.color}; font-size: 0.85rem; font-weight: 600;">Ver ↗</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        body.innerHTML = `
            <div class="etiqueta-card" style="background: var(--accent-green); color: var(--text-dark);">${data.tag}</div>
            <h2>${data.title}</h2>
            <p>${data.description}</p>
            <div class="categorias-voto">${cats}</div>
        `;
    } else {
        const listItems = data.details.map(d => `<li>${d}</li>`).join('');
        body.innerHTML = `
            <div class="etiqueta-card">${data.tag}</div>
            <h2>${data.title}</h2>
            <p>${data.description}</p>
            <ul>${listItems}</ul>
        `;
    }

    const overlay = document.getElementById('cardDetailOverlay');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function openVoteCategory(catKey) {
    trackEvent('open_category', catKey);
    pushModalState();
    const data = cardData.votaciones.categories.find(c => c.key === catKey);
    if (!data) return;

    const body = document.getElementById('cardDetailBody');

    if (!data.images || data.images.length === 0) {
        body.innerHTML = `
            <a href="#" onclick="openCardDetail(event, 'votaciones')" style="color: #aaa; text-decoration: none; font-size: 0.9rem; margin-bottom: 1rem; display: inline-block;">← Volver a categorías</a>
            <div class="etiqueta-card" style="background:${data.color}; color:${data.color === '#B4F556' ? '#151515' : '#fff'};">${data.label}</div>
            <h2>Diseños en competencia</h2>
            <div style="text-align: center; padding: 40px 20px; background: rgba(0,0,0,0.2); border-radius: 12px; margin-top: 2rem;">
                <p style="color: #aaa; font-size: 1.1rem; margin-bottom: 10px;">Aún no hay diseños subidos en esta categoría.</p>
                <p style="color: ${data.color}; font-weight: 600;">¡Sé el primero en participar!</p>
            </div>
        `;
        return;
    }

    const email = getSavedUserEmail();
    const votedId = email ? localStorage.getItem('voter_' + catKey + '_' + email) : null;

    const items = data.images.map(img => {
        const isVoted = (votedId === img.id);
        const voteBadge = isVoted ? `<div style="position:absolute;top:10px;right:10px;background:var(--accent-green);color:#151515;padding:4px 10px;border-radius:20px;font-size:0.75rem;font-weight:700;z-index:5;"><i class="bi bi-heart-fill"></i> Tu voto</div>` : '';
        const btnClass = isVoted ? 'btn-voto-pequeno voted' : 'btn-voto-pequeno';
        const btnContent = isVoted ? '<i class="bi bi-heart-fill"></i> Votado' : '<i class="bi bi-heart"></i> Votar';

        return `
            <div class="item-galeria" style="display: flex; flex-direction: column; background: transparent;">
                <div style="border-radius: 16px; overflow: hidden; position: relative;" onclick="openLightboxForVote('${img.src}', '${img.title}')">
                    ${voteBadge}
                    <img src="${img.src}" alt="${img.title}" style="width: 100%; height: 50vh; max-height: 450px; display: block; object-fit: contain; transition: transform 0.4s ease;${isVoted ? ' outline: 3px solid var(--accent-green); border-radius: 16px;' : ''}" class="zoom-hover">
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.8rem;">
                    <span style="font-weight: 600; font-size: 0.9rem;">${img.title}</span>
                    <button class="${btnClass}" onclick="openVoteModal('${data.key}', '${img.id}', '${img.title}', '${img.src}')">
                        ${btnContent}
                    </button>
                </div>
            </div>
        `;
    }).join('');

    body.innerHTML = `
        <a href="#" onclick="openCardDetail(event, 'votaciones')" style="color: #aaa; text-decoration: none; font-size: 0.9rem; margin-bottom: 1rem; display: inline-block;">← Volver a categorías</a>
        <div class="etiqueta-card" style="background:${data.color}; color:${data.color === '#B4F556' ? '#151515' : '#fff'};">${data.label}</div>
        <h2>Diseños en competencia</h2>
        <p>Desliza o usa las flechas para ver todas las opciones. Haz clic en la imagen para ampliarla o pulsa votar.</p>
        
        <div class="contenedor-carrusel" style="margin-top: 1.5rem; position: relative;">
            ${data.images.length > 1 ? `<button onclick="scrollVoteCarousel(-1)" class="btn-carrusel left" aria-label="Anterior"><i class="bi bi-chevron-left"></i></button>` : ''}
            <div class="pista-carrusel" id="voteCarousel">
                ${items}
            </div>
            ${data.images.length > 1 ? `<button onclick="scrollVoteCarousel(1)" class="btn-carrusel right" aria-label="Siguiente"><i class="bi bi-chevron-right"></i></button>` : ''}
        </div>
        ${data.images.length > 1 ? `<div class="carrusel-dots" id="voteDots">${data.images.map((_, i) => `<button class="carrusel-dot ${i === 0 ? 'active' : ''}" onclick="goToVoteSlide(${i})" aria-label="Ir al diseño ${i + 1}"></button>`).join('')}</div>` : ''}
        <div aria-live="polite" id="voteAriaStatus" class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);"></div>
    `;

    // Observar scroll para actualizar dots
    if (data.images.length > 1) {
        const track = document.getElementById('voteCarousel');
        if (track) {
            track.addEventListener('scroll', updateVoteDots);
        }
    }
}

function scrollVoteCarousel(direction) {
    const track = document.getElementById('voteCarousel');
    if (track) {
        const itemWidth = track.clientWidth;
        track.scrollBy({ left: direction * itemWidth, behavior: 'smooth' });
    }
}

function updateVoteDots() {
    const track = document.getElementById('voteCarousel');
    const dots = document.querySelectorAll('#voteDots .carrusel-dot');
    if (!track || dots.length === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
}

function goToVoteSlide(index) {
    const track = document.getElementById('voteCarousel');
    if (track) {
        track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' });
    }
}

function scrollGalleryCarousel(direction) {
    const track = document.getElementById('galleryCarousel');
    if (track) {
        // En la galería queremos avanzar de 1 en 1, pero cada item puede ser más pequeño que el contenedor. 
        // Si queremos ir de item en item, usamos clientWidth porque el css dice que ocupan 100% ahora.
        // Espera, las imagenes de galeria no tenían flex: 100%. Voy a forzar el comportamiento asumiendo itemWidth=100% del track.
        const itemWidth = track.clientWidth;
        track.scrollBy({ left: direction * itemWidth, behavior: 'smooth' });
    }
}

function openLightboxForVote(src, alt) {
    pushModalState();
    document.getElementById('lightboxImg').src = src;
    document.getElementById('lightboxImg').alt = alt;
    document.getElementById('lightboxOverlay').classList.add('active');
}

function closeCardDetail(fromBackButton = false) {
    const backBtn = document.querySelector('#cardDetailBody a[onclick*="votaciones"]');
    if (backBtn) {
        openCardDetail(null, 'votaciones', true);
        if (!fromBackButton) history.back();
        return;
    }
    const overlay = document.getElementById('cardDetailOverlay');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    if (!fromBackButton) history.back();
}

// ── Votaciones ──
let currentVote = null; // Guardará { catKey, imageId }

function renderVoteModalDesc(email) {
    const descEl = document.getElementById('voteModalDesc');
    descEl.textContent = '';
    descEl.appendChild(document.createTextNode('Confirmarás tu voto con '));
    const strong = document.createElement('strong');
    strong.textContent = email;
    descEl.appendChild(strong);
    descEl.appendChild(document.createTextNode(' ('));
    const changeLink = document.createElement('a');
    changeLink.href = '#';
    changeLink.textContent = 'cambiar';
    changeLink.style.color = 'var(--accent-green)';
    changeLink.style.textDecoration = 'underline';
    changeLink.onclick = function (ev) { changeSavedEmail(ev, 'vote'); };
    descEl.appendChild(changeLink);
    descEl.appendChild(document.createTextNode('). Si ya habías votado en esta categoría, tu voto anterior será reemplazado por este diseño.'));
}

function openVoteModal(catKey, imageId, imageTitle, imageSrc) {
    const launchVote = (email) => {
        if (!canRequest()) {
            return; // Anti-spam
        }
        pushModalState();
        currentVote = { catKey, imageId, imageTitle };
        const data = cardData.votaciones.categories.find(c => c.key === catKey);

        document.getElementById('voteModalTag').textContent = data.label;
        document.getElementById('voteModalTag').style.background = data.color;
        document.getElementById('voteModalTag').style.color = (data.color === '#B4F556') ? '#151515' : '#fff';
        document.getElementById('voteModalTitle').textContent = 'Votar por "' + imageTitle + '"';
        renderVoteModalDesc(email);
        document.getElementById('voteModalIcon').innerHTML = `<img src="${imageSrc}" alt="${imageTitle}">`;

        document.getElementById('voteError').style.display = 'none';
        document.getElementById('voteForm').style.display = 'block';
        document.getElementById('voteSuccess').style.display = 'none';

        const overlay = document.getElementById('voteOverlay');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        initTurnstile("turnstile-container");
    };

    requireUserEmail('Ingresa tu correo una sola vez para validar tu voto y quedar listo para participar.', launchVote);
}

function closeVoteModal() {
    document.getElementById('voteOverlay').classList.remove('active');
    // Restaurar el overflow solo si el cardDetailOverlay no está activo
    if (!document.getElementById('cardDetailOverlay').classList.contains('active')) {
        document.body.style.overflow = '';
    }
    currentVote = null;
}

async function submitVote(e) {
    e.preventDefault();
    const email = getSavedUserEmail();
    if (!email) {
        openLoginModal('Ingresa tu correo una sola vez para validar tu voto.', (savedEmail) => {
            renderVoteModalDesc(savedEmail);
        });
        return;
    }
    if (!canRequest()) return;

    const { catKey, imageId, imageTitle } = currentVote;

    // Confirmación antes de enviar
    const existingVoteKey = 'voter_' + catKey + '_' + email;
    const previousVote = localStorage.getItem(existingVoteKey);
    let confirmMsg = '¿Estás seguro de votar por "' + imageTitle + '"?';
    if (previousVote && previousVote !== imageId) {
        confirmMsg = 'Ya votaste en esta categoría. ¿Deseas cambiar tu voto a "' + imageTitle + '"?';
    }
    if (!confirm(confirmMsg)) return;

    const submitBtn = document.getElementById('voteSubmitBtn');
    const errorDiv = document.getElementById('voteError');
    const originalText = submitBtn.innerHTML;

    submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Registrando...';
    submitBtn.disabled = true;
    errorDiv.style.display = 'none';

    // Usamos el nombre/título de la insignia para guardarlo en la hoja en lugar del ID largo
    const identifier = imageTitle && imageTitle.trim() !== "" ? imageTitle : imageId;

    const securityToken = await getSecurityToken();
    const payload = {
        action: 'submit_vote',
        email: email,
        categoria: catKey,
        imageId: identifier,
        turnstileToken: securityToken
    };

    fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
    })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                const storageKey = 'voter_' + catKey + '_' + email;
                localStorage.setItem(storageKey, imageId);

                document.getElementById('voteForm').style.display = 'none';
                document.getElementById('voteSuccess').style.display = 'flex';

                // Reseteamos el token para la siguiente votación
                if (window.turnstile && _turnstileWidgetId !== null) {
                    _currentTurnstileToken = "";
                    turnstile.reset(_turnstileWidgetId);
                }
                setTimeout(() => {
                    closeVoteModal();
                    submitBtn.innerHTML = originalText;
                    submitBtn.disabled = false;
                }, 2000);
            } else {
                throw new Error(data.message || 'Error al votar');
            }
        })
        .catch(err => {
            errorDiv.textContent = err.message;
            errorDiv.style.display = 'block';
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            // Permitir regenerar token de inmediato para reintentar
            if (window.turnstile && _turnstileWidgetId !== null) {
                _currentTurnstileToken = "";
                turnstile.reset(_turnstileWidgetId);
            }
        });
}

// ── Identificación bajo demanda (se pide al votar o subir y queda guardada) ──
const USER_EMAIL_STORAGE_KEY = 'currentUserEmail';
let _pendingAuthAction = null;

function getSavedUserEmail() {
    try {
        const localEmail = localStorage.getItem(USER_EMAIL_STORAGE_KEY);
        if (localEmail) {
            sessionStorage.setItem(USER_EMAIL_STORAGE_KEY, localEmail);
            return localEmail;
        }
        const sessionEmail = sessionStorage.getItem(USER_EMAIL_STORAGE_KEY);
        if (sessionEmail) {
            localStorage.setItem(USER_EMAIL_STORAGE_KEY, sessionEmail);
            return sessionEmail;
        }
    } catch (_) {
        try { return sessionStorage.getItem(USER_EMAIL_STORAGE_KEY) || ''; } catch (__) { return ''; }
    }
    return '';
}

function saveUserEmail(email) {
    const normalized = (email || '').trim().toLowerCase();
    if (!normalized) return '';
    try { localStorage.setItem(USER_EMAIL_STORAGE_KEY, normalized); } catch (_) { }
    try { sessionStorage.setItem(USER_EMAIL_STORAGE_KEY, normalized); } catch (_) { }
    return normalized;
}

function openLoginModal(contextMsg, onSuccess) {
    _pendingAuthAction = (typeof onSuccess === 'function') ? onSuccess : null;
    const descEl = document.getElementById('loginModalDesc');
    if (descEl) {
        descEl.textContent = contextMsg || 'Escribe tu correo una sola vez para validar tus votos y registrar tus diseños.';
    }
    const input = document.getElementById('loginEmail');
    if (input) {
        input.value = getSavedUserEmail();
    }
    pushModalState();
    document.getElementById('loginOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(() => { if (input) input.focus(); }, 60);
}

function closeLoginModal() {
    document.getElementById('loginOverlay').classList.remove('active');
    _pendingAuthAction = null;
    const otherActive =
        document.getElementById('cardDetailOverlay').classList.contains('active') ||
        document.getElementById('voteOverlay').classList.contains('active') ||
        document.getElementById('uploadFormOverlay').classList.contains('active') ||
        document.getElementById('galleryOverlay').classList.contains('active');
    if (!otherActive) {
        document.body.style.overflow = '';
    }
}

function requireUserEmail(contextMsg, onReady) {
    const saved = getSavedUserEmail();
    if (saved) {
        onReady(saved);
        return;
    }
    openLoginModal(contextMsg, onReady);
}

function changeSavedEmail(e, context) {
    if (e) e.preventDefault();
    const msg = context === 'upload'
        ? 'Escribe el correo con el que quieres enviar tu diseño.'
        : 'Escribe el correo con el que quieres confirmar tu voto.';
    openLoginModal(msg, (newEmail) => {
        if (context === 'upload') {
            document.getElementById('uploadUserEmailDisplay').textContent = newEmail;
        } else if (context === 'vote') {
            renderVoteModalDesc(newEmail);
        }
    });
}

function submitLogin(e) {
    e.preventDefault();
    const rawEmail = document.getElementById('loginEmail').value;
    const saved = saveUserEmail(rawEmail);
    if (saved) {
        trackEvent('login_submit');
        const nextAction = _pendingAuthAction;
        _pendingAuthAction = null;
        document.getElementById('loginOverlay').classList.remove('active');
        if (nextAction) {
            nextAction(saved);
        } else {
            closeLoginModal();
        }
    }
}

// ── Event Listeners ──
document.addEventListener('DOMContentLoaded', function () {
    trackEvent('page_view');
    // Acceso libre al cargar: solo sincronizamos el correo si ya fue guardado antes
    getSavedUserEmail();

    document.getElementById('loginOverlay').addEventListener('click', function (e) {
        if (e.target === this) closeLoginModal();
    });

    document.getElementById('galleryOverlay').addEventListener('click', function (e) {
        if (e.target === this) closeGallery();
    });

    document.getElementById('cardDetailOverlay').addEventListener('click', function (e) {
        if (e.target === this) closeCardDetail();
    });

    document.getElementById('voteOverlay').addEventListener('click', function (e) {
        if (e.target === this) closeVoteModal();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeTopModal();
        }
    });
});

function closeTopModal(fromBackButton = false) {
    if (document.getElementById('loginOverlay').classList.contains('active')) {
        closeLoginModal();
        if (!fromBackButton) history.back();
    } else if (document.getElementById('lightboxOverlay').classList.contains('active')) {
        closeLightbox();
        if (!fromBackButton) history.back();
    } else if (document.getElementById('voteOverlay').classList.contains('active')) {
        closeVoteModal();
        if (!fromBackButton) history.back();
    } else if (document.getElementById('uploadFormOverlay').classList.contains('active')) {
        closeUploadForm();
        if (!fromBackButton) history.back();
    } else if (document.getElementById('dropzoneOverlay').classList.contains('active')) {
        closeDropzone();
        if (!fromBackButton) history.back();
    } else if (document.getElementById('cardDetailOverlay').classList.contains('active')) {
        closeCardDetail(fromBackButton);
    } else if (document.getElementById('galleryOverlay').classList.contains('active')) {
        closeGallery();
        if (!fromBackButton) history.back();
    }
}

// ── Manejo del botón "Atrás" en móviles (History API) ──
window.addEventListener('popstate', (e) => {
    closeTopModal(true);
});

// ── Magic Scroll Top Button ──
function updateScrollEffects() {
    const btn = document.querySelector('.btn-subir');
    if (btn) {
        if (window.scrollY > 300) {
            btn.classList.add('visible');
        } else {
            btn.classList.remove('visible');
        }
    }

    // Hero image and buttons fade on scroll
    const heroImg = document.getElementById('heroImage');
    const btnOutline = document.querySelector('.btn-borde');
    const btnSolid = document.querySelector('.hero-contenido .btn-solido');
    const fade = Math.max(0, 1 - window.scrollY / 400);

    if (heroImg) heroImg.style.opacity = fade;
    if (btnOutline) {
        btnOutline.style.opacity = fade;
        btnOutline.style.pointerEvents = fade < 0.1 ? 'none' : '';
    }
    if (btnSolid) {
        btnSolid.style.opacity = fade;
        btnSolid.style.pointerEvents = fade < 0.1 ? 'none' : '';
        btnSolid.style.transition = 'opacity 0.3s ease';
    }

    // Efecto fade-out para la sección bases al subir (hacer scroll hacia abajo)
    const seccionBases = document.getElementById('bases');
    if (seccionBases) {
        const rect = seccionBases.getBoundingClientRect();
        // Usamos rect.bottom para que la sección entera empiece a desaparecer 
        // solo cuando el final de la sección esté cerca de arriba,
        // evitando que desaparezca antes de que puedas leer las últimas cards.
        if (rect.bottom < 400) {
            const opacity = Math.max(0, rect.bottom / 400);
            seccionBases.style.opacity = opacity;
            seccionBases.style.pointerEvents = opacity < 0.1 ? 'none' : '';
        } else {
            seccionBases.style.opacity = 1;
            seccionBases.style.pointerEvents = '';
        }
    }

    // CTA Banner fade on reaching footer (solo en escritorio con puntero fino)
    const ctaBanner = document.querySelector('.banner-llamada-accion');
    const footer = document.querySelector('.pie-pagina');
    if (ctaBanner && footer) {
        const isTouchOrCompact = window.matchMedia('(hover: none), (pointer: coarse), (max-width: 1024px)').matches;
        if (isTouchOrCompact) {
            ctaBanner.style.opacity = 1;
            ctaBanner.style.pointerEvents = '';
        } else {
            const footerRect = footer.getBoundingClientRect();
            if (footerRect.top < window.innerHeight) {
                const visibleFooter = window.innerHeight - footerRect.top;
                const ctaFade = Math.max(0, 1 - visibleFooter / 500);
                ctaBanner.style.opacity = ctaFade;
                ctaBanner.style.pointerEvents = ctaFade < 0.1 ? 'none' : '';
            } else {
                ctaBanner.style.opacity = 1;
                ctaBanner.style.pointerEvents = '';
            }
        }
    }
}

window.addEventListener('scroll', updateScrollEffects, { passive: true });
window.addEventListener('resize', updateScrollEffects, { passive: true });
document.addEventListener('DOMContentLoaded', updateScrollEffects);

// ── Apertura Directa de Canal de WhatsApp (Móvil vs Escritorio) ──
function abrirCanalWhatsApp(e) {
    if (e) e.preventDefault();
    const canalCode = '0029VaUvbSz2P59ebUVIGY1N';
    const esMovil = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (esMovil) {
        // En móvil invoca el esquema directo de WhatsApp para abrir el canal sin pasar por la lista de chats
        window.location.href = `whatsapp://channel/${canalCode}`;
        setTimeout(() => {
            window.location.href = `https://www.whatsapp.com/channel/${canalCode}`;
        }, 1500);
    } else {
        // En PC abre el endpoint con el código de invitación para cargar el canal en WhatsApp Web
        window.open(`https://web.whatsapp.com/accept?channel_invite_code=${canalCode}`, '_blank', 'noopener,noreferrer');
    }
}

// Forzar eliminación agresiva del logo inyectado por Netlify
setInterval(() => {
    const netlifyElements = document.querySelectorAll('netlify-badge, #netlify-drawer, [data-netlify-deploy-preview], div[class*="netlify-feedback"], a[href*="netlify.com"]');
    netlifyElements.forEach(el => {
        // Asegurarnos de no borrar links legítimos a menos que parezcan el badge
        if (el.tagName.toLowerCase() === 'a' && el.textContent.includes('Netlify') && el.textContent.includes('Powered')) {
            el.remove();
        } else if (el.tagName.toLowerCase() !== 'a') {
            el.remove();
        }
    });
}, 1000);

// ── Analítica ligera de visitas y embudo ──
function getAnalyticsIds() {
    let isNew = false;
    let vid = '';
    let sid = '';
    try {
        vid = localStorage.getItem('camver_vid') || '';
        if (!vid) {
            vid = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
            localStorage.setItem('camver_vid', vid);
            isNew = true;
        }
        sid = sessionStorage.getItem('camver_sid') || '';
        if (!sid) {
            sid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
            sessionStorage.setItem('camver_sid', sid);
        }
    } catch (_) {
        vid = 'v_mem';
        sid = 's_mem';
    }
    return { vid, sid, isNew };
}

function detectTrafficSource() {
    try {
        const params = new URLSearchParams(window.location.search);
        const utm = (params.get('utm_source') || '').trim();
        if (utm) return utm.slice(0, 60);
        const ref = (document.referrer || '').trim();
        if (!ref) return 'Directo / WhatsApp';
        const host = new URL(ref).hostname.toLowerCase();
        if (host.includes('instagram')) return 'Instagram';
        if (host.includes('facebook') || host.includes('fb.com') || host.includes('l.fb')) return 'Facebook';
        if (host.includes('whatsapp') || host.includes('wa.me')) return 'WhatsApp';
        if (host.includes('google')) return 'Google';
        if (host === window.location.hostname.toLowerCase()) return 'Interno';
        return host;
    } catch (_) {
        return 'Directo / WhatsApp';
    }
}

function trackEvent(evento, detalle = '') {
    try {
        const dedupeKey = 'camver_ev_' + evento + '_' + detalle;
        if (sessionStorage.getItem(dedupeKey)) return;
        sessionStorage.setItem(dedupeKey, '1');

        const { vid, sid, isNew } = getAnalyticsIds();
        const esMovil = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        fetch(SCRIPT_URL, {
            method: 'POST',
            keepalive: true,
            body: JSON.stringify({
                action: 'track_event',
                evento: evento,
                detalle: detalle,
                sessionId: sid,
                visitorId: vid,
                dispositivo: esMovil ? 'Móvil' : 'PC',
                origen: detectTrafficSource(),
                esNuevo: isNew
            })
        }).catch(() => { });
    } catch (_) {
        // Silencioso para nunca interrumpir al usuario
    }
}
