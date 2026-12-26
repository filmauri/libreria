/* Pagina di aggiornamento: copia il nuovo Code.gs negli appunti. */
'use strict';
const btn = document.getElementById('copy'), msg = document.getElementById('msg');
let code = '';
// il testo si scarica prima, così la copia parte subito al clic (Safari altrimenti la blocca)
fetch('apps-script/Code.gs', {cache: 'no-store'}).then(r => { if (!r.ok) throw new Error(); return r.text(); })
  .then(t => { code = t; btn.disabled = false; btn.textContent = 'Copia il programmino'; })
  .catch(() => { msg.textContent = 'Non riesco a scaricarlo: ricarica la pagina.'; });
btn.onclick = () => navigator.clipboard.writeText(code)
  .then(() => { btn.textContent = 'Copiato ✓'; msg.textContent = 'Ora passa al punto 3.'; })
  .catch(() => { msg.innerHTML = 'La copia automatica non è riuscita: <a href="apps-script/Code.gs" target="_blank">apri il file</a>, seleziona tutto e copia.'; });
