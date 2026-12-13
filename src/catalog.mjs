export const GAMES = [
  { id: 'rail', name: 'Yük Treni', group: 'Strateji', tone: 'peach', min: 2,
    description: 'Makasını gizlice çevir. Treni kendi istasyonuna çek.', span: '24 sn' },
  { id: 'signal', name: 'Son Sinyal', group: 'Rol', tone: 'blue', min: 4,
    description: 'Üç röle, bir gizli Parazit. Raporları karşılaştır, bozuk röleyi ve suçluyu bul.', span: '46 sn' },
  { id: 'taboo', name: 'Tabu', group: 'Kelime', icon: 'x', tone: 'pink', min: 2,
    description: 'Kelimeyi sesli anlat. Üç yasaklı kelimeye basmadan arkadaşlarına buldur.', span: '45 sn' },
  { id: 'bluff', name: 'Blöf Masası', group: 'Sohbet', icon: 'masks', tone: 'lilac', min: 3,
    description: 'İnandırıcı bir sahte cevap yaz, sonra gerçek cevabı bul.', span: '42 sn' },
  { id: 'maze', name: 'Labirent Yarışı', group: 'Hız', icon: 'tiles', tone: 'mint', min: 2,
    description: 'Duvardan duvara dolaşma. Çıkışa giden yolu masadan önce bul.', span: '30 sn' },
  { id: 'quiz', name: 'Bilgi Yarışı', group: 'Bilgi', icon: 'bulb', tone: 'yellow', min: 2,
    description: 'Konuna oy ver. Dört şıktan doğru olanı hızla bul.', span: '18 sn' },
  { id: 'impostor', name: 'İki Doğru Bir Yalan', group: 'Sohbet', icon: 'masks', tone: 'lilac', min: 3,
    description: 'Arkadaşının üç cümlesinden hangisi yalan?', span: '80 sn' },
  { id: 'closest', name: 'En Yakın', group: 'Bilgi', icon: 'target', tone: 'peach', min: 2,
    description: 'Sayısal tahmin yap, cevaba en çok yaklaş.', span: '22 sn' },
  { id: 'word', name: 'Kelime Avı', group: 'Kelime', icon: 'letters', tone: 'mint', min: 2,
    description: 'Verilen harflerden en uzun kelimeyi çıkar.', span: '30 sn' },
  { id: 'memory', name: 'Hafıza Dizisi', group: 'Hafıza', icon: 'tiles', tone: 'blue', min: 2,
    description: 'Kısa süre görünen diziyi aynı sırayla gir.', span: '19 sn' },
  { id: 'majority', name: 'İkilem', group: 'Sohbet', icon: 'split', tone: 'pink', min: 2,
    description: 'İki seçenekten birini seç. Bakalım masa ne diyor?', span: '16 sn' },
  { id: 'who', name: 'Kim Daha Olası?', group: 'Sohbet', icon: 'people', tone: 'lilac', min: 3,
    description: 'Her soru için masadan birine oy ver.', span: '18 sn' },
  { id: 'draw', name: 'Çiz ve Bul', group: 'Çizim', icon: 'pencil', tone: 'peach', min: 2,
    description: 'Bir kişi çizer, diğerleri tahminini canlı sohbete yazar.', span: '50 sn' },
  { id: 'sort', name: 'Sıraya Diz', group: 'Bilgi', icon: 'order', tone: 'blue', min: 2,
    description: 'Karışık verilen dört öğeyi doğru sıraya koy.', span: '24 sn' },
  { id: 'run', name: 'Sayı Kapmaca', group: 'Hız', icon: 'hash', tone: 'mint', min: 2,
    description: 'Karışık tahtada 1’den 9’a en hızlı sen git.', span: '16 sn' },
  { id: 'sum', name: 'Tam Toplam', group: 'Strateji', icon: 'sum', tone: 'yellow', min: 2,
    description: 'Hedefi veren üç sayıdan bir kombinasyon kur.', span: '22 sn' },
  { id: 'rps', name: 'Taş Kâğıt Makas', group: 'Strateji', icon: 'hand', tone: 'pink', min: 2,
    description: 'Tek hamle yap. Seçimin masadaki herkesle eşleşsin.', span: '12 sn' },
  { id: 'timer', name: 'İçinden Say', group: 'Hafıza', icon: 'clock', tone: 'mint', min: 2,
    description: 'Ekranda sayaç olmadan verilen süreyi tuttur.', span: '20 sn' },
];

