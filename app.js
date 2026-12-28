/* India Electoral Intelligence — static GitHub edition. Client-side only, no backend. */
(function () {
  "use strict";
  var D = ELECTION_DATA;
  var fmt = function (n) { return n == null ? "—" : n.toLocaleString("en-IN"); };
  var crore = function (n) { return (n / 1e7).toFixed(2) + " crore"; };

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

  /* State selector */
  var select = document.getElementById("stateSelect");
  D.states.forEach(function (s) {
    var opt = document.createElement("option");
    opt.value = s.code;
    opt.textContent = s.name + " (" + s.year + ")";
    select.appendChild(opt);
  });
  select.value = "S29"; /* Telangana default — full-depth state */

  var summaryEl = document.getElementById("stateSummary");
  var acPanel = document.getElementById("acPanel");
  var acBody = document.getElementById("acBody");
  var acMeta = document.getElementById("acMeta");
  var acSource = document.getElementById("acSource");
  var searchEl = document.getElementById("acSearch");
  var current = null;

  function renderState() {
    var s = D.states.find(function (x) { return x.code === select.value; });
    current = s;
    var detail = s.constituencies
      ? "Constituency-level detail for all " + s.acCount + " constituencies is included below."
      : "Constituency-level detail is not bundled for this state in the static edition — see the official ECI report link.";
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
      (s.coverageNote ? " " + s.coverageNote : "") +
      (s.pollingStationsNote ? " " + s.pollingStationsNote : "") + "</p>";

    if (s.constituencies) {
      acPanel.hidden = false;
      searchEl.value = "";
      renderAcs("");
    } else {
      acPanel.hidden = true;
    }
  }

  function renderAcs(query) {
    var s = current;
    var q = query.trim().toLowerCase();
    var rows = s.constituencies.filter(function (ac) {
      return !q || ac.name.toLowerCase().indexOf(q) !== -1 || ac.district.toLowerCase().indexOf(q) !== -1;
    });
    acBody.innerHTML = rows.map(function (ac) {
      return "<tr><td>" + ac.acNo + "</td><td>" + ac.name + "</td><td>" + ac.district + "</td><td>" + ac.category +
        '</td><td class="num">' + fmt(ac.totalElectors) + '</td><td class="num">' + fmt(ac.votesPolled) +
        '</td><td class="num">' + ac.pollPercent.toFixed(2) + '</td><td class="num">' + fmt(ac.notaVotes) +
        '</td><td class="num">' + fmt(ac.pollingStations) + "</td><td>" + (ac.winnerParty || "—") + "</td></tr>";
    }).join("");
    acMeta.textContent = "Showing " + rows.length + " of " + s.constituencies.length + " constituencies — " +
      s.name + " " + s.year + ".";
    acSource.textContent = "Source: ECI statistical report, " + s.name + " Legislative Assembly Election " + s.year +
      ". Electors, votes polled, poll %, NOTA and winning party are from that election's official report." +
      (s.code === "S29" ? " Telangana polling-station counts are from the CEO Telangana SSR-2025 final roll (6 Jan 2025) — a separate dataset, labelled as such." : "");
  }

  select.addEventListener("change", renderState);
  searchEl.addEventListener("input", function () { if (current && current.constituencies) renderAcs(searchEl.value); });
  renderState();

  /* Telangana SIR 2026 panel */
  var sir = D.telanganaSir2026;
  document.getElementById("sirGrid").innerHTML =
    statCard(fmt(sir.preSirElectors), "Pre-SIR electors (" + sir.preSirDate + ")") +
    statCard(fmt(sir.draftGeneralElectors), "Draft roll general electors (" + sir.draftDate + ")") +
    statCard(fmt(sir.totalElectors), "Final roll electors (" + sir.publicationDate + ")") +
    statCard("−" + fmt(sir.netFall) + " (−" + sir.netFallPercent + "%)", "Net fall, pre-SIR → final") +
    statCard(fmt(sir.femaleElectors), "Women electors (final)") +
    statCard(fmt(sir.maleElectors), "Men electors (final)") +
    statCard(fmt(sir.pollingStations), "Polling stations (final roll)");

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

  document.getElementById("sirSource").textContent =
    "Sources: CEO Telangana SIR final roll, published " + sir.publicationDate + "; draft roll " + sir.draftDate +
    "; pre-SIR roll as on " + sir.preSirDate + ". Smallest district fall: " + gh.smallestFallDistrict.name +
    " (−" + gh.smallestFallDistrict.fallPercent + "%). Claims & objections between draft and final: " +
    fmt(sir.claims.additions) + " additions, " + fmt(sir.claims.deletions) + " deletions, " + fmt(sir.claims.corrections) + " corrections.";

  /* UTs without assemblies */
  document.getElementById("noAssemblyList").innerHTML = D.noAssembly.map(function (u) {
    return "<li>" + u.name + "</li>";
  }).join("");

  /* Telangana source list */
  document.getElementById("sourceList").innerHTML = sir.sources.map(function (src) {
    return '<li><a href="' + src.url + '" rel="noopener">' + src.name + "</a> — " + src.publisher + ", " + src.publicationDate + ". " + src.scope + "</li>";
  }).join("");
})();
