
import { supabase } from './supabase.js';

let version = 0;

export function fermerMembres() {
    version++;
}

export async function afficherMembres() {

    const ouverture = ++version;

    const contenu =
        document.getElementById('contenu-dashboard');

    contenu.innerHTML = `
        <h2>Gestion des membres</h2>

        <form id="form-moderateur" class="form-membres">

            <h3>Ajouter un modérateur</h3>

            <label for="nom-moderateur">Pseudo</label>
            <input id="nom-moderateur"
                   maxlength="60" required>

            <label for="id-discord">Identifiant Discord</label>
            <input id="id-discord"
                   inputmode="numeric"
                   pattern="[0-9]{17,20}"
                   required>

            <button type="submit"
                    class="bouton-ajouter">
                Ajouter le modérateur
            </button>

        </form>

        <p id="message-membres" role="status"></p>

        <h3>Équipe Live Control</h3>

        <div id="liste-membres"></div>
    `;

    const liste = contenu.querySelector('#liste-membres');
    const message = contenu.querySelector('#message-membres');
    const formulaire = contenu.querySelector('#form-moderateur');

    async function chargerMembres() {

        const { data, error } = await supabase
            .from('live_discord_autorises')
            .select('discord_id, nom_affichage, role, actif')
            .order('nom_affichage');

        if (ouverture !== version) return;

        if (error) {
            message.textContent =
                'Impossible de charger les membres.';
            return;
        }

        liste.replaceChildren();

        for (const membre of data) {

            const carte = document.createElement('article');
            carte.className = 'carte-membre';

            const infos = document.createElement('div');

            const nom = document.createElement('strong');
            nom.textContent = membre.nom_affichage;

            const role = document.createElement('p');
            role.textContent = membre.role === 'admin'
                ? 'Administrateur'
                : 'Modérateur';

            const statut = document.createElement('span');
            statut.className = membre.actif
                ? 'statut-actif'
                : 'statut-inactif';

            statut.textContent = membre.actif
                ? 'Accès actif'
                : 'Accès désactivé';

            infos.append(nom, role, statut);
            carte.append(infos);

            if (membre.role === 'moderateur') {

                const bouton =
                    document.createElement('button');

                bouton.className = 'bouton-statut';

                bouton.textContent = membre.actif
                    ? 'Désactiver'
                    : 'Réactiver';

                bouton.addEventListener('click', async () => {

                    if (!confirm(
                        'Modifier les droits de ce modérateur ?'
                    )) return;

                    bouton.disabled = true;

                    const { data, error } =
                        await supabase.rpc('gerer_moderateur', {
                            p_discord_id: membre.discord_id,
                            p_nom: membre.nom_affichage,
                            p_actif: !membre.actif
                        });

                    if (ouverture !== version) return;

                    message.textContent = error || data !== true
                        ? 'Modification impossible.'
                        : 'Autorisations mises à jour.';

                    bouton.disabled = false;
                    await chargerMembres();

                });

                carte.append(bouton);

            }

            liste.append(carte);

        }

    }

    formulaire.addEventListener('submit', async (event) => {

        event.preventDefault();

        const bouton = formulaire.querySelector('button');
        bouton.disabled = true;

        const nom = formulaire
            .querySelector('#nom-moderateur').value.trim();

        const id = formulaire
            .querySelector('#id-discord').value.trim();

        const { data, error } =
            await supabase.rpc('gerer_moderateur', {
                p_discord_id: id,
                p_nom: nom,
                p_actif: true
            });

        if (ouverture !== version) return;

        bouton.disabled = false;

        if (error || data !== true) {

            message.textContent = 'Ajout impossible.';
            return;

        }

        formulaire.reset();

        message.textContent =
            'Modérateur autorisé avec succès.';

        await chargerMembres();

    });

    await chargerMembres();

}
