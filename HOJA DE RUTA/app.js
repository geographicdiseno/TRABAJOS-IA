(() => {
    const SCRIPT_URL = "https://script.google.com/macros/s/AKfycby54ezecIQomA-e0dMrnOS30z4nJpCdJ45N_fOOZPTMOK_P6vI-sVbkPzbURzWilHAD/exec";
    const STORAGE_KEY = "hoja_ruta_alegre_juventud_v2";
    const AREAS = [
        "Corporalidad",
        "Creatividad",
        "Carácter",
        "Sociabilidad",
        "Afectividad",
        "Espiritualidad"
    ];
    const DEFAULT_VALUES = {
        groupName: "GRUPO SANTA ISABEL DE HUNGRÍA",
        unitName: "AVANZADA ALEGRE JUVENTUD"
    };
    const MATERIAL_PLACEHOLDERS = [
        "Ej: Lápices de colores...",
        "Ej: Bloc de hojas...",
        "Ej: Témperas...",
        "Ej: Hojas de papel..."
    ];

    // Referencias DOM
    const previewBtn = document.getElementById("previewBtn");
    const downloadBtn = document.getElementById("downloadBtn");
    const submitBtn = document.getElementById("submitBtn");
    const clearBtn = document.getElementById("clearBtn");
    const addMaterialBtn = document.getElementById("addMaterialBtn");
    const materialList = document.getElementById("materialList");
    const devAreasEl = document.getElementById("developmentAreas");
    const draftStatusEl = document.getElementById("draftStatus");
    const draftStatusText = document.getElementById("draftStatusText");

    const loaderOverlay = document.getElementById("loaderOverlay");
    const loaderTitle = document.getElementById("loaderTitle");
    const loaderSubtitle = document.getElementById("loaderSubtitle");

    const previewModal = document.getElementById("previewModal");
    const previewBody = document.getElementById("previewBody");
    const previewPageBadge = document.getElementById("previewPageBadge");
    const closePreviewBtn = document.getElementById("closePreviewBtn");
    const modalDownloadBtn = document.getElementById("modalDownloadBtn");
    const modalDriveBtn = document.getElementById("modalDriveBtn");

    const toast = document.getElementById("toast");
    const toastIcon = document.getElementById("toastIcon");
    const toastMessage = document.getElementById("toastMessage");
    const scrollTopBtn = document.getElementById("scrollTopBtn");

    const FIELD_IDS = [
        "groupName",
        "unitName",
        "responsible",
        "participants",
        "activityName",
        "activityDate",
        "activityPlace",
        "activityDescription",
        "objective",
        "risks",
        "closure"
    ];

    let toastTimer = null;
    let saveTimer = null;
    let lastGeneratedPdf = null;
    let fallbackBlobUrl = null;
    let isBusy = false;

    // ── Utilidades visuales ──
    function autoResize(el) {
        if (!el) return;
        el.style.height = "auto";
        el.style.height = el.scrollHeight + "px";
    }

    function autoResizeAll() {
        document.querySelectorAll("textarea").forEach(autoResize);
    }

    function showToast(message, isError = false, duration = 4200) {
        clearTimeout(toastTimer);
        toast.classList.toggle("is-error", isError);
        toastIcon.textContent = isError ? "!" : "✓";
        toastMessage.textContent = message;
        toast.classList.add("show");
        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, duration);
    }

    function showLoader(title, subtitle = "") {
        loaderTitle.textContent = title;
        loaderSubtitle.textContent = subtitle;
        loaderOverlay.setAttribute("aria-hidden", "false");
        loaderOverlay.classList.add("active");
    }

    function hideLoader() {
        loaderOverlay.classList.remove("active");
        loaderOverlay.setAttribute("aria-hidden", "true");
    }

    function setActionsDisabled(disabled) {
        isBusy = disabled;
        [previewBtn, downloadBtn, submitBtn, modalDownloadBtn, modalDriveBtn].forEach((b) => {
            if (b) b.disabled = disabled;
        });
    }

    // ── Lista dinámica de Materiales ──
    function createMaterialRow(value = "", placeholder = "Nuevo material...") {
        const li = document.createElement("li");
        li.className = "material-item";

        const bullet = document.createElement("span");
        bullet.className = "material-bullet";
        bullet.setAttribute("aria-hidden", "true");

        const textarea = document.createElement("textarea");
        textarea.className = "material-input";
        textarea.rows = 1;
        textarea.placeholder = placeholder;
        textarea.value = value;

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "btn-remove-material";
        removeBtn.setAttribute("aria-label", "Quitar material");
        removeBtn.title = "Quitar material";
        removeBtn.textContent = "✕";

        li.append(bullet, textarea, removeBtn);
        return li;
    }

    function bindMaterialTextareaEvents(container) {
        container.addEventListener("input", (e) => {
            if (e.target.classList.contains("material-input")) {
                autoResize(e.target);
                scheduleDraftSave();
            }
        });

        container.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey && e.target.classList.contains("material-input")) {
                e.preventDefault();
                const row = createMaterialRow("");
                const currentLi = e.target.closest(".material-item");
                currentLi.insertAdjacentElement("afterend", row);
                const newTa = row.querySelector(".material-input");
                autoResize(newTa);
                newTa.focus();
                scheduleDraftSave();
            }
        });

        container.addEventListener("click", (e) => {
            const removeBtn = e.target.closest(".btn-remove-material");
            if (!removeBtn) return;
            const items = materialList.querySelectorAll(".material-item");
            const li = removeBtn.closest(".material-item");
            if (items.length <= 1) {
                const ta = li.querySelector(".material-input");
                ta.value = "";
                autoResize(ta);
            } else {
                li.remove();
            }
            scheduleDraftSave();
        });
    }

    addMaterialBtn.addEventListener("click", () => {
        const idx = materialList.querySelectorAll(".material-item").length;
        const placeholder = MATERIAL_PLACEHOLDERS[idx] || "Escribe otro material...";
        const row = createMaterialRow("", placeholder);
        materialList.appendChild(row);
        const ta = row.querySelector(".material-input");
        autoResize(ta);
        ta.focus();
        scheduleDraftSave();
    });

    bindMaterialTextareaEvents(materialList);

    // ── Delegación de eventos para Áreas de Desarrollo (inmune a re-renders) ──
    devAreasEl.addEventListener("click", (e) => {
        const tag = e.target.closest(".dev-tag");
        if (!tag) return;
        const isActive = tag.classList.toggle("active");
        tag.setAttribute("aria-pressed", String(isActive));
        scheduleDraftSave();
    });

    // ── Auto-resize y autoguardado para campos de texto ──
    FIELD_IDS.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("input", () => {
            if (el.tagName === "TEXTAREA") autoResize(el);
            scheduleDraftSave();
        });
    });

    function collectRawState() {
        const fields = {};
        FIELD_IDS.forEach((id) => {
            const el = document.getElementById(id);
            fields[id] = el ? el.value : "";
        });
        const materials = Array.from(materialList.querySelectorAll(".material-input")).map((el) => el.value);
        const activeAreas = Array.from(devAreasEl.querySelectorAll(".dev-tag.active")).map((b) =>
            b.textContent.trim()
        );
        return { fields, materials, activeAreas };
    }

    function saveDraftNow() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(collectRawState()));
            draftStatusEl.classList.remove("saving");
            const now = new Date();
            const hh = String(now.getHours()).padStart(2, "0");
            const mm = String(now.getMinutes()).padStart(2, "0");
            draftStatusText.textContent = `Borrador guardado · ${hh}:${mm}`;
        } catch {
            draftStatusText.textContent = "Sin almacenamiento local";
        }
    }

    function scheduleDraftSave() {
        draftStatusEl.classList.add("saving");
        draftStatusText.textContent = "Guardando borrador...";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveDraftNow, 450);
    }

    function restoreDraft() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                autoResizeAll();
                return;
            }
            const saved = JSON.parse(raw);
            if (saved.fields) {
                FIELD_IDS.forEach((id) => {
                    const el = document.getElementById(id);
                    if (el && typeof saved.fields[id] === "string") {
                        el.value = saved.fields[id];
                    }
                });
            }
            if (Array.isArray(saved.materials) && saved.materials.length > 0) {
                materialList.innerHTML = "";
                saved.materials.forEach((val, idx) => {
                    const ph = MATERIAL_PLACEHOLDERS[idx] || "Escribe otro material...";
                    materialList.appendChild(createMaterialRow(val, ph));
                });
            }
            if (Array.isArray(saved.activeAreas)) {
                const activeSet = new Set(saved.activeAreas);
                devAreasEl.querySelectorAll(".dev-tag").forEach((btn) => {
                    const active = activeSet.has(btn.textContent.trim());
                    btn.classList.toggle("active", active);
                    btn.setAttribute("aria-pressed", String(active));
                });
            }
            draftStatusText.textContent = "Borrador recuperado";
        } catch {
            // Si el borrador está corrupto, iniciar limpio
        }
        autoResizeAll();
    }

    function resetForm(statusLabel = "Formulario limpio") {
        clearTimeout(saveTimer);
        draftStatusEl.classList.remove("saving");

        FIELD_IDS.forEach((id) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.value = DEFAULT_VALUES[id] || "";
        });

        const datePickerEl = document.getElementById("activityDatePicker");
        if (datePickerEl) datePickerEl.value = "";

        materialList.innerHTML = "";
        for (let i = 0; i < 3; i++) {
            materialList.appendChild(createMaterialRow("", MATERIAL_PLACEHOLDERS[i]));
        }

        devAreasEl.querySelectorAll(".dev-tag").forEach((btn) => {
            btn.classList.remove("active");
            btn.setAttribute("aria-pressed", "false");
        });

        lastGeneratedPdf = null;

        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            // ignore
        }
        autoResizeAll();
        draftStatusText.textContent = statusLabel;
    }

    clearBtn.addEventListener("click", () => {
        const confirmed = window.confirm(
            "¿Quieres limpiar todos los campos de la Hoja de Ruta? Se conservarán el nombre del grupo y de la unidad."
        );
        if (!confirmed) return;

        resetForm("Formulario limpio");
        showToast("Formulario reiniciado.");
    });

    // ── Recolección limpia para PDF ──
    function collectFormData() {
        const materials = Array.from(materialList.querySelectorAll(".material-input"))
            .map((el) => el.value.trim())
            .filter((val) => val.length > 0);

        const activeAreas = new Set(
            Array.from(devAreasEl.querySelectorAll(".dev-tag.active")).map((b) => b.textContent.trim())
        );

        const val = (id) => (document.getElementById(id)?.value || "").trim();

        return {
            groupName: val("groupName"),
            unitName: val("unitName"),
            responsible: val("responsible"),
            participants: val("participants"),
            activityName: val("activityName"),
            activityDate: val("activityDate"),
            activityPlace: val("activityPlace"),
            activityDescription: val("activityDescription"),
            materials,
            activeAreas,
            objective: val("objective"),
            risks: val("risks"),
            closure: val("closure")
        };
    }

    function buildSafeFileName(activityName) {
        const base = (activityName || "Hoja_de_Ruta")
            .normalize("NFC")
            .replace(/[\\/:*?"<>|]+/g, "")
            .replace(/\s+/g, "_")
            .replace(/^_+|_+$/g, "");
        return base || "Hoja_de_Ruta";
    }

    // Genera un PNG optimizado (200x200) para mantener el PDF liviano y nítido,
    // con respaldo automático a assets/logo.js (útil en modo file://)
    function getLogoDataUrl() {
        return new Promise((resolve) => {
            const img = document.getElementById("logo-oficial");
            if (img && img.complete && img.naturalWidth > 0) {
                try {
                    const size = 200;
                    const canvas = document.createElement("canvas");
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, size, size);
                    resolve(canvas.toDataURL("image/png"));
                    return;
                } catch {
                    // Canvas tainted en file:// → usa respaldo logoBase64
                }
            }
            if (typeof logoBase64 === "string" && logoBase64.startsWith("data:image/")) {
                resolve(logoBase64);
                return;
            }
            resolve(null);
        });
    }

    // ── Construcción del PDF Vectorial (pdfmake) ──
    function buildParagraphBlocks(rawText) {
        if (!rawText) {
            return [{ text: "Sin especificar.", italics: true, color: "#7C6C8F", fontSize: 10, margin: [0, 2, 0, 2] }];
        }

        const lines = rawText.split(/\r?\n/);
        const blocks = [];
        let i = 0;

        while (i < lines.length) {
            const line = lines[i].trim();
            if (!line) {
                i++;
                continue;
            }

            const isPhaseHeading =
                /^(Fase\s+\d+|Etapa\s+\d+|Parte\s+\d+|Estaci[oó]n\s+\d+|Momento\s+\d+)/i.test(line) &&
                line.length < 95;

            if (isPhaseHeading) {
                const headingNode = {
                    text: line,
                    bold: true,
                    fontSize: 10.5,
                    color: "#2E0854",
                    margin: [0, 8, 0, 3]
                };
                let nextIdx = i + 1;
                while (nextIdx < lines.length && !lines[nextIdx].trim()) nextIdx++;
                if (nextIdx < lines.length) {
                    const nextText = lines[nextIdx].trim();
                    blocks.push({
                        unbreakable: true,
                        stack: [
                            headingNode,
                            {
                                text: nextText,
                                fontSize: 10,
                                lineHeight: 1.45,
                                color: "#230A3D",
                                margin: [0, 0, 0, 4]
                            }
                        ]
                    });
                    i = nextIdx + 1;
                    continue;
                }
                blocks.push(headingNode);
                i++;
            } else {
                blocks.push({
                    text: line,
                    fontSize: 10,
                    lineHeight: 1.45,
                    color: "#230A3D",
                    margin: [0, 0, 0, 4]
                });
                i++;
            }
        }
        return blocks;
    }

    function metaCell(label, value) {
        return {
            stack: [
                {
                    text: label.toUpperCase(),
                    fontSize: 7.5,
                    bold: true,
                    color: "#2E0854",
                    characterSpacing: 0.5,
                    margin: [0, 0, 0, 3]
                },
                {
                    text: value || "—",
                    fontSize: 10.2,
                    color: value ? "#230A3D" : "#8F82A1",
                    lineHeight: 1.35
                }
            ],
            margin: [4, 4, 4, 4]
        };
    }

    let cachedPdfFontName = null;

    async function ensurePdfLexendFont() {
        if (cachedPdfFontName) return cachedPdfFontName;
        if (!window.pdfMake) return "Roboto";

        const loadFontBase64 = async (url) => {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buf = await res.arrayBuffer();
            const bytes = new Uint8Array(buf);
            let binary = "";
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
                binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            }
            return btoa(binary);
        };

        try {
            const [regularB64, boldB64] = await Promise.all([
                loadFontBase64("assets/fonts/Lexend-Regular.ttf"),
                loadFontBase64("assets/fonts/Lexend-Bold.ttf")
            ]);

            window.pdfMake.vfs = window.pdfMake.vfs || {};
            window.pdfMake.vfs["Lexend-Regular.ttf"] = regularB64;
            window.pdfMake.vfs["Lexend-Bold.ttf"] = boldB64;

            window.pdfMake.fonts = {
                ...(window.pdfMake.fonts || {}),
                Roboto: {
                    normal: "Roboto-Regular.ttf",
                    bold: "Roboto-Medium.ttf",
                    italics: "Roboto-Italic.ttf",
                    bolditalics: "Roboto-MediumItalic.ttf"
                },
                Lexend: {
                    normal: "Lexend-Regular.ttf",
                    bold: "Lexend-Bold.ttf",
                    italics: "Lexend-Regular.ttf",
                    bolditalics: "Lexend-Bold.ttf"
                }
            };
            cachedPdfFontName = "Lexend";
            return "Lexend";
        } catch {
            cachedPdfFontName = "Roboto";
            return "Roboto";
        }
    }

    function roundedCapSvg(position, fillColor, strokeColor, radius = 10, width = 540, splitCenter = false) {
        const r = radius;
        const sw = 0.8;
        const inset = sw / 2;
        const x0 = inset;
        const x1 = width - inset;
        const fillPath = position === "top"
            ? `M ${x0} ${r} A ${r - inset} ${r - inset} 0 0 1 ${r} ${inset} L ${width - r} ${inset} A ${r - inset} ${r - inset} 0 0 1 ${x1} ${r} L ${x1} ${r} L ${x0} ${r} Z`
            : `M ${x0} 0 L ${x1} 0 A ${r - inset} ${r - inset} 0 0 1 ${width - r} ${r - inset} L ${r} ${r - inset} A ${r - inset} ${r - inset} 0 0 1 ${x0} 0 Z`;
        const strokePath = position === "top"
            ? `M ${x0} ${r} A ${r - inset} ${r - inset} 0 0 1 ${r} ${inset} L ${width - r} ${inset} A ${r - inset} ${r - inset} 0 0 1 ${x1} ${r}`
            : `M ${x0} 0 A ${r - inset} ${r - inset} 0 0 0 ${r} ${r - inset} L ${width - r} ${r - inset} A ${r - inset} ${r - inset} 0 0 0 ${x1} 0`;
        const centerLine = splitCenter
            ? `<line x1="${width / 2}" y1="${position === "top" ? inset : 0}" x2="${width / 2}" y2="${position === "top" ? r : r - inset}" stroke="${strokeColor}" stroke-width="${sw}"/>`
            : "";
        return {
            svg: `<svg width="${width}" height="${r}" viewBox="0 0 ${width} ${r}" xmlns="http://www.w3.org/2000/svg"><path d="${fillPath}" fill="${fillColor}" stroke="none"/><path d="${strokePath}" fill="none" stroke="${strokeColor}" stroke-width="${sw}"/>${centerLine}</svg>`,
            width
        };
    }

    function buildRoundedCard({ stackContent, fillColor = "#FAF7FD", strokeColor = "#E2D6F0", radius = 10, paddingX = 12, margin = [0, 0, 0, 10], unbreakable = true }) {
        return {
            unbreakable,
            margin,
            stack: [
                roundedCapSvg("top", fillColor, strokeColor, radius),
                {
                    table: {
                        widths: ["*"],
                        body: [[{
                            fillColor,
                            stack: stackContent,
                            margin: [paddingX, 0, paddingX, 0]
                        }]]
                    },
                    layout: {
                        hLineWidth: () => 0,
                        vLineWidth: () => 0.8,
                        vLineColor: () => strokeColor,
                        paddingLeft: () => 0,
                        paddingRight: () => 0,
                        paddingTop: () => 1,
                        paddingBottom: () => 1
                    }
                },
                roundedCapSvg("bottom", fillColor, strokeColor, radius)
            ]
        };
    }

    function buildStrategySection(title, subtitle, bodyText) {
        const paragraphs = buildParagraphBlocks(bodyText);
        const isCompact = (bodyText || "").length < 480;

        const headerStack = [
            {
                text: title.toUpperCase(),
                fontSize: 8.5,
                bold: true,
                color: "#2E0854",
                characterSpacing: 0.5,
                margin: [0, 0, 0, subtitle ? 2 : 5]
            }
        ];

        if (subtitle) {
            headerStack.push({
                text: subtitle,
                fontSize: 8,
                italics: true,
                color: "#6B5B7B",
                margin: [0, 0, 0, 6]
            });
        }

        if (isCompact) {
            return buildRoundedCard({
                stackContent: [...headerStack, ...paragraphs],
                fillColor: "#FAF7FD",
                strokeColor: "#E2D6F0",
                radius: 10,
                paddingX: 12,
                margin: [0, 0, 0, 10],
                unbreakable: true
            });
        }

        const firstPara = paragraphs[0];
        const restParas = paragraphs.slice(1);
        return {
            margin: [0, 4, 0, 10],
            stack: [
                {
                    unbreakable: true,
                    stack: [
                        buildRoundedCard({
                            stackContent: headerStack,
                            fillColor: "#F6F1FC",
                            strokeColor: "#E2D6F0",
                            radius: 8,
                            paddingX: 12,
                            margin: [0, 0, 0, 6],
                            unbreakable: true
                        }),
                        { ...firstPara, margin: [10, 0, 10, 4] }
                    ]
                },
                ...restParas.map((p) => ({ ...p, margin: [10, 0, 10, 4] }))
            ]
        };
    }

    function buildPdfDocDefinition(data, logoDataUrl, fontName = "Lexend") {
        const descBlocks = buildParagraphBlocks(data.activityDescription);
        const firstDesc = descBlocks[0];
        const restDesc = descBlocks.slice(1);

        const materialRows = data.materials.length > 0
            ? data.materials.map((item) => ({
                columns: [
                    {
                        width: 14,
                        canvas: [{ type: "rect", x: 0, y: 3, w: 7, h: 7, r: 2, color: "#E6B800" }]
                    },
                    {
                        width: "*",
                        text: item,
                        fontSize: 9.8,
                        bold: true,
                        color: "#2E0854",
                        lineHeight: 1.35
                    }
                ],
                margin: [0, 2.5, 0, 2.5]
            }))
            : [{ text: "No se especificaron materiales.", italics: true, fontSize: 9.5, color: "#6B5B7B" }];

        const areaPillColumns = AREAS.map((area) => {
            const active = data.activeAreas.has(area);
            return {
                width: 85,
                stack: [
                    {
                        canvas: [
                            {
                                type: "rect",
                                x: 0,
                                y: 0,
                                w: 85,
                                h: 24,
                                r: 12,
                                color: active ? "#2E0854" : "#FFFFFF",
                                lineColor: active ? "#2E0854" : "#D8C5EC",
                                lineWidth: 0.9
                            }
                        ]
                    },
                    {
                        text: area,
                        alignment: "center",
                        fontSize: 8,
                        bold: active,
                        color: active ? "#FFFFFF" : "#4A3662",
                        margin: [2, -17, 2, 7]
                    }
                ]
            };
        });

        const headerColumns = [
            logoDataUrl
                ? { image: logoDataUrl, width: 66, alignment: "left" }
                : { text: "", width: 66 },
            {
                width: "*",
                stack: [
                    {
                        text: "HOJA DE RUTA",
                        fontSize: 23,
                        bold: true,
                        color: "#2E0854",
                        alignment: "center",
                        characterSpacing: 0.5,
                        margin: [0, 8, 0, 3]
                    },
                    {
                        text: "“Vive tu propia aventura”",
                        fontSize: 11,
                        italics: true,
                        color: "#5B4A6E",
                        alignment: "center"
                    }
                ]
            },
            { text: "", width: 66 }
        ];

        return {
            pageSize: "LETTER",
            pageMargins: [36, 34, 36, 40],
            info: {
                title: `Hoja de Ruta - ${data.activityName || "Alegre Juventud"}`,
                author: data.responsible || "Avanzada Alegre Juventud"
            },
            footer: (currentPage, pageCount) => ({
                columns: [
                    {
                        text: "Hoja de Ruta · Avanzada Alegre Juventud",
                        fontSize: 8,
                        color: "#7C6C8F",
                        margin: [36, 10, 0, 0]
                    },
                    {
                        text: `Página ${currentPage} de ${pageCount}`,
                        fontSize: 8,
                        bold: true,
                        color: "#5B4A6E",
                        alignment: "right",
                        margin: [0, 10, 36, 0]
                    }
                ]
            }),
            content: [
                {
                    columns: headerColumns,
                    columnGap: 12,
                    margin: [0, 0, 0, 10]
                },
                {
                    canvas: [
                        { type: "rect", x: 0, y: 0, w: 540, h: 1.5, r: 0.75, color: "#E8D5F5" },
                        { type: "rect", x: 225, y: 0, w: 90, h: 1.5, r: 0.75, color: "#E6B800" }
                    ],
                    margin: [0, 0, 0, 14]
                },
                {
                    unbreakable: true,
                    margin: [0, 0, 0, 14],
                    stack: [
                        roundedCapSvg("top", "#FFFFFF", "#E2D6F0", 10, 540, true),
                        {
                            table: {
                                widths: ["*", "*"],
                                dontBreakRows: true,
                                body: [
                                    [metaCell("Nombre del grupo", data.groupName), metaCell("Nombre de la unidad", data.unitName)],
                                    [metaCell("Responsable", data.responsible), metaCell("Participantes", data.participants)],
                                    [metaCell("Nombre actividad", data.activityName), metaCell("Fecha", data.activityDate)],
                                    [{ ...metaCell("Lugar", data.activityPlace), colSpan: 2 }, {}]
                                ]
                            },
                            layout: {
                                hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0 : 0.8),
                                vLineWidth: () => 0.8,
                                hLineColor: () => "#E2D6F0",
                                vLineColor: () => "#E2D6F0",
                                paddingLeft: () => 8,
                                paddingRight: () => 8,
                                paddingTop: (i) => (i === 0 ? 0 : 5),
                                paddingBottom: (i, node) => (i === node.table.body.length - 1 ? 0 : 5)
                            }
                        },
                        roundedCapSvg("bottom", "#FFFFFF", "#E2D6F0", 10, 540, false)
                    ]
                },
                {
                    unbreakable: true,
                    stack: [
                        buildRoundedCard({
                            stackContent: [
                                {
                                    text: "DESCRIPCIÓN DE LA ACTIVIDAD",
                                    fontSize: 9,
                                    bold: true,
                                    color: "#2E0854",
                                    characterSpacing: 0.5
                                },
                                {
                                    text: "(Describa la actividad por fases)",
                                    fontSize: 8,
                                    italics: true,
                                    color: "#6B5B7B",
                                    margin: [0, 2, 0, 0]
                                }
                            ],
                            fillColor: "#F6F1FC",
                            strokeColor: "#E2D6F0",
                            radius: 8,
                            paddingX: 12,
                            margin: [0, 0, 0, 8],
                            unbreakable: true
                        }),
                        firstDesc
                    ]
                },
                ...restDesc,
                buildRoundedCard({
                    stackContent: [
                        {
                            text: "MATERIALES A UTILIZAR",
                            fontSize: 10.5,
                            bold: true,
                            color: "#2E0854",
                            characterSpacing: 0.5,
                            margin: [0, 0, 0, 8]
                        },
                        ...materialRows
                    ],
                    fillColor: "#EDE2F8",
                    strokeColor: "#DCC9F0",
                    radius: 12,
                    paddingX: 14,
                    margin: [0, 12, 0, 14],
                    unbreakable: materialRows.length <= 12
                }),
                {
                    unbreakable: true,
                    margin: [0, 2, 0, 12],
                    stack: [
                        {
                            text: "PLANIFICACIÓN ESTRATÉGICA",
                            fontSize: 11.5,
                            bold: true,
                            color: "#2E0854",
                            characterSpacing: 0.5,
                            margin: [0, 0, 0, 6]
                        },
                        {
                            text: "ÁREAS DE DESARROLLO A POTENCIAR",
                            fontSize: 8,
                            bold: true,
                            color: "#5B4A6E",
                            characterSpacing: 0.5,
                            margin: [0, 0, 0, 8]
                        },
                        {
                            columns: areaPillColumns,
                            columnGap: 6
                        }
                    ]
                },
                buildStrategySection("Objetivo", null, data.objective),
                buildStrategySection("Riesgos", null, data.risks),
                buildStrategySection(
                    "Relación con el énfasis y cierre",
                    "(Detallen el impacto del énfasis y redacten el documento de evaluación recogiendo las conclusiones de la unidad)",
                    data.closure
                )
            ],
            defaultStyle: {
                font: fontName,
                color: "#230A3D"
            }
        };
    }

    async function generatePdfArtifact() {
        if (!window.pdfMake) {
            throw new Error("El motor de PDF aún se está cargando. Intenta de nuevo en unos segundos.");
        }
        const data = collectFormData();
        const safeFileName = buildSafeFileName(data.activityName);
        const [logoDataUrl, fontName] = await Promise.all([
            getLogoDataUrl(),
            ensurePdfLexendFont()
        ]);
        const docDef = buildPdfDocDefinition(data, logoDataUrl, fontName);

        const base64 = await new Promise((resolve, reject) => {
            try {
                window.pdfMake.createPdf(docDef).getBase64((b64) => resolve(b64));
            } catch (err) {
                reject(err);
            }
        });

        const raw = atob(base64);
        const bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        const blob = new Blob([bytes], { type: "application/pdf" });

        lastGeneratedPdf = { base64, bytes, blob, safeFileName };
        return lastGeneratedPdf;
    }

    function triggerLocalDownload(pdfResult) {
        const url = URL.createObjectURL(pdfResult.blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${pdfResult.safeFileName}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    // ── Modal de Vista Previa del PDF ──
    function closePreviewModal() {
        previewModal.classList.remove("open");
        previewModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
        if (fallbackBlobUrl) {
            URL.revokeObjectURL(fallbackBlobUrl);
            fallbackBlobUrl = null;
        }
    }

    async function handlePreview() {
        if (isBusy) return;
        setActionsDisabled(true);
        showLoader("Preparando vista previa...", "Generando documento PDF vectorial sin cortes");
        try {
            const pdfResult = await generatePdfArtifact();
            previewBody.innerHTML = "";

            if (window.pdfjsLib) {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
                const pdf = await window.pdfjsLib.getDocument({ data: pdfResult.bytes.slice() }).promise;
                previewPageBadge.textContent = `${pdf.numPages} ${pdf.numPages === 1 ? "página" : "páginas"} · Carta`;

                const renderScale = window.innerWidth < 640 ? 1.35 : 1.6;
                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                    const page = await pdf.getPage(pageNum);
                    const viewport = page.getViewport({ scale: renderScale });
                    const canvas = document.createElement("canvas");
                    canvas.className = "preview-page-canvas";
                    canvas.width = viewport.width;
                    canvas.height = viewport.height;
                    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;

                    const wrap = document.createElement("div");
                    wrap.className = "preview-page-wrap";
                    wrap.appendChild(canvas);

                    const label = document.createElement("span");
                    label.className = "preview-page-label";
                    label.textContent = `Página ${pageNum} de ${pdf.numPages}`;
                    wrap.appendChild(label);

                    previewBody.appendChild(wrap);
                }
            } else {
                // Respaldo si pdf.js no cargó
                fallbackBlobUrl = URL.createObjectURL(pdfResult.blob);
                previewPageBadge.textContent = "PDF · Carta";
                const iframe = document.createElement("iframe");
                iframe.className = "preview-fallback-frame";
                iframe.src = fallbackBlobUrl;
                iframe.title = "Vista previa del PDF";
                previewBody.appendChild(iframe);
            }

            hideLoader();
            previewModal.classList.add("open");
            previewModal.setAttribute("aria-hidden", "false");
            document.body.classList.add("modal-open");
        } catch (err) {
            hideLoader();
            console.error(err);
            showToast(err.message || "No se pudo abrir la vista previa.", true);
        } finally {
            setActionsDisabled(false);
        }
    }

    async function handleDownload() {
        if (isBusy) return;
        setActionsDisabled(true);
        showLoader("Generando PDF...", "Preparando archivo listo para descargar");
        try {
            const pdfResult = await generatePdfArtifact();
            triggerLocalDownload(pdfResult);
            hideLoader();
            showToast(`Descargado: ${pdfResult.safeFileName}.pdf`);
        } catch (err) {
            hideLoader();
            console.error(err);
            showToast(err.message || "Error al generar el PDF.", true);
        } finally {
            setActionsDisabled(false);
        }
    }

    async function handleDriveUpload() {
        if (isBusy) return;
        setActionsDisabled(true);
        showLoader("Generando Hoja de Ruta...", "Armando documento PDF vectorial sin cortes");
        try {
            const pdfResult = await generatePdfArtifact();
            showLoader("Subiendo a Google Drive...", `Enviando ${pdfResult.safeFileName}.pdf`);

            const response = await fetch(SCRIPT_URL, {
                method: "POST",
                redirect: "follow",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                    pdf: pdfResult.base64,
                    name: pdfResult.safeFileName
                })
            });

            if (!response.ok) {
                throw new Error(`Google Drive respondió con error (${response.status}).`);
            }

            const rawText = (await response.text()).trim();
            if (rawText.startsWith("{")) {
                const parsed = JSON.parse(rawText);
                if (parsed.ok === false || parsed.error) {
                    throw new Error(parsed.error || "El servidor de Drive rechazó el archivo.");
                }
            }

            hideLoader();
            closePreviewModal();
            resetForm("Lista para nueva Hoja de Ruta");
            window.scrollTo({ top: 0, behavior: "smooth" });
            submitBtn.classList.add("success");
            showToast("¡Ruta guardada en Drive! Formulario listo para una nueva.");
            setTimeout(() => submitBtn.classList.remove("success"), 3500);
        } catch (err) {
            hideLoader();
            console.error(err);
            showToast(
                "No se pudo confirmar la subida a Drive. Puedes descargar tu copia local con 'Descargar PDF'.",
                true,
                6000
            );
        } finally {
            setActionsDisabled(false);
        }
    }

    // Listeners de botones principales y modal
    previewBtn.addEventListener("click", handlePreview);
    downloadBtn.addEventListener("click", handleDownload);
    submitBtn.addEventListener("click", handleDriveUpload);

    closePreviewBtn.addEventListener("click", closePreviewModal);
    previewModal.addEventListener("click", (e) => {
        if (e.target === previewModal) closePreviewModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && previewModal.classList.contains("open")) {
            closePreviewModal();
        }
    });

    modalDownloadBtn.addEventListener("click", () => {
        if (lastGeneratedPdf) {
            triggerLocalDownload(lastGeneratedPdf);
            showToast(`Descargado: ${lastGeneratedPdf.safeFileName}.pdf`);
        } else {
            handleDownload();
        }
    });

    modalDriveBtn.addEventListener("click", handleDriveUpload);

    // ── Botón volver arriba ──
    window.addEventListener(
        "scroll",
        () => {
            scrollTopBtn.classList.toggle("visible", window.scrollY > 300);
        },
        { passive: true }
    );
    scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // ── Selector de fecha híbrido (texto libre + calendario nativo) ──
    const activityDateInput = document.getElementById("activityDate");
    const activityDatePicker = document.getElementById("activityDatePicker");
    const SPANISH_MONTHS = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
    ];

    if (activityDatePicker && activityDateInput) {
        activityDatePicker.addEventListener("change", () => {
            const raw = activityDatePicker.value;
            if (!raw) return;
            const [year, month, day] = raw.split("-").map(Number);
            if (!year || !month || !day) return;
            const dayStr = String(day).padStart(2, "0");
            const monthName = SPANISH_MONTHS[month - 1] || "";
            activityDateInput.value = `${dayStr} de ${monthName} de ${year}`;
            scheduleDraftSave();
        });

        activityDatePicker.addEventListener("click", () => {
            if (typeof activityDatePicker.showPicker === "function") {
                try {
                    activityDatePicker.showPicker();
                } catch {
                    // En algunos navegadores móviles el clic nativo ya abre el selector
                }
            }
        });
    }

    // Reajustar alturas al cambiar orientación en móvil
    window.addEventListener("resize", autoResizeAll);

    // Inicialización
    restoreDraft();
})();
