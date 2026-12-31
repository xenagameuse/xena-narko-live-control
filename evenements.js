import { supabase } from './supabase.js';

const types = {
    live: '🎮 Live',
    annonce: '📢 Annonce',
    sondage: '📊 Sondage',
    quiz: '❓ Quiz'
};

const statuts = {
    prevu: 'Prévu',
    en_cours: 'En cours',
    termine: 'Terminé',
    annule: 'Annulé'
};

export async function afficherEvenements() {

    const contenu = document.getElementById('contenu-dashboard');

    contenu.innerHTML = `
        <div class="evenements-layout">

            <form id="form-evenement" class="form-evenement">

                <h3 id="titre-form-evenement">Créer un événement</h3>

                <label>Type</label>
                <select name="type">
                    <option value="live">🎮 Live</option>
                    <option value="annonce">📢 Annonce</option>
                    <option value="sondage">📊 Sondage</option>
                    <option value="quiz">❓ Quiz</option>
                </select>

                <label>Titre</label>
                <input name="titre" maxlength="100" required>

                <label>Date et heure locale</label>
                <input name="date_debut" type="datetime-local" required>

                <label>Description</label>
                <textarea name="description" maxlength="1000"
                    rows="3"></textarea>

                <div id="champ-statut-evenement" hidden>
                    <label>Statut</label>
                    <select name="statut">
                        <option value="prevu">Prévu</option>
                        <option value="en_cours">En cours</option>
                        <option value="termine">Terminé</option>
                        <option value="annule">Annulé</option>
                    </select>
                </div>

                <button type="submit" class="bouton-evenement">
                    Enregistrer l'événement
                </button>

                <button type="button" id="annuler-modification" hidden>
                    Annuler la modification
                </button>

                <p id="message-evenement" role="status"></p>

            </form>

            <div class="evenements-liste">

                <h3>Événements programmés</h3>

                <select id="filtre-evenements">
                    <option value="tous">Tous les événements</option>
                    <option value="prevu">Prévus</option>
                    <option value="en_cours">En cours</option>
                    <option value="termine">Terminés</option>
                    <option value="annule">Annulés</option>
                </select>

                <div id="liste-evenements">
                    Chargement...
                </div>

            </div>

        </div>
    `;

    const form = document.getElementById('form-evenement');
    const liste = document.getElementById('liste-evenements');
    const message = document.getElementById('message-evenement');
    const filtre = document.getElementById('filtre-evenements');

    const annuler = document.getElementById('annuler-modification');
    const champStatut = document.getElementById('champ-statut-evenement');
    const titreForm = document.getElementById('titre-form-evenement');

    let modification = null;
    let evenements = [];

    function actif() {
        return contenu.contains(form);
    }

    const { data: { user }, error: erreurUser } =
        await supabase.auth.getUser();

    if (!actif()) return;

    if (erreurUser || !user) {
        message.textContent = 'Connexion requise.';
        return;
    }

    const { data: membre } = await supabase
        .from('live_membres')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

    if (!actif()) return;

    const estAdmin = membre?.role === 'admin';

    function reinitialiser() {

        modification = null;

        form.reset();

        champStatut.hidden = true;
        annuler.hidden = true;

        titreForm.textContent = 'Créer un événement';

    }

    function afficherListe() {

        liste.replaceChildren();

        const resultats = evenements.filter(e =>
            filtre.value === 'tous' ||
            e.statut === filtre.value
        );

        if (!resultats.length) {
            liste.textContent = 'Aucun événement pour le moment.';
            return;
        }

        for (const evenement of resultats) {

            const carte = document.createElement('article');
            carte.className = 'carte-evenement';

            const categorie = document.createElement('span');
            categorie.className = 'type-evenement';
            categorie.textContent = types[evenement.type];

            const titre = document.createElement('h3');
            titre.textContent = evenement.titre;

            const date = document.createElement('p');
            date.textContent = new Date(
                evenement.date_debut
            ).toLocaleString('fr-FR', {
                dateStyle: 'medium',
                timeStyle: 'short'
            });

            const description = document.createElement('p');
            description.textContent = evenement.description;

            const statut = document.createElement('span');
            statut.className = 'statut-evenement statut-' + evenement.statut;
            statut.textContent = statuts[evenement.statut];

            carte.append(categorie, titre, date, description, statut);

            if (estAdmin || evenement.cree_par === user.id) {

                const modifier = document.createElement('button');
                modifier.type = 'button';
                modifier.textContent = 'Modifier';

                modifier.addEventListener('click', () => {

                    modification = evenement.id;

                    form.elements.type.value = evenement.type;
                    form.elements.titre.value = evenement.titre;

                    const date = new Date(evenement.date_debut);

                    form.elements.date_debut.value = new Date(
                        date.getTime() - date.getTimezoneOffset() * 60000
                    ).toISOString().slice(0, 16);

                    form.elements.description.value = evenement.description;
                    form.elements.statut.value = evenement.statut;

                    champStatut.hidden = false;
                    annuler.hidden = false;

                    titreForm.textContent = 'Modifier un événement';

                    message.textContent = '';

                });

                carte.append(modifier);

            }

            liste.append(carte);

        }

    }

    async function chargerEvenements() {

        const { data, error } = await supabase
            .from('live_evenements')
            .select('*')
            .order('date_debut', { ascending: false })
            .limit(100);

        if (!actif()) return;

        if (error) {
            liste.textContent = 'Erreur de chargement des événements.';
            return;
        }

        evenements = data || [];

        afficherListe();

    }

    filtre.addEventListener('change', afficherListe);

    annuler.addEventListener('click', reinitialiser);

    form.addEventListener('submit', async (event) => {

        event.preventDefault();

        const bouton = form.querySelector('button[type="submit"]');
        bouton.disabled = true;

        message.textContent = 'Enregistrement...';

        try {

            const donnees = {
                type: form.elements.type.value,
                titre: form.elements.titre.value.trim(),
                description: form.elements.description.value.trim(),
                date_debut: new Date(
                    form.elements.date_debut.value
                ).toISOString()
            };

            if (modification) {

                donnees.statut = form.elements.statut.value;

            }

            const requete = modification
                ? supabase.from('live_evenements')
                    .update(donnees)
                    .eq('id', modification)
                : supabase.from('live_evenements')
                    .insert(donnees);

            const { data, error } = await requete
                .select('id')
                .single();

            if (!actif()) return;

            if (error || !data) {
                message.textContent = 'Enregistrement impossible.';
                return;
            }

            message.textContent = 'Événement enregistré avec succès !';

            reinitialiser();

            await chargerEvenements();

        } catch {

            message.textContent = 'Une erreur est survenue.';

        } finally {

            bouton.disabled = false;

        }

    });

    await chargerEvenements();

}