export const GROUPS = ['Tümü', 'Rol', 'Bilgi', 'Kelime', 'Hafıza', 'Hız', 'Sohbet', 'Strateji', 'Çizim'];
export const SYMBOLS = ['circle', 'diamond', 'triangle', 'square'];

export const ESTIMATES = [
  ['Ekvator çevresinden ölçülen Dünya’nın çevresi yaklaşık kaç kilometredir?', 40075, 'km'],
  ['Bir maratonun resmî mesafesi kaç metredir?', 42195, 'm'],
  ['Deniz seviyesinde su kaç Fahrenheit derecede donar?', 32, '°F'],
  ['Bir milenyum kaç yıldır?', 1000, 'yıl'],
  ['Uluslararası futbolda penaltı noktası kale çizgisine kaç metre uzaktır?', 11, 'm'],
  ['Bir haftada kaç dakika vardır?', 10080, 'dakika'],
  ['Paris’teki Eyfel Kulesi’nin açılışı hangi yıldaydı?', 1889, 'yıl'],
  ['Dünya ile Ay arasındaki ortalama mesafe yaklaşık kaç kilometredir?', 384400, 'km'],
  ['Bir deste Fransız iskambilinde jokersiz kaç kart vardır?', 52, 'kart'],
  ['Bir tam çemberin açısı kaç derecedir?', 360, 'derece'],
  ['İlk modern Olimpiyat Oyunları hangi yıl düzenlendi?', 1896, 'yıl'],
  ['Bir Gregoryen takviminde 400 yılda toplam kaç artık yıl vardır?', 97, 'yıl'],
];

export const WORDS = [
  ['kalem', 'kale,alem,elma,mal,ela,kel,el,al,ak,ek,em,kal'],
  ['bardak', 'bar,dar,kaba,arka,kara,ara,ada,ak,ad,ar'],
  ['merdiven', 'devrim,verim,verin,derin,demir,demin,devre,dere,dev,dem,deri,veri,ev,emir,er,em,ne,nem,ivme'],
  ['martı', 'tımar,tır,art,arı,mat,at,ar'],
  ['toprak', 'park,rota,orta,kart,kota,top,tok,kor,kat,kap,kot,kar,rap,pot,pat,ot,ok,ak,ar,at'],
  ['şeftali', 'ateşli,telaş,şifa,afiş,ateş,fiş,lif,şef,fil,laf,şal,alt,taş,tel,el,al,af,at,et,it,iş'],
  ['kitaplık', 'kitap,katık,patik,pil,plak,tip,kat,pak,kap,kal,kil,kıl,kalıp,akıl,alt,ilk,atkı,at,al,ak,ip,it,il,pi'],
  ['portakal', 'park,portal,parlak,toprak,topal,topak,tarak,alt,al,kat,kart,kara,kal,kap,kota,arka,rota,orta,ot,ok,ak,ar,at'],
  ['yazlık', 'yazı,yaz,yalı,yak,yakı,az,ak,al,ay,yıl,kıl,kazı,kaz,kal,kız'],
  ['orman', 'roman,oran,norm,nam,nar,mor,an,ar,on'],
  ['çiçek', 'çeki,çek,çekiç,ek,iç,ki'],
  ['güneşli', 'güneş,gün,şen,iş,işle,il,ne,niş,şile,ün'],
  ['bisküvi', 'viski,bis,üs,ki,is,isi'],
  ['pencere', 'cep,eren,ne,er,re,en'],
].map(([base, extra]) => ({ base, words: [base, ...extra.split(',')] }));

