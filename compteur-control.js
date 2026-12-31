
import { supabase } from './supabase.js';

export function installerCompteur(conteneur) {

    const panneau = document.createElement('div');

    panneau.className = 'accueil-prochain';

    panneau.innerHTML = `
        <h3>⏱️ Compteur de début de live</h3>

        <div style="text-align:center; padding:15px;">

            <div id="chrono-affichage" style="
                font-size:65px;
                font-weight:900;
                background:linear-gradient(135deg,#9146ff,#ff269b);
                background-clip:text;
                -webkit-background-clip:text;
                color:transparent;
            ">05:00</div>

            <p id="chrono-statut">Chargement...</p>

            <label>
                Durée en minutes :
                <input id="chrono-duree"
                    type="number"
                    min="1"
                    max="99"
                    value="5"
                    style="width:70px;padding:8px;">
            </label>

            <div class="accueil-raccourcis"
                style="margin-top:15px;">

                <button data-action="demarrer">
                    ▶ Démarrer
                </button>

                <button data-action="pause">
                    ⏸ Pause
                </button>

                <button data-action="reset">
                    🔄 Réinitialiser
                </button>

                <button data-action="stop">
                    ⏹ Arrêter
                </button>

            </div>

        </div>
    `;

    conteneur.querySelector('.accueil-statistiques')
        .after(panneau);

    let compteur = null;
    let occupe = false;

    const affichage =
        panneau.querySelector('#chrono-affichage');

    const statut =
        panneau.querySelector('#chrono-statut');

    const duree =
        panneau.querySelector('#chrono-duree');

    const boutons =
        panneau.querySelectorAll('[data-action]');

    function restant() {

        if (!compteur) return 300;

        if (compteur.statut !== 'actif' ||
            !compteur.debut) {
            return compteur.restant;
        }

        return Math.max(0,
            compteur.restant - Math.max(0, Math.floor(
                (Date.now() -
                new Date(compteur.debut).getTime()) / 1000
            ))
        );
    }

    function afficher() {

        if (!compteur) return;

        const secondes = restant();

        affichage.textContent =
            String(Math.floor(secondes / 60))
                .padStart(2, '0') + ':' +
            String(secondes % 60).padStart(2, '0');

        statut.textContent =
            compteur.statut === 'actif'
                ? secondes > 0
                    ? '🟢 En cours'
                    : '🏁 Terminé'
                : compteur.statut === 'pause'
                    ? '🟠 En pause'
                    : '⚪ Arrêté';
    }

    async function charger() {

        const { data, error } = await supabase
            .from('compteur_live')
            .select('*')
            .eq('id', 1)
            .single();

        if (error) {
            statut.textContent = 'Erreur de connexion';
            return false;
        }

        if (!panneau.isConnected) return false;

        if (!compteur ||
            compteur.duree !== data.duree) {
            duree.value = data.duree / 60;
        }

        compteur = data;
        afficher();

        return true;
    }

    boutons.forEach(bouton => {

        bouton.addEventListener('click', async () => {

            if (occupe) return;

            occupe = true;
            boutons.forEach(b => b.disabled = true);

            try {

                if (!await charger()) return;

                const minutes = Number(duree.value);

                if (!Number.isInteger(minutes) ||
                    minutes < 1 || minutes > 99) {

                    alert('Choisis entre 1 et 99 minutes.');
                    return;
                }

                const total = minutes * 60;
                const maintenant = new Date().toISOString();

                let modifications = {};

                switch (bouton.dataset.action) {

                    case 'demarrer':

                        if (compteur.statut === 'actif'
                            && restant() > 0) return;

                        modifications = {
                            duree: total,
                            restant:
                                compteur.statut === 'pause'
                                && compteur.duree === total
                                && restant() > 0
                                    ? restant()
                                    : total,
                            statut: 'actif',
                            debut: maintenant
                        };
                        break;

                    case 'pause':

                        if (compteur.statut !== 'actif')
                            return;

                        modifications = {
                            restant: restant(),
                            statut: 'pause',
                            debut: null
                        };
                        break;

                    case 'reset':

                        modifications = {
                            duree: total,
                            restant: total,
                            statut: 'arrete',
                            debut: null
                        };
                        break;

                    case 'stop':

                        modifications = {
                            restant: 0,
                            statut: 'arrete',
                            debut: null
                        };
                        break;
                }

                const { data, error } = await supabase
                    .from('compteur_live')
                    .update({
                        ...modifications,
                        updated_at: maintenant
                    })
                    .eq('id', 1)
                    .select()
                    .single();

                if (error) {
                    alert('Impossible de modifier le compteur.');
                    console.error(error);
                    return;
                }

                compteur = data;
                afficher();

            } finally {

                occupe = false;
                boutons.forEach(b => b.disabled = false);
            }

        });

    });

    const canal = supabase
        .channel('chrono-control-' + crypto.randomUUID())
        .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'compteur_live',
            filter: 'id=eq.1'
        }, payload => {

            if (!compteur ||
                compteur.duree !== payload.new.duree) {
                duree.value = payload.new.duree / 60;
            }

            compteur = payload.new;
            afficher();

        })
        .subscribe(etat => {
            if (etat === 'SUBSCRIBED') charger();
        });

    charger();

    const animation = setInterval(() => {

        if (!panneau.isConnected) {

            clearInterval(animation);
            clearInterval(secours);
            supabase.removeChannel(canal);
            return;
        }

        afficher();

    }, 200);

    const secours = setInterval(() => {
        if (!occupe) charger();
    }, 5000);
}
