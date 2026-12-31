import { supabase } from './supabase.js';

const TWITCH_CLIENT_ID = '6993o9mgd8z0xcssp7md0esbsyvwzy';

const TWITCH_REDIRECT_URI =
    'https://scgmtqvueqfjqpiyymyb.supabase.co/functions/v1/twitch-auth';

export function afficherParametres() {

    const contenu = document.getElementById('contenu-dashboard');

    contenu.innerHTML = `
        <div class="parametres-twitch">

            <h2>🟣 Connexion Twitch</h2>

            <p>Chaîne : Xena & Narko</p>

            <p>
                Connecter Twitch pour recevoir automatiquement
                les alertes dans OBS.
            </p>

            <button id="connecter-twitch">
                Connecter Twitch
            </button>

            <p id="statut-twitch" role="status"></p>

        </div>
    `;

    const bouton = document.getElementById('connecter-twitch');
    const statut = document.getElementById('statut-twitch');

    bouton.addEventListener('click', async () => {

        bouton.disabled = true;

        statut.textContent = 'Connexion à Twitch...';

        try {

            if (TWITCH_CLIENT_ID === 'TON_CLIENT_ID') {
                throw new Error('Client ID non configuré');
            }

            const { data: etat, error } = await supabase.rpc(
                'creer_etat_twitch'
            );

            if (error || !etat) {
                throw new Error('Autorisation impossible');
            }

            const params = new URLSearchParams({
                client_id: TWITCH_CLIENT_ID,
                redirect_uri: TWITCH_REDIRECT_URI,
                response_type: 'code',
                scope: [
                    'moderator:read:followers',
                    'channel:read:subscriptions',
                    'bits:read',
                    'channel:read:redemptions'
                ].join(' '),
                state: etat
            });

            window.location.assign(
                'https://id.twitch.tv/oauth2/authorize?' +
                params.toString()
            );

        } catch (error) {

            statut.textContent = error.message;
            bouton.disabled = false;

        }

    });

}