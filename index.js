const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

async function indexUrls() {
  try {
    console.log('🚀 Starting Google Indexing API Tool...');
    
    // Get environment variables
    const blogUrl = process.env.BLOG_URL;
    const urlsText = process.env.URLS;
    const credentialsFile = process.env.CREDENTIALS_FILE || 'credentials.json';

    // Validate environment variables
    if (!blogUrl) {
      throw new Error('Environment variable BLOG_URL is required');
    }

    if (!urlsText) {
      throw new Error('Environment variable URLS is required');
    }

    if (!fs.existsSync(credentialsFile)) {
      throw new Error(`Credentials file not found: ${credentialsFile}`);
    }

    console.log(`🏠 Blog URL: ${blogUrl}`);
    console.log(`📄 URLs to process: ${urlsText.split(',').length}`);
    console.log(`🔑 Credentials file: ${credentialsFile}`);

    // Parse URLs
    const urls = urlsText.split(',').map(url => url.trim()).filter(url => url);
    
    if (urls.length === 0) {
      throw new Error('No valid URLs provided');
    }

    if (urls.length > 200) {
      throw new Error('Maximum 200 URLs allowed per request');
    }

    console.log(`📊 Total URLs to index: ${urls.length}`);

    // Load and validate credentials
    console.log('\n🔍 Validating credentials...');
    const credentials = JSON.parse(fs.readFileSync(credentialsFile, 'utf8'));
    
    if (!credentials.type || !credentials.project_id || !credentials.private_key || !credentials.client_email) {
      throw new Error('Invalid credentials format. Required fields: type, project_id, private_key, client_email');
    }

    if (credentials.type !== 'service_account') {
      throw new Error('Credentials must be for a service account');
    }

    console.log('✅ Credentials validated successfully');
    console.log(`👤 Service Account: ${credentials.client_email}`);
    console.log(`🏢 Project: ${credentials.project_id}`);

    // Initialize Google Auth
    console.log('\n🔐 Initializing Google Auth...');
    const auth = new google.auth.GoogleAuth({
      credentials: credentials,
      scopes: ['https://www.googleapis.com/auth/indexing']
    });

    // Initialize Indexing API
    console.log('🌐 Initializing Google Indexing API...');
    const indexing = google.indexing({ version: 'v3', auth });

    // Process URLs
    const results = [];
    let successCount = 0;
    let errorCount = 0;
    let rateLimitCount = 0;

    console.log('\n🚀 Starting URL indexing process...');
    console.log('='.repeat(60));

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const attemptNumber = i + 1;
      
      console.log(`\n📍 [${attemptNumber}/${urls.length}] Processing: ${url}`);
      
      try {
        // Prepare request
        const request = {
          url: url,
          type: 'URL_UPDATED'
        };

        console.log(`   📤 Sending request...`);
        
        // Make API call
        const response = await indexing.urlNotifications().publish({
          requestBody: request
        });

        // Success
        results.push({
          url: url,
          status: 'success',
          message: 'URL berhasil diindex',
          timestamp: new Date().toISOString(),
          response: {
            urlNotificationMetadata: response.data.urlNotificationMetadata
          }
        });

        successCount++;
        console.log(`   ✅ SUCCESS: URL berhasil diindex`);

      } catch (error) {
        // Handle different types of errors
        let errorMessage = error.message;
        let errorCode = error.code;
        let status = 'error';

        if (error.code === 429) {
          status = 'rate_limit';
          errorMessage = 'Rate limit exceeded';
          rateLimitCount++;
        } else if (error.code === 403) {
          status = 'permission_denied';
          errorMessage = 'Permission denied - check credentials and ownership';
        } else if (error.code === 404) {
          status = 'not_found';
          errorMessage = 'URL not found or not accessible';
        } else if (error.code === 400) {
          status = 'bad_request';
          errorMessage = 'Invalid request format';
        }

        results.push({
          url: url,
          status: status,
          message: errorMessage,
          timestamp: new Date().toISOString(),
          error: {
            code: errorCode,
            message: error.message,
            errors: error.errors || []
          }
        });

        errorCount++;
        console.log(`   ❌ ERROR: ${errorMessage} (Code: ${errorCode})`);

        // Handle rate limiting
        if (error.code === 429) {
          console.log('   ⏸️ Rate limit hit, waiting 60 seconds...');
          await new Promise(resolve => setTimeout(resolve, 60000));
        }
      }

      // Add delay between requests to avoid rate limiting (except for the last request)
      if (i < urls.length - 1) {
        const delay = Math.max(1000, 2000 - (successCount * 10)); // Dynamic delay
        console.log(`   ⏱️ Waiting ${delay}ms before next request...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 RINGKASAN INDEXING');
    console.log('='.repeat(60));
    console.log(`📝 Total URL diproses: ${urls.length}`);
    console.log(`✅ Berhasil diindex: ${successCount}`);
    console.log(`❌ Gagal diindex: ${errorCount}`);
    console.log(`⚠️ Rate limit hits: ${rateLimitCount}`);
    console.log(`📈 Success Rate: ${((successCount / urls.length) * 100).toFixed(2)}%`);
    console.log(`⏰ Waktu selesai: ${new Date().toISOString()}`);
    console.log('='.repeat(60));

    // Generate comprehensive results
    const summary = {
      timestamp: new Date().toISOString(),
      blogUrl: blogUrl,
      totalUrls: urls.length,
      successful: successCount,
      failed: errorCount,
      rateLimitHits: rateLimitCount,
      successRate: ((successCount / urls.length) * 100).toFixed(2),
      processingTime: Date.now() - startTime,
      results: results,
      metadata: {
        serviceAccount: credentials.client_email,
        projectId: credentials.project_id,
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch
      }
    };

    // Save detailed results
    console.log('\n💾 Saving results...');
    fs.writeFileSync('results.json', JSON.stringify(summary, null, 2));
    
    // Create CSV report for easy analysis
    const csvHeader = 'URL,Status,Message,Timestamp\n';
    const csvContent = results.map(result => 
      `"${result.url}","${result.status}","${result.message}","${result.timestamp}"`
    ).join('\n');
    
    fs.writeFileSync('results.csv', csvHeader + csvContent);

    // Set GitHub Actions outputs
    console.log('\n📤 Setting GitHub Actions outputs...');
    console.log(`::set-output name=total_urls::${summary.totalUrls}`);
    console.log(`::set-output name=successful::${summary.successful}`);
    console.log(`::set-output name=failed::${summary.failed}`);
    console.log(`::set-output name=success_rate::${summary.successRate}`);
    console.log(`::set-output name=timestamp::${summary.timestamp}`);

    // Create summary report
    const summaryReport = `
# 📊 Google Indexing API Report

**Waktu:** ${summary.timestamp}  
**Blog URL:** ${summary.blogUrl}  
**Total URLs:** ${summary.totalUrls}  
**Berhasil:** ${summary.successful} ✅  
**Gagal:** ${summary.failed} ❌  
**Success Rate:** ${summary.successRate}%  

## 📈 Statistik
- Rate Limit Hits: ${summary.rateLimitHits}
- Processing Time: ${summary.processingTime}ms
- Service Account: ${summary.metadata.serviceAccount}
- Project ID: ${summary.metadata.projectId}

## 📋 Hasil Detail
${results.map(r => `- **${r.url}**: ${r.status} - ${r.message}`).join('\n')}

---
*Generated by Google Indexing API Tool*
`;

    fs.writeFileSync('SUMMARY.md', summaryReport);

    // Exit with appropriate code
    if (errorCount > 0) {
      console.log(`\n⚠️  ${errorCount} URL gagal diindex`);
      console.log(`::warning::${errorCount} URL gagal diindex (${summary.successRate}% success rate)`);
    }

    if (successCount === 0 && errorCount > 0) {
      console.log('\n❌ Semua URL gagal diindex');
      console.log(`::error::Semua URL gagal diindex`);
      process.exit(1);
    }

    console.log('\n🎉 Proses indexing selesai!');
    console.log('📄 Lihat hasil di: results.json');
    console.log('📊 Lihat ringkasan di: SUMMARY.md');
    console.log('📈 Lihat data CSV di: results.csv');

  } catch (error) {
    console.error('\n❌ Error fatal dalam proses indexing:');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    
    // Save error log
    const errorLog = {
      timestamp: new Date().toISOString(),
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code,
        errno: error.errno,
        syscall: error.syscall
      },
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        env: Object.keys(process.env).filter(key => key.startsWith('BLOG_') || key.startsWith('URLS'))
      }
    };
    
    fs.writeFileSync('error.json', JSON.stringify(errorLog, null, 2));
    
    // Set GitHub Actions outputs
    console.log(`::set-output name=error::${error.message}`);
    console.log(`::error::${error.message}`);
    
    process.exit(1);
  }
}

// Main execution
if (require.main === module) {
  console.log('🔧 Google Indexing API Tool v1.0.0');
  console.log('📅 Started at:', new Date().toISOString());
  
  const startTime = Date.now();
  
  indexUrls().finally(() => {
    const endTime = Date.now();
    const duration = endTime - startTime;
    console.log(`⏱️ Total execution time: ${duration}ms`);
  });
}

module.exports = { indexUrls };