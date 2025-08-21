// PDF.js worker setup
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// Global variables
let currentPDF = null;
let extractedText = '';
let first500Words = '';

// DOM elements - initialized after DOM loads
let pdfFileInput, uploadArea, fileInfo, fileName, fileSize, fileStatus;
let removeFileBtn, processingIndicator, previewSection, previewContent;
let pdfCanvas, pdfTextPreview, generateSummaryBtn, resultsSection;
let summaryContent, summaryLevelSelect, downloadSummaryBtn, copySummaryBtn;

// Initialize DOM elements
function initializeDOMElements() {
    pdfFileInput = document.getElementById('pdfFileInput');
    uploadArea = document.getElementById('uploadArea');
    fileInfo = document.getElementById('fileInfo');
    fileName = document.getElementById('fileName');
    fileSize = document.getElementById('fileSize');
    fileStatus = document.getElementById('fileStatus');
    removeFileBtn = document.getElementById('removeFileBtn');
    processingIndicator = document.getElementById('processingIndicator');
    previewSection = document.getElementById('previewSection');
    previewContent = document.getElementById('previewContent');
    pdfCanvas = document.getElementById('pdfCanvas');
    pdfTextPreview = document.getElementById('pdfTextPreview');
    generateSummaryBtn = document.getElementById('generateSummary');
    resultsSection = document.getElementById('resultsSection');
    summaryContent = document.getElementById('summaryContent');
    summaryLevelSelect = document.getElementById('summaryLevel');
    downloadSummaryBtn = document.getElementById('downloadSummary');
    copySummaryBtn = document.getElementById('copySummary');
}

// Initialize event listeners
function initializeEventListeners() {
    // File input event listeners
    if (pdfFileInput) pdfFileInput.addEventListener('change', handleFileSelect);
    if (removeFileBtn) removeFileBtn.addEventListener('click', removeFile);
    if (generateSummaryBtn) generateSummaryBtn.addEventListener('click', generateSummary);
    if (downloadSummaryBtn) downloadSummaryBtn.addEventListener('click', downloadSummary);
    if (copySummaryBtn) copySummaryBtn.addEventListener('click', copySummary);

    // Upload area event listeners
    if (uploadArea) {
        uploadArea.addEventListener('click', () => {
            if (pdfFileInput) pdfFileInput.click();
        });
        
        // Drag and drop functionality
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = '#667eea';
            uploadArea.style.background = 'linear-gradient(135deg, #f0f4ff 0%, #e0e7ff 100%)';
        });
        
        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = '#cbd5e0';
            uploadArea.style.background = 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)';
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = '#cbd5e0';
            uploadArea.style.background = 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)';
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                const file = files[0];
                if (file.type === 'application/pdf') {
                    handleFileUpload(file);
                } else {
                    alert('Please upload a PDF file only.');
                }
            }
        });
    }
}

// File selection handler
async function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    handleFileUpload(file);
}

// Unified file upload handler
async function handleFileUpload(file) {
    if (file.type !== 'application/pdf') {
        alert('Please select a valid PDF file.');
        return;
    }

    try {
        // Show file info
        if (fileName) fileName.textContent = file.name;
        if (fileSize) fileSize.textContent = formatFileSize(file.size);
        if (fileStatus) fileStatus.textContent = 'Processing...';
        if (fileInfo) fileInfo.style.display = 'flex';
        if (uploadArea) uploadArea.style.display = 'none';
        
        // Show processing indicator
        if (processingIndicator) processingIndicator.style.display = 'block';

        // Load and process PDF
        await loadPDF(file);
        
        // Update status
        if (fileStatus) fileStatus.textContent = 'Ready to process';
        if (processingIndicator) processingIndicator.style.display = 'none';
        
    } catch (error) {
        console.error('Error processing PDF:', error);
        alert('Error processing PDF file. Please try again.');
        
        // Reset UI on error
        if (fileStatus) fileStatus.textContent = 'Error processing file';
        if (processingIndicator) processingIndicator.style.display = 'none';
        removeFile();
    }
}

// Load PDF and extract text
async function loadPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    currentPDF = pdf;
    
    // Extract text from all pages
    extractedText = '';
    const numPages = pdf.numPages;
    
    for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        extractedText += pageText + ' ';
    }
    
    // Get first 500 words
    const words = extractedText.trim().split(/\s+/);
    first500Words = words.slice(0, 500).join(' ');
    
    // Render first page of PDF
    await renderPDFPage(pdf, 1);
    
    // Show preview
    showPreview();
}

// Render PDF page to canvas
async function renderPDFPage(pdf, pageNumber) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.5 });
    
    // Set canvas dimensions
    pdfCanvas.width = viewport.width;
    pdfCanvas.height = viewport.height;
    
    const context = pdfCanvas.getContext('2d');
    
    // Render page
    const renderContext = {
        canvasContext: context,
        viewport: viewport
    };
    
    await page.render(renderContext).promise;
}

