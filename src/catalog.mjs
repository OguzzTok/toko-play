export const GAMES = [
  { id: 'taboo', name: 'Tabu', group: 'Kelime', icon: 'x', tone: 'pink', min: 2,
    description: 'Kelimeyi sesli anlat. Üç yasaklı kelimeye basmadan arkadaşlarına buldur.', rules: 'Anlatıcı kelimeyi ve üç yasaklı sözcüğü kendi telefonunda görür. Diğerleri tahminini yazar. İlk bilen 100, anlatıcı 70 taban puan alır. Anlatıcı turda en fazla iki kez pas geçebilir. Birbirinizi duyabileceğiniz bir ortamda oynayın.', span: '45 sn' },
  { id: 'bluff', name: 'Blöf Masası', group: 'Sohbet', icon: 'masks', tone: 'lilac', min: 3,
    description: 'İnandırıcı bir sahte cevap yaz, sonra gerçek cevabı bul.', rules: 'Önce soruya inandırıcı bir sahte cevap yaz. Sonra gerçek yanıtı ara. Doğru seçim 60, blöfüne inanan her oyuncu 20 taban puan getirir. Toplam 100 ile sınırlıdır.', span: '42 sn' },
  { id: 'maze', name: 'Labirent Yarışı', group: 'Hız', icon: 'tiles', tone: 'mint', min: 2,
    description: 'Duvardan duvara dolaşma. Çıkışa giden yolu masadan önce bul.', rules: 'Yön düğmeleriyle, yön tuşlarıyla veya bitişik kareye dokunarak ilerle. Çıkışa ilk ulaşan 100 taban puan kazanır. Diğer tamamlayanlar sürelerine göre puan alır.', span: '30 sn' },
  { id: 'quiz', name: 'Bilgi Yarışı', group: 'Bilgi', icon: 'bulb', tone: 'yellow', min: 2,
    description: 'Konuna oy ver. Dört şıktan doğru olanı hızla bul.', rules: 'Oyuncular tur başında konuya oy verir. Soruyu 18 saniyede yanıtla. Doğru cevap, hızına göre 60–100 taban puanı kazandırır.', span: '18 sn' },
  { id: 'impostor', name: 'İki Doğru Bir Yalan', group: 'Sohbet', icon: 'masks', tone: 'lilac', min: 3,
    description: 'Arkadaşının üç cümlesinden hangisi yalan?', rules: 'Bir oyuncu kendisi hakkında iki doğru cümle ve bir yalan yazar. Yalanı bulan 100 puan, anlatıcı ise kandırdığı her oyuncu için 50 puan alır. Anlatıcının puanı 100 ile sınırlıdır.', span: '80 sn' },
  { id: 'closest', name: 'En Yakın', group: 'Bilgi', icon: 'target', tone: 'peach', min: 2,
    description: 'Sayısal tahmin yap, cevaba en çok yaklaş.', rules: 'Soruyu okuyup bir sayı yaz. Mesafesi gerçek cevaba en az olan herkes 100 puan alır. Bir tur 22 saniye sürer.', span: '22 sn' },
  { id: 'word', name: 'Kelime Avı', group: 'Kelime', icon: 'letters', tone: 'mint', min: 2,
    description: 'Verilen harflerden en uzun kelimeyi çıkar.', rules: 'Her harfi en fazla gösterildiği kadar kullan. Kelimenin uzunluğu mümkün olan en uzun kelimeye göre 100 puan üzerinden değerlendirilir. Süre dolana dek cevabını iyileştirebilirsin.', span: '30 sn' },
  { id: 'memory', name: 'Hafıza Dizisi', group: 'Hafıza', icon: 'tiles', tone: 'blue', min: 2,
    description: 'Kısa süre görünen diziyi aynı sırayla gir.', rules: 'Diziyi birkaç saniye incele. Kaybolunca simgeleri aynı sırayla seç. Diziyi eksiksiz tamamlayan herkes 100 puan alır.', span: '19 sn' },
  { id: 'reaction', name: 'Refleks', group: 'Hız', icon: 'bolt', tone: 'yellow', min: 2,
    description: 'Yeşil işareti bekle, ilk sen dokun.', rules: 'Bekle yazısı değişene kadar düğmeye dokunma. Erken dokunursan tur dışı kalırsın. En kısa tepki süresi 100 puan getirir.', span: '12 sn' },
  { id: 'majority', name: 'İkilem', group: 'Sohbet', icon: 'split', tone: 'pink', min: 2,
    description: 'İki seçenekten birini seç. Bakalım masa ne diyor?', rules: 'İki seçenekten birine oy ver. Masada en çok tercih edilen seçeneği işaretleyen herkes 100 puan alır. Beraberlikte iki seçenek de puan getirir.', span: '16 sn' },
  { id: 'who', name: 'Kim Daha Olası?', group: 'Sohbet', icon: 'people', tone: 'lilac', min: 3,
    description: 'Her soru için masadan birine oy ver.', rules: 'Senaryoya en çok uyan kişiye oy ver. En çok oy alan kişi veya kişileri seçen oyuncular 100 puan kazanır. Kendine de oy verebilirsin.', span: '18 sn' },
  { id: 'draw', name: 'Çiz ve Bul', group: 'Çizim', icon: 'pencil', tone: 'peach', min: 2,
    description: 'Bir kişi çizer, diğerleri tahminini canlı sohbete yazar.', rules: 'Sırası gelen çizer kelimeyi telefonunda görür. Tahminler sohbete yazılır. Doğru tahmin, kalan süreye göre 30–100 puan getirir. Çizerin puanı, masadaki tahmincilerin puan ortalamasıdır.', span: '50 sn' },
  { id: 'sort', name: 'Sıraya Diz', group: 'Bilgi', icon: 'order', tone: 'blue', min: 2,
    description: 'Karışık verilen dört öğeyi doğru sıraya koy.', rules: 'Öğelere hedef sırayla dokun, sonra diziyi gönder. Doğru yerdeki her öğe 25 puan kazandırır.', span: '24 sn' },
  { id: 'run', name: 'Sayı Kapmaca', group: 'Hız', icon: 'hash', tone: 'mint', min: 2,
    description: 'Karışık tahtada 1’den 9’a en hızlı sen git.', rules: '1’den başla. Sayılara sırasıyla dokununca tahta hamleni onaylar. Diziyi en kısa sürede tamamlayan 100 puan alır.', span: '16 sn' },
  { id: 'sum', name: 'Tam Toplam', group: 'Strateji', icon: 'sum', tone: 'yellow', min: 2,
    description: 'Hedefi veren üç sayıdan bir kombinasyon kur.', rules: 'Tahtadan toplamı hedefe eşit olan üç sayı seç. Geçerli her kombinasyon 100 puan kazandırır.', span: '22 sn' },
  { id: 'rps', name: 'Taş Kâğıt Makas', group: 'Strateji', icon: 'hand', tone: 'pink', min: 2,
    description: 'Tek hamle yap. Seçimin masadaki herkesle eşleşsin.', rules: 'Taş makası, makas kâğıdı, kâğıt taşı yener. Her rakibe karşı sonuç hesaplanır. Galibiyet tam, beraberlik yarım değer taşır. Sonuç 100 puan üzerinden oranlanır.', span: '12 sn' },
  { id: 'vault', name: 'Kasa Payı', group: 'Strateji', icon: 'vault', tone: 'lilac', min: 2,
    description: 'Masadaki ortak limitten kendine bir pay seç.', rules: '1, 2 veya 3 pay iste. İsteklerin toplamı kasa sınırını aşarsa kimse puan alamaz. Sınır aşılmazsa her pay 25 puan eder.', span: '16 sn' },
  { id: 'odd', name: 'Farklı Olan', group: 'Hız', icon: 'diamond', tone: 'blue', min: 2,
    description: 'Tahtadaki farklı simgeyi herkesten önce bul.', rules: 'Bir simge diğerlerinden farklı. Tek seçim hakkın var. Doğru simgeye en hızlı dokunan 100 puan alır.', span: '9 sn' },
  { id: 'timer', name: 'İçinden Say', group: 'Hafıza', icon: 'clock', tone: 'mint', min: 2,
    description: 'Ekranda sayaç olmadan verilen süreyi tuttur.', rules: 'Kendi sayacını başlat. Verilen sürenin geçtiğini düşündüğünde durdur. Hedefe en yakın oyuncu 100 puan alır.', span: '20 sn' },
];

export const GROUPS = ['Tümü', 'Bilgi', 'Kelime', 'Hafıza', 'Hız', 'Sohbet', 'Strateji', 'Çizim'];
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
