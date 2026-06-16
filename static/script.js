document.addEventListener('DOMContentLoaded', () => {
    // App State
    let allUpdates = [];
    let currentFilter = 'all';
    let searchQuery = '';

    // DOM Elements
    const feedContainer = document.getElementById('feed-container');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const emptyState = document.getElementById('empty-state');
    const errorMessage = document.getElementById('error-message');
    const refreshBtn = document.getElementById('refresh-btn');
    const retryBtn = document.getElementById('retry-btn');
    
    const searchInput = document.getElementById('search-input');
    const clearSearch = document.getElementById('clear-search');
    const filterChips = document.querySelectorAll('.filter-chip');
    
    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const copyTweetBtn = document.getElementById('copy-tweet-btn');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const toast = document.getElementById('toast');

    // Fetch Release Notes
    async function fetchUpdates() {
        showState('loading');
        refreshBtn.classList.add('refreshing');
        refreshBtn.disabled = true;

        try {
            const response = await fetch('/api/updates');
            if (!response.ok) {
                throw new Error(`Server returned HTTP ${response.status}`);
            }
            const data = await response.json();
            if (data.status === 'success') {
                allUpdates = data.updates;
                applyFiltersAndSearch();
            } else {
                throw new Error(data.message || 'Unknown server error');
            }
        } catch (error) {
            console.error('Error fetching updates:', error);
            errorMessage.textContent = error.message || 'Failed to connect to the feed service.';
            showState('error');
        } finally {
            refreshBtn.classList.remove('refreshing');
            refreshBtn.disabled = false;
        }
    }

    // Helper to switch view states
    function showState(state) {
        loadingState.style.display = state === 'loading' ? 'flex' : 'none';
        errorState.style.display = state === 'error' ? 'flex' : 'none';
        emptyState.style.display = state === 'empty' ? 'flex' : 'none';
        feedContainer.style.display = state === 'feed' ? 'grid' : 'none';
    }

    // Render cards to the UI
    function renderFeed(updates) {
        feedContainer.innerHTML = '';
        
        if (updates.length === 0) {
            showState('empty');
            return;
        }

        updates.forEach((update, index) => {
            const typeLower = update.type.toLowerCase();
            let cardClass = 'general-card';
            let badgeClass = 'badge-general';
            
            if (typeLower.includes('feature')) {
                cardClass = 'feature-card';
                badgeClass = 'badge-feature';
            } else if (typeLower.includes('issue') || typeLower.includes('warning') || typeLower.includes('bug')) {
                cardClass = 'issue-card';
                badgeClass = 'badge-issue';
            } else if (typeLower.includes('deprecation')) {
                cardClass = 'deprecation-card';
                badgeClass = 'badge-deprecation';
            }

            const card = document.createElement('article');
            card.className = `update-card glass-panel ${cardClass}`;
            
            // Format HTML content safe representation or use directly from RSS (Atom)
            card.innerHTML = `
                <div class="card-meta">
                    <span class="card-date">${update.date}</span>
                    <span class="badge ${badgeClass}">${update.type}</span>
                </div>
                <div class="card-body">
                    ${update.body}
                </div>
                <div class="card-actions">
                    <a href="${update.link}" target="_blank" rel="noopener noreferrer" class="card-link">
                        <span>View Source</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                    </a>
                    <button class="btn-tweet-share" data-index="${index}">
                        <svg viewBox="0 0 24 24">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet</span>
                    </button>
                </div>
            `;
            
            feedContainer.appendChild(card);
        });

        // Add event listeners to Tweet buttons
        feedContainer.querySelectorAll('.btn-tweet-share').forEach(button => {
            button.addEventListener('click', (e) => {
                const idx = e.currentTarget.getAttribute('data-index');
                const selectedUpdate = updates[idx];
                openTweetModal(selectedUpdate);
            });
        });

        showState('feed');
    }

    // Filter and Search logic
    function applyFiltersAndSearch() {
        let filtered = allUpdates;

        // Apply Category Filter
        if (currentFilter !== 'all') {
            filtered = filtered.filter(update => {
                const typeLower = update.type.toLowerCase();
                if (currentFilter === 'feature') return typeLower.includes('feature');
                if (currentFilter === 'issue') return typeLower.includes('issue') || typeLower.includes('warning') || typeLower.includes('bug');
                if (currentFilter === 'deprecation') return typeLower.includes('deprecation');
                if (currentFilter === 'general') {
                    return !typeLower.includes('feature') && 
                           !typeLower.includes('issue') && 
                           !typeLower.includes('warning') && 
                           !typeLower.includes('bug') && 
                           !typeLower.includes('deprecation');
                }
                return true;
            });
        }

        // Apply Search Query
        if (searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase().trim();
            filtered = filtered.filter(update => {
                const bodyText = stripHtml(update.body).toLowerCase();
                const type = update.type.toLowerCase();
                const date = update.date.toLowerCase();
                return bodyText.includes(query) || type.includes(query) || date.includes(query);
            });
        }

        renderFeed(filtered);
    }

    // Strip HTML to get plain text for search and tweets
    function stripHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    }

    // Modal Interaction
    function openTweetModal(update) {
        const plainText = stripHtml(update.body).trim();
        const headerText = `BigQuery ${update.type} (${update.date}):\n`;
        const footerText = `\n\n#GoogleCloud #BigQuery`;
        const link = update.link;
        
        // Calculate maximum space available for description text
        // Twitter/X allows 280 characters.
        // Links are auto-shortened to 23 chars.
        const linkPlaceholderLength = 23;
        const baseLength = headerText.length + footerText.length + 1 + linkPlaceholderLength;
        const maxDescLength = 280 - baseLength;

        let description = plainText;
        if (description.length > maxDescLength) {
            description = description.slice(0, maxDescLength - 3) + '...';
        }

        const tweetContent = `${headerText}${description}\n${link}${footerText}`;
        
        tweetTextarea.value = tweetContent;
        updateCharCount();
        
        tweetModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeTweetModal() {
        tweetModal.classList.remove('active');
        document.body.style.overflow = '';
    }

    function updateCharCount() {
        const text = tweetTextarea.value;
        
        // Twitter shortens all URLs to 23 characters
        const urlRegex = /https?:\/\/[^\s]+/g;
        let adjustedLength = text.length;
        const urls = text.match(urlRegex);
        
        if (urls) {
            urls.forEach(url => {
                adjustedLength = adjustedLength - url.length + 23;
            });
        }

        const remaining = 280 - adjustedLength;
        charCount.textContent = remaining;

        if (remaining < 0) {
            charCount.className = 'char-count danger';
            postTweetBtn.disabled = true;
        } else if (remaining <= 20) {
            charCount.className = 'char-count warning';
            postTweetBtn.disabled = false;
        } else {
            charCount.className = 'char-count';
            postTweetBtn.disabled = false;
        }
    }

    function showToast(message) {
        toast.querySelector('span').textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    }

    // Listeners
    refreshBtn.addEventListener('click', fetchUpdates);
    retryBtn.addEventListener('click', fetchUpdates);
    
    // Search inputs
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery.length > 0) {
            clearSearch.style.display = 'block';
        } else {
            clearSearch.style.display = 'none';
        }
        applyFiltersAndSearch();
    });

    clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearch.style.display = 'none';
        searchInput.focus();
        applyFiltersAndSearch();
    });

    // Filters
    filterChips.forEach(chip => {
        chip.addEventListener('click', (e) => {
            filterChips.forEach(c => c.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentFilter = e.currentTarget.getAttribute('data-filter');
            applyFiltersAndSearch();
        });
    });

    // Modal Events
    closeModalBtn.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    tweetTextarea.addEventListener('input', updateCharCount);

    copyTweetBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(tweetTextarea.value);
            showToast('Copied tweet to clipboard!');
        } catch (err) {
            // Fallback for copy
            tweetTextarea.select();
            document.execCommand('copy');
            showToast('Copied tweet to clipboard!');
        }
    });

    postTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
    });

    // Initialize
    fetchUpdates();
});
