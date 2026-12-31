import { supabase } from './supabase.js';
import { installerCompteur } from './compteur-control.js';
export async function remplirAccueil() {

    const contenu = document.getElementById('contenu-dashboard');

    contenu.innerHTML = `
        <div class="accueil-live">

            <div class="accueil-bienvenue">
                <img src="logo-live-control.png" alt="Xena & Narko">
                <div>
                    <h2>Bienvenue dans le Live Control Center</h2>
                    <p id="accueil-utilisateur"></p>
                </div>
            </div>

            <div class="accueil-statistiques">

                <article class="accueil-carte">
                    <span>🎮 Événements à venir</span>
                    <strong id="accueil-evenements">—</strong>
                </article>

                <article class="accueil-carte">
                    <span>🛡️ Actions de modération</span>
                    <strong id="accueil-moderation">—</strong>
                </article>

                <article class="accueil-carte">
                    <span>🎨 Types d'alertes disponibles</span>
                    <strong>6</strong>
                </article>

            </div>

            <div class="accueil-prochain">

                <h3>📅 Prochain événement</h3>

                <p id="accueil-prochain-titre">Chargement...</p>
                <p id="accueil-prochain-date"></p>

            </div>

            <div class="accueil-raccourcis">

                <button data-menu="menu-evenements">
                    🎮 Gérer les événements
                </button>

                <button data-menu="menu-moderation">
                    🛡️ Journal de modération
                </button>

                <button data-menu="menu-alertes">
                    🔔 Gérer les alertes
                </button>

                <button data-menu="menu-membres">
                    👥 Gérer les membres
                </button>

                <button data-menu="menu-parametres">
                    ⚙️ Paramètres
                </button>

            </div>

        </div>
    `;

    const accueil = contenu.querySelector('.accueil-live');

    function actif() {
        return contenu.contains(accueil);
    }

    accueil.querySelector('#accueil-utilisateur').textContent =
        document.getElementById('nom-utilisateur').textContent;

    accueil.querySelectorAll('[data-menu]').forEach(bouton => {

        const menu = document.getElementById(bouton.dataset.menu);

        bouton.hidden = !menu || menu.hidden;

        bouton.addEventListener('click', () => {

            if (menu && !menu.hidden && !menu.disabled) {
                menu.click();
            }

        });

    });

    const { data: { session } } = await supabase.auth.getSession();

    if (!session || !actif()) return;
    installerCompteur(accueil);

    const maintenant = new Date().toISOString();

    const [evenements, moderation, prochain] = await Promise.all([

        supabase.from('live_evenements')
            .select('id', { count: 'exact', head: true })
            .eq('statut', 'prevu')
            .gte('date_debut', maintenant),

        supabase.from('live_moderation')
            .select('id', { count: 'exact', head: true }),

        supabase.from('live_evenements')
            .select('titre, date_debut')
            .eq('statut', 'prevu')
            .gte('date_debut', maintenant)
            .order('date_debut', { ascending: true })
            .limit(1)
            .maybeSingle()

    ]);

    if (!actif()) return;

    accueil.querySelector('#accueil-evenements').textContent =
        evenements.error ? '—' : evenements.count ?? 0;

    accueil.querySelector('#accueil-moderation').textContent =
        moderation.error ? '—' : moderation.count ?? 0;

    accueil.querySelector('#accueil-prochain-titre').textContent =
        prochain.error
            ? 'Chargement impossible'
            : prochain.data?.titre || 'Aucun événement prévu';

    if (prochain.data) {

        accueil.querySelector('#accueil-prochain-date').textContent =
            new Date(prochain.data.date_debut).toLocaleString('fr-FR', {
                dateStyle: 'long',
                timeStyle: 'short'
            });

    }

}