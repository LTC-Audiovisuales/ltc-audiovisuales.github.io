const label = document.getElementById("conteo-descargas");
if (label) {
  fetch("https://faro-alpha.ltambella.workers.dev/download-count.json", {
    credentials: "omit",
    signal: AbortSignal.timeout(5000)
  }).then(response => {
    if (!response.ok) throw Error();
    return response.json();
  }).then(({ total, since }) => {
    if (!Number.isSafeInteger(total) || total < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(since)) return;
    const day = new Date(since + "T00:00:00Z");
    if (Number.isNaN(day.getTime())) return;
    const when = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC" }).format(day);
    label.textContent = total.toLocaleString("es-AR") + (total === 1 ? " descarga iniciada" : " descargas iniciadas") + " · desde el " + when;
    label.hidden = false;
  }).catch(() => {});
}
