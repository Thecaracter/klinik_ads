/**
 * ADA DENTAL STUDIO CONFIGURATION
 * ───────────────────────────────
 * ADS - ADA Dental Studio Jakarta Utara
 * Premium dental clinic website configuration
 */

export const clinicConfig = {

  // ══════════════════════════════════════
  //  CORE IDENTITY
  // ══════════════════════════════════════
  name: 'ADS - ADA Dental Studio',
  tagline: 'Perawatan Gigi Nyaman, Detail, dan Minim Rasa Sakit',
  logoText: 'ADA Dental',
  brandDescription:
    'Klinik gigi terpercaya dengan rating 5.0 dari 395 ulasan. Dokter ramah, penjelasan detail, dan tindakan minim rasa sakit di Pluit, Jakarta Utara.',

  // ══════════════════════════════════════
  //  CONTACT DETAILS
  // ══════════════════════════════════════
  contact: {
    phone: '+62 857-7228-2795',
    phoneRaw: '+6285772282795',
    email: 'info@adadental.id',
    address: {
      street: 'Jl. Pluit Karang Indah Timur No.57, RT.5/RW.14',
      city: 'Pluit, Kec. Penjaringan, Jakarta Utara 14450',
    },
    hours: {
      weekdays: 'Senin – Minggu: 11:00 – 20:00 WIB',
      saturday: 'Setiap hari: 11:00 – 20:00 WIB',
      emergency: 'Hubungi WhatsApp untuk emergency',
    },
    whatsappUrl:
      'https://wa.me/6285772282795?text=Halo%2C%20saya%20ingin%20booking%20jadwal%20konsultasi',
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.4169!2d106.7905!3d-6.1253!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69ff0f5c5c5c5d%3A0x5c5c5c5c5c5c5c5c!2sJl.%20Pluit%20Karang%20Indah%20Timur%20No.57!5e0!3m2!1sid!2sid!4v1234567890',
  },

  // ══════════════════════════════════════
  //  SEO & URLs
  // ══════════════════════════════════════
  seo: {
    metadataBase: 'https://klinik-ads.vercel.app',
    siteUrl: 'https://klinik-ads.vercel.app',
    defaultDescription:
      'Klinik gigi premium di Pluit Jakarta Utara. Scaling, tambal gigi, cabut gigi, PSA, whitening, behel. Rating 5.0 dari 395 ulasan pasien.',
  },

  // ══════════════════════════════════════
  //  GEO (for JSON-LD schema)
  // ══════════════════════════════════════
  geo: {
    latitude: -6.1253,
    longitude: 106.7905,
  },

  // ══════════════════════════════════════
  //  IMAGES
  // ══════════════════════════════════════
  images: {
    heroBg: '/images/hero-bg.png',
    teamPhoto: '/images/team.png',
    beforeAfter: {
      before: '/images/before.png',
      after: '/images/after.png',
    },
    trustAvatars: [
      'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=100&h=100&fit=crop',
      'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=100&h=100&fit=crop',
      'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=100&h=100&fit=crop',
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=100&h=100&fit=crop',
    ],
  },

  // ══════════════════════════════════════
  //  HERO SECTION
  // ══════════════════════════════════════
  hero: {
    title: 'Perawatan Gigi Nyaman, Detail, dan Minim Rasa Sakit di Pluit',
    subtitle:
      'Percayakan gigi Anda ke dokter spesialis yang ramah, detail, dan berpengalaman di Pluit.',
    ctaPrimary: { text: 'Booking Jadwal', href: '#appointment' },
    ctaSecondary: { text: 'Chat WhatsApp', href: 'https://wa.me/6285772282795' },
    trustLine: 'Rating 5.0 dari 395+ Ulasan • Buka Setiap Hari 11:00–20:00 WIB',
    rating: '5.0/5 Rating',
    stats: [
      { number: 395, suffix: '+', label: 'Ulasan Pasien' },
      { number: 5, suffix: '.0', label: 'Rating Google Maps' },
      { number: 11, suffix: '–20', label: 'Jam Operasional WIB' },
      { number: 6, suffix: '', label: 'Layanan Perawatan' },
    ],
  },

  // ══════════════════════════════════════
  //  WHY CHOOSE US / ABOUT
  // ══════════════════════════════════════
  about: {
    heading: 'Mengapa Memilih',
    headingAccent: 'ADA Dental Studio?',
    description:
      'Ratusan pasien telah merasakan manfaat perawatan gigi berkualitas dengan dokter yang ramah dan tindakan minim rasa sakit. Kami berkomitmen pada setiap detail untuk kesehatan gigi Anda.',
    yearsBadge: {
      number: '395',
      suffix: '+',
      label: 'Ulasan Pasien',
      sublabel: 'di Google Maps',
    },
    features: [
      {
        iconKey: 'smile',
        title: 'Dokter Ramah & Berpengalaman',
        description:
          'Tim dokter gigi profesional yang sabar dan detail dalam menjelaskan setiap tindakan.',
      },
      {
        iconKey: 'heart-pulse',
        title: 'Tindakan Minim Rasa Sakit',
        description:
          'Teknik anestesi modern sehingga pasien nyaman dan tidak merasakan sakit selama perawatan.',
      },
      {
        iconKey: 'sparkles',
        title: 'Scaling Bersih & Rapi',
        description:
          'Hasil pembersihan karang gigi yang maksimal dengan teknik dan alat profesional.',
      },
      {
        iconKey: 'credit-card',
        title: 'Pembayaran Fleksibel',
        description:
          'Terima Kartu Debit, NFC, dan QRIS Mobile Payments untuk kemudahan Anda.',
      },
    ],
  },

  // ══════════════════════════════════════
  //  NAVIGATION
  // ══════════════════════════════════════
  navLinks: [
    { label: 'Layanan', href: '#services' },
    { label: 'Keunggulan', href: '#about' },
    { label: 'Dokter', href: '#doctors' },
    { label: 'Testimoni', href: '#testimonials' },
    { label: 'Lokasi', href: '#location' },
  ],

  footerQuickLinks: [
    // Pakai path absolut (/#...) supaya tautan tetap bekerja dari halaman
    // mana pun, bukan hanya dari homepage.
    { label: 'Layanan Gigi', href: '/#services' },
    { label: 'Profil Dokter', href: '/#doctors' },
    { label: 'Testimoni Pasien', href: '/#testimonials' },
    { label: 'Lokasi & Jam Buka', href: '/#location' },
    { label: 'Booking Jadwal', href: '/#appointment' },
  ],

  // ══════════════════════════════════════
  //  DOCTORS / TIM DOKTER (PRD Section 3.D)
  // ══════════════════════════════════════
  doctors: [
    {
      id: 'drg-amanda',
      name: 'drg. Amanda Patricia, Sp.KG',
      role: 'Spesialis Konservasi Gigi & Estetik',
      photo: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600&h=600&fit=crop',
      experience: '8+ Tahun Pengalaman',
      specialties: ['Tambal Estetik', 'Perawatan Saluran Akar (PSA)', 'Veneer & Whitening'],
      schedule: 'Senin, Rabu, Jumat (11:00 – 20:00 WIB)',
      bio: 'Fokus pada restorasi gigi estetik dan perawatan saluran akar minim rasa sakit dengan teknik presisi tinggi.',
    },
    {
      id: 'drg-budi',
      name: 'drg. Budi Santoso, Sp.Ort',
      role: 'Spesialis Ortodonti & Gigi Anak',
      photo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&h=600&fit=crop',
      experience: '10+ Tahun Pengalaman',
      specialties: ['Behel Logam & Keramik', 'Invisalign / Clear Aligners', 'Gigi Anak'],
      schedule: 'Selasa, Kamis, Sabtu (11:00 – 20:00 WIB)',
      bio: 'Berpengalaman menangani perapian posisi gigi anak hingga dewasa dengan pendekatan sabar dan komunikatif.',
    },
    {
      id: 'drg-jessica',
      name: 'drg. Jessica Chandra',
      role: 'Dokter Gigi Umum & Bedah Minor',
      photo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&h=600&fit=crop',
      experience: '6+ Tahun Pengalaman',
      specialties: ['Scaling & Polishing', 'Cabut Gigi Bungsu', 'Pencegahan Gigi Berlubang'],
      schedule: 'Sabtu & Minggu (11:00 – 20:00 WIB)',
      bio: 'Dikenal sangat detail dan telaten dalam memberikan edukasi perawatan serta memastikan tindakan bebas rasa takut.',
    },
  ],

  // ══════════════════════════════════════
  //  SERVICES
  // ══════════════════════════════════════
  services: [
    {
      id: 'scaling',
      slug: 'scaling-pembersihan',
      iconKey: 'sparkles',
      image: '/images/services/scaling.png',
      altText: 'Layanan scaling dan pembersihan karang gigi profesional.',
      title: 'Scaling & Polishing',
      shortDescription:
        'Pembersihan karang gigi profesional untuk gigi yang lebih bersih dan sehat.',
      description:
        'Scaling adalah pembersihan karang gigi menggunakan alat ultrasonik modern. Hasil pembersihan maksimal tanpa melukai gusi.',
      longDescription: [
        'Scaling dan polishing adalah perawatan pembersihan gigi profesional yang menghilangkan plak dan karang gigi yang menempel.',
        'Prosedur ini minim rasa sakit dan menggunakan teknik anestesi modern sehingga pasien nyaman.',
        'Kami merekomendasikan scaling setiap 6 bulan untuk menjaga kesehatan gigi dan gusi Anda.',
      ],
      isHighlighted: true,
      tags: ['Preventif', 'Pembersihan'],
      benefits: [
        'Gigi lebih bersih dan berkilau',
        'Mencegah penyakit gusi',
        'Napas lebih segar',
        'Minim rasa sakit',
      ],
      procedure: [
        { step: '1', title: 'Konsultasi', description: 'Pemeriksaan kondisi gigi dan gusi Anda.' },
        { step: '2', title: 'Anestesi Lokal', description: 'Pemberian anestesi untuk kenyamanan maksimal.' },
        { step: '3', title: 'Scaling', description: 'Pembersihan karang gigi dengan alat ultrasonik.' },
        { step: '4', title: 'Polishing', description: 'Pemolesan gigi untuk hasil maksimal.' },
      ],
      highlights: {
        duration: '45–60 Menit',
        painLevel: 'Minimal',
        recovery: 'Langsung',
        frequency: 'Setiap 6 Bulan',
      },
      faqs: [
        { question: 'Apakah scaling menyakitkan?', answer: 'Tidak. Kami menggunakan anestesi lokal sehingga Anda merasa nyaman.' },
        { question: 'Berapa harga scaling?', answer: 'Harga akan dikonfirmasi setelah konsultasi. Hubungi kami via WhatsApp.' },
        { question: 'Berapa sering harus scaling?', answer: 'Disarankan setiap 6 bulan untuk menjaga kesehatan gigi.' },
      ],
      relatedTreatments: ['tambal-gigi', 'whitening-bleaching'],
    },
    {
      id: 'tambal',
      slug: 'tambal-gigi',
      iconKey: 'stethoscope',
      image: '/images/services/tambal-gigi.png',
      altText: 'Layanan tambal gigi estetik dengan material terbaik.',
      title: 'Tambal Gigi Estetik',
      shortDescription:
        'Penambalan gigi dengan material estetik yang tahan lama dan terlihat natural.',
      description:
        'Kami menggunakan material komposit premium untuk hasil penambalan yang estetik dan tahan lama.',
      longDescription: [
        'Penambalan gigi adalah prosedur untuk memperbaiki gigi yang berlubang atau rusak.',
        'Menggunakan material komposit estetik yang cocok dengan warna gigi asli Anda.',
        'Prosedur ini minim rasa sakit dan hasil terlihat natural.',
      ],
      isHighlighted: true,
      tags: ['Restoratif', 'Estetik'],
      benefits: [
        'Gigi kembali berfungsi normal',
        'Hasil terlihat natural',
        'Tahan lama',
        'Minim rasa sakit',
      ],
      procedure: [
        { step: '1', title: 'Pemeriksaan', description: 'Memeriksa tingkat kerusakan gigi.' },
        { step: '2', title: 'Pembersihan', description: 'Membersihkan area yang akan ditambal.' },
        { step: '3', title: 'Penambalan', description: 'Mengisi lubang dengan material komposit.' },
        { step: '4', title: 'Finishing', description: 'Membentuk dan memoles hasil penambalan.' },
      ],
      highlights: {
        duration: '30–45 Menit',
        painLevel: 'Minimal',
        recovery: 'Langsung',
      },
      faqs: [
        { question: 'Berapa biaya tambal gigi?', answer: 'Biaya bervariasi tergantung ukuran lubang. Silakan konsultasi untuk harga pasti.' },
        { question: 'Berapa lama tambal gigi bertahan?', answer: 'Material komposit premium kami bisa bertahan 5–10 tahun dengan perawatan baik.' },
      ],
      relatedTreatments: ['scaling-pembersihan'],
    },
    {
      id: 'cabut',
      slug: 'cabut-gigi',
      iconKey: 'activity',
      image: '/images/services/cabut-gigi.png',
      altText: 'Layanan cabut gigi dan operasi gigi bungsu profesional.',
      title: 'Cabut Gigi & Operasi Gigi Bungsu',
      shortDescription:
        'Cabut gigi dan operasi gigi bungsu dengan teknik minim trauma dan anestesi modern.',
      description:
        'Kami melakukan prosedur ekstraksi gigi dengan teknik terkini dan minim rasa sakit.',
      longDescription: [
        'Pencabutan gigi dilakukan ketika gigi sudah tidak dapat diselamatkan atau adanya gigi bungsu yang bermasalah.',
        'Prosedur ini menggunakan anestesi modern sehingga pasien tidak merasa sakit.',
        'Recovery cepat dan kami memberikan petunjuk perawatan pasca-cabut gigi.',
      ],
      isHighlighted: false,
      tags: ['Ekstraksi', 'Operasi'],
      benefits: [
        'Minim rasa sakit',
        'Recovery cepat',
        'Teknik modern',
        'Perawatan pasca-operasi lengkap',
      ],
      procedure: [
        { step: '1', title: 'Pemeriksaan', description: 'Pemeriksaan X-ray untuk perencanaan optimal.' },
        { step: '2', title: 'Anestesi', description: 'Pemberian anestesi untuk kenyamanan maksimal.' },
        { step: '3', title: 'Ekstraksi', description: 'Pencabutan gigi dengan teknik minim trauma.' },
        { step: '4', title: 'Perawatan', description: 'Instruksi perawatan pasca-cabut.' },
      ],
      highlights: {
        duration: '30–60 Menit',
        painLevel: 'Minimal',
        recovery: '3–7 Hari',
      },
      faqs: [
        { question: 'Apakah cabut gigi menyakitkan?', answer: 'Dengan anestesi modern, Anda tidak akan merasakan sakit saat prosedur.' },
        { question: 'Kapan bisa makan setelah cabut gigi?', answer: 'Disarankan tunggu 2 jam setelah prosedur dan hindari makanan panas.' },
      ],
      relatedTreatments: ['scaling-pembersihan'],
    },
    {
      id: 'psa',
      slug: 'perawatan-saluran-akar',
      iconKey: 'microscope',
      image: '/images/services/psa.png',
      altText: 'Layanan perawatan saluran akar (root canal therapy).',
      title: 'Perawatan Saluran Akar (PSA)',
      shortDescription:
        'Perawatan endodontik untuk menyelamatkan gigi yang terinfeksi atau mengalami kerusakan pulpa.',
      description:
        'PSA adalah perawatan untuk menyelamatkan gigi yang terinfeksi dengan membersihkan dan menutup saluran akarnya.',
      longDescription: [
        'Perawatan saluran akar dilakukan ketika saluran akar gigi terinfeksi atau mengalami peradangan.',
        'Prosedur ini minim rasa sakit menggunakan anestesi modern dan alat endodontik terkini.',
        'Tujuan PSA adalah menyelamatkan gigi agar tidak perlu dicabut.',
      ],
      isHighlighted: false,
      tags: ['Endodontik', 'Penyelamat Gigi'],
      benefits: [
        'Menyelamatkan gigi dari ekstraksi',
        'Minim rasa sakit',
        'Mencegah komplikasi infeksi',
        'Fungsi gigi kembali normal',
      ],
      procedure: [
        { step: '1', title: 'Diagnosis', description: 'Pemeriksaan X-ray dan thermal test untuk diagnosis akurat.' },
        { step: '2', title: 'Anestesi', description: 'Pemberian anestesi untuk kenyamanan maksimal.' },
        { step: '3', title: 'Pembersihan Pulpa', description: 'Pembersihan saluran akar dari jaringan yang terinfeksi.' },
        { step: '4', title: 'Penutupan', description: 'Penutupan saluran akar dengan material gutta-percha.' },
      ],
      highlights: {
        duration: '60–90 Menit',
        painLevel: 'Minimal',
        recovery: '1–2 Hari',
        successRate: '95%+',
      },
      faqs: [
        { question: 'Apakah PSA menyakitkan?', answer: 'Tidak, dengan anestesi modern Anda tidak akan merasakan sakit.' },
        { question: 'Berapa harga PSA?', answer: 'Harga akan dikonfirmasi setelah pemeriksaan menyeluruh.' },
      ],
      relatedTreatments: ['tambal-gigi'],
    },
    {
      id: 'whitening',
      slug: 'whitening-bleaching',
      iconKey: 'sparkles',
      image: '/images/services/whitening.png',
      altText: 'Layanan pemutihan gigi profesional (teeth whitening/bleaching).',
      title: 'Whitening / Bleaching & Veneer',
      shortDescription:
        'Pemutihan gigi profesional untuk gigi yang lebih putih dan bersinar dalam satu kali kunjungan.',
      description:
        'Kami menyediakan layanan whitening profesional dengan hasil maksimal dan aman untuk enamel gigi.',
      longDescription: [
        'Whitening adalah prosedur pemutihan gigi menggunakan bahan bleaching profesional yang aman.',
        'Hasil terlihat langsung setelah satu kali kunjungan dengan hasil yang bertahan berbulan-bulan.',
        'Prosedur ini minim rasa sakit dan cocok untuk semua jenis gigi.',
      ],
      isHighlighted: true,
      tags: ['Estetik', 'Pemutihan'],
      benefits: [
        'Gigi lebih putih dan bersinar',
        'Hasil langsung terlihat',
        'Minim efek samping',
        'Aman untuk enamel gigi',
      ],
      procedure: [
        { step: '1', title: 'Konsultasi', description: 'Diskusi target warna dan hasil yang diinginkan.' },
        { step: '2', title: 'Proteksi', description: 'Perlindungan gusi dan jaringan lembut lainnya.' },
        { step: '3', title: 'Aplikasi', description: 'Aplikasi bahan bleaching profesional ke permukaan gigi.' },
        { step: '4', title: 'Finishing', description: 'Aplikasi fluoride untuk hasil maksimal.' },
      ],
      highlights: {
        duration: '45–60 Menit',
        painLevel: 'Minimal',
        recovery: 'Langsung',
        results: 'Hingga 8 warna lebih putih',
      },
      faqs: [
        { question: 'Berapa lama hasil whitening bertahan?', answer: 'Hasil bisa bertahan 6–12 bulan tergantung kebiasaan Anda.' },
        { question: 'Apakah whitening merusak gigi?', answer: 'Tidak, dengan bahan profesional dan teknik yang tepat, whitening aman untuk gigi.' },
      ],
      relatedTreatments: ['tambal-gigi'],
    },
    {
      id: 'behel',
      slug: 'behel-ortodonti',
      iconKey: 'activity',
      image: '/images/services/behel.png',
      altText: 'Layanan perawatan gigi anak dan behel/ortodonti profesional.',
      title: 'Behel / Ortodonti & Perawatan Gigi Anak',
      shortDescription:
        'Perawatan ortodonti dan perawatan gigi anak untuk gigi yang rapi dan sehat sejak dini.',
      description:
        'Kami menyediakan layanan behel dan perawatan gigi anak dengan pendekatan yang nyaman dan ramah.',
      longDescription: [
        'Perawatan ortodonti atau behel untuk merapikan gigi yang tidak rapi atau crowding.',
        'Perawatan gigi anak dimulai dari umur 6 tahun untuk memastikan pertumbuhan gigi yang optimal.',
        'Tim kami berpengalaman menangani anak-anak dengan pendekatan yang sabar dan ramah.',
      ],
      isHighlighted: false,
      tags: ['Ortodonti', 'Gigi Anak'],
      benefits: [
        'Gigi rapi dan sehat',
        'Perbaikan bite dan pengunyahan',
        'Perawatan anak yang ramah',
        'Hasil yang tahan lama',
      ],
      procedure: [
        { step: '1', title: 'Konsultasi', description: 'Pemeriksaan dan diskusi rencana perawatan.' },
        { step: '2', title: 'Pemasangan', description: 'Pemasangan behel atau alat ortodonti lainnya.' },
        { step: '3', title: 'Monitoring', description: 'Kontrol rutin setiap 4–8 minggu.' },
        { step: '4', title: 'Finishing', description: 'Pelepasan behel dan pemasangan retainer.' },
      ],
      highlights: {
        duration: 'Bervariasi',
        painLevel: 'Minimal',
        recovery: 'Langsung',
        duration_estimate: '12–24 Bulan',
      },
      faqs: [
        { question: 'Berapa harga behel?', answer: 'Harga bervariasi. Silakan konsultasi untuk penawaran yang tepat.' },
        { question: 'Berapa umur ideal untuk behel?', answer: 'Idealnya dimulai saat semua gigi permanen sudah tumbuh, sekitar umur 12 tahun.' },
      ],
      relatedTreatments: ['scaling-pembersihan'],
    },
  ],

  // ══════════════════════════════════════
  //  ALL SERVICES LIST
  // ══════════════════════════════════════
  allServicesList: [
    { label: 'Scaling & Pembersihan', href: '/services/scaling-pembersihan' },
    { label: 'Tambal Gigi Estetik', href: '/services/tambal-gigi' },
    { label: 'Cabut Gigi & Operasi', href: '/services/cabut-gigi' },
    { label: 'Perawatan Saluran Akar', href: '/services/perawatan-saluran-akar' },
    { label: 'Whitening / Bleaching', href: '/services/whitening-bleaching' },
    { label: 'Behel & Gigi Anak', href: '/services/behel-ortodonti' },
  ],

  // ══════════════════════════════════════
  //  TESTIMONIALS
  // ══════════════════════════════════════
  testimonials: [
    {
      name: 'Siti Nurhaliza',
      initials: 'S',
      avatar: 'women/68.jpg',
      role: 'Pasien tetap',
      timeAgo: '2 minggu lalu',
      text: 'Dokter sangat ramah dan detail sekali dalam menjelaskan. Scaling saya sangat bersih dan tidak terasa sakit. Ruang praktik juga nyaman dan bersih. Highly recommend!',
      rating: 5,
    },
    {
      name: 'Budi Santoso',
      initials: 'B',
      avatar: 'men/32.jpg',
      role: 'Pasien baru',
      timeAgo: 'sebulan lalu',
      text: 'Pertama kali ke ADA Dental dan langsung merasa nyaman. Dokter menjelaskan dengan detail dan tidak ada rasa sakit. Puas dengan hasilnya!',
      rating: 5,
    },
    {
      name: 'Rini Puspita',
      initials: 'R',
      avatar: 'women/44.jpg',
      role: 'Pasien tetap',
      timeAgo: '3 hari lalu',
      text: 'Sudah 3 kali datang dan selalu puas. Dokternya ramah, detail, dan tindakannya minim rasa sakit. Lokasi juga strategis di Pluit.',
      rating: 5,
    },
    {
      name: 'Ahmad Hidayat',
      initials: 'A',
      avatar: 'men/46.jpg',
      role: 'Pasien baru',
      timeAgo: '1 bulan lalu',
      text: 'Saya datang untuk tambal gigi dan hasilnya rapi. Dokter ramah dan penjelasannya mudah dipahami. Harga juga kompetitif.',
      rating: 5,
    },
    {
      name: 'Dewi Lestari',
      initials: 'D',
      avatar: 'women/65.jpg',
      role: 'Pasien tetap',
      timeAgo: '2 bulan lalu',
      text: 'Sudah percaya dengan ADA Dental untuk semua kebutuhan gigi keluarga saya. Dokter detail dan ramah sekali.',
      rating: 5,
    },
  ],

  // ══════════════════════════════════════
  //  FAQ
  // ══════════════════════════════════════
  faq: {
    heading: 'Pertanyaan',
    headingAccent: 'yang Sering Diajukan.',
    subtitle:
      'Informasi lengkap tentang layanan dan prosedur di ADA Dental Studio.',
    items: [
      {
        question: 'Apakah harus reservasi dulu sebelum datang?',
        answer:
          'Disarankan untuk reservasi agar Anda tidak perlu menunggu lama. Kami buka setiap hari 11:00–20:00 WIB dan Anda bisa booking via WhatsApp atau website.',
      },
      {
        question: 'Metode pembayaran apa saja yang diterima?',
        answer:
          'Kami menerima pembayaran dengan Kartu Debit, NFC (contactless), dan QRIS Mobile Payments untuk kemudahan Anda.',
      },
      {
        question: 'Jam operasional hari Sabtu dan Minggu?',
        answer:
          'ADA Dental Studio buka setiap hari Senin hingga Minggu dengan jam yang sama: 11:00–20:00 WIB.',
      },
      {
        question: 'Apakah melayani perawatan gigi anak?',
        answer:
          'Ya, kami melayani perawatan gigi anak dengan pendekatan yang ramah dan sabar. Tim kami berpengalaman menangani anak-anak.',
      },
      {
        question: 'Bagaimana jika ada gigi darurat di luar jam operasional?',
        answer:
          'Hubungi kami via WhatsApp dan kami akan memberikan instruksi pertolongan pertama. Kami siap membantu sesuai ketersediaan.',
      },
    ],
  },

  // ══════════════════════════════════════
  //  BEFORE/AFTER GALLERY
  // ══════════════════════════════════════
  gallery: [
    {
      id: 1,
      category: 'Scaling & Pembersihan',
      highlight:
        'Hasil scaling yang bersih dengan gigi yang lebih putih dan rapi.',
      beforeSrc: '/images/before.png',
      afterSrc: '/images/after.png',
      href: '/services/scaling-pembersihan',
    },
    {
      id: 2,
      category: 'Tambal Gigi',
      highlight:
        'Tambal gigi dengan hasil yang rapi dan terlihat natural.',
      beforeSrc: '/images/before.png',
      afterSrc: '/images/after.png',
      href: '/services/tambal-gigi',
    },
    {
      id: 3,
      category: 'Whitening',
      highlight:
        'Pemutihan gigi profesional dengan hasil yang lebih putih dan bersinar.',
      beforeSrc: '/images/before.png',
      afterSrc: '/images/after.png',
      href: '/services/whitening-bleaching',
    },
  ],

  // ══════════════════════════════════════
  //  BOOKING / APPOINTMENT
  // ══════════════════════════════════════
  booking: {
    heading: 'Booking Jadwal',
    headingAccent: 'Konsultasi Anda Sekarang.',
    subtitle:
      'Dapatkan konfirmasi langsung via WhatsApp. Slot terbatas — booking sekarang juga.',
    sidebarHeading: 'Konsultasi Gratis.',
    sidebarSubtitle:
      'Ceritakan kebutuhan gigi Anda dan kami akan menghubungi Anda dalam hitungan menit. Tanpa biaya konsultasi.',
    timeSlots: [
      '11:00 AM – 12:00 PM',
      '12:00 PM – 01:00 PM',
      '01:00 PM – 02:00 PM',
      '03:00 PM – 04:00 PM',
      '04:00 PM – 05:00 PM',
      '06:00 PM – 07:00 PM',
      '07:00 PM – 08:00 PM',
    ],
  },

  // ══════════════════════════════════════
  //  SOCIAL LINKS
  // ══════════════════════════════════════
  social: {
    facebook: 'https://facebook.com/adadentalstudio',
    instagram: 'https://instagram.com/adadentalstudio',
    twitter: '#',
  },

  // ══════════════════════════════════════
  //  FOOTER
  // ══════════════════════════════════════
  footer: {
    ctaHeading: 'Siap Punya Gigi yang Sehat & Indah?',
    ctaDescription:
      'Bergabunglah dengan ratusan pasien yang puas. Booking konsultasi gratis Anda hari ini dan rasakan perbedaannya.',
  },

  // ══════════════════════════════════════
  //  PAGE METADATA
  // ══════════════════════════════════════
  pages: {
    home: {
      title: 'Klinik Gigi Pluit Jakarta Utara',
      description:
        'Klinik gigi terpercaya di Pluit Jakarta Utara dengan rating 5.0 dari 395 ulasan. Perawatan gigi nyaman, detail, dan minim rasa sakit.',
    },
    services: {
      title: 'Layanan Gigi di Pluit Jakarta Utara',
      description:
        'Scaling, tambal gigi, cabut gigi, PSA, whitening & behel di Pluit Jakarta Utara. Dokter ramah, tindakan minim rasa sakit.',
      pageHeader: {
        title: 'Layanan Gigi di Pluit, Jakarta Utara',
        description:
          'Perawatan gigi profesional dengan dokter berpengalaman dan tindakan minim rasa sakit.',
      },
    },
    about: {
      title: 'Tentang Klinik Gigi Pluit',
      description:
        'Klinik gigi premium di Pluit Jakarta Utara dengan dokter berpengalaman dan reputasi 5.0 bintang dari 395 ulasan pasien.',
      pageHeader: {
        title: 'Tentang Klinik Gigi Pluit',
        description:
          'Berkomitmen pada kesehatan gigi Anda dengan layanan terbaik dan dokter yang ramah.',
      },
    },
    testimonials: {
      title: 'Testimoni Pasien Klinik Gigi Pluit',
      description:
        'Baca ulasan pasien klinik gigi Pluit Jakarta Utara dan lihat mengapa mereka memilih ADA Dental Studio.',
      pageHeader: {
        title: 'Testimoni Pasien Klinik Gigi Pluit',
        description:
          'Dengarkan cerita pasien kami dan pengalaman mereka di ADA Dental Studio.',
      },
    },
    gallery: {
      title: 'Galeri Senyum Klinik Gigi Pluit',
      description:
        'Lihat hasil scaling, tambal, whitening & behel di klinik gigi Pluit Jakarta Utara. Transformasi senyum pasien.',
      pageHeader: {
        title: 'Galeri Sebelum & Sesudah',
        description:
          'Transformasi gigi yang mengubah kepercayaan diri. Lihat hasil profesional dari tim kami.',
      },
    },
    contact: {
      title: 'Kontak & Booking Klinik Gigi Pluit',
      description:
        'Klinik gigi Pluit Jakarta Utara — Jl. Pluit Karang Indah Timur No.57. Booking konsultasi setiap hari 11:00–20:00 WIB.',
      pageHeader: {
        title: 'Kontak & Booking Klinik Gigi Pluit',
        description:
          'Hubungi kami untuk booking jadwal atau pertanyaan. Kami siap membantu Anda.',
      },
    },
  },
};
