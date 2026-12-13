import { QUIZ_TOPICS } from './quiz.mjs';
import { gameCover, icon } from './ui.mjs?v=7';

const GUIDES = {
  rail: [
    ['Telefonundaki istasyon numarasını bul. Haritadaki oklar makasların açık yönünü gösterir.', '20 saniye içinde bir makası gizlice çevir veya pas geç. Aynı makası iki kişi çevirirse hamleler birbirini götürür. Üç kişi çevirirse makas yön değiştirir.', 'Seçimler kilitlenince tren yola çıkar. Ortak ekrandan hangi istasyona vardığını izle.'],
    'Tren senin istasyonuna varırsa 100, aynı ana hattaki başka bir istasyona varırsa 30 taban puan alırsın. Puan için makas seç veya pas geç.',
  ],
  signal: [
    ['Telefonunda gizli rolün açılır. Parazit bir röleyi bozar, Nöbetçi bir röleyi tarar. Operatörler özel ipucu alır.', 'Telefonundan masaya bir rapor yayınla. Raporları arkadaşlarınla tartış ve kime güveneceğine karar ver.', 'Kapatılacak röleye ve Parazit olduğunu düşündüğün oyuncuya oy ver. Eşit oy varsa masa o konuda karar veremez.'],
    'Ekip oyuncuları doğru röle için 60, doğru Parazit için 40 taban puan alır. Hamle yapan Parazit, masanın kaçırdığı her hedef için ilgili puanı kazanır.',
  ],
  taboo: [
    ['Anlatıcının telefonunda hedef kelime ve üç yasaklı sözcük açılır.', 'Anlatıcı kelimeyi sesli anlatır. Yasaklı sözcükleri kullanmadan ipucu verir ve isterse iki kez pas geçebilir.', 'Diğer oyuncular tahminlerini telefonlarındaki sohbete yazar.'],
    'İlk doğru tahmin 100, başarılı anlatım 70 taban puan getirir.',
  ],
  bluff: [
    ['Soruyu oku ve kısa, inandırıcı bir sahte cevap yaz.', 'Cevaplar açıldığında gerçek olanı seç. Kendi blöfüne oy veremezsin.'],
    'Doğru seçim 60, blöfüne inanan her oyuncu 20 taban puan getirir. Toplam 100 ile sınırlıdır.',
  ],
  maze: [
    ['Renkli taşı başlangıçtan çıkışa götür.', 'Bitişik bir kareye dokun veya yön düğmelerini kullan. Klavyede yön tuşları da çalışır.'],
    'En hızlı bitiren 100 taban puan alır. Diğer tamamlayanlar sürelerine göre en az 35 taban puan alır.',
  ],
  quiz: [
    ['Oyuncular sorunun konusuna oy verir.', '18 saniye içinde doğru şıkkı seç. Gönderdikten sonra seçimin kilitlenir.'],
    'Doğru cevap hızına göre 60–100 taban puan getirir.',
  ],
  impostor: [
    ['Anlatıcı kendisi hakkında üç cümle yazar ve hangisinin yalan olduğunu gizlice işaretler.', 'Cümleler karışınca diğer oyuncular yalan olduğunu düşündükleri cümleyi seçer.'],
    'Yalanı bulan 100 taban puan alır. Anlatıcı kandırdığı her kişi için 50, en fazla 100 taban puan alır.',
  ],
  closest: [
    ['Ekrandaki soruyu oku ve bir sayı tahmin et.', 'Tahminini belirtilen birimde ve binlik ayırıcı kullanmadan gönder.'],
    'Doğru sayıya en yakın herkes 100 taban puan alır.',
  ],
  word: [
    ['Tahtadaki harflerle bir kelime kur. Her harfi göründüğü kadar kullanabilirsin.', 'Kelimeyi gönder. Süre bitmeden daha uzun bir kelime bulursan onu da deneyebilirsin.'],
    'En iyi geçerli kelimen, mümkün olan en uzun kelimeye oranla 100 üzerinden puanlanır.',
  ],
  memory: [
    ['Simgeler kısa süre görünürken sıralarını aklında tut.', 'Simgeler kaybolunca onları aynı sırayla işaretle ve diziyi gönder.'],
    'Diziyi eksiksiz tamamlayan herkes 100 taban puan alır.',
  ],
  majority: [
    ['İki seçenekten masada daha çok kişinin seçeceğini düşündüğüne oy ver.', 'Oylar açılana kadar seçimin gizli kalır.'],
    'Çoğunluğu yakalayanlar 100 taban puan alır. İki seçenek eşit oy alırsa ikisi de puan getirir.',
  ],
  who: [
    ['Senaryoyu oku ve ona en çok uyan kişiyi seç. Kendine de oy verebilirsin.', 'Oylar açıldığında masanın kimi işaretlediğini gör.'],
    'En çok oy alan kişiyi seçenler 100 taban puan alır. Eşitlikte öndeki tüm adlar geçerlidir.',
  ],
  draw: [
    ['Çizer gizli kelimeyi görür ve telefonundan çizer.', 'Diğer oyuncular tahminlerini sohbete yazar. Doğru tahmin edenin adı duyurulur.'],
    'Doğru tahmin hızına göre 30–100 taban puan getirir. Çizer tahmincilerin ortalamasını alır.',
  ],
  sort: [
    ['Karışık verilen öğeleri istenen sırada işaretle.', 'Yanlış dokunduysan seçimi geri al. Sıra tamamlanınca gönder.'],
    'Doğru yerdeki her öğe 25 taban puan getirir.',
  ],
  run: [
    ['Karışık tahtada 1’i bul.', 'Her sayıya bir sonrakine geçecek şekilde sırayla dokun. 9’a ulaştığında süren kaydedilir.'],
    'Diziyi en hızlı tamamlayan 100 taban puan alır.',
  ],
  sum: [
    ['Hedefi oku ve tahtadan üç farklı sayı seç.', 'İşaretlediğin üç sayının toplamını kontrol edip gönder.'],
    'Hedef toplamı tutturan herkes 100 taban puan alır.',
  ],
  rps: [
    ['Tek bir hamle seç. Taş makası, makas kâğıdı, kâğıt taşı yener.', 'Hamlen, cevap veren diğer oyuncuların her biriyle karşılaştırılır.'],
    'Her rakibe karşı galibiyet tam, beraberlik yarım değer taşır. Tur puanın 100 üzerinden oranlanır.',
  ],
  timer: [
    ['Verilen süreyi oku ve kendi sayacını başlat.', 'Süreyi içinden say. Hedefe geldiğini düşündüğün anda düğmeye yeniden dokun.'],
    'Hedef zamana en yakın herkes 100 taban puan alır.',
  ],
};

export function guideContent(game) {
  const [steps, scoring] = GUIDES[game.id];
  return `<div class="detail-picture">${gameCover(game)}</div><h1 id="game-guide-title">${game.name}</h1>
    <p class="intro">${game.description}</p>
    <div class="detail-meta"><span>${icon('people', 18)} ${game.min}–12 oyuncu</span><span>${icon('clock', 18)} ${game.span}</span><span>${game.group}</span></div>
    <h2>Nasıl oynanır?</h2><ol class="guide-steps">${steps.map(step => `<li>${step}</li>`).join('')}</ol>
    <h2>Puanlama</h2><p>${scoring}</p>
    ${game.id === 'quiz' ? `<p class="form-hint">${QUIZ_TOPICS.map(topic => topic.name).join(' · ')}</p>` : ''}
    <button class="button primary" data-action="open-room" data-game="${game.id}">${icon('plus', 19)} Bu oyunla oda kur</button>`;
}
