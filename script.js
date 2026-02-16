document.addEventListener('DOMContentLoaded', () => {
    // === API CONFIGURATION (PROVIDER LAINNYA) ===
    // Menggunakan daftar server publik/komunitas Cobalt yang tersedia
    const apis = [
        "https://api.cobalt.tools/api/json", // Official Cobalt
        "https://co.wuk.sh/api/json",        // Popular Mirror
        "https://cobalt.xy24.eu/api/json",   // Mirror EU
        "https://api.succoon.org/api/json",  // Mirror 3
        "https://cobalt.q1.workers.dev/api/json" // Cloudflare Worker Mirror
    ];

    // === Elements ===
    const urlsInput = document.getElementById('video-urls');
    const processBtn = document.getElementById('process-btn');
    const resultSection = document.getElementById('result-section');
    const thumbnailsGrid = document.getElementById('thumbnails-grid');
    const thumbResults = document.getElementById('thumb-results');
    const mediaResults = document.getElementById('media-results');
    const mediaLinksContainer = document.getElementById('media-links-container');
    const countBadge = document.getElementById('count-badge');
    const clearBtn = document.getElementById('clear-btn');
    const pasteBtn = document.getElementById('paste-btn');
    const downloadZipBtn = document.getElementById('download-zip-btn');
    const tabs = document.querySelectorAll('.tab-btn');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    const qualitySelect = document.getElementById('quality-select');
    const btnText = document.getElementById('btn-text');
    const formatSelectContainer = document.getElementById('format-select-container');

    // === Configuration ===
    // Note: The user provided API Key 'AQ.Ab8RN6J...' appears to be a client-context token 
    // rather than a standard REST API key. For reliability and client-side usage without CORS issues,
    // we use the public 'noembed' endpoint to fetch metadata (Title, Author) which is free and fast.

    // === State ===
    let processedThumbnails = [];
    let currentTab = 'thumbnail'; // thumbnail | video | audio

    // === Helper: Extract Video ID ===
    const extractVideoID = (url) => {
        const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?)|(shorts\/))\??v?=?([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[8].length == 11) ? match[8] : false;
    };

    // === Helper: Show Toast ===
    const showToast = (message, type = 'info') => {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        // Icons mapping
        const icons = {
            success: 'ph-check-circle',
            error: 'ph-warning-circle',
            info: 'ph-info'
        };
        const iconClass = icons[type] || 'ph-info';

        toast.innerHTML = `<i class="ph-fill ${iconClass}"></i> <span>${message}</span>`;
        container.appendChild(toast);

        // Remove after 3s
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    // === Tab Switching Logic ===
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Update UI
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            currentTab = tab.dataset.tab;

            // Reset
            resultSection.classList.add('hidden');
            processedThumbnails = [];

            // Update UI Labels
            if (currentTab === 'thumbnail') {
                btnText.innerText = 'Download Thumbnail';
                formatSelectContainer.classList.add('hidden');
            } else if (currentTab === 'video') {
                btnText.innerText = 'Get Video Data';
                formatSelectContainer.classList.remove('hidden');
            } else if (currentTab === 'audio') {
                btnText.innerText = 'Get Audio MP3';
                formatSelectContainer.classList.add('hidden');
            }
        });
    });

    // === Mobile Menu ===
    mobileMenuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        const icon = mobileMenuBtn.querySelector('i');
        if (navLinks.classList.contains('active')) {
            icon.classList.replace('ph-list', 'ph-x');
        } else {
            icon.classList.replace('ph-x', 'ph-list');
        }
    });

    // === Input Actions ===
    pasteBtn.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            urlsInput.value += (urlsInput.value ? '\n' : '') + text;
            showToast('Teks ditempel', 'success');
        } catch (err) {
            showToast('Gagal membaca clipboard', 'error');
        }
    });

    clearBtn.addEventListener('click', () => {
        urlsInput.value = '';
        resultSection.classList.add('hidden');
        showToast('Input dibersihkan');
    });

    // === Main Process Logic ===
    processBtn.addEventListener('click', () => {
        const text = urlsInput.value;
        if (!text.trim()) {
            showToast('Masukan link dulu bos!', 'error');
            return;
        }

        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');

        if (currentTab === 'thumbnail') {
            processThumbnails(lines);
        } else {
            processMedia(lines);
        }
    });

    // === Helper: Fetch with Timeout ===
    const fetchWithTimeout = async (url, options = {}, timeout = 5000) => {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal
            });
            clearTimeout(id);
            return response;
        } catch (error) {
            clearTimeout(id);
            throw error;
        }
    };

    // === 1. THUMBNAIL PROCESS ===
    const processThumbnails = async (lines) => {
        processedThumbnails = [];
        thumbnailsGrid.innerHTML = '';

        // Show Loading
        const originalText = processBtn.innerHTML;
        processBtn.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Memproses...`;
        processBtn.disabled = true;

        let validCount = 0;

        try {
            // 1. Collect Valid IDs
            const validItems = [];
            for (const line of lines) {
                const videoId = extractVideoID(line.trim());
                if (videoId && !validItems.some(i => i.id === videoId)) {
                    validItems.push({ id: videoId });
                }
            }

            if (validItems.length === 0) {
                showToast('Tidak ada link valid', 'error');
                processBtn.innerHTML = originalText;
                processBtn.disabled = false;
                return;
            }

            // 2. Render IMMEDIATELY (Optimistic UI)
            validItems.forEach(item => {
                const thumbUrl = `https://img.youtube.com/vi/${item.id}/maxresdefault.jpg`;
                item.url = thumbUrl;
                item.title = item.id; // Default fallback Title

                // Add to global state
                processedThumbnails.push(item);

                // Render Card
                createThumbnailCard(item.id, thumbUrl, item.title);
                validCount++;
            });

            // 3. Update UI Wrapper
            countBadge.innerText = validCount;
            resultSection.classList.remove('hidden');
            thumbResults.classList.remove('hidden');
            mediaResults.classList.add('hidden');
            showToast(`Ditemukan ${validCount} thumbnail`, 'success');
            resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

            // 4. Release Button Immediately (Don't wait for API)
            processBtn.innerHTML = originalText;
            processBtn.disabled = false;

            // 5. Fetch Metadata in Background (Queue System - Batched)
            const fetchMetadataQueue = async () => {
                const batchSize = 3; // Ambil 3 judul sekaligus agar tidak macet

                for (let i = 0; i < validItems.length; i += batchSize) {
                    const batch = validItems.slice(i, i + batchSize);

                    await Promise.all(batch.map(async (item) => {
                        try {
                            // Find elements
                            const titleEl = document.getElementById(`title-${item.id}`);

                            // Visual Cue: Loading
                            if (titleEl && titleEl.innerText === item.id) {
                                titleEl.style.opacity = '0.5';
                            }

                            const metaUrl = `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${item.id}`;
                            // Increased timeout to 8s
                            const res = await fetchWithTimeout(metaUrl, {}, 8000);
                            const data = await res.json();

                            if (data.title) {
                                item.title = data.title;

                                // DOM Updates
                                const dlLink = document.getElementById(`dl-${item.id}`);

                                if (titleEl) {
                                    // Fade effect
                                    titleEl.style.opacity = '0';
                                    setTimeout(() => {
                                        titleEl.innerText = data.title.length > 60 ? data.title.substring(0, 60) + '...' : data.title;
                                        titleEl.title = data.title;
                                        titleEl.style.opacity = '1';
                                        titleEl.style.color = 'var(--text-primary)'; // Highlight success
                                        titleEl.style.fontWeight = '600';
                                    }, 150);
                                }
                                if (dlLink) {
                                    const safeTitle = data.title.replace(/[\\/:*?"<>|]/g, "_");
                                    dlLink.download = `${safeTitle}.jpg`;
                                    dlLink.title = `Download ${safeTitle}.jpg`;
                                }
                            }
                        } catch (e) {
                            console.warn(`Skip title update for ${item.id}`, e);
                            const titleEl = document.getElementById(`title-${item.id}`);
                            if (titleEl) titleEl.style.opacity = '1'; // Restore opacity
                        }
                    }));
                }
            };

            // Run queue without awaiting (fire and forget from button perspective)
            fetchMetadataQueue();

        } catch (err) {
            console.error(err);
            showToast('Terjadi kesalahan processing', 'error');
            processBtn.innerHTML = originalText;
            processBtn.disabled = false;
        }
    };

    const createThumbnailCard = (videoId, url, title) => {
        const card = document.createElement('div');
        card.className = 'thumb-card';

        // Sanitize filename
        const safeTitle = (title || videoId).replace(/[\\/:*?"<>|]/g, "_");
        const filename = `${safeTitle}.jpg`;
        const displayTitle = title.length > 50 ? title.substring(0, 50) + '...' : title;

        card.innerHTML = `
            <div class="thumb-image-container">
                <img src="${url}" class="thumb-image" loading="lazy" onerror="this.src='https://img.youtube.com/vi/${videoId}/hqdefault.jpg'">
            </div>
            <div class="thumb-info">
                <span class="video-id-tag" id="title-${videoId}" title="${title}">${displayTitle}</span>
                <a href="${url}" id="dl-${videoId}" download="${filename}" target="_blank" class="download-link" title="Download ${filename}">
                    <i class="ph-bold ph-download-simple"></i>
                </a>
            </div>
        `;
        thumbnailsGrid.appendChild(card);
    };

    // === 2. MEDIA (VIDEO/MP3) PROCESS ===
    const processMedia = async (lines) => {
        if (lines.length > 1) {
            showToast('Mode Video/MP3 hanya support 1 link sekaligus', 'info');
        }

        const firstLink = lines[0].trim();
        const videoId = extractVideoID(firstLink);

        if (!videoId) {
            showToast('Link tidak valid', 'error');
            return;
        }

        // Show Loading
        const originalText = processBtn.innerHTML;
        processBtn.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Memproses Data...`;
        processBtn.disabled = true;

        try {
            // 1. Get Metadata (Display) - With Timeout
            let metaData = {};
            try {
                const metaUrl = `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`;
                const metaRes = await fetchWithTimeout(metaUrl, {}, 4000);
                metaData = await metaRes.json();
            } catch (e) {
                console.warn("Metadata timeout/fail", e);
            }

            // 2. Render Card Layout
            resultSection.classList.remove('hidden');
            thumbResults.classList.add('hidden');
            mediaResults.classList.remove('hidden');
            mediaLinksContainer.innerHTML = '';

            const cardTitle = metaData.title || `YouTube Video ${videoId}`;
            const cardAuthor = metaData.author_name || 'Unknown Channel';
            const cardThumb = metaData.thumbnail_url || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

            const card = document.createElement('div');
            card.innerHTML = `
                <div style="display: flex; gap: 1.5rem; align-items: flex-start; text-align: left; margin-bottom: 2rem; flex-wrap: wrap;">
                    <img src="${cardThumb}" style="width: 200px; border-radius: 0.8rem; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
                    <div style="flex: 1;">
                        <h3 style="font-size: 1.3rem; margin-bottom: 0.5rem; line-height: 1.3;">${cardTitle}</h3>
                        <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">
                            <i class="ph-fill ph-user-circle"></i> ${cardAuthor}
                        </p>
                        <div id="download-status-area">
                            <span class="pulse-glow" style="display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(244, 63, 94, 0.1); color: var(--accent-color); padding: 0.5rem 1rem; border-radius: 0.5rem;">
                                <i class="ph ph-spinner ph-spin"></i> Sedang mencari server yang tersedia...
                            </span>
                        </div>
                    </div>
                </div>
            `;
            mediaLinksContainer.appendChild(card);
            resultSection.scrollIntoView({ behavior: 'smooth' });

            // 3. Fetch Direct Link (Expanded Failover Strategy)
            let downloadUrl = null;

            // Payload 
            const payload = {
                url: `https://www.youtube.com/watch?v=${videoId}`,
                videoQuality: "1080",
                vQuality: "1080",
                filenamePattern: "basic",
                isAudioOnly: currentTab === 'audio'
            };

            // Concurrent or Smart Failover?
            // Since we need to find ONE working server, sequential with timeout is safer than parallel (to avoid spamming all mirrors)
            // But we need strict timeouts.

            for (const api of apis) {
                try {
                    console.log(`Trying API: ${api}`);
                    const dlRes = await fetchWithTimeout(api, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(payload)
                    }, 5000); // 5s timeout per server

                    if (dlRes.ok) {
                        const dlData = await dlRes.json();
                        if (dlData.url) {
                            downloadUrl = dlData.url;
                            console.log(`Success with ${api}`);
                            break;
                        } else if (dlData.picker && dlData.picker.length > 0) {
                            downloadUrl = dlData.picker[0].url;
                            break;
                        }
                    }
                } catch (e) {
                    console.warn(`API ${api} timeout/fail.`);
                }
            }

            // 4. Update UI Result
            const statusArea = card.querySelector('#download-status-area');
            const downloadLabel = currentTab === 'audio' ? 'Download MP3 Sekarang' : 'Download Video Sekarang';
            const fileIcon = currentTab === 'audio' ? 'ph-music-notes' : 'ph-video';

            if (downloadUrl) {
                // SUCCESS
                statusArea.innerHTML = `
                    <a href="${downloadUrl}" target="_blank" class="primary-btn pulse-glow" style="text-decoration: none; display: inline-flex;">
                        <i class="ph-bold ${fileIcon}"></i> ${downloadLabel}
                    </a>
                    <p style="margin-top: 0.5rem; font-size: 0.85rem; color: var(--text-secondary);">
                        *Klik tombol di atas.
                    </p>
                `;
                showToast('Link download berhasil diambil!', 'success');
            } else {
                // FAILED (Fallback)
                console.error("Semua API gagal.");
                statusArea.innerHTML = `
                    <div style="background: rgba(255,0,0,0.05); padding: 1.2rem; border-radius: 0.8rem; border: 1px solid rgba(255,0,0,0.1);">
                        <div style="color: var(--text-primary); margin-bottom: 0.8rem; font-weight: 600; font-size: 0.95rem;">
                            <i class="ph-duotone ph-lightning" style="color: #fbbf24;"></i> 
                            Cara Cepat: Tambahkan "sos" sebelum youtube.com
                        </div>
                        <div style="background: rgba(255,255,255,0.05); padding: 0.8rem; border-radius: 0.5rem; font-family: monospace; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1rem; border: 1px dashed rgba(255,255,255,0.2);">
                            youtube.com/watch?v=... &rarr; <span style="color: var(--accent-color); font-weight: bold;">sos</span>youtube.com/watch?v=...
                        </div>
                        
                        <div style="color: var(--text-primary); margin-bottom: 0.5rem; font-weight: 600; font-size: 0.9rem;">
                            Atau pilih server manual:
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.8rem;">
                            <a href="https://sosyoutube.com/watch?v=${videoId}" target="_blank" class="primary-btn pulse-glow" style="justify-content: center; width: 100%; font-size: 0.9rem; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border: none;">
                                <i class="ph-bold ph-lightning"></i> Server SOS
                            </a>
                            <a href="https://ssyoutube.com/watch?v=${videoId}" target="_blank" class="secondary-btn" style="justify-content: center; width: 100%; font-size: 0.9rem;">
                                Server 1 (SF)
                            </a>
                            <a href="https://y2mate.com/youtube/${videoId}" target="_blank" class="secondary-btn" style="justify-content: center; width: 100%; font-size: 0.9rem;">
                                Server 2 (Y2)
                            </a>
                        </div>
                    </div>
                `;
                showToast('Silakan pilih server alternatif', 'info');
            }

        } catch (error) {
            console.error(error);
            showToast('Terjadi kesalahan koneksi', 'error');
        } finally {
            processBtn.innerHTML = originalText;
            processBtn.disabled = false;
        }
    };

    // === ZIP Logic ===
    downloadZipBtn.addEventListener('click', async () => {
        if (processedThumbnails.length === 0) return;
        const zip = new JSZip();
        const folder = zip.folder("thumbnails");
        const originalText = downloadZipBtn.innerHTML;

        downloadZipBtn.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Zipping...`;

        await Promise.all(processedThumbnails.map(async (item) => {
            try {
                const response = await fetch(item.url);
                const blob = await response.blob();
                const safeTitle = (item.title || item.id).replace(/[\\/:*?"<>|]/g, "_");
                folder.file(`${safeTitle}.jpg`, blob);
            } catch (e) { }
        }));

        zip.generateAsync({ type: "blob" }).then(function (content) {
            saveAs(content, "thumbgrap_images.zip");
            downloadZipBtn.innerHTML = originalText;
            showToast('ZIP berhasil didownload', 'success');
        });
    });
});
