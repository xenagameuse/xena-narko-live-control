import { supabase } from './supabase.js';
const apercu = document.getElementById('apercu-alerte');

const types = {
    follow: 'NOUVEAU FOLLOWER',
    sub: 'NOUVEL ABONNEMENT',
    gift: 'ABONNEMENT OFFERT',
    raid: 'NOUVEAU RAID',
    bits: 'BITS',
    reward: 'RÉCOMPENSE DE CHAÎNE'
};

let son = null;
let minuterie = null;

function jouerAlerte(type, pseudo, message, duree = 5000, volume = 50) {

    if (!Object.hasOwn(types, type)) return;

    clearTimeout(minuterie);

    if (son) {
        son.pause();
        son.currentTime = 0;
    }

    apercu.getAnimations().forEach(animation => {
        animation.cancel();
    });

    apercu.className = 'apercu-alerte alerte-' + type;
    apercu.replaceChildren();

    const titre = document.createElement('div');
    const utilisateur = document.createElement('div');
    const texte = document.createElement('div');

    titre.className = 'visuel-titre';
    utilisateur.className = 'visuel-pseudo';
    texte.className = 'visuel-message';

    titre.textContent = types[type];
    utilisateur.textContent = pseudo;
    texte.textContent = message;

    apercu.append(titre, utilisateur, texte);
    apercu.hidden = false;

    son = new Audio(`assets/sons/${type}.mp3`);
    son.volume = Math.max(0, Math.min(1, volume / 100));

    son.play().catch(error => {
        console.warn('Lecture audio :', error);
    });

    apercu.animate([
        {
            opacity: 0,
            transform: 'translateX(-50%) translateY(-30px) scale(0.75)',
            offset: 0
        },
        {
            opacity: 1,
            transform: 'translateX(-50%) scale(1.03)',
            offset: 450 / duree
        },
        {
            opacity: 1,
            transform: 'translateX(-50%) scale(1)',
            offset: 700 / duree
        },
        {
            opacity: 1,
            transform: 'translateX(-50%) scale(1)',
            offset: 1 - 400 / duree
        },
        {
            opacity: 0,
            transform: 'translateX(-50%) translateY(-20px) scale(0.9)',
            offset: 1
        }
    ], {
        duration: duree,
        easing: 'ease-in-out',
        fill: 'both'
    });

    minuterie = setTimeout(() => {
        apercu.hidden = true;

        if (son) {
            son.pause();
            son.currentTime = 0;
        }
    }, duree);
}

// MODE TEST TEMPORAIRE

const test = new URLSearchParams(location.search).get('test');

if (Object.hasOwn(types, test)) {

    const bouton = document.createElement('button');

    bouton.textContent = 'Tester l’overlay';

    bouton.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 20px;
        padding: 12px 20px;
        cursor: pointer;
        z-index: 10000;
    `;

    bouton.addEventListener('click', () => {
        jouerAlerte(
            test,
            'Pseudo de test',
            'Bienvenue dans la communauté !',
            5000,
            50
        );
    });

    document.body.append(bouton);
}
// SYNCHRONISATION DES ALERTES OBS

const jetonOBS = new URLSearchParams(
    location.hash.slice(1)
).get('jeton');

let curseur = null;

async function recevoirAlertes() {

    try {
        const { data, error } = await supabase.rpc(
            'lire_alertes_obs',
            {
                p_jeton: jetonOBS,
                p_apres: curseur
            }
        );

        if (error) {
            if (error.code === '42501') {
                console.error('Overlay non autorisé');
                return;
            }

            throw error;
        }

        curseur = data.curseur;

        for (const evenement of data.evenements) {

            jouerAlerte(
                evenement.type,
                evenement.pseudo,
                evenement.message,
                evenement.duree_ms,
                evenement.volume
            );

            await new Promise(resolve => {
                setTimeout(resolve, evenement.duree_ms + 200);
            });
        }

    } catch (error) {
        console.warn('Connexion OBS interrompue');
    }

    setTimeout(recevoirAlertes, 2000);
}

if (jetonOBS && /^[a-f0-9]{64}$/.test(jetonOBS)) {
    recevoirAlertes();
}