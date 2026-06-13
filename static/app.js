// ==========================================================================
// Aura Quotes - Core Application JavaScript
// ==========================================================================

// Application State
let currentQuote = null;
let historyQuotes = [];
let activeTab = 'all'; // 'all' or 'favorites'
let searchQuery = '';

// DOM Elements
const quoteTextEl = document.getElementById('quote-text');
const quoteAuthorEl = document.getElementById('quote-author');
const activeCardEl = document.getElementById('active-quote-card');
const favoriteActiveBtn = document.getElementById('favorite-active-btn');
const copyBtn = document.getElementById('copy-btn');
const shareBtn = document.getElementById('share-btn');
const fetchBtn = document.getElementById('fetch-btn');

const historyListEl = document.getElementById('history-list');
const historyCountEl = document.getElementById('history-count');
const historySearchEl = document.getElementById('history-search');
const clearSearchBtn = document.getElementById('clear-search');
const tabBtns = document.querySelectorAll('.tab-btn');
const toastEl = document.getElementById('toast');

// API Base URL (Relative path since we mount frontend from FastAPI)
const API_URL = '';

// ==========================================================================
// Initialization
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
});

async function initApp() {
    await loadHistory();
    
    // If we have history, show the most recent quote as active
    if (historyQuotes.length > 0) {
        setActiveQuote(historyQuotes[0]);
    } else {
        // Otherwise fetch a new quote to start
        fetchNewQuote();
    }
}

// ==========================================================================
// Event Listeners Setup
// ==========================================================================
function setupEventListeners() {
    // Quote Controls
    fetchBtn.addEventListener('click', fetchNewQuote);
    favoriteActiveBtn.addEventListener('click', toggleActiveFavorite);
    copyBtn.addEventListener('click', copyQuoteToClipboard);
    shareBtn.addEventListener('click', shareQuoteOnTwitter);

    // Search Controls
    historySearchEl.addEventListener('input', handleSearch);
    clearSearchBtn.addEventListener('click', clearSearch);

    // Tab Controls
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeTab = btn.dataset.tab;
            renderHistory();
        });
    });
}

// ==========================================================================
// Quote API Actions
// ==========================================================================

async function fetchNewQuote() {
    setLoadingState(true);
    try {
        const response = await fetch(`${API_URL}/api/quotes/random`);
        if (!response.ok) throw new Error('Network response was not ok');
        
        const quote = await response.json();
        
        // Add quote to the beginning of the history state
        historyQuotes.unshift(quote);
        setActiveQuote(quote);
        renderHistory();
        
    } catch (error) {
        console.error('Error fetching random quote:', error);
        showToast('Failed to fetch a new quote. Using offline cache.');
    } finally {
        setLoadingState(false);
    }
}

async function loadHistory() {
    try {
        const response = await fetch(`${API_URL}/api/quotes/history`);
        if (!response.ok) throw new Error('Failed to retrieve history');
        
        historyQuotes = await response.json();
        renderHistory();
    } catch (error) {
        console.error('Error loading quote history:', error);
        showToast('Could not sync with quote history.');
    }
}

async function toggleFavorite(quoteId) {
    try {
        const response = await fetch(`${API_URL}/api/quotes/history/${quoteId}/favorite`, {
            method: 'PATCH'
        });
        if (!response.ok) throw new Error('Failed to toggle favorite status');
        
        const updatedQuote = await response.json();
        
        // Sync local state
        historyQuotes = historyQuotes.map(q => q.id === quoteId ? updatedQuote : q);
        
        // Update active quote if this is the one favorited
        if (currentQuote && currentQuote.id === quoteId) {
            currentQuote = updatedQuote;
            updateFavoriteBtnUI(currentQuote.is_favorite);
        }
        
        renderHistory();
    } catch (error) {
        console.error('Error toggling favorite:', error);
        showToast('Could not save favorite status.');
    }
}

async function toggleActiveFavorite() {
    if (!currentQuote) return;
    await toggleFavorite(currentQuote.id);
}

