export const TABOO_DECK = [
  ['Dondurma', ['Soğuk', 'Külah', 'Yaz']], ['Kütüphane', ['Kitap', 'Sessiz', 'Okumak']],
  ['Tren', ['Ray', 'Vagon', 'İstasyon']], ['Patlamış mısır', ['Sinema', 'Tuz', 'Tava']],
  ['Kamp', ['Çadır', 'Ateş', 'Orman']], ['Simit', ['Susam', 'Çay', 'Halka']],
  ['Pusula', ['Kuzey', 'Yön', 'İbre']], ['Fotoğraf', ['Kamera', 'Poz', 'Çekmek']],
  ['Yıldırım', ['Gök', 'Yağmur', 'Şimşek']], ['Uçurtma', ['Rüzgâr', 'İp', 'Uçmak']],
  ['Buzdolabı', ['Soğuk', 'Mutfak', 'Yiyecek']], ['Mikrofon', ['Ses', 'Şarkı', 'Sahne']],
  ['Deniz feneri', ['Gemi', 'Işık', 'Kıyı']], ['Asansör', ['Kat', 'Merdiven', 'Düğme']],
  ['Teleskop', ['Yıldız', 'Uzay', 'Bakmak']], ['Tost', ['Ekmek', 'Kaşar', 'Makine']],
  ['Saksı', ['Çiçek', 'Toprak', 'Bitki']], ['Çalar saat', ['Uyanmak', 'Alarm', 'Sabah']],
  ['Satranç', ['Şah', 'Taş', 'Tahta']], ['Kardan adam', ['Havuç', 'Kış', 'Beyaz']],
  ['Yastık', ['Uyku', 'Yatak', 'Baş']], ['Postacı', ['Mektup', 'Adres', 'Zarf']],
  ['Gözlük', ['Cam', 'Göz', 'Görmek']], ['Kumbara', ['Para', 'Biriktirmek', 'Bozuk']],
  ['Keman', ['Yay', 'Tel', 'Müzik']], ['Kaktüs', ['Diken', 'Çöl', 'Yeşil']],
  ['Şemsiye', ['Yağmur', 'Islanmak', 'Açmak']], ['Palyaço', ['Sirk', 'Burun', 'Gülmek']],
  ['Bilet', ['Etkinlik', 'Giriş', 'Satın almak']], ['Sırt çantası', ['Okul', 'Taşımak', 'Askı']],
  ['Fırça', ['Boya', 'Kıl', 'Saç']], ['Çamaşır makinesi', ['Yıkamak', 'Deterjan', 'Kıyafet']],
];

// Each prompt has a true answer and reserve options for a quiet table.
export const BLUFF_DECK = [
  ['Bir satranç tahtasında birbirine bitişik 2 × 2 karelerden kaç farklı blok oluşur?', '49', '36', '64'],
  ['Amerikan bilardosu masasında kaç cep bulunur?', '6', '4', '8'],
  ['Standart bir golf turu kaç delikten oluşur?', '18', '16', '20'],
  ['Ahtapotun kaç kalbi vardır?', '3', '2', '4'],
  ['Yetişkin bir kutup ayısının kürkünün altındaki derisi ne renktir?', 'Siyah', 'Pembe', 'Gri'],
  ['İnsan vücudundaki en küçük kemik hangi organdadır?', 'Kulak', 'Burun', 'El'],
  ['Güneş sisteminde hangi gezegen neredeyse yan yatmış biçimde döner?', 'Uranüs', 'Neptün', 'Satürn'],
  ['Bir düzine ile bir deste arasındaki fark kaçtır?', '2', '4', '6'],
  ['Bir voleybol takımının sahada aynı anda kaç oyuncusu vardır?', '6', '5', '7'],
  ['Bir insanın iki elinde toplam kaç parmak kemiği vardır?', '28', '30', '32'],
  ['Bakır ve kalayın ana bileşen olduğu alaşımın adı nedir?', 'Tunç', 'Pirinç', 'Çelik'],
  ['İskambil destesindeki dört renkten hangisinin simgesi üç yapraklıdır?', 'Sinek', 'Maça', 'Karo'],
  ['Bir arının kaç kanadı vardır?', '4', '2', '6'],
  ['Gökkuşağının dış kenarında geleneksel olarak hangi renk görülür?', 'Kırmızı', 'Mor', 'Mavi'],
];

export const MAZE_WIDTH = 9;
export const MAZE_START = MAZE_WIDTH + 1;
export const MAZE_EXIT = (MAZE_WIDTH - 2) * (MAZE_WIDTH + 1);

export const isGuessGame = game => game === 'draw' || game === 'taboo';

export function makeMaze(shuffle) {
  const grid = Array(MAZE_WIDTH ** 2).fill(0);
  const carve = cell => {
    grid[cell] = 1;
    for (const [dx, dy] of shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]])) {
      const x = cell % MAZE_WIDTH + dx;
      const y = Math.floor(cell / MAZE_WIDTH) + dy;
      if (x < 1 || x >= MAZE_WIDTH - 1 || y < 1 || y >= MAZE_WIDTH - 1) continue;
      const next = y * MAZE_WIDTH + x;
      if (grid[next]) continue;
      grid[(cell + next) / 2] = 1;
      carve(next);
    }
  };
  carve(MAZE_START);
  return grid;
}

export function mazeStep(grid, from, to) {
  return Number.isInteger(to) && grid[to] === 1 &&
    Math.abs(to % MAZE_WIDTH - from % MAZE_WIDTH) + Math.abs(Math.floor(to / MAZE_WIDTH) - Math.floor(from / MAZE_WIDTH)) === 1;
}

export function validMazePath(grid, path) {
  return Array.isArray(path) && path.length <= grid.length && path[0] === MAZE_START && path.at(-1) === MAZE_EXIT &&
    path.every((cell, index) => index === 0 || mazeStep(grid, path[index - 1], cell));
}
