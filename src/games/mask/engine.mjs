export const game = {
  id: 'mask',
  demoPlayers: 4,
  name: 'Maskeli Balo',
  group: 'Blöf',
  min: 3,
  span: '84 sn',
  description: 'Bir kişiye farklı kelime geldi. İpuçlarını dinle, maskesini düşür.',
};

export const guide = [
  [
    'Bir kişinin kelimesi farklı. Kim olduğunu o da bilmiyor. Kendi kelimeni söylemeden tek kelimelik ipucu yaz.',
    'İpuçları açılınca masada tartışın. Sana gelen kelime farklı gibiyse çaktırma!',
    'Şüphelinin maskesine dokun, oy ver. Maskeli tek başına en çok oyu alırsa yakalanır. Eşitlikte kaçar.',
  ],
  'Puan almak için hem ipucu yaz hem oy ver. Masadakiler doğru tahmin için 60, maskeliyi birlikte yakalarlarsa 40 puan alır. Maskeli yalnızca kaçarsa 100 alır.',
];

// A word can appear on either side of several pairings, never a fixed role.
// The extra associations are a small vocabulary for rehearsal opponents.
const groups = [
  ['Deniz dalga yosun kıyı tuz', 'Havuz klor kulvar bone yüzücü', 'Göl sazlık ördek durgun tatlısu'],
  ['Çay dem bardak kaşık bergamot', 'Kahve fincan fal köpük telve', 'Kakao çikolata toz süt sıcak'],
  ['Kedi pati tırmık bıyık minder', 'Köpek kemik tasma bekçi park', 'Tavşan havuç kulak zıplamak kafes'],
  ['Vapur martı iskele simit boğaz', 'Yelken rüzgâr direk yarış kumaş', 'Sandal kürek tahta balık göl'],
  ['Gitar pena perde konser rock', 'Keman yay orkestra klasik çene', 'Bağlama türkü ozan saz uzun'],
  ['Ay krater hilal uydu gece', 'Güneş sıcak gündüz sarı plaj', 'Yıldız dilek kaymak parlak kutup'],
  ['Börek tepsi kıyma kat yufka', 'Mantı sarımsak yoğurt minik bohça', 'Gözleme sac köy ıspanak dürüm'],
  [
    'Tiyatro perde alkış dekor sahne',
    'Sinema mısır film ekran fragman',
    'Konser mikrofon şarkı bilet kalabalık',
  ],
  ['Kamp çadır doğa ateş orman', 'Otel resepsiyon yıldız oda büfe', 'Karavan tekerlek yol park çekme'],
  [
    'Uçak kanat pilot kemer bulut',
    'Helikopter pervane iniş ambulans devriye',
    'Balon sepet hava renk festival',
  ],
  ['Simit susam halka gevrek vapur', 'Poğaça zeytin hamur yağ peynir', 'Açma burgu yumuşak tereyağı pastane'],
  ['Kalem uç silgi yazı kurşun', 'Fırça boya kıl tuval sap', 'Tebeşir tahta toz okul beyaz'],
  ['Kartal kanat zirve pençe yuva', 'Baykuş gece göz bilge ağaç', 'Şahin av gökyüzü hız keskin'],
  ['Tren ray vagon gar kompartıman', 'Metro yeraltı durak tünel kart', 'Tramvay cadde zil nostalji sokak'],
  ['Kış kar atkı kayak soğuk', 'Sonbahar yaprak yağmur turuncu hüzün', 'İlkbahar çiçek polen güneş kelebek'],
  ['Futbol kale çim ofsayt penaltı', 'Basketbol pota parke file smaç', 'Voleybol servis blok manşet plaj'],
  ['Arı bal iğne kovan petek', 'Kelebek kanat koza renk bahar', 'Uğurböceği benek kırmızı şans dilek'],
  ['Karpuz dilim yeşil kırmızı soğuk', 'Kavun sarı koku tatlı yaz', 'Kabak çorba tatlı turuncu çekirdek'],
  ['Dondurma külah erimek top yaz', 'Pasta mum krema kutlama dilim', 'Baklava şerbet fıstık ince bayram'],
  ['Balina okyanus dev şarkı mavi', 'Yunus zıplamak oyun ses zeki', 'Köpekbalığı diş av yüzgeç korku'],
  ['Posta zarf pul mektup kutu', 'Kargo paket kurye takip adres', 'Mesaj telefon bildirim yazı sohbet'],
  ['Orman ağaç yeşil mantar patika', 'Park bank salıncak çocuk koşu', 'Bahçe çiçek çit sulama ev'],
  ['Vampir kan sarımsak diş gece', 'Hayalet beyaz ruh şato görünmez', 'Zombi yürüyüş beyin salgın mezar'],
  [
    'Kırmızı kiraz alarm ateş tutku',
    'Turuncu portakal havuç günbatımı enerji',
    'Pembe gül şeker pamuk pastel',
  ],
  ['Kütüphane sessiz raf ders ödünç', 'Kitapçı yeni satış kapak imza', 'Müze eser tarih sergi bilet'],
  ['Satranç şah hamle vezir tahta', 'Dama taş kare atlamak çapraz', 'Tavla zar pul şans mars'],
].map((group) =>
  group.map((row) => {
    const [word, ...hints] = row.split(' ');
    return { word, hints };
  }),
);