async function deleteQuote(quoteId, itemElement) {
    try {
        const response = await fetch(`${API_URL}/api/quotes/history/${quoteId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete quote');

        // Add deleting CSS class for slide-out animation
        itemElement.classList.add('deleting');
        
        // Wait for animation to finish
        setTimeout(() => {
            historyQuotes = historyQuotes.filter(q => q.id !== quoteId);
            
            // If the deleted quote was active, set a different one as active
            if (currentQuote && currentQuote.id === quoteId) {
                if (historyQuotes.length > 0) {
                    setActiveQuote(historyQuotes[0]);
                } else {
                    currentQuote = null;
                    resetActiveQuoteUI();
                }
            }
            
            renderHistory();
        }, 350); // Matches CSS transition duration
        
    } catch (error) {
        console.error('Error deleting quote:', error);
        showToast('Could not remove quote.');
    }
}

// ==========================================================================
// UI Rendering & Manipulation
// ==========================================================================

function setActiveQuote(quote) {
    currentQuote = quote;
    
    // Add brief animation fade
    quoteTextEl.classList.add('loading');
    quoteAuthorEl.parentElement.classList.add('loading');
    
    setTimeout(() => {
        quoteTextEl.textContent = `“${quote.text}”`;
        quoteAuthorEl.textContent = quote.author || 'Unknown';
        updateFavoriteBtnUI(quote.is_favorite);
        
        quoteTextEl.classList.remove('loading');
        quoteAuthorEl.parentElement.classList.remove('loading');
    }, 200);

    // Highlight the active card in history list
    const historyItems = document.querySelectorAll('.history-item');
    historyItems.forEach(item => {
        if (parseInt(item.dataset.id) === quote.id) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

function updateFavoriteBtnUI(isFavorite) {
    if (isFavorite) {
        favoriteActiveBtn.classList.add('favorited');
        favoriteActiveBtn.innerHTML = '<i class="fa-solid fa-heart"></i>';
        favoriteActiveBtn.title = "Remove from Favorites";
    } else {
        favoriteActiveBtn.classList.remove('favorited');
        favoriteActiveBtn.innerHTML = '<i class="fa-regular fa-heart"></i>';
        favoriteActiveBtn.title = "Add to Favorites";
    }
}

function resetActiveQuoteUI() {
    quoteTextEl.textContent = "Click the button below to fetch an inspiring random quote and begin your collection.";
    quoteAuthorEl.textContent = "Aura Quotes";
    updateFavoriteBtnUI(false);
}

function setLoadingState(isLoading) {
    if (isLoading) {
        fetchBtn.classList.add('loading');
        fetchBtn.disabled = true;
        fetchBtn.querySelector('.spinner').classList.remove('hidden');
    } else {
        fetchBtn.classList.remove('loading');
        fetchBtn.disabled = false;
        fetchBtn.querySelector('.spinner').classList.add('hidden');
    }
}

function renderHistory() {
    historyListEl.innerHTML = '';
    
    // Filter quotes
    let filtered = historyQuotes;
    
    // 1. Tab filter
    if (activeTab === 'favorites') {
        filtered = filtered.filter(q => q.is_favorite);
    }
    
    // 2. Search query filter
    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(q => 
            q.text.toLowerCase().includes(query) || 
            q.author.toLowerCase().includes(query)
        );
    }

    // Update quote count UI
    const countText = filtered.length === 1 ? '1 quote' : `${filtered.length} quotes`;
    historyCountEl.textContent = countText;

    if (filtered.length === 0) {
        const emptyMsg = searchQuery 
            ? 'No matches found in history.' 
            : activeTab === 'favorites' 
                ? 'No favorites saved yet.' 
                : 'No quotes fetched yet.';
                
        historyListEl.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fa-regular fa-folder-open"></i></div>
                <p>${emptyMsg}</p>
            </div>
        `;
        return;
    }

    filtered.forEach(quote => {
        const item = document.createElement('div');
        item.className = 'history-item';
        item.dataset.id = quote.id;
        if (currentQuote && currentQuote.id === quote.id) {
            item.classList.add('active');
        }

        const relativeTime = formatRelativeTime(quote.fetched_at);

        item.innerHTML = `
            <div class="history-item-body">
                <p>“${quote.text}”</p>
            </div>
            <div class="history-item-footer">
                <div class="history-item-meta">
                    <span class="history-item-author">${quote.author || 'Unknown'}</span>
                    <span class="history-item-time">${relativeTime}</span>
                </div>
                <div class="history-item-actions">
                    <button class="item-action-btn fav-btn ${quote.is_favorite ? 'favorited' : ''}" title="${quote.is_favorite ? 'Remove Favorite' : 'Favorite'}">
                        <i class="${quote.is_favorite ? 'fa-solid fa-heart text-danger' : 'fa-regular fa-heart'}"></i>
                    </button>
                    <button class="item-action-btn delete-btn" title="Delete Quote">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;

        // Click on body select quote
        item.addEventListener('click', (e) => {
            // Ignore click if user clicked an action button
            if (e.target.closest('.item-action-btn')) return;
            setActiveQuote(quote);
        });

        // Toggle Favorite
        item.querySelector('.fav-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleFavorite(quote.id);
        });

        // Delete Quote
        item.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteQuote(quote.id, item);
        });

        historyListEl.appendChild(item);
    });
}

// ==========================================================================
// Search & Filter Operations
// ==========================================================================

function handleSearch(e) {
    searchQuery = e.target.value;
    if (searchQuery) {
        clearSearchBtn.classList.remove('hidden');
    } else {
        clearSearchBtn.classList.add('hidden');
    }
    renderHistory();
}

function clearSearch() {
    historySearchEl.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    renderHistory();
}

// ==========================================================================
// Copy & Share Operations
// ==========================================================================

function copyQuoteToClipboard() {
    if (!currentQuote) return;
    
    const textToCopy = `“${currentQuote.text}”\n— ${currentQuote.author || 'Unknown'}`;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
        showToast('Copied to clipboard!');
    }).catch(err => {
        console.error('Could not copy text: ', err);
        showToast('Failed to copy text.');
    });
}

function shareQuoteOnTwitter() {
    if (!currentQuote) return;
    
    const text = `“${currentQuote.text}” — ${currentQuote.author || 'Unknown'}`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&hashtags=inspiration,quotes`;
    
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
}

// ==========================================================================
// Utilities
// ==========================================================================

function showToast(message) {
    toastEl.querySelector('.toast-message').textContent = message;
    toastEl.classList.add('show');
    
    setTimeout(() => {
        toastEl.classList.remove('show');
    }, 3000);
}

function parseUTCDate(dateStr) {
    // Standard ISO dates from FastAPI might lack 'Z' indicating UTC.
    // We append Z so the browser correctly interprets the time as UTC and calculates local diffs.
    if (!dateStr.endsWith('Z') && !dateStr.includes('+')) {
        return new Date(dateStr + 'Z');
    }
    return new Date(dateStr);
}

function formatRelativeTime(dateStr) {
    const date = parseUTCDate(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) {
        return 'Just now';
    } else if (diffMins < 60) {
        return `${diffMins} ${diffMins === 1 ? 'min' : 'mins'} ago`;
    } else if (diffHours < 24) {
        return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    } else {
        return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
    }
}