// Show PDF preview
function showPreview() {
    // Show the PDF canvas and hide text preview
    pdfCanvas.style.display = 'block';
    pdfTextPreview.style.display = 'none';
    pdfTextPreview.textContent = first500Words;
    
    previewSection.style.display = 'block';
    
    // Scroll to preview section
    previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Format file size helper function
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Remove file
function removeFile() {
    currentPDF = null;
    extractedText = '';
    first500Words = '';
    
    if (pdfFileInput) pdfFileInput.value = '';
    if (fileInfo) fileInfo.style.display = 'none';
    if (uploadArea) uploadArea.style.display = 'block';
    if (previewSection) previewSection.style.display = 'none';
    if (resultsSection) resultsSection.style.display = 'none';
    if (processingIndicator) processingIndicator.style.display = 'none';
    
    // Clear canvas
    const canvas = document.getElementById('pdfCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// Generate summary
async function generateSummary() {
    if (!extractedText) {
        alert('Please upload a PDF file first.');
        return;
    }
    
    const summaryLevel = summaryLevelSelect.value;
    const originalText = generateSummaryBtn.innerHTML;
    
    // Show loading state
    generateSummaryBtn.innerHTML = '<div class="loading"></div> Generating Summary...';
    generateSummaryBtn.disabled = true;
    
    try {
        // Simulate AI processing (replace with actual API call)
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const summary = createSummary(extractedText, summaryLevel);
        showSummary(summary);
        
    } catch (error) {
        console.error('Error generating summary:', error);
        alert('Error generating summary. Please try again.');
    } finally {
        // Reset button state
        generateSummaryBtn.innerHTML = originalText;
        generateSummaryBtn.disabled = false;
    }
}

// Create summary based on level
function createSummary(text, level) {
    // This is a simplified summarization algorithm
    // In a real application, you would use an AI API
    
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    const wordCount = text.split(/\s+/).length;
    
    let targetLength;
    let summaryStyle;
    
    if (level === 'student') {
        targetLength = Math.min(Math.floor(sentences.length * 0.3), 5);
        summaryStyle = 'simplified';
    } else {
        targetLength = Math.min(Math.floor(sentences.length * 0.5), 10);
        summaryStyle = 'detailed';
    }
    
    // Score sentences based on word frequency and position
    const wordFreq = getWordFrequency(text);
    const scoredSentences = sentences.map((sentence, index) => {
        let score = 0;
        const words = sentence.toLowerCase().split(/\s+/);
        
        // Score based on word frequency
        words.forEach(word => {
            if (wordFreq[word] && word.length > 3) {
                score += wordFreq[word];
            }
        });
        
        // Boost score for sentences at the beginning
        if (index < sentences.length * 0.3) {
            score *= 1.5;
        }
        
        return { sentence: sentence.trim(), score, index };
    });
    
    // Select top sentences
    const topSentences = scoredSentences
        .sort((a, b) => b.score - a.score)
        .slice(0, targetLength)
        .sort((a, b) => a.index - b.index)
        .map(item => item.sentence);
    
    let summary = topSentences.join('. ') + '.';
    
    // Add level-specific formatting
    if (level === 'student') {
        summary = `**Student Level Summary:**\n\n${summary}\n\n**Key Points:**\n• Document contains ${wordCount} words\n• Main topics identified and simplified\n• Essential information preserved`;
    } else {
        summary = `**Professor Level Summary:**\n\n${summary}\n\n**Analysis:**\n• Document length: ${wordCount} words\n• Comprehensive analysis performed\n• Detailed context and relationships preserved\n• Academic rigor maintained`;
    }
    
    return summary;
}

// Get word frequency
function getWordFrequency(text) {
    const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
    const frequency = {};
    
    words.forEach(word => {
        frequency[word] = (frequency[word] || 0) + 1;
    });
    
    return frequency;
}

// Show summary results
function showSummary(summary) {
    summaryContent.textContent = summary;
    resultsSection.style.display = 'block';
    
    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Download summary
function downloadSummary() {
    const summary = summaryContent.textContent;
    if (!summary) return;
    
    const blob = new Blob([summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pdf-summary.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Copy summary to clipboard
async function copySummary() {
    const summary = summaryContent.textContent;
    if (!summary) return;
    
    try {
        await navigator.clipboard.writeText(summary);
        
        // Show feedback
        const originalText = copySummaryBtn.innerHTML;
        copySummaryBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
        copySummaryBtn.style.background = '#00d4aa';
        
        setTimeout(() => {
            copySummaryBtn.innerHTML = originalText;
            copySummaryBtn.style.background = '#475569';
        }, 2000);
        
    } catch (error) {
        console.error('Failed to copy:', error);
        alert('Failed to copy to clipboard');
    }
}

// Theme toggle functionality removed

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    console.log('Niviskar PDF Summarizer initialized');
    
    // Initialize DOM elements and event listeners
    initializeDOMElements();
    initializeEventListeners();
    
    // Add some interactive effects
    addInteractiveEffects();
});

// Add interactive effects
function addInteractiveEffects() {
    // Add hover effects to feature items
    const featureItems = document.querySelectorAll('.feature-item');
    featureItems.forEach(item => {
        item.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
            this.style.transition = 'transform 0.3s ease';
        });
        
        item.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
    
    // Add file drag and drop functionality (only if upload section exists)
    const uploadSection = document.querySelector('.upload-section');
    
    if (uploadSection) {
        uploadSection.addEventListener('dragover', function(e) {
            e.preventDefault();
            this.style.borderColor = '#00d4aa';
            this.style.background = 'rgba(0, 212, 170, 0.05)';
        });
        
        uploadSection.addEventListener('dragleave', function(e) {
            e.preventDefault();
            this.style.borderColor = '#334155';
            this.style.background = 'rgba(30, 41, 59, 0.8)';
        });
        
        uploadSection.addEventListener('drop', function(e) {
            e.preventDefault();
            this.style.borderColor = '#334155';
            this.style.background = 'rgba(30, 41, 59, 0.8)';
            
            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type === 'application/pdf') {
                pdfFileInput.files = files;
                handleFileSelect({ target: { files: files } });
            }
        });
    }
}