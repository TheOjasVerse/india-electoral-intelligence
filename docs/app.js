/* India Electoral Intelligence — static GitHub edition. Client-side only, no backend. */
(function () {
  "use strict";
  var D = ELECTION_DATA;
  var fmt = function (n) { return n == null ? "—" : n.toLocaleString("en-IN"); };
  var track = function (eventName, params) {
    if (typeof window.ieiTrack === "function") window.ieiTrack(eventName, params || {});
  };
  var crore = function (n) { return (n / 1e7).toFixed(2) + " crore"; };

  /* IEI_HELPERS_START — pure helpers for global search (point 1), share
     deep links (point 2) and per-card source lines (point 9). They depend
     only on D (ELECTION_DATA) so they can be unit-tested in Node. */
  function stateSourceLine(s) {
    if (!s) return "";
    var line = "Source: ECI \u2014 " + s.name + " Legislative Assembly Election " + s.year + " Statistical Report";
    if (D.meta && D.meta.retrievedDate) line += " \u2022 Last updated: Snapshot retrieved " + D.meta.retrievedDate;
    return line;
  }
  function globalSearch(query, limit) {
    var q = (query || "").trim().toLowerCase();
    if (q.length < 2) return [];
    var max = limit || 10;
    var nameHits = [], otherHits = [];
    D.states.forEach(function (s) {
      s.constituencies.forEach(function (ac) {
        var name = (ac.name || "").toLowerCase();
        var fields = [ac.district, ac.winnerName, ac.winnerParty, ac.runnerUpName, ac.runnerUpParty];
        var other = fields.some(function (f) { return f && f.toLowerCase().indexOf(q) !== -1; });
        if (name.indexOf(q) !== -1) nameHits.push({ state: s, ac: ac });
        else if (other) otherHits.push({ state: s, ac: ac });
      });
    });
    nameHits.sort(function (a, b) {
      var an = a.ac.name.toLowerCase(), bn = b.ac.name.toLowerCase();
      var as = an.indexOf(q) === 0 ? 0 : 1, bs = bn.indexOf(q) === 0 ? 0 : 1;
      return as - bs || an.localeCompare(bn);
    });
    return nameHits.concat(otherHits).slice(0, max);
  }
  function deepLinkFor(state, ac) {
    return "?state=" + encodeURIComponent(state.code) + "&ac=" + encodeURIComponent(String(ac.acNo));
  }
  function parseDeepLink(search) {
    var params;
    try { params = new URLSearchParams(search || ""); } catch (e) { return null; }
    var st = params.get("state"), acq = params.get("ac");
    if (!st || !acq) return null;
    var state = null;
    D.states.forEach(function (x) {
      if (x.code.toLowerCase() === st.toLowerCase() || x.name.toLowerCase() === st.toLowerCase()) state = x;
    });
    if (!state) return null;
    var ac = null;
    state.constituencies.forEach(function (x) {
      if (String(x.acNo) === String(acq) || x.name.toLowerCase() === acq.toLowerCase()) ac = x;
    });
    if (!ac) return null;
    return { stateCode: state.code, acNo: ac.acNo };
  }
  /* IEI_HELPERS_END */

  /* Jump straight to one constituency: set the state selector, render the
     state, select the constituency, render its detail and scroll to it.
     Used by both the global search results and deep links (points 1 & 2). */
  function openConstituency(stateCode, acNo) {
    var s = D.states.find(function (x) { return x.code === stateCode; });
    if (!s) return false;
    var ac = s.constituencies.find(function (x) { return x.acNo === Number(acNo); });
    if (!ac) return false;
    select.value = s.code;
    renderState();
    if (typeof sirSelect !== "undefined" && sirSelect && D.sirByState[s.code]) {
      sirSelect.value = s.code;
      renderSir();
    }
    acSelect.value = String(ac.acNo);
    renderAcDetail(ac);
    var detailEl = document.getElementById("acDetail");
    if (detailEl && detailEl.scrollIntoView) detailEl.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }

  function statCard(value, label) {
    return '<div class="stat"><span class="value">' + value + '</span><span class="label">' + label + "</span></div>";
  }

  /* Header totals (from getindiaindex totals) */
  var t = D.totals;
  document.getElementById("totalsGrid").innerHTML =
    statCard(fmt(t.states), "States / UTs with assemblies") +
    statCard(fmt(t.acs), "Assembly constituencies") +
    statCard(crore(t.electors), "Electors (" + fmt(t.electors) + ")") +
    statCard(fmt(t.pollingStations), "Polling stations") +
    statCard(crore(t.votesPolled), "Votes polled");

  /* State selector — starts on a "Select a state" placeholder; nothing is
     pre-selected, so a new visitor chooses their own state first. */
  var select = document.getElementById("stateSelect");
  var statePlaceholder = document.createElement("option");
  statePlaceholder.value = "";
  statePlaceholder.textContent = "Select a state";
  select.appendChild(statePlaceholder);
  D.states.forEach(function (s) {
    var opt = document.createElement("option");
    opt.value = s.code;
    opt.textContent = s.name + " (" + s.year + ")";
    select.appendChild(opt);
  });
  select.value = "";

  var summaryEl = document.getElementById("stateSummary");
  var acPanel = document.getElementById("acPanel");
  var acBody = document.getElementById("acBody");
  var acMeta = document.getElementById("acMeta");
  var acSource = document.getElementById("acSource");
  var searchEl = document.getElementById("acSearch");
  var acSelect = document.getElementById("acSelect");
  var acDetailHeading = document.getElementById("acDetailHeading");
  var acDetailGrid = document.getElementById("acDetailGrid");
  var acBoothInfo = document.getElementById("acBoothInfo");
  var acBoothGrid = document.getElementById("acBoothGrid");
  var acBoothVotesNote = document.getElementById("acBoothVotesNote");
  var acPagePrev = document.getElementById("acPagePrev");
  var acPageNext = document.getElementById("acPageNext");
  var acPageInfo = document.getElementById("acPageInfo");
  var current = null;
  var selectedAcNo = null;
  /* Constituency table pagination: 10 rows per page. */
  var PAGE_SIZE = 10;
  var acPage = 1;
  var acFiltered = [];

  var acDetailPrompt = document.getElementById("acDetailPrompt");
  var acDetailContent = document.getElementById("acDetailContent");
  var boothPanelEl = document.getElementById("boothPanel");

  function clearState() {
    current = null;
    selectedAcNo = null;
    summaryEl.innerHTML = '<p class="panel-sub">Please select a state above to see its election summary and constituencies.</p>';
    acPanel.hidden = true;
    if (boothPanelEl) boothPanelEl.hidden = true;
    renderSources(null);
  }

  /* State-aware Sources section: always matches the state selected in the
     main filter. Before any selection it shows a prompt, not one state's
     datasets. Telangana additionally lists its full SSR/SIR source set. */
  function renderSources(s) {
    var sourcesHeading = document.getElementById("sourcesHeading");
    var sourceList = document.getElementById("sourceList");
    if (!s) {
      sourcesHeading.textContent = "Sources";
      sourceList.innerHTML = '<li>Select a state above to see the official datasets used for that state.</li>';
      return;
    }
    sourcesHeading.textContent = "Sources — " + s.name + " datasets";
    var items = [];
    items.push('<li><a href="' + s.indexUrl + '" rel="noopener">ECI — ' + s.name + " Legislative Assembly Election " + s.year +
      ' Statistical Report (index)</a> — Election Commission of India. All ' + fmt(s.acCount) +
      ' constituencies: electors, votes polled, poll %, NOTA, polling stations, and winner &amp; runner-up from the report\u2019s Detailed Results.</li>');
    if (s.code === "S29" && typeof sir !== "undefined" && sir.sources) {
      sir.sources.forEach(function (src) {
        items.push('<li><a href="' + src.url + '" rel="noopener">' + src.name + "</a> — " + src.publisher + ", " + src.publicationDate + ". " + src.scope + "</li>");
      });
    }
    var sirRec = D.sirByState[s.code];
    if (sirRec && sirRec.sources) {
      sirRec.sources.forEach(function (src) {
        items.push('<li>SIR 2026: <a href="' + src.url + '" rel="noopener">' + src.name + "</a> — " + src.scope + "</li>");
      });
    }
    items.push('<li><a href="https://voters.eci.gov.in/download-eroll?stateCode=' + s.code + '" rel="noopener">ECI Voters\u2019 Service Portal — ' +
      s.name + ' roll download</a> — official selector for booth (part) rolls for this state.</li>');
    sourceList.innerHTML = items.join("");
  }

  function renderState() {
    var s = D.states.find(function (x) { return x.code === select.value; });
    if (!s) { clearState(); return; }
    current = s;
    var detail = "Constituency-level detail for all " + s.acCount + " constituencies is included below — click a constituency row for its detail and polling-booth information.";
    summaryEl.innerHTML =
      "<h3>" + s.name + " — Legislative Assembly Election " + s.year + "</h3>" +
      '<div class="summary-grid">' +
      statCard(fmt(s.acCount), "Constituencies") +
      statCard(fmt(s.districtCount), "Districts") +
      statCard(fmt(s.totalElectors), "Electors") +
      statCard(fmt(s.votesPolled), "Votes polled") +
      statCard(s.pollPercent.toFixed(2) + "%", "Poll %") +
      statCard(fmt(s.notaVotes), "NOTA votes") +
      statCard(fmt(s.pollingStations), "Polling stations") +
      "</div>" +
      "<p>" + detail + "</p>" +
      '<p class="source-note">Source: ECI statistical report, ' + s.name + " " + s.year +
      (s.pollDateRange ? " (poll: " + s.pollDateRange + ")" : "") +
      ' — <a href="' + s.indexUrl + '" rel="noopener">official report index</a>.' +
      (D.meta && D.meta.retrievedDate ? " Last updated: Snapshot retrieved " + D.meta.retrievedDate + "." : "") +
      (s.coverageNote ? " " + s.coverageNote : "") +
      (s.pollingStationsNote ? " " + s.pollingStationsNote : "") + "</p>";

    acPanel.hidden = false;
    searchEl.value = "";
    acPage = 1; /* New state starts on page 1. */
    /* Populate the constituency selector, starting from a "Select a
       constituency" placeholder — no constituency is pre-selected. */
    acSelect.innerHTML = '<option value="">Select a constituency</option>' + s.constituencies.map(function (ac) {
      return '<option value="' + ac.acNo + '">' + ac.acNo + ". " + ac.name + " (" + ac.district + ")</option>";
    }).join("");
    selectedAcNo = null;
    acSelect.value = "";
    acDetailHeading.textContent = "Constituency detail";
    acDetailPrompt.hidden = false;
    acDetailContent.hidden = true;
    if (boothPanelEl) boothPanelEl.hidden = true;
    renderAcs("");
    renderSources(s);
    track("state_selected", { state_code: s.code, state_name: s.name, election_year: s.year });
  }

  function renderAcs(query) {
    var s = current;
    var q = query.trim().toLowerCase();
    /* Search filters the FULL constituency list first; pagination then
       applies to the filtered results. */
    acFiltered = s.constituencies.filter(function (ac) {
      return !q || ac.name.toLowerCase().indexOf(q) !== -1 || ac.district.toLowerCase().indexOf(q) !== -1;
    });
    var totalPages = Math.max(1, Math.ceil(acFiltered.length / PAGE_SIZE));
    if (acPage > totalPages) acPage = totalPages;
    if (acPage < 1) acPage = 1;
    var start = (acPage - 1) * PAGE_SIZE;
    var rows = acFiltered.slice(start, start + PAGE_SIZE);
    acBody.innerHTML = rows.map(function (ac) {
      return '<tr class="ac-row' + (ac.acNo === selectedAcNo ? " selected-row" : "") + '" data-acno="' + ac.acNo + '"><td>' + ac.acNo + "</td><td>" + ac.name + "</td><td>" + ac.district + "</td><td>" + ac.category +
        '</td><td class="num">' + fmt(ac.totalElectors) + '</td><td class="num">' + fmt(ac.votesPolled) +
        '</td><td class="num">' + ac.pollPercent.toFixed(2) + '</td><td class="num">' + fmt(ac.notaVotes) +
        '</td><td class="num">' + fmt(ac.pollingStations) + "</td><td>" + (ac.winnerParty || "—") + "</td></tr>";
    }).join("");
    acMeta.textContent = acFiltered.length === 0
      ? "No constituencies match — " + s.name + " " + s.year + "."
      : "Showing " + (start + 1) + "–" + (start + rows.length) + " of " + acFiltered.length +
        (acFiltered.length !== s.constituencies.length ? " matching" : "") + " constituencies — " +
        s.name + " " + s.year + ".";
    acPageInfo.textContent = "Page " + acPage + " of " + totalPages;
    acPagePrev.disabled = acPage <= 1;
    acPageNext.disabled = acPage >= totalPages;
    acSource.innerHTML = "Source: ECI statistical report, " + s.name + " Legislative Assembly Election " + s.year +
      ". Electors, votes polled, poll %, NOTA and winning party are from that election's official report." +
      (s.code === "S29" ? " Telangana polling-station counts are from the CEO Telangana SSR-2025 final roll (6 Jan 2025) — a separate dataset, labelled as such." : "") +
      ' Booth (part) lists and per-booth rolls are not published in aggregate form; use the official ECI roll selector for this state: <a href="https://voters.eci.gov.in/download-eroll?stateCode=' +
      s.code + '" rel="noopener">voters.eci.gov.in — ' + s.name + " roll download</a>.";
  }

  /* Constituency detail panel: district, category, electors, turnout, NOTA,
     polling stations, winning party, plus the polling-booth block. */
  function renderAcDetail(ac) {
    var s = current;
    selectedAcNo = ac.acNo;
    acDetailPrompt.hidden = true;
    acDetailContent.hidden = false;
    track("constituency_selected", {
      state_code: s.code, state_name: s.name, election_year: s.year,
      constituency_name: ac.name, ac_no: ac.acNo, district: ac.district
    });
    acDetailHeading.textContent = ac.name + " — AC " + ac.acNo + ", " + s.name + " (" + s.year + ")";
    acDetailGrid.innerHTML =
      statCard(ac.district, "District") +
      statCard(ac.category || "—", "Category") +
      statCard(fmt(ac.totalElectors), "Electors") +
      statCard(fmt(ac.votesPolled), "Votes polled") +
      statCard(ac.pollPercent.toFixed(2) + "%", "Poll %") +
      statCard(fmt(ac.notaVotes), "NOTA votes") +
      statCard(fmt(ac.pollingStations), "Polling stations") +
      statCard(ac.winnerParty || "—", "Winning party") +
      /* Winner & runner-up (ECI Detailed Results for this election) */
      statCard(ac.winnerName || "—", "Winner" + (ac.winnerParty ? " — " + ac.winnerParty : "")) +
      statCard(ac.unopposed ? "Unopposed" : fmt(ac.winnerVotes), "Winner's votes") +
      statCard(ac.runnerUpName || "—", "Runner-up" + (ac.runnerUpParty ? " — " + ac.runnerUpParty : "")) +
      statCard(ac.unopposed ? "—" : fmt(ac.runnerUpVotes), "Runner-up's votes") +
      statCard(
        ac.unopposed || ac.margin == null
          ? "Unopposed"
          : fmt(ac.margin) + " (" + (ac.votesPolled ? (ac.margin / ac.votesPolled * 100).toFixed(2) : "0.00") + "%)",
        "Victory margin");
    /* Point 9: prominent source line on the constituency detail card. */
    var acDetailSource = document.getElementById("acDetailSource");
    if (acDetailSource) {
      acDetailSource.innerHTML = stateSourceLine(s) +
        ' \u2014 <a href="' + s.indexUrl + '" rel="noopener">official report index</a>. Winner &amp; runner-up from the same report\u2019s Detailed Results.';
    }
    /* Point 2: share button + deep link for this constituency. */
    setupShare(s, ac);
    /* Polling booths & votes polled by booth */
    acBoothGrid.innerHTML =
      statCard(fmt(ac.pollingStations), s.code === "S29" ? "Polling stations (booths) — SSR-2025 count" : "Polling stations (booths)") +
      statCard(fmt(ac.votesPolled), "Votes polled — constituency total (" + s.year + ")");
    var booth = "";
    if (s.code === "S29") {
      booth += "This constituency has " + fmt(ac.pollingStations) + " polling stations (booth count from the CEO Telangana SSR-2025 final roll, 6 Jan 2025 — the dataset used for Telangana in this edition). " +
        "The full named booth (part) list for every Telangana constituency — 36,353 booths statewide, with part numbers and polling-station area names, from the SIR 2026 final roll — is listed in the Polling booths section below. ";
    } else {
      booth += "This constituency has " + fmt(ac.pollingStations) + " polling stations, as reported in the ECI statistical report for " + s.name + " " + s.year + ". ";
    }
    booth += "Booth-wise elector counts and the voter list for an individual booth are not published as open aggregate data: they exist only inside the official electoral roll PDF for that booth (part) on the ECI Voters' Service Portal — select the state, district, constituency and part/booth there; the portal is captcha-gated. " +
      'Official roll selector for ' + s.name + ': <a href="https://voters.eci.gov.in/download-eroll?stateCode=' + s.code + '" rel="noopener">voters.eci.gov.in — ' + s.name + " roll download</a>. " +
      "No individual voter information is included in this dashboard.";
    acBoothInfo.innerHTML = booth;
    acBoothVotesNote.textContent =
      "Votes polled by individual booth: booth-wise votes polled are recorded in the Form 20 polling-station-level result sheets, which CEO/ECI offices publish only as per-constituency PDF documents — not as bulk open data. They therefore cannot be listed here without inventing figures. The official figure available in open data is the constituency total shown above: " +
      fmt(ac.votesPolled) + " votes polled in " + ac.name + " (" + s.name + " " + s.year + ").";
    /* Keep the table highlight in step. */
    var trs = acBody.querySelectorAll("tr.ac-row");
    for (var i = 0; i < trs.length; i++) {
      trs[i].classList.toggle("selected-row", Number(trs[i].getAttribute("data-acno")) === ac.acNo);
    }
    renderBooths(ac);
  }

  /* Point 2: share controls in the constituency detail card. The shared
     URL is a deep link (?state=<code>&ac=<acNo>) that opens this exact
     constituency on load (see applyDeepLink at the end of this file). */
  var shareState = null, shareAc = null;
  var shareNativeBtn = document.getElementById("shareNative");
  var shareWhatsAppEl = document.getElementById("shareWhatsApp");
  var shareCopyBtn = document.getElementById("shareCopy");
  var shareFeedbackEl = document.getElementById("shareFeedback");
  function shareUrlFor(s, ac) {
    return window.location.origin + window.location.pathname + deepLinkFor(s, ac);
  }
  function shareTextFor(s, ac, url) {
    return ac.name + " (" + s.name + ") \u2014 Electors, Turnout, Winner & Runner-up on India Electoral Intelligence: " + url;
  }
  function setupShare(s, ac) {
    shareState = s; shareAc = ac;
    if (shareFeedbackEl) shareFeedbackEl.textContent = "";
    var url = shareUrlFor(s, ac);
    if (shareWhatsAppEl) shareWhatsAppEl.href = "https://wa.me/?text=" + encodeURIComponent(shareTextFor(s, ac, url));
    if (shareNativeBtn) shareNativeBtn.hidden = !(typeof navigator !== "undefined" && navigator.share);
  }
  if (shareNativeBtn) shareNativeBtn.addEventListener("click", function () {
    if (!shareState || !shareAc || !navigator.share) return;
    var url = shareUrlFor(shareState, shareAc);
    navigator.share({ title: "India Electoral Intelligence", text: shareTextFor(shareState, shareAc, url), url: url })
      .catch(function () { /* user cancelled the share sheet */ });
    track("constituency_shared", { state_code: shareState.code, state_name: shareState.name, constituency_name: shareAc.name, ac_no: shareAc.acNo, share_method: "native" });
  });
  if (shareWhatsAppEl) shareWhatsAppEl.addEventListener("click", function () {
    if (!shareState || !shareAc) return;
    track("constituency_shared", { state_code: shareState.code, state_name: shareState.name, constituency_name: shareAc.name, ac_no: shareAc.acNo, share_method: "whatsapp" });
  });
  if (shareCopyBtn) shareCopyBtn.addEventListener("click", function () {
    if (!shareState || !shareAc) return;
    var url = shareUrlFor(shareState, shareAc);
    function done() { if (shareFeedbackEl) shareFeedbackEl.textContent = "Link copied"; }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { window.prompt("Copy this link:", url); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fallback);
    } else { fallback(); }
    track("constituency_shared", { state_code: shareState.code, state_name: shareState.name, constituency_name: shareAc.name, ac_no: shareAc.acNo, share_method: "copy" });
  });

  /* Polling booths section — mirrors the main dashboard's Polling booths page.
     Telangana: the full named booth (part) list per AC (SIR 2026 final roll,
     from BOOTH_DATA in booths.js). Other states: polling-station count, votes
     polled total and the official ECI selector link only — no open aggregate
     booth list exists for them, so no booth names are shown or invented.
     Electors per booth and votes polled per booth are not published in
     aggregate form for ANY state (roll-PDF covers / Form 20 sheets only), so
     those two columns read "Not published per booth". */
  var B = (typeof BOOTH_DATA !== "undefined") ? BOOTH_DATA : null;
  var boothPanel = document.getElementById("boothPanel");
  var boothHeading = document.getElementById("boothHeading");
  var boothSub = document.getElementById("boothSub");
  var boothTelangana = document.getElementById("boothTelangana");
  var boothCards = document.getElementById("boothCards");
  var boothElectorsNote = document.getElementById("boothElectorsNote");
  var boothVotesHeading = document.getElementById("boothVotesHeading");
  var boothVotesSub = document.getElementById("boothVotesSub");
  var boothVotesGrid = document.getElementById("boothVotesGrid");
  var boothVotesNote = document.getElementById("boothVotesNote");
  var boothSearch = document.getElementById("boothSearch");
  var boothSort = document.getElementById("boothSort");
  var boothLinks = document.getElementById("boothLinks");
  var boothMeta = document.getElementById("boothMeta");
  var boothBody = document.getElementById("boothBody");
  var boothPagePrev = document.getElementById("boothPagePrev");
  var boothPageNext = document.getElementById("boothPageNext");
  var boothPageInfo = document.getElementById("boothPageInfo");
  var boothOther = document.getElementById("boothOther");
  var boothOtherGrid = document.getElementById("boothOtherGrid");
  var boothOtherInfo = document.getElementById("boothOtherInfo");
  var BOOTH_PAGE_SIZE = 10;
  var boothPage = 1;
  var boothList = []; /* [{part, name}] for the selected Telangana AC */
  var boothAc = null;

  function renderBooths(ac) {
    var s = current;
    boothAc = ac;
    /* Point 9: prominent source line on the Polling booths panel — always
       for the selected state/constituency, never another state's dataset. */
    var boothSourceEl = document.getElementById("boothSource");
    if (boothSourceEl) {
      if (s.code === "S29" && B && B.meta) {
        boothSourceEl.innerHTML = "Source: ECI \u2014 " + B.meta.dataset + " (" + s.name + "), published " + B.meta.publicationDate +
          " \u2022 Last updated: Retrieved " + B.meta.retrievedDate + ". Election figures: " + stateSourceLine(s) + ".";
      } else {
        boothSourceEl.textContent = stateSourceLine(s) + ".";
      }
    }
    boothPanel.hidden = false;
    boothHeading.textContent = "Polling booths — AC " + ac.acNo + " · " + ac.name;
    if (s.code === "S29" && B && B.boothsByAc[ac.acNo]) {
      var names = B.boothsByAc[ac.acNo];
      boothTelangana.hidden = false;
      boothOther.hidden = true;
      boothSub.textContent = ac.district + " district · " + (ac.category || "GEN") +
        " · SIR 2026 final roll, 22 December 2026 — booth (part) list for this constituency";
      var distinct = new Set(names).size;
      boothCards.innerHTML =
        statCard(fmt(names.length), "Booths in " + ac.name + " — SIR 2026 final roll, 22 Dec 2026") +
        statCard(fmt(B.meta.stateAvgElectorsPerBooth), "Avg general electors per booth (state) — derived: " + fmt(B.meta.stateElectors) + " SIR general electors ÷ " + fmt(B.meta.totalBooths) + " booths (excl. service)") +
        statCard(fmt(distinct), "Distinct part names — booths sharing a part name sit in the same polling-station area") +
        statCard(B.meta.coverageAcs + " / " + B.meta.coverageAcs + " ACs", "Coverage — " + fmt(B.meta.totalBooths) + " booths listed, retrieved " + B.meta.retrievedDate);
      boothElectorsNote.textContent =
        "Electors per booth: ECI / CEO Telangana do not publish a part-wise electors summary. The electors in each booth (male / female / third gender / total) appear only on the cover of that booth's roll PDF, and PDF downloads on the official selector are captcha-gated — so this dashboard lists every booth and links to the official selector instead of inventing counts. The state average above is derived from the SIR headline. Aggregate metadata only — no individual voter records.";
      boothVotesHeading.textContent = "Booths & votes polled — AC " + ac.acNo + " · " + ac.name;
      boothVotesSub.textContent = ac.district + " district · booths from the SIR 2026 final roll (22 Dec 2026) · votes polled from the ECI 2023 assembly election for this constituency";
      boothVotesGrid.innerHTML =
        statCard(fmt(names.length), "Polling booths (SIR 2026) — listed in the table below") +
        statCard(fmt(ac.votesPolled), "Votes polled in constituency (2023) — EVM + postal, " + ac.pollPercent.toFixed(2) + "% poll") +
        statCard(fmt(ac.totalElectors), "Electors (2023 roll) — ECI 2023 AC-wise voters information") +
        statCard(fmt(ac.notaVotes), "NOTA votes (2023)");
      boothVotesNote.textContent =
        "Votes polled in each individual booth are not published in aggregate form. ECI's statistical reports publish votes polled at constituency level only (shown above); booth-wise votes appear solely in the Form 20 booth-wise result sheet for the constituency, issued by the Returning Officer — they are not in any ECI / CEO aggregate table, so no per-booth vote figures are shown or estimated in the booth table below. The same applies to electors per booth (see the note above).";
      boothLinks.innerHTML =
        '<a href="' + B.meta.selectorUrl + '" rel="noopener">Official roll selector (ECI)</a> · ' +
        '<a href="' + B.meta.ceoUrl + '" rel="noopener">CEO Telangana</a>';
      boothSearch.value = "";
      boothSort.value = "asc";
      boothPage = 1;
      boothList = names.map(function (nm, i) { return { part: i + 1, name: nm }; });
      renderBoothTable();
    } else {
      boothTelangana.hidden = true;
      boothOther.hidden = false;
      boothSub.textContent = ac.district + " district · " + s.name + " " + s.year + " — polling-station information for this constituency";
      boothOtherGrid.innerHTML =
        statCard(fmt(ac.pollingStations), "Polling stations (booths) — ECI statistical report, " + s.year) +
        statCard(fmt(ac.votesPolled), "Votes polled — constituency total (" + s.year + ")");
      boothOtherInfo.innerHTML =
        "Named booth (part) lists for " + s.name + " are published only through the official ECI roll selector — there is no open aggregate booth list for this state, so no booth names are listed here and none have been invented. " +
        'Official roll selector for ' + s.name + ': <a href="https://voters.eci.gov.in/download-eroll?stateCode=' + s.code + '" rel="noopener">voters.eci.gov.in — ' + s.name + " roll download</a>. " +
        "Electors per booth appear only on each booth's roll-PDF cover on that portal (captcha-gated), and votes polled per booth appear only in the Form 20 booth-wise result sheets — neither is published as open aggregate data, so no per-booth figures are shown.";
    }
  }

  function renderBoothTable() {
    var q = boothSearch.value.trim().toLowerCase();
    var rows = boothList.filter(function (b) {
      return !q || b.name.toLowerCase().indexOf(q) !== -1 || String(b.part).indexOf(q) !== -1;
    });
    if (boothSort.value === "desc") rows = rows.slice().reverse();
    var totalPages = Math.max(1, Math.ceil(rows.length / BOOTH_PAGE_SIZE));
    if (boothPage > totalPages) boothPage = totalPages;
    if (boothPage < 1) boothPage = 1;
    var start = (boothPage - 1) * BOOTH_PAGE_SIZE;
    var pageRows = rows.slice(start, start + BOOTH_PAGE_SIZE);
    boothBody.innerHTML = pageRows.map(function (b) {
      return "<tr><td>" + b.part + "</td><td>" + b.name + "</td><td>Not published per booth</td><td>Not published per booth</td></tr>";
    }).join("");
    var diff = boothList.length - (boothAc ? boothAc.pollingStations : boothList.length);
    boothMeta.textContent = rows.length === 0
      ? "No booths match — AC " + boothAc.acNo + " " + boothAc.name + "."
      : "Showing " + (start + 1) + "–" + (start + pageRows.length) + " of " + rows.length +
        (rows.length !== boothList.length ? " matching" : "") + " booths in AC " + boothAc.acNo + " " + boothAc.name +
        " · 10 per page · SSR-2025 had " + fmt(boothAc.pollingStations) + " polling stations here (" +
        (diff >= 0 ? "+" + diff : "−" + Math.abs(diff)) + " after SIR rationalisation)";
    boothPageInfo.textContent = "Page " + boothPage + " of " + totalPages;
    boothPagePrev.disabled = boothPage <= 1;
    boothPageNext.disabled = boothPage >= totalPages;
  }

  var boothSearchTimer = null;
  boothSearch.addEventListener("input", function () {
    boothPage = 1; renderBoothTable();
    if (boothSearchTimer) window.clearTimeout(boothSearchTimer);
    var term = boothSearch.value.trim();
    if (term.length < 2 || !boothAc || !current) return;
    boothSearchTimer = window.setTimeout(function () {
      track("booth_search", {
        state_code: current.code, state_name: current.name,
        constituency_name: boothAc.name, ac_no: boothAc.acNo, search_term: term
      });
    }, 800);
  });
  boothSort.addEventListener("change", function () { boothPage = 1; renderBoothTable(); });
  boothPagePrev.addEventListener("click", function () { if (boothPage > 1) { boothPage--; renderBoothTable(); } });
  boothPageNext.addEventListener("click", function () {
    if (boothPage * BOOTH_PAGE_SIZE < boothList.length) { boothPage++; renderBoothTable(); }
  });

  acBody.addEventListener("click", function (ev) {
    var tr = ev.target.closest ? ev.target.closest("tr.ac-row") : null;
    if (!tr || !current) return;
    var ac = current.constituencies.find(function (x) { return x.acNo === Number(tr.getAttribute("data-acno")); });
    if (ac) { acSelect.value = String(ac.acNo); renderAcDetail(ac); }
  });
  acSelect.addEventListener("change", function () {
    if (!current) return;
    if (!acSelect.value) {
      selectedAcNo = null;
      acDetailHeading.textContent = "Constituency detail";
      acDetailPrompt.hidden = false;
      acDetailContent.hidden = true;
      if (boothPanelEl) boothPanelEl.hidden = true;
      renderAcs(searchEl.value);
      return;
    }
    var ac = current.constituencies.find(function (x) { return x.acNo === Number(acSelect.value); });
    if (ac) renderAcDetail(ac);
  });

  acPagePrev.addEventListener("click", function () {
    if (acPage > 1) { acPage--; renderAcs(searchEl.value); }
  });
  acPageNext.addEventListener("click", function () {
    var totalPages = Math.max(1, Math.ceil(acFiltered.length / PAGE_SIZE));
    if (acPage < totalPages) { acPage++; renderAcs(searchEl.value); }
  });

  select.addEventListener("change", renderState);
  var acSearchTimer = null;
  searchEl.addEventListener("input", function () {
    if (current && current.constituencies) { acPage = 1; renderAcs(searchEl.value); }
    if (acSearchTimer) window.clearTimeout(acSearchTimer);
    var term = searchEl.value.trim();
    if (term.length < 2 || !current) return;
    acSearchTimer = window.setTimeout(function () {
      track("constituency_search", {
        state_code: current.code, state_name: current.name, election_year: current.year,
        search_term: term, result_count: acFiltered.length
      });
    }, 800);
  });
  renderState();

  /* State-aware SIR 2025-26 panel (data: getsirdata records, retrieved 28 December 2026) */
  var sirSelect = document.getElementById("sirSelect");
  var sirPlaceholder = document.createElement("option");
  sirPlaceholder.value = "";
  sirPlaceholder.textContent = "Select a state / UT";
  sirSelect.appendChild(sirPlaceholder);
  Object.keys(D.sirByState).forEach(function (code) {
    var r = D.sirByState[code];
    var opt = document.createElement("option");
    opt.value = code;
    opt.textContent = r.name;
    sirSelect.appendChild(opt);
  });
  /* Keep the SIR panel in step with the main state selector when it changes. */
  select.addEventListener("change", function () {
    if (D.sirByState[select.value]) { sirSelect.value = select.value; renderSir(); }
  });
  sirSelect.addEventListener("change", renderSir);

  var STATUS_LABELS = {
    final: "Final roll published",
    draft: "Draft roll only — final roll pending",
    special: "Special Revision (not SIR)",
    pending: "SIR roll not yet published"
  };

  function renderSir() {
    var r = D.sirByState[sirSelect.value];
    if (!r) {
      /* Placeholder state: no state chosen yet — prompt, no pre-selection. */
      document.getElementById("sirHeading").textContent = "What changed in SIR 2026";
      document.getElementById("sirStatus").textContent = "";
      document.getElementById("sirPhase").textContent = "";
      document.getElementById("sirGrid").innerHTML =
        '<p class="panel-sub">Select a state / UT above to see what changed in its SIR 2026 revision. The all-states falls ranking is shown below.</p>';
      document.getElementById("sirNote").textContent = "";
      document.getElementById("tgSirDetail").hidden = true;
      document.getElementById("rankBody").innerHTML = D.sirRanking.map(function (x, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + x.name +
          (x.approximate ? " ≈" : "") + '</td><td class="num">' + fmt(x.fall) + '</td><td class="num">−' + x.fallPercent + "%</td></tr>";
      }).join("");
      var la0 = D.sirLargestAbsoluteFall;
      document.getElementById("rankMeta").textContent =
        "Highest percentage fall: " + D.sirRanking[0].name + " (−" + D.sirRanking[0].fallPercent + "%). Largest absolute fall: " +
        la0.name + " (−" + fmt(la0.fall) + ", −" + la0.fallPercent + "%). Ranking covers published final rolls only; draft-stage states are not ranked.";
      document.getElementById("rankNote").textContent = "";
      document.getElementById("sirSource").innerHTML = "";
      return;
    }
    track("sir_state_selected", { state_code: r.code, state_name: r.name, sir_status: r.status });
    document.getElementById("sirHeading").textContent = r.name + " — What changed in SIR 2026";
    document.getElementById("sirStatus").textContent = STATUS_LABELS[r.status] || r.status;
    document.getElementById("sirPhase").textContent = r.phase ? "(" + r.phase + ")" : "";
    var approx = r.approximate ? "≈ " : "";
    var cards = "";
    if (r.preSirElectors != null) cards += statCard(approx + fmt(r.preSirElectors), "Pre-SIR electors" + (r.preSirDate ? " (" + r.preSirDate + ")" : ""));
    if (r.draftElectors != null) cards += statCard(approx + fmt(r.draftElectors), "Draft roll electors" + (r.draftDate ? " (" + r.draftDate + ")" : ""));
    if (r.finalElectors != null) cards += statCard(approx + fmt(r.finalElectors), "Final roll electors" + (r.finalDate ? " (" + r.finalDate + ")" : ""));
    /* Net fall: pre-SIR -> final for final rolls; pre-SIR -> draft at draft stage. */
    var fallTarget = r.status === "draft" ? r.draftElectors : r.finalElectors;
    if (r.preSirElectors != null && fallTarget != null) {
      var fall = r.preSirElectors - fallTarget;
      var pct = r.reportedFallPercent != null ? r.reportedFallPercent : Math.round(fall / r.preSirElectors * 10000) / 100;
      cards += statCard("−" + approx + fmt(fall) + " (−" + pct + "%)",
        r.status === "draft" ? "Fall so far, pre-SIR → draft (final pending)" : "Net fall, pre-SIR → final");
    }
    if (r.femaleElectors != null) cards += statCard(fmt(r.femaleElectors), "Women electors (final)");
    if (r.maleElectors != null) cards += statCard(fmt(r.maleElectors), "Men electors (final)");
    if (r.otherElectors != null) cards += statCard(fmt(r.otherElectors), "Other electors (final)");
    if (r.pollingStations != null) cards += statCard(fmt(r.pollingStations), "Polling stations (SIR roll)");
    if (!cards) cards = '<p class="panel-sub">No SIR roll has been published for ' + r.name + " yet.</p>";
    document.getElementById("sirGrid").innerHTML = cards;
    var note = "";
    if (r.approximate) note += "≈ Figures for this state rest on rounded compiled totals, as marked in the source data. ";
    if (r.code === "U03") note += "Lowest-confidence figures in this dataset — see the note below. ";
    if (r.note) note += r.note;
    document.getElementById("sirNote").textContent = note;
    document.getElementById("tgSirDetail").hidden = r.code !== "S29";
    /* Falls ranking, selected state highlighted */
    document.getElementById("rankBody").innerHTML = D.sirRanking.map(function (x, i) {
      return '<tr' + (x.code === r.code ? ' class="selected-row"' : "") + "><td>" + (i + 1) + "</td><td>" + x.name +
        (x.approximate ? " ≈" : "") + '</td><td class="num">' + fmt(x.fall) + '</td><td class="num">−' + x.fallPercent + "%</td></tr>";
    }).join("");
    var la = D.sirLargestAbsoluteFall;
    document.getElementById("rankMeta").textContent =
      "Highest percentage fall: " + D.sirRanking[0].name + " (−" + D.sirRanking[0].fallPercent + "%). Largest absolute fall: " +
      la.name + " (−" + fmt(la.fall) + ", −" + la.fallPercent + "%). Ranking covers published final rolls only; draft-stage states are not ranked.";
    document.getElementById("rankNote").textContent =
      "≈ = the state's figures rest on rounded compiled totals (7 states/UTs are marked approximate in the source data). " +
      "West Bengal's final total includes 60,06,675 electors marked 'under adjudication' (excluding them the total is 6,44,52,609, a fall of 15.9%). " +
      "Dadra & Nagar Haveli and Daman & Diu carries the dataset's lowest-confidence flag: its final total was added up from the published rolls and no official document carrying that total was found, so its −29.6% is indicative only.";
    document.getElementById("sirSource").innerHTML = "Source: ECI \u2014 SIR 2026 sources for " + r.name + ": " + r.sources.map(function (src) {
      return '<a href="' + src.url + '" rel="noopener">' + src.name + "</a> — " + src.scope;
    }).join("; ") + ". SIR data retrieved " + D.sirRetrievedDate + ".";
  }
  sirSelect.value = "";
  renderSir();

  /* Telangana SIR 2026 detail (ASDD / Greater Hyderabad) — shown when Telangana is selected */
  var sir = D.telanganaSir2026;

  var a = sir.asdd;
  var asddRows = [["Shifted", a.shifted], ["Absent", a.absent], ["Dead", a.dead], ["Duplicate", a.duplicate], ["Others", a.others], ["Total ASDD", a.total], ["Restored after claims & objections", a.restored]];
  document.getElementById("asddBody").innerHTML = asddRows.map(function (r) {
    return "<tr><td>" + r[0] + '</td><td class="num">' + fmt(r[1]) + "</td></tr>";
  }).join("");

  var gh = sir.greaterHyderabad;
  var ghRows = gh.districts.map(function (d) {
    return "<tr><td>" + d.name + '</td><td class="num">' + fmt(d.preSirElectors) + '</td><td class="num">' +
      fmt(d.finalElectors) + '</td><td class="num">−' + fmt(d.fall) + '</td><td class="num">−' + d.fallPercent + "%</td></tr>";
  });
  ghRows.push("<tr><td><strong>Greater Hyderabad total</strong></td>" + '<td class="num"><strong>' + fmt(gh.preSirElectors) +
    '</strong></td><td class="num"><strong>' + fmt(gh.finalElectors) + '</strong></td><td class="num"><strong>−' + fmt(gh.fall) +
    '</strong></td><td class="num"><strong>−' + gh.fallPercent + "%</strong></td></tr>");
  var otherPre = sir.preSirElectors - gh.preSirElectors;
  var otherFinal = sir.generalElectors - gh.finalElectors;
  var otherFall = otherPre - otherFinal;
  ghRows.push("<tr><td>Other 30 districts</td>" + '<td class="num">' + fmt(otherPre) +
    '</td><td class="num">' + fmt(otherFinal) +
    '</td><td class="num">−' + fmt(otherFall) + '</td><td class="num">−' +
    (otherFall / otherPre * 100).toFixed(2) + "%</td></tr>");
  document.getElementById("ghBody").innerHTML = ghRows.join("");

  document.getElementById("topAsddBody").innerHTML = gh.topAsddConstituencies.map(function (c) {
    return "<tr><td>" + c.name + "</td><td>" + c.district + '</td><td class="num">' + fmt(c.asdd) + "</td></tr>";
  }).join("");

  document.getElementById("tgSirSource").textContent =
    "Sources: CEO Telangana SIR final roll, published " + sir.publicationDate + "; draft roll " + sir.draftDate +
    "; pre-SIR roll as on " + sir.preSirDate + ". Smallest district fall: " + gh.smallestFallDistrict.name +
    " (−" + gh.smallestFallDistrict.fallPercent + "%). Claims & objections between draft and final: " +
    fmt(sir.claims.additions) + " additions, " + fmt(sir.claims.deletions) + " deletions, " + fmt(sir.claims.corrections) + " corrections.";

  /* Point 1: global search across all 4,122 constituencies. */
  var globalSearchEl = document.getElementById("globalSearch");
  var globalResultsEl = document.getElementById("globalResults");
  function hideGlobalResults() { if (globalResultsEl) { globalResultsEl.hidden = true; globalResultsEl.innerHTML = ""; } }
  function renderGlobalResults() {
    if (!globalSearchEl || !globalResultsEl) return;
    var q = globalSearchEl.value.trim();
    if (q.length < 2) { hideGlobalResults(); return; }
    var hits = globalSearch(q, 10);
    globalResultsEl.hidden = false;
    if (!hits.length) {
      globalResultsEl.innerHTML = '<div class="global-no-match">No matches found</div>';
      return;
    }
    globalResultsEl.innerHTML = hits.map(function (h) {
      return '<button type="button" class="global-result" data-state="' + h.state.code + '" data-acno="' + h.ac.acNo + '">' +
        '<span class="gr-name">' + h.ac.name + '</span>' +
        '<span class="gr-meta">' + h.state.name + " \u2022 " + h.ac.district + (h.ac.winnerParty ? " \u2022 Winner: " + h.ac.winnerParty : "") + "</span></button>";
    }).join("");
  }
  if (globalSearchEl) {
    var globalSearchTimer = null;
    globalSearchEl.addEventListener("input", function () {
      renderGlobalResults();
      if (globalSearchTimer) window.clearTimeout(globalSearchTimer);
      var term = globalSearchEl.value.trim();
      if (term.length < 2) return;
      globalSearchTimer = window.setTimeout(function () {
        track("global_search", { search_term: term, result_count: globalSearch(term, 10).length });
      }, 800);
    });
    globalSearchEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { globalSearchEl.value = ""; hideGlobalResults(); }
    });
    globalSearchEl.addEventListener("focus", renderGlobalResults);
  }
  if (globalResultsEl) {
    globalResultsEl.addEventListener("mousedown", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("button.global-result") : null;
      if (!btn) return;
      ev.preventDefault();
      openConstituency(btn.getAttribute("data-state"), btn.getAttribute("data-acno"));
      hideGlobalResults();
    });
  }
  document.addEventListener("click", function (ev) {
    if (!globalResultsEl || globalResultsEl.hidden) return;
    if (ev.target === globalSearchEl || globalResultsEl.contains(ev.target)) return;
    hideGlobalResults();
  });

  /* Point 2: on load, honour a shared deep link (?state=..&ac=..). */
  function applyDeepLink() {
    var link = parseDeepLink(window.location.search);
    if (link) openConstituency(link.stateCode, link.acNo);
  }
  applyDeepLink();

  /* UTs without assemblies */
  document.getElementById("noAssemblyList").innerHTML = D.noAssembly.map(function (u) {
    return "<li>" + u.name + "</li>";
  }).join("");

})();
