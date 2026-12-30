# Valora — Soldi, Risparmio & Scanner Negozi

Web App (PWA) moderna, pulita e installabile per gestire **carte**, **contanti**, **obiettivi di risparmio** e trovare negozi reali vicini a te tramite **scanner oggetti AI**.

## Funzionalità principali
- **Home**: saluto dinamico in base all'ora del giorno (`Buongiorno` / `Buon pomeriggio` / `Buonasera`) con il tuo nome, **grafico a ruota interattivo** con totale al centro e ripartizione tra **Carte** e **Contanti**, entrate/spese rapide, obiettivi di risparmio e lista movimenti.
- **Scanner**: fotocamera live o caricamento foto con riconoscimento oggetti AI in locale (**TensorFlow.js COCO-SSD**), geolocalizzazione GPS (o ricerca manuale per città) e lista **negozi reali vicini a te** (OpenStreetMap Overpass API + Google Maps / Google Shopping).
- **Altro (Impostazioni)**: **Dark Mode**, modifica nome utente, modifica manuale saldi Carte e Contanti, valuta, obiettivo di risparmio mensile, backup/ripristino JSON e installazione PWA con icona dedicata.

## Hosting gratuito (GitHub Pages)
Tutti i percorsi sono relativi e non è richiesto alcun build step: funziona direttamente su **GitHub Pages** in HTTPS (necessario per fotocamera e GPS su smartphone).
