// Google Indexing API Tool - Main JavaScript
class GoogleIndexingTool {
    constructor() {
        this.credentialFile = null;
        this.isProcessing = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupFileUpload();
        this.loadSavedData();
    }

    bindEvents() {
        const form = document.getElementById('indexing-form');
        form.addEventListener('submit', (e) => this.handleSubmit(e));

        // URL input validation
        const urlInput = document.getElementById('url-input');
        urlInput.addEventListener('input', (e) => this.validateUrl(e.target.value));

        // URL list validation
        const urlList = document.getElementById('url-list');
        urlList.addEventListener('input', (e) => this.validateUrlList(e.target.value));
    }

    setupFileUpload() {
        const fileUpload = document.getElementById('file-upload');
        const fileInput = document.getElementById('credential-file');

        // Click to upload
        fileUpload.addEventListener('click', () => {
            if (!this.isProcessing) {
                fileInput.click();
            }
        });

        // File input change
        fileInput.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files[0]);
        });

        // Drag and drop
        fileUpload.addEventListener('dragover', (e) => {
            e.preventDefault();
            fileUpload.classList.add('dragover');
        });

        fileUpload.addEventListener('dragleave', () => {
            fileUpload.classList.remove('dragover');
        });

        fileUpload.addEventListener('drop', (e) => {
            e.preventDefault();
            fileUpload.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.type === 'application/json') {
                this.handleFileSelect(file);
            } else {
                this.showError('File harus berformat JSON');
            }
        });
    }

    handleFileSelect(file) {
        if (!file) return;

        if (file.type !== 'application/json') {
            this.showError('File harus berformat JSON');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = JSON.parse(e.target.result);
                this.credentialFile = {
                    name: file.name,
                    content: content,
                    rawContent: e.target.result
                };
                this.displayFileInfo();
                this.validateCredentials(content);
                this.saveToLocalStorage();
            } catch (error) {
                this.showError('File JSON tidak valid: ' + error.message);
            }
        };
        reader.readAsText(file);
    }

    displayFileInfo() {
        const fileInfo = document.getElementById('file-info');
        const fileName = document.getElementById('file-name');
        const fileContent = document.getElementById('file-content');

        fileName.textContent = this.credentialFile.name;
        fileContent.textContent = JSON.stringify(this.credentialFile.content, null, 2);
        fileInfo.classList.add('show');
    }

    validateCredentials(credentials) {
        const requiredFields = ['type', 'project_id', 'private_key_id', 'private_key', 'client_email', 'client_id'];
        const missingFields = requiredFields.filter(field => !credentials[field]);

        if (missingFields.length > 0) {
            this.showError(`Field yang hilang dalam kredensial: ${missingFields.join(', ')}`);
            return false;
        }

        if (credentials.type !== 'service_account') {
            this.showError('File kredensial harus untuk service account');
            return false;
        }

        return true;
    }

    validateUrl(url) {
        const urlInput = document.getElementById('url-input');
        try {
            new URL(url);
            urlInput.style.borderColor = 'var(--border-color)';
            return true;
        } catch (error) {
            urlInput.style.borderColor = 'var(--error-color)';
            return false;
        }
    }

    validateUrlList(urlListText) {
        const urlList = urlListText.split('\n').filter(url => url.trim());
        const validUrls = [];
        const invalidUrls = [];

        urlList.forEach(url => {
            try {
                new URL(url.trim());
                validUrls.push(url.trim());
            } catch (error) {
                invalidUrls.push(url);
            }
        });

        const urlListTextarea = document.getElementById('url-list');
        if (invalidUrls.length > 0) {
            urlListTextarea.style.borderColor = 'var(--error-color)';
        } else {
            urlListTextarea.style.borderColor = 'var(--border-color)';
        }

        return { validUrls, invalidUrls };
    }

    async handleSubmit(e) {
        e.preventDefault();

        if (this.isProcessing) return;

        // Validate form
        const blogUrl = document.getElementById('url-input').value.trim();
        const urlListText = document.getElementById('url-list').value.trim();

        if (!blogUrl || !urlListText || !this.credentialFile) {
            this.showError('Semua field harus diisi dan file kredensial harus diupload');
            return;
        }

        if (!this.validateUrl(blogUrl)) {
            this.showError('URL blog tidak valid');
            return;
        }

        const { validUrls, invalidUrls } = this.validateUrlList(urlListText);
        if (invalidUrls.length > 0) {
            this.showError(`${invalidUrls.length} URL tidak valid`);
            return;
        }

        if (validUrls.length === 0) {
            this.showError('Minimal 1 URL yang valid diperlukan');
            return;
        }

        if (validUrls.length > 200) {
            this.showError('Maksimal 200 URL per submission');
            return;
        }

        this.startProcessing(validUrls, blogUrl);
    }

    async startProcessing(urls, blogUrl) {
        this.isProcessing = true;
        this.updateButtonState(true);
        this.showStatusPanel();
        this.updateStatus('processing', 'Memproses indexing...');

        try {
            // Prepare data for GitHub Actions
            const submissionData = {
                blogUrl: blogUrl,
                urls: urls,
                credentials: this.credentialFile.content,
                timestamp: new Date().toISOString(),
                id: this.generateSubmissionId()
            };

            // Save to localStorage for GitHub Actions to pick up
            this.saveSubmissionData(submissionData);

            // Trigger GitHub Actions via repository dispatch
            await this.triggerGithubActions(submissionData);

            // Start polling for results
            this.pollForResults(submissionData.id);

        } catch (error) {
            this.updateStatus('error', 'Error: ' + error.message);
            this.stopProcessing();
        }
    }

    async triggerGithubActions(data) {
        // In a real implementation, this would call GitHub API
        // For now, we'll simulate the process
        console.log('Triggering GitHub Actions with data:', data);
        
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Store submission in localStorage for demo purposes
        const submissions = JSON.parse(localStorage.getItem('submissions') || '[]');
        submissions.push({
            id: data.id,
            status: 'processing',
            timestamp: data.timestamp,
            urls: data.urls
        });
        localStorage.setItem('submissions', JSON.stringify(submissions));
    }

    async pollForResults(submissionId) {
        const maxPolls = 30; // 5 minutes max
        let pollCount = 0;

        const poll = async () => {
            try {
                // In real implementation, this would check GitHub Actions status
                const submissions = JSON.parse(localStorage.getItem('submissions') || '[]');
                const submission = submissions.find(s => s.id === submissionId);

                if (submission && submission.status === 'completed') {
                    this.displayResults(submission);
                    this.updateStatus('success', 'Indexing selesai!');
                    this.stopProcessing();
                    return;
                }

                // Simulate processing progress
                if (pollCount < maxPolls) {
                    const progress = Math.min((pollCount / maxPolls) * 100, 95);
                    this.updateProgress(progress);
                    pollCount++;
                    setTimeout(poll, 10000); // Poll every 10 seconds
                } else {
                    this.updateStatus('error', 'Timeout: Proses indexing terlalu lama');
                    this.stopProcessing();
                }
            } catch (error) {
                this.updateStatus('error', 'Error checking status: ' + error.message);
                this.stopProcessing();
            }
        };

        // Start polling after a delay
        setTimeout(poll, 5000);
    }

    displayResults(submission) {
        const urlListStatus = document.getElementById('url-list-status');
        urlListStatus.innerHTML = '';

        submission.urls.forEach((url, index) => {
            const urlItem = document.createElement('div');
            urlItem.className = 'url-item';

            const urlText = document.createElement('div');
            urlText.className = 'url-text';
            urlText.textContent = url;

            const urlStatus = document.createElement('div');
            urlStatus.className = 'url-status';
            
            // Simulate random results for demo
            const isSuccess = Math.random() > 0.2; // 80% success rate
            urlStatus.textContent = isSuccess ? 'Indexed' : 'Failed';
            urlStatus.className += isSuccess ? ' indexed' : ' failed';

            urlItem.appendChild(urlText);
            urlItem.appendChild(urlStatus);
            urlListStatus.appendChild(urlItem);
        });
    }

    updateProgress(percentage) {
        const statusIndicator = document.getElementById('status-indicator');
        statusIndicator.textContent = `Processing... ${Math.round(percentage)}%`;
    }

    updateStatus(status, message) {
        const statusIndicator = document.getElementById('status-indicator');
        statusIndicator.textContent = message;
        statusIndicator.className = `status-indicator status-${status}`;
    }

    showStatusPanel() {
        const statusPanel = document.getElementById('status-panel');
        statusPanel.classList.add('show');
        
        // Scroll to status panel
        statusPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    stopProcessing() {
        this.isProcessing = false;
        this.updateButtonState(false);
    }

    updateButtonState(processing) {
        const submitButton = document.getElementById('submit-button');
        const buttonText = document.getElementById('button-text');

        if (processing) {
            submitButton.disabled = true;
            buttonText.textContent = 'Processing...';
            submitButton.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" class="spin">
                    <path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4Z"/>
                </svg>
                Processing...
            `;
        } else {
            submitButton.disabled = false;
            buttonText.textContent = 'Submit untuk Indexing';
            submitButton.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2,21L23,12L2,3V10L17,12L2,14V21Z"/>
                </svg>
                <span>Submit untuk Indexing</span>
            `;
        }
    }

    generateSubmissionId() {
        return 'submission_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    saveSubmissionData(data) {
        localStorage.setItem('currentSubmission', JSON.stringify(data));
    }

    saveToLocalStorage() {
        if (this.credentialFile) {
            localStorage.setItem('credentialFile', JSON.stringify(this.credentialFile));
        }
    }

    loadSavedData() {
        const savedCredential = localStorage.getItem('credentialFile');
        if (savedCredential) {
            try {
                this.credentialFile = JSON.parse(savedCredential);
                this.displayFileInfo();
            } catch (error) {
                console.error('Error loading saved credential:', error);
            }
        }
    }

    showError(message) {
        this.updateStatus('error', message);
        
        // Auto-hide error after 5 seconds
        setTimeout(() => {
            const statusIndicator = document.getElementById('status-indicator');
            if (statusIndicator.classList.contains('status-error')) {
                statusIndicator.textContent = 'Ready';
                statusIndicator.className = 'status-indicator status-ready';
            }
        }, 5000);
    }

    showSuccess(message) {
        this.updateStatus('success', message);
        
        // Auto-hide success after 3 seconds
        setTimeout(() => {
            const statusIndicator = document.getElementById('status-indicator');
            if (statusIndicator.classList.contains('status-success')) {
                statusIndicator.textContent = 'Ready';
                statusIndicator.className = 'status-indicator status-ready';
            }
        }, 3000);
    }

    // Utility methods for GitHub Actions integration
    async createGithubWorkflow() {
        const workflowContent = `
name: Google Indexing API

on:
  repository_dispatch:
    types: [index-urls]
  workflow_dispatch:
    inputs:
      blog_url:
        description: 'Blog URL'
        required: true
      urls:
        description: 'URLs to index (comma-separated)'
        required: true

jobs:
  index-urls:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm install

      - name: Create credentials file
        run: |
          echo '${JSON.stringify(this.credentialFile?.content || {})}' > credentials.json

      - name: Run indexing script
        run: node index.js
        env:
          BLOG_URL: ${{ github.event.inputs.blog_url || github.event.client_payload.blogUrl }}
          URLS: ${{ github.event.inputs.urls || github.event.client_payload.urls }}
          CREDENTIALS_FILE: credentials.json

      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: indexing-results
          path: results.json
`;

        return workflowContent;
    }

    async createIndexingScript() {
        const scriptContent = `
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

async function indexUrls() {
  try {
    const blogUrl = process.env.BLOG_URL;
    const urlsText = process.env.URLS;
    const credentialsFile = process.env.CREDENTIALS_FILE;

    if (!blogUrl || !urlsText || !credentialsFile) {
      throw new Error('Missing required environment variables');
    }

    const urls = urlsText.split(',').map(url => url.trim()).filter(url => url);
    const credentials = JSON.parse(fs.readFileSync(credentialsFile, 'utf8'));

    // Initialize Google Auth
    const auth = new google.auth.GoogleAuth({
      credentials: credentials,
      scopes: ['https://www.googleapis.com/auth/indexing']
    });

    const indexing = google.indexing({ version: 'v3', auth });

    const results = [];

    for (const url of urls) {
      try {
        const request = {
          url: url,
          type: 'URL_UPDATED'
        };

        const response = await indexing.urlNotifications().publish({
          requestBody: request
        });

        results.push({
          url: url,
          status: 'success',
          message: 'URL berhasil diindex',
          response: response.data
        });

        console.log(\`✓ \${url} berhasil diindex\`);
      } catch (error) {
        results.push({
          url: url,
          status: 'error',
          message: error.message,
          error: error
        });

        console.error(\`✗ \${url} gagal diindex: \${error.message}\`);
      }
    }

    // Save results
    const resultData = {
      timestamp: new Date().toISOString(),
      blogUrl: blogUrl,
      totalUrls: urls.length,
      successful: results.filter(r => r.status === 'success').length,
      failed: results.filter(r => r.status === 'error').length,
      results: results
    };

    fs.writeFileSync('results.json', JSON.stringify(resultData, null, 2));
    console.log('\\n📊 Ringkasan:');
    console.log(\`Total URL: \${resultData.totalUrls}\`);
    console.log(\`Berhasil: \${resultData.successful}\`);
    console.log(\`Gagal: \${resultData.failed}\`);

  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

indexUrls();
`;

        return scriptContent;
    }
}

// Initialize the tool when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new GoogleIndexingTool();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GoogleIndexingTool;
}