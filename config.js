// Einstellungen für Quizraster. Nach dem Ändern einfach neu hochladen.
window.QR_CONFIG = {
  // Name der Seite (erscheint im Logo, Titel und Fußzeile)
  appName: 'Quizraster',

  // Präfix für Raum-IDs auf dem Vermittlungsserver. Nur ändern, wenn du einen eigenen Server nutzt.
  peerPrefix: 'quizraster-v2-',

  // Vermittlungsserver für den Verbindungsaufbau (PeerJS).
  // null = kostenloser öffentlicher Server von peerjs.com.
  // Eigener Server (z. B. später für den kommerziellen Betrieb):
  // peer: { host: 'peer.deine-domain.de', port: 443, path: '/', secure: true },
  peer: null,

  // TURN-Zugang (empfohlen). Hilft, wenn Uni-, Firmen- oder Mobilfunknetze direkte Verbindungen blocken.
  // Kostenlos: Konto bei metered.ca anlegen (Open Relay, 20 GB/Monat), dort die "TURN Credentials API"-Adresse kopieren
  // und hier eintragen, z. B. 'https://DEINNAME.metered.live/api/v1/turn/credentials?apiKey=…'
  turnUrl: '',

  // Firebase (Google-Anmeldung + Decks in der Cloud). Diese Werte sind öffentlich und dürfen im Code stehen;
  // geschützt wird alles über die Firestore-Regeln (jeder sieht nur seine eigenen Decks).
  // null = keine Anmeldung, Decks bleiben nur im Browser.
  firebase: {
    apiKey: 'AIzaSyDK4Z_xvubVZSd6IPGxqm2cd_MOZ0cMj0U',
    authDomain: 'quizraster.firebaseapp.com',
    projectId: 'quizraster',
    storageBucket: 'quizraster.firebasestorage.app',
    messagingSenderId: '850153740785',
    appId: '1:850153740785:web:bf92301c617125c2afcc50'
  },

  // STUN/TURN-Server für WebRTC. Ein TURN-Server hilft, wenn Handys im Mobilfunknetz nicht verbinden.
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
    // { urls: 'turn:turn.deine-domain.de:3478', username: '…', credential: '…' }
  ]
};
