import { esc, icon } from './ui.mjs';
import { cleanName, nameProblem } from './names.mjs';

function row(player, credits) {
  const { id, name, online, score, ready, balance } = player;
  const status = !online ? 'Çevrimdışı' : credits ? (ready ? 'Hazır' : 'Onay bekliyor') : 'Masada';
  return `<li>
    <span class="member-avatar" aria-hidden="true">${esc([...name][0].toLocaleUpperCase('tr-TR'))}</span>
    <span class="member-name"><bdi>${esc(name)}</bdi>
      <small>${status}${score ? ` · ${score} puan` : ''}${credits ? ` · ${balance.toLocaleString('tr-TR')} kredi` : ''}</small>
    </span>
    ${online ? `<button data-action="member-rename" data-value="${id}" aria-label="${esc(name)} için adı değiştir" title="Adı değiştir">${icon('pencil', 18)}</button>` : ''}
    <button data-action="member-remove" data-value="${id}" aria-label="${esc(name)} adlı oyuncuyu çıkar" title="Oyuncuyu çıkar">${icon('x', 19)}</button>
  </li>`;
}

export function roster(game) {
  const { capacity, credits } = game.settings;
  const active = game.onlinePlayers();
  const inactive = [...game.players.values()].filter((player) => !player.online);
  return `<section class="roster-card member-list" aria-labelledby="roster-title">
    <div><h2 id="roster-title">Oyuncular <span>${active.length}/${capacity}</span></h2>
      <button class="button secondary" data-action="member-invite" ${active.length >= capacity ? 'disabled' : ''}>${icon('plus', 17)} Oyuncu ekle</button>
    </div>
    ${
      active.length
        ? `<ul>${active.map((player) => row(player, credits)).join('')}</ul>`
        : '<p>QR kodunu okutanlar burada görünür.</p>'
    }
    ${
      inactive.length
        ? `<details><summary>Çevrimdışı (${inactive.length})</summary>
      <ul>${inactive.map((player) => row(player, credits)).join('')}</ul></details>`
        : ''
    }
  </section>`;
}

export function memberDialog(host, action, id, inviteUrl, notify) {
  if (host?.game?.stage !== 'lobby') return;
  const invite = action === 'member-invite';
  const remove = action === 'member-remove';
  const player = host.game.players.get(id);
  if (!invite && !player) return;
  const title = invite ? 'Oyuncu davet et' : remove ? 'Oyuncuyu çıkar' : 'Adı değiştir';
  const submit = invite ? 'Daveti kopyala' : remove ? 'Çıkar' : 'Kaydet';
  const dialog = document.createElement('dialog');
  dialog.className = 'member-dialog';
  dialog.setAttribute('aria-labelledby', 'member-title');
  dialog.innerHTML = `<h2 id="member-title">${title}</h2>
    <form class="stack-form">
      ${
        remove
          ? `<p><strong>${esc(player.name)}</strong> odadan çıkarılsın mı? Oda puanı ve bakiyesi silinir.</p>`
          : `<label for="member-input">Takma ad</label>
         <input name="name" id="member-input" value="${esc(player?.name)}" required maxlength="22" autofocus autocomplete="off">
         ${invite ? '<p>Arkadaşın bağlantıyı açıp bu adla katılabilir.</p>' : ''}`
      }
      <p role="status"></p>
      <div><button class="button secondary" type="button" ${remove ? 'autofocus' : ''}>Vazgeç</button>
        <button class="button primary" type="submit">${submit}</button></div>
    </form>`;
  dialog.querySelector('[type="button"]').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.querySelector('form').onsubmit = async (event) => {
    event.preventDefault();
    const status = dialog.querySelector('[role="status"]');
    if (host.stopped || host.game.stage !== 'lobby') return dialog.close();
    if (remove) {
      if (host.removePlayer(id)) notify('Oyuncu çıkarıldı.');
    } else {
      const input = dialog.querySelector('input');
      const name = cleanName(input.value);
      const error = invite ? nameProblem(host.game.players, name) : host.rename(id, name);
      if (error) {
        status.textContent = error;
        input.focus();
        return;
      }
      if (invite) {
        const url = new URL(inviteUrl);
        url.hash = new URLSearchParams({ ad: name });
        try {
          await navigator.clipboard.writeText(url.href);
          notify('Davet bağlantısı kopyalandı.');
        } catch {
          status.innerHTML =
            '<label for="manual-link">Bu bağlantıyı kopyala</label><input id="manual-link" readonly>';
          const link = status.querySelector('input');
          link.value = url.href;
          link.select();
          return;
        }
      }
    }
    dialog.close();
  };
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('input')?.select();
}
