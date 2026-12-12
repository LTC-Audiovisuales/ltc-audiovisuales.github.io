const container = document.getElementById("equipos-probados");
const osNames = { win11: "Windows 11", win10: "Windows 10", other: "Otro Windows" };
const ramNames = { under8: "< 8 GB", "8to15": "8–15 GB", "16to31": "16–31 GB", "32plus": "32 GB o más", unknown: "Desconocida" };
const cpuNames = { ultra: "Intel Core Ultra", core: "Intel Core", ryzen: "AMD Ryzen", intel: "Otro Intel", amd: "Otro AMD", other: "Otro o desconocido" };
const result = (ok, tested) => Number.isInteger(ok) && Number.isInteger(tested) ? ok + " de " + tested : "Pocos datos";
if (container) {
  const status = container.querySelector("[data-equipment-status]");
  fetch("https://faro-alpha.ltambella.workers.dev/equipment-stats.json", {
    credentials:"omit", signal:AbortSignal.timeout(5000)
  }).then(response => {
    if (!response.ok) throw Error();
    return response.json();
  }).then(({ total, groups }) => {
    if (!Number.isSafeInteger(total) || !Array.isArray(groups)) throw Error();
    const reports = total === 1 ? "1 reporte voluntario recibido." : total.toLocaleString("es-AR") + " reportes voluntarios recibidos.";
    status.textContent = reports + (groups.length ? "" : " Todavía hay pocos reportes para comparar configuraciones.");
    if (!groups.length) return;
    const table = container.querySelector("table");
    for (const entry of groups) {
      const row = table.tBodies[0].insertRow();
      const cells = [entry.version + " · " + entry.build, osNames[entry.os], ramNames[entry.ram], cpuNames[entry.cpu],
        entry.total,result(entry.open_ok,entry.open_test),result(entry.play_ok,entry.play_test),result(entry.rec_ok,entry.rec_test)];
      for (const text of cells) row.insertCell().textContent = text ?? "—";
    }
    table.hidden = false;
  }).catch(() => { status.textContent = "Los reportes no están disponibles en este momento."; });
}

