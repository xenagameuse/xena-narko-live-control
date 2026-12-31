import { supabase } from './supabase.js';

const actions = {
    avertissement: '⚠️ Avertissement',
    timeout: '⏱️ Exclusion temporaire',
    ban: '🚫 Bannissement',
    unban: '✅ Débannissement',
    suppression: '🗑️ Message supprimé',
    incident: '📋 Incident'
};

export async function afficherModeration() {

    const contenu = document.getElementById('contenu-dashboard');

    contenu.innerHTML = `
        <div class="moderation-raccourcis">

            <a class="lien-moderation"
                href="https://www.twitch.tv/moderator/xena_narko"
                target="_blank"
                rel="noopener noreferrer">
                🛡️ Ouvrir la modération Twitch
            </a>

        </div>

        <div class="evenements-layout">

            <form id="form-moderation" class="form-evenement">

                <h3>Enregistrer une action</h3>

                <label for="pseudo-moderation">Pseudo Twitch</label>
                <input id="pseudo-moderation"
                    name="pseudo"
                    maxlength="25"
                    pattern="[A-Za-z0-9_]{1,25}"
                    required>

                <label for="action-moderation">Action effectuée</label>
                <select id="action-moderation" name="action">

                    <option value="avertissement">⚠️ Avertissement</option>
                    <option value="timeout">⏱️ Exclusion temporaire</option>
                    <option value="ban">🚫 Bannissement</option>
                    <option value="unban">✅ Débannissement</option>
                    <option value="suppression">🗑️ Message supprimé</option>
                    <option value="incident">📋 Incident</option>

                </select>

                <label for="motif-moderation">Motif</label>
                <textarea id="motif-moderation"
                    name="motif"
                    maxlength="300"
                    rows="4"
                    required></textarea>

                <button type="submit" class="bouton-evenement">
                    Ajouter au journal
                </button>

                <p id="message-moderation" role="status"></p>

                <p class="note-moderation">
                    Ce formulaire enregistre une action.
                    Il ne déclenche pas de sanction sur Twitch.
                </p>

            </form>

            <div class="evenements-liste">

                <h3>Journal de modération</h3>

                <div class="filtres-moderation">

                    <input id="recherche-moderation"
                        placeholder="Rechercher un pseudo..."
                        aria-label="Rechercher un pseudo">

                    <select id="filtre-moderation"
                        aria-label="Filtrer les actions">

                        <option value="tous">Toutes les actions</option>
                        <option value="avertissement">Avertissements</option>
                        <option value="timeout">Exclusions temporaires</option>
                        <option value="ban">Bannissements</option>
                        <option value="unban">Débannissements</option>
                        <option value="suppression">Messages supprimés</option>
                        <option value="incident">Incidents</option>

                    </select>

                </div>

                <div id="liste-moderation">
                    Chargement...
                </div>

            </div>

        </div>
    `;

    const form = document.getElementById('form-moderation');
    const liste = document.getElementById('liste-moderation');
    const message = document.getElementById('message-moderation');
    const recherche = document.getElementById('recherche-moderation');
    const filtre = document.getElementById('filtre-moderation');

    let historique = [];

    function actif() {
        return contenu.contains(form);
    }

    function afficherListe() {

        liste.replaceChildren();

        const texte = recherche.value.toLowerCase().trim();

        const resultats = historique.filter(action =>
            action.pseudo.toLowerCase().includes(texte) &&
            (
                filtre.value === 'tous' ||
                action.action === filtre.value
            )
        );

        if (!resultats.length) {
            liste.textContent = 'Aucune action enregistrée.';
            return;
        }

        for (const action of resultats) {

            const carte = document.createElement('article');
            carte.className = 'carte-moderation';

            const categorie = document.createElement('span');
            categorie.className = 'type-evenement';
            categorie.textContent = actions[action.action];

            const pseudo = document.createElement('h3');
            pseudo.textContent = action.pseudo;

            const motif = document.createElement('p');
            motif.textContent = action.motif;

            const auteur = document.createElement('p');
            auteur.textContent =
                'Modérateur : ' + action.auteur_nom;

            const date = document.createElement('p');
            date.textContent = new Date(
                action.date_creation
            ).toLocaleString('fr-FR', {
                dateStyle: 'medium',
                timeStyle: 'short'
            });

            carte.append(categorie, pseudo, motif, auteur, date);

            liste.append(carte);

        }

    }

    async function chargerHistorique() {

        const { data, error } = await supabase
            .from('live_moderation')
            .select('*')
            .order('date_creation', { ascending: false })
            .limit(100);

        if (!actif()) return;

        if (error) {
            liste.textContent = 'Impossible de charger le journal.';
            return;
        }

        historique = data || [];

        afficherListe();

    }

    recherche.addEventListener('input', afficherListe);

    filtre.addEventListener('change', afficherListe);

    form.addEventListener('submit', async event => {

        event.preventDefault();

        const bouton = form.querySelector('button[type="submit"]');

        bouton.disabled = true;

        message.textContent = 'Enregistrement...';

        try {

            const { error } = await supabase
                .from('live_moderation')
                .insert({
                    pseudo: form.elements.pseudo.value.trim(),
                    action: form.elements.action.value,
                    motif: form.elements.motif.value.trim()
                });

            if (!actif()) return;

            if (error) {
                message.textContent = 'Enregistrement impossible.';
                return;
            }

            form.reset();

            message.textContent = 'Action enregistrée avec succès !';

            await chargerHistorique();

        } catch {

            message.textContent = 'Une erreur est survenue.';

        } finally {

            bouton.disabled = false;

        }

    });

    await chargerHistorique();

}