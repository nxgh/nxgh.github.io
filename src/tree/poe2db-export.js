(function () {
  var maps = null;
  var idMap = window.__POE2DB_ID_MAP__ || {};
  var reverse = {};
  Object.keys(idMap).forEach(function (numeric) { reverse[idMap[numeric]] = numeric; });
  window.__POE2DB_STRING_TO_NUM = reverse;

  async function ensureMaps() {
    if (!maps) maps = { ids: idMap, data: window.__TREE_DATA__ };
    return maps;
  }

  function download(name, text) {
    var blob = new Blob([text], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function exportPoe2dbBuild() {
    var msg = document.getElementById('share-msg');
    var exportBtn = document.getElementById('btn-export');
    if (!exportBtn) return;
    exportBtn.click();
    await new Promise(function (resolve) { setTimeout(resolve, 0); });

    var code = (document.getElementById('share-code').value || '').trim();
    if (!code.startsWith('POE2_10_')) {
      if (msg) msg.textContent = '无法读取当前构筑，请先点击「导出并复制」生成代码。';
      return;
    }

    var b64 = code.slice(8).replace(/-/g, '+').replace(/_/g, '/');
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var snap = JSON.parse(new TextDecoder().decode(bytes));
    var m = await ensureMaps();

    var cls = (m.data.classes || []).find(function (c) { return c.id === snap.c; });
    var asc = ((cls && cls.ascendancies) || []).find(function (a) {
      return a.id === snap.a || a.baseAscId === snap.a;
    });

    var passives = [];
    function addPassives(list, weaponSet) {
      (list || []).forEach(function (id) {
        var stringId = m.ids[String(id)];
        if (!stringId) return;
        var entry = { id: stringId };
        if (weaponSet) entry.weapon_set = weaponSet;
        passives.push(entry);
      });
    }
    addPassives(snap.n, 0);
    addPassives(snap.w1, 1);
    addPassives(snap.w2, 2);

    var hasAscendancyPoints = (snap.n || []).some(function (id) {
      var node = m.data.nodes[String(id)];
      return !!(node && node.asc);
    });

    var build = {
      name: ((cls && cls.nameEn) || 'Unknown') + ' ' + passives.length + 'Pts - Passive Tree.build',
      author: 'poe2db.tw',
      ascendancy: hasAscendancyPoints && asc ? asc.nameEn : '',
      passives: passives,
      inventory_slots: [],
      skills: []
    };

    download(build.name.replace(/[\/:*?"<>|]/g, '_'), JSON.stringify(build, null, 2));
    if (msg) msg.textContent = '已导出 PoE2DB .build 文件！';
  }

  function hook() {
    var btn = document.getElementById('btn-download-json');
    if (!btn) { setTimeout(hook, 100); return; }
    var clone = btn.cloneNode(true);
    btn.replaceWith(clone);
    clone.addEventListener('click', exportPoe2dbBuild);
  }

  hook();
})();