const plain = (word) =>
  word.toLocaleLowerCase('tr-TR').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '');
const clueError = 'Tek kelime yaz. Sadece harf kullan.';

export function createRound(players, shuffle) {
  const ids = players.map((p) => p.id);
  const [common, odd] = shuffle(shuffle(groups)[0]);
  return {
    ids,
    common,
    odd,
    spy: shuffle(ids)[0],
    clues: new Map(),
    votes: new Map(),
    phase: 'clue',
    duration: 28000,
    prompt: 'İpuçları yazılıyor',
    done: false,
  };
}

function ownWord(r, id) {
  return id === r.spy ? r.odd : r.common;
}

function reveal(r) {
  const counts = new Map(r.ids.map((id) => [id, 0]));
  for (const target of r.votes.values()) counts.set(target, counts.get(target) + 1);
  const top = Math.max(...counts.values());
  const tied = r.ids.filter((id) => counts.get(id) === top);
  r.suspect = tied.length === 1 ? tied[0] : null;
  r.caught = r.suspect === r.spy;
  r.phase = 'reveal';
  r.duration = 8000;
  r.prompt = 'Maskeler düşüyor!';
}

export function timeout(r) {
  if (r.phase === 'clue') {
    r.phase = 'vote';
    r.prompt = 'Kimin kelimesi farklı?';
    r.duration = 48000;
  } else if (r.phase === 'vote') reveal(r);
  else r.done = true;
}

export function move(r, id, value) {
  const fail = (error) => ({ ok: false, error });
  if (r.done || !r.ids.includes(id) || r.phase === 'reveal' || value?.phase !== r.phase)
    return fail('Bu aşama kapandı.');
  const writing = r.phase === 'clue';
  const moves = writing ? r.clues : r.votes;
  if (moves.has(id)) return fail('Mührün basıldı.');
  if (writing) {
    if (typeof value.clue !== 'string' || value.clue.length > 64) return fail(clueError);
    const text = value.clue.trim().normalize('NFKC');
    if (!/^[a-zçğıöşüâîû]{1,18}$/iu.test(text.replaceAll('İ', 'i'))) return fail(clueError);
    if (plain(text) === plain(ownWord(r, id).word)) return fail('Kelimeyi söylemeden tarif et.');
    moves.set(id, text);
  } else {
    if (id === value.target || !r.ids.includes(value.target)) return fail('Bir arkadaşının maskesini seç.');
    moves.set(id, value.target);
  }
  const advance = moves.size === r.ids.length;
  if (advance) timeout(r);
  return { ok: true, advance };
}

export function view(r, id) {
  const writing = r.phase === 'clue';
  const revealed = r.phase === 'reveal';
  const personal = r.ids.includes(id);
  const submitted = (writing ? r.clues : r.votes).has(id);
  const mask = {
    phase: r.phase,
    submitted,
    seats: r.ids.map((player) => ({
      id: player,
      ...(writing ? { ready: r.clues.has(player) } : { clue: r.clues.get(player) }),
      ...(revealed ? { voters: r.ids.filter((v) => r.votes.get(v) === player) } : {}),
    })),
    count: writing ? r.clues.size : r.votes.size,
  };
  if (personal && !revealed) {
    mask.word = ownWord(r, id).word;
    if (writing) mask.mine = r.clues.get(id);
    else mask.vote = r.votes.get(id);
  }
  if (revealed)
    Object.assign(mask, {
      spy: r.spy,
      suspect: r.suspect,
      caught: r.caught,
      odd: r.odd.word,
      common: r.common.word,
    });
  return { card: revealed ? 4 : (writing ? 0 : 2) + Number(submitted), mask };
}

export function score(r) {
  return {
    points: (id) => {
      if (!r.clues.has(id) || !r.votes.has(id)) return 0;
      if (id === r.spy) return r.caught ? 0 : 100;
      return (r.votes.get(id) === r.spy ? 60 : 0) + (r.caught ? 40 : 0);
    },
    result: {},
  };
}

export function botMove(r, id) {
  if (!r.ids.includes(id) || r.done) return null;
  const { phase } = r;
  const mine = ownWord(r, id);
  if (phase === 'clue' && !r.clues.has(id))
    return { phase, clue: mine.hints[r.ids.indexOf(id) % mine.hints.length] };
  if (phase !== 'vote' || r.votes.has(id)) return null;
  // Vote from the public clues and the bot's own vocabulary, never from other roles.
  const others = r.ids.filter((other) => other !== id);
  const unusual = others.filter((other) => !mine.hints.includes(r.clues.get(other)));
  const pool = unusual.length && Math.random() < 0.72 ? unusual : others;
  return { phase, target: pool[Math.floor(Math.random() * pool.length)] };
}

export function botMoves(round, id) {
  const value = botMove(round, id);
  return value ? [{ delay: 1000 + 800 * round.ids.indexOf(id), value }] : [];
}
