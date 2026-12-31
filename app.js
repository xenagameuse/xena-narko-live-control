import { remplirAccueil } from './accueil.js';
import { afficherModeration } from './moderation.js';
import { afficherEvenements } from './evenements.js';
import { afficherParametres } from './parametres.js';
import { supabase } from './supabase.js';
import { afficherAlertes, fermerAlertes } from './alertes.js';
function afficherAccueil(charger = true) {

    fermerMembres();
    fermerAlertes();

    document.querySelector('.dashboard-header h1')
        .textContent = 'Tableau de bord';

    if (charger !== false) {

        remplirAccueil();

    } else {

        document.getElementById('contenu-dashboard')
            .replaceChildren();

    }

}
import { afficherMembres, fermerMembres } from './membres.js';

const connexion = document.getElementById('connexion');
const dashboard = document.getElementById('dashboard');

const boutonConnexion =
    document.getElementById('connexion-discord');

const boutonDeconnexion =
    document.getElementById('deconnexion');

const message =
    document.getElementById('message-connexion');

const menusAdmin = [
    document.getElementById('menu-alertes'),
    document.getElementById('menu-membres'),
    document.getElementById('menu-parametres')
];

// AFFICHER LA CONNEXION

function afficherConnexion(texte = '') {
    afficherAccueil(false);

    dashboard.hidden = true;
    connexion.hidden = false;

    menusAdmin.forEach(menu => menu.hidden = true);

    document.getElementById('nom-utilisateur')
        .textContent = '';

    document.getElementById('role-utilisateur')
        .textContent = '';

    boutonConnexion.disabled = false;
    message.textContent = texte;

}

// CONNEXION DISCORD

boutonConnexion.addEventListener('click', async () => {

    boutonConnexion.disabled = true;
    message.textContent = 'Connexion à Discord...';

    try {

        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'discord',
            options: {
                redirectTo: new URL(
                    './index.html',
                    window.location.href
                ).href
            }
        });

        if (error) throw error;

    } catch (error) {

        afficherConnexion(
            'Connexion impossible. Réessaie dans un instant.'
        );

    }

});

// VERIFICATION DES AUTORISATIONS

async function verifierConnexion() {

    message.textContent = 'Vérification des autorisations...';

    try {

        const { data: { session }, error: erreurSession } =
            await supabase.auth.getSession();

        if (erreurSession) throw erreurSession;

        if (!session) {

            const params =
                new URLSearchParams(window.location.search);

            const erreur = params.has('error');

            if (erreur) {
                history.replaceState(
                    null, '',
                    window.location.pathname
                );
            }

            afficherConnexion(
                erreur ? 'Connexion refusée ou annulée.' : ''
            );

            return;

        }

        const { data: { user }, error: erreurUtilisateur } =
            await supabase.auth.getUser();

        if (erreurUtilisateur || !user) {

            throw new Error('Session non valide');

        }

        const { data: autorise, error: erreurProfil } =
            await supabase.rpc('initialiser_profil_discord');

        if (erreurProfil) throw erreurProfil;

        if (autorise !== true) {

            await supabase.auth.signOut({ scope: 'local' });

            afficherConnexion('Accès réservé aux membres autorisés.');

            return;

        }

        const { data: membre, error } = await supabase
            .from('live_membres')
            .select('id, nom_affichage, role, actif')
            .eq('id', user.id)
            .maybeSingle();

        if (error || !membre || !membre.actif) {

            throw new Error('Profil non autorisé');

        }

        afficherDashboard(membre);

    } catch (error) {

        await supabase.auth.signOut({ scope: 'local' });

        afficherConnexion(
            'Impossible de vérifier ton accès.'
        );

    }

}

// TABLEAU DE BORD

function afficherDashboard(membre) {

    document.getElementById('nom-utilisateur')
        .textContent = membre.nom_affichage;

    document.getElementById('role-utilisateur')
        .textContent = membre.role === 'admin'
            ? 'ADMINISTRATEUR'
            : 'MODÉRATEUR';

    const estAdmin = membre.role === 'admin';

    menusAdmin.forEach(menu => {
        menu.hidden = !estAdmin;
    });

    // Modules en attente de développement
    document.querySelectorAll('.navigation button')
        .forEach(bouton => bouton.disabled = true);

    afficherAccueil();

document.querySelector('.navigation button')
    .disabled = false;

document.getElementById('menu-membres')
    .disabled = !estAdmin;
    document.getElementById('menu-alertes')
    .disabled = !estAdmin;
    document.getElementById('menu-parametres')
    .disabled = !estAdmin;
    document.getElementById('menu-evenements')
    .disabled = false;    
    document.getElementById('menu-moderation')
    .disabled = false;
    connexion.hidden = true;
    dashboard.hidden = false;

}

// DECONNEXION

boutonDeconnexion.addEventListener('click', async () => {

    afficherConnexion();

    await supabase.auth.signOut({ scope: 'local' });

});

supabase.auth.onAuthStateChange((event) => {

    if (event === 'SIGNED_OUT') {
        afficherConnexion();
    }

});

document.querySelector('.navigation button')
    .addEventListener('click', afficherAccueil);

document.getElementById('menu-membres')
    .addEventListener('click', () => {

        document.querySelector('.dashboard-header h1')
            .textContent = 'Gestion des membres';

        afficherMembres();

    });
document.getElementById('menu-alertes')
    .addEventListener('click', () => {

        fermerMembres();

        document.querySelector('.dashboard-header h1')
            .textContent = 'Gestion des alertes';

        afficherAlertes();

    });
    // DEMARRAGE

verifierConnexion();
document.getElementById('menu-parametres')
    .addEventListener('click', () => {

        const menu = document.getElementById('menu-parametres');

        if (menu.hidden || menu.disabled) return;

        fermerMembres();
        fermerAlertes();

        document.querySelector('.dashboard-header h1')
            .textContent = 'Paramètres';

        afficherParametres();

    });
    document.getElementById('menu-evenements')
    .addEventListener('click', () => {

        fermerMembres();
        fermerAlertes();

        document.querySelector('.dashboard-header h1')
            .textContent = 'Gestion des événements';

        afficherEvenements();

    });
    document.getElementById('menu-moderation')
    .addEventListener('click', () => {

        fermerMembres();
        fermerAlertes();

        document.querySelector('.dashboard-header h1')
            .textContent = 'Gestion de la modération';

        afficherModeration();

    });