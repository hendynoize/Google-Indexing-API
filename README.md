# Google Indexing API Tool

Tool otomatis untuk mengindex URL blog ke Google menggunakan Google Indexing API dengan GitHub Actions. Dilengkapi dengan GUI form untuk upload kredensial dan monitoring proses indexing.

## 🚀 Fitur Utama

- **GUI Form**: Upload file kredensial JSON dengan drag & drop
- **Real-time Processing**: Monitor proses indexing secara real-time
- **GitHub Actions Integration**: Otomatisasi indexing dengan workflow
- **Batch Processing**: Handle multiple URL sekaligus (max 200/hari)
- **Status Monitoring**: Tracking status setiap URL yang diindex
- **Local Storage**: Simpan kredensial dan history indexing
- **Responsive Design**: Bekerja di semua device

## 📋 Persyaratan Sistem

- **Node.js**: Versi 18 atau lebih baru
- **Google Cloud Account**: Dengan billing yang aktif
- **Google Search Console**: Website harus diverifikasi
- **GitHub Account**: Untuk hosting dan workflow automation

## 🔧 Instalasi & Setup

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/google-indexing-api-tool.git
cd google-indexing-api-tool
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Google Cloud Console

1. Buka [Google Cloud Console](https://console.cloud.google.com)
2. Buat project baru atau pilih project yang ada
3. Aktifkan **Google Indexing API** di API Library
4. Buat **Service Account** di IAM & Admin
5. Download file JSON kredensial
6. Tambahkan service account sebagai "Owner" di Google Search Console

### 4. Setup GitHub Repository

1. Buat repository baru di GitHub
2. Upload semua file ke repository
3. Tambahkan secret `GOOGLE_CREDENTIALS` dengan isi file JSON kredensial
4. Aktifkan GitHub Actions di repository settings

### 5. Konfigurasi Environment Variables

Tambahkan secrets di GitHub repository:

- `GOOGLE_CREDENTIALS`: Isi dengan file JSON kredensial
- `GITHUB_TOKEN`: Untuk comment di issue (optional)

## 🎯 Cara Penggunaan

### Menggunakan GUI Form

1. **Buka Aplikasi**: Jalankan `index.html` di browser
2. **Masukkan URL Blog**: Isi dengan URL website yang sudah diverifikasi
3. **Daftar URL**: Masukkan URL yang akan diindex (satu per baris)
4. **Upload Kredensial**: Upload file JSON dari Google Cloud Console
5. **Submit**: Klik submit untuk memulai proses indexing

### Menggunakan GitHub Actions Langsung

1. **Trigger Workflow**: Buat issue baru dengan label `index-request`
2. **Isi Data**: Masukkan URL dan informasi yang diperlukan
3. **Tunggu Hasil**: Workflow akan berjalan otomatis dan memberikan update

## 📖 API Reference

### GitHub Actions Workflow

Workflow ini bisa di-trigger dengan beberapa cara:

#### Repository Dispatch
```javascript
// Trigger dari aplikasi
fetch('https://api.github.com/repos/yourusername/repo/dispatches', {
  method: 'POST',
  headers: {
    'Authorization': 'token YOUR_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    event_type: 'index-urls',
    client_payload: {
      blogUrl: 'https://example.com',
      urls: ['https://example.com/post1', 'https://example.com/post2'],
      credentials: { /* credential object */ }
    }
  })
});
```

#### Manual Dispatch
Bisa dijalankan langsung dari GitHub Actions tab dengan mengisi parameter yang diperlukan.

### Google Indexing API

Method yang digunakan:

```javascript
const request = {
  url: 'https://example.com/post',
  type: 'URL_UPDATED' // atau 'URL_DELETED'
};

const response = await indexing.urlNotifications().publish({
  requestBody: request
});
```

## 🎨 Customization

### Mengubah Tampilan GUI

File CSS utama berada di `index.html`. Beberapa hal yang bisa diubah:

- **Color Scheme**: Ubah variabel CSS di `:root`
- **Typography**: Ganti font family di `font-family`
- **Layout**: Sesuaikan grid dan spacing
- **Animations**: Modifikasi timing dan easing functions

### Menambahkan Fitur Baru

1. **Validasi Tambahan**: Tambahkan validasi di method `validateCredentials`
2. **Batch Processing**: Ubah limit URL di method `handleSubmit`
3. **Custom Rules**: Tambahkan rule khusus di method `createIndexingScript`
4. **Notification**: Integrasi dengan Slack, Discord, atau email

## 📊 Monitoring & Debugging

### GitHub Actions Logs

1. Buka tab **Actions** di GitHub repository
2. Pilih workflow run yang ingin dilihat
3. Klik job **index-urls** untuk melihat detail log
4. Download artifacts untuk melihat hasil lengkap

### Local Debugging

```bash
# Jalankan script secara local
node index.js

# Dengan environment variables
BLOG_URL=https://example.com URLS=https://example.com/post1 node index.js
```

### Error Handling

Sistem ini menangani beberapa jenis error:

- **Invalid Credentials**: File JSON tidak valid
- **API Errors**: Rate limiting, permission denied
- **Network Errors**: Connection timeout, DNS issues
- **Validation Errors**: URL tidak valid, format salah

## 🔒 Security Best Practices

1. **Never Commit Credentials**: Jangan push file JSON kredensial ke repository
2. **Use GitHub Secrets**: Simpan kredensial di GitHub Secrets
3. **Rotate Credentials**: Update service account key secara berkala
4. **Monitor Usage**: Cek usage di Google Cloud Console
5. **Limit Permissions**: Berikan minimal permissions yang diperlukan

## 📈 Performance Tips

1. **Batch Size**: Jangan melebihi 200 URL per hari
2. **Rate Limiting**: Tambahkan delay antar request (1 detik)
3. **Error Retry**: Implementasi retry logic untuk failed requests
4. **Caching**: Cache hasil indexing untuk URL yang sama
5. **Monitoring**: Track success rate dan response time

## 🐛 Troubleshooting

### Common Issues

**"Invalid credentials"**
- Pastikan file JSON berasal dari service account
- Cek apakah service account sudah ditambahkan ke Search Console
- Verifikasi format file JSON

**"Permission denied"**
- Pastikan Google Indexing API sudah diaktifkan
- Cek permissions di Google Cloud Console
- Verifikasi ownership di Search Console

**"Rate limit exceeded"**
- Kurangi jumlah URL per batch
- Tambahkan delay antar request
- Cek quota di Google Cloud Console

**"Invalid URL"**
- Pastikan URL sudah benar dan bisa diakses
- Cek apakah URL sudah diverifikasi di Search Console
- Verifikasi format URL (harus absolute URL)

### Debug Mode

Aktifkan debug mode dengan menambahkan parameter:

```javascript
// Di main.js
console.log('Debug info:', {
  credentials: this.credentialFile,
  urls: validUrls,
  blogUrl: blogUrl
});
```

## 🤝 Contributing

1. Fork repository ini
2. Buat branch untuk fitur baru (`git checkout -b feature/amazing-feature`)
3. Commit perubahan (`git commit -m 'Add amazing feature'`)
4. Push ke branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Google Cloud Platform**: For providing the Indexing API
- **GitHub Actions**: For workflow automation
- **Google Search Console**: For webmaster tools
- **Node.js Community**: For excellent libraries

## 📞 Support

Jika mengalami masalah atau memiliki pertanyaan:

1. **Issues**: Buat issue baru di GitHub repository
2. **Discussions**: Gunakan GitHub Discussions untuk pertanyaan umum
3. **Wiki**: Lihat wiki untuk dokumentasi lebih lanjut

---

Built with ❤️ for SEO community. Happy indexing! 🚀