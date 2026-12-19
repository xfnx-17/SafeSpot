const INDICATOR_KEYS = [
  'lighting', 'visibility', 'accessibility', 'facilities', 'landscapeCondition',
  'shelter', 'trafficSafety', 'signage', 'emergencyAccessibility', 'humanPresence'
];

const notAssessedNote = 'Tiada penilaian indikator berangka atau bukti pemeriksaan lapangan dibekalkan.';
const noPhotoNote = 'Tiada foto dilampirkan dalam fail sumber.';
// Icon lists below were mapped from the researcher's report (data startle.docx), not observed on site.
const mappedNote = ' Ikon keselamatan dipetakan oleh sistem daripada laporan pengkaji dan perlu disahkan di lapangan.';

function narrativeLocation({ id, name, category, address, latitude = null, longitude = null, facilities = [], photographs = [], dataSource, assessmentNotes, indicatorDetails = {}, verificationStatus = 'provided', lastCheckedAt = '', fulfilledIndicators = null, iso7010Signs }) {
  return {
    ...(Array.isArray(fulfilledIndicators) ? { fulfilledIndicators } : {}),
    ...(Array.isArray(iso7010Signs) ? { iso7010Signs } : {}),
    id,
    name,
    category,
    address,
    latitude,
    longitude,
    safetyScore: null,
    indicatorScores: Object.fromEntries(INDICATOR_KEYS.map((key) => [key, null])),
    indicatorDetails: Object.fromEntries([
      ...INDICATOR_KEYS.map((key) => [key, notAssessedNote]),
      ...Object.entries(indicatorDetails)
    ]),
    facilities,
    assessmentNotes: `${assessmentNotes}${photographs.length ? '' : ` ${noPhotoNote}`}`,
    photographs,
    dataSource,
    assessmentStatus: verificationStatus === 'verified' ? 'field-verified' : 'user-provided',
    assessmentRevision: 10,
    lastCheckedAt,
    lastUpdatedAt: '',
    // Seeds are published owner records; field verification is tracked separately.
    status: 'approved',
    verificationStatus,
    createdAt: '2026-12-17T00:00:00.000Z'
  };
}

