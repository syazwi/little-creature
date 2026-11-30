/* Preserve the items and recipes that players brought back from Tanah Luas. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  function item(id, name, kind, sell, desc, extra) {
    LC.ITEMS[id] = Object.assign({ id: id, name: name, kind: kind, sell: sell, icon: 'i_' + id, desc: desc }, extra);
  }
  item('kompas', 'Kompas', 'tool', 300, 'Points to the next Tembadau or Si Pinggai clue in Barunai.', { price: 600, one: true });
  item('akar_tualang_purba', 'Akar Tualang Purba', 'material', 700, 'A root with rings older than the kampung. Use it to craft a forest lantern.');
  item('sisik_naga', 'Sisik Naga', 'material', 950, 'An iridescent scale from the wild Naga Ibu. Use it to craft a forest lantern.');
  item('batu_bulan', 'Batu Bulan', 'material', 800, 'A stone with a pale light inside. Use it to craft a forest lantern.');
  item('bunga_pelita', 'Bunga Pelita', 'flower', 520, 'A wild flower that holds a little evening light. An offering for Pelita.', { cat: 'flower', glow: 24, bond: 6 });
  item('seed_bunga_pelita', 'Bunga Pelita Seeds', 'seed', 500, 'Plant in tilled soil at home. Ready in six days.', { crop: 'bunga_pelita' });
  item('mutiara_hitam', 'Mutiara Hitam', 'treasure', 2400, 'A perfectly dark pearl recovered from the old expedition.');
  item('cermin_purba', 'Cermin Purba', 'material', 2700, 'Ancient mirror glass that reflects the stars at noon.');
  item('benih_bintang', 'Benih Bintang', 'seed', 3000, 'Plant this legendary seed in tilled soil at home to grow a small star tree.', { crop: 'pokok_bintang' });
  item('buah_bintang', 'Buah Bintang', 'fruit', 420, 'A fruit from the star tree. It ripens with a pale gold shine.', { food: { full: 28, joy: 14 } });
  item('pelita_hutan', 'Pelita Hutan', 'offering', 1400, 'A forest lantern that gives Pelita 55 glow.', { glow: 55, bond: 8 });
  LC.CROPS.bunga_pelita = { name: 'Bunga Pelita', days: 6, item: 'bunga_pelita', count: 1 };
  LC.CROPS.pokok_bintang = { name: 'Pokok Bintang', days: 10, item: 'buah_bintang', count: 1, regrow: 5 };
  LC.MAKES.push({ out: 'pelita_hutan', inp: { batu_bulan: 1, akar_tualang_purba: 1, sisik_naga: 1 }, when: function (s) { return !!s.quests.c20epi; } });
})(window.LC);
