
import { supabase } from './supabase.js';

const affichage = document.getElementById('compteur');

let compteur = null;

async function chargerCompteur() {

    const { data, error } = await supabase
        .from('compteur_live')
        .select('*')
        .eq('id', 1)
        .single();

    if (error) {
        console.error('Erreur compteur :', error);
        return;
    }

    compteur = data;
    actualiserAffichage();
}

function actualiserAffichage() {

    if (!compteur) return;

    let secondes = compteur.restant;

    if (compteur.statut === 'actif' && compteur.debut) {

        const ecoule = Math.floor(
            (Date.now() - new Date(compteur.debut).getTime())
            / 1000
        );

        secondes = Math.max(
            0,
            compteur.restant - Math.max(0, ecoule)
        );
    }

    const minutes = Math.floor(secondes / 60);
    const reste = secondes % 60;

    affichage.textContent =
        String(minutes).padStart(2, '0') + ':' +
        String(reste).padStart(2, '0');
}

supabase
    .channel('compteur-live-obs')
    .on(
        'postgres_changes',
        {
            event: 'UPDATE',
            schema: 'public',
            table: 'compteur_live',
            filter: 'id=eq.1'
        },
        payload => {
            compteur = payload.new;
            actualiserAffichage();
        }
    )
    .subscribe(statut => {
        if (statut === 'SUBSCRIBED') {
            chargerCompteur();
        }
    });

chargerCompteur();

setInterval(actualiserAffichage, 200);
setInterval(chargerCompteur, 5000);
