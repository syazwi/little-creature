/* Little Creature — service worker for the hosted web version (GitHub Pages): how iPhones play it, as a Home Screen app.
 * v2.4.2: it works like an installed app. The first visit saves one complete copy of the game, and the game always
 * starts from that copy, so it opens at once and plays offline. Every build stamps a new CACHE name below, so the phone
 * notices a new version when the game starts, downloads ALL of it in the background (never half old, half new) and
 * swaps it in; the game uses it from the next start, or straight away from "update" (LC.applyUpdate in main.js).
 * dist/ (the version news and the downloads) always comes from the internet. */

// ---- stamped by tools/build-web.mjs on every build (do not edit by hand): the version, and every file the game needs
var CACHE = 'little-creature-239-20270102103324';
var FILES = [
  './', 'index.html', 'manifest.webmanifest', 'lib/phaser.min.js', 'lib/peerjs.min.js', 'src/version.js',
  'src/update.js', 'src/data.js', 'src/areas.js', 'src/folk.js', 'src/data2.js', 'src/areas2.js', 'src/undersea.js',
  'src/battle.js', 'src/encounters.js', 'src/badang.js', 'src/home.js', 'src/barunai.js', 'src/kampong.js',
  'src/kampong2.js', 'src/barunai-activities.js', 'src/majapahit.js', 'src/bayang.js', 'src/ledang.js',
  'src/neklampir.js', 'src/santubong.js', 'src/bualang.js', 'src/gelora.js', 'src/mayang.js', 'src/masjid.js',
  'src/lombong2.js', 'src/mine-passages.js', 'src/belalang.js', 'src/sulu.js', 'src/sulu2.js', 'src/storm-reef.js',
  'src/mantera.js', 'src/bunian-trials.js', 'src/state.js', 'src/field.js', 'src/khemah.js', 'src/posts.js',
  'src/bagsort.js', 'src/sim.js', 'src/net.js', 'src/friends.js', 'src/worldview.js', 'src/art.js', 'src/art2.js',
  'src/art3.js', 'src/art4.js', 'src/art5.js', 'src/art6.js', 'src/art7.js', 'src/art8.js', 'src/art9.js',
  'src/art10.js', 'src/art11.js', 'src/art12.js', 'src/art13.js', 'src/art14.js', 'src/art15.js', 'src/art16.js',
  'src/art17.js', 'src/art18.js', 'src/art19.js', 'src/art20.js', 'src/art21.js', 'src/art22.js', 'src/art23.js',
  'src/art24.js', 'src/art25.js', 'src/art26.js', 'src/art27.js', 'src/art28.js', 'src/art29.js', 'src/art30.js',
  'src/art31.js', 'src/art32.js', 'src/art33.js', 'src/art34.js', 'src/art-encounters.js', 'src/art-sunnyside.js',
  'src/farm-atlas.js', 'src/art-farm.js', 'src/world-atlas.js', 'src/art-world.js', 'src/audio.js', 'src/lagu.js',
  'src/lobby.js', 'src/scenes/Boot.js', 'src/scenes/Title.js', 'src/scenes/World.js', 'src/scenes/WorldLife.js',
  'src/scenes/WorldFarm.js', 'src/combat-art.js', 'src/scenes/WorldCombat.js', 'src/scenes/WorldTanggang.js',
  'src/scenes/WorldBadang.js', 'src/scenes/WorldHome.js', 'src/scenes/WorldBarunai.js', 'src/scenes/WorldKampong.js',
  'src/scenes/WorldKampong2.js', 'src/scenes/WorldMajapahit.js', 'src/scenes/WorldBayang.js', 'src/scenes/WorldLedang.js',
  'src/scenes/WorldNek.js', 'src/scenes/WorldSantubong.js', 'src/scenes/WorldBualang.js', 'src/scenes/WorldGelora.js',
  'src/scenes/WorldNaga.js', 'src/scenes/WorldMayang.js', 'src/scenes/WorldShared.js', 'src/scenes/WorldMasjid.js',
  'src/scenes/WorldLombong.js', 'src/scenes/WorldMinePassages.js', 'src/scenes/WorldBelalang.js', 'src/scenes/WorldSulu.js',
  'src/scenes/WorldSulu2.js', 'src/scenes/UI.js', 'src/scenes/UIMenus.js', 'src/scenes/UIGames.js', 'src/scenes/UISettings.js',
  'src/scenes/UIBadang.js', 'src/scenes/UIHome.js', 'src/scenes/UIBarunai.js', 'src/scenes/UIKampong.js',
  'src/scenes/UIKampong2.js', 'src/scenes/UIBarunaiActivities.js', 'src/scenes/UIMajapahit.js', 'src/scenes/UIBayang.js',
  'src/scenes/UILedang.js', 'src/scenes/UINek.js', 'src/scenes/UISantubong.js', 'src/scenes/UIBualang.js',
  'src/scenes/UIGelora.js', 'src/scenes/UIMayang.js', 'src/scenes/UIGuide.js', 'src/scenes/UIChecklist.js',
  'src/scenes/UIMasjid.js', 'src/scenes/UICompanions.js', 'src/scenes/UIBelalang.js', 'src/scenes/UISulu.js',
  'src/scenes/UISulu2.js', 'src/scenes/WorldField.js', 'src/scenes/WorldKhemah.js', 'src/scenes/WorldStormReef.js',
  'src/scenes/UIStormReef.js', 'src/scenes/WorldMantera.js', 'src/scenes/UIMantera.js', 'src/scenes/WorldBunianTrials.js',
  'src/scenes/WorldTap.js', 'src/scenes/WorldEncounters.js', 'src/scenes/UITap.js', 'src/level.js', 'src/scenes/WorldLevel.js',
  'src/scenes/UILevel.js', 'src/senah.js', 'src/scenes/WorldFireworks.js', 'src/scenes/WorldSenah.js', 'src/scenes/UISenah.js',
  'src/jerebu.js', 'src/scenes/WorldJerebu.js', 'src/scenes/UIJerebu.js', 'src/scenes/UICompanionProfiles.js',
  'src/mamai.js', 'src/scenes/WorldMamai.js', 'src/scenes/UIMamai.js', 'src/penyamun.js', 'src/scenes/WorldPenyamun.js',
  'src/scenes/UIPenyamun.js', 'src/scenes/WorldBunianMirror.js', 'src/bujang.js', 'src/scenes/WorldBujang.js',
  'src/scenes/UIBujang.js', 'src/sounds19.js', 'src/maya.js', 'src/scenes/WorldMaya.js', 'src/scenes/UIMaya.js',
  'src/buaya.js', 'src/scenes/WorldBuaya.js', 'src/scenes/UIBuaya.js', 'src/buaya2.js', 'src/scenes/WorldBuaya2.js',
  'src/scenes/WorldBuayaSirens.js', 'src/scenes/UIBuaya2.js', 'src/scenes/WorldMeal.js', 'src/scenes/WorldWet.js',
  'src/grass-details.js', 'src/wind.js', 'src/story-checkpoints.js', 'src/chapter-replay.js', 'src/folk-moves.js',
  'src/art-folk.js', 'src/art-silat.js', 'src/scenes/WorldMoves.js', 'src/scenes/UIBattlePad.js', 'src/scenes/WorldPanic.js',
  'src/scenes/WorldTwoShadows.js', 'src/legacy-expedition.js', 'src/arena-art.js', 'src/arena.js', 'src/arena-room.js',
  'src/loading.js', 'src/arena-lobby.js', 'src/friends-ui.js', 'src/scenes/Arena.js', 'src/moba-data.js',
  'src/moba-own.js', 'src/moba-badges.js', 'src/moba-map.js', 'src/moba-command.js', 'src/moba-crowd.js',
  'src/moba-night.js', 'src/moba-rise.js', 'src/moba-sim.js', 'src/moba-bots.js', 'src/moba-command-bot.js',
  'src/moba-murai.js', 'src/moba-wire.js', 'src/moba-replay.js', 'src/moba-net.js', 'src/moba-art.js', 'src/moba-art-more.js',
  'src/moba-art-tiger.js', 'src/moba-art-belalang.js', 'src/moba-art-badang.js', 'src/moba-art-night.js',
  'src/moba-art-aura.js', 'src/moba-moves.js', 'src/moba-art-wira.js', 'src/moba-art-cast.js', 'src/moba-art-heroes1.js',
  'src/moba-art-heroes2.js', 'src/moba-art-heroes3.js', 'src/moba-art-sekawan.js', 'src/moba-art-boss.js',
  'src/moba-art-laskar.js', 'src/moba-art-items.js', 'src/moba-art-command.js', 'src/moba-art-perisai.js',
  'src/moba-art-tukang.js', 'src/moba-art-bridge.js', 'src/moba-badge-art.js', 'src/moba-art-pusaran.js',
  'src/moba-art-slash.js', 'src/moba-early.js', 'src/moba-art-land.js', 'src/moba-sound.js', 'src/moba-music.js',
  'src/moba-font.js', 'src/moba-ui.js', 'src/moba-ui-more.js', 'src/moba-ui-pc.js', 'src/moba-ui-global.js',
  'src/moba-ui-dock.js', 'src/moba-ui-room.js', 'src/moba-ui-mvp.js', 'src/moba-ui-badges.js', 'src/moba-ui-replay.js',
  'src/moba-ui-murai.js', 'src/moba-ui-crowd.js', 'src/moba-ui-command.js', 'src/moba-ui-rise.js', 'src/moba-ui-aura.js',
  'src/moba-ui-own.js', 'src/moba-ui-run.js', 'src/moba-ui-bridge.js', 'src/scenes/Moba.js', 'src/scenes/MobaWild.js',
  'src/scenes/MobaBoss.js', 'src/scenes/MobaFight.js', 'src/scenes/MobaMoves.js', 'src/scenes/MobaCast.js',
  'src/scenes/MobaCast2.js', 'src/scenes/MobaCast3.js', 'src/scenes/MobaSekawan.js', 'src/scenes/MobaTap.js',
  'src/scenes/MobaRise.js', 'src/scenes/MobaFall.js', 'src/scenes/MobaSmash.js', 'src/scenes/MobaSlash.js',
  'src/scenes/MobaClub.js', 'src/scenes/MobaCommand.js', 'src/scenes/MobaPerisai.js', 'src/scenes/MobaTukang.js',
  'src/scenes/MobaSerbu.js', 'src/scenes/MobaCrowd.js', 'src/scenes/MobaBridge.js', 'src/scenes/MobaPusaran.js',
  'src/scenes/MobaWind.js', 'src/scenes/MobaLand.js', 'src/scenes/MobaNight.js', 'src/scenes/MobaReplay.js',
  'src/hit-feel.js', 'src/scenes/WorldFight.js', 'src/scenes/UIFight.js', 'src/home-land.js', 'src/scenes/HomeSky.js',
  'src/scenes/TitleLobby.js', 'src/story-art.js', 'src/story-folk.js', 'src/story-you.js', 'src/story-rest.js',
  'src/scenes/WorldStoryArt.js', 'src/scenes/WorldWater.js', 'src/guard.js', 'src/light.js', 'src/main.js',
  'src/moba-songs.js', 'lib/fonts/PixelifySans-latin.woff2', 'lib/fonts/PixelifySans-latin-ext.woff2', 'icons/icon-192.png',
  'icons/icon-512.png'
];
// ---- end of stamp

self.addEventListener('install', function (e) {
  self.skipWaiting();
  // {cache: 'reload'} skips the browser's own cache, so the copy is really the new version
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf('little-creature') === 0; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.indexOf('/dist/') >= 0) return;   // the version news and the downloads: always the internet
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        if (r && r.ok && r.type === 'basic') c.put(req, r.clone());
        return r;
      });
    });
  }));
});