export const SEED_LOCATIONS = [
  narrativeLocation({
    id: 'L01',
    name: 'R&R Sungai Perak (Arah Utara)',
    category: 'Kawasan Rehat & Rawat (R&R)',
    address: 'Kampung Menora, 33000 Kuala Kangsar, Perak',
    // OpenStreetMap: Petronas R&R Sungai Perak Arah Utara.
    latitude: 4.713047,
    longitude: 100.944992,
    dataSource: 'Data lapangan dibekalkan pengguna.',
    photographs: [
      { url: '/photos/startle-l01-01.webp', caption: 'Pandangan udara kawasan R&R dan lebuh raya' },
      { url: '/photos/startle-l01-02.webp', caption: 'Stesen Petronas dan kawasan kenderaan' },
      { url: '/photos/startle-l01-03.webp', caption: 'Pandangan udara kawasan perkhidmatan' },
      { url: '/photos/startle-l01-04.webp', caption: 'Petak pengecasan kenderaan elektrik' }
    ],
    assessmentNotes: 'Dokumen menyebut laluan masuk dan keluar berasingan daripada lebuh raya, Petronas dengan pengecas EV, tindakan pengurusan hidupan liar, parkir, tandas, surau, jeti Sungai Perak serta pengaktifan WiFi satelit MCMC selepas menara telekomunikasi terbakar. Koordinat dinyatakan telah disahkan melalui GIS tetapi nilainya tidak disertakan; koordinat yang dipaparkan diambil daripada OpenStreetMap (Petronas R&R Sungai Perak Arah Utara). Dakwaan operasi dan keadaan kemudahan belum disahkan di lapangan.' + mappedNote,
    facilities: ['Parkir', 'Tandas', 'Surau', 'Stesen Petronas', 'Pengecas EV', 'Jeti Sungai Perak'],
    fulfilledIndicators: ['I03', 'I04', 'I07', 'I08', 'I09', 'I10'],
    indicatorDetails: {
      accessibility: 'Dokumen menyebut laluan masuk/keluar lebuh raya berasingan; keadaan akses semasa belum disahkan.',
      facilities: 'Parkir, tandas, surau, stesen Petronas, pengecas EV dan jeti disenaraikan dalam dokumen; ketersediaan semasa belum disahkan.',
      trafficSafety: 'Dokumen menyebut kenderaan perlu memperlahankan kelajuan selepas susur keluar; tiada pemerhatian trafik atau ukuran dibekalkan.',
      emergencyAccessibility: 'Tiada maklumat jarak atau masa tindak balas perkhidmatan kecemasan.',
      humanPresence: 'Pengendalian oleh operator lebuh raya dan tindakan berkaitan WiFi disebut; rondaan serta kehadiran kakitangan semasa belum disahkan.'
    }
  }),
  narrativeLocation({
    id: 'L02',
    name: 'Petronas Padang Rengas',
    category: 'Stesen Minyak',
    address: 'Jalan Padang Rengas, Lot PT 479, Padang Rengas, 33700 Kuala Kangsar, Perak',
    latitude: 4.7761,
    longitude: 100.8506,
    dataSource: 'Data lapangan dibekalkan pengguna.',
    photographs: [
      { url: '/photos/startle-l02-01.webp', caption: 'Pandangan stesen Petronas dan pam diesel' },
      { url: '/photos/startle-l02-02.webp', caption: 'Pandangan hadapan kawasan stesen' },
      { url: '/photos/startle-l02-03.webp', caption: 'Kanopi pam dan papan tanda stesen' },
      { url: '/photos/startle-l02-04.webp', caption: 'Pandangan stesen dan kawasan sekitarnya' }
    ],
    assessmentNotes: 'Dokumen menyebut lokasi di pekan berhampiran balai polis, stesen kereta api, pusat kesihatan dan pasar; operasi 24 jam serta tandas dirujuk kepada MyWC/KPKT; dan pembayaran SETEL. Dokumen turut menyatakan ulasan kebersihan tandas bercanggah. Tiada pautan, tarikh semakan atau bukti pemeriksaan lapangan dibekalkan. Operasi, kebersihan, pencahayaan, laluan pejalan kaki, jarak bantuan kecemasan dan koordinat perlu disahkan. “Tiada rekod ditemui” bukan bukti bahawa tiada insiden.' + mappedNote,
    facilities: ['Parkir', 'Tandas', 'Kedai Serbaneka', 'Pembayaran SETEL'],
    fulfilledIndicators: ['I02', 'I04', 'I08', 'I09', 'I10'],
    indicatorDetails: {
      visibility: 'Lokasi pekan berhampiran kemudahan awam disebut; keadaan sekeliling semasa belum disahkan.',
      facilities: 'Parkir, tandas, kedai dan SETEL disenaraikan; operasi dan keadaan semasa belum disahkan. Maklumat tandas dalam dokumen bercanggah.',
      trafficSafety: 'Aliran trafik dan laluan pejalan kaki forecourt perlu diperiksa di lapangan.',
      emergencyAccessibility: 'Balai polis dan pusat kesihatan disebut berdekatan; jarak balai bomba dan masa tindak balas belum disahkan.',
      humanPresence: 'Ulasan mengenai kakitangan tidak bertarikh; jumlah kakitangan dan waktu operasi perlu disahkan.'
    }
  }),
  narrativeLocation({
    id: 'L03',
    name: 'Taman Rekreasi Kuala Kangsar (Laman Budaya)',
    category: 'Taman Rekreasi',
    address: 'Recreational Park Kuala Kangsar, 33000 Kuala Kangsar, Perak',
    latitude: 4.77114,
    longitude: 100.94406,
    dataSource: 'Laporan lapangan pengkaji (data startle.docx), MPKK dan sumber awam yang dinyatakan dalam laporan.',
    photographs: [
      { url: '/photos/startle-l16-01.webp', caption: 'Kawasan taman rekreasi untuk aktiviti santai dan riadah' },
      { url: '/photos/startle-l16-02.webp', caption: 'Laluan pejalan kaki pengunjung' },
      { url: '/photos/startle-l16-03.webp', caption: 'Kawasan berhampiran Sungai Perak' }
    ],
    facilities: ['Laluan pejalan kaki', 'Kawasan lapang', 'Taman permainan kanak-kanak', 'Tandas awam', 'Kawasan landskap', 'Ruang santai tepi sungai'],
    fulfilledIndicators: ['I02', 'I03', 'I04', 'I05', 'I10'],
    assessmentNotes: 'Kawasan rekreasi terbuka untuk pelbagai peringkat umur di tepi Sungai Perak (sumber: MPKK, Jabatan Landskap Negara). Penilaian awal pengkaji: 3/5, aksesibiliti 4/5. Pencahayaan malam, pemantauan keselamatan, keadaan kemudahan dan permukaan laluan perlu diperiksa; kawasan tepi sungai perlu perhatian khususnya untuk kanak-kanak. Koordinat ialah anggaran titik taman.' + mappedNote,
    indicatorDetails: {
      lighting: 'Pencahayaan pada waktu malam perlu diperiksa.',
      visibility: 'Kawasan terbuka; kawasan yang terlindung daripada pandangan umum perlu dinilai.',
      accessibility: 'Laluan pejalan kaki tersedia; penilaian awal aksesibiliti 4/5.',
      facilities: 'Tandas awam, taman permainan dan ruang santai disenaraikan; penyelenggaraan perlu diperiksa.',
      landscapeCondition: 'Kawasan landskap dan kehijauan; risiko persekitaran di tepi sungai perlu perhatian.',
      humanPresence: 'Tumpuan pengunjung dan aktiviti komuniti.'
    }
  }),
  narrativeLocation({
    id: 'L04',
    name: 'Padang Kawad Depan Istana (Bukit Chandan)',
    category: 'Kawasan Lapang Awam',
    address: 'Padang Kawad, Bukit Chandan, 33000 Kuala Kangsar, Perak',
    latitude: 4.76196,
    longitude: 100.95485,
    dataSource: 'Laporan lapangan pengkaji (data startle.docx), MPKK dan sumber awam yang dinyatakan dalam laporan.',
    photographs: [
      { url: '/photos/startle-l17-01.webp', caption: 'Kawasan lapang Padang Kawad untuk aktiviti komuniti' },
      { url: '/photos/startle-l17-02.webp', caption: 'Pemandangan Istana Iskandariah' }
    ],
    facilities: ['Kawasan lapang', 'Ruang aktiviti komuniti', 'Parkir', 'Pemandangan Istana Iskandariah', 'Pemandangan Sungai Perak'],
    fulfilledIndicators: ['I02', 'I03', 'I04', 'I10'],
    assessmentNotes: 'Kawasan lapang luas dengan pandangan terbuka ke Istana Iskandariah; digunakan untuk riadah, aktiviti komuniti dan acara rasmi. Penilaian awal pengkaji: 3/5, aksesibiliti 4/5. Pencahayaan, pemantauan keselamatan dan keadaan kemudahan perlu diperiksa; risiko di kawasan sungai dan kenderaan perlu perhatian.' + mappedNote,
    indicatorDetails: {
      lighting: 'Pencahayaan perlu diperiksa.',
      visibility: 'Kawasan lapang dengan pandangan terbuka.',
      accessibility: 'Penilaian awal aksesibiliti 4/5.',
      facilities: 'Parkir kenderaan disenaraikan.',
      trafficSafety: 'Risiko kenderaan di sekitar kawasan perlu perhatian.',
      humanPresence: 'Lokasi persinggahan pengunjung dan aktiviti komuniti.'
    }
  }),
  narrativeLocation({
    id: 'L05',
    name: 'Dataran Lembah Sungai Perak',
    category: 'Kawasan Lapang Awam',
    address: 'Jalan Laksamana, Kampung Penaga, 33000 Kuala Kangsar, Perak',
    latitude: 4.773410069118446,
    longitude: 100.94452931276827,
    dataSource: 'Laporan pengkaji (data startle.docx): Waze, Google Maps, MyPacer, PLANMalaysia (Draf RT Daerah Kuala Kangsar 2035).',
    photographs: [
      { url: '/photos/startle-l18-01.webp', caption: 'Dataran tepi Sungai Perak dan deretan gerai' },
      { url: '/photos/startle-l18-02.webp', caption: 'Wakaf dan pagar di tepi sungai' },
      { url: '/photos/startle-l18-03.webp', caption: 'Gerai makanan berhampiran dataran' },
      { url: '/photos/startle-l18-04.webp', caption: 'Gazebo berbumbung di tepi Sungai Perak' }
    ],
    facilities: ['Ruang rekreasi terbuka', 'Promenad tepi sungai', 'Gerai makanan berhampiran', 'Parkir berhampiran', 'Gazebo', 'Aktiviti bot'],
    fulfilledIndicators: ['I02', 'I04', 'I05', 'I06', 'I10'],
    assessmentNotes: 'Ruang awam terbuka di sepanjang Sungai Perak. Susun atur terbuka memberi keterlihatan baik, dan gerai serta aktiviti rekreasi menyumbang kepada pengawasan pasif. Skor keselamatan pengkaji: 3.5/5. Akses kenderaan, kapasiti parkir, risiko banjir, keadaan tebing, saliran, konflik pejalan kaki dan kenderaan serta pencahayaan malam perlu disahkan.' + mappedNote,
    indicatorDetails: {
      lighting: 'Pencahayaan dan keselamatan waktu malam perlu diperiksa.',
      visibility: 'Susun atur terbuka memberi keterlihatan baik terhadap aktiviti sekitar.',
      facilities: 'Gerai makanan dan parkir berhampiran (ketersediaan perlu disahkan).',
      landscapeCondition: 'Promenad tepi sungai; risiko banjir, tebing dan saliran perlu dinilai.',
      shelter: 'Gazebo berbumbung kelihatan dalam foto.',
      trafficSafety: 'Peredaran pejalan kaki dan kenderaan perlu dinilai.',
      humanPresence: 'Gerai dan aktiviti rekreasi menyumbang kepada pengawasan pasif.'
    }
  }),
  narrativeLocation({
    id: 'L06',
    name: 'Dataran Pavilion Kuala Kangsar',
    category: 'Kawasan Lapang Awam',
    address: 'Dataran Pavilion, 33000 Kuala Kangsar, Perak',
    latitude: 4.774483369338821,
    longitude: 100.93848283181467,
    dataSource: 'Laporan pengkaji (data startle.docx): MPKK, Portal Perak Digital, Google Maps dan pemerhatian tapak.',
    photographs: [
      { url: '/photos/startle-l19-01.webp', caption: 'Dataran berturap dan pokok palma' },
      { url: '/photos/startle-l19-02.webp', caption: 'Pavilion dan kawasan landskap' },
      { url: '/photos/startle-l19-03.webp', caption: 'Bangunan Pavilion Kuala Kangsar' },
      { url: '/photos/startle-l19-04.webp', caption: 'Jalan dan arca berhampiran pavilion' }
    ],
    facilities: ['Dataran awam terbuka', 'Gazebo', 'Ruang acara MPKK', 'Masjid Ridzwaniah berhampiran', 'Gerai makanan dan kedai serbaneka berhampiran', 'Parkir berhampiran'],
    fulfilledIndicators: ['I02', 'I04', 'I05', 'I06', 'I10'],
    iso7010Signs: [],
    assessmentNotes: 'Dataran awam di pusat bandar Kuala Kangsar yang diurus MPKK untuk acara. Aktiviti komersial berhampiran menyumbang kepada pengawasan pasif. Skor keselamatan pengkaji: 3.2/5. Laluan masuk dan keluar kenderaan, kapasiti parkir, konflik dengan pejalan kaki, kesan acara berjadual serta pencahayaan malam dan keadaan permukaan perlu diperiksa.' + mappedNote,
    indicatorDetails: {
      lighting: 'Pencahayaan waktu malam perlu diperiksa.',
      visibility: 'Dataran terbuka dan mudah dikenali.',
      facilities: 'Masjid, gerai makanan dan kedai serbaneka berhampiran.',
      landscapeCondition: 'Landskap dan pokok di sekitar dataran; keadaan permukaan perlu diperiksa.',
      shelter: 'Gazebo dan pavilion berbumbung (perlu disahkan semasa lawatan).',
      trafficSafety: 'Laluan masuk dan keluar kenderaan serta konflik pejalan kaki perlu dinilai.',
      humanPresence: 'Lokasi pusat bandar dengan aktiviti komersial berhampiran.'
    }
  }),
  narrativeLocation({
    id: 'L07',
    name: 'Arena Square Kuala Kangsar',
    category: 'Kawasan Komersial Awam',
    address: 'Arena Square ("Lembah"), tepi Sungai Perak, 33000 Kuala Kangsar, Perak',
    latitude: 4.77414,
    longitude: 100.94368,
    dataSource: 'Laporan pengkaji (data startle.docx): pemerhatian lapangan, Kerajaan Negeri Perak, Bernama dan Malay Mail.',
    photographs: [
      { url: '/photos/startle-l20-01.webp', caption: 'Arena Kuala Kangsar' },
      { url: '/photos/startle-l20-02.webp', caption: 'Parkir berhampiran Arena Kuala Kangsar' },
      { url: '/photos/startle-l20-03.webp', caption: 'Taman awam berhampiran Arena' }
    ],
    facilities: ['Kedai dan restoran', 'Ruang gerai bazar', 'Jeti Arena Square', 'Parkir', 'Tandas awam'],
    fulfilledIndicators: ['I02', 'I03', 'I04', 'I05', 'I10'],
    assessmentNotes: 'Deretan kedai dan restoran makanan tradisional dengan ruang gerai bazar (242 gerai semasa Bazar Ramadan 2025) dan jeti di tepi sungai. Skor keselamatan pengkaji: 4/5 (Selamat).' + mappedNote,
    indicatorDetails: {
      visibility: 'Kawasan komersial terbuka yang sentiasa digunakan orang ramai.',
      accessibility: 'Ruang letak kereta tersedia.',
      facilities: 'Kedai, restoran, tandas awam dan parkir.',
      landscapeCondition: 'Taman awam berhampiran.',
      humanPresence: 'Aktiviti perniagaan dan bazar menarik ramai pengunjung.'
    }
  }),
  narrativeLocation({
    id: 'L08',
    name: 'Stesen Kereta Api Kuala Kangsar',
    category: 'Stesen Pengangkutan Awam',
    address: 'Jalan Sultan Idris, 33000 Kuala Kangsar, Perak',
    latitude: 4.77639,
    longitude: 100.93167,
    dataSource: 'Laporan pengkaji (data startle.docx): pemerhatian lapangan, Wikipedia, Train36 dan mrt.com.my.',
    photographs: [
      { url: '/photos/startle-l21-01.webp', caption: 'Pintu masuk bangunan stesen' },
      { url: '/photos/startle-l21-02.webp', caption: 'Pandangan udara stesen dan tempat letak kereta' },
      { url: '/photos/startle-l21-03.webp', caption: 'Landasan dan platform stesen' }
    ],
    facilities: ['2 platform sisi', 'KTM ETS dan Komuter Utara', 'Parkir', 'Kaunter khidmat pelanggan', 'Mesin tiket layan diri', 'Kedai'],
    fulfilledIndicators: ['I01', 'I04', 'I06', 'I08', 'I10'],
    assessmentNotes: 'Perhentian utama ETS Gold dan Platinum serta KTM Komuter Utara (ke Ipoh sejak 16 September 2023). Tiket Komuter dijual di kaunter pada hari perjalanan. Tiada laporan insiden di stesen ini; gangguan KTM 2026 berlaku di tempat lain. Skor keselamatan pengkaji: 4/5 (Selamat). Tandas, surau, lif/laluan OKU, kebersihan, kehadiran pengawal dan trafik di pintu masuk perlu diisi selepas pemerhatian lapangan.' + mappedNote,
    indicatorDetails: {
      lighting: 'Stesen utama beroperasi pada waktu malam; keadaan lampu perlu disahkan semasa lawatan.',
      facilities: 'Parkir, kaunter, mesin layan diri dan kedai disenaraikan.',
      shelter: 'Bangunan stesen dan platform berbumbung.',
      signage: 'Papan tanda stesen KTM; keadaan sebenar perlu disahkan.',
      humanPresence: 'Kakitangan khidmat pelanggan dan penumpang antara bandar.'
    }
  })
];
