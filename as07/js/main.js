/* =========================================================
   11/28 你手上有幾張票？—— 互動程式
   使用 jQuery 3.7.1
   結構：
   0. 資料（選票種類、權責說明、廢票題目、開票順序）
   1. 使用者狀態與「你的票」
   2. 共用：音效、語音、進度條、數字跳動
   3. 第二章 查詢
   4. 第三章 街道點擊
   5. 第四章 出門檢查包
   6. 第五章 捲動敘事
   7. 章節大標題卡（蓋章＋逐字浮現）
   8. 第六章 有效票／廢票
   9. 第七章 唱票記票＋公投門檻
   10. 結語
   ========================================================= */
$(function () {

  /* =====================================================
     0. 資料
     ===================================================== */

  // 每種戶籍會拿到的「選舉票」：[票名, 角色代碼]
  // 角色代碼：head 首長、council 議員、township 鄉鎮市長/原住民區長、rep 代表、village 村里長
  var placeBallots = {
    six:    [["直轄市長", "head"], ["直轄市議員", "council"], ["里長", "village"]],
    city:   [["市長", "head"], ["市議員", "council"], ["里長", "village"]],
    county: [["縣長", "head"], ["縣議員", "council"], ["鄉（鎮、市）長", "township"], ["鄉（鎮、市）民代表", "rep"], ["村（里）長", "village"]],
    mtn:    [["直轄市長", "head"], ["直轄市議員", "council"], ["山地原住民區長", "township"], ["山地原住民區民代表", "rep"], ["里長", "village"]]
  };
  var placeName = { six: "六都", city: "省轄市", county: "縣", mtn: "山地原住民區" };

  // 每個角色在做什麼（結語與街道會用到）
  var roleDesc = {
    head:     "縣市政府的首長。交通、教育、垃圾、社福……政策怎麼做、預算怎麼編，從這裡開始。",
    council:  "審查縣市政府的預算、質詢監督首長、制定自治條例。錢要怎麼花，議會說了算。",
    township: "鄉鎮市公所（或原住民區公所）的首長，管清潔隊、路燈、公有市場等貼近生活的事。",
    rep:      "審查鄉鎮市公所（或區公所）的預算，監督公所施政。",
    village:  "離你最近的民選公職：處理里民反映、辦社區活動、協助通報坑洞與髒亂。",
    ref:      "不選人，直接由你表決一項政策：第 22 案問的是要不要廢除「非核家園」能源政策。"
  };
  var roleShort = { head: "首長", council: "議員", township: "鄉鎮市長", rep: "代表", village: "村里長", ref: "公投" };

  /* =====================================================
     1. 使用者狀態
     ===================================================== */
  var state = {
    place: "six",     // 預設：六都
    ident: "none",    // 原住民身分
    canElect: true,
    canRef: true,
    demo: true,       // 還沒查詢前，以「六都、滿 20 歲」示範
    ballots: []       // 你的票：{name, role, type}
  };

  // 有原住民身分的人，議員票改投原住民選區（張數不變）
  function ballotName(name, role) {
    if (role === "council") {
      if (state.ident === "plain") return name + "（平地原住民）";
      if (state.ident === "mtn") return name + "（山地原住民）";
    }
    return name;
  }

  // 依照目前狀態，算出這個人的票
  function buildBallots() {
    var list = [];
    var elect = $.map(placeBallots[state.place], function (b) {
      return { name: ballotName(b[0], b[1]), role: b[1], type: "elect" };
    });
    var ref = { name: "公投第 22 案", role: "ref", type: "ref" };
    if (state.canElect) list = elect.concat([ref]);
    else if (state.canRef) list = [ref];
    else list = elect.concat([ref]);   // 未滿 18：體驗模式，給大人的票
    state.ballots = list;
  }

  // 把一疊票畫成小卡片
  function stackHTML(ballots) {
    return $.map(ballots, function (b, i) {
      return '<div class="mini-ballot ' + (b.type === "ref" ? "ref" : "") + '" data-role="' + b.role +
        '" style="animation-delay:' + (i * 0.08) + 's"><span>' + b.name + '</span><span class="role">' +
        (b.type === "ref" ? "公投票" : "選舉票") + '</span></div>';
    }).join("");
  }

  // 狀態改變後，更新整頁所有用到「你的票」的地方
  function refreshAll() {
    buildBallots();
    var n = state.ballots.length;
    var realN = (!state.canElect && state.canRef) ? 1 : (!state.canRef ? 0 : n);

    // 上方工具列的小票
    $("#mystack").html($.map(state.ballots, function (b) {
      return '<i class="' + (b.type === "ref" ? "ref" : "") + '" title="' + b.name + '"></i>';
    }).join("")).toggleClass("show", !state.demo);

    // 第三章：街道旁的票（未滿 20 也顯示當地的選舉票，因為那些人一樣管你的生活）
    var streetBallots = $.map(placeBallots[state.place], function (b) {
      return { name: ballotName(b[0], b[1]), role: b[1], type: "elect" };
    }).concat([{ name: "公投第 22 案", role: "ref", type: "ref" }]);
    $("#streetStack").html(stackHTML(streetBallots));
    $(".who-place").text(placeName[state.place] + (state.demo ? "（示範）" : ""));

    // 第五章：捲動敘事裡的張數
    $("#j-count").text("× " + n + " 張");
    $(".js-total").text(realN === 0 ? "0（體驗模式 " + n + "）" : realN);
    if (!state.demo) {
      $(".js-total-note").text(state.canElect ? "（依你在第二章查到的結果）"
        : state.canRef ? "（你只能領公投票，所以直接到公投領票處）" : "（你還不能投票，這裡用體驗模式）");
    }

    renderRecap();
  }

  /* =====================================================
     2. 共用工具
     ===================================================== */

  // ---- 音效（Web Audio API，程式即時合成，不用音檔）----
  var soundOn = true;
  var actx = null;
  function audio() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  // 蓋章聲：一個低音「咚」＋一小段雜訊「啪」
  function sfxStamp() {
    if (!soundOn) return;
    try {
      var a = audio(), t = a.currentTime;
      var o = a.createOscillator(), g = a.createGain();
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.2);
      // 雜訊
      var buf = a.createBuffer(1, a.sampleRate * 0.05, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      var s = a.createBufferSource(), g2 = a.createGain();
      s.buffer = buf; g2.gain.value = 0.25;
      s.connect(g2); g2.connect(a.destination); s.start(t);
    } catch (e) { /* 不支援就安靜跳過 */ }
  }
  // 紙張聲：短短的高頻雜訊（投票、翻票）
  function sfxPaper() {
    if (!soundOn) return;
    try {
      var a = audio(), t = a.currentTime;
      var buf = a.createBuffer(1, a.sampleRate * 0.18, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length) * 0.5;
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = "highpass"; f.frequency.value = 2000; g.gain.value = 0.35;
      s.buffer = buf; s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
    } catch (e) {}
  }
  // 答對／答錯的提示音
  function sfxTone(ok) {
    if (!soundOn) return;
    try {
      var a = audio(), t = a.currentTime;
      var notes = ok ? [660, 880] : [220, 180];
      $.each(notes, function (i, f) {
        var o = a.createOscillator(), g = a.createGain();
        o.type = ok ? "triangle" : "square"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.15, t + i * 0.1 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + 0.12);
        o.connect(g); g.connect(a.destination); o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.14);
      });
    } catch (e) {}
  }

  // ---- 語音（Web Speech API：瀏覽器內建的中文語音唱票）----
  var zhVoice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var vs = speechSynthesis.getVoices();
    zhVoice = vs.filter(function (v) { return /zh[-_]TW/i.test(v.lang); })[0] ||
              vs.filter(function (v) { return /^zh/i.test(v.lang); })[0] || null;
  }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text) {
    if (!soundOn || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-TW"; u.rate = 1.05;
    if (zhVoice) u.voice = zhVoice;
    speechSynthesis.speak(u);
  }

  // 音效開關
  $("#soundBtn").on("click", function () {
    soundOn = !soundOn;
    $(this).text(soundOn ? "🔊 聲音：開" : "🔇 聲音：關").attr("aria-pressed", soundOn);
    if (!soundOn && "speechSynthesis" in window) speechSynthesis.cancel();
  });

  // ---- 閱讀進度條 ----
  $(window).on("scroll resize", function () {
    var h = $(document).height() - $(window).height();
    $("#progress").css("width", (h > 0 ? $(window).scrollTop() / h * 100 : 0) + "%");
  });

  // ---- 第一章：數字滑到才跳動 ----
  var counted = false;
  var countIO = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !counted) {
      counted = true;
      $(".num").each(function () {
        var $n = $(this);
        $({ v: 0 }).animate({ v: $n.data("to") }, {
          duration: 1800, easing: "swing",
          step: function (now) { $n.text(Math.round(now).toLocaleString("zh-TW")); },
          complete: function () { $n.text(Number($n.data("to")).toLocaleString("zh-TW")); }
        });
      });
    }
  }, { threshold: 0.3 });
  countIO.observe(document.querySelector(".stats"));

  /* =====================================================
     3. 第二章：查你的票
     ===================================================== */
  var pickedPlace = "";
  $("#places button").on("click", function () {
    $("#places button").removeClass("on");
    $(this).addClass("on");
    pickedPlace = $(this).data("place");
  });
  $("#idents button").on("click", function () {
    $("#idents button").removeClass("on");
    $(this).addClass("on");
    state.ident = $(this).data("ident");
  });

  $("#checkBtn").on("click", function () {
    var birth = $("#birth").val();           // 格式 "2005-05-01"
    if (!birth) { showResult("<p>請先輸入生日。</p>"); return; }
    if (!pickedPlace) { showResult("<p>請選一個戶籍地區。</p>"); return; }

    state.place = pickedPlace;
    state.demo = false;
    // 日期字串格式相同，可以直接比大小
    state.canElect = birth <= "2006-11-28";  // 投票日滿 20 歲
    state.canRef = birth <= "2008-11-28";    // 投票日滿 18 歲
    refreshAll();
    sfxPaper();

    var n = state.ballots.length, html = "";
    if (state.canElect) {
      html += '<div class="big">你可以領 <span class="red">' + n + '</span> 張票</div>';
      html += '<p>選舉票 ' + (n - 1) + ' 張＋公投票 1 張。（選舉票還需要在選區繼續居住滿 4 個月）</p>';
      if (state.ident !== "none") {
        html += '<p class="small soft">有原住民身分的選舉人，議員票改投「' + (state.ident === "plain" ? "平地" : "山地") +
          '原住民」議員選區，所以張數一樣、只是換一張。鄉鎮市民代表、區民代表也可能另有原住民名額，實際以選舉人名冊為準。</p>';
      }
    } else if (state.canRef) {
      html += '<div class="big">你<span class="red">只能領 1 張</span>：公投票</div>';
      html += '<p>你已滿 18 歲、未滿 20 歲。《公民投票法》規定 18 歲就能投公投，但地方選舉的投票年齡仍是 20 歲。全台有 <b>40 萬 2980 位</b>跟你一樣的 18、19 歲投票權人。</p>';
      html += '<p class="small soft">2022 年「18 歲公民權」修憲案公投，同意票未達門檻，所以選舉年齡維持 20 歲。</p>';
    } else {
      html += '<div class="big">這次你還<span class="red">不能投票</span></div>';
      html += '<p>要在 2008/11/28 以前出生才能投公投。接下來的章節會用「體驗模式」，讓你拿著大人的票走一次。</p>';
    }
    html += '<div class="ballot-stack">' + stackHTML(state.ballots) + '</div>';
    html += '<p class="small" style="margin-top:14px">↓ 接下來每一章都會用<b>你的這疊票</b>。</p>';
    showResult(html);
  });
  function showResult(html) { $("#result").html(html).slideDown(300); }

  /* =====================================================
     4. 第三章：街道——這件事歸誰管
        ① 點了街道會動、有聲音
        ② 你的票飛到那個東西上
        ③ 集滿 7 個「巡」章，解鎖巡察員
        ④ 「如果沒有人管」投票率拉桿
     ===================================================== */
  function streetInfo(k, place) {
    var isCounty = (place === "county" || place === "mtn");
    var office = place === "mtn" ? "區公所" : "鄉（鎮、市）公所";
    switch (k) {
      case "council": return {
        t: "議會", main: isCounty ? ["council", "rep"] : ["council"], sub: [],
        p: "議員在議會審查縣市政府的預算、質詢首長、通過自治條例。" +
           (isCounty ? "你的戶籍地另外還有「代表會」，由代表審查" + office + "的預算。" : "市長想做的事，沒有議會通過預算就做不成。")
      };
      case "school": return {
        t: "國小、國中", main: ["head"], sub: ["council"],
        p: "公立國中小歸縣市政府（教育局處）管：校舍修繕、營養午餐補助、課後照顧……預算由首長編列，議會審查。"
      };
      case "light": return isCounty ? {
        t: "路燈", main: ["township"], sub: ["rep", "village"],
        p: "在縣裡，巷弄路燈多半由" + office + "設置與維護，預算由代表會審查。燈壞了，可以請村里長幫忙通報。"
      } : {
        t: "路燈", main: ["head"], sub: ["council", "village"],
        p: "在直轄市和省轄市，路燈由市政府的工務單位維護。燈壞了，可以直接打市民專線，或請里長幫忙通報。"
      };
      case "li": return {
        t: "里辦公處", main: ["village"], sub: [],
        p: "這是里長（或村長）的據點：受理里民反映、辦社區活動、協助通報坑洞與髒亂，還有你常聽到的「里民廣播」。他是離你最近的民選公職。"
      };
      case "park": return isCounty ? {
        t: "公園", main: ["head", "township"], sub: ["council", "rep"],
        p: "縣內的公園依規模不同，可能由縣政府或" + office + "管理，所以兩邊的預算都可能有關。"
      } : {
        t: "公園", main: ["head"], sub: ["council"],
        p: "市區公園通常由市政府的公園管理單位規劃和維護，預算要經過議會審查。"
      };
      case "bus": return {
        t: "市區公車", main: ["head"], sub: ["council"],
        p: "公車路線、票價補貼、站牌設置，由縣市政府的交通單位規劃。首長決定政策方向，議會審查補貼預算。"
      };
      case "garbage": return isCounty ? {
        t: "垃圾車", main: ["township"], sub: ["head", "rep"],
        p: "多數縣的垃圾是由各" + office + "的清潔隊收運，縣政府環保局負責統籌與後端處理。聽到〈給愛麗絲〉就要出門倒垃圾了！"
      } : {
        t: "垃圾車", main: ["head"], sub: ["council"],
        p: "直轄市和省轄市的垃圾車屬於市政府環保局的清潔隊。收運時間、資源回收政策，都是市府的工作。聽到〈給愛麗絲〉就要出門倒垃圾了！"
      };
    }
  }

  /* ---------- ① 街道音效（全部由 Web Audio 即時合成） ---------- */
  // 播一個音：頻率、開始時間（秒，從現在算）、長度、波形、音量
  function tone(freq, at, dur, type, vol) {
    try {
      var a = audio(), t = a.currentTime + at;
      var o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) {}
  }
  // 垃圾車：〈給愛麗絲〉開頭（貝多芬，公有領域）
  function sfxFurElise() {
    if (!soundOn) return;
    var E5 = 659.25, Ds5 = 622.25, B4 = 493.88, D5 = 587.33, C5 = 523.25, A4 = 440, C4 = 261.63, E4 = 329.63;
    var seq = [[E5, .2], [Ds5, .2], [E5, .2], [Ds5, .2], [E5, .2], [B4, .2], [D5, .2], [C5, .2], [A4, .5], [C4, .2], [E4, .2], [A4, .2], [B4, .55]];
    var t = 0;
    $.each(seq, function (i, n) { tone(n[0], t, n[1] * 1.3, "triangle", 0.14); tone(n[0] * 2, t, n[1], "sine", 0.03); t += n[1]; });
  }
  // 學校鐘聲（西敏寺鐘聲前兩句）
  function sfxChime() {
    if (!soundOn) return;
    var seq = [329.63, 261.63, 293.66, 196.00, 196.00, 293.66, 329.63, 261.63];
    $.each(seq, function (i, f) { tone(f, i * 0.5, 1.4, "sine", 0.16); tone(f * 2.01, i * 0.5, 0.8, "sine", 0.04); });
  }
  // 路燈：「叮」
  function sfxDing() { if (soundOn) { tone(1318.5, 0, 0.6, "sine", 0.12); tone(1975.5, 0.02, 0.4, "sine", 0.05); } }
  // 里辦公處：廣播前的「叮咚」
  function sfxDingDong() { if (soundOn) { tone(659.25, 0, 0.7, "sine", 0.16); tone(523.25, 0.35, 0.9, "sine", 0.16); } }
  // 公車：「嗶」一聲刷卡＋引擎聲
  function sfxBus() {
    if (!soundOn) return;
    tone(1000, 0, 0.12, "square", 0.05);
    try {
      var a = audio(), t = a.currentTime + 0.15;
      var o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(45, t); o.frequency.linearRampToValueAtTime(85, t + 1.2);
      f.type = "lowpass"; f.frequency.value = 320;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(f); f.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1.7);
    } catch (e) {}
  }
  // 公園：鳥叫
  function sfxBirds() {
    if (!soundOn) return;
    try {
      var a = audio();
      $.each([0, 0.18, 0.5, 0.64, 0.78], function (i, at) {
        var t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
        o.frequency.setValueAtTime(2600, t); o.frequency.exponentialRampToValueAtTime(4200, t + 0.08);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.12);
      });
    } catch (e) {}
  }

  /* ---------- ① 街道動畫 ---------- */
  var streetSvg = document.getElementById("streetSvg");
  var nightTimer = null;
  // 重新播放動畫：先拿掉 class，強迫瀏覽器重算，再加回去
  function replay(el, cls) {
    cls = cls || "go";
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }
  var spotFx = {
    council: function () { replay(document.getElementById("councilStamp")); sfxStamp(); setTimeout(sfxStamp, 260); },
    school:  function () { replay(document.getElementById("flag")); sfxChime(); },
    light:   function () {
      streetSvg.classList.add("night"); sfxDing();
      clearTimeout(nightTimer);
      nightTimer = setTimeout(function () { streetSvg.classList.remove("night"); }, 3600);
    },
    li:      function () {
      replay(document.getElementById("mega")); sfxDingDong();
      setTimeout(function () { speak("各位里民報告，各位里民報告。明天上午九點到下午五點停水，請大家提早儲水。"); }, 900);
    },
    park:    function (spot) { replay(spot); sfxBirds(); },
    bus:     function () { replay(document.getElementById("busShape")); sfxBus(); },
    garbage: function () { replay(document.getElementById("truckShape")); sfxFurElise(); }
  };

  /* ---------- ② 選票飛過去＋紅色虛線 ---------- */
  var linkTimer = null;
  var SVGNS = "http://www.w3.org/2000/svg";
  function flyBallots(roles, ring) {
    var wrap = document.getElementById("streetWrap");
    var layer = document.getElementById("linkLayer");
    var W = wrap.getBoundingClientRect(), R = ring.getBoundingClientRect();
    var tx = R.left - W.left + R.width / 2, ty = R.top - W.top + R.height / 2;
    layer.innerHTML = "";
    $("#streetWrap > .flyer").remove();
    $("#streetStack .mini-ballot").filter(function () {
      return roles.indexOf($(this).data("role")) > -1;
    }).each(function (i) {
      var A = this.getBoundingClientRect();
      var ax = A.left - W.left, ay = A.top - W.top;
      // 虛線：從票的中心連到街上的那個東西
      var line = document.createElementNS(SVGNS, "line");
      line.setAttribute("x1", ax + A.width / 2); line.setAttribute("y1", ay + A.height / 2);
      line.setAttribute("x2", tx); line.setAttribute("y2", ty);
      var dot = document.createElementNS(SVGNS, "circle");
      dot.setAttribute("cx", tx); dot.setAttribute("cy", ty); dot.setAttribute("r", 5);
      layer.appendChild(line); layer.appendChild(dot);
      // 複製一張票，讓它飛過去
      var $f = $(this).clone().removeClass("lit lit2").addClass("flyer")
        .css({ left: ax, top: ay, width: A.width, height: A.height, minHeight: 0, margin: 0 })
        .appendTo(wrap);
      $f.delay(i * 140).animate({ left: tx - 14, top: ty - 18, width: 28, height: 36 }, 650, "swing", function () {
        sfxPaper();
        $f.fadeOut(250, function () { $f.remove(); });
      });
    });
    clearTimeout(linkTimer);
    linkTimer = setTimeout(function () { layer.innerHTML = ""; }, 3400);
  }

  /* ---------- ③ 蓋「巡」章、集滿解鎖 ---------- */
  var seen = {};
  var unlocked = false;
  function addSeal(spot) {
    var k = spot.getAttribute("data-k");
    if (document.getElementById("seal-" + k)) return;
    var ring = spot.querySelector(".ring");
    var cx = +ring.getAttribute("cx"), cy = +ring.getAttribute("cy");
    var g = document.createElementNS(SVGNS, "g");
    g.setAttribute("id", "seal-" + k);
    g.setAttribute("class", "seal");
    g.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="15" fill="#fffdf8" stroke="#c4161c" stroke-width="3"/>' +
      '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="14" font-weight="900" fill="#c4161c">巡</text>';
    document.getElementById("seals").appendChild(g);
  }
  function showDecay() {
    $("#skipDecay").hide();
    $("#decay").slideDown(350, function () {
      // 出現後自動捲到這一區
      $("html, body").animate({ scrollTop: $("#decay").offset().top - 60 }, 700);
    });
  }
  $("#skipDecay").on("click", showDecay);

  function showSpot($spot) {
    var spot = $spot[0];
    var k = $spot.data("k");
    var info = streetInfo(k, state.place);
    var firstTime = !seen[k];
    $spot.addClass("seen");
    seen[k] = true;

    // ① 動畫與聲音
    spotFx[k](spot);

    // 文字說明
    var tags = $.map(info.main, function (r) { return '<span class="tag">主要：' + roleShort[r] + '</span>'; }).join("") +
               $.map(info.sub, function (r) { return '<span class="tag sub">相關：' + roleShort[r] + '</span>'; }).join("");
    $("#who h3").first().text(info.t);
    $("#who > p.soft").html(tags + '<br>' + info.p);

    // 對應的票跳起來
    $("#streetStack .mini-ballot").removeClass("lit lit2").each(function () {
      var r = $(this).data("role");
      if (info.main.indexOf(r) > -1) $(this).addClass("lit");
      else if (info.sub.indexOf(r) > -1) $(this).addClass("lit2");
    });

    // ② 票飛過去
    flyBallots(info.main, spot.querySelector(".ring"));

    // ③ 蓋章、計數
    if (firstTime) setTimeout(function () { addSeal(spot); sfxStamp(); }, 700);
    var n = Object.keys(seen).length;
    $("#found").text("已巡 " + n + " / 7" + (n === 7 ? "　✔ 全部巡完！" : " ‧ 集滿 7 個章，解鎖最後一關"));
    if (n === 7 && !unlocked) {
      unlocked = true;
      setTimeout(function () {
        $("#patrol").addClass("show");
        sfxStamp(); setTimeout(function () { sfxTone(true); }, 150);
        setTimeout(function () { $("#patrol").fadeOut(400, function () { $(this).removeClass("show").css("display", ""); }); }, 2600);
        showDecay();
      }, 1100);
    }
  }
  $(".spot").on("click", function () { showSpot($(this)); });
  $(".spot").on("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showSpot($(this)); }
  });

  /* ---------- ④ 如果沒有人管：投票率拉桿 ---------- */
  // 兩個顏色之間取中間色（t = 0～1）
  function mixColor(c1, c2, t) {
    var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
    var g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
    var bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  var decayMsgs = [
    [80, "大家都有投票：路燈亮著，垃圾車準時來。"],
    [55, "有人開始覺得「投不投都一樣」……路燈閃了，垃圾車也遲到了。"],
    [30, "只剩少數人投票。誰來管這條街、錢花在哪裡，由他們決定。"],
    [1,  "幾乎沒有人投票。這條街上的事，沒有人替你說話。"]
  ];
  function applyDecay(v) {
    var d = 1 - v / 100;   // 0 = 一切正常，1 = 完全沒人管
    $("#decayVal").text(v + "%");
    $("#sky").attr("fill", mixColor("#dfe8ee", "#8e8a7e", d));
    $("#grime").attr("opacity", (d * 0.28).toFixed(3));
    $("#trash .bag, #waiting .wp").each(function () { $(this).toggleClass("on", d >= +$(this).attr("data-t")); });
    $("#flies").toggleClass("on", d >= 0.6);
    streetSvg.classList.toggle("broken", d >= 0.25);
    $("#busShape").toggleClass("gone", d >= 0.5);
    $("#flag").toggleClass("down", d >= 0.7);
    $(".leafy").each(function () { $(this).attr("fill", mixColor($(this).attr("data-c"), "#a08a4a", Math.min(1, d * 1.3))); });
    var msg = "沒有人去投票，包括你。";
    for (var i = 0; i < decayMsgs.length; i++) { if (v >= decayMsgs[i][0]) { msg = decayMsgs[i][1]; break; } }
    $("#decayMsg").text(msg);
    $("#decayQuote").toggleClass("hit", v === 0);   // 拉到 0% 時，結語反白強調
    // 鄰里狀況兩格圖：依投票率切換等級，並換上對應的說明文字
    var lv = v >= 80 ? 4 : v >= 55 ? 3 : v >= 30 ? 2 : 1;
    var key = { 4: "g", 3: "n", 2: "b", 1: "w" }[lv];
    $("#vigs").removeClass("L1 L2 L3 L4").addClass("L" + lv);
    $("#vigs .vt").each(function () { $(this).text($(this).attr("data-" + key)); });
  }
  var lastDecayV = 100;
  $("#decayRange").on("input", function () {
    var v = Number($(this).val());
    applyDecay(v);
    if (v === 0 && lastDecayV !== 0) sfxTone(false);
    lastDecayV = v;
  });
  applyDecay(100);   // 一開始先把街道與兩格圖設成「良好」

  /* =====================================================
     5. 第四章：出門檢查包
     ===================================================== */
  var itemInfo = {
    id:     ["ok", "✔ <b>一定要帶。</b>領票時必須出示<b>國民身分證</b>。"],
    seal:   ["ok", "○ <b>可以帶。</b>印章是在選舉人名冊上蓋章領票用的；忘了帶，也可以簽名或按指印。"],
    notice: ["ok", "○ <b>建議帶。</b>上面有你的投票所地址。沒收到或弄丟也能投，只要你在選舉人名冊上。"],
    health: ["no", "✘ <b>不能代替身分證。</b>健保卡、駕照、護照都不行，一定要國民身分證。"],
    phone:  ["no", "✘ <b>要關機。</b>手機和攝影器材要關機才能帶進投票所，圈票時<b>不可以拍照</b>，拍下選票內容可能觸法。"],
    myseal: ["no", "✘ <b>不行！</b>只能用投票所提供的圈選章。用自己的章圈，這張票會變成<b>廢票</b>（第六章會再考你一次）。"]
  };
  $("#items .item").on("click", function () {
    var info = itemInfo[$(this).data("key")];
    $(this).removeClass("ok no").addClass(info[0]);
    $("#feedback").html(info[1]).hide().fadeIn(220);
    info[0] === "ok" ? sfxTone(true) : sfxTone(false);
  });

  /* =====================================================
     6. 第五章：捲動敘事（scrollytelling）
     用 IntersectionObserver 偵測哪一張文字卡片在畫面中間，
     再把 s1～s8 的 class 加到 SVG 上，CSS 就會切換圖的狀態。
     ===================================================== */
  var journey = document.getElementById("journey");
  var lastStep = 0;
  function setJourney(step) {
    var cls = [];
    for (var i = 1; i <= step; i++) cls.push("s" + i);
    journey.setAttribute("class", cls.join(" "));
    if (step > lastStep) {                                   // 往下捲才播聲音
      if (step === 1) setTimeout(sfxStamp, 500);               // 在名冊上蓋章
      if (step === 2) setTimeout(sfxPaper, 300);               // 領票
      if (step === 4) setTimeout(sfxStamp, 350);               // 圈選
      if (step === 5) setTimeout(sfxPaper, 200);               // 摺票
      if (step === 6) setTimeout(sfxPaper, 1100);              // 投進票匭
      if (step === 7) setTimeout(sfxChime, 600);               // 16:00 鐘響
      if (step === 8) setTimeout(function () { speak("一號，一票"); }, 600);
    }
    lastStep = step;
  }
  var stepIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        $(".step").removeClass("active");
        $(en.target).addClass("active");
        setJourney(Number($(en.target).data("step")));
      }
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  $(".step").each(function () { stepIO.observe(this); });

  /* ---- 主角「你」跟著捲動走路 ----
     每一步主角要站的位置：[x, 腳的 y, 大小]（第 0 個是入口） */
  var youPos = [
    [34, 440, 1],     // 0 入口
    [150, 440, 1],    // 1 查驗桌
    [298, 440, 1],    // 2 領票桌
    [428, 392, .9],   // 3 走進布簾
    [428, 392, .9],   // 4 圈選
    [428, 392, .9],   // 5 摺票
    [520, 440, 1],    // 6 票匭前
    [720, 440, 1],    // 7 從出口離開
    [505, 446, 1.04]  // 8 回來旁觀開票
  ];
  var youEl = document.getElementById("you");
  var youBody = document.getElementById("youBody");
  var stepEls = $(".scrolly-steps .step").toArray();
  var youX = youPos[0][0], walkTimer = null, ticking = false;
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function updateYou() {
    ticking = false;
    var mid = window.innerHeight / 2;
    var c = stepEls.map(function (el) { var r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    var gap = c[1] - c[0];
    // 算出現在捲到第幾步（可以是小數，例如 2.4）
    var p;
    if (mid < c[0]) p = Math.max(0, 1 - (c[0] - mid) / gap);
    else if (mid >= c[c.length - 1]) p = c.length;
    else {
      for (var i = 0; i < c.length - 1; i++) {
        if (mid >= c[i] && mid < c[i + 1]) { p = i + 1 + (mid - c[i]) / (c[i + 1] - c[i]); break; }
      }
    }
    // 卡片剛到中間時先停在原地，之後才開始走（比較像真的在做那件事）
    var k = Math.floor(p), f = p - k;
    var t = ease(Math.min(1, Math.max(0, (f - 0.3) / 0.5)));
    var A = youPos[Math.min(k, 8)], B = youPos[Math.min(k + 1, 8)];
    var x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, s = A[2] + (B[2] - A[2]) * t;
    youEl.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + s.toFixed(3) + ")");
    var dx = x - youX;
    if (Math.abs(dx) > 0.4) {
      youEl.classList.add("walking");
      youBody.setAttribute("transform", dx < 0 ? "scale(-1 1)" : "");   // 往左走就轉身
      clearTimeout(walkTimer);
      walkTimer = setTimeout(function () { youEl.classList.remove("walking"); }, 200);
    }
    youX = x;
  }
  $(window).on("scroll resize", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateYou); }
  });
  updateYou();

  /* =====================================================
     7. 章節大標題卡：捲到時章號像印章蓋下來，標題逐字浮現
     ===================================================== */
  $(".ch-title").each(function () {
    // 標題裡的 <br> 保留成換行，其餘每個字包成一個 span，讓它們一個一個浮現
    var lines = $(this).html().split(/<br\s*\/?>/i), i = 0;
    $(this).attr("aria-label", $(this).text()).html($.map(lines, function (line) {
      return $.map(Array.from($("<div>").html(line).text()), function (ch) {
        return '<span class="ch" aria-hidden="true" style="--i:' + (i++) + '">' + (ch === " " ? "&nbsp;" : ch) + '</span>';
      }).join("");
    }).join("<br>"));
  });
  var cardIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting && !en.target.classList.contains("in")) {
        en.target.classList.add("in");
        setTimeout(sfxStamp, 550);          // 章號蓋下去的那一刻
      }
    });
  }, { threshold: 0.45 });
  $(".ch-card").each(function () { cardIO.observe(this); });

  /* ---- 標題卡下方的內容：一開始變暗、模糊，
     等讀者把標題卡往上捲到約半個畫面，才慢慢顯現 ---- */
  var veilGroups = $(".ch-card").map(function () {
    var $c = $(this);
    var els = $c.nextAll().add($c.parent().is(".inner") ? $c.parent().nextAll() : $());
    els.addClass("veil");
    return { card: this, els: els.toArray() };
  }).get();
  // 最後的 AI 使用聲明：不跳轉，模糊程度完全跟著捲動。
  // 黑色區塊頂端過了畫面一半才開始變清楚；越下面的文字越模糊（由上往下的模糊漸層），
  // 黑色區塊捲到滿版時全部清楚。還沒滿版前，區塊裡面的文字不能自己捲動。
  var aiEl = document.getElementById("ai");
  var aiParts = $("#ai .inner > :not(.ai-grid):not(ul), #ai .ai-grid h3, #ai .ai-grid li, #ai .sources li").addClass("veil").toArray();
  function updateAiVeil() {
    if (!aiEl) return;
    var vh = window.innerHeight, fr = aiEl.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (vh * 0.5 - fr.top) / (vh * 0.5)));   // 0 = 頂端在畫面中線，1 = 滿版
    aiEl.classList.toggle("locked", fr.top > 1);                          // 滿版前鎖住內部捲動
    aiParts.forEach(function (el) {
      var f = Math.min(1, Math.max(0, (el.getBoundingClientRect().top - fr.top) / fr.height)); // 在區塊裡的位置：0 上、1 下
      var r = Math.min(1, Math.max(0, (p - f * 0.6) / 0.4));               // 上面的先清楚，下面的後清楚
      if (r >= 1) { el.style.filter = ""; el.style.opacity = ""; return; }
      el.style.filter = "blur(" + ((1 - r) * 8).toFixed(1) + "px)";
      el.style.opacity = (0.3 + 0.7 * r).toFixed(2);
    });
  }
  function updateVeils() {
    var vh = window.innerHeight;
    veilGroups.forEach(function (g) {
      var top = g.card.getBoundingClientRect().top;
      // 標題卡往上捲了多少（0 = 剛在頂端，1 = 捲上去半個畫面）
      var r = Math.min(1, Math.max(0, (60 - top) / (vh * 0.5)));
      g.els.forEach(function (el) {
        if (r >= 1) { el.style.filter = ""; el.style.opacity = ""; el.classList.add("shown"); return; }
        el.classList.remove("shown");
        el.style.filter = "blur(" + ((1 - r) * 8).toFixed(1) + "px) brightness(" + (0.35 + 0.65 * r).toFixed(2) + ")";
        el.style.opacity = (0.35 + 0.65 * r).toFixed(2);
      });
    });
  }
  var veilTick = false;
  $(window).on("scroll resize", function () {
    if (!veilTick) { veilTick = true; requestAnimationFrame(function () { veilTick = false; updateVeils(); updateAiVeil(); }); }
  });
  updateVeils();
  updateAiVeil();

  /* ---- 往下捲到新的一章時，先「卡」在標題卡那一頁 ----
     標題卡從畫面下方冒出來時，自動對齊到畫面頂端，並暫停捲動一下，
     讓章號蓋章、標題浮現的動畫播完，之後才恢復正常捲動（下方內容再慢慢從模糊變清楚）。 */
  var TOPBAR = 50;            // 上方固定工具列的高度
  var HOLD_MS = 1000;         // 停在標題卡的時間（毫秒）
  var snapLock = false, lastY = window.scrollY;
  var snapped = [];           // 這一輪已經卡過的標題卡
  var guardUntil = 0;         // 停頓結束後，吸收觸控板殘留的慣性捲動
  function blockScroll(e) {
    var now = Date.now();
    if (snapLock) { e.preventDefault(); return; }
    // 停頓剛結束的一小段時間（固定 0.25 秒）吸收殘留慣性；時間一到就完全恢復，不會越吸越久
    if (e.type === "wheel" && now < guardUntil) e.preventDefault();
  }
  window.addEventListener("wheel", blockScroll, { passive: false });
  window.addEventListener("touchmove", blockScroll, { passive: false });
  window.addEventListener("keydown", function (e) {
    if (snapLock && ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Spacebar", "End", "Home"].indexOf(e.key) > -1) e.preventDefault();
  });
  var snappedUp = [];         // 往上捲時已經卡過的標題卡
  // 算出要捲到哪裡，讓標題卡剛好在「工具列以下的畫面」正中間
  function cardTarget(card) {
    var r = card.getBoundingClientRect();
    var area = window.innerHeight - TOPBAR;
    return window.scrollY + r.top - (TOPBAR + (area - r.height) / 2);
  }
  // 自己控制的捲動動畫：每一格都重新算目標位置，一次就滑到正中間，不會跳第二次
  var SNAP_MS = 600;
  function snapTo(card) {
    snapLock = true;
    var html = document.documentElement;
    html.style.scrollBehavior = "auto";            // 暫時關掉 CSS 的平滑捲動，避免和動畫打架
    // 暫時鎖住頁面本身的捲動：快速滑動時殘留的慣性會被直接中斷，
    // 不會和下面的跳轉動畫互相拉扯（那就是畫面上下震動的原因）
    html.classList.add("snap-locked");
    var startY = window.scrollY, t0 = performance.now();
    function frame(now) {
      var k = Math.min(1, (now - t0) / SNAP_MS);
      var e = 1 - Math.pow(1 - k, 3);               // 先快後慢
      var target = cardTarget(card);                // 每一格重新計算，最後一格一定剛好對準
      window.scrollTo(0, startY + (target - startY) * e);
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setTimeout(function () {
      html.classList.remove("snap-locked");
      html.style.scrollBehavior = "";
      snapLock = false;
      guardUntil = Date.now() + 250;
      lastY = window.scrollY;
    }, Math.max(HOLD_MS, SNAP_MS + 100));
  }
  $(window).on("scroll", function () {
    var y = window.scrollY, down = y > lastY, up = y < lastY;
    lastY = y;
    if (snapLock) return;
    var vh = window.innerHeight;
    $(".ch-card").each(function (i) {
      var r = this.getBoundingClientRect();
      // 重設：標題卡完全跑到畫面下方 → 下次往下捲可以再卡；完全跑到上方 → 下次往上捲可以再卡
      if (r.top > vh) snapped[i] = false;
      if (r.bottom < 0) snappedUp[i] = false;
      // 往下捲：標題卡從畫面下方冒出來 → 卡住
      if (down && !snapped[i] && r.top < vh * 0.85 && r.top > TOPBAR + 8) {
        snapped[i] = true; snappedUp[i] = true;
        snapTo(this);
        return false;
      }
      // 往上捲：標題卡從畫面上方冒出來 → 也卡住
      if (up && !snappedUp[i] && r.top < TOPBAR - 8 && r.bottom > vh * 0.15) {
        snappedUp[i] = true; snapped[i] = true;
        snapTo(this);
        return false;
      }
    });
  });

  /* =====================================================
     8. 第六章：有效票還是廢票？
     ===================================================== */
  // 畫一張 240×300 的示意選票。stamps：圈選章的位置；extra：額外的 SVG（字、指印……）
  // 三列中心：y = 89、167、245；圈選欄中心 x = 190
  function quizBallotSVG(q) {
    var s = '<svg viewBox="0 0 240 300" role="img" aria-label="示意選票">';
    if (q.torn) {
      s += '<path d="M10 10 H230 V230 L205 245 L215 262 L195 275 L210 290 H10 Z" fill="#fffdf8" stroke="#1f1c18" stroke-width="2"/>';
    } else {
      s += '<rect x="10" y="10" width="220" height="280" fill="#fffdf8" stroke="#1f1c18" stroke-width="2"/>';
    }
    s += '<text x="120" y="38" text-anchor="middle" font-size="15" font-weight="900" fill="#1f1c18">示意選票</text>';
    s += '<g stroke="#1f1c18" stroke-width="1.5" fill="none"><rect x="20" y="50" width="200" height="78"/><rect x="20" y="128" width="200" height="78"/><rect x="20" y="206" width="200" height="78"/><path d="M60 50V284M160 50V284"/></g>';
    s += '<g font-size="22" font-weight="900" fill="#1f1c18" text-anchor="middle">';
    $.each(["甲", "乙", "丙"], function (i, n) {
      s += '<text x="40" y="' + (97 + i * 78) + '">' + (i + 1) + '</text><text x="110" y="' + (97 + i * 78) + '">' + n + '</text>';
    });
    s += '</g>';
    $.each(q.stamps || [], function (i, p) {
      s += '<g><circle cx="' + p[0] + '" cy="' + p[1] + '" r="22" fill="none" stroke="#c4161c" stroke-width="3.5"/>' +
           '<text x="' + p[0] + '" y="' + (p[1] + 7) + '" text-anchor="middle" font-size="19" font-weight="900" fill="#c4161c">選</text></g>';
    });
    s += (q.extra || "") + '</svg>';
    return s;
  }

  var quizData = [
    { stamps: [[190, 89]], valid: true,
      why: "圈在甲那一格裡，清清楚楚。這是最標準的有效票。" },
    { stamps: [[190, 89], [190, 245]], valid: false,
      why: "同一張票圈了兩個人，無法判斷要投給誰。", law: "第 64 條第 1 項第 1 款：圈選二人以上。" },
    { stamps: [[190, 245]], valid: true,
      extra: '<path d="M150 58 q12 -6 20 2 q6 8 -4 12 q-10 4 -16 -2 q-5 -6 0 -12z" fill="#c4161c" opacity=".28"/>',
      why: "上面沾到一小塊印泥，但那不是指印，也不影響辨認圈的是丙。中選會曾說明：單純印泥沾染、不是客觀可辨識的指印，應認定有效。" },
    { valid: false,
      extra: '<rect x="172" y="146" width="36" height="36" fill="none" stroke="#c4161c" stroke-width="3"/><text x="190" y="173" text-anchor="middle" font-size="22" font-weight="900" fill="#c4161c">王</text>',
      why: "用的是自己的私章，不是投票所的圈選章。", law: "第 64 條第 1 項第 5 款（蓋章）、第 9 款：不用選舉委員會製備之圈選工具。" },
    { stamps: [[222, 167]], valid: true,
      why: "章壓到了格線和票的邊緣，但整個章都在乙這一列，看得出圈的是誰。中選會圖例：圈印蓋在欄格線上，只要能辨別，仍算有效。" },
    { stamps: [[190, 89]], valid: false,
      extra: '<text x="110" y="122" text-anchor="middle" font-size="18" fill="#23408e" font-family="cursive" transform="rotate(-6 110 122)">加油！</text>',
      why: "圈得很清楚，可是旁邊多寫了字。", law: "第 64 條第 1 項第 5 款：加入任何文字或符號。" },
    { valid: false,
      why: "完全沒有圈。空白票不會算給任何人。", law: "第 64 條第 1 項第 8 款：不加圈完全空白。" },
    { stamps: [[190, 128]], valid: false,
      why: "章正好蓋在甲和乙中間的線上，看不出是要圈甲還是乙。", law: "第 64 條第 1 項第 3 款：所圈位置不能辨別為何人。" },
    { stamps: [[190, 167]], valid: false,
      extra: '<g fill="none" stroke="#c4161c" stroke-width="1.6" opacity=".6"><ellipse cx="88" cy="250" rx="14" ry="19"/><ellipse cx="88" cy="250" rx="10" ry="14"/><ellipse cx="88" cy="250" rx="6" ry="9"/><ellipse cx="88" cy="250" rx="2.5" ry="4"/></g>',
      why: "圈了乙，但票上多了一個清楚的指印，等於在票上做了記號。", law: "第 64 條第 1 項第 5 款：按指印。" }
  ];

  var quiz = { i: 0, score: 0, answered: false };
  function showQuiz() {
    var q = quizData[quiz.i];
    quiz.answered = false;
    $("#quizBallot").html(quizBallotSVG(q));
    $("#verdict").removeClass("show valid invalid").text("");
    $("#quizMeta").text("第 " + (quiz.i + 1) + " / " + quizData.length + " 張　‧　目前答對 " + quiz.score);
    $("#quizExplain").hide().removeClass("right wrong");
    $("#quizNext").hide();
    $("#btnValid, #btnInvalid").prop("disabled", false);
  }
  function answerQuiz(sayValid) {
    if (quiz.answered) return;
    quiz.answered = true;
    var q = quizData[quiz.i];
    var right = (sayValid === q.valid);
    if (right) quiz.score++;
    sfxStamp();
    setTimeout(function () { sfxTone(right); }, 150);
    $("#verdict").addClass("show " + (q.valid ? "valid" : "invalid")).text(q.valid ? "有效" : "無效");
    $("#quizExplain").addClass(right ? "right" : "wrong")
      .html("<b>" + (right ? "答對了！" : "差一點！") + "</b>這張是<b>" + (q.valid ? "有效票" : "廢票") + "</b>。" + q.why +
            (q.law ? '<div class="law">' + q.law + '</div>' : ""))
      .fadeIn(200);
    $("#btnValid, #btnInvalid").prop("disabled", true);
    $("#quizNext").text(quiz.i < quizData.length - 1 ? "下一張 →" : "看結果").show();
  }
  $("#btnValid").on("click", function () { answerQuiz(true); });
  $("#btnInvalid").on("click", function () { answerQuiz(false); });
  $("#quizNext").on("click", function () {
    quiz.i++;
    if (quiz.i < quizData.length) { showQuiz(); return; }
    $("#quizBox").hide();
    var s = quiz.score, n = quizData.length;
    var comment = s === n ? "全對！你可以去當開票所的工作人員了。"
      : s >= 6 ? "很不錯！記住兩個原則：只能用圈選章、票上不要多任何東西。"
      : "廢票規則比想像中細。記住：只用圈選章、只圈一個、票上不要多任何東西。";
    $("#quizEnd").html('<div class="score">' + s + ' / ' + n + '</div><h3>' + comment + '</h3>' +
      '<p style="margin:0 auto 16px">反過來看，法律採「有效推定」：章蓋歪一點、沾到一點印泥，只要看得出圈誰，通常還是有效。不用太緊張。</p>' +
      '<button id="quizAgain">再玩一次</button>').fadeIn(300);
  });
  $("#quizEnd").on("click", "#quizAgain", function () {
    quiz = { i: 0, score: 0, answered: false };
    $("#quizEnd").hide(); $("#quizBox").show(); showQuiz();
  });
  showQuiz();

  /* =====================================================
     9. 第七章：唱票、記票
     ===================================================== */
  // 示意開票順序：1、2、3 號候選人，0 = 無效票
  var callOrder = [2, 1, 2, 3, 1, 2, 0, 1, 2, 2, 3, 1, 2, 1, 3, 2, 1, 2, 3, 2];
  var numZh = { 1: "一", 2: "二", 3: "三" };
  var candName = { 1: "甲", 2: "乙", 3: "丙" };
  var cnt = { idx: -1, tally: { 0: 0, 1: 0, 2: 0, 3: 0 }, miss: 0, running: false, auto: false, timer: null, waiting: false };
  $("#countTotal").text(callOrder.length);

  // 「正」字的五筆：上橫、中豎、右短橫、左短豎、下長橫
  var zhengStrokes = ["M6 7H34", "M20 7V34", "M20 20H31", "M10 20V34", "M4 34H36"];
  function marksHTML(n) {
    var html = "", full = Math.floor(n / 5), rest = n % 5;
    for (var i = 0; i < full; i++) html += zhengSVG(5);
    if (rest) html += zhengSVG(rest);
    return html;
  }
  function zhengSVG(k) {
    var p = "";
    for (var i = 0; i < k; i++) p += '<path d="' + zhengStrokes[i] + '"/>';
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' + p + '</svg>';
  }
  function drawTally() {
    $(".tally-row").each(function () {
      var c = $(this).data("c");
      $(this).find(".marks").html(marksHTML(cnt.tally[c]));
      $(this).find(".total").text(cnt.tally[c]);
    });
    var done = cnt.tally[0] + cnt.tally[1] + cnt.tally[2] + cnt.tally[3];   // 已經記好的張數
    $("#countProgress").text(done + " / " + callOrder.length);
  }

  function callBallotSVG(c) {
    // 小張選票：被唱到的那張
    var q = c === 0 ? { stamps: [[190, 89], [190, 167]] } : { stamps: [[190, 11 + c * 78]] };
    return quizBallotSVG(q).replace('<svg ', '<svg style="max-width:150px" ');
  }

  function nextCall() {
    cnt.idx++;
    if (cnt.idx >= callOrder.length) { endCount(); return; }
    var c = callOrder[cnt.idx];
    var text = c === 0 ? "無效票，一張" : numZh[c] + "號，一票";
    $("#callBallot").html(callBallotSVG(c)).hide().fadeIn(150);
    $("#callText").text(c === 0 ? "無效票！" : c + " 號 " + candName[c] + "，一票！");
    sfxPaper();
    setTimeout(function () { speak(text); }, 120);
    cnt.waiting = true;
    drawTally();
    if (cnt.auto) cnt.timer = setTimeout(function () { record(c, true); }, 1100);
  }

  function record(c, isAuto) {
    if (!cnt.waiting) return;
    var want = callOrder[cnt.idx];
    var $row = $('.tally-row[data-c="' + c + '"]');
    if (c !== want) {                // 記錯了：搖一下，不算
      cnt.miss++;
      sfxTone(false);
      $row.removeClass("shake"); void $row[0].offsetWidth; $row.addClass("shake");
      return;
    }
    cnt.waiting = false;
    cnt.tally[c]++;
    if (!isAuto) sfxTone(true);
    $row.addClass("good"); setTimeout(function () { $row.removeClass("good"); }, 300);
    drawTally();
    cnt.timer = setTimeout(nextCall, isAuto ? 500 : 650);
  }

  $(".tally-row").on("click", function () {
    if (!cnt.running || cnt.auto) return;
    record($(this).data("c"), false);
  });

  function startCount(auto) {
    clearTimeout(cnt.timer);
    cnt = { idx: -1, tally: { 0: 0, 1: 0, 2: 0, 3: 0 }, miss: 0, running: true, auto: auto, timer: null, waiting: false };
    $("#countScore").text(auto ? "自動記票中……" : "聽到幾號，就點右邊那一列！");
    $("#countStart").text("重新開始");
    drawTally();
    nextCall();
  }
  $("#countStart").on("click", function () { startCount(false); });
  $("#countAuto").on("click", function () { startCount(true); });

  function endCount() {
    cnt.running = false; cnt.waiting = false;
    drawTally();
    var t = cnt.tally, best = 1;
    $.each([2, 3], function (i, c) { if (t[c] > t[best]) best = c; });
    $("#callText").text("開票完畢");
    $("#callBallot").empty();
    speak("開票完畢");
    var html = "結果：" + best + " 號 " + candName[best] + " " + t[best] + " 票最多（示意）。";
    if (!cnt.auto) html += cnt.miss === 0 ? "你一次都沒記錯，完美！" : "你記錯了 " + cnt.miss + " 次，已經更正。";
    html += '<br><span class="small soft">真實開票時，如果對某張票有沒有效有疑問，由投開票所主任管理員會同主任監察員當場認定。各所結果公開後，就是你在電視上看到的開票數字。</span>';
    $("#countScore").html(html);
  }
  drawTally();

  // ---- 公投門檻計算 ----
  var REF_TOTAL = 20003835;                       // 公投投票權人
  var REF_TH = Math.ceil(REF_TOTAL / 4);          // 四分之一 = 5,000,959
  function fmtWan(n) { return (n / 10000).toFixed(0) + " 萬"; }
  function updateRef() {
    var t = Number($("#turnout").val()) / 100;
    var a = Number($("#agree").val()) / 100;
    var voters = REF_TOTAL * t;
    var yes = Math.round(voters * a), no = Math.round(voters * (1 - a));
    $("#turnoutVal").text(Math.round(t * 100) + "%");
    $("#agreeVal").text(Math.round(a * 100) + "%");
    $("#barAgree").css("width", (yes / REF_TOTAL * 100) + "%");
    $("#barDis").css("width", (no / REF_TOTAL * 100) + "%");
    $("#thLine").css("left", (REF_TH / REF_TOTAL * 100) + "%");
    $("#agreeNum").text(fmtWan(yes));
    $("#disNum").text(fmtWan(no));
    var cond1 = yes > no, cond2 = yes >= REF_TH;
    var msg;
    if (cond1 && cond2) msg = "✔ 通過：同意票多於不同意，且達到 500 萬 959 票門檻。";
    else if (cond1) msg = "✘ 不通過：同意票較多，但只有 " + fmtWan(yes) + "，沒有達到門檻。";
    else if (cond2) msg = "✘ 不通過：同意票過了門檻，但不同意票比較多。";
    else msg = "✘ 不通過：同意票沒有多於不同意票，也沒有達到門檻。";
    $("#refResult").text(msg).toggleClass("pass", cond1 && cond2).toggleClass("fail", !(cond1 && cond2));
  }
  $("#turnout, #agree").on("input", updateRef);
  updateRef();

  /* =====================================================
     10. 結語：你的票
     ===================================================== */
  function renderRecap() {
    var n = state.ballots.length;
    if (!state.canRef) {
      $("#recapTitle").html('未來你會拿到的 <span class="red">' + n + '</span> 張票');
    } else if (!state.canElect) {
      $("#recapTitle").html('你手上的 <span class="red">1</span> 張票，和滿 20 歲後的 ' + placeBallots[state.place].length + ' 張');
    } else {
      $("#recapTitle").html('你手上的 <span class="red">' + n + '</span> 張票');
    }
    // 只能投公投的人，也列出未來的選舉票，讓他知道那些人管什麼
    var list = state.ballots;
    if (!state.canElect && state.canRef) {
      list = [{ name: "公投第 22 案", role: "ref", type: "ref" }].concat($.map(placeBallots[state.place], function (b) {
        return { name: ballotName(b[0], b[1]) + "（滿 20 歲）", role: b[1], type: "elect" };
      }));
    }
    $("#recap").html($.map(list, function (b) {
      return '<div class="recap-item ' + (b.type === "ref" ? "ref" : "") + '"><span class="nm">' + b.name +
        '</span><span>' + roleDesc[b.role] + '</span></div>';
    }).join(""));
  }

  // 一開始先用示範值畫一次
  refreshAll();
});
