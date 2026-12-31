
import { supabase } from './supabase.js';

const types = {
    follow: { nom: 'Nouveau follower', icone: '💗' },
    sub: { nom: 'Abonnement', icone: '👑' },
    gift: { nom: 'Abonnement offert', icone: '🎁' },
    raid: { nom: 'Raid', icone: '⚡' },
    bits: { nom: 'Bits', icone: '💎' },
    reward: { nom: 'Récompense de chaîne', icone: '⭐' }
};

let version = 0;
let minuterie;
let sonAlerte = null;

function arreterSonAlerte() {
    if (sonAlerte) {
        sonAlerte.pause();
        sonAlerte.currentTime = 0;
        sonAlerte = null;
    }
}

export function fermerAlertes() {
    version++;
    clearTimeout(minuterie);
    arreterSonAlerte();
}

export async function afficherAlertes() {

    fermerAlertes();

    const ouverture = version;
    const contenu =
        document.getElementById('contenu-dashboard');

    contenu.innerHTML = `
        <div id="apercu-alerte" hidden></div>

        <p id="statut-alertes" role="status">
            Chargement des alertes...
        </p>

        <div id="grille-alertes"></div>
    `;

    const grille =
        contenu.querySelector('#grille-alertes');

    const apercu =
        contenu.querySelector('#apercu-alerte');

    const statut =
        contenu.querySelector('#statut-alertes');

    const { data, error } = await supabase
        .from('live_alertes')
        .select('type, actif, duree_ms, volume, message');

    if (ouverture !== version) return;

    if (error || !data?.length) {
        statut.textContent = 'Alertes indisponibles.';
        return;
    }

    statut.textContent = '';

    for (const [type, info] of Object.entries(types)) {

        const alerte = data.find(a => a.type === type);

        if (!alerte) continue;

        const carte = document.createElement('form');

        carte.className = 'carte-alerte alerte-' + type;

        carte.innerHTML = `
            <h3></h3>

            <label class="activation-alerte">
                <input name="actif" type="checkbox">
                Alerte activée
            </label>

            <label>
                Message
                <input name="message" maxlength="150" required>
            </label>

            <label>
                Durée (secondes)
                <input name="duree" type="number"
                       min="2" max="15" step="0.5" required>
            </label>

            <label>
                Volume (%)
                <input name="volume" type="number"
                       min="0" max="100" required>
            </label>

            <div class="actions-alerte">

    <button type="button" class="tester-alerte">
        Aperçu
    </button>

    <button type="button" class="tester-alerte tester-obs">
        Tester OBS
    </button>

    <button type="submit" class="sauver-alerte">
        Enregistrer
    </button>

</div>

            <p class="statut-carte" role="status"></p>
        `;

        carte.querySelector('h3').textContent =
            info.icone + ' ' + info.nom;

        carte.elements.actif.checked = alerte.actif;
        carte.elements.message.value = alerte.message;
        carte.elements.duree.value = alerte.duree_ms / 1000;
        carte.elements.volume.value = alerte.volume;

        carte.querySelector('.tester-obs')
    .addEventListener('click', async () => {

        if (!carte.reportValidity()) return;

        const bouton = carte.querySelector('.tester-obs');
        const retour = carte.querySelector('.statut-carte');

        bouton.disabled = true;
        retour.textContent = 'Envoi vers OBS...';

        try {
            const { error } = await supabase.rpc(
                'envoyer_test_obs',
                {
                    p_type: type,
                    p_message: carte.elements.message.value.trim(),
                    p_duree: Number(carte.elements.duree.value) * 1000,
                    p_volume: Number(carte.elements.volume.value)
                }
            );

            if (error) throw error;

            retour.textContent = 'Alerte envoyée vers OBS !';

        } catch (error) {
            retour.textContent = 'Erreur d’envoi vers OBS.';
            console.error(error);
        } finally {
            bouton.disabled = false;
        }
    });
        carte.querySelector('.tester-alerte')
            .addEventListener('click', () => {

                if (!carte.reportValidity()) return;

                clearTimeout(minuterie);

                apercu.className = 'apercu-alerte alerte-' + type;
                apercu.replaceChildren();

                const titre = document.createElement('div');
const pseudo = document.createElement('div');
const texte = document.createElement('div');

titre.className = 'visuel-titre';
pseudo.className = 'visuel-pseudo';
texte.className = 'visuel-message';

titre.textContent = info.nom.toUpperCase();
pseudo.textContent = 'Pseudo de test';
texte.textContent = carte.elements.message.value;

apercu.append(titre, pseudo, texte);
                apercu.hidden = false;
                arreterSonAlerte();

sonAlerte = new Audio(`assets/sons/${type}.mp3`);

sonAlerte.volume =
    Number(carte.elements.volume.value) / 100;

sonAlerte.play().catch(error => {
    console.error('Erreur de lecture du son :', error);
});
                apercu.getAnimations().forEach(animation => {
    animation.cancel();
});

const dureeAnimation =
    Number(carte.elements.duree.value) * 1000;

apercu.animate([
    {
        opacity: 0,
        transform: 'translateX(-50%) translateY(-30px) scale(0.75)',
        offset: 0
    },
    {
        opacity: 1,
        transform: 'translateX(-50%) scale(1.03)',
        offset: 450 / dureeAnimation
    },
    {
        opacity: 1,
        transform: 'translateX(-50%) scale(1)',
        offset: 700 / dureeAnimation
    },
    {
        opacity: 1,
        transform: 'translateX(-50%) scale(1)',
        offset: 1 - 400 / dureeAnimation
    },
    {
        opacity: 0,
        transform: 'translateX(-50%) translateY(-20px) scale(0.9)',
        offset: 1
    }
], {
    duration: dureeAnimation,
easing: 'ease-in-out',
fill: 'both'
});

                minuterie = setTimeout(() => {
    apercu.hidden = true;
    arreterSonAlerte();
}, Number(carte.elements.duree.value) * 1000);

            });

        carte.addEventListener('submit', async (event) => {

            event.preventDefault();

            const bouton = carte.querySelector('.sauver-alerte');
            const retour = carte.querySelector('.statut-carte');

            bouton.disabled = true;

            const { data: resultat, error } = await supabase
                .from('live_alertes')
                .update({
                    actif: carte.elements.actif.checked,
                    message: carte.elements.message.value.trim(),
                    duree_ms: Number(carte.elements.duree.value) * 1000,
                    volume: Number(carte.elements.volume.value)
                })
                .eq('type', type)
                .select('type')
                .single();

            if (ouverture !== version) return;

            bouton.disabled = false;

            retour.textContent = error || !resultat
                ? 'Enregistrement impossible.'
                : '✓ Réglages enregistrés';

        });

        grille.append(carte);

    }

}