export const DILEMMAS = [
  ['Tatil için hangisini seçerdin?', 'Sakin bir sahil', 'Canlı bir şehir'],
  ['Sonsuza kadar birini kullanabilirsin.', 'Çay bardağı', 'Kahve kupası'],
  ['Gece acıkınca hangisi?', 'Tatlı', 'Tuzlu'],
  ['Bir süper güç seç.', 'Işınlanmak', 'Zamanı durdurmak'],
  ['Boş bir günün var. Ne yaparsın?', 'Plansız dolaşırım', 'Evde keyif yaparım'],
  ['Bir yıl boyunca sadece biri.', 'Yeni kitaplar', 'Yeni filmler'],
  ['Hangisi daha iyi sürpriz?', 'Konser bileti', 'Hafta sonu kaçamağı'],
  ['Bir arkadaş buluşmasında hangisi?', 'Masa oyunu', 'Film gecesi'],
  ['Hangi havada dışarı çıkarsın?', 'Serin ve güneşli', 'Ilık ve yağmurlu'],
  ['İlk hangi beceriyi öğrenirdin?', 'Bir enstrüman çalmak', 'Yeni dil konuşmak'],
];

export const WHO = [
  'Kim bir yolculukta çantasına en çok atıştırmalık koyar?',
  'Kim yanlış otobüse binip bunu bir geziye çevirir?',
  'Kim grup fotoğrafı çekilene kadar herkesi bekletir?',
  'Kim beş dakika içinde yeni bir arkadaş edinir?',
  'Kim buluşmaya herkesten önce gelir?',
  'Kim en iyi ev yapımı pizzayı hazırlar?',
  'Kim bir bilgi yarışması programına başvurur?',
  'Kim bir hafta boyunca aynı şarkıyı dinleyebilir?',
  'Kim plansız bir yolculuğa ilk “evet” der?',
  'Kim tatilde evinden getirdiği bir masa oyununu çıkarır?',
  'Kim bir restoranda menüyü en uzun süre inceler?',
  'Kim yol tarifini navigasyondan daha iyi hatırlar?',
];

// Each sequence is authored in its correct order.
export const ORDERS = [
  ['Güneş’e en yakından en uzağa diz', 'Merkür', 'Dünya', 'Mars', 'Satürn'],
  ['Bir kâğıdı üretimden kullanıma sırala', 'Ağacın kesilmesi', 'Kâğıt hamurunun hazırlanması', 'Kâğıdın kurutulması', 'Üzerine yazı yazılması'],
  ['Olayları eskiden yeniye diz', 'İstanbul’un fethi', 'Fransız Devrimi', 'Türkiye Cumhuriyeti’nin ilanı', 'Ay’a ilk insanlı iniş'],
  ['Bir kelebeğin gelişim evrelerini sırala', 'Yumurta', 'Tırtıl', 'Pupa', 'Kelebek'],
  ['Süreleri kısadan uzuna diz', 'Yarım saat', 'Doksan dakika', 'Bir gün', 'Bir hafta'],
  ['Kütleleri en hafiften en ağıra diz', '15 gram', '125 gram', '1 kilogram', '1 ton'],
  ['Teknolojileri ortaya çıkış sırasına diz', 'Matbaa', 'Buharlı lokomotif', 'Radyo', 'Yapay uydu'],
  ['İstanbul’daki köprüleri açılış tarihine göre sırala', 'İlk Galata Köprüsü', '15 Temmuz Şehitler Köprüsü', 'Fatih Sultan Mehmet Köprüsü', 'Yavuz Sultan Selim Köprüsü'],
  ['Sayıları küçükten büyüğe diz', 'Üçte bir', 'Yarım', 'Dörtte üç', 'Üç bölü iki'],
  ['Bir bitkinin gelişimini sırala', 'Tohum', 'Filiz', 'Tomurcuk', 'Çiçek'],
];

export const DRAW_PROMPTS = [
  ['Şemsiye'], ['Deniz feneri', 'fener'], ['Kaktüs'], ['Uçurtma'], ['Kar tanesi', 'kar kristali'],
  ['Bisiklet'], ['Ahtapot'], ['Kardan adam'], ['Dürbün'], ['Keman'], ['Yelkenli', 'yelkenli tekne'],
  ['Çaydanlık'], ['Diş fırçası'], ['Denizatı', 'deniz atı'], ['Hamak'], ['Saat'], ['Kumbara'],
  ['Kelebek'], ['Simit'], ['Huni'], ['Satranç tahtası'], ['Domino'], ['Periskop'], ['Ayakkabı'],
];
